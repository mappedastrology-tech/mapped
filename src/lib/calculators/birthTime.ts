/** The free half of finding a birth time (/find-birth-time): which signs were rising that day, and when. */
import { risingIntervals, windowRange } from "@/lib/birthTimeRectification";
import type { TimeWindow } from "@/lib/birth-time";
import type { PairBirth } from "./pair";

export interface RisingSpan { sign: string; from: number; to: number }

/** Every rising sign of the day in clock order, or only the part inside the hours they remember. */
export function risingOn(b: Omit<PairBirth, "birthTime">, window: TimeWindow | null): RisingSpan[] {
  const all = risingIntervals(b).map((x) => ({ sign: x.sign, from: x.startHour, to: x.endHour }));
  if (!window) return all;
  const w = windowRange(window);
  return all.map((x) => ({ ...x, from: Math.max(x.from, w.startHour), to: Math.min(x.to, w.endHour) })).filter((x) => x.to - x.from > 1 / 60);
}

/** 13.6 → "1:36 PM" */
export function clockWord(hour: number): string {
  const m = Math.round(hour * 60) % 1440, h = Math.floor(m / 60);
  return m === 0 ? "midnight" : m === 720 ? "noon" : `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
export function lengthWord(hours: number): string {
  const m = Math.round(hours * 60), h = Math.floor(m / 60), r = m % 60;
  return [h ? `${h} hour${h === 1 ? "" : "s"}` : "", r ? `${r} minute${r === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and ") || "under a minute";
}
