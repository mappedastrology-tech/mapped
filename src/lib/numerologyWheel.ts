/**
 * What the Numerology page shows on its wheel of nine, and the short lines
 * around it. The numbers come from lib/numerology and the long readings from
 * lib/numerologyMeanings; nothing here works out a number a second way.
 *
 * Written for someone who has never seen a numerology chart: every short line
 * is a whole sentence that says what the number means for them.
 */

import { nameParts, reduceNumber, type NumerologyProfile, type NumerologySystem } from "./numerology";

export type CoreId = "lifePath" | "expression" | "soulUrge" | "personality" | "birthday";

/** Slice colors on the wheel, and the panel a slice opens. */
export type SliceTone = "clay" | "peach" | "lilac";

export interface CorePosition {
  id: CoreId;
  value: number;
  isMaster: boolean;
  karmicDebt: number | null;
}

export const CORE_INFO: Record<CoreId, { name: string; question: string; from: string; about: string; tone: SliceTone }> = {
  lifePath: { name: "Life path", question: "What is my life about?", from: "from your full birthday", about: "This is your main number. It is about the direction of your whole life.", tone: "clay" },
  expression: { name: "Expression", question: "What am I good at?", from: "from every letter of your name", about: "This number is about your natural talents.", tone: "peach" },
  soulUrge: { name: "Soul urge", question: "What do I want deep down?", from: "from the vowels in your name", about: "This number is about what you want deep down.", tone: "peach" },
  personality: { name: "Personality", question: "How do other people see me?", from: "from the consonants in your name", about: "This number is about the first impression you make.", tone: "lilac" },
  birthday: { name: "Birthday", question: "What gift was I born with?", from: "from the day you were born", about: "This number is about one gift you were born with.", tone: "lilac" },
};
const CORE_ORDER: CoreId[] = ["lifePath", "expression", "soulUrge", "personality", "birthday"];

/** The positions to show. Without a full birth name, the three name numbers are left out instead of guessed. */
export function corePositions(p: NumerologyProfile, hasFullName: boolean): CorePosition[] {
  return CORE_ORDER
    .filter((id) => hasFullName || id === "lifePath" || id === "birthday")
    .map((id) => ({ id, value: p[id].value, isMaster: p[id].isMaster, karmicDebt: p[id].karmicDebt }))
    .filter((c) => c.value > 0);
}

/** The slice a number belongs to. A master number shares the slice of the digit it would add down to. */
export const sliceOf = (n: number): number => reduceNumber(n, false).value;

export interface WheelSlice {
  digit: number;
  positions: CorePosition[];
  /** The numbers they have here: usually one, two when a master number shares the slice (2 and 11). */
  numbers: number[];
}

export function coreSlices(positions: CorePosition[]): WheelSlice[] {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
    const mine = positions.filter((c) => sliceOf(c.value) === digit);
    return { digit, positions: mine, numbers: mine.length ? [...new Set(mine.map((c) => c.value))] : [digit] };
  });
}

/** The calendar year each slice stands for in the nine-year cycle that holds `year`. */
export function cycleYears(personalYear: number, year: number): number[] {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => year + n - personalYear);
}

const WORDS: Record<number, string> = {
  1: "One", 2: "Two", 3: "Three", 4: "Four", 5: "Five", 6: "Six", 7: "Seven", 8: "Eight", 9: "Nine",
  11: "Eleven", 13: "Thirteen", 14: "Fourteen", 16: "Sixteen", 19: "Nineteen", 22: "Twenty-two", 33: "Thirty-three",
};
export const numberWord = (n: number): string => WORDS[n] ?? String(n);

/** The painted object for a number. Each one shows that many things. */
export const numberArt = (n: number): string => `/images/learn/num-${n}.webp`;

/** One word for each slice of the wheel. */
export const NUMBER_WORD: Record<number, string> = {
  1: "Will", 2: "Harmony", 3: "Joy", 4: "Order", 5: "Freedom", 6: "Love", 7: "Wisdom", 8: "Power", 9: "Giving",
  11: "Vision", 22: "Legacy", 33: "Healing",
};

/** The life path in one sentence. */
export const LIFE_PATH_LINE: Record<number, string> = {
  1: "You are at your best when you start things and trust your own way of doing them.",
  2: "You notice how other people feel, and you are good at bringing them together.",
  3: "You feel most like yourself when you are making, talking or playing, and people feel lighter around you.",
  4: "You build things that last, and people know they can count on you.",
  5: "You feel most alive when things are changing, and you adapt faster than most people.",
  6: "You take care of people, and you can make almost any place feel like home.",
  7: "You like to understand things all the way down, and time alone gives you energy.",
  8: "You are built for big goals, and you know how to turn an idea into results.",
  9: "You care about people far beyond your own circle, and giving comes naturally to you.",
  11: "You pick up on things that other people miss, and you can inspire them with what you see.",
  22: "You think on a big scale, and you have the patience to make a big idea real.",
  33: "You help people heal and learn, mostly by how much you care about them.",
};

