/**
 * The text blocks that make up Dolly's picture of a user — their birth chart,
 * today's sky, what is coming up, and the plan facts.
 *
 * Moved out of api/dolly/route.ts so it can be tested without a request.
 * Server-side only in practice (the route imports it), but nothing here is
 * secret.
 *
 * The one idea that runs through all of it: every block says WHEN it is true.
 * Dolly called a natal retrograde Jupiter "retrograde right now" and a
 * September 2027 square "currently" (Dec 13 2026 panel run), because the
 * prompt mixed the birth chart, today's transits and future dates under
 * headings that never said which was which. Each block now opens with one of
 * three labels, and the system prompt ties "now" / "currently" to the middle
 * one only:
 *
 *   NATAL (birth chart, permanent)
 *   TRANSITING NOW (<date>)
 *   UPCOMING (dated)
 */

import { natalPointsLabel } from "@/lib/transitFormat";
import { chartSystemFromChart } from "@/lib/astro/vedic/system";
import { HOUSE_SYSTEM_LABELS } from "@/lib/astro/vedic/houses";
import { rulerLabel } from "@/lib/rulerships";
import { getMoonLongitude, nextMoonEventInstant } from "@/lib/astro/currentSky";
import { isCertain, type EitherSigns, type Untimed } from "@/lib/dollyUntimed";
import { jdFromDate, normalizeAyanamsa, toSidereal } from "@/lib/astro/vedic/ayanamsa";
import {
  TIERS,
  TRIAL_DAYS,
  FEATURES,
  FREE_PLAN_INCLUDES,
  type TierLevel,
} from "@/lib/tier";
import { AI_TIER_MULTIPLIER, AI_MULTIPLIER_WORD } from "@/lib/ai/dailyLimits";

/* ─── Shapes the client sends ─── */

export interface MoonRangeContext {
  /** Moon sign at 00:00 local on the birth date (abbreviation, e.g. "Leo"). */
  start: string;
  /** Moon sign at 23:59 local. */
  end: string;
  changesSign: boolean;
}

export interface ChartContext {
  bigThree?: { sun: string; moon: string; rising: string };
  planets?: { name: string; sign: string; position: number; house: string | null; retrograde: boolean }[];
  houses?: { number: number; sign: string; position: number }[];
  specialPoints?: { name: string; sign: string; position: number; house: string | null }[];
  birthDate?: string;
  birthTime?: string;
  /** True when the birth time is not known and the chart is cast for a placeholder time. */
  unknownTime?: boolean;
  /**
   * For an unknown birth time: the Moon's sign at both ends of the birth date
   * (lib/astro/moonRange, the same check the /you screen shows). When
   * changesSign is true the Moon is one of two signs and Dolly must say so.
   */
  moonRange?: MoonRangeContext | null;
  /** For an unknown birth time: every point that changed sign that day, with both signs. */
  eitherSign?: EitherSigns | null;
  /** Exact Ascendant / MC. Needed because with whole-sign houses the house-1 cusp is 0° of the sign. */
  ascendant?: { sign: string; position: number } | null;
  midheaven?: { sign: string; position: number } | null;
  /** Descendant, IC, Part of Fortune, Vertex and the four main asteroids (lib/dollyChart). */
  extraPoints?: { name: string; sign: string; position: number; house: number | string | null; retrograde?: boolean }[];
  zodiacSystem?: string;
  ayanamsa?: string;
  houseSystem?: string;
  nodeType?: string;
  ayanamsaDegrees?: number;
}

export interface TransitContext {
  transitDate?: string;
  transitAspects?: {
    transitPlanet: string;
    transitSign: string;
    natalPlanet: string;
    alsoNatal?: string[];
    aspect: string;
    orb: number;
    transitHouse: number;
  }[];
}

/* ─── Small helpers ─── */

