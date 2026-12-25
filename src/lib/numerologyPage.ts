/**
 * What the Numerology page shows: which numbers a person has, and the short
 * lines around them. The numbers come from lib/numerology and the long readings from
 * lib/numerologyMeanings; nothing here works out a number a second way.
 *
 * Written for someone who has never seen a numerology chart: every short line
 * is a whole sentence that says what the number means for them.
 */

import { nameParts, reduceNumber, type NumerologyProfile, type NumerologySystem } from "./numerology";

export type CoreId = "lifePath" | "expression" | "soulUrge" | "personality" | "birthday";

export interface CorePosition {
  id: CoreId;
  value: number;
  isMaster: boolean;
  karmicDebt: number | null;
}

/** `row` is how a number is introduced in the list under the two circles. */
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

/** Three things that suit a life path, and two to keep an eye on. */
export const LIFE_PATH_LISTS: Record<number, { good: [string, string, string]; watch: [string, string] }> = {
  1: { good: ["Starting something new", "Making the call yourself", "Working in your own way"], watch: ["Losing patience with slower people", "Refusing help when you need it"] },
  2: { good: ["Working closely with one person", "Calming people down", "Noticing the small things"], watch: ["Saying yes to keep the peace", "Waiting too long to decide"] },
  3: { good: ["Making something with your hands", "Telling the story", "Being around people who laugh"], watch: ["Starting too many things at once", "Going quiet when you are hurt"] },
  4: { good: ["Making a plan and keeping it", "Fixing what is broken", "Finishing a long project"], watch: ["Getting stuck on one way of doing it", "Working through your rest"] },
  5: { good: ["Going somewhere new", "Learning something fast", "Changing your routine"], watch: ["Leaving before the hard part", "Taking on too much at once"] },
  6: { good: ["Cooking for people you love", "Making a room feel like home", "Being the one they call"], watch: ["Fixing problems that aren't yours", "Forgetting to look after yourself"] },
  7: { good: ["Time alone with a good book", "Asking one more question", "Being near water or trees"], watch: ["Pulling away when you need people", "Thinking instead of doing"] },
  8: { good: ["Taking charge of something big", "Asking for what you are worth", "Setting a goal with a date"], watch: ["Judging yourself only by results", "Working when you should be home"] },
  9: { good: ["Helping someone you don't know", "Finishing things and letting go", "Making art that means something"], watch: ["Giving until you are empty", "Holding on to old hurt"] },
  11: { good: ["Trusting your first feeling", "Writing down your dreams", "Encouraging someone out loud"], watch: ["Doubting what you already know", "Taking in everyone's stress"] },
  22: { good: ["Turning a big idea into steps", "Leading a team", "Building something that will outlast you"], watch: ["Carrying all the pressure yourself", "Making the dream smaller out of fear"] },
  33: { good: ["Teaching what you know", "Listening to someone who is hurting", "Bringing a group together"], watch: ["Feeling responsible for everyone", "Leaving yourself for last"] },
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
