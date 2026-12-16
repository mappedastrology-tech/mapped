/**
 * Which parts of a week-ahead post go in one person's email.
 *
 * Each post carries one paragraph per sign (written with whole-sign houses
 * counted from that sign). A reader gets the paragraph for their Rising first,
 * because that is the sign the houses really count from, then their Sun, then
 * their Moon. Two placements in the same sign share one card rather than
 * printing the same paragraph twice.
 *
 * Pure functions, no I/O, so the tests can cover every combination.
 */

import { SIGNS } from "@/lib/astro/skyCalendar";

export type Sign = (typeof SIGNS)[number];
export type Placement = "Rising" | "Sun" | "Moon";

export interface Subscriber {
  sun: string | null;
  moon: string | null;
  rising: string | null;
  first_name?: string | null;
}

export interface SignCard {
  sign: Sign;
  /** "Your Rising", "Your Sun and Moon", "Your Sun, Moon and Rising". */
  heading: string;
  placements: Placement[];
  body: string;
  /** One extra sentence for the Moon, when it shares a card, so the card says why it matters. */
  moonNote?: string;
}

export function isSign(x: unknown): x is Sign {
  return typeof x === "string" && (SIGNS as readonly string[]).includes(x);
}

/** "Scorpio", "scorpio", " SCORPIO " → "Scorpio"; anything else → null. */
export function normalizeSign(x: unknown): Sign | null {
  if (typeof x !== "string") return null;
  const t = x.trim().toLowerCase();
  const hit = SIGNS.find((s) => s.toLowerCase() === t);
  return hit ?? null;
}

function joinPlacements(p: Placement[]): string {
  if (p.length === 1) return p[0];
  if (p.length === 2) return `${p[0]} and ${p[1]}`;
  return `${p[0]}, ${p[1]} and ${p[2]}`;
}

const ORDER: Placement[] = ["Rising", "Sun", "Moon"];

export function signCards(sub: Subscriber, signs: Record<string, string>): SignCard[] {
  const by = new Map<Sign, Placement[]>();
  const picked: Record<Placement, Sign | null> = {
    Rising: normalizeSign(sub.rising), Sun: normalizeSign(sub.sun), Moon: normalizeSign(sub.moon),
  };
  for (const p of ORDER) {
    const s = picked[p];
    if (!s) continue;
    by.set(s, [...(by.get(s) ?? []), p]);
  }
  const cards: SignCard[] = [];
  for (const [sign, placements] of by) {
    const body = signs[sign];
    if (!body) continue;
    // Name the placements in reading order: Sun, Moon, Rising.
    const named = [...placements].sort((a, b) => ["Sun", "Moon", "Rising"].indexOf(a) - ["Sun", "Moon", "Rising"].indexOf(b));
    cards.push({
      sign, placements, body,
      heading: `Your ${joinPlacements(named)}`,
      moonNote: placements.includes("Moon") && placements.length > 1
        ? `Your Moon shows what you need to feel settled, so notice which part of this week stirs up your feelings most.`
        : undefined,
    });
  }
  return cards;
}

/** A plain description of someone's signs for an email header. */
export function signsLine(sub: Subscriber): string {
  const parts: string[] = [];
  const r = normalizeSign(sub.rising), s = normalizeSign(sub.sun), m = normalizeSign(sub.moon);
  if (r) parts.push(`${r} Rising`);
  if (s && m && s === m) parts.push(`${s} Sun and Moon`);
  else {
    if (s) parts.push(`${s} Sun`);
    if (m) parts.push(`${m} Moon`);
  }
  return parts.join(", ");
}
