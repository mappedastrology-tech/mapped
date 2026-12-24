/** Deck names for the server's daily-card record (lib/tarotDailyPull). No imports, so tests can load it. */

/**
 * The phone calls Classic Tarot "classic-tarot" and the computer calls it
 * "classic". The record uses one name so a pull on one shows on the other.
 */
export function pullDeckId(deck: string): string {
  return deck === "classic-tarot" ? "classic" : deck;
}

/** True when the stored pull is from this deck (either name for Classic). */
export function sameDeck(stored: string | null, deck: string): boolean {
  return !!stored && pullDeckId(stored) === pullDeckId(deck);
}
