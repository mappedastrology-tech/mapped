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
  "tier2-amethyst-sleep",
  "tier2-color-candle",
  "tier2-crystal-bath",
  "tier2-heart-opening",
  "tier2-incense-cleanse",
  "tier2-intention-programming",
  "tier2-pocket-practice",
  "tier2-starter-activation",
  "tier2-three-stone-decision",
  "tier2-trio-grid",
  "time-autumn-equinox",
  "time-mars-retrograde",
  "time-mercury-retrograde",
  "time-spring-equinox",
  "time-summer-solstice",
  "time-venus-retrograde",
  "time-winter-solstice",
  "zodiac-aquarius",
  "zodiac-aries",
  "zodiac-big-three",
  "zodiac-cancer",
  "zodiac-capricorn",
  "zodiac-gemini",
  "zodiac-leo",
  "zodiac-pisces",
  "zodiac-sagittarius",
  "zodiac-scorpio",
  "zodiac-taurus",
  "zodiac-virgo",
]);

/**
 * New rituals that borrow an existing painting until they get their own
 * (Dec 2026 winter batch). Each one shows an object the ritual actually
 * uses: the red thread for the string ritual, the envelope for the letter.
 */
export const RITUAL_ART_BORROWED: Readonly<Record<string, string>> = {
  "folk-full-moon-untie-it": "/rituals/meditation-cord-cutting.webp",
  "folk-full-moon-moon-water": "/rituals/tier1-glass-of-water.webp",
  "folk-full-moon-dream-question": "/moons/full-moon.webp",
  "folk-mothers-night-letter": "/rituals/tier0-letter-to-future.webp",
  "folk-yule-watch-the-light": "/rituals/tier1-sunset-reflection.webp",
  "folk-rauhnachte-13-wishes": "/rituals/tier0-burn-list.webp",
  "folk-rauhnachte-dream-log": "/rituals/pp-long-night.webp",
  "folk-rauhnachte-clear-the-house": "/rituals/tier1-doorway-pause.webp",
  "folk-wassail-cup": "/rituals/tier1-simmer-pot.webp",
};

/** Path to a ritual's picture, or null when it has none yet. */
export function ritualArtSrc(id: string | undefined | null): string | null {
  if (!id) return null;
  if (RITUAL_ART_BORROWED[id]) return RITUAL_ART_BORROWED[id];
  if (!RITUAL_ART_IDS.has(id)) return null;
  return `/rituals/${id}.webp`;
}
