/**
 * The birthday reading: what the birthday banner opens.
 *
 * On someone's birthday a short set of slides plays first, then lands on one
 * overview page. Both are built from this one reading, so they always agree.
 *
 * Everything here is computed from the saved chart, and written for someone
 * who has never opened a birth chart: the year's feel (the solar return
 * Ascendant), what the heart needs (the solar return Moon), the planet running
 * the year (the annual profection's Lord of the Year), the Moon and Chinese
 * zodiac then and now, and the next Jupiter or Saturn return.
 *
 * The solar return Ascendant and Moon need a birth time: without one the return
 * is only known to within half a day, which moves the Ascendant through every
 * sign and the Moon by several degrees. Those parts are left out then, as is the
 * Lord of the Year, which counts from the rising sign.
 *
 * The words say what each placement means for the year. They describe themes to
 * notice and never predict events (see tests/copySafety.test.ts).
 */

import { calculateSolarReturn } from "./astro/calculateSolarReturn";
import { norm360 } from "./astro/birthMoonPhase";
import { elongationAtUtc } from "./astro/moonRange";
import { getPlanetLongitude, julday } from "./astro/ephemeris";
import { resolveBirthOffset } from "./astro/birthTimezone";
import { getLordOfTheYear } from "./rulers";
import { computeChineseZodiac, ZODIAC_ART, type ZodiacAnimal } from "./chineseZodiac";
import { relationsToYear, type YearRelation } from "./chineseZodiacGuide";
import { reduceNumber } from "./numerology";

type SignKey = "Ari" | "Tau" | "Gem" | "Can" | "Leo" | "Vir" | "Lib" | "Sco" | "Sag" | "Cap" | "Aqu" | "Pis";

interface Titled { title: string; body: string }

/** The feel of the year, from the solar return rising sign. */
export const YEAR_FEEL: Record<SignKey, Titled> = {
  Ari: { title: "Going first", body: "This year asks you to go first. It favors starting things on your own steam instead of waiting for a perfect moment." },
  Tau: { title: "Steady ground", body: "This year moves at a slower, steadier pace. It favors comfort, routines that hold, and building something that lasts." },
  Gem: { title: "Curiosity", body: "This year runs on conversations, short trips and new ideas. It favors staying curious and saying yes to learning." },
  Can: { title: "Home and family", body: "This year centers on the people and places that feel like home. It favors looking after yourself as carefully as you look after everyone else." },
  Leo: { title: "Being seen", body: "This year puts you a little more in view. It favors making things, saying what you love out loud, and letting people see you do it." },
  Vir: { title: "Getting it right", body: "This year is about the details of daily life. It favors better habits, simpler systems, and taking good care of your body." },
  Lib: { title: "Other people", body: "This year runs through your partnerships of every kind. The work is speaking up for yourself inside them." },
  Sco: { title: "Going deep", body: "This year asks for honesty with yourself. It favors letting go of what you have outgrown and keeping what is real." },
  Sag: { title: "The bigger picture", body: "This year pulls you toward travel, learning and big questions. It favors anything that widens your view." },
  Cap: { title: "Building", body: "This year favors long-term goals and steady effort. What you put in now tends to keep paying off later." },
  Aqu: { title: "Your own way", body: "This year favors breaking old patterns and trying your own way. Friends and groups play a bigger part than usual." },
  Pis: { title: "Slowing down", body: "This year is softer and more inward. It favors rest, imagination, and paying attention to your feelings and dreams." },
};

/** What the heart needs this year, from the solar return Moon sign. */
export const HEART_NEEDS: Record<SignKey, Titled> = {
  Ari: { title: "Room to act", body: "Your heart needs room to act on what it feels this year. Waiting around makes you restless, so let yourself move." },
  Tau: { title: "Comfort", body: "Your heart needs comfort and calm this year. Good food, time outside and a steady routine help you feel like yourself." },
  Gem: { title: "Talking it out", body: "Your heart works through things by talking and writing this year. A friend who listens or a notebook goes a long way." },
  Can: { title: "Home", body: "Home and family pull at you more than usual this year. Old memories may come up, and they can be felt without being fixed." },
  Leo: { title: "To be celebrated", body: "Your heart wants to be noticed and appreciated this year. Making something of your own helps it feel full." },
  Vir: { title: "To be useful", body: "Your heart settles when you are helping or fixing something this year. Not every feeling needs a solution, and that is fine." },
  Lib: { title: "Peace with people", body: "Your heart needs fairness and calm in your relationships this year. Your own peace counts as much as anyone else's." },
  Sco: { title: "The truth", body: "Your heart wants depth and honesty this year. Small talk wears thin, and the real conversations matter most." },
  Sag: { title: "Room to roam", body: "Your heart needs freedom and something to look forward to this year. A trip, a class or a new idea can lift you." },
  Cap: { title: "Something solid", body: "Your heart feels safest with a plan this year. Progress you can see, even small progress, helps you feel steady." },
  Aqu: { title: "Room to be you", body: "Your heart needs room to be different this year. Time with friends who get you matters more than fitting in." },
  Pis: { title: "Quiet", body: "Your heart needs quiet and gentleness this year. Time alone, music and rest help you hear what you actually feel." },
};

