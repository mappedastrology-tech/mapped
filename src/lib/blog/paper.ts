/**
 * What the blog and glossary index pages are built from (the "plain paper"
 * look Taylor picked on Dec 22 2026): the five glossary groups a beginner
 * browses by, the app art beside each word, and the torn edge drawn on every
 * paper card.
 */
import type { Explainer } from "@/lib/blog/explainers";

export type GroupKey = "basics" | "planets" | "sky" | "relationships" | "other";

export interface GlossaryGroup {
  key: GroupKey;
  name: string;
  blurb: string;
  /** The main picture on the group's paper strip, and a smaller one beside it. */
  art: string;
  accent?: string;
  slugs: string[];
}

export const GLOSSARY_GROUPS: GlossaryGroup[] = [
  {
    key: "basics", name: "Chart basics", blurb: "Start here if you have never opened a birth chart.",
    art: "/signs/sign.aries.webp", accent: "/images/learn/halftone-eye.webp",
    slugs: ["aspects", "big-three", "birth-chart", "birth-time", "elements", "houses", "midheaven", "modalities", "moon-sign", "north-node", "rising-sign", "ruling-planet", "sun-sign", "tropical-and-sidereal-zodiac", "whole-sign-houses", "born-on-the-cusp", "descendant", "stellium", "south-node", "conjunction", "trine", "square", "opposition"],
  },
  {
    key: "planets", name: "Planets in your chart", blurb: "Each planet shows one part of you, like how you love or how you talk.",
    art: "/planets/venus.webp", accent: "/images/learn/sparkle-stars-sketch.webp",
    slugs: ["mars-sign", "mercury-sign", "venus-sign", "saturn-return", "solar-return", "chiron", "black-moon-lilith"],
  },
  {
    key: "sky", name: "Moon and sky events", blurb: "These words explain what the sky is doing right now and how it touches your chart.",
    art: "/moons/full-moon.webp", accent: "/images/learn/cloud-sunset-pink.webp",
    slugs: ["eclipse", "full-moon", "new-moon", "mercury-retrograde", "retrograde", "transits", "void-of-course-moon"],
  },
  {
    key: "relationships", name: "Relationships", blurb: "These words explain how two people's charts are compared.",
    art: "/images/learn/halftone-eye.webp", accent: "/images/learn/dried-flower-branch-mauve.webp",
    slugs: ["compatibility", "composite-chart", "synastry"],
  },
  {
    key: "other", name: "Other systems", blurb: "These are other ways of reading a person that sit beside astrology.",
    art: "/images/learn/crystal-ball.webp", accent: "/images/learn/sparkle-stars-sketch.webp",
    slugs: ["chinese-zodiac", "human-design", "life-path-number", "personal-year-number", "vedic-astrology"],
  },
];

/** A word that isn't listed above goes in the group its category fits. */
const BY_CATEGORY: Record<string, GroupKey> = {
  basics: "basics", "signs-and-houses": "basics", planets: "planets", timing: "sky", relationships: "relationships", "other-systems": "other",
};

export function groupOf(e: Pick<Explainer, "slug" | "category">): GroupKey {
  return GLOSSARY_GROUPS.find((g) => g.slugs.includes(e.slug))?.key ?? BY_CATEGORY[e.category] ?? "basics";
}

export function groupName(k: GroupKey): string {
  return GLOSSARY_GROUPS.find((g) => g.key === k)!.name;
}

/** How a word is written on the page, where the stored term reads oddly. */
const LABELS: Record<string, string> = { "north-node": "North Node", "south-node": "South Node" };
export const termLabel = (e: Pick<Explainer, "slug" | "term">) => LABELS[e.slug] ?? e.term;

