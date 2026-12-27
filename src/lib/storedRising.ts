import { chartSystemFromRow } from "./astro/vedic/system";

interface Degree { sign: string; signNum: number; position: number; absPosition: number }

/**
 * The rising degree on a saved chart, for the rare time the chart can't be worked
 * out again. Rows saved before the `ascendant` column existed hold null there. The
 * first house starts at the rising degree, except with whole-sign houses, where it
 * starts the sign: then there is no true degree to give, so none is given.
 */
export function storedRising(row: { unknown_time?: boolean | null; ascendant?: Degree | null; houses?: (Degree & { number: number })[] | null; house_system?: string | null; zodiac_system?: string | null }): Degree | null {
  if (row.unknown_time) return null;
  if (row.ascendant) return row.ascendant;
  if (chartSystemFromRow(row as never).houseSystem === "whole_sign") return null;
  return row.houses?.find((h) => Number(h.number) === 1) ?? null;
}
