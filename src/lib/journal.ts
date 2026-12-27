/**
 * Journal Service Layer — the chart-shaped journaling system.
 *
 * Features: auto-tagging, tier gating (8/month free), metadata pattern
 * surfacing, privacy zones, crisis detection, burn-after-writing.
 *
 * Storage: localStorage primary with Supabase sync.
 */

import { supabase } from "./supabase";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface JournalEntry {
  id: string;
  user_id: string;
  text: string;
  date: string; // YYYY-MM-DD (kept for backwards compat)
  created_at: string; // ISO
  updated_at: string; // ISO
  prompt_id: string | null;
  prompt_text: string | null;
  is_burn: boolean;
  is_voice: boolean;
  // Optional entry title (journal compose)
  title?: string;
  // Optional attached photo (compressed base64 data URL, stored on-device)
  image?: string;
  // Legacy compat
  prompt?: string;
  content?: string;
  mood?: string;
  celestial_context?: {
    moonPhase: string;
    zodiacSeason: string;
    planetaryDay: string;
    nakshatra: string;
  };

  // Auto-tags (sky metadata)
  tags: JournalTags;
  /** When this version was last seen in the account (ms). This device only. */
  synced_at?: number;
}

export interface JournalTags {
  moonPhase: string;
  planetaryDay: string;
  lordOfYear: string | null;
  activeTransits: string[];
  wordCount: number;
  timeOfDay: "morning" | "afternoon" | "evening" | "night";
  /** The entry's title, as the account keeps it (the table has no column for it). */
  title?: string;
}

export interface JournalReflection {
  id: string;
  user_id: string;
  cadence: "weekly" | "monthly" | "quarterly" | "yearly" | "new-year";
  period_start: string;
  period_end: string;
  content: string;
  entry_count: number;
  created_at: string;
}

export interface JournalPattern {
  id: string;
  type: "frequency" | "length" | "cyclical" | "event" | "topical" | "word_frequency";
  text: string;
  supportingEntryIds: string[];
  surfacedAt: string;
  dismissed: boolean;
}

export type FilterKey = "all" | "new_moon" | "full_moon" | "quarter_moon" | "by_planet_day" | "by_transit" | "by_lord" | "date_range";

// ─── Constants ───────────────────────────────────────────────────────────────

const JOURNAL_ENTRIES_KEY = "mapped:journal-entries";
/** Deleted here, but not yet from the account (offline, or it failed). */
const JOURNAL_DELETED_KEY = "mapped:journal-deleted";
/** Plenty for a decade of daily writing; the device runs out of room first. */
const LOCAL_ENTRY_LIMIT = 5000;
const JOURNAL_DISMISSED_KEY = "mapped:journal_dismissed_patterns";

export const FREE_MONTHLY_CAP = 8;

const PLANETARY_DAYS: Record<number, string> = {
  0: "Sun", 1: "Moon", 2: "Mars", 3: "Mercury", 4: "Jupiter", 5: "Venus", 6: "Saturn",
};

// ─── Auto-tagging ────────────────────────────────────────────────────────────

