/**
 * A picture for every lesson on the Learn path, one list per course in lesson
 * order. All of it is art the app already has. tests/learnPath.test.ts checks
 * that every published lesson has a picture and that the file exists.
 */

const L = "/images/learn/";
const C = "/images/learn/case/";
const R = "/rituals/";
const I = "/ritual%20icons/";
const T = "/images/tarot/";

export const LESSON_ART: Record<string, readonly string[]> = {
  "astrology-foundations": [
    `${C}compass.webp`, `${L}chart-wheel-diagram.svg`, `${I}fire.webp`, `${C}aries.webp`, `${L}almanac-monday-moon.webp`,
    "/planets/jupiter.webp", "/images/today/sun-ring.webp", `${C}houses.webp`, "/planets/venus.webp", "/planets/mars.webp",
    "/planets/mercury.webp", `${C}moon-3.webp`, "/images/today/sparkles.webp", `${C}letter.webp`,
  ],
  "astrology-intermediate": [
    `${L}almanac-sunday-sun.webp`, `${C}leo.webp`, `${R}time-mercury-retrograde.webp`, `${C}moon-3.webp`, `${C}sagittarius.webp`,
    `${C}moon-0.webp`, `${C}moon-2.webp`, "/images/today/sparkles.webp", `${I}spirit.webp`,
  ],
  "astrology-advanced": [
    "/planets/saturn.webp", `${C}moon-1.webp`, "/images/today/sun-ring.webp", `${C}houses.webp`, `${C}candle.webp`,
    `${C}compass.webp`, `${I}water.webp`, `${C}gemini.webp`, `${R}time-venus-retrograde.webp`, `${C}libra.webp`,
  ],
  "tarot-foundations": [
    `${R}tier0-mirror-practice.webp`, `${C}record.webp`, `${T}backside.webp`, `${T}major-0.webp`, `${T}wands-1.webp`, `${T}cups-3.webp`,
    `${T}pentacles-8.webp`, `${T}cups-13.webp`, `${T}major-12.webp`, `${T}major-17.webp`, `${T}major-9.webp`, `${T}major-11.webp`,
  ],
  "numerology-foundations": [
    `${L}num-0.webp`, `${L}num-3.webp`, `${R}tier0-walking-release.webp`, `${C}letter.webp`, `${L}num-5.webp`, `${L}num-22.webp`,
    `${L}num-4.webp`, `${L}num-7.webp`, `${C}libra.webp`, `${R}time-spring-equinox.webp`, `${L}num-2.webp`, `${L}num-9.webp`,
  ],
  "crystals-foundations": [
    `${I}rock.webp`, `${C}cabinet.webp`, `${L}num-1.webp`, `${I}earth.webp`, `${R}zodiac-leo.webp`, `${R}time-venus-retrograde.webp`,
    `${R}tier2-intention-programming.webp`, `${R}tier2-three-stone-decision.webp`, `${R}tier2-starter-activation.webp`, `${R}tier2-incense-cleanse.webp`,
    `${L}num-8.webp`, `${R}tier2-trio-grid.webp`, `${R}tier1-glass-of-water.webp`, `${R}tier2-pocket-practice.webp`,
  ],
  "chakras-foundations": [
    `${L}chakra-crown.webp`, `${L}num-6.webp`, `${R}tier2-color-candle.webp`, `${L}num-7.webp`, `${L}chakra-root.webp`,
    `${L}chakra-heart.webp`, `${L}chakra-throat.webp`, `${R}tier2-incense-cleanse.webp`, `${C}compass.webp`, `${L}num-33.webp`,
  ],
  "herbalism-foundations": [
    `${L}watercolor-botanical-arrangement.webp`, `${R}tier1-kitchen-tea.webp`, `${R}tier1-bay-leaf-wish.webp`, `${R}tier0-hand-on-heart.webp`,
    `${R}tier1-simmer-pot.webp`, `${R}tier0-five-senses.webp`, `${R}time-summer-solstice.webp`, `${C}libra.webp`, `${I}protection.webp`,
    `${L}almanac-ostara.webp`, `${R}tier1-houseplant-blessing.webp`, `${I}health.webp`,
  ],
  "essential-oils-foundations": [
    `${L}dried-flower-branch-mauve.webp`, `${R}zodiac-pisces.webp`, `${R}chronic-spoon-inventory.webp`, `${R}tier2-incense-cleanse.webp`,
    `${R}tier1-salt-bath.webp`, `${R}tier0-five-senses.webp`, `${R}tier1-glass-of-water.webp`, `${L}almanac-sunday-sun.webp`,
    "/images/hand-cutout.webp", `${R}time-mars-retrograde.webp`, "/animals/animal.cat.webp", `${I}protection.webp`,
  ],
  "almanac-foundations": [
    "/moons/waxing-gibbous.webp", `${C}moon-0.webp`, `${R}time-autumn-equinox.webp`, `${I}water.webp`, `${R}tier1-sunset-reflection.webp`,
    "/moons/first-quarter.webp", `${L}almanac-tuesday-mars.webp`, `${L}almanac-litha.webp`, `${R}zodiac-scorpio.webp`, `${I}career.webp`,
    `${R}time-winter-solstice.webp`,
  ],
  "meditation-foundations": [
    "/images/candle.webp", `${R}meditation-three-doors.webp`, "/animals/animal.butterfly.webp", `${R}zodiac-sagittarius.webp`, `${I}air.webp`,
    `${R}zodiac-aquarius.webp`, `${I}heart.webp`, `${R}zodiac-capricorn.webp`, `${R}tier0-cold-water-cleanse.webp`, `${R}tier0-478-reset.webp`,
    `${I}growth.webp`, `${I}rock.webp`, `${R}tier1-houseplant-blessing.webp`, `${R}time-mercury-retrograde.webp`, `${R}pp-long-night.webp`,
  ],
  "dreams-foundations": [
    `${C}moon-1.webp`, `${R}tier2-amethyst-sleep.webp`, `${L}cloud-sunset-pink.webp`, `${I}clarity.webp`, `${R}tier1-mirror-reflection.webp`,
    `${R}tier1-doorway-pause.webp`, "/animals/animal.snake.webp", `${R}pp-long-night.webp`, `${L}halftone-eye.webp`, "/animals/animal.owl.webp",
  ],
  "runes-foundations": [
    `${L}rune-fehu.webp`, `${L}rune-othala.webp`, `${L}num-1.webp`, `${L}rune-uruz.webp`, `${L}rune-hagalaz.webp`, `${L}rune-tiwaz.webp`,
    `${L}rune-gebo.webp`, `${L}rune-ingwaz.webp`, `${I}peace.webp`,
  ],
};

/** The lesson's picture, or undefined so the caller can fall back to the topic's own. */
export function lessonArt(courseId: string, index: number): string | undefined {
  return LESSON_ART[courseId]?.[index];
}

/** Some of the art sits small in its frame. This evens the sizes out side by side. */
export function artZoom(src: string): number {
  if (src.includes("/zodiac-") && src.startsWith(L)) return 1.4;
  if (src.includes("crystal-ball") || src.includes("botanical")) return 1.4;
  if (src.includes("cloud-sunset") || src.includes("halftone-eye")) return 1.45;
  if (src.includes("ritual%20icons")) return 1.25;
  if (src.startsWith("/moons/") || src.includes("dried-flower")) return 1.12;
  if (src === "/planets/saturn.webp") return 1.25;
  return 1;
}
