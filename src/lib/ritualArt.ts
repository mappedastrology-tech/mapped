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
  "tier0-478-reset",
  "tier0-burn-list",
  "tier0-cold-water-cleanse",
  "tier0-five-senses",
  "tier0-hand-on-heart",
  "tier0-letter-to-future",
  "tier0-mirror-practice",
  "tier0-shower-reset",
  "tier0-sun-on-skin",
  "tier0-talk-to-plant",
  "tier0-three-things-gratitude",
  "tier0-walking-release",
  "tier1-bay-leaf-wish",
  "tier1-candle-manifestation",
  "tier1-cinnamon-money",
  "tier1-doorway-pause",
  "tier1-glass-of-water",
  "tier1-houseplant-blessing",
  "tier1-kitchen-tea",
  "tier1-mirror-reflection",
  "tier1-rain-ritual",
  "tier1-salt-bath",
  "tier1-salt-threshold",
  "tier1-simmer-pot",
  "tier1-sunset-reflection",
  "zodiac-aries",
  "zodiac-cancer",
  "zodiac-gemini",
  "zodiac-leo",
  "zodiac-taurus",
  "zodiac-virgo",
]);

/** Path to a ritual's own picture, or null when it has none yet. */
export function ritualArtSrc(id: string | undefined | null): string | null {
  if (!id || !RITUAL_ART_IDS.has(id)) return null;
  return `/rituals/${id}.webp`;
}
