/**
 * A shuffle that gives the same order on the server and in the browser.
 *
 * Lesson blocks are server-rendered, so a Math.random() shuffle in a useState
 * initializer runs twice (once on each side), the two orders differ, and React
 * throws the page away with a hydration error. Seeding from the block's own
 * text keeps the order mixed relative to the answers but identical everywhere.
 * Reshuffling after a tap can still use Math.random.
 */
/** A small deterministic PRNG, so a seed always yields the same order. */
export function seededShuffle(items: readonly string[], seed: string): string[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), h | 1);
    h ^= h + Math.imul(h ^ (h >>> 7), h | 61);
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
