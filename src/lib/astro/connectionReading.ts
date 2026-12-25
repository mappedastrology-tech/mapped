/**
 * The reading for one connection: a score, a short overview, and which links
 * go in which section.
 *
 * The overview used to paste the first lines of the Strengths and Growth lists
 * into one paragraph, so everything printed twice, with a full stop inside
 * each join. Now the overview names what the links are about and the sections
 * say what they mean, and a link belongs to one section only.
 */

import { hasCopy, linkTopic, mirrorToNorthNode, pairKey, type Link } from "./connectionCopy";
import { balanceOf, inReach, isPersonal, isPoint, linkStrength, toneOf } from "./linkRules";

export interface ReadingLink extends Link {
  orb: number;
  fated?: boolean;
  fatedWeight?: number;
}

export interface ReadingTheme {
  title: string;
  summary: string;
  score?: number;
  link?: Link;
}

export interface ReadingInput<L extends ReadingLink = ReadingLink> {
  crossAspects: L[];
  fatedContacts: L[];
  themes: ReadingTheme[];
  harmony: number;
  tension: number;
}

export type Relationship = "partner" | "family" | "friend";

export interface ConnectionReading<L extends ReadingLink = ReadingLink> {
  score: number;
  label: string;
  /** Whole sentences, ready to print one after another. */
  overview: string[];
  strengths: L[];
  growth: L[];
  /** Nodes, Chiron, Lilith and Vertex: growth, old hurts and turning points. */
  deeper: L[];
  themes: ReadingTheme[];
  /** Every link once, tightest first. */
  all: L[];
}

/** A trine, a sextile, or two planets that are glad to meet. */
export const isEasy = (link: Link): boolean => toneOf(link) === 0;

// ───────────────────────── Links ─────────────────────────

/**
 * One entry per real link. Readings saved before version 10 still hold each
 * node link twice, and Moon links that an unknown birth time can't support.
 * Ones saved before version 11 hold links that are too far from exact.
 */
export function distinctLinks<L extends ReadingLink>(links: L[], noYourMoon = false, noTheirMoon = false): L[] {
  const seen = new Set<string>();
  const out: L[] = [];
  for (const raw of links) {
    if ((noYourMoon && raw.p1Name === "Moon") || (noTheirMoon && raw.p2Name === "Moon")) continue;
    const link = mirrorToNorthNode(raw);
    const id = `${link.p1Name}|${link.p2Name}`;
    if (seen.has(id) || !hasCopy(link) || !inReach(link)) continue;
    seen.add(id);
    out.push(link);
  }
  return out.sort((a, b) => a.orb - b.orb);
}

/** The strongest few, with no pair of planets twice and none leaned on more than twice. */
function pick<L extends ReadingLink>(links: L[], count: number, used: Set<string>): L[] {
  const out: L[] = [];
  const perBody = new Map<string, number>();
  for (const link of [...links].sort((a, b) => linkStrength(b) - linkStrength(a))) {
    if (out.length === count) break;
    const key = pairKey(link);
    if (used.has(key)) continue;
    const bodies = [`1${link.p1Name}`, `2${link.p2Name}`];
    if (bodies.some((b) => (perBody.get(b) ?? 0) >= 2)) continue;
    bodies.forEach((b) => perBody.set(b, (perBody.get(b) ?? 0) + 1));
    used.add(key);
    out.push(link);
  }
  return out;
}

// ───────────────────────── Score ─────────────────────────

/**
 * How easily two charts get along, from 10 to 98. It starts at 50, where easy
 * links and demanding ones weigh the same. Easy links raise it and demanding
 * ones lower it, by how close they are and which planets they join. The nodes,
 * Chiron, Lilith and the Vertex are about growth, not ease, so they stay out.
 *
 * It is a judgment and not a measurement. The slope is set so that two people
 * picked at random land near 59, two out of three of them between 46 and 73,
 * and every label below gets used. tests/connectionAccuracy.test.ts holds it there.
 */
const SLOPE = 70;
export function scoreOf(links: ReadingLink[]): number {
  return Math.max(10, Math.min(98, Math.round(50 + SLOPE * balanceOf(links))));
}

