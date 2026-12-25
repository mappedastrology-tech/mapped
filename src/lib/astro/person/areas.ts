/**
 * Compat: every link between two charts, sorted into the parts of life it is
 * about, so the page answers "how are we at talking?" before it names a planet.
 * A link lands in one place only, and every link lands somewhere.
 */
import { BODY_MEANS, linkMeaning, pairKey } from "../connectionCopy";
import { chartLinkAstrology } from "./chartLinks";
import { isEasy, type ReadingLink, type Relationship } from "../connectionReading";
import { SIGN_KEYS, type SignKey } from "./signs";

export type AreaId = "love" | "feelings" | "talking" | "everyday" | "conflict";
/** 0 easy, 1 a bit of both, 2 takes care. */
export type Verdict = 0 | 1 | 2;
export const VERDICT = ["Easy", "A bit of both", "Takes care"] as const;

export interface AreaInfo { id: AreaId; planet: "Venus" | "Moon" | "Mercury" | "Sun" | "Mars"; title: string; short: string; about: string }
export function areasFor(rel: Relationship): AreaInfo[] {
  const love = rel === "partner";
  return [
    { id: "love", planet: "Venus", title: love ? "Love" : "Affection", short: love ? "Love" : "Affection", about: love ? "Venus is the planet of love and affection." : "Venus is about how each of you shows that you care." },
    { id: "feelings", planet: "Moon", title: "Feelings", short: "Feelings", about: "The Moon is about moods and what helps you feel safe." },
    { id: "talking", planet: "Mercury", title: "Talking", short: "Talking", about: "Mercury is about how each of you thinks and talks." },
    { id: "everyday", planet: "Sun", title: "Everyday life", short: "Everyday", about: "The Sun is about who each of you is at heart." },
    { id: "conflict", planet: "Mars", title: "Conflict", short: "Conflict", about: love ? "Mars is about drive, desire and how each of you handles anger." : "Mars is about drive and how each of you handles anger." },
  ];
}

const POINTS = new Set(["North Node", "South Node", "Chiron", "Lilith", "Vertex"]);
/** Two different personal planets can only go to one part of life. */
const PAIR_HOME: Record<string, AreaId> = {
  "Mars|Venus": "love", "Moon|Venus": "love", "Sun|Venus": "love", "Mercury|Venus": "talking",
  "Mercury|Moon": "talking", "Mercury|Sun": "talking", "Mars|Mercury": "talking",
  "Moon|Sun": "feelings", "Mars|Moon": "conflict", "Mars|Sun": "conflict",
};
const HOME: Record<string, AreaId> = { Venus: "love", Moon: "feelings", Mercury: "talking", Mars: "conflict", Sun: "everyday" };

export function areaOf(l: { p1Name: string; p2Name: string; aspect: string }): AreaId | null {
  if (POINTS.has(l.p1Name) || POINTS.has(l.p2Name)) return null;
  const both = PAIR_HOME[pairKey(l)];
  if (both) return both;
  return HOME[l.p1Name] ?? HOME[l.p2Name] ?? null;
}

const WEIGHT: Record<string, number> = { Sun: 3, Moon: 3, Venus: 3, Mars: 3, Mercury: 3, Jupiter: 1.6, Saturn: 1.6 };
const pull = (l: ReadingLink) => ((WEIGHT[l.p1Name] ?? 1) + (WEIGHT[l.p2Name] ?? 1)) * Math.max(0.05, 1 - l.orb / 10);

/** How far apart two signs are, 0 to 6. */
const apart = (a: string, b: string) => {
  const d = Math.abs(SIGN_KEYS.indexOf(a as SignKey) - SIGN_KEYS.indexOf(b as SignKey));
  return Math.min(d, 12 - d);
};
/** When no planets meet here, the two signs still say how alike the habits are. */
const BY_SIGN: [Verdict, string, string][] = [
  [0, "You're alike here, so you rarely have to explain yourselves.", "Being this similar can also mean the same blind spot, so ask someone else now and then."],
  [1, "You go about this in different ways, even though you're close in other things.", "Ask before you assume that the other person works the way you do."],
  [0, "You're different enough here to be interesting, and similar enough to get along.", "Try each other's way of doing it once in a while."],
  [1, "You each want this to go your own way.", "Say what you need early, and take turns choosing."],
  [0, "You come at this in a similar spirit, so it takes little effort.", "Easy things get taken for granted, so say it when you appreciate it."],
  [2, "You have little in common here, so it takes some getting used to.", "Ask more questions than usual, because a guess is likely to be wrong."],
  [1, "You're opposites here, and you can balance each other out.", "Meet in the middle, and let each other's way be useful."],
];

export interface Area<L extends ReadingLink> extends AreaInfo {
  verdict: Verdict;
  lead: string;
  more: string;
  /** Strongest first. When `ledByLink`, the lead is what the first one means. */
  links: L[];
  ledByLink: boolean;
}