export function getTimeOfDay(hour: number): "morning" | "afternoon" | "evening" | "night" {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

export function getPlanetaryDay(date: Date): string {
  return PLANETARY_DAYS[date.getDay()] || "Sun";
}

export function autoTag(
  text: string,
  date: Date,
  moonPhase: string,
  lordOfYear: string | null,
  activeTransits: string[]
): JournalTags {
  return {
    moonPhase,
    planetaryDay: getPlanetaryDay(date),
    lordOfYear,
    activeTransits,
    wordCount: text.trim().split(/\s+/).filter(Boolean).length,
    timeOfDay: getTimeOfDay(date.getHours()),
  };
}

// ─── Entry CRUD ──────────────────────────────────────────────────────────────

export function getLocalEntries(): JournalEntry[] {
  try {
    const raw = localStorage.getItem(JOURNAL_ENTRIES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** False when the browser refused, which is nearly always photos filling it up. */
function saveLocalEntries(entries: JournalEntry[]): boolean {
  try {
    localStorage.setItem(JOURNAL_ENTRIES_KEY, JSON.stringify(entries.slice(0, LOCAL_ENTRY_LIMIT)));
    return true;
  } catch {
    return false;
  }
}

/** Saves an entry. False when it could not be kept, so the screen can say so. */
export function addEntry(entry: JournalEntry): boolean {
  const entries = getLocalEntries();
  entries.unshift(entry);
  if (!saveLocalEntries(entries)) return false;
  // Fire-and-forget Supabase backup (burn entries never leave the device)
  pushEntryToSupabase(entry).catch(() => {});
  return true;
}

/**
 * Saves a changed entry. False when it could not be kept.
 *
 * `was` is the entry as it stood on screen: if it has since gone from this
 * device (deleted in another tab), the edited words are kept as an entry
 * rather than dropped.
 */
export function updateEntry(id: string, text: string, title?: string, was?: JournalEntry): boolean {
  const entries = getLocalEntries();
  let idx = entries.findIndex((e) => e.id === id);
  if (idx < 0) {
    if (!was) return true;
    entries.unshift({ ...was });
    idx = 0;
    forgetDeleted([id]);
  }
  const entry = entries[idx];
  entry.text = text;
  entry.content = text;
  if (title !== undefined) entry.title = title.trim() || undefined;
  entry.updated_at = new Date().toISOString();
  entry.synced_at = undefined; // this version isn't in the account yet
  if (entry.tags) entry.tags.wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  if (!saveLocalEntries(entries)) return false;
  pushEntryToSupabase(entry).catch(() => {});
  return true;
}

export function deleteEntry(id: string) {
  const entries = getLocalEntries();
  const burnt = entries.find((e) => e.id === id)?.is_burn;
  saveLocalEntries(entries.filter((e) => e.id !== id));
  // Remembered until the account confirms, so a delete made offline still
  // happens and the entry can't come back on the next sync.
  if (!burnt) saveDeleted([...readDeleted(), id]);
  deleteEntryFromSupabase(id).catch(() => {});
}

/** Entries whose latest words are only on this device. */
export function unsentEntryCount(): number {
  return getLocalEntries().filter((e) => !e.is_burn && !e.synced_at).length;
}

function readDeleted(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(JOURNAL_DELETED_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch { return []; }
}

function saveDeleted(ids: string[]) {
  try {
    if (ids.length) localStorage.setItem(JOURNAL_DELETED_KEY, JSON.stringify([...new Set(ids)]));
    else localStorage.removeItem(JOURNAL_DELETED_KEY);
  } catch { /* storage full: the delete itself still runs */ }
}

function forgetDeleted(ids: string[]) {
  const gone = new Set(ids);
  saveDeleted(readDeleted().filter((x) => !gone.has(x)));
}

/** Note that the account now holds these versions, unless they changed since. */
function markSynced(sent: JournalEntry[]) {
  const at = new Map(sent.map((e) => [e.id, e.updated_at]));
  const now = Date.now();
  saveLocalEntries(getLocalEntries().map((e) => (at.has(e.id) && at.get(e.id) === e.updated_at ? { ...e, synced_at: now } : e)));
}

// ─── Unfinished entry ────────────────────────────────────────────────────────
//
// What someone is part way through writing, kept on this device until they
// save it, empty the page or start fresh. Under the "mapped:" prefix, so it is
// separate for each account and goes when they sign out. Never a photo (they
// fill the storage) and never a Burn entry (nothing about those is kept).

const JOURNAL_DRAFT_KEY = "mapped:journal-draft";

export interface JournalDraft {
  text: string;
  title: string;
  moods: string[];
  prompt: { id: string; text: string } | null;
  hadPhoto: boolean;
}

export function writeDraft(draft: JournalDraft): void {
  try {
    localStorage.setItem(JOURNAL_DRAFT_KEY, JSON.stringify(draft));
  } catch { /* storage full: Save will say so */ }
}

export function readDraft(): JournalDraft | null {
  try {
    const d = JSON.parse(localStorage.getItem(JOURNAL_DRAFT_KEY) || "null");
    if (!d || typeof d.text !== "string" || !d.text.trim()) return null;
    return {
      text: d.text,
      title: typeof d.title === "string" ? d.title : "",
      moods: Array.isArray(d.moods) ? d.moods.filter((m: unknown) => typeof m === "string") : [],
      prompt: d.prompt && typeof d.prompt.text === "string" ? d.prompt : null,
      hadPhoto: !!d.hadPhoto,
    };
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  try { localStorage.removeItem(JOURNAL_DRAFT_KEY); } catch { /* nothing kept */ }
}

// ─── Dual-write Sync (localStorage primary, Supabase durable backup) ─────────

/** Map a local entry to the journal_entries row shape (keyed by client_id). */
function entryToRow(entry: JournalEntry, userId: string) {
  return {
    user_id: userId,
    client_id: entry.id,
    date: entry.date || (entry.created_at || new Date().toISOString()).slice(0, 10),
    content: entry.text || entry.content || "",
    prompt: entry.prompt || entry.prompt_text || "",
    mood: entry.mood || null,
    celestial_context: entry.celestial_context || null,
    prompt_id: entry.prompt_id || null,
    prompt_text: entry.prompt_text || null,
    is_burn: false, // burn entries are never pushed
    is_voice: !!entry.is_voice,
    tags: entry.tags ? { ...entry.tags, title: entry.title } : entry.title ? { title: entry.title } : null,
    created_at: entry.created_at || new Date().toISOString(),
    updated_at: entry.updated_at || new Date().toISOString(),
  };
}

/**
 * Push a single entry to Supabase (fire-and-forget).
 * No-ops when signed out, offline, or for burn-after-writing entries —
 * those are a privacy promise and never leave the device.
 */
export async function pushEntryToSupabase(entry: JournalEntry): Promise<void> {
  try {
    if (entry.is_burn) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return; // Not logged in — skip silently

    const { error } = await supabase
      .from("journal_entries")
      .upsert(entryToRow(entry, session.user.id), { onConflict: "user_id,client_id" });
    if (!error) markSynced([entry]);
  } catch {
    // Network error — local copy is fine, will sync later
  }
}

/** Delete the Supabase row matching a local entry id (fire-and-forget). */
export async function deleteEntryFromSupabase(clientId: string): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;

    const { error } = await supabase
      .from("journal_entries")
      .delete()
      .eq("user_id", session.user.id)
      .eq("client_id", clientId);
    if (!error) forgetDeleted([clientId]);
  } catch {
    // Offline — nothing to do
  }
}

/** Map a journal_entries row back to the local JournalEntry shape. */
function rowToEntry(r: Record<string, unknown>): JournalEntry {
  const content = (r.content as string) || "";
  const createdAt = (r.created_at as string) || new Date().toISOString();
  const saved = r.tags as JournalTags | null;
  const tags = saved?.planetaryDay ? saved : {
    moonPhase: "unknown",
    planetaryDay: getPlanetaryDay(new Date(createdAt)),
    lordOfYear: null,
    activeTransits: [],
    wordCount: content.trim().split(/\s+/).filter(Boolean).length,
    timeOfDay: getTimeOfDay(new Date(createdAt).getHours()),
  };
  return {
    id: r.client_id as string,
    user_id: r.user_id as string,
    text: content,
    content,
    date: (r.date as string) || createdAt.slice(0, 10),
    created_at: createdAt,
    updated_at: (r.updated_at as string) || createdAt,
    prompt_id: (r.prompt_id as string) || null,
    prompt_text: (r.prompt_text as string) || null,
    prompt: (r.prompt as string) || (r.prompt_text as string) || undefined,
    mood: (r.mood as string) || undefined,
    celestial_context: (r.celestial_context as JournalEntry["celestial_context"]) || undefined,
    is_burn: false,
    is_voice: !!r.is_voice,
    title: saved?.title || undefined,
    tags,
  };
}

/** Every entry in the account. The API hands back 1,000 rows at most at a time. */
async function readAccountEntries(userId: string): Promise<Record<string, unknown>[]> {
  const PAGE = 1000;
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("journal_entries")
      .select("*")
      .eq("user_id", userId)
      .not("client_id", "is", null)
      .order("created_at", { ascending: false })
      .order("client_id")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...((data || []) as Record<string, unknown>[]));
    if ((data?.length ?? 0) < PAGE) return rows;
  }
}

export interface JournalPull {
  pushed: number;
  pulled: number;
  /** False when the account could not be read: what's here may not be all of it. */
  ok: boolean;
  entries: JournalEntry[];
}

/**
 * Full sync on login or app startup.
 *
 * The newest version of each entry wins, in both directions: an edit made
 * offline goes up, an edit made elsewhere comes down. An entry the account
 * once held and no longer does was deleted on another device, so it goes from
 * here too; one it never held is sent up. Photos live only on this device, so
 * they stay with the entry whichever version wins. Burn entries never sync.
 */
export async function pullJournalEntries(userId: string): Promise<JournalPull> {
  const none = (ok: boolean): JournalPull => ({ pushed: 0, pulled: 0, ok, entries: getLocalEntries() });
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user || session.user.id !== userId) return none(false);

    const deleted = readDeleted();
    if (deleted.length) {
      const { error } = await supabase.from("journal_entries").delete().eq("user_id", userId).in("client_id", deleted);
      if (!error) forgetDeleted(deleted);
    }

    const startedAt = Date.now();
    const remoteRows = await readAccountEntries(userId);

    // Everything from here to the save is in one go, so nothing written in
    // the meantime can be missed.
    const now = Date.now();
    const gone = new Set([...deleted, ...readDeleted()]);
    const local = getLocalEntries();
    const byId = new Map<string, JournalEntry>(local.map((e) => [e.id, e]));
    const remoteIds = new Set<string>();
    const toPush: JournalEntry[] = [];
    let pulled = 0;

    for (const row of remoteRows) {
      const remote = rowToEntry(row);
      if (gone.has(remote.id)) continue;
      remoteIds.add(remote.id);
      const existing = byId.get(remote.id);
      const theirs = Date.parse(remote.updated_at) || 0;
      const mine = existing ? Date.parse(existing.updated_at) || 0 : -1;
      if (theirs > mine) {
        byId.set(remote.id, { ...remote, image: existing?.image, title: remote.title ?? existing?.title, synced_at: now });
        pulled++;
      } else if (existing && mine > theirs) {
        toPush.push(existing);
      } else if (existing) {
        // A title from before the account kept them.
        if (existing.title && !remote.title) toPush.push(existing);
        byId.set(remote.id, { ...existing, synced_at: now });
      }
    }

    for (const e of local) {
      if (e.is_burn || remoteIds.has(e.id)) continue;
      // An empty answer is never taken as "everything was deleted".
      if (e.synced_at && e.synced_at < startedAt && remoteRows.length > 0) byId.delete(e.id);
      else toPush.push(e);
    }

    const merged = [...byId.values()].sort((a, b) =>
      (b.created_at || b.date || "").localeCompare(a.created_at || a.date || "")
    );
    saveLocalEntries(merged);

    if (toPush.length > 0) {
      const { error } = await supabase
        .from("journal_entries")
        .upsert(toPush.map((e) => entryToRow(e, userId)), { onConflict: "user_id,client_id" });
      if (!error) markSynced(toPush);
    }

    // `merged`, not what was stored: a full device still shows everything.
    return { pushed: toPush.length, pulled, ok: true, entries: merged };
  } catch {
    return none(false);
  }
}

