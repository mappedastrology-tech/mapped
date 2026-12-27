/**
 * "For your chart": how today's moving planets touch the reader's own birth
 * chart, in sentences a first-time reader can use.
 *
 * The Almanac used to look for this in sessionStorage under "mapped:transits",
 * expecting an object with a summary. Home saves an ARRAY of aspects there, so
 * the lookup never matched and every reader got the same general line. This
 * works the transits out from the saved chart instead (the same calculation
 * the /api/transits route runs), keeps them for the day, and turns the
 * closest ones into sentences.
 */

import { chartSystemFromRow, transitParams } from "@/lib/astro/vedic/system";

export interface PersonalAspect {
  transitPlanet: string;
  natalPlanet: string;
  aspect: string;
  orb: number;
}

const CACHE_KEY = "mapped:almanac-transits";

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function clean(list: unknown): PersonalAspect[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((a): a is PersonalAspect =>
      !!a && typeof a === "object"
      && typeof (a as PersonalAspect).transitPlanet === "string"
      && typeof (a as PersonalAspect).natalPlanet === "string"
      && typeof (a as PersonalAspect).aspect === "string"
      && typeof (a as PersonalAspect).orb === "number")
    .map((a) => ({ transitPlanet: a.transitPlanet, natalPlanet: a.natalPlanet, aspect: a.aspect, orb: a.orb }));
}

/**
 * Today's aspects to the signed-in user's chart. Null when they have no chart
 * (the page then offers to add one); throws when it couldn't be read, so a
 * dropped connection isn't taken for having no chart.
 */
export async function loadPersonalAspects(userId: string, day: Date): Promise<PersonalAspect[] | null> {
  const key = localDateKey(day);
  try {
    const cached = sessionStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as { userId?: string; date?: string; aspects?: unknown };
      if (parsed.userId === userId && parsed.date === key) return clean(parsed.aspects);
    }
  } catch { /* no cache */ }

  const { supabase } = await import("@/lib/supabase");
  const { data: rows, error } = await supabase
    .from("charts")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) throw error;
  const row = rows?.[0] as Record<string, unknown> | undefined;
  if (!row || !Array.isArray(row.planets) || !row.planets.length) return null;

  const { calculateTransits } = await import("@/lib/astro/calculateTransits");
  const system = chartSystemFromRow(row as unknown as Parameters<typeof chartSystemFromRow>[0]);
  const result = calculateTransits({
    natalPlanets: row.planets,
    natalHouses: Array.isArray(row.houses) ? row.houses : [],
    transitDate: key,
    ...transitParams(system),
  } as unknown as Parameters<typeof calculateTransits>[0]) as { transitAspects?: unknown };
  // With no birth time the Moon's place is a guess and there is no rising sign,
  // so nothing is said about either.
  const { chartForAi } = await import("@/lib/chartForAi");
  const sure = await chartForAi(row, result);
  const aspects = clean(sure.transits?.transitAspects);
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ userId, date: key, aspects })); } catch { /* full */ }
  return aspects;
}

/** What each moving planet brings to the day. */
const TODAY_PLANET: Record<string, string> = {
  Sun: "the Sun, which sets the day's main focus",
  Moon: "the Moon, which sets today's mood",
  Mercury: "Mercury, the planet of conversations and messages",
  Venus: "Venus, the planet of affection and pleasure",
  Mars: "Mars, the planet of energy and pressure",
  Jupiter: "Jupiter, the planet of luck and room to grow",
  Saturn: "Saturn, the planet of hard work and limits",
  Uranus: "Uranus, the planet of surprises",
  Neptune: "Neptune, the planet of dreams and confusion",
  Pluto: "Pluto, the planet of deep change",
};

/** What each point in the reader's own chart stands for: [name, meaning]. */
const NATAL_POINT: Record<string, [string, string]> = {
  Sun: ["your Sun", "the part of you that is about who you are and what you want"],
  Moon: ["your Moon", "the part of you that is about your moods and what makes you feel safe"],
  Mercury: ["your Mercury", "the part of you that is about how you think and talk"],
  Venus: ["your Venus", "the part of you that is about what you love and enjoy"],
  Mars: ["your Mars", "the part of you that is about your drive and your temper"],
  Jupiter: ["your Jupiter", "the part of you that is about your hopes and generosity"],
  Saturn: ["your Saturn", "the part of you that is about your responsibilities and limits"],
  Uranus: ["your Uranus", "the part of you that wants freedom"],
  Neptune: ["your Neptune", "the part of you that is about imagination and ideals"],
  Pluto: ["your Pluto", "the part of you that holds on tight"],
  Ascendant: ["your rising sign", "the part of you that is about how you come across"],
  Midheaven: ["your Midheaven", "the part of you that is about work and reputation"],
  Chiron: ["your Chiron", "an old sore spot"],
  "North Node": ["your North Node", "the direction you are growing in"],
};

const FAST = ["Moon", "Sun", "Mercury", "Venus", "Mars"];

function aspectKind(aspect: string): "easy" | "hard" | "meet" | null {
  const a = aspect.toLowerCase();
  if (a.startsWith("conj")) return "meet";
  if (a.startsWith("trine") || a.startsWith("sextile")) return "easy";
  if (a.startsWith("square") || a.startsWith("oppos")) return "hard";
  return null;
}

function usable(a: PersonalAspect): boolean {
  return !!TODAY_PLANET[a.transitPlanet] && !!NATAL_POINT[a.natalPlanet] && !!aspectKind(a.aspect);
}

/** A few sentences about one aspect, saying what it means for the reader. */
export function aspectSentence(a: PersonalAspect): string {
  const today = TODAY_PLANET[a.transitPlanet];
  const [name, meaning] = NATAL_POINT[a.natalPlanet];
  const kind = aspectKind(a.aspect);
  const where = `In your birth chart, ${name} is ${meaning}.`;
  if (kind === "meet") return `Today ${today}, sits right on ${name}. ${where} That part of your life is in the spotlight today, so notice what comes up there.`;
  if (kind === "easy") return `Today ${today}, works easily with ${name}. ${where} Things in that area should go more smoothly than usual.`;
  return `Today ${today}, rubs against ${name}. ${where} Expect a little friction there, and give yourself extra patience.`;
}

/** The one aspect most worth mentioning today, preferring the fast planets. */
export function headlineAspect(aspects: PersonalAspect[]): PersonalAspect | null {
  const list = aspects.filter(usable).sort((x, y) => x.orb - y.orb);
  return list.find((a) => FAST.includes(a.transitPlanet)) ?? list[0] ?? null;
}

/**
 * The aspect that bears on one kind of activity: one that involves the
 * activity's planet, either moving today or in the reader's chart. Null when
 * nothing touches it, so the screen says nothing rather than something made up.
 */
export function aspectForPlanet(aspects: PersonalAspect[], planet: string | undefined): PersonalAspect | null {
  if (!planet) return null;
  const list = aspects
    .filter(usable)
    .filter((a) => a.transitPlanet === planet || a.natalPlanet === planet)
    .sort((x, y) => x.orb - y.orb);
  return list[0] ?? null;
}
