/**
 * Empty houses for the Insights tab: which of the 12 houses hold none of the
 * ten planets, and how each one is read through the planet that rules the
 * sign on its cusp. Only the ten planets count, which is the usual
 * convention; Chiron, the Nodes, Lilith and the asteroids don't fill a house.
 */

import { SIGN_FULL } from "@/lib/knowledge";

const TEN_PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

/** Modern rulers, the same ones the chart ruler uses. */
const SIGN_RULER: Record<string, string> = {
  Ari: "Mars", Tau: "Venus", Gem: "Mercury", Can: "Moon", Leo: "Sun", Vir: "Mercury",
  Lib: "Venus", Sco: "Pluto", Sag: "Jupiter", Cap: "Saturn", Aqu: "Uranus", Pis: "Neptune",
};

/** What each house is about, in plain words. */
export const HOUSE_AREA: Record<number, string> = {
  1: "you, your body and the way you come across",
  2: "money, belongings and what you value",
  3: "talking, writing, siblings and your neighborhood",
  4: "home, family and your private life",
  5: "fun, romance, creativity and children",
  6: "daily routines, work and everyday habits",
  7: "partners and close one-on-one relationships",
  8: "shared money, intimacy and big life changes",
  9: "travel, study and what you believe",
  10: "career, reputation and your public life",
  11: "friends, groups and your hopes for the future",
  12: "rest, time alone and your inner life",
};

/** Short form of each house's area, to join two houses in one sentence. */
const HOUSE_SHORT: Record<number, string> = {
  1: "how you come across", 2: "your money and belongings", 3: "everyday talk and learning",
  4: "home and family", 5: "fun, romance and creativity", 6: "your daily routines and work",
  7: "your close partnerships", 8: "shared money and big changes", 9: "travel, study and your beliefs",
  10: "your career and reputation", 11: "your friends and groups", 12: "rest and time alone",
};

/** "the Sun", "the Moon", otherwise the planet's name. */
const withThe = (planet: string) => (planet === "Sun" || planet === "Moon" ? `the ${planet}` : planet);

const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];

export const EMPTY_HOUSES_INTRO = [
  "Your chart is divided into 12 slices called houses, and each one stands for a part of your life, like money, home or friendships. On the chart wheel they are the numbered slices. The 1st house starts at the left side, just under the horizontal line, and the numbers go down and around the circle from there.",
  "An empty house is a slice with none of the ten planets in it. Everyone has some, because ten planets can't fill twelve slices, and most charts have four to six. That part of your life is still active for you. With no planet sitting there from birth, it tends to ask for less of your attention and often feels more straightforward.",
  "To read an empty house, look at the sign where the slice starts and at the planet that rules that sign. Where that planet sits in your chart shows which other part of your life feeds the empty one.",
];

interface PlanetLike { name: string; sign: string; house: number | string | null }
interface HouseLike { number: number; sign: string }

export interface EmptyHouseReading {
  house: number;
  area: string;
  sign: string;
  ruler: string;
  rulerHouse: number | null;
  rulerSign: string | null;
  text: string;
}

function houseNum(h: number | string | null): number | null {
  if (h == null) return null;
  const n = typeof h === "number" ? h : parseInt(String(h), 10);
  return n >= 1 && n <= 12 ? n : null;
}

/** Empty houses with a plain reading for each. Empty array without houses (no birth time). */
export function emptyHouseReadings(planets: PlanetLike[], houses: HouseLike[]): EmptyHouseReading[] {
  if (!houses || houses.length !== 12) return [];
  const occupied = new Set<number>();
  for (const p of planets) {
    if (!TEN_PLANETS.includes(p.name)) continue;
    const n = houseNum(p.house);
    if (n) occupied.add(n);
  }
  if (occupied.size === 0) return []; // no house data on the planets
  const out: EmptyHouseReading[] = [];
  for (const h of [...houses].sort((a, b) => a.number - b.number)) {
    if (occupied.has(h.number)) continue;
    const ruler = SIGN_RULER[h.sign];
    const rp = planets.find((p) => p.name === ruler);
    const rulerHouse = rp ? houseNum(rp.house) : null;
    const signName = SIGN_FULL[h.sign] || h.sign;
    const area = HOUSE_AREA[h.number];
    let text = `Your ${ORD[h.number]} house is about ${area}. It starts in ${signName}, and ${signName} is ruled by ${withThe(ruler)}.`;
    if (rp && rulerHouse) {
      text += ` Your ${ruler} sits in your ${ORD[rulerHouse]} house, which is about ${HOUSE_AREA[rulerHouse]}. That means ${HOUSE_SHORT[rulerHouse]} can shape ${HOUSE_SHORT[h.number]}.`;
    }
    out.push({ house: h.number, area, sign: h.sign, ruler, rulerHouse, rulerSign: rp?.sign ?? null, text });
  }
  return out;
}
