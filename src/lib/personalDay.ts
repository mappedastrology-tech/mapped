/**
 * Personal year, month and day numbers for today, worked out exactly as
 * lib/numerology.ts does in computeNumerology (single digits, no master
 * numbers), but from the birth date alone so a card can show it without the
 * person's full name.
 */

import { reduceNumber } from "./numerology";

export function personalCycles(birthDate: string, now: Date): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(birthDate);
  if (!m) return null;
  const bMonth = Number(m[2]);
  const bDay = Number(m[3]);
  const year = reduceNumber(
    reduceNumber(bMonth, false).value + reduceNumber(bDay, false).value + reduceNumber(now.getFullYear(), false).value,
    false,
  ).value;
  const month = reduceNumber(year + now.getMonth() + 1, false).value;
  const day = reduceNumber(month + now.getDate(), false).value;
  return { year, month, day };
}