export function getEntriesThisMonth(): number {
  const entries = getLocalEntries();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  return entries.filter((e) => new Date(e.created_at) >= monthStart).length;
}

export function canWriteEntry(tier: "free" | "mid"): boolean {
  if (tier !== "free") return true;
  return getEntriesThisMonth() < FREE_MONTHLY_CAP;
}

export function getRemainingEntries(tier: "free" | "mid"): number | null {
  if (tier !== "free") return null;
  return Math.max(0, FREE_MONTHLY_CAP - getEntriesThisMonth());
}

// ─── Supabase Sync (backwards compatible) ────────────────────────────────────

export async function getJournalEntry(userId: string, date: string): Promise<JournalEntry | null> {
  try {
    const { data, error } = await supabase
      .from("journal_entries")
      .select("*")
      .eq("user_id", userId)
      .eq("date", date)
      .single();
    if (!error && data) return data as JournalEntry;
  } catch { /* Supabase unavailable */ }

  const lsEntries = getLocalEntries();
  return lsEntries.find((e) => e.date === date) || null;
}

export async function saveJournalEntry(
  userId: string,
  date: string,
  content: string,
  prompt: string,
  mood?: string,
  celestialContext?: JournalEntry["celestial_context"]
): Promise<JournalEntry | null> {
  const now = new Date().toISOString();
  const localEntry: JournalEntry = {
    id: `local-${date}-${Date.now()}`,
    user_id: userId,
    date,
    text: content,
    content,
    prompt: prompt || "(no prompt)",
    prompt_id: null,
    prompt_text: prompt || null,
    mood: mood || undefined,
    celestial_context: celestialContext || undefined,
    is_burn: false,
    is_voice: false,
    tags: autoTag(content, new Date(), celestialContext?.moonPhase || "unknown", null, []),
    created_at: now,
    updated_at: now,
  };

  // Save to localStorage
  addEntry(localEntry);

  // Try Supabase
  try {
    const { data: existingRow } = await supabase
      .from("journal_entries")
      .select("id")
      .eq("user_id", userId)
      .eq("date", date)
      .maybeSingle();

    const payload = {
      user_id: userId,
      date,
      content,
      prompt: prompt || "(no prompt)",
      mood: mood || null,
      celestial_context: celestialContext || null,
      updated_at: now,
    };

    if (existingRow) {
      const { user_id: _uid, date: _d, ...updatePayload } = payload;
      void _uid; void _d;
      await supabase.from("journal_entries").update(updatePayload).eq("user_id", userId).eq("date", date);
    } else {
      await supabase.from("journal_entries").insert(payload);
    }
  } catch { /* Supabase failed, localStorage is the fallback */ }

  return localEntry;
}

