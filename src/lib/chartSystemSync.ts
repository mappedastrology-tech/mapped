/**
 * Keeping the user's zodiac setting and their stored charts in agreement.
 *
 * The setting lives on `profiles` (zodiac_system, ayanamsa, house_system,
 * node_type). Every chart row describes the system its positions were
 * calculated in, and everything downstream (home horoscope, Dolly, transits,
 * pushes, maps) reads the chart row. So when the setting changes we
 * RECALCULATE and RE-SAVE the user's own chart and their connections in the
 * new system — otherwise the preference would be a label nothing obeys.
 *
 * Runs in the browser with the signed-in user's session: RLS limits every
 * read and write here to the user's own rows. It needs the birth data to
 * recalculate, which it reads only from those rows.
 *
 * house_system / node_type / ascendant arrive with migration
 * 20260921_vedic_chart_system.sql. Until that is applied the writes below
 * retry without them, so the zodiac switch still works everywhere.
 */

import { supabase } from "./supabase";
import { calculateChart } from "./astro/calculateChart";
import { chartCalcParams, chartSystemFromRow, type ChartSystem } from "./astro/vedic/system";
import { isResolvedZone, resolveBirthOffset } from "./astro/birthTimezone";

interface PgError { code?: string; message?: string }

/** PostgREST's "that column isn't in the schema" errors (update/insert vs select). */
export function isMissingColumnError(err: PgError | null | undefined): boolean {
  if (!err) return false;
  return err.code === "PGRST204" || err.code === "42703" || /column .* does not exist|schema cache/i.test(err.message || "");
}

/**
 * Run a write with the optional (post-migration) columns; if the database
 * doesn't have them yet, run it again without them.
 */
export async function writeWithOptionalColumns(
  run: (payload: Record<string, unknown>) => PromiseLike<{ error: PgError | null }>,
  required: Record<string, unknown>,
  optional: Record<string, unknown>,
): Promise<PgError | null> {
  const first = await run({ ...required, ...optional });
  if (!first.error) return null;
  if (!isMissingColumnError(first.error)) return first.error;
  const second = await run(required);
  return second.error;
}

/** Columns every chart save writes for the system (the first two predate the migration). */
export function systemColumns(sys: ChartSystem) {
  return {
    required: { zodiac_system: sys.zodiacSystem, ayanamsa: sys.ayanamsa },
    optional: { house_system: sys.houseSystem, node_type: sys.nodeType },
  };
}

/** Read the saved preference. Missing optional columns just mean "defaults". */
export async function loadChartSystemPreference(userId: string): Promise<Partial<Record<"zodiac_system" | "ayanamsa" | "house_system" | "node_type", string | null>>> {
  const out: Partial<Record<"zodiac_system" | "ayanamsa" | "house_system" | "node_type", string | null>> = {};
  // A read that fails must not answer "nothing chosen". Everything that asks
  // here goes on to rebuild a chart or save the answer, and "nothing chosen"
  // means Western: on a bad connection a Vedic reader's own choices were
  // written over with the defaults just by opening Account.
  const { data, error } = await supabase.from("profiles").select("zodiac_system, ayanamsa").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (data) Object.assign(out, data);
  const { data: extra, error: extraError } = await supabase.from("profiles").select("house_system, node_type").eq("id", userId).maybeSingle();
  // These two columns are optional: a database without them says so by name.
  if (extraError && !/house_system|node_type|column/i.test(extraError.message)) throw new Error(extraError.message);
  if (extra && !extraError) Object.assign(out, extra);
  return out;
}

/** Save the preference on the profile (used by Account, onboarding and new-chart). */
export async function saveChartSystemPreference(userId: string, sys: ChartSystem): Promise<PgError | null> {
  const { required, optional } = systemColumns(sys);
  return writeWithOptionalColumns(
    (payload) => supabase.from("profiles").update(payload).eq("id", userId),
    required, optional,
  );
}