const TERM_ART: Record<string, string> = {
  aspects: "/images/learn/sparkle-stars-sketch.webp",
  "big-three": "/images/learn/cosmic-eye.webp",
  "birth-chart": "/images/learn/zodiac-wheel-fragment-1.webp",
  "birth-time": "/images/learn/almanac-monday-moon.webp",
  elements: "/images/learn/watercolor-botanical-arrangement.webp",
  houses: "/images/learn/zodiac-wheel-fragment-1.webp",
  midheaven: "/images/learn/almanac-sunday-sun.webp",
  modalities: "/images/learn/parchment-stars-pair.webp",
  "moon-sign": "/moons/waxing-crescent.webp",
  "north-node": "/images/learn/halftone-eye.webp",
  "rising-sign": "/images/learn/almanac-sunday-sun.webp",
  "ruling-planet": "/planets/jupiter.webp",
  "sun-sign": "/images/learn/cosmic-eye.webp",
  "tropical-and-sidereal-zodiac": "/images/learn/zodiac-wheel-fragment-1.webp",
  "whole-sign-houses": "/images/learn/num-7.webp",
  "mars-sign": "/planets/mars.webp",
  "mercury-sign": "/planets/mercury.webp",
  "venus-sign": "/planets/venus.webp",
  "saturn-return": "/planets/saturn.webp",
  "solar-return": "/images/learn/almanac-sunday-sun.webp",
  eclipse: "/moons/new-moon.webp",
  "full-moon": "/moons/full-moon.webp",
  "new-moon": "/moons/new-moon.webp",
  "mercury-retrograde": "/planets/mercury.webp",
  retrograde: "/images/learn/almanac-wednesday-mercury.webp",
  transits: "/images/learn/parchment-stars-pair.webp",
  "void-of-course-moon": "/moons/waning-crescent.webp",
  compatibility: "/images/learn/dried-flower-branch-mauve.webp",
  "composite-chart": "/images/learn/halftone-eye.webp",
  synastry: "/images/learn/paper-sun.webp",
  "chinese-zodiac": "/images/learn/almanac-yule.webp",
  "human-design": "/images/learn/chakra-crown.webp",
  "life-path-number": "/images/learn/num-7.webp",
  "personal-year-number": "/images/learn/num-1.webp",
  "vedic-astrology": "/images/learn/chakra-third-eye.webp",
  "born-on-the-cusp": "/images/learn/zodiac-wheel-fragment-1.webp",
  descendant: "/images/learn/almanac-monday-moon.webp",
  stellium: "/images/learn/parchment-stars-pair.webp",
  "south-node": "/images/learn/halftone-eye.webp",
  chiron: "/images/learn/crystal-ball.webp",
  "black-moon-lilith": "/moons/waning-crescent.webp",
  conjunction: "/images/learn/sparkle-stars-sketch.webp",
  trine: "/images/learn/watercolor-botanical-arrangement.webp",
  square: "/images/learn/parchment-stars-pair.webp",
  opposition: "/images/learn/paper-sun.webp",
};

export function termArt(e: Pick<Explainer, "slug" | "category">): string {
  return TERM_ART[e.slug] ?? GLOSSARY_GROUPS.find((g) => g.key === groupOf(e))!.art;
}

/** The first sentence of a word's answer, for the short note on the index. */
export function firstSentence(text: string): string {
  const m = /^[\s\S]*?[.!?](?=\s+[A-Z(]|\s*$)/.exec(text.trim());
  return (m ? m[0] : text).trim();
}

/**
 * A torn paper edge as a CSS clip-path. The jags are a few pixels deep
 * whatever the card's size, and the same seed always gives the same edge, so
 * the server and the browser draw the same shape.
 */
export function tornEdge(seed: number, depth = 7): string {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const pts: string[] = [];
  const steps = 34;
  const j = () => (rnd() * depth).toFixed(1);
  for (let i = 0; i <= steps; i++) pts.push(`${((i / steps) * 100).toFixed(2)}% ${j()}px`);
  for (let i = 1; i < steps / 2; i++) pts.push(`calc(100% - ${j()}px) ${((i / (steps / 2)) * 100).toFixed(2)}%`);
  for (let i = steps; i >= 0; i--) pts.push(`${((i / steps) * 100).toFixed(2)}% calc(100% - ${j()}px)`);
  for (let i = steps / 2 - 1; i >= 1; i--) pts.push(`${j()}px ${((i / (steps / 2)) * 100).toFixed(2)}%`);
  return `polygon(${pts.join(", ")})`;
}

/** The engraved sign glyphs: Astrologicus draws Aries to Pisces on A to L. */
export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
export const signGlyph = (i: number) => "ABCDEFGHIJKL"[i];