export async function getJournalEntries(
  userId: string,
  limit = 30,
  offset = 0
): Promise<JournalEntry[]> {
  let dbEntries: JournalEntry[] = [];
  try {
    const { data, error } = await supabase
      .from("journal_entries")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .range(offset, offset + limit - 1);
    if (!error && data) dbEntries = data as JournalEntry[];
  } catch { /* Supabase unavailable */ }

  // Merge localStorage
  const lsEntries = getLocalEntries();
  for (const lse of lsEntries) {
    if (!dbEntries.some((e) => e.date === lse.date)) {
      dbEntries.push(lse);
    }
  }
  dbEntries.sort((a, b) => (b.created_at || b.date).localeCompare(a.created_at || a.date));
  return dbEntries;
}

export async function getJournalEntriesForPeriod(
  userId: string,
  startDate: string,
  endDate: string
): Promise<JournalEntry[]> {
  const { data, error } = await supabase
    .from("journal_entries")
    .select("*")
    .eq("user_id", userId)
    .gte("date", startDate)
    .lte("date", endDate)
    .order("date", { ascending: true });
  if (error) return [];
  return (data || []) as JournalEntry[];
}

// ─── Reflections (kept for backwards compat) ─────────────────────────────────

export async function getReflections(
  userId: string,
  cadence?: JournalReflection["cadence"]
): Promise<JournalReflection[]> {
  let query = supabase
    .from("journal_reflections")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (cadence) query = query.eq("cadence", cadence);
  const { data, error } = await query.limit(20);
  if (error) return [];
  return (data || []) as JournalReflection[];
}