/** The planet running the year (Lord of the Year), in plain words. */
export const PLANET_IN_CHARGE: Record<string, string> = {
  Sun: "The Sun stands for who you are and how you shine. It runs your year, so the year favors being more fully yourself.",
  Moon: "The Moon stands for feelings, comfort and home. It runs your year, so the year favors looking after your needs and the people close to you.",
  Mercury: "Mercury is the planet of thinking, talking and learning. It runs your year, so the year favors conversations, writing and new skills.",
  Venus: "Venus is the planet of love, beauty and what you value. It runs your year, so the year favors relationships, pleasure and making things lovely.",
  Mars: "Mars is the planet of drive and courage. It runs your year, so the year favors taking action and standing up for what you want.",
  Jupiter: "Jupiter is the planet of growth and generosity. It runs your year, so the year favors saying yes, learning and widening your world.",
  Saturn: "Saturn is the planet of structure and slow, steady work. It runs your year, so the year rewards finishing what you start.",
};

/** The planet in charge in one short line, for the overview's picture cards. */
export const PLANET_LINE: Record<string, string> = {
  Sun: "A year for being more fully yourself.",
  Moon: "A year for looking after your needs and your people.",
  Mercury: "A year for conversations, writing and new skills.",
  Venus: "A year for love, pleasure and making things lovely.",
  Mars: "A year for taking action and going after what you want.",
  Jupiter: "A year for saying yes and widening your world.",
  Saturn: "A year that rewards finishing what you start.",
};

/** How your animal meets this year's animal, in one short line. */
const ANIMAL_LINE: Record<string, string> = {
  own: "It's your own animal's year, a year to take extra care.",
  clash: "A clash year, so stay flexible.",
  triangle: "A friendly year for you.",
  harmony: "A helpful year for you.",
  harm: "A year to be patient with small mix-ups.",
  break: "A year to double-check your plans.",
  punishment: "A year to go easy on commitments.",
  neutral: "A year that's neither helpful nor hard for you.",
};

/** The first sentence of a short paragraph. */
export function firstSentence(s: string): string {
  const m = s.match(/^.*?[.!?](?=\s|$)/);
  return m ? m[0] : s;
}

/** Where the year's planet shows up, by the profected house. */
export const YEAR_AREA: Record<number, string> = {
  1: "in how you look after yourself and how you come across",
  2: "in money, belongings and what you value",
  3: "in conversations, siblings, neighbors and short trips",
  4: "at home and with family",
  5: "in creativity, fun, romance and children",
  6: "in daily routines, work habits and health",
  7: "with your partner and in your close one-on-one relationships",
  8: "in shared money, trust and deep changes",
  9: "in travel, learning and what you believe",
  10: "in your work and in how people see you",
  11: "with friends, in groups and in your hopes for the future",
  12: "in rest, time alone and what happens behind the scenes",
};

/**
 * The Moon as it looks, in plain words. These follow what someone would see
 * in the sky (a thin crescent is a crescent), not the 45° Rudhyar phases the
 * chart page uses, where everything up to 45° past new counts as "New Moon".
 */
