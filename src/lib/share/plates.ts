/**
 * Which picture a shared link shows (Taylor's pick, Dec 29 2026): torn paper
 * for most pages, the night sky for anything about the planets, the Moon or
 * the week's sky.
 *
 * A plate is the finished picture without its title: assets/share/plates/
 * <style>-<painting>.jpg, drawn by scripts/share-plates.cjs. The title is put
 * on when the link is shared (app/share), so a new post gets its own picture
 * the moment it is published.
 */
import { groupOf } from "@/lib/blog/paper";
import { wordArt } from "@/lib/blog/wordArt";
import { HOLIDAYS, LESSON_TOPICS } from "@/lib/blog/guides";

export type ShareStyle = "paper" | "sky";
export interface Plate { style: ShareStyle; art: string }

const nameOf = (path: string) => path.split("/").pop()!.replace(/\.\w+$/, "").replace(/^sign\./, "sign-");
export const plateFile = (p: Plate) => `${p.style}-${nameOf(p.art)}.jpg`;

const FLOWERS = "/images/watercolor-botanical-arrangement.webp";

/** Paintings that suit a shared picture better than the one on the page. */
const WORD: Record<string, string> = {
  // The page's bottle of mercury is glass, which gets lost on the night sky.
  retrograde: "/planets/mercury.webp",
  // Each of these shares its page's painting with several other words, and a
  // row of links with the same picture looks like a mistake.
  "birth-time": "/images/candle.webp", "ruling-planet": "/planets/jupiter.webp", elements: FLOWERS,
  modalities: "/signs/sign.leo.webp", midheaven: "/signs/sign.capricorn.webp", "whole-sign-houses": "/signs/sign.aquarius.webp",
  compatibility: "/tarot/classic/cups-2.webp", "composite-chart": "/images/dried-flower-bouquet.webp",
};
const LESSON: Record<string, string> = { Marriage: FLOWERS, Love: "/images/dried-flower-bouquet.webp" };

export function wordPlate(e: { slug: string; term: string; category: string }): Plate {
  const group = groupOf(e as Parameters<typeof groupOf>[0]);
  return { style: group === "planets" || group === "sky" ? "sky" : "paper", art: WORD[e.slug] ?? wordArt(e.slug, e.term, e.category) };
}

export function lessonPlate(topic: string): Plate {
  return { style: "paper", art: LESSON[topic] ?? LESSON_TOPICS.find((t) => t.topic === topic)?.art ?? "/images/learn/almanac-sunday-sun.webp" };
}

export function holidayPlate(slug: string): Plate {
  const key = HOLIDAYS.find((h) => slug.startsWith(`${h.key}-`))?.key;
  return { style: "paper", art: key ? `/images/learn/almanac-${key}.webp` : FLOWERS };
}

/** A week-ahead post leads with the week's Moon when it has one, otherwise a planet. */
export function weekPlate(hero: string | null): Plate {
  return { style: "sky", art: hero && /^\/(moons|planets)\/[a-z-]+\.webp$/.test(hero) ? hero : "/planets/saturn.webp" };
}

/** The day's post: a Moon or planet on the night sky, an almanac painting on torn paper, and the flowers for anything without a plate of its own. */
export function articlePlate(hero: string | null): Plate {
  if (hero && /^\/(moons|planets)\/[a-z-]+\.webp$/.test(hero)) return weekPlate(hero);
  const key = hero && /^\/images\/learn\/almanac-([a-z]+)\.webp$/.exec(hero)?.[1];
  if (key && HOLIDAYS.some((h) => h.key === key)) return { style: "paper", art: hero! };
  return { style: "paper", art: FLOWERS };
}

/** Every plate the pages can ask for, for the drawing script and the test. */
export function allPlates(terms: { slug: string; term: string; category: string }[]): Plate[] {
  const moons = ["new-moon", "waxing-crescent", "first-quarter", "waxing-gibbous", "full-moon", "waning-gibbous", "third-quarter", "waning-crescent"];
  const planets = ["mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];
  const all = [
    ...terms.map(wordPlate),
    ...["basics", "signs-and-houses", "planets", "timing", "relationships", "other-systems"].map((category) => wordPlate({ slug: "a-new-word", term: "A new word", category })),
    ...LESSON_TOPICS.map((t) => lessonPlate(t.topic)), lessonPlate("Something new"),
    ...HOLIDAYS.map((h) => holidayPlate(`${h.key}-2027`)), holidayPlate("something-new"),
    ...moons.map((m) => weekPlate(`/moons/${m}.webp`)), ...planets.map((p) => weekPlate(`/planets/${p}.webp`)), weekPlate(null),
  ];
  return [...new Map(all.map((p) => [plateFile(p), p])).values()];
}
