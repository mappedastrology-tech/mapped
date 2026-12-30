/**
 * The free numerology calculator (/lifepath): the numbers a birthday gives,
 * from the app's own engine, plus the adding shown step by step.
 */
import { computeNumerology, reduceNumber } from "@/lib/numerology";

export interface AddingStep { label: string; steps: number[] }

export interface LifePathResult {
  lifePath: number;
  /** Month, day and year, each brought down on its own, then the total. */
  adding: AddingStep[];
  total: AddingStep;
  birthday: number;
  day: number;
  year: number;
  personalYear: number;
  /** Personal month and personal day, for the date it is now. */
  month: number;
  today: number;
}

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const chain = (n: number): number[] => { const r = reduceNumber(n, true); return r.steps.length ? [...r.steps, r.value] : [r.value]; };

export function lifePathFor(birthDate: string, now = new Date()): LifePathResult | null {
  // The year it is now, all the way to December 31, like the app's own page.
  const year = now.getFullYear();
  const p = computeNumerology("", birthDate, { now });
  if (!p) return null;
  const [y, m, d] = birthDate.split("-").map(Number);
  const parts = [m, d, y].map(chain);
  const sum = parts.reduce((a, c) => a + c[c.length - 1], 0);
  return {
    lifePath: p.lifePath.value,
    adding: [{ label: MONTHS[m - 1], steps: parts[0] }, { label: `Day ${d}`, steps: parts[1] }, { label: String(y), steps: parts[2] }],
    total: { label: parts.map((c) => c[c.length - 1]).join(" + "), steps: chain(sum) },
    birthday: p.birthday.value,
    day: d,
    year,
    personalYear: p.personalYear,
    month: p.personalMonth,
    today: p.personalDay,
  };
}

/** "1 + 9 + 8 + 3 = 21, and 2 + 1 = 3"; a number that needs no adding just stays. */
export function sayAdding(start: number, steps: number[]): string {
  const out: string[] = [];
  let cur = start;
  for (const s of steps.filter((x) => x !== start)) {
    out.push(`${String(cur).split("").join(" + ")} = ${s}`.replace(/ /g, "\u00a0"));
    cur = s;
  }
  return out.length ? out.join(", and ") : `stays ${start}`;
}
