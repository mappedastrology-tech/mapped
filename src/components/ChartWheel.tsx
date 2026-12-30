"use client";

/**
 * Names and symbols for the signs and planets. The wheel itself is
 * components/chart/ChartSlices.
 */

// Zodiac symbols (MF Zodiac Dings)
export const ZODIAC_SVG_FILES: Record<string, string> = {
  Ari: "/signs/aries.svg",
  Tau: "/signs/taurus.svg",
  Gem: "/signs/gemini.svg",
  Can: "/signs/cancer.svg",
  Leo: "/signs/leo.svg",
  Vir: "/signs/virgo.svg",
  Lib: "/signs/libra.svg",
  Sco: "/signs/scorpio.svg",
  Sag: "/signs/sagittarius.svg",
  Cap: "/signs/capricorn.svg",
  Aqu: "/signs/aquarius.svg",
  Pis: "/signs/pisces.svg",
};

// Keep these exports for other components
const SIGN_GLYPHS: Record<string, string> = {
  Ari: "\u2648\uFE0E", Tau: "\u2649\uFE0E", Gem: "\u264A\uFE0E", Can: "\u264B\uFE0E",
  Leo: "\u264C\uFE0E", Vir: "\u264D\uFE0E", Lib: "\u264E\uFE0E", Sco: "\u264F\uFE0E",
  Sag: "\u2650\uFE0E", Cap: "\u2651\uFE0E", Aqu: "\u2652\uFE0E", Pis: "\u2653\uFE0E",
};

const SIGN_NAMES: Record<string, string> = {
  Ari: "Aries", Tau: "Taurus", Gem: "Gemini", Can: "Cancer",
  Leo: "Leo", Vir: "Virgo", Lib: "Libra", Sco: "Scorpio",
  Sag: "Sagittarius", Cap: "Capricorn", Aqu: "Aquarius", Pis: "Pisces",
};

const PLANET_GLYPHS: Record<string, string> = {
  Sun: "\u2609", Moon: "\u263D", Mercury: "\u263F", Venus: "\u2640",
  Mars: "\u2642", Jupiter: "\u2643", Saturn: "\u2644", Uranus: "\u2645",
  Neptune: "\u2646", Pluto: "\u2647",
};

export { SIGN_NAMES, SIGN_GLYPHS, PLANET_GLYPHS };
