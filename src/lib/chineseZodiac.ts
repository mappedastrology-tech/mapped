/**
 * Chinese zodiac — computed, not looked up.
 *
 * The zodiac year does NOT start on 1 January: it starts at Chinese New Year,
 * which is usually the second new moon after the December solstice (the lunar
 * month containing the solstice is month 11, so month 1 begins two new moons
 * later; a leap month right after month 11 pushes it one month later, as in
 * 2034 — see chineseNewYearInstant).
 * Both are computed from real ephemeris in China Standard Time (UTC+8), the
 * meridian the calendar is defined against — so someone born in late January
 * gets the correct (previous) animal instead of an off-by-one-year answer.
 *
 * Three animals are derived, which is how the system is normally read:
 *   - year animal   ("outer" / how the world sees you) — from Chinese New Year
 *   - month animal  ("inner" / your private drives)    — from the solar terms
 *   - hour animal   ("secret" / your true self)        — from the double-hour
 *
 * Month branches follow SOLAR terms, not lunar months: the Tiger month begins
 * at Lì Chūn, when the Sun reaches 315° ecliptic longitude (~4 Feb), and each
 * branch runs 30° of solar longitude from there.
 */

import * as Astronomy from "astronomy-engine";

export const ZODIAC_ANIMALS = [
  "Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake",
  "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig",
] as const;
export type ZodiacAnimal = (typeof ZODIAC_ANIMALS)[number];

export const ZODIAC_ELEMENTS = ["Wood", "Fire", "Earth", "Metal", "Water"] as const;
export type ZodiacElement = (typeof ZODIAC_ELEMENTS)[number];

const CST_OFFSET_MS = 8 * 3600 * 1000; // China Standard Time, UTC+8

export interface ChineseZodiac {
  animal: ZodiacAnimal;        // year ("outer") animal
  element: ZodiacElement;      // year element, from the heavenly stem
  polarity: "Yang" | "Yin";
  yearName: string;            // e.g. "Yang Wood Dragon"
  zodiacYear: number;          // the zodiac year the birth falls in
  newYear: string;             // ISO date of that year's Chinese New Year (CST)
  innerAnimal: ZodiacAnimal;   // month animal
  secretAnimal: ZodiacAnimal;  // hour animal
}

/**
 * The calendar date of an instant on the meridian the Chinese calendar used,
 * as a comparable "YYYY-MM-DD" string. Since 1929 that is China Standard Time
 * (UTC+8); before it, the calendar was reckoned on Beijing's own meridian
 * (116°25' E, UTC+7:45:40), which moves a new moon near midnight to the other
 * day: Chinese New Year 1916 was 3 February, not 4.
 */
const BEIJING_LMT_MS = (7 * 3600 + 45 * 60 + 40) * 1000;
const CST_START = Date.UTC(1928, 11, 31, 16); // 1929-01-01 00:00 CST
function cstDay(d: Date): string {
  const offset = d.getTime() < CST_START ? BEIJING_LMT_MS : CST_OFFSET_MS;
  return new Date(d.getTime() + offset).toISOString().slice(0, 10);
}

/** The next new moon on or after `from` (searching forward). */
function nextNewMoon(from: Date): Date {
  return Astronomy.SearchMoonPhase(0, from, 40)!.date;
}

/**
 * The new moon that starts the lunar month containing `instant`, judged by CST
 * calendar day (a month runs from the day of one new moon up to, not including,
 * the day of the next).
 */
function monthStartContaining(instant: Date): Date {
  const day = cstDay(instant);
  let nm = nextNewMoon(new Date(instant.getTime() - 32 * 86400000));
  for (;;) {
    const next = nextNewMoon(new Date(nm.getTime() + 86400000));
    if (cstDay(next) > day) return nm;
    nm = next;
  }
}

