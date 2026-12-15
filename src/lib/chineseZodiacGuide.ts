/**
 * Chinese zodiac — the plain-words guide behind the profile pop-up.
 *
 * Written for someone who has never studied the Chinese zodiac. Everything
 * here is folk tradition or the classical rules practitioners use, and the
 * copy says so: no promises about what will happen to anyone.
 *
 * The structural facts (order of the animals, yin/yang, the 60-year cycle,
 * the five-element cycles, the friendly triangles, the six clashes, the six
 * harmonies, harms and breaks, ben ming nian) are the classical Earthly Branch
 * relationships and were checked against several independent sources (see
 * docs/chinese-zodiac-sources.md). Personality traits and "what this kind of
 * year is like" are popular tradition: books word them differently, so they
 * are written as the common ground those sources share.
 */

import {
  ZODIAC_ANIMALS,
  chineseNewYear,
  computeChineseZodiac,
  type ZodiacAnimal,
  type ZodiacElement,
} from "./chineseZodiac";

// ─── The animals ────────────────────────────────────────────────────────────

export interface AnimalGuide {
  /** One-line summary of what the animal is known for. */
  summary: string;
  /** Strengths tradition gives the animal. */
  strengths: string;
  /** What tradition says to watch for. */
  watchOuts: string;
  /** What a year ruled by this animal is traditionally said to be like. */
  yearTheme: string;
}

