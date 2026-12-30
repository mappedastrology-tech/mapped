/**
 * Posts read sign by sign: the month ("January 2027 horoscope for every
 * sign") and the week ahead. Both show all twelve signs on the page, so a
 * search engine or an AI assistant can read every one of them.
 *
 * Which part of life a date lands in is worked out here from the sky, never
 * by the writer. The first two weekly drafts (Dec 2026) had the houses wrong
 * for half the signs because the model was left to count them itself.
 */
import { SIGNS } from "@/lib/astro/skyCalendar";
import type { SkyEvent } from "@/lib/weekAhead/sky";

export type SignName = (typeof SIGNS)[number];

/** The twelve houses in everyday words, 1st to 12th, as "your ___" reads. */
export const LIFE_AREAS = [
  "yourself and how you come across",
  "money and belongings",
  "conversation, learning and people nearby",
  "home and family",
  "romance, fun and creative work",
  "daily work and routines",
  "partnership",
  "shared money and trust",
  "travel, study and belief",
  "career and reputation",
  "friends and long-term hopes",
  "rest and private life",
] as const;

/** Whole-sign houses: the house (1 to 12) that `sign` is for someone with this rising sign. */
export function houseOf(rising: string, sign: string): number {
  const r = SIGNS.indexOf(rising as SignName), s = SIGNS.indexOf(sign as SignName);
  if (r < 0 || s < 0) throw new Error(`Not a sign: ${rising} / ${sign}`);
  return ((s - r + 12) % 12) + 1;
}
export const areaFor = (rising: string, sign: string) => LIFE_AREAS[houseOf(rising, sign) - 1];

export interface SignReading {
  /** The one-sentence version, shown large. */
  line?: string;
  body: string[];
  /** ["2027-01-07", "Do this."] */
  days?: [string, string][];
}

/** A weekly post stores one paragraph per sign (the email uses it too); a monthly one stores more. */
export function readingOf(v: unknown): SignReading | null {
  if (typeof v === "string") return v.trim() ? { body: [v] } : null;
  if (!v || typeof v !== "object") return null;
  const o = v as { line?: unknown; body?: unknown; days?: unknown };
  const body = (Array.isArray(o.body) ? o.body : [o.body]).filter((x): x is string => typeof x === "string" && !!x.trim());
  if (!body.length) return null;
  const days = (Array.isArray(o.days) ? o.days : []).filter((d): d is [string, string] => Array.isArray(d) && typeof d[0] === "string" && typeof d[1] === "string");
  return { line: typeof o.line === "string" ? o.line : undefined, body, days };
}

const LANDS = new Set(["new-moon", "full-moon", "eclipse", "station"]);

/** The dates worth placing for each sign: new and full moons, eclipses and planets turning around. */
export function placedEvents(events: Pick<SkyEvent, "kind" | "at" | "label" | "signs" | "bodies" | "weight">[]) {
  const hits = events.filter((e) => LANDS.has(e.kind) && e.signs?.length && (e.kind !== "station" || e.weight === "major"));
  return hits.length ? hits : events.filter((e) => e.kind === "ingress" && e.signs?.length).slice(0, 2);
}

/** "Jan 7" for "2027-01-07". */
export function shortDay(ymd: string): string {
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}
