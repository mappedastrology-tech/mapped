/**
 * What the Numerology page shows: which numbers a person has, and the short
 * lines around them. The numbers come from lib/numerology and the long readings from
 * lib/numerologyMeanings; nothing here works out a number a second way.
 *
 * Written for someone who has never seen a numerology chart: every short line
 * is a whole sentence that says what the number means for them.
 */

import { getMeaning } from "./numerologyMeanings";
import { nameParts, reduceNumber, type NumerologyProfile, type NumerologySystem } from "./numerology";

export type CoreId = "lifePath" | "expression" | "soulUrge" | "personality" | "birthday";

export interface CorePosition {
  id: CoreId;
  value: number;
  isMaster: boolean;
  karmicDebt: number | null;
}

/** `row` says in a few words what a number is about. */
export const CORE_INFO: Record<CoreId, { name: string; row: string; from: string; about: string }> = {
  lifePath: { name: "Life path", row: "Your main number", from: "This number comes from your full birthday.", about: "This is your main number. It is about the direction of your whole life." },
  expression: { name: "Expression", row: "What you are good at", from: "This number comes from every letter of your name.", about: "This number is about your natural talents." },
  soulUrge: { name: "Soul urge", row: "What you want most", from: "This number comes from the vowels in your name.", about: "This number is about what you want deep down." },
  personality: { name: "Personality", row: "How people see you", from: "This number comes from the consonants in your name.", about: "This number is about the first impression you make." },
  birthday: { name: "Birthday", row: "Your natural gift", from: "This number comes from the day of the month you were born.", about: "This number is about one gift you were born with." },
};
const CORE_ORDER: CoreId[] = ["lifePath", "expression", "soulUrge", "personality", "birthday"];

/** The positions to show. Without a full birth name, the three name numbers are left out instead of guessed. */
export function corePositions(p: NumerologyProfile, hasFullName: boolean): CorePosition[] {
  return CORE_ORDER
    .filter((id) => hasFullName || id === "lifePath" || id === "birthday")
    .map((id) => ({ id, value: p[id].value, isMaster: p[id].isMaster, karmicDebt: p[id].karmicDebt }))
    .filter((c) => c.value > 0);
}

/** The numbers that need the whole name but aren't one of the five main ones. */
export type DeepId = "maturity" | "hiddenPassion" | "balance" | "karmicLesson" | "subconsciousSelf" | "bridge";

/** `row` says in a few words what a number is about; the rest is read when it is opened. */
export const DEEP_INFO: Record<DeepId, { name: string; row: string; about: string; from: string }> = {
  maturity: { name: "Maturity", row: "Who you are growing into", about: "This number is about the second half of your life. It gets stronger as you get older.", from: "Your life path and your expression are added together." },
  hiddenPassion: { name: "Hidden passion", row: "What you can't help doing", about: "This number is about a talent that keeps asking to be used.", from: "This is the number that shows up most often in the letters of your name." },
  balance: { name: "Balance", row: "What steadies you", about: "This number is about how you calm yourself down when you are stressed or upset.", from: "The first letter of each of your names is added together." },
  karmicLesson: { name: "Karmic lessons", row: "What you are here to learn", about: "These are skills that don't come easily to you at first, so life keeps giving you practice.", from: "These are the numbers that no letter in your name carries." },
  subconsciousSelf: { name: "Subconscious self", row: "How you handle surprises", about: "This number is about what you do first when something unexpected happens.", from: "This counts how many of the numbers from one to nine are in your name." },
  bridge: { name: "Bridges", row: "What brings your numbers together", about: "A bridge is the distance between two of your numbers, and it says what helps them get along.", from: "The smaller number is taken away from the bigger one. A master number is added down first." },
};

export interface DeepPosition {
  id: DeepId;
  /** Hidden passions, karmic lessons and bridges can be more than one number. */
  values: number[];
}

/** The deeper numbers to show. All of them come from the full birth name, and one with no reading is left out. */
export function deepPositions(p: NumerologyProfile): DeepPosition[] {
  const all: DeepPosition[] = [
    { id: "maturity", values: p.expression.value > 0 ? [p.maturity.value] : [] },
    { id: "hiddenPassion", values: p.hiddenPassion },
    { id: "balance", values: [p.balance] },
    { id: "karmicLesson", values: p.karmicLessons },
    { id: "subconsciousSelf", values: [p.subconsciousSelf] },
    { id: "bridge", values: bridgePairs(p).map((b) => b.value) },
  ];
  // No karmic lessons is a result of its own: every number is in the name.
  return all.filter((d) => (d.id === "karmicLesson" ? true : d.values.length > 0 && d.values.every((n) => getMeaning(d.id, n))));
}