export interface MoonLook { key: string; name: string; meaning: string; image: string }
const MOON_LOOKS: Array<MoonLook & { upTo: number }> = [
  { upTo: 10, key: "new", name: "a new moon", meaning: "a time for planting something new", image: "new-moon" },
  { upTo: 80, key: "waxing-crescent", name: "a thin waxing moon", meaning: "a time for getting something off the ground", image: "waxing-crescent" },
  { upTo: 100, key: "first-quarter", name: "a growing half moon", meaning: "a time for pushing through and making decisions", image: "first-quarter" },
  { upTo: 170, key: "waxing-gibbous", name: "a nearly full moon", meaning: "a time for fine-tuning what is already underway", image: "waxing-gibbous" },
  { upTo: 190, key: "full", name: "a full moon", meaning: "a time for seeing results and seeing things clearly", image: "full-moon" },
  { upTo: 260, key: "waning-gibbous", name: "a moon just past full", meaning: "a time for sharing what you have learned", image: "waning-gibbous" },
  { upTo: 280, key: "last-quarter", name: "a shrinking half moon", meaning: "a time for clearing out what no longer fits", image: "third-quarter" },
  { upTo: 350, key: "waning-crescent", name: "a thin waning moon", meaning: "a time for rest and letting go before something new", image: "waning-crescent" },
  { upTo: 360, key: "new", name: "a new moon", meaning: "a time for planting something new", image: "new-moon" },
];

/** How the Moon looks at a Moon-minus-Sun angle (degrees). */
export function moonLook(angle: number): MoonLook {
  const a = norm360(angle);
  const hit = MOON_LOOKS.find((m) => a < m.upTo) ?? MOON_LOOKS[MOON_LOOKS.length - 1];
  return { key: hit.key, name: hit.name, meaning: hit.meaning, image: hit.image };
}

export const BIRTHDAY_QUESTION = "What do you want this year to be for?";

export interface ChartRow {
  name?: string | null;
  birth_date: string;
  birth_time?: string | null;
  unknown_time?: boolean | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone?: string | null;
  planets?: Array<{ name: string; sign: string; absPosition?: number; house?: string | number | null }> | null;
  houses?: Array<{ number: number; sign: string }> | null;
}


/** The app's own paintings for each part of the reading. */
const SIGN_FILE: Record<SignKey, string> = {
  Ari: "aries", Tau: "taurus", Gem: "gemini", Can: "cancer", Leo: "leo", Vir: "virgo",
  Lib: "libra", Sco: "scorpio", Sag: "sagittarius", Cap: "capricorn", Aqu: "aquarius", Pis: "pisces",
};
export const PLANET_ART: Record<string, string> = {
  Sun: "/images/learn/almanac-sunday-sun.webp",
  Moon: "/moons/full-moon.webp",
  Mercury: "/planets/mercury.webp",
  Venus: "/planets/venus.webp",
  Mars: "/planets/mars.webp",
  Jupiter: "/planets/jupiter.webp",
  Saturn: "/planets/saturn.webp",
};
const signArt = (k: SignKey) => `/signs/sign.${SIGN_FILE[k]}.webp`;

/**
 * Numerology personal year, in plain words. Same arithmetic as the Numerology
 * tab (lib/numerology): birth month + birth day + the year, each reduced,
 * then reduced to 1-9. On the birthday itself the calendar-year and
 * birthday-to-birthday ways of counting agree.
 */
export const PERSONAL_YEAR_PLAIN: Record<number, { title: string; body: string }> = {
  1: { title: "A year for starting", body: "A new nine-year cycle starts with this year. It's a good year to begin the thing you've been putting off and to make choices on your own." },
  2: { title: "A year for patience", body: "Things grow slowly this year. It favors partnerships, listening and letting plans take shape at their own pace." },
  3: { title: "A year for expressing yourself", body: "This year favors friends, fun and making things. Saying what you think and sharing what you make tends to pay off." },
  4: { title: "A year for building", body: "This is a year for steady work. Routines, budgets and practical steps now set you up for years to come." },
  5: { title: "A year for change", body: "Expect more movement than usual, like travel, new people and plans that shift. Staying flexible helps more than holding on." },
  6: { title: "A year for home and care", body: "Home, family and the people who count on you take center stage. Looking after yourself belongs on that list too." },
  7: { title: "A year for reflection", body: "This year asks for more quiet than usual. Rest, study and time alone help you understand what you want next." },
  8: { title: "A year for results", body: "Effort from the last few years tends to pay off now. The year favors money matters, ambition and stepping into a bigger role." },
  9: { title: "A year for finishing", body: "The nine-year cycle closes this year. It favors wrapping things up, letting go of what's done and making room for what comes next." },
};

export function personalYearFor(birthMonth: number, birthDay: number, year: number): number {
  return reduceNumber(
    reduceNumber(birthMonth, false).value + reduceNumber(birthDay, false).value + reduceNumber(year, false).value,
    false,
  ).value;
}

/**
 * The tarot year card (Angeles Arrien and Mary K. Greer): birth month + birth
 * day + the year, then add the digits until the total is 22 or less. 22 is
 * The Fool. Returns the Major Arcana number, 0-21.
 */
