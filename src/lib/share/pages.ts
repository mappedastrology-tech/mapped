/** The website's list pages, and the title and plate each one is shared with. */
import type { Plate } from "@/lib/share/plates";

export const SHARE_PAGES: Record<string, { title: string; subject: string; plate: Plate }> = {
  blog: { title: "The Mapped Blog", subject: "Blog", plate: { style: "paper", art: "/images/learn/num-7.webp" } },
  glossary: { title: "The Mapped Glossary", subject: "Glossary", plate: { style: "paper", art: "/signs/sign.aries.webp" } },
  holidays: { title: "The witch's holidays and rituals to try", subject: "holidays", plate: { style: "paper", art: "/images/learn/almanac-beltane.webp" } },
  astrology: { title: "Learn to read your birth chart", subject: "birth chart", plate: { style: "paper", art: "/images/cosmic-eye.webp" } },
  newsletter: { title: "Plan your week with the sky in mind", subject: "the sky", plate: { style: "sky", art: "/moons/waxing-gibbous.webp" } },
  "birth-chart": { title: "Make your free birth chart", subject: "birth chart", plate: { style: "paper", art: "/images/learn/almanac-sunday-sun.webp" } },
  humandesign: { title: "Find your human design type", subject: "human design", plate: { style: "paper", art: "/images/learn/chakra-crown.webp" } },
  lifepath: { title: "Find your life path number", subject: "life path", plate: { style: "paper", art: "/images/learn/num-1.webp" } },
  zodiac: { title: "Find your Sun, Moon and rising signs", subject: "rising signs", plate: { style: "paper", art: "/moons/full-moon.webp" } },
  "chinese-zodiac": { title: "Find your Chinese zodiac animal", subject: "Chinese zodiac", plate: { style: "paper", art: "/images/learn/parchment-stars-pair.webp" } },
  "compatibility-chart": { title: "Compare your birth charts", subject: "birth charts", plate: { style: "paper", art: "/planets/venus.webp" } },
  "composite-chart": { title: "Make one chart for the two of you", subject: "two of you", plate: { style: "paper", art: "/tarot/classic/cups-2.webp" } },
  "vedic-birth-chart": { title: "Make your Vedic birth chart", subject: "Vedic birth chart", plate: { style: "paper", art: "/images/learn/chakra-third-eye.webp" } },
  "solar-return": { title: "See what this birthday year is about", subject: "birthday year", plate: { style: "paper", art: "/images/learn/almanac-sunday-sun.webp" } },
  "transit-chart": { title: "See your chart today", subject: "chart today", plate: { style: "sky", art: "/planets/saturn.webp" } },
  astrocartography: { title: "Find your places on the map", subject: "places", plate: { style: "paper", art: "/images/cosmic-eye.webp" } },
  "numerology-chart": { title: "Read the numbers in your name", subject: "numbers", plate: { style: "paper", art: "/images/learn/num-7.webp" } },
  "birth-moon-phase": { title: "What Moon were you born under?", subject: "Moon", plate: { style: "sky", art: "/moons/waxing-gibbous.webp" } },
  "find-birth-time": { title: "Find your birth time", subject: "birth time", plate: { style: "paper", art: "/images/learn/crystal-ball.webp" } },
  "tarot-pull": { title: "Pull a free tarot card", subject: "tarot card", plate: { style: "paper", art: "/tarot/classic/major-17.webp" } },
};
