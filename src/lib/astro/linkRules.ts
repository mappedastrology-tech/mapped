/**
 * The rules for a link between two people's charts: how close is close enough,
 * whether it comes easily, and how much it counts. The Compat page, the score
 * and the notes on relatives all read them from here, so they can't disagree.
 *
 * Astrologers don't agree on one set of rules, so these are choices:
 *
 * - Limits. Astrodienst halves its birth chart limits between two charts (10°
 *   becomes 5°), because two charts hold twice as many planets. Astrotheme is
 *   wider: 10° for a conjunction, 8° for an opposition, 6° for a trine or a
 *   square and 4.5° for a sextile, with the nodes and Lilith capped at 3°.
 *   Here the Sun and the Moon sit between the two, and the rest use 5°.
 * - Easy or hard. Trines and sextiles come easily, squares ask for work. A
 *   conjunction takes its tone from the two planets, and so does an
 *   opposition: between friendly planets it is read as two halves that suit
 *   each other. Where astrologers are split on a pair, it is "a bit of both".
 *   The pairs were compared with Cafe Astrology's published weightings.
 *
 *   astro.com/faq/fq_fh_partner_e.htm · astrotheme.com/astrology_aspects.php
 *   cafeastrology.com/romantic_compatibility_printer.html
 */
import { angleDiff } from "./constants";

export interface RuleLink { p1Name: string; p2Name: string; aspect: string; orb: number }
/** 0 easy, 1 a bit of both, 2 takes care. */
export type Tone = 0 | 1 | 2;

const LIGHTS = new Set(["Sun", "Moon"]);
/** They move so slowly that people born years apart share their place. */
const SLOW = new Set(["Uranus", "Neptune", "Pluto"]);
/** Worked-out points, not planets. */
const POINTS = new Set(["North Node", "South Node", "Chiron", "Lilith", "Vertex"]);
export const isPoint = (name: string) => POINTS.has(name);
/** Two slow planets: a link that whole generations share. */
export const isShared = (l: { p1Name: string; p2Name: string }) => SLOW.has(l.p1Name) && SLOW.has(l.p2Name);

// ───────────────────────── Limits ─────────────────────────

const ANGLES: [name: string, degrees: number][] = [
  ["conjunction", 0], ["opposition", 180], ["trine", 120], ["square", 90], ["sextile", 60],
];

/** How many degrees from exact a link between two charts may be. */
export function linkLimit(aspect: string, a: string, b: string): number {
  const sextile = aspect === "sextile";
  if (POINTS.has(a) || POINTS.has(b)) return aspect === "conjunction" || aspect === "opposition" ? 3 : 2;
  if (SLOW.has(a) && SLOW.has(b)) return sextile ? 2 : 3;
  if (SLOW.has(a) || SLOW.has(b)) return sextile ? 2.5 : 4;
  if (LIGHTS.has(a) || LIGHTS.has(b)) return aspect === "conjunction" || aspect === "opposition" ? 7 : sextile ? 4 : 6;
  return sextile ? 3 : 5;
}

/** The link between two placements, or null when they are too far from any angle. */
export function findLink(a: string, posA: number, b: string, posB: number): [aspect: string, orb: number] | null {
  const apart = angleDiff(posA, posB);
  for (const [name, degrees] of ANGLES) {
    const orb = Math.round(Math.abs(apart - degrees) * 100) / 100;
    if (orb <= linkLimit(name, a, b)) return [name, orb];
  }
  return null;
}

export const inReach = (l: RuleLink) => l.orb <= linkLimit(l.aspect, l.p1Name, l.p2Name);

// ───────────────────────── Easy or hard ─────────────────────────

const keyOf = (a: string, b: string) => [a, b].sort().join("|");