interface BirthRow {
  id: string;
  name?: string | null;
  birth_date?: string | null;
  birth_time?: string | null;
  unknown_time?: boolean | null;
  latitude?: number | null;
  longitude?: number | null;
  city_name?: string | null;
  timezone?: string | null;
  synastry?: Record<string, unknown> | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function recalc(row: BirthRow, sys: ChartSystem): any | null {
  if (!row.birth_date || row.latitude == null || row.longitude == null) return null;
  try {
    return calculateChart({
      name: row.name || "",
      birthDate: row.birth_date,
      birthTime: row.birth_time || "12:00",
      unknownTime: row.unknown_time || !row.birth_time,
      latitude: row.latitude,
      longitude: row.longitude,
      cityName: row.city_name || undefined,
      timezone: row.timezone ?? null,
      ...chartCalcParams(sys),
    });
  } catch {
    return null;
  }
}

/** Stored chart columns for a freshly calculated chart. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function chartColumns(c: any) {
  return {
    // Only a resolved zone is written; an estimate (null) never overwrites one.
    ...(c.timezone ? { timezone: c.timezone } : {}),
    big_three: c.bigThree,
    planets: c.planets,
    houses: c.houses,
    aspects: c.aspects,
    special_points: c.specialPoints || null,
    midheaven: c.midheaven || null,
  };
}

/** Drop the per-browser copies of the old chart so nothing reads stale positions. */
export function clearCachedChartCopies(userId: string) {
  try {
    for (const k of ["chartResult", "mapped:chartData", "mapped:transits"]) sessionStorage.removeItem(k);
  } catch { /* storage unavailable */ }
  forgetTodaysReading(userId);
}

/** Today's horoscope was written for the old chart: drop this device's copy and skip the server's once. */
export function forgetTodaysReading(userId: string) {
  try { for (const k of ["mapped:almanac-transits", "mapped:chart-bigthree"]) sessionStorage.removeItem(k); } catch { /* storage unavailable */ }
  try {
    // Today's horoscope was written for the old system; the home page refetches
    // (with forceRefresh, see FORCE_HOROSCOPE_KEY) when this is gone.
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith("horoscope-v4-") && k.includes(userId)) localStorage.removeItem(k);
    }
    localStorage.setItem(FORCE_HOROSCOPE_KEY, "1");
  } catch { /* storage unavailable */ }
}

/** Set when the chart system changes; the home page bypasses the server's daily cache once. */
export const FORCE_HOROSCOPE_KEY = "mapped:horoscope-force-refresh";

export interface SyncResult {
  charts: number;
  connections: number;
  failed: number;
}

/**
 * Make `sys` the user's system: save the preference, then recalculate and
 * re-save their chart(s) and connections in it.
 */
export async function applyChartSystem(userId: string, sys: ChartSystem): Promise<SyncResult> {
  const result: SyncResult = { charts: 0, connections: 0, failed: 0 };
  const prefErr = await saveChartSystemPreference(userId, sys);
  if (prefErr) throw new Error(prefErr.message || "Couldn't save your setting.");

  const { required, optional } = systemColumns(sys);

  // Only the birth-data columns are needed to recalculate.
  const { data: charts } = await supabase
    .from("charts")
    .select("id, name, birth_date, birth_time, unknown_time, latitude, longitude, city_name, timezone")
    .eq("user_id", userId);
  for (const row of (charts || []) as BirthRow[]) {
    const c = recalc(row, sys);
    if (!c) { result.failed++; continue; }
    const err = await writeWithOptionalColumns(
      (payload) => supabase.from("charts").update(payload).eq("id", row.id),
      { ...chartColumns(c), ...required },
      { ...optional, ascendant: c.ascendant || null },
    );
    if (err) result.failed++; else result.charts++;
  }

  // Connections are compared against the user's chart (synastry, Dolly), so
  // they have to be in the same system.
  const { data: conns } = await supabase
    .from("connections")
    .select("id, name, birth_date, birth_time, unknown_time, latitude, longitude, city_name, timezone, synastry")
    .eq("user_id", userId);
  for (const row of (conns || []) as BirthRow[]) {
    const c = recalc(row, sys);
    if (!c) { result.failed++; continue; }
    // Stored synastry was computed from the old positions. Marking it version 0
    // reuses the Maps page's existing "stale synastry → recalculate on open" path.
    const synastry = row.synastry ? { ...row.synastry, version: 0 } : null;
    const err = await writeWithOptionalColumns(
      (payload) => supabase.from("connections").update(payload).eq("id", row.id),
      { ...chartColumns(c), synastry },
      { ...required, ...optional, ascendant: c.ascendant || null },
    );
    if (err) result.failed++; else result.connections++;
  }

  clearCachedChartCopies(userId);
  return result;
}

/**
 * The birthplace's real IANA zone, from /api/timezone (geo-tz needs the
 * server's boundary data). Null when the API cannot be reached — offline, or
 * the app without a connection — and the caller keeps the estimate it has,
 * which the chart page labels as an estimate.
 */