/**
 * The UTC instant of the new moon that begins Chinese New Year for `year`.
 *
 * Until Dec 2026 this was "the second new moon after the December solstice".
 * That shortcut holds almost always, but not in a year whose leap month falls
 * straight after month 11, which happens next in 2033 (the first time since
 * 1645): it would have put Chinese New Year 2034 a month early, on 20 January
 * instead of 19 February, and given everyone born between those dates the
 * wrong animal. (H. Aslaksen, "The Mathematics of the Chinese Calendar".)
 *
 * The full rule, in China Standard Time:
 *   - month 11 is the lunar month that contains the December solstice;
 *   - if 13 new moons start between month 11 of last year and month 11 of
 *     this year, one month in between is a leap month: the first one that
 *     contains no principal solar term (the Sun crossing a multiple of 30°);
 *   - New Year is the start of the second month after month 11, or the third
 *     when the leap month is the first or second month after it.
 */
function chineseNewYearInstant(year: number): Date {
  const m11 = monthStartContaining(Astronomy.Seasons(year - 1).dec_solstice.date);
  const nextM11 = monthStartContaining(Astronomy.Seasons(year).dec_solstice.date);

  // Every month start from this year's month 11 up to next year's.
  const starts: Date[] = [m11];
  while (cstDay(starts[starts.length - 1]) < cstDay(nextM11)) {
    starts.push(nextNewMoon(new Date(starts[starts.length - 1].getTime() + 86400000)));
  }
  const lunations = starts.length - 1; // 12 in an ordinary year, 13 with a leap month

  let leapIndex = -1; // 1 = the month right after month 11
  if (lunations === 13) {
    for (let i = 1; i < starts.length - 1; i++) {
      // Is there a principal term (Sun at a multiple of 30°) on any CST day
      // of this month? Search from the first moment of its first day.
      const dayStart = new Date(Date.parse(`${cstDay(starts[i])}T00:00:00Z`) - (starts[i].getTime() < CST_START ? BEIJING_LMT_MS : CST_OFFSET_MS));
      const lon = Astronomy.SunPosition(dayStart).elon;
      const term = Astronomy.SearchSunLongitude((Math.floor(lon / 30) + 1) * 30 % 360, dayStart, 40);
      const hasTerm = !!term && cstDay(term.date) < cstDay(starts[i + 1]);
      if (!hasTerm) { leapIndex = i; break; }
    }
  }
  return starts[leapIndex === 1 || leapIndex === 2 ? 3 : 2];
}

/**
 * Chinese New Year as a CST calendar date, "YYYY-MM-DD" — the form you want for
 * display or comparison. (The underlying instant is UTC, and CNY falls late in
 * the UTC day often enough that using it directly is an off-by-one trap.)
 */
export function chineseNewYear(year: number): string {
  return cstDay(chineseNewYearInstant(year));
}

/**
 * @param birthDate "YYYY-MM-DD"
 * @param birthTime "HH:MM" local to the birthplace (used for the hour animal)
 * @param utcInstant exact UTC instant of birth, when known. The month animal is
 *   set by solar terms, so a birth within a few hours of a term boundary (~3% of
 *   births) needs the real instant to land on the right side; without it we
 *   assume noon UTC on the birth date.
 */
export function computeChineseZodiac(
  birthDate: string,
  birthTime?: string | null,
  utcInstant?: Date | null,
): ChineseZodiac | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];

  const birth = utcInstant ?? new Date(Date.UTC(y, mo - 1, d, 12, 0));

  // Which zodiac year? Before this year's CNY → the previous zodiac year.
  const zodiacYear = birthDate < chineseNewYear(y) ? y - 1 : y;
  const newYear = chineseNewYear(zodiacYear);   // the CNY that opened THEIR zodiac year

  // Sexagenary cycle: stem (10) gives element + polarity, branch (12) the animal.
  const stem = ((zodiacYear - 4) % 10 + 10) % 10;
  const branch = ((zodiacYear - 4) % 12 + 12) % 12;
  const animal = ZODIAC_ANIMALS[branch];
  const element = ZODIAC_ELEMENTS[Math.floor(stem / 2)];
  const polarity = stem % 2 === 0 ? "Yang" : "Yin";

  // Month ("inner") animal — solar terms. Tiger month starts at solar longitude 315°.
  const sunLon = Astronomy.SunPosition(birth).elon;
  const innerAnimal = ZODIAC_ANIMALS[(2 + Math.floor((((sunLon - 315) % 360) + 360) % 360 / 30)) % 12];

  // Hour ("secret") animal — the double-hours, Rat spanning 23:00–01:00.
  const hour = birthTime && /^\d{1,2}:\d{2}$/.test(birthTime) ? Number(birthTime.split(":")[0]) : 12;
  const secretAnimal = ZODIAC_ANIMALS[Math.floor(((hour + 1) % 24) / 2)];

  return {
    animal, element, polarity,
    yearName: `${polarity} ${element} ${animal}`,
    zodiacYear, newYear, innerAnimal, secretAnimal,
  };
}