/** The personal year: a word for its slice and the heading of its reading. */
export const YEAR_WORD: Record<number, { word: string; title: string }> = {
  1: { word: "Begin", title: "a year to begin again" },
  2: { word: "Wait", title: "a year to be patient with people" },
  3: { word: "Create", title: "a year to create and enjoy" },
  4: { word: "Build", title: "a year to build and work" },
  5: { word: "Change", title: "a year of change" },
  6: { word: "Home", title: "a year for home and family" },
  7: { word: "Reflect", title: "a year to slow down and reflect" },
  8: { word: "Achieve", title: "a year for results" },
  9: { word: "Finish", title: "a year to finish and let go" },
};

/** What a chapter of life (a pinnacle) is about. */
export const CHAPTER_TITLE: Record<number, string> = {
  1: "Standing on your own", 2: "Partnership and patience", 3: "Creativity and joy", 4: "Work and foundations",
  5: "Change and freedom", 6: "Love and home", 7: "Study and wisdom", 8: "Power and money", 9: "Giving and letting go",
  11: "Vision and intuition", 22: "Building something big", 33: "Teaching and healing",
};

/** The lesson that keeps coming up in a chapter (a challenge). */
export const CHAPTER_LESSON: Record<number, string> = {
  0: "choose what matters most to you.",
  1: "trust your own judgment.",
  2: "keep the peace without losing yourself.",
  3: "say what you mean.",
  4: "finish what you begin.",
  5: "enjoy change without chasing it.",
  6: "care for people without needing it to be perfect.",
  7: "let people in.",
  8: "handle money and power with balance.",
};

/** Numbers that carry extra weight, each named once with every place it shows up. */
export function heavyNumbers(positions: CorePosition[]): { kind: "master" | "karmic"; number: number; where: string }[] {
  const out: { kind: "master" | "karmic"; number: number; ids: CoreId[] }[] = [];
  const add = (kind: "master" | "karmic", number: number, id: CoreId) => {
    const had = out.find((o) => o.kind === kind && o.number === number);
    if (had) had.ids.push(id);
    else out.push({ kind, number, ids: [id] });
  };
  positions.forEach((c) => { if (c.isMaster) add("master", c.value, c.id); });
  positions.forEach((c) => { if (c.karmicDebt) add("karmic", c.karmicDebt, c.id); });
  return out.map(({ kind, number, ids }) => ({ kind, number, where: andList(ids.map((id) => CORE_INFO[id].name.toLowerCase())) }));
}

export function andList(items: string[]): string {
  if (items.length < 2) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Adding down, in words: 39 is "3 + 9 is 12, and 1 + 2 is 3". Empty when there is nothing to add. */
export function addingDown(total: number): string {
  const chain = [...reduceNumber(total).steps, reduceNumber(total).value];
  return chain.slice(1).map((n, i) => `${String(chain[i]).split("").join(" + ")} is ${n}`).join(", and ");
}

/**
 * How a name number is reached, the way the engine does it: each name is added
 * down on its own, and then those are added together.
 */
export function nameWorking(fullName: string, id: "expression" | "soulUrge" | "personality", system: NumerologySystem = "pythagorean"): string {
  const pick = (vowel: boolean) => id === "expression" || (id === "soulUrge") === vowel;
  const parts = nameParts(fullName, system)
    .map((p) => reduceNumber(p.letters.filter((l) => pick(l.isVowel)).reduce((s, l) => s + l.value, 0)).value)
    .filter((n) => n > 0);
  const total = parts.reduce((s, n) => s + n, 0);
  const which = { expression: "All the letters", soulUrge: "The vowels", personality: "The consonants" }[id];
  const down = addingDown(total);
  if (parts.length < 2) return `${which} make ${total}.`;
  return `${which} make ${parts.join(" + ")}, which is ${total}${down ? `, and ${down}` : ""}.`;
}

/** Can every part of this name be read as A to Z letters? Names in other alphabets can't, and would come out as 0. */
export function canReadName(name: string): boolean {
  const words = name.trim().split(/\s+/).filter((w) => /\p{L}/u.test(w));
  return words.length > 0 && words.every((w) => nameParts(w).length > 0);
}