/** The first sentence stands large, and the rest follows it. */
export function splitLead(text: string): [string, string] {
  const m = text.match(/^(.+?[.!?])\s+(?=[A-Z"“])([^]*)$/);
  return m ? [m[1], m[2]] : [text, ""];
}

export function verdictOf(links: ReadingLink[]): Verdict {
  let easy = 0, all = 0;
  for (const l of links) { const w = pull(l); all += w; if (isEasy(l)) easy += w; }
  const share = all ? easy / all : 0.5;
  return share >= 0.62 ? 0 : share > 0.36 ? 1 : 2;
}

export function buildAreas<L extends ReadingLink>(
  all: L[], other: string, rel: Relationship,
  yours: Partial<Record<string, string | null>>, theirs: Partial<Record<string, string | null>>,
): { areas: Area<L>[]; rest: L[] } {
  const groups: Record<AreaId, L[]> = { love: [], feelings: [], talking: [], everyday: [], conflict: [] };
  const rest: L[] = [];
  for (const l of all) { const id = areaOf(l); if (id) groups[id].push(l); else rest.push(l); }
  const areas = areasFor(rel).map((info): Area<L> => {
    const links = groups[info.id].sort((a, b) => pull(b) - pull(a));
    if (links.length) {
      const verdict = verdictOf(links);
      // The words at the top should agree with the mark beside them.
      const lead = links.find((l) => (verdict === 2 ? !isEasy(l) : verdict === 0 ? isEasy(l) : true)) ?? links[0];
      const [first, more] = splitLead(linkMeaning(lead, other, rel === "partner"));
      return { ...info, verdict, lead: first, more, links: [lead, ...links.filter((l) => l !== lead)], ledByLink: true };
    }
    const [a, b] = [yours[info.planet], theirs[info.planet]];
    if (!a || !b) return { ...info, verdict: 1, lead: "There isn't enough birth information to compare you here.", more: "", links, ledByLink: false };
    const [verdict, lead, more] = BY_SIGN[apart(a, b)];
    return { ...info, verdict, lead, more, links, ledByLink: false };
  });
  // Growth points first, then the slow planets that whole generations share.
  const isPoint = (l: L) => POINTS.has(l.p1Name) || POINTS.has(l.p2Name);
  rest.sort((a, b) => Number(isPoint(b)) - Number(isPoint(a)) || (b.fatedWeight ?? 0) - (a.fatedWeight ?? 0) || a.orb - b.orb);
  return { areas, rest };
}

const SAY: Record<AreaId, (love: boolean) => string> = {
  love: (l) => (l ? "love" : "affection"), feelings: () => "sharing feelings", talking: () => "talking", everyday: () => "everyday life", conflict: () => "handling conflict",
};
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} and ${x[x.length - 1]}`);
/** "Talking and love come easily to you two. Handling conflict takes some practice." */
export function inTwoLines(areas: { id: AreaId; verdict: Verdict }[], rel: Relationship): string {
  const of = (v: Verdict, max: number) => areas.filter((a) => a.verdict === v).slice(0, max).map((a) => SAY[a.id](rel === "partner"));
  const easy = of(0, 2), hard = of(2, 2);
  const out: string[] = [];
  if (easy.length) out.push(`${upper(list(easy))} ${easy.length > 1 ? "come" : "comes"} easily to you two.`);
  if (hard.length) out.push(`${upper(list(hard))} ${hard.length > 1 ? "take" : "takes"} some practice.`);
  if (!out.length) out.push("You two are a real mix, with easy days and days that take some patience.");
  else if (!hard.length && !easy.length) out.push("The rest is a mix.");
  return out.join(" ");
}
export const ALL_AREA_COPY = { BY_SIGN };

/** What the row says when it opens. The same two planets the other way around don't get the whole text twice. */
export function linkText(l: ReadingLink, before: ReadingLink[], other: string, rel: Relationship): string {
  const text = linkMeaning(l, other, rel === "partner");
  const mirrored = before.some((b) => pairKey(b) === pairKey(l) && isEasy(b) === isEasy(l));
  return mirrored ? `This goes both ways. ${splitLead(text)[0]}` : text;
}
/** The planets the panel hasn't explained yet, then the angle. */
export function linkSky(l: ReadingLink, explained?: string): string {
  const the = (b: string) => (/^(Sun|Moon|North Node|South Node|Vertex)$/.test(b) ? `The ${b}` : b);
  const what = [...new Set([l.p1Name, l.p2Name])].filter((b) => b !== explained && BODY_MEANS[b]).map((b) => `${the(b)} stands for ${BODY_MEANS[b]}.`);
  return [...what, chartLinkAstrology(l)].join(" ");
}
