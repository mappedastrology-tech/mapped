/**
 * A birth time someone only roughly knows ("morning"). The chart is drawn for
 * the middle of that window, and the rising sign changes about every two hours,
 * so inside a three-hour window it can be any of two or three signs.
 */

import { TIME_WINDOWS, type TimeWindow } from "../birth-time";
import { calculateChart } from "./calculateChart";
import { aboveHorizon } from "./sect";

export interface RoughTime {
  /** "Morning (8–11 AM)" */
  window: string;
  /** Every sign that rose in the window, in order, as three-letter codes. */
  risings: string[];
  /** Born by day or by night, or null when the Sun rose or set inside the window. */
  day: boolean | null;
}

export function roughTime(window: string | null | undefined, birth: Omit<Parameters<typeof calculateChart>[0], "birthTime" | "unknownTime">): RoughTime | null {
  const w = TIME_WINDOWS[window as TimeWindow];
  if (!w) return null;
  const risings: string[] = [], suns = new Set<boolean>();
  for (let min = w.from * 60; min <= w.to * 60; min += 10) {
    const m = Math.min(min, w.to * 60 - 1);
    const birthTime = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const c = calculateChart({ ...birth, birthTime, unknownTime: false }) as unknown as { ascendant: { sign: string; absPosition: number }; planets: { absPosition: number }[] };
    if (risings.at(-1) !== c.ascendant.sign) risings.push(c.ascendant.sign);
    suns.add(aboveHorizon(c.planets[0].absPosition, c.ascendant.absPosition));
  }
  return { window: `${w.label} (${w.description})`, risings, day: suns.size === 1 ? [...suns][0] : null };
}
