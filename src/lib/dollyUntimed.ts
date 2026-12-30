/**
 * What can and can't be said about someone with no known birth time.
 *
 * A chart with no birth time is cast for noon. The Moon moves 12 to 15 degrees
 * a day, so its degree is a guess, and now and then a planet changed sign that
 * day. Anything that rests on one of those points (an aspect, a transit, an
 * exact date) is left out for Dolly rather than handed to her as a fact.
 */

/** Points that were in two signs on the birth date, each with both signs. */
export type EitherSigns = Record<string, [string, string]>;

export interface Untimed {
  unknownTime?: boolean;
  eitherSign?: EitherSigns | null;
}

/** False for a point whose place in the sky isn't known without a birth time. */
export function isCertain(chart: Untimed, point: string): boolean {
  if (!chart.unknownTime) return true;
  return point !== "Moon" && !chart.eitherSign?.[point];
}

/** The chart with only what is certain: no Rising, houses, Moon or changing planet. */
export function certainChart<T extends Untimed & { planets?: { name: string }[] | null; houses?: unknown; ascendant?: unknown; midheaven?: unknown }>(chart: T): T {
  if (!chart.unknownTime) return chart;
  return {
    ...chart,
    planets: chart.planets?.filter((p) => isCertain(chart, p.name)),
    houses: [],
    ascendant: null,
    midheaven: null,
  };
}