export const ANIMAL_GUIDE: Record<ZodiacAnimal, AnimalGuide> = {
  Rat: {
    summary: "The Rat is known as the clever, resourceful one who spots an opportunity before anyone else does.",
    strengths: "Rats are said to be quick-witted, adaptable, sociable and careful with money.",
    watchOuts: "Tradition says Rats can worry too much, play things too safe, or hold on to what they have a little too tightly.",
    yearTheme: "The Rat opens the twelve-year cycle, so a Rat year is traditionally treated as a time for fresh starts, planning and new ideas.",
  },
  Ox: {
    summary: "The Ox is known as the steady, dependable one who keeps going long after others stop.",
    strengths: "Oxen are said to be hardworking, patient, honest and reliable.",
    watchOuts: "Tradition says Oxen can be stubborn, slow to accept change, and inclined to keep their feelings to themselves.",
    yearTheme: "An Ox year is traditionally a year for steady work, where patience and effort count for more than shortcuts.",
  },
  Tiger: {
    summary: "The Tiger is known as the brave, bold one who acts first and inspires others to follow.",
    strengths: "Tigers are said to be courageous, confident, competitive and protective of the people they love.",
    watchOuts: "Tradition says Tigers can be impulsive, restless and quick to lose their temper.",
    yearTheme: "A Tiger year is traditionally a bold, fast-moving year with big changes and surprises, which rewards courage.",
  },
  Rabbit: {
    summary: "The Rabbit is known as the gentle, graceful one who wins people over with kindness rather than force.",
    strengths: "Rabbits are said to be kind, elegant, careful and good at keeping the peace.",
    watchOuts: "Tradition says Rabbits can avoid conflict when it needs facing, and pull back into their shell under pressure.",
    yearTheme: "A Rabbit year is traditionally a calmer year, good for home, diplomacy and mending relationships.",
  },
  Dragon: {
    summary: "The Dragon is the only mythical animal in the zodiac and is known as the confident, ambitious one who naturally takes the lead.",
    strengths: "Dragons are said to be energetic, charismatic, ambitious and brave.",
    watchOuts: "Tradition says Dragons can be proud, impatient and demanding of themselves and of others.",
    yearTheme: "A Dragon year is traditionally seen as one of the luckiest years in the cycle, linked with ambition and big plans, and many families have hoped for Dragon babies.",
  },
  Snake: {
    summary: "The Snake is known as the wise, intuitive one who thinks things through before saying a word.",
    strengths: "Snakes are said to be thoughtful, calm, perceptive and elegant.",
    watchOuts: "Tradition says Snakes can be secretive, suspicious and slow to trust.",
    yearTheme: "A Snake year is traditionally a year for reflection and strategy, and the shedding of skin makes it a symbol of change and renewal.",
  },
  Horse: {
    summary: "The Horse is known as the free-spirited, energetic one who is happiest when moving.",
    strengths: "Horses are said to be warm, independent, optimistic and good with people.",
    watchOuts: "Tradition says Horses can be impatient and restless, and can start more things than they finish.",
    yearTheme: "A Horse year is traditionally a fast-moving year full of energy, travel and momentum, where things can happen quickly.",
  },
  Goat: {
    summary: "The Goat, also translated as Sheep or Ram, is known as the gentle, creative one with a soft heart.",
    strengths: "Goats are said to be kind, artistic, empathetic and calm.",
    watchOuts: "Tradition says Goats can worry, find decisions hard and need more reassurance than they let on.",
    yearTheme: "A Goat year is traditionally a gentler year, good for rest, creativity, family and peace.",
  },
  Monkey: {
    summary: "The Monkey is known as the clever, curious one who solves problems with wit and invention.",
    strengths: "Monkeys are said to be smart, playful, inventive and quick to learn.",
    watchOuts: "Tradition says Monkeys can be restless, mischievous and easily bored.",
    yearTheme: "A Monkey year is traditionally an inventive, unpredictable year that rewards quick thinking and new ideas.",
  },
  Rooster: {
    summary: "The Rooster is known as the observant, hardworking one who notices every detail.",
    strengths: "Roosters are said to be honest, confident, organized and punctual.",
    watchOuts: "Tradition says Roosters can be blunt, critical of others and hard on themselves.",
    yearTheme: "A Rooster year is traditionally a year for order and hard work, where attention to detail and honesty pay off.",
  },
  Dog: {
    summary: "The Dog is known as the loyal, honest one who stands up for what is right.",
    strengths: "Dogs are said to be faithful, fair, protective and dependable.",
    watchOuts: "Tradition says Dogs can worry, get defensive and judge people quickly.",
    yearTheme: "A Dog year is traditionally a year for loyalty, fairness and looking after the people around you.",
  },
  Pig: {
    summary: "The Pig is known as the generous, warm-hearted one who knows how to enjoy life.",
    strengths: "Pigs are said to be kind, honest, easygoing and generous.",
    watchOuts: "Tradition says Pigs can be too trusting and can overindulge.",
    yearTheme: "The Pig closes the twelve-year cycle, so a Pig year is traditionally a year for enjoying what you have, generosity and wrapping things up.",
  },
};

// ─── Elements and yin/yang ──────────────────────────────────────────────────

export const ELEMENT_GUIDE: Record<ZodiacElement, string> = {
  Wood: "Wood stands for growth. In tradition it adds compassion, cooperation and a habit of planning for the long term.",
  Fire: "Fire stands for warmth and energy. In tradition it adds passion, confidence and a talent for drawing people in.",
  Earth: "Earth stands for stability. In tradition it adds patience, practicality and a steady, reliable nature.",
  Metal: "Metal stands for strength and structure. In tradition it adds determination, discipline and clear judgment.",
  Water: "Water stands for flow. In tradition it adds intuition, flexibility and a diplomatic, empathetic way with people.",
};

export const POLARITY_GUIDE: Record<"Yin" | "Yang", string> = {
  Yang: "Yang is the active, outward side of the yin-yang pair, so tradition reads a yang sign as one that tends to move first and act outwardly. Neither side is better.",
  Yin: "Yin is the receptive, inward side of the yin-yang pair, so tradition reads a yin sign as one that tends to reflect first and work quietly. Neither side is better.",
};