function labelFor(score: number, partner: boolean): string {
  if (score >= 85) return partner ? "A close match" : "A close bond";
  if (score >= 75) return "Deep bond";
  if (score >= 65) return "Strong connection";
  if (score >= 55) return "Natural fit";
  if (score >= 45) return "Room to grow";
  if (score >= 35) return "Takes patience";
  return "Very different";
}

// ───────────────────────── The reading ─────────────────────────

export function buildConnectionReading<L extends ReadingLink>(
  syn: ReadingInput<L>,
  other: string,
  relationship: Relationship,
  missingTime: { you?: boolean; them?: boolean } = {},
): ConnectionReading<L> {
  const partner = relationship === "partner";
  const all = distinctLinks(syn.crossAspects, missingTime.you, missingTime.them).filter(
    // Existing rule: Venus and Mars together is a couple's link, never a family one.
    (l) => !(relationship === "family" && pairKey(l) === "Mars|Venus"),
  );
  const contacts = distinctLinks(syn.fatedContacts, missingTime.you, missingTime.them);

  if (all.length === 0) {
    return {
      score: 50, label: "Unknown", strengths: [], growth: [], deeper: [], themes: [], all,
      overview: [`There isn't enough birth information yet to compare your chart with ${other}'s.`],
    };
  }

  const score = scoreOf(all);

  // Uranus, Neptune and Pluto move so slowly that whole generations share
  // their links, so they say little about two particular people.
  const personal = all.filter(isPersonal);

  // A pair with its own theme card is explained there.
  const themes = syn.themes.filter(
    (t) => partner || !["Physical Chemistry", "Frustrated Desire"].includes(t.title),
  );
  const used = new Set(themes.flatMap((t) => (t.link ? [pairKey(t.link)] : [])));
  const strengths = pick(personal.filter(isEasy), 3, used);
  const growth = pick(personal.filter((l) => !isEasy(l)), 3, used);

  // One per point first, so the section doesn't open with three node lines.
  const point = (l: Link) => ["Chiron", "Lilith", "Vertex"].find((p) => l.p1Name === p || l.p2Name === p) ?? "Node";
  const pointed = contacts
    .filter((l) => isPoint(l.p1Name) || isPoint(l.p2Name))
    .sort((a, b) => (b.fatedWeight ?? 0) - (a.fatedWeight ?? 0) || a.orb - b.orb);
  const seenPair = new Set<string>();
  const seenPoint = new Set<string>();
  const first: L[] = [];
  const rest: L[] = [];
  for (const l of pointed) {
    if (seenPair.has(pairKey(l))) continue;
    seenPair.add(pairKey(l));
    if (seenPoint.has(point(l))) rest.push(l);
    else { seenPoint.add(point(l)); first.push(l); }
  }

  return {
    score,
    label: labelFor(score, partner),
    overview: overviewFor(personal, other, partner),
    strengths,
    growth,
    deeper: [...first, ...rest],
    themes,
    all,
  };
}

/** Two or three sentences that name the topics and leave the meaning to the sections. */
function overviewFor(personal: ReadingLink[], other: string, partner: boolean): string[] {
  const easy = personal.filter(isEasy);
  const hard = personal.filter((l) => !isEasy(l));
  // The same balance the score reads, so the sentence and the number agree.
  const balance = balanceOf(personal);
  const out: string[] = [
    balance >= 0.2
      ? `Most of the links between your chart and ${other}'s are easy ones, so being together tends to feel natural.`
      : balance >= -0.1
        ? `Your chart and ${other}'s have a fairly even mix of easy links and harder ones.`
        : `More of the links between your chart and ${other}'s take effort than come easily, so patience goes a long way here.`,
  ];
  const seen = new Set<string>();
  const topics = (links: ReadingLink[], count: number) => {
    const found: string[] = [];
    for (const l of [...links].sort((a, b) => linkStrength(b) - linkStrength(a))) {
      const t = linkTopic(l, partner);
      if (!t || seen.has(t)) continue;
      seen.add(t);
      found.push(t);
      if (found.length === count) break;
    }
    return found;
  };
  const best = topics(easy, 2);
  const tricky = topics(hard, 1);
  if (best.length) out.push(`The easiest part is likely to be ${best.join(", followed by ")}.`);
  if (tricky.length) out.push(`The part that may need the most patience is ${tricky[0]}.`);
  return out;
}
