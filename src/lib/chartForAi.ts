/**
 * The chart and transits as the AI may use them.
 *
 * A chart with no birth time is cast for noon. Its rising sign and houses
 * don't exist and its Moon is a guess, but they were sent all the same, with a
 * blank rising sign and an instruction to build the reading on it. What isn't
 * known is left out here, and the reader is told so (see the routes).
 */
import { certainChart, isCertain, type EitherSigns } from "@/lib/dollyUntimed";
import { chartSystemFromRow } from "@/lib/astro/vedic/system";

/* eslint-disable @typescript-eslint/no-explicit-any */
const TIMED_POINT = /ascendant|midheaven|\bmc\b|\basc\b|fortune|spirit|vertex/i;

export function certainForAi(row: any, transits: any, eitherSign: EitherSigns | null): { chart: any; transits: any } {
  const system = chartSystemFromRow(row);
  const chart = {
    bigThree: row.big_three,
    planets: row.planets || [],
    houses: row.houses || [],
    aspects: row.aspects || [],
    specialPoints: row.special_points || [],
    ...system,
  };
  if (!row.unknown_time) return { chart, transits };
  const who = { unknownTime: true, eitherSign };
  const sure = (n: string) => isCertain(who, n) && !TIMED_POINT.test(n);
  const either = (n: string, sign: string) => (eitherSign?.[n] ? eitherSign[n].join(" or ") : sign);
  return {
    chart: {
      ...certainChart({ ...chart, ...who }),
      unknownTime: true,
      bigThree: { sun: either("Sun", row.big_three?.sun ?? ""), moon: either("Moon", row.big_three?.moon ?? ""), rising: "" },
      planets: chart.planets.filter((p: any) => sure(p.name)).map((p: any) => ({ ...p, house: null })),
      aspects: chart.aspects.filter((a: any) => sure(a.planet1 ?? "") && sure(a.planet2 ?? "")),
      specialPoints: chart.specialPoints.filter((p: any) => sure(p.name)).map((p: any) => ({ ...p, house: null })),
    },
    transits: transits?.transitAspects ? {
      ...transits,
      transitAspects: transits.transitAspects.filter((a: any) => sure(a.natalPlanet)).map((a: any) => ({
        ...a, alsoNatal: a.alsoNatal?.filter(sure), transitHouse: null,
      })),
    } : transits,
  };
}

/** certainForAi, working out the points that changed sign that day when it needs them. */
export async function chartForAi(row: any, transits: any): Promise<{ chart: any; transits: any }> {
  if (!row.unknown_time) return certainForAi(row, transits, null);
  const { eitherSignsFromRow } = await import("@/lib/dollyChart");
  return certainForAi(row, transits, eitherSignsFromRow(row));
}

export const NO_BIRTH_TIME_NOTE = "Birth time unknown. This person has no rising sign and no houses, and only the Moon's sign (or two possible signs) is known. Never name or guess a rising sign, a house, or the Moon's degree. Choose the area of life from the transits to their planets and their Sun sign instead.";
