const SIGN_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const PLANET_ART: Record<string, string> = {
  Mercury: "/planets/mercury.webp", Venus: "/planets/venus.webp", Mars: "/planets/mars.webp",
  Jupiter: "/planets/jupiter.webp", Saturn: "/planets/saturn.webp",
};

/** The app's painting for an event, read from its heading: a Moon phase, the sign something moves into, or the planet. */
export function eventArt(heading: string): string {
  if (/new moon/i.test(heading)) return "/moons/new-moon.webp";
  if (/full moon|eclipse/i.test(heading)) return "/moons/full-moon.webp";
  const into = /(?:moves into|enters|into)\s+([A-Z][a-z]+)/.exec(heading)?.[1];
  if (into && SIGN_NAMES.includes(into)) return `/signs/sign.${into.toLowerCase()}.webp`;
  const planet = Object.keys(PLANET_ART).find((p) => heading.includes(p));
  if (planet) return PLANET_ART[planet];
  if (/\bSun\b/.test(heading)) return "/images/learn/almanac-sunday-sun.webp";
  if (/\bMoon\b/.test(heading)) return "/images/learn/almanac-monday-moon.webp";
  return "/moons/full-moon.webp";
}