/** The two pairs a bridge is worked out for. A pair with a missing number has none. */
export function bridgePairs(p: NumerologyProfile): { from: CoreId; to: CoreId; value: number }[] {
  return ([
    { from: "lifePath", to: "expression", value: p.bridges.lifePathExpression },
    { from: "soulUrge", to: "personality", value: p.bridges.soulUrgePersonality },
  ] as const).filter((b) => p[b.from].value > 0 && p[b.to].value > 0);
}

/** Each master number they have, with every place it turns up. */
export function masterNumbers(p: NumerologyProfile, hasFullName: boolean): { value: number; places: string[] }[] {
  const found = corePositions(p, hasFullName).filter((c) => c.isMaster).map((c) => ({ value: c.value, place: CORE_INFO[c.id].name.toLowerCase() }));
  if (hasFullName && p.expression.value > 0 && p.maturity.isMaster) found.push({ value: p.maturity.value, place: "maturity" });
  return gather(found);
}

/** Each karmic debt they have, with every place it turns up. */
export function karmicDebts(p: NumerologyProfile, hasFullName: boolean): { value: number; places: string[] }[] {
  return gather(corePositions(p, hasFullName).flatMap((c) => (c.karmicDebt ? [{ value: c.karmicDebt, place: CORE_INFO[c.id].name.toLowerCase() }] : [])));
}

function gather(found: { value: number; place: string }[]): { value: number; places: string[] }[] {
  return [...new Set(found.map((f) => f.value))].sort((a, b) => a - b).map((value) => ({ value, places: found.filter((f) => f.value === value).map((f) => f.place) }));
}

/** "life path", "life path and birthday", "life path, soul urge and birthday". */
export const listed = (words: string[]): string => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);

/** The calendar year each number stands for in the nine-year cycle that holds `year`. */
export function cycleYears(personalYear: number, year: number): number[] {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => year + n - personalYear);
}

const WORDS: Record<number, string> = {
  1: "One", 2: "Two", 3: "Three", 4: "Four", 5: "Five", 6: "Six", 7: "Seven", 8: "Eight", 9: "Nine",
  11: "Eleven", 13: "Thirteen", 14: "Fourteen", 16: "Sixteen", 19: "Nineteen", 22: "Twenty-two", 33: "Thirty-three",
};
export const numberWord = (n: number): string => WORDS[n] ?? String(n);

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