/** Meeting in the same spot asks for effort here. */
const HARD_MEETING = new Set(["Moon|Saturn", "Saturn|Sun", "Mercury|Saturn", "Mars|Saturn"]);
/** Meeting in the same spot is strong, with a good side and a hard one. */
const MIXED_MEETING = new Set([
  "Mars|Mars", "Mars|Moon", "Mars|Mercury", "Mars|Uranus", "Mars|Neptune", "Mars|Pluto",
  "Moon|Uranus", "Moon|Neptune", "Moon|Pluto", "Sun|Uranus", "Neptune|Sun", "Pluto|Sun",
  "Mercury|Neptune", "Mercury|Pluto", "Uranus|Venus", "Pluto|Venus", "Saturn|Venus",
  "Saturn|Saturn", "Jupiter|Saturn", "Jupiter|Pluto", "Saturn|Uranus", "Neptune|Saturn", "Pluto|Saturn",
]);
/** Across the zodiac from each other, these suit each other as often as they pull. */
const FRIENDLY_ACROSS = new Set(["Sun|Sun", "Moon|Sun", "Moon|Moon", "Moon|Venus", "Venus|Venus", "Mars|Venus"]);
/** The mildest squares: attraction or affection, with some friction. */
const FRIENDLY_SQUARE = new Set(["Mars|Venus", "Moon|Venus", "Venus|Venus"]);
/** Jupiter's hard angles are too much of a good thing, more than a clash. */
const GOOD_WITH_JUPITER = new Set(["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter"]);
const friendly = new Set(["Sun", "Moon", "Mercury", "Venus", "Jupiter"]);

export function toneOf(l: { p1Name: string; p2Name: string; aspect: string }): Tone {
  const { p1Name: a, p2Name: b, aspect } = l;
  if (aspect === "trine" || aspect === "sextile") return 0;
  if (POINTS.has(a) || POINTS.has(b)) {
    if (aspect === "square") return 2;
    if (POINTS.has(a) && POINTS.has(b)) return aspect === "conjunction" ? 0 : 1;
    const [point, planet] = POINTS.has(a) ? [a, b] : [b, a];
    // An old hurt, or a side that was told off: being seen there helps and stings.
    if (point === "Chiron" || point === "Lilith") return aspect === "conjunction" ? 1 : 2;
    // The far end of the nodes is the South Node, which is familiar and can hold you back.
    return aspect === "conjunction" && friendly.has(planet) ? 0 : 1;
  }
  const key = keyOf(a, b);
  if (aspect === "conjunction") return HARD_MEETING.has(key) ? 2 : MIXED_MEETING.has(key) ? 1 : 0;
  const jupiter = (a === "Jupiter" && GOOD_WITH_JUPITER.has(b)) || (b === "Jupiter" && GOOD_WITH_JUPITER.has(a));
  if (jupiter) return 1;
  return (aspect === "opposition" ? FRIENDLY_ACROSS : FRIENDLY_SQUARE).has(key) ? 1 : 2;
}

// ───────────────────────── How much it counts ─────────────────────────

const BODY: Record<string, number> = { Sun: 3, Moon: 3, Venus: 3, Mars: 2.5, Mercury: 2, Jupiter: 2, Saturn: 2 };
const ANGLE: Record<string, number> = { conjunction: 1, opposition: 0.9, square: 0.9, trine: 0.9, sextile: 0.6 };

/** Personal planets count most, close links more than loose ones, and a sextile least. */
export function linkStrength(l: RuleLink): number {
  const limit = linkLimit(l.aspect, l.p1Name, l.p2Name);
  const near = Math.max(0, 1 - 0.7 * (l.orb / limit));
  return (((BODY[l.p1Name] ?? 1) + (BODY[l.p2Name] ?? 1)) / 2) * (ANGLE[l.aspect] ?? 0) * near;
}

/** The links that say something about these two people, and not about their age or their growth. */
export const isPersonal = (l: { p1Name: string; p2Name: string }) => !isPoint(l.p1Name) && !isPoint(l.p2Name) && !isShared(l);

/** A few loose links shouldn't send a score to either end. */
const STEADY = 4;

/** From -1 (every link takes care) to 1 (every link is easy). 0 is an even mix. */
export function balanceOf(links: RuleLink[]): number {
  let sum = 0, all = 0;
  for (const l of links) {
    if (!isPersonal(l)) continue;
    const s = linkStrength(l);
    all += s;
    sum += s * (1 - toneOf(l));
  }
  return all ? sum / (all + STEADY) : 0;
}
