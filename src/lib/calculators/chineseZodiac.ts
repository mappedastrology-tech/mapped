/**
 * The free Chinese zodiac page (/chinese-zodiac). Same engine as the pop-up on
 * a member's profile (lib/chineseZodiac), so the two always agree.
 */
import { ZODIAC_ANIMALS, chineseNewYear, computeChineseZodiac, type ChineseZodiac, type ZodiacAnimal } from "@/lib/chineseZodiac";
import { bornBetweenLichunAndNewYear, currentZodiacYear, daysUntil, relationsToYear, type CurrentZodiacYear, type YearRelation } from "@/lib/chineseZodiacGuide";

const DAY = 864e5;
const at = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export interface AnimalResult {
  z: ChineseZodiac;
  /** The animal lists that start the year on January 1 would give, when it's the wrong one. */
  wrongAnimal: ZodiacAnimal | null;
  /** Chinese New Year of the calendar year they were born in. */
  newYear: string;
  /** Born within a day of the New Year, when the date in China may have been the next one. */
  close: boolean;
  /** Four Pillars charts start the year a few days apart and may name the other animal. */
  lichun: boolean;
  now: CurrentZodiacYear;
  /** The animal year to read for them: the one we're in, or the next one once it's close. */
  year: { animal: ZodiacAnimal; start: string; year: number; says: YearRelation[] };
}

export const animalOf = (year: number): ZodiacAnimal => ZODIAC_ANIMALS[(((year - 4) % 12) + 12) % 12];

export function animalFor(birthDate: string, today = new Date()): AnimalResult | null {
  const z = computeChineseZodiac(birthDate), now = currentZodiacYear(today);
  if (!z || !now) return null;
  const y = Number(birthDate.slice(0, 4)), newYear = chineseNewYear(y);
  const soon = daysUntil(now.next.start, today) <= 120, year = now.zodiacYear + (soon ? 1 : 0), animal = animalOf(year);
  return {
    z, now, newYear,
    wrongAnimal: z.zodiacYear === y ? null : animalOf(y),
    close: Math.abs(at(birthDate) - at(newYear)) <= DAY,
    lichun: bornBetweenLichunAndNewYear(birthDate),
    year: { animal, start: soon ? now.next.start : now.start, year, says: relationsToYear(z.animal, animal) },
  };
}

/** Every Chinese year in the table, with the day it began. */
export function chineseYears(from: number, to: number): { year: number; start: string; animal: ZodiacAnimal; element: string; polarity: string }[] {
  return Array.from({ length: to - from + 1 }, (_, i) => {
    const year = from + i, start = chineseNewYear(year), z = computeChineseZodiac(start)!;
    return { year, start, animal: z.animal, element: z.element, polarity: z.polarity };
  });
}