/** The personal year: its heading, and one sentence on how to spend it. */
export const YEAR_INFO: Record<number, { title: string; line: string }> = {
  1: { title: "A year to begin again", line: "Start the thing you keep thinking about, even if it is small." },
  2: { title: "A year to be patient", line: "Let things grow slowly, and lean on the people close to you." },
  3: { title: "A year to create", line: "Say it, write it or make it, and spend time with people who are fun." },
  4: { title: "A year to build", line: "Do the steady work now, because it holds up everything that comes next." },
  5: { title: "A year of change", line: "Say yes to something new, and leave some room in your plans." },
  6: { title: "A year for home", line: "Put your people and your home first, and let them look after you too." },
  7: { title: "A year to reflect", line: "Rest, read and listen to yourself before you make the next big move." },
  8: { title: "A year for results", line: "Ask for what you have earned, and keep an eye on your money." },
  9: { title: "A year to let go", line: "Finish what is almost done, and let go of what is over." },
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

/** A life period in a sentence or two, for the page. The whole reading is the pinnacle's. */
export const CHAPTER_LINE: Record<number, string> = {
  1: "You learn to trust yourself, start things and stand on your own two feet.",
  2: "You grow through the people you are close to. Listening and patience get you further than pushing.",
  3: "Your voice and your imagination come into their own, and your social life grows.",
  4: "You build something that lasts, like a career or a home. Steady work pays off here.",
  5: "Life speeds up and brings travel, variety and surprises. You grow by trying things.",
  6: "Love, family and the people you look after come first, and you feel where you belong.",
  7: "Life gets quieter, and you go deep into something you want to understand.",
  8: "You are called to build and lead, and to handle money well. Your ambition gets somewhere here.",
  9: "You live for more than your own gain, and you learn to give and to let go.",
  11: "You sense more than usual, and you are called to inspire people with what you see.",
  22: "You can turn a very big idea into something real that helps a lot of people.",
  33: "You are called to teach, heal and look after people far beyond your own circle.",
};

/** How each of the four life periods is worked out, first to last. */
export const CHAPTER_FROM = [
  "This one is your birth month and your birth day added together.",
  "This one is your birth day and your birth year added together.",
  "This one is the numbers of your first two life periods added together.",
  "This one is your birth month and your birth year added together.",
];

/** When a life period is, seen from the one they are in now. `at` is its place in the list. */
export function chapterWhen(periods: NumerologyProfile["pinnacles"], at: number, birthDate: string): string {
  const now = periods.findIndex((p) => p.active), p = periods[at];
  if (at === now) return p.endAge === null ? "You are here" : `You are here, through age ${p.endAge}`;
  if (at < now) return p.startAge === 0 ? `Behind you, from birth to ${p.endAge}` : `Behind you, from ${p.startAge} to ${p.endAge}`;
  const [year, month] = birthDate.split("-").map(Number);
  return `${at === now + 1 ? "Next, from" : "From"} ${MONTHS[month - 1]} ${year + p.startAge}`;
}

/** Each karmic debt: what it is about, and what it asks for in two sentences. */
export const DEBT_INFO: Record<number, { title: string; line: string }> = {
  13: { title: "Hard work", line: "Numerology says you once looked for the shortcut. Now you learn to see the work through, and to enjoy it." },
  14: { title: "Freedom", line: "Numerology says you once took freedom too far. Now you learn to enjoy change without letting it run your life." },
  16: { title: "Love", line: "Numerology says pride once got in the way of love. Now you learn to be humble and let people see the real you." },
  19: { title: "Independence", line: "Numerology says you once kept your strength to yourself. Now you learn to stand on your own and still ask for help." },
};

/** Each karmic lesson: the skill it is about, and how it shows up. */
export const KARMIC_LESSON_INFO: Record<number, { title: string; line: string }> = {
  1: { title: "Trusting yourself", line: "You may hold back when you could lead. You learn to start things without waiting for permission." },
  2: { title: "Patience", line: "Being patient with people is a skill you build. You may push when a pause would work better." },
  3: { title: "Sharing yourself", line: "You may keep what you feel to yourself. You learn to say it, make it and share it, even when it isn't perfect." },
  4: { title: "Following through", line: "Routine doesn't come easily to you. You learn to keep at things until they are done." },
  5: { title: "Welcoming change", line: "Change may unsettle you. You learn to be flexible and say yes to something new." },
  6: { title: "Showing up for people", line: "Being responsible for others is something you grow into. You learn to be there for the people who lean on you." },
  7: { title: "Going deeper", line: "You may stay on the surface of things. You learn to spend quiet time alone and look further in." },
  8: { title: "Money and power", line: "You learn to be at ease with money and being in charge, and to ask to be paid what you are worth." },
  9: { title: "Caring widely", line: "You learn to give without expecting something back, and to forgive." },
};

/** Adding down, in words: 39 is "3 + 9 is 12, and 1 + 2 is 3". Empty when there is nothing to add. */
export function addingDown(total: number, keepMasters = true): string {
  const down = reduceNumber(total, keepMasters);
  const chain = [...down.steps, down.value];
  return chain.slice(1).map((n, i) => `${String(chain[i]).split("").join(" + ")} is ${n}`).join(", and ");
}

const added = (parts: number[], keepMasters: boolean) => {
  const total = parts.reduce((s, n) => s + n, 0), down = addingDown(total, keepMasters);
  return parts.length < 2 ? (down ? `${down}.` : "") : `${parts.join(" + ")} is ${total}${down ? `, and ${down}` : ""}.`;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** What this month or today is called, what it is for, and how its number is reached. */
export function nowInfo(p: NumerologyProfile, unit: "month" | "day", now: Date): { value: number; when: string; title: string; about: string; from: string } {
  const month = now.getMonth() + 1, day = now.getDate();
  const value = unit === "month" ? p.personalMonth : p.personalDay;
  return {
    value,
    when: unit === "month" ? `This month, ${MONTHS[month - 1]}` : `Today, ${MONTHS[month - 1]} ${day}`,
    title: YEAR_INFO[value].title.replace("year", unit),
    about: unit === "month" ? "This is what these few weeks are good for." : "This is what today is good for.",
    from: unit === "month"
      ? `Your number for this year is added to the number of the month. ${added([p.personalYear, month], false)}`
      : `Your number for this month is added to today's date. ${added([p.personalMonth, day], false)}`,
  };
}

/** How a deeper number is reached, with the person's own numbers in it. Empty when the short explanation is enough. */
export function deepWorking(p: NumerologyProfile, id: DeepId, fullName: string): string {
  if (id === "maturity") return added([p.lifePath.value, p.expression.value], true);
  if (id === "balance") {
    const first = nameParts(fullName, p.system).map((w) => w.letters[0]);
    return `${listed(first.map((l) => `${l.char} is ${l.value}`))}. ${added(first.map((l) => l.value), false)}`.trim();
  }
  return "";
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