/** What the month ("inner") and hour ("secret") animals stand for, in plain words. */
export const INNER_ANIMAL_LINE =
  "Your month animal comes from the month you were born in, counted by the sun. Mapped calls it your inner animal, because it is often read as your private self and what drives you.";
export const SECRET_ANIMAL_LINE =
  "Your hour animal comes from the two-hour block of the day you were born in. Mapped calls it your secret animal, because it is often read as the self only the people closest to you see.";
export const SECRET_ANIMAL_NEEDS_TIME =
  "Your hour animal needs an exact birth time. Add one to your birth details and it will appear here.";

export const BASICS =
  "The Chinese zodiac gives every year one of twelve animals and one of five elements. Your sign comes from the year you were born, but the year changes at Chinese New Year, which falls between late January and late February, not on January 1. The animal is said to shape your personality, and the element adds its own flavor.";

export const CAVEAT =
  "These readings come from Chinese folk tradition and modern zodiac books, which word things a little differently. Practitioners treat the year animal as a broad sketch, because a full Chinese birth chart (the Four Pillars) also uses your month, day and hour.";

// ─── Names in Chinese ───────────────────────────────────────────────────────

const STEMS = ["Jia", "Yi", "Bing", "Ding", "Wu", "Ji", "Geng", "Xin", "Ren", "Gui"] as const;
const BRANCHES = ["Zi", "Chou", "Yin", "Mao", "Chen", "Si", "Wu", "Wei", "Shen", "You", "Xu", "Hai"] as const;

/** Pinyin name of a year in the 60-year cycle, e.g. 2026 → "Bing Wu". */
export function stemBranchName(zodiacYear: number): string {
  const stem = ((zodiacYear - 4) % 10 + 10) % 10;
  const branch = ((zodiacYear - 4) % 12 + 12) % 12;
  return `${STEMS[stem]} ${BRANCHES[branch]}`;
}

// ─── The current year ───────────────────────────────────────────────────────

export interface CurrentZodiacYear {
  animal: ZodiacAnimal;
  element: ZodiacElement;
  polarity: "Yang" | "Yin";
  yearName: string;      // "Yang Fire Horse"
  chineseName: string;   // "Bing Wu"
  zodiacYear: number;    // 2026
  start: string;         // "2026-02-17" (Chinese New Year, China time)
  end: string;           // last day before the next Chinese New Year
  next: { yearName: string; start: string };
}