export async function saveReflection(
  userId: string,
  cadence: JournalReflection["cadence"],
  periodStart: string,
  periodEnd: string,
  content: string,
  entryCount: number
): Promise<JournalReflection | null> {
  const { data, error } = await supabase
    .from("journal_reflections")
    .insert({ user_id: userId, cadence, period_start: periodStart, period_end: periodEnd, content, entry_count: entryCount })
    .select()
    .single();
  if (error) return null;
  return data as JournalReflection;
}

// ─── Filtered Views ──────────────────────────────────────────────────────────

export function filterEntries(entries: JournalEntry[], filter: FilterKey, filterValue?: string): JournalEntry[] {
  switch (filter) {
    case "all": return entries;
    case "new_moon": return entries.filter((e) => e.tags?.moonPhase === "new");
    case "full_moon": return entries.filter((e) => e.tags?.moonPhase === "full");
    case "quarter_moon": return entries.filter((e) => e.tags?.moonPhase === "first-quarter" || e.tags?.moonPhase === "last-quarter");
    case "by_planet_day": return entries.filter((e) => e.tags?.planetaryDay === filterValue);
    case "by_transit": return entries.filter((e) => e.tags?.activeTransits?.includes(filterValue || ""));
    case "by_lord": return entries.filter((e) => e.tags?.lordOfYear === filterValue);
    case "date_range":
      if (filterValue) {
        const [start, end] = filterValue.split("|");
        return entries.filter((e) => e.created_at >= start && e.created_at <= end);
      }
      return entries;
    default: return entries;
  }
}