/**
 * The plate for each sign, under /public/zodiac.
 *
 * Nine of the twelve are the same creature the Animal Guides library already
 * has painted, so those plates were copied across rather than re-commissioned.
 * They live under their own zodiac/ names deliberately: the two libraries mean
 * different things, and someone can be matched to the Rat as a guide AND be
 * born in a Rat year, so each set has to be replaceable without disturbing the
 * other.
 *
 * Rabbit, Goat and Pig have no honest match — the library's nearest animals are
 * the hare, the wild ram and the wild boar, which are different creatures from
 * the 兔, 羊 and 猪 of the zodiac — so those three are their own plates.
 */
export const ZODIAC_ART: Record<ZodiacAnimal, string> = {
  Rat: "/zodiac/zodiac.rat.webp",
  Ox: "/zodiac/zodiac.ox.webp",
  Tiger: "/zodiac/zodiac.tiger.webp",
  Rabbit: "/zodiac/zodiac.rabbit.webp",
  Dragon: "/zodiac/zodiac.dragon.webp",
  Snake: "/zodiac/zodiac.snake.webp",
  Horse: "/zodiac/zodiac.horse.webp",
  Goat: "/zodiac/zodiac.goat.webp",
  Monkey: "/zodiac/zodiac.monkey.webp",
  Rooster: "/zodiac/zodiac.rooster.webp",
  Dog: "/zodiac/zodiac.dog.webp",
  Pig: "/zodiac/zodiac.pig.webp",
};

/** Short reading per animal — what the sign is traditionally said to carry. */
export const ANIMAL_TRAIT: Record<ZodiacAnimal, string> = {
  Rat: "Quick, resourceful, and always three moves ahead — you find the opening others walk past.",
  Ox: "Steady past the point most people quit. What you start finishes, even if it takes years.",
  Tiger: "Courage first, plan second. You move on instinct and dare the room to keep up.",
  Rabbit: "Diplomatic and quietly exacting — you win by reading the situation, never by force.",
  Dragon: "Vivid and unmissable. You take up space naturally and expect the scale to match.",
  Snake: "Watchful, private, and precise. You say a fraction of what you've worked out.",
  Horse: "Restless and warm, built for movement — fences read as suggestions.",
  Goat: "Gentle and unusually perceptive; you make things beautiful and let others take the credit.",
  Monkey: "Inventive and irreverent, solving by cleverness what others solve by grinding.",
  Rooster: "Direct, exacting, and unafraid to say the thing at the volume it deserves.",
  Dog: "Loyal past the point of sense, with a strong and inconvenient conscience.",
  Pig: "Generous and unguarded — you give the benefit of the doubt long after it's earned.",
};

/** What the element layer adds on top of the animal. */
export const ELEMENT_TRAIT: Record<ZodiacElement, string> = {
  Wood: "Wood grows outward — expansion, cooperation, and a long view of what you're building.",
  Fire: "Fire adds heat and visibility: passion, urgency, and a talent for drawing people in.",
  Earth: "Earth steadies everything: patience, reliability, and a preference for solid ground.",
  Metal: "Metal sharpens: discipline, clarity, and an edge that cuts through vagueness.",
  Water: "Water goes around obstacles — intuition, adaptability, and quiet persistence.",
};
