/** The painting on a glossary word's own page. Its shared-link picture uses it too (lib/share/plates). */
const PLANETS: [RegExp, string][] = [
  [/venus/i, "/planets/venus.webp"], [/mars/i, "/planets/mars.webp"], [/mercury/i, "/planets/mercury.webp"],
  [/saturn/i, "/planets/saturn.webp"], [/jupiter/i, "/planets/jupiter.webp"],
  [/new moon|void/i, "/moons/new-moon.webp"], [/full moon|eclipse/i, "/moons/full-moon.webp"],
  [/moon|node/i, "/images/learn/almanac-monday-moon.webp"], [/sun|solar|birth chart|big three/i, "/images/learn/almanac-sunday-sun.webp"],
];
const BY_CATEGORY: Record<string, string> = {
  "signs-and-houses": "/signs/sign.libra.webp", planets: "/planets/jupiter.webp", timing: "/moons/waxing-crescent.webp",
  relationships: "/planets/venus.webp", "other-systems": "/signs/sign.pisces.webp", basics: "/images/learn/almanac-sunday-sun.webp",
};

/**
 * Words whose planet or group picture would be wrong (Chiron and the aspect
 * words showed Jupiter, Human Design showed Pisces). Each gets a painting that
 * fits: the Moon phase that matches the aspect (new Moon is the Sun and Moon
 * together, first quarter a square, full Moon an opposition), the dark
 * crescent for Lilith, a sunset for the Descendant.
 */
const BY_SLUG: Record<string, string> = {
  conjunction: "/moons/new-moon.webp", square: "/moons/first-quarter.webp", opposition: "/moons/full-moon.webp",
  trine: "/moons/waxing-gibbous.webp", aspects: "/images/cosmic-eye.webp", stellium: "/images/parchment-stars-pair.webp",
  "born-on-the-cusp": "/images/zodiac-wheel-fragment-1.webp", descendant: "/images/cloud-sunset-pink.webp",
  chiron: "/images/learn/chiron-centaur.webp", "black-moon-lilith": "/moons/waning-crescent.webp",
  "human-design": "/images/learn/chakra-crown.webp", "vedic-astrology": "/images/learn/chakra-third-eye.webp",
  "life-path-number": "/images/learn/num-7.webp", "personal-year-number": "/images/learn/num-1.webp",
  "master-number": "/images/learn/num-22.webp",
  "chinese-zodiac": "/images/crystal-ball.webp", retrograde: "/images/learn/almanac-wednesday-mercury.webp",
};

/** The app's painting for a glossary term: its own where it has one, then its planet or Moon phase, otherwise one for its group. */
export function wordArt(slug: string, term: string, category?: string | null): string {
  if (BY_SLUG[slug]) return BY_SLUG[slug];
  const hit = PLANETS.find(([re]) => re.test(term));
  return hit ? hit[1] : BY_CATEGORY[category ?? ""] ?? "/images/learn/almanac-sunday-sun.webp";
}

/**
 * How a painting sits in the glossary's round frame. Most fill it. The ones that
 * reach past its edge are shown whole with room around them (less for the two
 * paper stars, which have empty space of their own).
 */
export const frameFit = (src: string): string =>
  src.endsWith("/parchment-stars-pair.webp") ? "object-contain !rounded-none p-[3px] min-[821px]:p-[8px]"
  : /\/(num-7|num-22|saturn)\.webp$/.test(src) ? "object-contain !rounded-none p-[11px] min-[821px]:p-[30px]"
  : "object-cover";