export const SIGN_FULL: Record<string, string> = {
  Ari: "Aries", Tau: "Taurus", Gem: "Gemini", Can: "Cancer",
  Leo: "Leo", Vir: "Virgo", Lib: "Libra", Sco: "Scorpio",
  Sag: "Sagittarius", Cap: "Capricorn", Aqu: "Aquarius", Pis: "Pisces",
};
const SIGN_ABBR = Object.keys(SIGN_FULL);

export function expandSign(s: string): string {
  return SIGN_FULL[s] || SIGN_FULL[s?.slice(0, 3)] || s;
}

/** 0–11 for "Ari"/"Aries" etc., -1 when unrecognised. */
function signIndex(s: string | undefined | null): number {
  return SIGN_ABBR.indexOf(String(s ?? "").slice(0, 3));
}

function ordinalHouse(h: string | number): string {
  const n = typeof h === "string" ? parseInt(h, 10) : h;
  if (isNaN(n)) return `${h}`;
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

/** Rahu/Ketu are the Jyotish names for the lunar nodes; use them for sidereal charts. */
function nodeLabel(name: string, zodiac: string): string {
  if (zodiac !== "sidereal") return name;
  if (name === "North Node") return "Rahu (North Node)";
  if (name === "South Node") return "Ketu (South Node)";
  return name;
}

/** "2026-12-13" in UTC — the server has no idea of the reader's timezone. */
export function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/* ─── NATAL ─── */

export function buildChartSummary(chart: ChartContext, userName?: string): string {
  if (!chart?.bigThree) return "";

  const lines: string[] = [];
  lines.push(`## NATAL (birth chart, permanent) — ${userName || "User"}'s birth chart`);
  lines.push(
    "Everything in this section describes the sky at the moment they were born. It never changes and none of it is happening now — "
    + "a retrograde here was retrograde at birth.",
  );

  const unknownTime = !!chart.unknownTime;
  if (chart.birthDate) {
    if (unknownTime) {
      lines.push(`Born: ${chart.birthDate}, birth time UNKNOWN (the chart is cast for a placeholder time).`);
    } else {
      lines.push(`Born: ${chart.birthDate}${chart.birthTime ? ` at ${chart.birthTime}` : ""}`);
    }
  }

  const moonSign = moonSignText(chart);
  const rising = !unknownTime && chart.bigThree.rising ? `${expandSign(chart.bigThree.rising)} Rising` : "Rising unknown (needs a birth time)";
  lines.push(`\nBig Three: ${signOrBoth(chart, "Sun", chart.bigThree.sun)} Sun, ${moonSign} Moon, ${rising}`);

  if (unknownTime) {
    lines.push(birthTimeUnknownNote(chart));
  }

  // Exact angle degrees — needed for the Lots/Part of Fortune, profections,
  // and zodiacal releasing. Prefer the explicit ascendant/midheaven fields:
  // with WHOLE-SIGN houses the house-1 cusp is 0° of the rising sign and the
  // 10th cusp is not the MC, so the cusps are only a fallback for Placidus.
  const sys = chartSystemFromChart(chart);
  if (!unknownTime) {
    const quadrant = sys.houseSystem === "placidus";
    const asc = chart.ascendant ?? (quadrant ? chart.houses?.find((h) => Number(h.number) === 1) : undefined);
    const mc = chart.midheaven ?? (quadrant ? chart.houses?.find((h) => Number(h.number) === 10) : undefined);
    if (asc) lines.push(`Ascendant (Rising) EXACT: ${expandSign(asc.sign)} at ${Math.floor(asc.position)}° — use this exact degree for the Lots/Part of Fortune, annual profections, and zodiacal releasing.`);
    else if (chart.bigThree.rising) lines.push(`Ascendant (Rising) sign: ${expandSign(chart.bigThree.rising)} — the exact degree isn't in this data, so don't compute anything that needs it.`);
    if (mc) lines.push(`Midheaven (MC) EXACT: ${expandSign(mc.sign)} at ${Math.floor(mc.position)}°`);

    const ruler = chartRulerLine(chart);
    if (ruler) lines.push(ruler);
  }

  if (chart.planets?.length) {
    lines.push(unknownTime
      ? "\nPlanet placements (signs and degrees at the placeholder time; no houses without a birth time):"
      : "\nPlanet placements (HOUSE numbers are EXACT — use these, do not change them):");
    for (const p of chart.planets) {
      const retro = p.retrograde ? " (retrograde at birth — natal, not now)" : "";
      const house = p.house && !unknownTime ? ` [HOUSE: ${ordinalHouse(p.house)}]` : "";
      if (p.name === "Moon" && unknownTime && chart.moonRange?.changesSign) {
        lines.push(`- Moon: ${moonSign} (the sign depends on the birth time — see above)`);
        continue;
      }
      if (unknownTime && chart.eitherSign?.[p.name]) {
        lines.push(`- ${p.name}: ${signOrBoth(chart, p.name, p.sign)} (it changed sign on their birth date, so the sign depends on the birth time; name both)${retro}`);
        continue;
      }
      if (p.name === "Moon" && unknownTime) {
        lines.push(`- Moon: ${moonSign} (no degree without a birth time)`);
        continue;
      }
      lines.push(`- ${p.name}: ${expandSign(p.sign)} at ${Math.floor(p.position)}°${house}${retro}`);
    }
  }

  if (chart.specialPoints?.length) {
    lines.push("\nSpecial points:");
    for (const sp of chart.specialPoints) {
      const house = sp.house && !unknownTime ? ` [HOUSE: ${ordinalHouse(sp.house)}]` : "";
      const deg = Number.isFinite(sp.position) ? ` at ${Math.floor(sp.position)}°` : "";
      lines.push(`- ${nodeLabel(sp.name, sys.zodiacSystem)}: ${expandSign(sp.sign)}${deg}${house}`);
    }
  }

  if (chart.extraPoints?.length) {
    lines.push("\nMore placements (the same ones the user sees on their chart page; Part of Fortune uses the day/night formula):");
    for (const ep of chart.extraPoints) {
      const house = ep.house != null && !unknownTime ? ` [HOUSE: ${ordinalHouse(ep.house)}]` : "";
      const retro = ep.retrograde ? " (retrograde at birth)" : "";
      lines.push(`- ${ep.name}: ${expandSign(ep.sign)} at ${Math.floor(ep.position)}°${house}${retro}`);
    }
  }

  if (chart.houses?.length && !unknownTime) {
    lines.push(`\nHouse cusps (${HOUSE_SYSTEM_LABELS[sys.houseSystem]}):`);
    for (const h of chart.houses) {
      lines.push(`- House ${h.number}: ${expandSign(h.sign)} at ${Math.floor(h.position)}°`);
    }
  }

  return lines.join("\n");
}

/** "Aries", or "Aries or Taurus" when it changed sign on a birth date with no time. */
function signOrBoth(chart: Untimed, point: string, sign: string): string {
  const two = chart.unknownTime ? chart.eitherSign?.[point] : undefined;
  return two ? `${expandSign(two[0])} or ${expandSign(two[1])}` : expandSign(sign);
}

/** "Taurus" — or "Taurus or Gemini" when an untimed Moon could be either. */
function moonSignText(chart: ChartContext): string {
  const r = chart.moonRange;
  if (chart.unknownTime && r?.changesSign) return `${expandSign(r.start)} or ${expandSign(r.end)}`;
  return expandSign(chart.bigThree?.moon ?? "");
}

/**
 * What an unknown birth time means for this chart, said once and plainly.
 *
 * The Moon is the case that matters: it moves 12–15° a day, so on roughly
 * 40% of dates it changes sign at some point, and the placeholder-time Moon is
 * only one of two possibilities. The /you screen already says so (moonRange);
 * without this Dolly answered "what's my Moon sign" with one sign, certain.
 */
function birthTimeUnknownNote(chart: ChartContext): string {
  const parts = [
    "BIRTH TIME UNKNOWN: there is no Rising sign, no Ascendant or Midheaven degree and no houses. Never name one, and never guess.",
  ];
  const r = chart.moonRange;
  if (r?.changesSign) {
    parts.push(
      `MOON SIGN NOT CERTAIN: the Moon moved from ${expandSign(r.start)} into ${expandSign(r.end)} during their birth date, `
      + `so their Moon is ${expandSign(r.start)} or ${expandSign(r.end)} depending on the time they were born. `
      + `Whenever the Moon sign comes up, name BOTH signs and say which one depends on the birth time. Never present either as certain. `
      + `If they want to narrow it down, they can add a birth time, or read both descriptions and notice which fits.`,
    );
  } else if (r) {
    parts.push(`The Moon stayed in ${expandSign(r.start)} all day on their birth date, so the Moon sign is certain even without a time (its exact degree is not).`);
  } else {
    parts.push("The Moon's exact degree is approximate without a birth time; if the Moon was near the edge of a sign it could be in the neighbouring one.");
  }
  return parts.join("\n");
}

/**
 * The chart ruler, stated outright.
 *
 * Dolly's reply header once said "Venus rules you" on a Virgo-rising chart
 * while the body correctly said Mercury: she was working it out from scratch
 * each time and got it wrong in the part she wrote first. Giving her the
 * answer removes the guess. Modern ruler named first, traditional co-ruler
 * alongside, same as lib/chartRuler.
 */
export function chartRulerLine(chart: ChartContext): string | null {
  if (chart.unknownTime) return null;
  const risingSign = chart.ascendant?.sign || chart.bigThree?.rising;
  if (!risingSign) return null;
  const label = rulerLabel(risingSign);
  if (!label) return null;
  const rulerName = label.split(",")[0].trim();
  const p = chart.planets?.find((x) => x.name === rulerName);
  const where = p ? ` ${rulerName} is in ${expandSign(p.sign)}${p.house ? `, ${ordinalHouse(p.house)} house` : ""}.` : "";
  return `CHART RULER: ${label} (ruler of ${expandSign(risingSign)} Rising).${where} If you name their chart ruler anywhere — the headline line included — it is this planet and no other.`;
}

/** The ruling planet's name for a chart (modern ruler), or null. Used by the header check. */
export function chartRulerPlanet(chart: ChartContext | undefined | null): string | null {
  if (!chart || chart.unknownTime) return null;
  const risingSign = chart.ascendant?.sign || chart.bigThree?.rising;
  if (!risingSign) return null;
  const label = rulerLabel(risingSign);
  return label ? label.split(",")[0].trim() : null;
}

/** Every acceptable ruler name for a chart: modern and traditional. */
export function chartRulerNames(chart: ChartContext | undefined | null): string[] {
  if (!chart || chart.unknownTime) return [];
  const risingSign = chart.ascendant?.sign || chart.bigThree?.rising;
  if (!risingSign) return [];
  const label = rulerLabel(risingSign);
  if (!label) return [];
  // "Pluto, traditionally Mars" → ["Pluto", "Mars"]
  return label.split(",").map((s) => s.replace(/traditionally/i, "").trim()).filter(Boolean);
}

/* ─── TRANSITING NOW ─── */

export function buildTransitSummary(transits: TransitContext, now: Date = new Date()): string {
  if (!transits?.transitAspects?.length) return "";

  const lines: string[] = [];
  lines.push(`\n## TRANSITING NOW (${transits.transitDate || isoDay(now)}) — today's sky touching their birth chart`);
  lines.push("This is the only section (with the retrogrades-today block) you may describe as happening now or currently.");

  // Sort by outer planets first (most impactful)
  const outerPlanets = ["Pluto", "Neptune", "Uranus", "Saturn", "Jupiter"];
  const major = transits.transitAspects.filter(a => outerPlanets.includes(a.transitPlanet));
  const minor = transits.transitAspects.filter(a => !outerPlanets.includes(a.transitPlanet));

  if (major.length) {
    lines.push("\nMajor transits (long-term themes):");
    for (const a of major) {
      lines.push(`- Transit ${a.transitPlanet} in ${expandSign(a.transitSign)} ${a.aspect} natal ${natalPointsLabel(a)} (${a.orb.toFixed(1)}° orb${a.transitHouse ? `, house ${a.transitHouse}` : ""})`);
    }
  }

  if (minor.length) {
    lines.push("\nCurrent activations (short-term):");
    for (const a of minor.slice(0, 8)) {
      lines.push(`- Transit ${a.transitPlanet} in ${expandSign(a.transitSign)} ${a.aspect} natal ${natalPointsLabel(a)} (${a.orb.toFixed(1)}° orb)`);
    }
  }

  return lines.join("\n");
}

export function buildRetrogradesNow(retro: { planet: string; sign: string }[], now: Date = new Date()): string {
  const head = `\n## TRANSITING NOW (${isoDay(now)}) — planets retrograde today`;
  if (!retro.length) return `${head}\nNo major planets are retrograde right now.`;
  return `${head}\nThese planets are retrograde right now: ${retro
    .map((r) => `${r.planet} in ${r.sign}`)
    .join(", ")}. Every other planet is moving direct today, whatever the NATAL section says. `
    + `If the user asks "what's in retrograde" or about a specific planet's retrograde, answer from this and apply it to their chart `
    + `(which of their placements or houses it's activating).`;
}

/* ─── UPCOMING ─── */

/**
 * Relabel the upcoming-transit block from lib/astro/dollyTiming.
 *
 * Its heading is left alone at the source because dollyConnectionTransits
 * rewrites it by pattern for other people's charts.
 */
export function labelUpcoming(timing: string): string {
  if (!timing) return "";
  return timing.replace(
    /^## Upcoming exact transits \(next (\d+) months\)/m,
    "## UPCOMING (dated) — exact transits in the next $1 months. These have NOT happened yet: give the date, and never call them now or currently.",
  );
}

/** Orb for "this lunation falls on one of your planets". */
export const LUNATION_CONTACT_ORB = 3;

/* ─── People on their map ─── */

export interface ConnectionContext extends Untimed {
  name: string;
  relationship: string;
  category: string;
  bigThree?: { sun: string; moon: string; rising: string } | null;
  planets?: { name: string; sign: string; position: number; house: string | null; retrograde: boolean }[] | null;
  houses?: { number: number; sign: string; position: number }[] | null;
}

export function buildConnectionsSummary(connections: ConnectionContext[]): string {
  if (!connections?.length) return "";

  const lines: string[] = [];
  lines.push("\n## People in the user's life (NOT the user — these are OTHER people's charts)");

  for (const c of connections) {
    const untimed = !!c.unknownTime;
    const bt = c.bigThree
      ? ` — ${signOrBoth(c, "Sun", c.bigThree.sun)} Sun, ${signOrBoth(c, "Moon", c.bigThree.moon)} Moon${c.bigThree.rising && !untimed ? `, ${expandSign(c.bigThree.rising)} Rising` : ""}`
      : "";
    lines.push(`\n### ${c.name} (${c.relationship}, ${c.category})${bt}`);
    if (untimed) {
      const both = Object.keys(c.eitherSign ?? {});
      lines.push(
        "BIRTH TIME UNKNOWN: they have no Rising sign and no houses. Never name one."
        + (both.length ? ` Their ${both.join(" and ")} changed sign on their birth date, so name BOTH signs and say it depends on the birth time.` : ""),
      );
    }

    if (c.planets?.length) {
      lines.push("Placements:");
      for (const p of c.planets) {
        const retro = p.retrograde ? " (retrograde at their birth — natal, not now)" : "";
        const house = p.house && !untimed ? ` [HOUSE: ${ordinalHouse(p.house)}]` : "";
        const degree = isCertain(c, p.name) ? ` at ${Math.floor(p.position)}°` : "";
        lines.push(`  - ${p.name}: ${signOrBoth(c, p.name, p.sign)}${degree}${house}${retro}`);
      }
    }

    if (c.houses?.length && !untimed) {
      lines.push("House cusps:");
      for (const h of c.houses) {
        lines.push(`  - House ${h.number}: ${expandSign(h.sign)} at ${Math.floor(h.position)}°`);
      }
    }
  }

  return lines.join("\n");
}

interface NatalPoint { name: string; lon: number }

function natalPoints(chart: ChartContext): NatalPoint[] {
  const out: NatalPoint[] = [];
  for (const p of chart.planets ?? []) {
    // An untimed Moon can be anywhere in a ~13° span; a 3° contact to it
    // would be made up.
    if (!isCertain(chart, p.name)) continue;
    const i = signIndex(p.sign);
    if (i < 0 || !Number.isFinite(p.position)) continue;
    out.push({ name: `natal ${p.name}`, lon: i * 30 + p.position });
  }
  if (!chart.unknownTime) {
    for (const [name, pt] of [["Ascendant", chart.ascendant], ["Midheaven", chart.midheaven]] as const) {
      if (!pt) continue;
      const i = signIndex(pt.sign);
      if (i >= 0 && Number.isFinite(pt.position)) out.push({ name, lon: i * 30 + pt.position });
    }
  }
  return out;
}

function arc(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}

function fmtLon(lon: number): string {
  const norm = ((lon % 360) + 360) % 360;
  return `${SIGN_FULL[SIGN_ABBR[Math.floor(norm / 30)]]} ${Math.floor(norm % 30)}°`;
}

export interface LunationContact { lunation: "new" | "full"; date: Date; moonLon: number; contacts: string[] }

/**
 * The next new moon and the next full moon, each checked against the natal
 * chart for anything within LUNATION_CONTACT_ORB.
 *
 * Seen in the panel run: someone asked for a full-moon ritual, and that full
 * moon fell on their Sun, and Dolly never noticed. She cannot reliably do this
 * arithmetic in her head, so it is done here. A full moon is an axis — the
 * Moon at one end, the Sun opposite — so a natal point on EITHER end counts.
 */
export function upcomingLunations(chart: ChartContext, now: Date = new Date()): LunationContact[] {
  const sidereal = chartSystemFromChart(chart).zodiacSystem === "sidereal";
  const ayanamsa = normalizeAyanamsa(chart.ayanamsa);
  const points = natalPoints(chart);
  const out: LunationContact[] = [];
  for (const kind of ["new", "full"] as const) {
    const date = nextMoonEventInstant(kind, now);
    let moonLon = getMoonLongitude(date);
    if (sidereal) moonLon = toSidereal(moonLon, jdFromDate(date), ayanamsa);
    const sunLon = kind === "full" ? moonLon + 180 : moonLon;
    const contacts: string[] = [];
    for (const p of points) {
      const onMoon = arc(moonLon, p.lon);
      const onSun = kind === "full" ? arc(sunLon, p.lon) : Infinity;
      const best = Math.min(onMoon, onSun);
      if (best <= LUNATION_CONTACT_ORB) {
        const end = kind === "full" ? (onMoon <= onSun ? " (on the Moon's side)" : " (on the Sun's side)") : "";
        contacts.push(`falls on their ${p.name}${end}, ${best.toFixed(1)}° away`);
      }
    }
    out.push({ lunation: kind, date, moonLon, contacts });
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function buildUpcomingLunations(chart: ChartContext, now: Date = new Date()): string {
  if (!chart?.planets?.length) return "";
  let list: LunationContact[];
  try { list = upcomingLunations(chart, now); } catch { return ""; }
  const lines = [
    "\n## UPCOMING (dated) — the next new and full moon, checked against their birth chart",
    "Dates are UTC and can be a day different where they live. Never call these now or currently.",
  ];
  for (const l of list) {
    const what = l.lunation === "new" ? "New moon" : "Full moon";
    const where = l.lunation === "new"
      ? `in ${fmtLon(l.moonLon)}`
      : `Moon in ${fmtLon(l.moonLon)}, Sun opposite in ${fmtLon(l.moonLon + 180)}`;
    const hit = l.contacts.length
      ? ` CLOSE CONTACT: ${l.contacts.join("; ")}.`
      : " No natal planet or angle within 3°.";
    lines.push(`- ${what} ${isoDay(l.date)}: ${where}.${hit}`);
  }
  lines.push(
    "When they ask about an upcoming new or full moon, or a transit, check it here and against the NATAL section. "
    + "If there is a close contact (within about 3°), mention it plainly and say what it means for them — it is the most personal thing about that moon.",
  );
  return lines.join("\n");
}

/* ─── Plans ─── */

const PLAN_NAME: Record<TierLevel, string> = {
  free: TIERS.free.name,
  mid: TIERS.mid.name,
  max: TIERS.max.name,
};

/**
 * What Mapped's plans are, from lib/tier.ts — the same source the plans
 * screen uses — so Dolly cannot promise something the product does not do.
 *
 * Dolly told a trial user "I'm here either way, free or paid". Free has no AI
 * at all (AI_TIER_MULTIPLIER.free is 0), so that was false, and it was false
 * at the exact moment someone was deciding whether to pay.
 *
 * Identical for every user, so it goes in the cached base prompt.
 */
export function buildPlanFacts(): string {
  const freeHasDolly = AI_TIER_MULTIPLIER.free > 0;
  const ai = FEATURES.find((f) => f.key === "ai_features");
  const maxWord = AI_MULTIPLIER_WORD[AI_TIER_MULTIPLIER.max] ?? `${AI_TIER_MULTIPLIER.max}x`;
  const completeExtras = FEATURES
    .filter((f) => f.minTier === "max" && f.key !== "more_dolly")
    .map((f) => f.label.toLowerCase());
  const price = (t: TierLevel) => `$${TIERS[t].price.toFixed(2)}/month or $${TIERS[t].annualPrice}/year`;

  return [
    "## Mapped's plans (facts from the app — the only product facts you have)",
    `- ${TIERS.free.name} ($0): ${FREE_PLAN_INCLUDES.join("; ")}. ${freeHasDolly ? "" : `${TIERS.free.name} does NOT include you (Dolly) or any other AI feature.`}`.trim(),
    `- ${TIERS.mid.name} (${price("mid")}): everything in ${TIERS.free.name}, plus ${ai ? ai.description.replace(/\.$/, "") : "Dolly and the AI features"}. Usage limits apply.`,
    `- ${TIERS.max.name} (${price("max")}): everything in ${TIERS.mid.name}, plus ${maxWord.toLowerCase()} the time with Dolly, ${completeExtras.join(", ")}.`,
    `- Every new account gets ${TRIAL_DAYS} days of ${TIERS.mid.name} free. If they don't subscribe by the end, the account moves to ${TIERS.free.name}${freeHasDolly ? "." : ", and conversations with you stop until they subscribe."}`,
    "",
    "Rules for talking about plans:",
    `- Never say or imply you'll be there for them without a paid plan ("free or paid", "either way", "I'm not going anywhere"). ${freeHasDolly ? "" : `On ${TIERS.free.name} you are not available.`} If they ask, tell them plainly and kindly what happens, using the facts above and their plan below.`.trim(),
    "- Don't sell, don't pressure, and don't make them feel they need you. Say the facts once; the plans screen in Account has the details.",
    "- You don't handle billing, refunds, cancellations or account changes; point them to Account.",
  ].join("\n");
}

/** This reader's own plan right now. Volatile: it changes day to day in a trial. */
export function buildUserPlanLine(tier: TierLevel, trialDaysLeft: number): string {
  const free = TIERS.free.name;
  if (tier === "mid" && trialDaysLeft > 0) {
    return `\n## Their plan right now\n${PLAN_NAME.mid} trial, ${trialDaysLeft} ${trialDaysLeft === 1 ? "day" : "days"} left. `
      + `After that, unless they subscribe, they move to ${free}, which does not include you.`;
  }
  return `\n## Their plan right now\n${PLAN_NAME[tier]}.`;
}
