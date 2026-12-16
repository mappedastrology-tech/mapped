/**
 * Drawing rules shared by the tarot page: when a card comes up reversed, and
 * which spreads a deck can offer.
 *
 * Kept apart from tarot.ts (card and spread data) so the rules can be tested
 * on their own (tests/tarotDraw.test.ts).
 */

/**
 * How often a card comes up reversed in an ordinary reading.
 *
 * This is a product choice, not a model of a real shuffle: a physically
 * shuffled deck that has been turned end-for-end at random reverses about
 * half its cards, and one that never has reverses none. About a third keeps
 * upright readings the norm while reversals still turn up often enough to
 * matter.
 */
export const REVERSAL_RATE = 0.35;

/**
 * Yes/No reads the answer off orientation (majority upright = yes), so it has
 * to be a fair coin. At REVERSAL_RATE a three-card majority of reversals —
 * a "no" — came up only about 28% of the time.
 */
export const YES_NO_REVERSAL_RATE = 0.5;

/** Whether a deck can be read reversed at all. */
export interface ReversibleDeck { hasReversals?: boolean }

/**
 * Whether the next card drawn is reversed.
 *
 * Classic tarot always has reversed meanings. An oracle deck only reverses
 * when it actually has reversed text (Bird Oracle does, Stitched Animal does
 * not) — otherwise a "reversed" card would show its upright message upside
 * down.
 */
export function drawReversed(spreadId: string | null | undefined, deckHasReversals: boolean, rand: () => number = Math.random): boolean {
  if (!deckHasReversals) return false;
  const rate = spreadId === "yes-no" ? YES_NO_REVERSAL_RATE : REVERSAL_RATE;
  return rand() < rate;
}

/**
 * Yes/No can only answer with a deck that reverses: with an upright-only
 * deck every draw is "yes". Those decks simply do not offer the spread.
 */
export function spreadAvailableForDeck(spreadId: string, deckHasReversals: boolean): boolean {
  if (spreadId === "yes-no") return deckHasReversals;
  return true;
}

/** The Yes/No verdict: majority upright leans yes, majority reversed leans no. */
export function yesNoVerdict(reversed: boolean[]): { answer: "yes" | "no"; upright: number; total: number } {
  const upright = reversed.filter((r) => !r).length;
  return { answer: upright * 2 > reversed.length ? "yes" : "no", upright, total: reversed.length };
}
