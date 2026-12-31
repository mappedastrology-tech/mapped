/**
 * The Past life tab: a birthday turned into a map of numbers from 1 to 22.
 *
 * The method is known as the destiny matrix and is credited to Natalia Ladini.
 * Her star chart is a registered trademark, so the map, its layout and every
 * word on the page are Mapped's own, and the method is named only where the
 * page says where it comes from (Taylor's pick of the full map, Dec 31 2026).
 *
 * The arithmetic is pinned to published worked examples in
 * tests/pastLife.test.ts. Nothing here works out a number a second way.
 */

export type LineId = "tail" | "you" | "talents" | "work" | "center" | "dad" | "mom";
export type SpotId =
  | "past" | "now" | "learn"
  | "you1" | "you2" | "you3"
  | "talent1" | "talent2" | "talent3"
  | "work1" | "work2" | "work3"
  | "center"
  | "dad1" | "dad2" | "mom1" | "mom2"
  | "love" | "meet" | "money"
  | "personal" | "social" | "spiritual";

export interface Spot {
  value: number;
  /** The numbers added to reach it. For the day and the year, their own digits. */
  parts: number[];
}
export type PastLifeMap = Record<SpotId, Spot>;

const digits = (n: number) => String(n).split("").map(Number);
const sum = (parts: number[]) => parts.reduce((a, b) => a + b, 0);

/** Anything over 22 has its digits added until it is 22 or less. */
export function fold(n: number): number {
  while (n > 22) n = sum(digits(n));
  return n;
}

/** Every number on the page, from a birthday written YYYY-MM-DD. */
export function pastLifeMap(birthDate: string): PastLifeMap | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(birthDate);
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;

  const add = (...parts: number[]): Spot => ({ value: fold(sum(parts)), parts });
  const a = add(day), b = add(month), c = add(...digits(year));
  const d = add(a.value, b.value, c.value);
  const center = add(a.value, b.value, c.value, d.value);
  const e = center.value;

  // Each arm runs from the edge to the middle: the edge, the one between, the inner one.
  const you3 = add(a.value, e), talent3 = add(b.value, e), work3 = add(c.value, e), past = add(e, d.value);
  const dad1 = add(a.value, b.value), mom1 = add(b.value, c.value), dad2 = add(c.value, d.value), mom2 = add(d.value, a.value);
  const meet = add(work3.value, past.value);
  const personal = add(fold(b.value + d.value), fold(a.value + c.value));
  const social = add(fold(dad1.value + dad2.value), fold(mom1.value + mom2.value));

  return {
    past, now: add(d.value, past.value), learn: d,
    you1: a, you2: add(a.value, you3.value), you3,
    talent1: b, talent2: add(b.value, talent3.value), talent3,
    work1: c, work2: add(c.value, work3.value), work3,
    center, dad1, dad2, mom1, mom2,
    love: add(past.value, meet.value), meet, money: add(work3.value, meet.value),
    personal, social, spiritual: add(personal.value, social.value),
  };
}

/** The three numbers of the karmic tail, "21-4-10". Only 26 of them can happen. */
export const tailKey = (map: PastLifeMap) => `${map.past.value}-${map.now.value}-${map.learn.value}`;

/** The lines on the map, in the order the page lists them, each from the edge in. The karmic tail reads from the middle out. */
export const LINES: Record<LineId, { name: string; about: string; spots: SpotId[] }> = {
  tail: { name: "Your karmic tail", about: "The karmic tail is traditionally read as what you carried in from a past life. Read it from the middle of the map down.", spots: ["past", "now", "learn"] },
  you: { name: "You", about: "This line comes from the day you were born. It is about how you come across.", spots: ["you1", "you2", "you3"] },
  talents: { name: "Your talents", about: "This line comes from the month you were born. It is about what comes easily to you.", spots: ["talent1", "talent2", "talent3"] },
  work: { name: "Your work and money", about: "This line comes from the year you were born. It is about earning, owning and working.", spots: ["work1", "work2", "work3"] },
  center: { name: "Your center", about: "Every line on the map crosses here. It is about what you come back to when life gets loud.", spots: ["center"] },
  mom: { name: "Your mom's side", about: "This line is traditionally read as what was handed down through your mother's family. One end is a gift, and the other is something still being worked out.", spots: ["mom1", "mom2"] },
  dad: { name: "Your dad's side", about: "This line is traditionally read as what was handed down through your father's family. One end is a gift, and the other is something still being worked out.", spots: ["dad1", "dad2"] },
};
export const LINE_ORDER: LineId[] = ["tail", "you", "talents", "work", "center", "mom", "dad"];

