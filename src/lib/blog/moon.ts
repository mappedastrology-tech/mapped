/** Small helpers for a moon phase post (components/blog/MoonArticle). */
import { getMoonPhaseFraction } from "@/lib/astro/currentSky";
import type { Guide, GuideSection, MoonFacts } from "@/lib/blog/guides";
import { FREE_SPECIAL_KINDS, PULL_INFO } from "@/lib/tarotSpecialDays";

const ZODIAC_SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const ART = ["new-moon", "waxing-crescent", "first-quarter", "waxing-gibbous", "full-moon", "waning-gibbous", "third-quarter", "waning-crescent"];
const WORDS = ["New Moon", "Thin crescent", "Half lit", "Nearly full", "Full Moon", "Shrinking", "Half lit", "Thin again"];
const NAMES = ["New Moon", "Moon", "First quarter Moon", "Moon", "Full Moon", "Moon", "Last quarter Moon", "Moon"];
const DAY = 86400000;

/** Which of the eight shapes the Moon has at a moment: 0 new, 2 half lit, 4 full, 6 half lit again. */
export const moonShape = (at: Date | string): number => Math.round(getMoonPhaseFraction(new Date(at)) * 8) % 8;
export const moonArt = (shape: number) => `/moons/${ART[shape]}.webp`;
export const moonWords = (shape: number) => WORDS[shape];
export const moonName = (shape: number) => NAMES[shape];
/** The evening of a day in the middle of the country, when people look up. */
export const eveningOf = (ymd: string) => new Date(`${ymd}T18:00:00-06:00`);

export const inZone = (at: Date | string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", ...o }).format(new Date(at));

/** The moon facts a post carries, kept on its first section so the table needs no new column. */
export const moonFacts = (g: Pick<Guide, "explainer_sections">): MoonFacts | null => (g.explainer_sections ?? []).find((s) => s.moon)?.moon ?? null;

/** Lines that start with "- ", without the dash. */
export const listOf = (body: string) => body.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2));
/** The paragraphs that aren't lists. */
export const introOf = (body: string) => body.split(/\n\n+/).filter((p) => !p.startsWith("- "));

/** "Get quiet. Sit somewhere." → its name and what to do. */
export function step(line: string): { name: string; text: string } {
  const m = /^([^.:?!]{1,40}[.:?!]) (.+)$/.exec(line);
  return m ? { name: m[1].replace(/[.:]$/, ""), text: m[2] } : { name: "", text: line };
}

export interface SignLine { sign: string; area: string; text: string }
/** "Aries: Career. Plant the job title." → the sign, its part of life and its line. */
export function signLines(s: GuideSection | undefined): SignLine[] {
  return listOf(s?.body ?? "").flatMap((l) => {
    const m = /^([A-Z][a-z]+): ([^.]+)\.?\s*(.*)$/.exec(l);
    return m && ZODIAC_SIGNS.includes(m[1]) ? [{ sign: m[1], area: m[2], text: m[3] }] : [];
  });
}

/** The four signs a moon lands on hardest are three signs apart, its own sign first. */
export function noticeMost(lines: SignLine[], sign: string): { most: SignLine[]; rest: SignLine[] } {
  const same = (l: SignLine) => ZODIAC_SIGNS.indexOf(l.sign) % 3 === ZODIAC_SIGNS.indexOf(sign) % 3;
  return { most: lines.filter(same).sort((a, b) => Number(b.sign === sign) - Number(a.sign === sign)), rest: lines.filter((l) => !same(l)) };
}

/** The tarot pull a free account gets for this moon: three cards around a new or full moon, one card a day otherwise. */
export function moonPull(at: string, shape: number): { name: string; cards: string[]; from: string; to: string } | null {
  const kind = shape === 0 ? "new-moon" : shape === 4 ? "full-moon" : null;
  if (!kind || !FREE_SPECIAL_KINDS.includes(kind)) return null;
  const near = (n: number) => inZone(new Date(new Date(at).getTime() + n * DAY), { month: "long", day: "numeric" });
  return { name: moonName(shape), cards: PULL_INFO[kind].positions.map((p) => p.name), from: near(-1), to: near(1) };
}
