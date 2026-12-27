import { supabase } from "./supabase";
import { clearCachedChartCopies, forgetTodaysReading, isMissingColumnError, saveChartSystemPreference } from "./chartSystemSync";
import { chartSystemFromChart } from "./astro/vedic/system";

/**
 * Save a chart to Supabase.
 *
 * This takes the full chart data (from the Python calculation) plus
 * any interpretations from Claude, and stores it in the "charts" table
 * linked to the user's account.
 *
 * Returns the saved chart's ID, or throws an error.
 */

interface ChartData {
  name: string;
  birthDate: string;
  birthTime: string;
  unknownTime?: boolean;
  cityName?: string;
  latitude: number;
  longitude: number;
  /** The birthplace's IANA zone (or a user override); null when it could not be resolved. */
  timezone?: string | null;
  zodiacSystem?: string;
  ayanamsa?: string;
  houseSystem?: string;
  nodeType?: string;
  ascendant?: unknown | null;
  bigThree: { sun: string; moon: string; rising: string };
  planets: unknown[];
  houses: unknown[];
  aspects: unknown[];
  specialPoints?: unknown[];
  midheaven?: unknown | null;
}

interface Interpretations {
  sun: string;
  moon: string;
  rising: string;
}

export async function saveChart(
  userId: string,
  chartData: ChartData,
  interpretations?: Interpretations | null
): Promise<string> {
  const sys = chartSystemFromChart(chartData);
  const row = {
    user_id: userId,
    name: chartData.name,
    birth_date: chartData.birthDate,
    birth_time: chartData.birthTime,
    unknown_time: chartData.unknownTime || false,
    city_name: chartData.cityName || null,
    latitude: chartData.latitude,
    longitude: chartData.longitude,
    timezone: chartData.timezone || null,
    big_three: chartData.bigThree,
    planets: chartData.planets,
    houses: chartData.houses,
    aspects: chartData.aspects,
    special_points: chartData.specialPoints || null,
    midheaven: chartData.midheaven || null,
    zodiac_system: sys.zodiacSystem,
    ayanamsa: sys.ayanamsa,
    interpretations: interpretations || null,
  };
  // Added by migration 20260921_vedic_chart_system.sql. Until it is applied
  // the insert is retried without them (defaults are derived from zodiac_system).
  const optional = {
    house_system: sys.houseSystem,
    node_type: sys.nodeType,
    ascendant: chartData.ascendant || null,
  };

  let { data, error } = await supabase.from("charts").insert({ ...row, ...optional }).select("id").single();
  if (error && isMissingColumnError(error)) {
    ({ data, error } = await supabase.from("charts").insert(row).select("id").single());
  }

  if (error) {
    // PostgrestError fields aren't enumerable, so logging `error` directly
    // prints `{}`. Build a string with the useful parts instead.
    // Use console.warn (not console.error) so Next.js's dev overlay doesn't
    // pop up — the caller's try/catch already surfaces the message in the UI.
    const parts = [
      error.message,
      error.code ? `[${error.code}]` : null,
      error.details ? `— ${error.details}` : null,
      error.hint ? `(${error.hint})` : null,
    ].filter(Boolean);
    const human = parts.join(" ") || "Failed to save chart. Please try again.";
    if (process.env.NODE_ENV !== "production") {
      console.warn("[saveChart]", human);
    }
    throw new Error(error.message || error.details || error.hint || human);
  }

  // The user's own chart defines their preference: keep the profile in step so
  // Account shows (and re-applies) the system their chart really uses.
  try { await saveChartSystemPreference(userId, sys); } catch { /* non-fatal */ }

  // Corrected birth details mean today's reading was for someone else's chart.
  forgetTodaysReading(userId);

  return data!.id;
}

/**
 * Where a chart waits when the account already has its own (sessionStorage).
 * Not "chartResult": most screens read that key as the person's own chart.
 */
export const OTHER_CHART_KEY = "otherChart";

/** Does this account already have a chart? Throws when it can't be checked. */
export async function hasSavedChart(userId: string): Promise<boolean> {
  const { data, error } = await supabase.from("charts").select("id").eq("user_id", userId).limit(1);
  if (error) throw new Error(error.message || "Couldn't check your saved chart. Please try again.");
  return !!data?.length;
}

/**
 * Save a chart made before signing in, but never over one they already have.
 *
 * Screens read the newest chart as "yours". Someone who made a friend's chart
 * signed out, then signed in, found the friend's chart in place of their own.
 *
 * Returns the new chart's ID, or null when their own chart was kept.
 */
export async function saveChartIfNone(
  userId: string,
  chartData: ChartData,
  interpretations?: Interpretations | null
): Promise<string | null> {
  if (await hasSavedChart(userId)) return null;
  return saveChart(userId, chartData, interpretations);
}

/**
 * Update (replace) a user's existing chart.
 *
 * Saves the new one first and only then removes the old. The other way round,
 * a connection that dropped in between left the person with no chart at all.
 * If the removal fails nothing is lost: every screen reads the newest chart.
 */
export async function updateChart(
  userId: string,
  chartData: ChartData,
  interpretations?: Interpretations | null
): Promise<string> {
  const id = await saveChart(userId, chartData, interpretations);

  const { error } = await supabase
    .from("charts")
    .delete()
    .eq("user_id", userId)
    .neq("id", id);
  if (error) console.warn("[updateChart] old chart not removed:", error.message);

  // Today's horoscope and the other copies in this browser describe the old one.
  clearCachedChartCopies(userId);
  return id;
}