export function tarotYearCardNumber(birthMonth: number, birthDay: number, year: number): number {
  let n = birthMonth + birthDay + year;
  while (n > 22) n = String(n).split("").reduce((a, d) => a + Number(d), 0);
  return n === 22 ? 0 : n;
}

export interface BirthdayReading {
  firstName: string | null;
  age: number;
  /** The birthday this reading is for, "YYYY-MM-DD". */
  birthday: string;
  returnInstant: Date | null;
  /** Each part's `line` is its one short sentence for the overview's picture cards; `body` is the longer text behind a tap. */
  feel: (Titled & { art: string; line: string }) | null;
  heart: (Titled & { art: string; line: string }) | null;
  planet: { name: string; body: string; line: string; art: string | null } | null;
  moons: { born: MoonLook | null; birthday: MoonLook; line: string; short: string };
  animals: { born: ZodiacAnimal; bornArt: string; birthday: ZodiacAnimal; birthdayArt: string };
  comingUp: { title: string; body: string; line: string; art: string } | null;
  /** Numerology personal year for the year that starts on this birthday. */
  personalYear: { number: number; title: string; body: string; line: string };
  /** Major Arcana number (0-21) of the tarot year card. */
  yearCard: number;
  /** How the birth animal meets this birthday's animal, most important first. */
  animalRelations: YearRelation[];
  /** The first relation in one short line. */
  animalLine: string;
  /**
   * The year that just ended, birthday to birthday, for the look back. `lord`
   * is last year's planet in charge (null without a birth time). Dates are
   * "YYYY-MM-DD"; `to` is this birthday, exclusive.
   */
  lastYear: { from: string; to: string; lord: string | null };
  question: string;
}

function isLeap(y: number) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
const pad = (n: number) => String(n).padStart(2, "0");

/** The most recent birthday on or before `now` (device calendar), as y/m/d. */
export function latestBirthday(birthDate: string, now: Date): { y: number; m: number; d: number } {
  const [, bm, bd] = birthDate.split("-").map(Number);
  const onYear = (y: number) => (bm === 2 && bd === 29 && !isLeap(y) ? { y, m: 2, d: 28 } : { y, m: bm, d: bd });
  const ty = now.getFullYear();
  const thisYear = onYear(ty);
  const passed = new Date(thisYear.y, thisYear.m - 1, thisYear.d) <= now;
  return passed ? thisYear : onYear(ty - 1);
}

/** Birth instant in UTC (noon local when the time is unknown). */
function birthJd(row: ChartRow): number {
  const [y, m, d] = row.birth_date.split("-").map(Number);
  const known = !row.unknown_time && !!row.birth_time;
  const [hh, mm] = known ? row.birth_time!.split(":").map(Number) : [12, 0];
  const local = hh + (mm || 0) / 60;
  let offset = 0;
  if (row.latitude != null && row.longitude != null) {
    offset = resolveBirthOffset(row.timezone ?? null, row.latitude, row.longitude, y, m, d, local).offsetHours;
  }
  return julday(y, m, d, local - offset);
}

function jdToDate(jd: number): Date {
  return new Date(Math.round((jd - 2440587.5) * 86400000));
}

/** First time after `fromJd` that `planet` returns to `natalLon` (tropical), within `years`. */
export function nextReturn(planet: "Jupiter" | "Saturn", natalLon: number, fromJd: number, years: number): Date | null {
  const step = planet === "Jupiter" ? 4 : 8;
  const gap = (jd: number) => ((getPlanetLongitude(jd, planet) - natalLon + 540) % 360) - 180;
  let prev = gap(fromJd);
  for (let jd = fromJd + step; jd <= fromJd + years * 365.25; jd += step) {
    const g = gap(jd);
    if (prev < 0 && g >= 0 && g - prev < 90) {
      // Refine between jd - step and jd.
      let lo = jd - step, hi = jd;
      for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2;
        if (gap(mid) < 0) lo = mid; else hi = mid;
      }
      return jdToDate(hi);
    }
    prev = g;
  }
  return null;
}

function ageOn(birthDate: string, at: Date): number {
  const [by, bm, bd] = birthDate.split("-").map(Number);
  let age = at.getFullYear() - by;
  if (at.getMonth() + 1 < bm || (at.getMonth() + 1 === bm && at.getDate() < bd)) age -= 1;
  return age;
}

const monthYear = (d: Date) => d.toLocaleDateString("en-US", { month: "long", year: "numeric" });