// ─── Metadata Pattern Surfacing (mid+) ───────────────────────────────────────

export function surfaceMetadataPatterns(entries: JournalEntry[]): JournalPattern[] {
  if (entries.length < 5) return [];
  const patterns: JournalPattern[] = [];
  const now = new Date();
  const validEntries = entries.filter((e) => e.tags);

  // Full moon frequency
  const fullMoonEntries = validEntries.filter((e) => e.tags.moonPhase === "full");
  if (fullMoonEntries.length >= 3) {
    patterns.push({
      id: "pat_full_moon_freq", type: "frequency",
      text: `You've written ${fullMoonEntries.length} entries on full moons — ${Math.round(fullMoonEntries.length / validEntries.length * 100)}% of your journal.`,
      supportingEntryIds: fullMoonEntries.map((e) => e.id),
      surfacedAt: now.toISOString(), dismissed: false,
    });
  }

  // Length by moon phase
  const avgLength = validEntries.reduce((s, e) => s + (e.tags.wordCount || 0), 0) / validEntries.length;
  const fullMoonAvg = fullMoonEntries.length > 0
    ? fullMoonEntries.reduce((s, e) => s + (e.tags.wordCount || 0), 0) / fullMoonEntries.length : 0;
  if (fullMoonAvg > avgLength * 1.4 && fullMoonEntries.length >= 3) {
    patterns.push({
      id: "pat_full_moon_length", type: "length",
      text: `Your full moon entries are ${(fullMoonAvg / avgLength).toFixed(1)}x longer than average.`,
      supportingEntryIds: fullMoonEntries.map((e) => e.id),
      surfacedAt: now.toISOString(), dismissed: false,
    });
  }

  // On this day last year
  const oneYearAgo = new Date(now);
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  const nearbyEntry = validEntries.find((e) => {
    const d = new Date(e.created_at);
    return Math.abs(d.getTime() - oneYearAgo.getTime()) < 3 * 24 * 60 * 60 * 1000;
  });
  if (nearbyEntry) {
    const text = nearbyEntry.text || nearbyEntry.content || "";
    const preview = text.slice(0, 60);
    patterns.push({
      id: "pat_this_day_last_year", type: "cyclical",
      text: `On this day last year, you wrote: "${preview}${text.length > 60 ? "..." : ""}"`,
      supportingEntryIds: [nearbyEntry.id],
      surfacedAt: now.toISOString(), dismissed: false,
    });
  }

  // Time of day pattern
  const timeGroups = validEntries.reduce((acc, e) => {
    const t = e.tags.timeOfDay || "night";
    acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const topTime = Object.entries(timeGroups).sort((a, b) => b[1] - a[1])[0];
  if (topTime && topTime[1] > validEntries.length * 0.45) {
    patterns.push({
      id: "pat_time_of_day", type: "frequency",
      text: `You write most entries in the ${topTime[0]}. ${topTime[1]} out of ${validEntries.length} total.`,
      supportingEntryIds: validEntries.filter((e) => e.tags.timeOfDay === topTime[0]).map((e) => e.id),
      surfacedAt: now.toISOString(), dismissed: false,
    });
  }

  // Planet day clustering
  const dayGroups = validEntries.reduce((acc, e) => {
    const d = e.tags.planetaryDay || "Sun";
    acc[d] = (acc[d] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const topDay = Object.entries(dayGroups).sort((a, b) => b[1] - a[1])[0];
  if (topDay && topDay[1] >= 4 && topDay[1] > validEntries.length / 7 * 1.5) {
    patterns.push({
      id: `pat_day_${topDay[0].toLowerCase()}`, type: "frequency",
      text: `You write most on ${topDay[0]} days — ${topDay[1]} entries, more than any other day of the week.`,
      supportingEntryIds: validEntries.filter((e) => e.tags.planetaryDay === topDay[0]).map((e) => e.id),
      surfacedAt: now.toISOString(), dismissed: false,
    });
  }

  // Load dismissed patterns
  const dismissed = getDismissedPatterns();
  return patterns.filter((p) => !dismissed.has(p.id)).slice(0, 10);
}

function getDismissedPatterns(): Set<string> {
  try {
    const raw = localStorage.getItem(JOURNAL_DISMISSED_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch { return new Set(); }
}

export function dismissPattern(patternId: string) {
  const dismissed = getDismissedPatterns();
  dismissed.add(patternId);
  localStorage.setItem(JOURNAL_DISMISSED_KEY, JSON.stringify([...dismissed]));
}

// ─── Privacy & Copy ──────────────────────────────────────────────────────────

export const JOURNAL_PRIVACY_COPY = {
  welcome: `This isn't a productivity tool. It's a place where the chart asks the question and you answer.\n\nEvery entry stamps with what's happening in the sky — moon phase, planet day, what's hitting your chart. Over time, patterns surface. Your journaling becomes a record of your life through astrology.\n\nYou can write or speak. Your entries are yours, they are never trained on and never sold. When you talk to Dolly she is given them, so she can answer from what you've actually written \u2014 and anything you burn is never stored at all.`,

  /*
   * This used to promise "Mapped doesn't read your entries unless you
   * specifically ask us to", which stopped being true when Dolly started
   * being sent the journal with every message. Nothing renders this constant
   * today \u2014 but a false promise sitting in the codebase is a false promise
   * one import away from the screen.
   */
  privacyPromise: `Your journal is yours. We never train on your content, and we never share or sell it. Dolly is given your entries when you talk to her, so she can answer from what you've written; anything you burn is never stored at all. You can delete anything, export everything.`,

  textPatternOptIn: `To surface deeper patterns — like "you mention your mother more during Cancer transits" — Mapped needs to read your entries. We process them privately, never train on them, and you can turn this off at any time. Want to enable deeper patterns?`,

  burnConfirmation: `Your words have left no trace.`,

  firstEntrySaved: `Saved. This entry will live in your journal forever, tagged with what was happening in the sky today. Come back when you have something else to say.`,

  capReached: (remaining: number) =>
    remaining === 0
      ? `You've used all 8 entries this month. Upgrade to mid for unlimited journaling + pattern surfacing.`
      : `${remaining} entries remaining this month.`,
};

// ─── Crisis Detection ────────────────────────────────────────────────────────

/**
 * Kept as a name the journal already imports; the logic lives in lib/crisis.ts.
 *
 * This used to be its own nine-phrase list with no guard against figures of
 * speech and a straight apostrophe in "don't want to be here" — which a phone
 * keyboard does not produce, so the most likely spelling of one of its own
 * phrases never matched on the platform this ships to. Two detectors also
 * meant two standards for the same question. One list, one set of tests.
 */
export { detectCrisis as detectCrisisContent } from "@/lib/crisis";

export const CRISIS_RESPONSE = {
  // The wording and the resources now come from lib/crisis.ts (CrisisCard
  // renders them), so this only carries what the journal adds: what to do
  // next. "Talk to Dolly" is deliberately gone — it could lead straight to a
  // paywall or a daily limit, which is the failure the crisis work exists to
  // remove.
  options: ["Just rest", "I'm okay"] as const,
};

// ─── Legacy compat ───────────────────────────────────────────────────────────

export function buildJournalPromptContext(horoscope: string, celestial: {
  moonPhase: string;
  zodiacSeason: string;
  planetaryDay: string;
  nakshatra: string;
  nakshatraQuality: string;
}): string {
  return `Today's horoscope: "${horoscope}"
Moon phase: ${celestial.moonPhase}
Zodiac season: ${celestial.zodiacSeason}
Planetary day: ${celestial.planetaryDay}
Nakshatra: ${celestial.nakshatra} (${celestial.nakshatraQuality})`;
}
