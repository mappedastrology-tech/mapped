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
  "tarot-pull": { title: "Pull a free tarot card", subject: "tarot card", plate: { style: "paper", art: "/tarot/classic/major-17.webp" } },
};
