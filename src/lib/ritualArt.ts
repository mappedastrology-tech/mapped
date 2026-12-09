/**
 * Rituals that have their own painted picture in /public/rituals/<id>.webp.
 * Painted in the moon-icon watercolor style on a transparent background.
 * Rituals not listed here keep their element/category icon.
 */
export const RITUAL_ART_IDS: ReadonlySet<string> = new Set([
  "career-after-layoff",
  "chronic-spoon-inventory",
  "meditation-cord-cutting",
  "meditation-three-doors",
  "pp-long-night",
  "tier0-cold-water-cleanse",
  "tier0-hand-on-heart",
  "tier1-bay-leaf-wish",
  "tier1-cinnamon-money",
  "tier1-salt-threshold",
  "tier1-simmer-pot",
  "zodiac-virgo",
]);

/** Path to a ritual's own picture, or null when it has none yet. */
export function ritualArtSrc(id: string | undefined | null): string | null {
  if (!id || !RITUAL_ART_IDS.has(id)) return null;
  return `/rituals/${id}.webp`;
}