export async function fetchBirthTimezone(lat: number, lng: number, timeoutMs = 8000): Promise<string | null> {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(`/api/timezone?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`, ctrl ? { signal: ctrl.signal } : undefined);
    if (!res.ok) return null;
    const body = await res.json();
    return isResolvedZone(body?.timezone) ? body.timezone : null;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Set the zone the user's birth time is read in, and rebuild their chart on
 * it — the resolved zone for a chart saved before zones were stored, or the
 * user's own correction ("UTC-05:00", "LMT", another IANA zone).
 *
 * Like a birth-time change this moves the Ascendant and every house, so the
 * connections' stored synastry is marked stale the same way, and the cached
 * copies of the old chart are dropped.
 */
export async function applyBirthTimezone(userId: string, timezone: string): Promise<SyncResult> {
  const result: SyncResult = { charts: 0, connections: 0, failed: 0 };
  if (!isResolvedZone(timezone)) throw new Error("That isn't a time zone we recognise.");

  const sys = chartSystemFromRow(await loadChartSystemPreference(userId));
  const { required, optional } = systemColumns(sys);

  const { data: charts } = await supabase
    .from("charts")
    .select("id, name, birth_date, birth_time, unknown_time, latitude, longitude, city_name, timezone")
    .eq("user_id", userId);
  for (const row of (charts || []) as BirthRow[]) {
    const c = recalc({ ...row, timezone }, sys);
    if (!c) { result.failed++; continue; }
    const err = await writeWithOptionalColumns(
      (payload) => supabase.from("charts").update(payload).eq("id", row.id),
      { ...chartColumns(c), timezone, ...required },
      { ...optional, ascendant: c.ascendant || null },
    );
    if (err) result.failed++; else result.charts++;
  }

  await markSynastryStale(userId, result);
  clearCachedChartCopies(userId);
  return result;
}

/** Did the estimate behind a chart with no stored zone put the birth at a different moment than `zone` does? */
export function zoneMovesBirth(row: Pick<BirthRow, "birth_date" | "birth_time" | "latitude" | "longitude" | "timezone">, zone: string): boolean {
  if (!row.birth_date || row.latitude == null || row.longitude == null) return false;
  const [y, m, d] = row.birth_date.split("-").map(Number);
  const [hh, mm] = (row.birth_time || "12:00").split(":").map(Number);
  const offset = (tz: string | null | undefined) =>
    resolveBirthOffset(tz, row.latitude!, row.longitude!, y, m, d, hh + (mm || 0) / 60).offsetHours;
  return offset(row.timezone) !== offset(zone);
}

/**
 * The zone to read the user's own birth time in, for a page that shows a
 * birth-minute feature before the You page (which does the same) was opened.
 * A chart saved before zones were stored gets its real zone looked up and
 * saved. When the lookup can't be reached the stored value comes back as is.
 */
export async function resolveOwnBirthZone(userId: string, row: Omit<BirthRow, "id">): Promise<string | null> {
  const stored = row.timezone ?? null;
  if (isResolvedZone(stored) || row.latitude == null || row.longitude == null) return stored;
  const zone = await fetchBirthTimezone(row.latitude, row.longitude, 5000);
  if (!zone) return stored;
  try {
    if (zoneMovesBirth(row, zone)) await applyBirthTimezone(userId, zone);
    else await supabase.from("charts").update({ timezone: zone }).eq("user_id", userId);
  } catch (err) {
    console.warn("[zones] Couldn't save the birth time zone:", err);
  }
  return zone;
}

/**
 * People added to Connections before zones were stored (Oct 2026) have none,
 * so their birth time was read on an estimated zone. In places like Nashville
 * or Boise the estimate is an hour out, which moves their rising sign and
 * houses and can change their Human Design type. Look each one up once and
 * keep it on the row. A person whose birth moment moves is rebuilt, and their
 * stored synastry is marked stale so the Maps page recalculates it on open.
 *
 * Rows that can't be resolved (offline, no coordinates) come back unchanged.
 */
export async function fillConnectionZones<T extends BirthRow>(rows: T[], sys: ChartSystem): Promise<T[]> {
  const lookups = new Map<string, Promise<string | null>>();
  return Promise.all(rows.map(async (row) => {
    if (isResolvedZone(row.timezone) || row.latitude == null || row.longitude == null) return row;
    const key = `${row.latitude},${row.longitude}`;
    if (!lookups.has(key)) lookups.set(key, fetchBirthTimezone(row.latitude, row.longitude, 5000));
    const zone = await lookups.get(key)!;
    if (!zone) return row;
    const moved = zoneMovesBirth(row, zone);
    const filled: T = {
      ...row,
      timezone: zone,
      ...(moved && row.synastry ? { synastry: { ...row.synastry, version: 0 } } : {}),
    };
    try {
      const chart = moved ? recalc(filled, sys) : null;
      const { error } = await supabase
        .from("connections")
        .update({ ...(chart ? chartColumns(chart) : {}), timezone: zone, ...(moved ? { synastry: filled.synastry ?? null } : {}) })
        .eq("id", row.id);
      if (error) console.warn("[zones] Couldn't save a connection's time zone:", error.message);
    } catch (err) {
      console.warn("[zones] Couldn't save a connection's time zone:", err);
    }
    return filled;
  }));
}

/** Stored synastry was computed against the user's old chart; reuse the Maps page's stale path. */
async function markSynastryStale(userId: string, result: SyncResult) {
  const { data: conns } = await supabase
    .from("connections")
    .select("id, synastry")
    .eq("user_id", userId)
    .not("synastry", "is", null);
  for (const row of (conns || []) as { id: string; synastry: Record<string, unknown> | null }[]) {
    if (!row.synastry) continue;
    const { error } = await supabase
      .from("connections")
      .update({ synastry: { ...row.synastry, version: 0 } })
      .eq("id", row.id);
    if (error) result.failed++; else result.connections++;
  }
}

/**
 * Change the user's recorded birth time and rebuild their chart around it.
 *
 * The birth time is not a label either. Rising sign, every house cusp, the
 * angles and everything derived from them (astrocartography, profections,
 * the Lots) come out of the minute of birth — so writing a new time to
 * `profiles` without recalculating, which is all the rectification flow used
 * to do, leaves the chart the app actually reads still built on the old one.
 *
 * Passing null records that the time is unknown, which is a real answer rather
 * than an error: calculateChart falls back to noon and flags the chart so the
 * places that need an exact minute can say so.
 *
 * Connections are not recalculated — their own birth data has not changed —
 * but their stored synastry was computed against the user's OLD chart, so it
 * is marked stale the same way a zodiac switch marks it, and the Maps page
 * recomputes it on open.
 */
export async function applyBirthTime(userId: string, birthTime: string | null): Promise<SyncResult> {
  const result: SyncResult = { charts: 0, connections: 0, failed: 0 };

  const sys = chartSystemFromRow(await loadChartSystemPreference(userId));
  const { required, optional } = systemColumns(sys);

  const { data: charts } = await supabase
    .from("charts")
    .select("id, name, birth_date, birth_time, unknown_time, latitude, longitude, city_name, timezone")
    .eq("user_id", userId);

  // charts.birth_time is NOT NULL, and the rows written by onboarding record an
  // unknown time as "12:00" with unknown_time = true rather than as a null. So
  // "unknown" is stored the same way here: writing null would be rejected by
  // the column outright, and storing it differently from every existing row
  // would make unknown_time the only reliable signal in some rows and the
  // timestamp the signal in others.
  const storedTime = birthTime ?? "12:00";
  const unknown = !birthTime;

  for (const row of (charts || []) as BirthRow[]) {
    const c = recalc({ ...row, birth_time: storedTime, unknown_time: unknown }, sys);
    if (!c) { result.failed++; continue; }
    const err = await writeWithOptionalColumns(
      (payload) => supabase.from("charts").update(payload).eq("id", row.id),
      { ...chartColumns(c), birth_time: storedTime, unknown_time: unknown, ...required },
      { ...optional, ascendant: c.ascendant || null },
    );
    if (err) result.failed++; else result.charts++;
  }

  const { data: conns } = await supabase
    .from("connections")
    .select("id, synastry")
    .eq("user_id", userId)
    .not("synastry", "is", null);
  for (const row of (conns || []) as { id: string; synastry: Record<string, unknown> | null }[]) {
    if (!row.synastry) continue;
    const { error } = await supabase
      .from("connections")
      .update({ synastry: { ...row.synastry, version: 0 } })
      .eq("id", row.id);
    if (error) result.failed++; else result.connections++;
  }

  clearCachedChartCopies(userId);
  return result;
}
