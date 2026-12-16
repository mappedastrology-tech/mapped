/**
 * The rules the desktop Tarot screen (components/web/WebTarot) shares with the
 * phone Tarot page, kept free of React so they can be tested on their own
 * (tests/webTarot.test.ts).
 *
 * The phone page is the reference. Where it already has a rule in
 * lib/tarotDraw or lib/oracleDecks, this file calls that rule rather than
 * restating it.
 */

import { deckHasReversals } from "@/lib/oracleDecks";
import { drawReversed, spreadAvailableForDeck } from "@/lib/tarotDraw";

/** The desktop spreads, in the order the screen lists them. */
export const WEB_SPREADS = [
  { id: "three-card", glyph: "☽", title: "Past · Present · Future", desc: "Three cards to trace where you’ve been, where you are and what lies ahead." },
  { id: "daily", glyph: "✧", title: "Card of the Day", desc: "One card, every morning — a single image to carry with you through the hours ahead." },
  { id: "five-card-cross", glyph: "✣", title: "The Cross", desc: "A five-card spread for a real question: the heart of it, what crosses it, and what resolves it." },
  { id: "year-ahead", glyph: "✦", title: "Year Ahead", desc: "Twelve cards, one per month — a season-by-season look at the road in front of you." },
  { id: "yes-no", glyph: "◐", title: "Yes or No", desc: "Three cards for a direct question. Mostly upright leans yes, and mostly reversed leans no." },
] as const;

export const DAILY_SPREAD = 1;
export const YES_NO_SPREAD = 4;

/** Whether this deck can offer this spread (Yes or No needs a deck that reverses). */
export function webSpreadAvailable(spread: number, deckId: string): boolean {
  const def = WEB_SPREADS[spread];
  return !!def && spreadAvailableForDeck(def.id, deckHasReversals(deckId));
}

/**
 * The spread to show for a deck: the one asked for, or Past · Present · Future
 * when the deck cannot offer it. Switching from Classic Tarot to an
 * upright-only deck while on Yes or No lands here.
 */
export function resolveWebSpread(spread: number, deckId: string): number {
  return webSpreadAvailable(spread, deckId) ? spread : 0;
}

/**
 * Whether the next card comes up reversed.
 *
 * Card of the Day is always upright, as it is on the phone's Home screen: it
 * is one fixed card per person per day, and a coin flip on every visit would
 * change it between refreshes. Every other spread uses the phone's rule.
 */
export function webDrawReversed(spread: number, deckId: string, rand: () => number = Math.random): boolean {
  if (spread === DAILY_SPREAD) return false;
  return drawReversed(WEB_SPREADS[spread]?.id, deckHasReversals(deckId), rand);
}

/** One card as the screens show it, whichever deck it came from. */
export interface ReadingCardText {
  name: string;
  keyword: string;
  meaning: string;
  keywords: string[];
  reversedKeywords?: string[];
  reversedMeaning?: string;
}

/** The words to show for a card the way it landed. */
export function cardFace(card: ReadingCardText, reversed: boolean): { reversed: boolean; keyword: string; keywords: string[]; meaning: string } {
  // A card only reads reversed when it has reversed text to show.
  if (reversed && card.reversedMeaning) {
    const keywords = card.reversedKeywords?.length ? card.reversedKeywords : card.keywords;
    return { reversed: true, keyword: keywords[0] ?? card.keyword, keywords, meaning: card.reversedMeaning };
  }
  return { reversed: false, keyword: card.keyword, keywords: card.keywords, meaning: card.meaning };
}

/** A saved reading — the same shape the phone Tarot page writes. */
export interface SavedReading {
  id: string;
  date: string;
  deck: string;
  spreadName: string;
  cards: { name: string; keywords: string[]; reversed: boolean; position?: string }[];
  /** The question typed before the draw, if any (kept on this device). */
  question?: string;
}

export interface DrawnForSave { card: ReadingCardText; reversed: boolean; position: string }

export function buildSavedReading(input: {
  id: string;
  date: string;
  deckId: string;
  deckLabel: string;
  spreadTitle: string;
  drawn: DrawnForSave[];
  question: string;
}): SavedReading | null {
  if (input.drawn.length === 0) return null;
  const classic = input.deckId === "classic";
  const asked = input.question.trim();
  return {
    id: input.id,
    date: input.date,
    // The phone calls the classic deck "classic-tarot"; one name in history.
    deck: classic ? "classic-tarot" : input.deckId,
    spreadName: (classic ? "" : `${input.deckLabel} — `) + input.spreadTitle,
    cards: input.drawn.map((d) => {
      const face = cardFace(d.card, d.reversed);
      return { name: d.card.name, keywords: face.keywords, reversed: face.reversed, position: d.position };
    }),
    ...(asked ? { question: asked } : {}),
  };
}

/** Newest first, one entry per id, the last 50 kept — as on the phone. */
export function addReadingToHistory(history: SavedReading[], reading: SavedReading): SavedReading[] {
  return [reading, ...history.filter((h) => h && h.id !== reading.id)].slice(0, 50);
}

/** Read the saved-readings list out of storage, tolerating anything odd in it. */
export function parseHistory(raw: string | null): SavedReading[] {
  try {
    const list = JSON.parse(raw || "[]");
    return Array.isArray(list) ? list.filter((r) => r && typeof r.id === "string" && Array.isArray(r.cards)) : [];
  } catch {
    return [];
  }
}

const questionLine = (question?: string) => (question?.trim() ? `My question going in was: "${question.trim()}"\n\n` : "");

/**
 * What Dolly is told about the reading on the table. The question goes first,
 * so she reads the cards against it — the same wording the phone sends.
 */
export function dollyContextForReading(reading: SavedReading): string {
  const lines = reading.cards.map((c) =>
    `${c.position ? c.position + ": " : ""}${c.name} (${c.reversed ? "reversed" : "upright"})${c.keywords.length ? " — " + c.keywords.slice(0, 3).join(", ") : ""}`,
  ).join("\n");
  return `${questionLine(reading.question)}I just did a ${reading.spreadName} reading. Here are my cards:\n\n${lines}\n\nHelp me understand the story these cards are telling together, how they relate to each other, and what guidance they offer for my life right now.`;
}

/** What Dolly is told when someone reopens a saved reading. */
export function dollyContextForPastReading(reading: SavedReading): string {
  const cards = reading.cards.map((c) =>
    `${c.position ? c.position + ": " : ""}${c.name}${c.reversed ? " (Reversed)" : ""}${c.keywords?.length ? " — " + c.keywords.slice(0, 3).join(", ") : ""}`,
  ).join(". ");
  const day = new Date(reading.date).toLocaleDateString("en-US", { month: "long", day: "numeric" });
  return `${questionLine(reading.question)}I did a ${reading.spreadName} reading on ${day}. Cards: ${cards}. Help me revisit this reading and understand what these cards were telling me.`;
}