/** `label` names the spot, and `from` says which numbers are added to reach it. */
export const SPOTS: Record<SpotId, { label: string; from: string }> = {
  past: { label: "Your past life", from: "The center of your map and the last number of your karmic tail are added together." },
  now: { label: "How it shows up now", from: "The other two numbers of your karmic tail are added together." },
  learn: { label: "What you came to learn", from: "The numbers for your day, your month and your year are added together." },
  you1: { label: "How people meet you", from: "This is the day of the month you were born." },
  you2: { label: "How you express yourself", from: "The other two numbers on this line are added together." },
  you3: { label: "How you see yourself", from: "The number for your day and the center of your map are added together." },
  talent1: { label: "Your main gift", from: "This is the month you were born." },
  talent2: { label: "How your gift shows", from: "The other two numbers on this line are added together." },
  talent3: { label: "Your quieter gift", from: "The number for your month and the center of your map are added together." },
  work1: { label: "What work asks of you", from: "The digits of the year you were born are added together." },
  work2: { label: "How you feel about money", from: "The other two numbers on this line are added together." },
  work3: { label: "Where money comes in", from: "The number for your year and the center of your map are added together." },
  center: { label: "What steadies you", from: "The four numbers at the ends of the straight lines are added together." },
  mom1: { label: "The gift", from: "The numbers for your month and your year are added together." },
  mom2: { label: "The lesson", from: "The last number of your karmic tail and the number for your day are added together." },
  dad1: { label: "The gift", from: "The numbers for your day and your month are added together." },
  dad2: { label: "The lesson", from: "The number for your year and the last number of your karmic tail are added together." },
  love: { label: "Your love line", from: "The number for your past life is added to the one where love and money meet." },
  meet: { label: "Where love and money meet", from: "The number for your past life is added to the one where money comes in." },
  money: { label: "Your money line", from: "The number where money comes in is added to the one where love and money meet." },
  personal: { label: "For yourself", from: "Your month and karmic tail make one number, your day and year make another, and those two are added together." },
  social: { label: "For other people", from: "The two ends of your dad's side make one number, the two ends of your mom's side make another, and those two are added together." },
  spiritual: { label: "For your spirit", from: "The other two purposes are added together." },
};

/** "11 + 10 is 21." or "10 + 21 is 31, and 3 + 1 is 4." Empty when there is nothing to add. */
export function working({ parts }: Spot): string {
  const steps: string[] = [];
  let n = sum(parts);
  if (parts.length > 1) steps.push(`${parts.join(" + ")} is ${n}`);
  while (n > 22) {
    const next = sum(digits(n));
    steps.push(`${digits(n).join(" + ")} is ${next}`);
    n = next;
  }
  return steps.length ? `${steps.join(", and ")}.` : "";
}

/** The big card in tarot that each number belongs to. This method keeps the older order, with Justice at 8 and Strength at 11. */
export const CARD = ["", "The Magician", "The High Priestess", "The Empress", "The Emperor", "The Hierophant", "The Lovers", "The Chariot", "Justice", "The Hermit", "The Wheel of Fortune", "Strength", "The Hanged Man", "Death", "Temperance", "The Devil", "The Tower", "The Star", "The Moon", "The Sun", "Judgement", "The World", "The Fool"] as const;

/** The end of every reading: how the number was reached and which card it is. */
export function whereFrom(id: SpotId, spot: Spot): string {
  const card = `${spot.value} is ${CARD[spot.value]} in ${spot.value === 8 || spot.value === 11 ? "the older order of the tarot cards" : "tarot"}${spot.value === 13 ? ", where the card stands for change" : ""}.`;
  return [SPOTS[id].from, working(spot), card].filter(Boolean).join(" ");
}