export function buildBirthdayReading(
  row: ChartRow,
  firstName: string | null,
  pref: { zodiac_system?: string | null; ayanamsa?: string | null; house_system?: string | null } = {},
  now: Date = new Date(),
): BirthdayReading {
  const [by] = row.birth_date.split("-").map(Number);
  const b = latestBirthday(row.birth_date, now);
  const birthday = `${b.y}-${pad(b.m)}-${pad(b.d)}`;
  const birthdayNoon = new Date(b.y, b.m - 1, b.d, 12);
  const age = b.y - by;
  const knownTime = !row.unknown_time && !!row.birth_time;
  const planets = row.planets ?? [];
  const sun = planets.find((p) => p.name === "Sun");
  const hasPlace = row.latitude != null && row.longitude != null;

  // ── Solar return ──
  let returnInstant: Date | null = null;
  let feel: BirthdayReading["feel"] = null;
  let heart: BirthdayReading["heart"] = null;
  if (sun?.absPosition != null && hasPlace) {
    try {
      const sr = calculateSolarReturn({
        natalSunAbsPos: sun.absPosition,
        birthDate: row.birth_date,
        latitude: row.latitude!,
        longitude: row.longitude!,
        year: b.y,
        unknownTime: !knownTime,
        birthTime: knownTime ? row.birth_time : null,
        birthTimezone: row.timezone ?? null,
        birthLatitude: row.latitude,
        birthLongitude: row.longitude,
        zodiacSystem: pref.zodiac_system === "sidereal" ? "sidereal" : "tropical",
        ayanamsa: pref.ayanamsa ?? undefined,
        houseSystem: pref.house_system ?? undefined,
      }) as { returnUtc?: string; ascendant?: { sign: string } | null; bigThree?: { moon?: string } };
      if (knownTime) {
        if (sr.returnUtc) returnInstant = new Date(sr.returnUtc);
        const rising = sr.ascendant?.sign as SignKey | undefined;
        if (rising && YEAR_FEEL[rising]) feel = { ...YEAR_FEEL[rising], art: signArt(rising), line: firstSentence(YEAR_FEEL[rising].body) };
        const srMoon = sr.bigThree?.moon as SignKey | undefined;
        if (srMoon && HEART_NEEDS[srMoon]) heart = { ...HEART_NEEDS[srMoon], art: "/moons/full-moon.webp", line: firstSentence(HEART_NEEDS[srMoon].body) };
      }
    } catch { /* leave the solar return parts out */ }
  }

  // ── Planet in charge (Lord of the Year) ──
  let planet: BirthdayReading["planet"] = null;
  if (knownTime && row.houses?.length) {
    try {
      const lord = getLordOfTheYear(
        row.birth_date,
        planets.map((p) => ({ name: p.name, sign: p.sign, house: p.house == null ? null : String(p.house) })),
        row.houses,
        birthdayNoon,
      );
      if (lord && PLANET_IN_CHARGE[lord.lordPlanet]) {
        const area = YEAR_AREA[lord.profectionHouse];
        planet = {
          name: lord.lordPlanet,
          art: PLANET_ART[lord.lordPlanet] ?? null,
          line: PLANET_LINE[lord.lordPlanet] ?? "",
          body: `${PLANET_IN_CHARGE[lord.lordPlanet]}${area ? ` It shows up most ${area}.` : ""}`,
        };
      }
    } catch { /* leave it out */ }
  }

  // ── Last year, for the look back ──
  // The birthday before this one: the latest birthday as of the day before.
  const prev = latestBirthday(row.birth_date, new Date(b.y, b.m - 1, b.d - 1, 12));
  let lastLord: string | null = null;
  if (knownTime && row.houses?.length) {
    try {
      const lord = getLordOfTheYear(
        row.birth_date,
        planets.map((p) => ({ name: p.name, sign: p.sign, house: p.house == null ? null : String(p.house) })),
        row.houses,
        new Date(prev.y, prev.m - 1, prev.d, 12),
      );
      lastLord = lord?.lordPlanet ?? null;
    } catch { /* leave it out */ }
  }

  // ── Moons, then and now ──
  // Without a birth time, the birth moon is named only when it looked the same
  // all day (the Moon gains about 12° on the Sun in a day).
  let born: MoonLook | null = null;
  try {
    const elong = (jd: number) => getPlanetLongitude(jd, "Moon") - getPlanetLongitude(jd, "Sun");
    if (knownTime) {
      born = moonLook(elong(birthJd(row)));
    } else {
      const noon = birthJd(row);
      const early = moonLook(elong(noon - 0.5)), late = moonLook(elong(noon + 0.5));
      if (early.key === late.key) born = early;
    }
  } catch { born = null; }
  const atBirthday = moonLook(elongationAtUtc(returnInstant ?? birthdayNoon));
  const line = born
    ? `You were born under ${born.name}, ${born.meaning}. This birthday fell under ${atBirthday.name}, ${atBirthday.meaning}.`
    : `This birthday fell under ${atBirthday.name}, ${atBirthday.meaning}.`;

  // ── Chinese zodiac, then and now ──
  const bornZ = computeChineseZodiac(row.birth_date, knownTime ? row.birth_time : null);
  const nowZ = computeChineseZodiac(birthday);
  const bornAnimal = (bornZ?.animal ?? "Rat") as ZodiacAnimal;
  const nowAnimal = (nowZ?.animal ?? "Rat") as ZodiacAnimal;

  // ── Coming up: the next Jupiter or Saturn return ──
  let comingUp: BirthdayReading["comingUp"] = null;
  try {
    const bjd = birthJd(row);
    const fromJd = julday(b.y, b.m, b.d, 12);
    const saturn = nextReturn("Saturn", getPlanetLongitude(bjd, "Saturn"), fromJd, 31);
    const jupiter = nextReturn("Jupiter", getPlanetLongitude(bjd, "Jupiter"), fromJd, 13);
    const twoYears = new Date(b.y + 2, b.m - 1, b.d);
    const nextBirthday = new Date(b.y + 1, b.m - 1, b.d);
    if (saturn && saturn < twoYears) {
      const thisYear = saturn < nextBirthday;
      comingUp = {
        title: "Saturn comes back",
        art: PLANET_ART.Saturn,
        line: thisYear ? `This year, in ${monthYear(saturn)}.` : `In ${monthYear(saturn)}, when you are ${ageOn(row.birth_date, saturn)}.`,
        body: `Saturn, the planet of structure, comes back to where it was when you were born about every twenty-nine years. ${thisYear ? `Yours is this year, in ${monthYear(saturn)}.` : `Yours comes in ${monthYear(saturn)}, when you are ${ageOn(row.birth_date, saturn)}.`} Many people use it as a time to take stock of how their life is built.`,
      };
    } else if (jupiter) {
      const thisYear = jupiter < nextBirthday;
      comingUp = {
        title: "Jupiter comes back",
        art: PLANET_ART.Jupiter,
        line: thisYear ? `This year, in ${monthYear(jupiter)}.` : `In ${monthYear(jupiter)}, when you are ${ageOn(row.birth_date, jupiter)}.`,
        body: `Jupiter, the planet of growth, comes back to where it was when you were born about every twelve years. ${thisYear ? `Yours is this year, in ${monthYear(jupiter)}.` : `Your next one comes in ${monthYear(jupiter)}, when you are ${ageOn(row.birth_date, jupiter)}.`}`,
      };
    }
  } catch { /* leave it out */ }

  return {
    firstName,
    age,
    birthday,
    returnInstant,
    feel,
    heart,
    planet,
    moons: { born, birthday: atBirthday, line, short: `This birthday's moon is ${atBirthday.meaning}.` },
    animals: { born: bornAnimal, bornArt: ZODIAC_ART[bornAnimal], birthday: nowAnimal, birthdayArt: ZODIAC_ART[nowAnimal] },
    comingUp,
    personalYear: (() => {
      const [, bm, bd] = row.birth_date.split("-").map(Number);
      const n = personalYearFor(bm, bd, b.y);
      return { number: n, ...PERSONAL_YEAR_PLAIN[n], line: firstSentence(PERSONAL_YEAR_PLAIN[n].body) };
    })(),
    yearCard: (() => {
      const [, bm, bd] = row.birth_date.split("-").map(Number);
      return tarotYearCardNumber(bm, bd, b.y);
    })(),
    animalRelations: relationsToYear(bornAnimal, nowAnimal),
    animalLine: ANIMAL_LINE[relationsToYear(bornAnimal, nowAnimal)[0].kind],
    lastYear: { from: `${prev.y}-${pad(prev.m)}-${pad(prev.d)}`, to: birthday, lord: lastLord },
    question: BIRTHDAY_QUESTION,
  };
}

/** "33rd" */
export function ordinal(n: number): string {
  const s = n % 100;
  if (s >= 11 && s <= 13) return `${n}th`;
  return `${n}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
}