/** Today as a calendar date in China Standard Time, the calendar's reference. */
function cstToday(now: Date): string {
  return new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

function dayBefore(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function currentZodiacYear(now: Date = new Date()): CurrentZodiacYear | null {
  const today = computeChineseZodiac(cstToday(now));
  if (!today) return null;
  const nextYear = today.zodiacYear + 1;
  const nextStart = chineseNewYear(nextYear);
  const nextZ = computeChineseZodiac(nextStart);
  return {
    animal: today.animal,
    element: today.element,
    polarity: today.polarity,
    yearName: today.yearName,
    chineseName: stemBranchName(today.zodiacYear),
    zodiacYear: today.zodiacYear,
    start: today.newYear,
    end: dayBefore(nextStart),
    next: { yearName: nextZ?.yearName ?? "", start: nextStart },
  };
}

// ─── How your animal meets the year's animal ────────────────────────────────

const idx = (a: ZodiacAnimal) => ZODIAC_ANIMALS.indexOf(a);
const pair = (a: ZodiacAnimal, b: ZodiacAnimal, list: [ZodiacAnimal, ZodiacAnimal][]) =>
  list.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** The six harmonies (Liu He), sometimes called "secret friends". */
const SIX_HARMONIES: [ZodiacAnimal, ZodiacAnimal][] = [
  ["Rat", "Ox"], ["Tiger", "Pig"], ["Rabbit", "Dog"], ["Dragon", "Rooster"], ["Snake", "Monkey"], ["Horse", "Goat"],
];
/** The six harms (Liu Hai). */
const SIX_HARMS: [ZodiacAnimal, ZodiacAnimal][] = [
  ["Rat", "Goat"], ["Ox", "Horse"], ["Tiger", "Snake"], ["Rabbit", "Dragon"], ["Monkey", "Pig"], ["Rooster", "Dog"],
];
/** The punishments (Xing): Rat-Rabbit, Tiger-Snake-Monkey, Ox-Goat-Dog. Self-punishments are covered by "own year". */
const PUNISHMENTS: [ZodiacAnimal, ZodiacAnimal][] = [
  ["Rat", "Rabbit"], ["Tiger", "Snake"], ["Snake", "Monkey"], ["Tiger", "Monkey"], ["Ox", "Goat"], ["Goat", "Dog"], ["Ox", "Dog"],
];
/** The six breaks (Liu Po). */
const SIX_BREAKS: [ZodiacAnimal, ZodiacAnimal][] = [
  ["Rat", "Rooster"], ["Ox", "Dragon"], ["Tiger", "Pig"], ["Rabbit", "Horse"], ["Snake", "Monkey"], ["Goat", "Dog"],
];

/** The four friendly triangles (San He): animals four places apart. */
export function triangleOf(a: ZodiacAnimal): ZodiacAnimal[] {
  const i = idx(a);
  return [i, (i + 4) % 12, (i + 8) % 12].sort((x, y) => x - y).map((j) => ZODIAC_ANIMALS[j]);
}
/** The animal six places away: the classic clash (Liu Chong). */
export function clashOf(a: ZodiacAnimal): ZodiacAnimal {
  return ZODIAC_ANIMALS[(idx(a) + 6) % 12];
}
/** The one animal that forms a "six harmony" pair with yours. */
export function secretFriendOf(a: ZodiacAnimal): ZodiacAnimal {
  const p = SIX_HARMONIES.find(([x, y]) => x === a || y === a)!;
  return p[0] === a ? p[1] : p[0];
}

export type YearRelationKind = "own" | "clash" | "triangle" | "harmony" | "harm" | "break" | "punishment" | "neutral";

export interface YearRelation {
  kind: YearRelationKind;
  /** "good" reads as supportive, "care" as a year to take care, "neutral" as neither. */
  tone: "good" | "care" | "neutral";
  text: string;
}

/**
 * Every classical relationship between your year animal and the current
 * year's animal, most important first. Usually one applies; a few pairs carry
 * two (the Tiger and Pig, and the Snake and Monkey, are both a harmony and a
 * break), and tradition reads those as mixed.
 */
export function relationsToYear(yours: ZodiacAnimal, year: ZodiacAnimal): YearRelation[] {
  const out: YearRelation[] = [];
  if (yours === year) {
    out.push({
      kind: "own", tone: "care",
      text: `This is your own animal's year, called ben ming nian. Folk tradition treats it as a year to take extra care rather than a lucky one, and the classic custom is to wear something red, ideally given to you by someone else.`,
    });
    return out;
  }
  if (clashOf(yours) === year) {
    out.push({
      kind: "clash", tone: "care",
      text: `The ${year} sits directly opposite your ${yours} on the zodiac wheel, which tradition calls a clash. It is read as a year when things can feel unsettled, so it is a good year to stay flexible and avoid rushing big decisions.`,
    });
  }
  if (triangleOf(yours).includes(year)) {
    out.push({
      kind: "triangle", tone: "good",
      text: `The ${year} is in your friendly triangle of animals, which tradition treats as natural allies. A ${year} year is read as a supportive one for you.`,
    });
  }
  if (pair(yours, year, SIX_HARMONIES)) {
    out.push({
      kind: "harmony", tone: "good",
      text: `The ${year} is your "secret friend", a pairing tradition calls one of the six harmonies. A ${year} year is read as a helpful one for you.`,
    });
  }
  if (pair(yours, year, SIX_HARMS)) {
    out.push({
      kind: "harm", tone: "care",
      text: `In Chinese almanac tradition the ${yours} and the ${year} form a "harm" pair, a milder kind of friction than a clash. It is read as a year to be patient with small misunderstandings.`,
    });
  }
  if (pair(yours, year, SIX_BREAKS)) {
    out.push({
      kind: "break", tone: "care",
      text: `In Chinese almanac tradition the ${yours} and the ${year} form a "break" pair, a minor friction that is said to disrupt plans. It is read as a year to double-check arrangements.`,
    });
  }
  // A punishment pair is only spelled out when nothing else already says "take care",
  // so the pop-up doesn't stack three warnings about the same pair.
  if (pair(yours, year, PUNISHMENTS) && !out.some((r) => r.tone === "care")) {
    out.push({
      kind: "punishment", tone: "care",
      text: `In Chinese almanac tradition the ${yours} and the ${year} form a "punishment" pair, a kind of friction that is said to show up as pressure or tension. It is read as a year to be careful with commitments and to keep your temper.`,
    });
  }
  if (out.length === 0) {
    out.push({
      kind: "neutral", tone: "neutral",
      text: `Tradition doesn't link the ${yours} and the ${year} in any special way, so a ${year} year is read as neither especially helpful nor difficult for you.`,
    });
  }
  return out;
}

// ─── How your element meets the year's element ──────────────────────────────

/** The element each one feeds in the generating cycle. */
const FEEDS: Record<ZodiacElement, ZodiacElement> = { Wood: "Fire", Fire: "Earth", Earth: "Metal", Metal: "Water", Water: "Wood" };
/** The element each one keeps in check in the controlling cycle. */
const CONTROLS: Record<ZodiacElement, ZodiacElement> = { Wood: "Earth", Earth: "Water", Water: "Fire", Fire: "Metal", Metal: "Wood" };

const ELEMENT_IMAGE: Partial<Record<`${ZodiacElement}>${ZodiacElement}`, string>> = {
  "Wood>Fire": "wood feeds fire", "Fire>Earth": "fire leaves ash that becomes earth",
  "Earth>Metal": "earth holds metal ore", "Metal>Water": "metal gathers water",
  "Water>Wood": "water nourishes wood",
  "Wood>Earth": "roots break up soil", "Earth>Water": "earth dams water",
  "Water>Fire": "water puts out fire", "Fire>Metal": "fire melts metal", "Metal>Wood": "metal cuts wood",
};

export function elementToYear(yours: ZodiacElement, year: ZodiacElement): string {
  if (yours === year) {
    return `Your element is ${yours} and so is this year's, so tradition reads it as a year that doubles your ${yours} qualities, for better and for worse.`;
  }
  if (FEEDS[year] === yours) {
    return `In the five-element cycle ${ELEMENT_IMAGE[`${year}>${yours}`]}, so this ${year} year is read as feeding your ${yours}. Tradition treats that as a supportive year for you.`;
  }
  if (FEEDS[yours] === year) {
    return `In the five-element cycle ${ELEMENT_IMAGE[`${yours}>${year}`]}, so your ${yours} is read as feeding this ${year} year. Tradition says you may give out more energy than usual, so it is a year to pace yourself.`;
  }
  if (CONTROLS[yours] === year) {
    return `In the five-element cycle ${ELEMENT_IMAGE[`${yours}>${year}`]}, so your ${yours} is read as having the upper hand over this ${year} year. Tradition says you can shape the year, though it takes effort.`;
  }
  // The only remaining case: the year's element keeps yours in check.
  return `In the five-element cycle ${ELEMENT_IMAGE[`${year}>${yours}`]}, so this ${year} year is read as putting pressure on your ${yours}. Tradition treats it as a year to look after your energy.`;
}

// ─── Small helpers for display ──────────────────────────────────────────────

/** "2026-02-17" → "February 17, 2026". */
export function formatZodiacDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
