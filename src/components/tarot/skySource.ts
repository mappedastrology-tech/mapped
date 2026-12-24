/**
 * The app's own moon, season and eclipse calendar, in the shape
 * tarotSpecialDays expects. Kept apart so the pure date logic can be tested
 * without the astronomy library.
 */
import { moonEventsForYear, getSeasonDates } from "@/lib/astro/currentSky";
import { eclipsesBetween } from "@/lib/astro/skyCalendar";
import type { SkySource } from "@/lib/tarotSpecialDays";

const cache = new Map<string, unknown>();
function memo<T>(k: string, f: () => T): T {
  if (!cache.has(k)) cache.set(k, f());
  return cache.get(k) as T;
}

export const APP_SKY: SkySource = {
  moons: (kind, year) => memo(`m:${kind}:${year}`, () => moonEventsForYear(kind, year)),
  seasons: (year) => memo(`s:${year}`, () => getSeasonDates(year)),
  eclipses: (start, end) => memo(`e:${start.getTime()}:${end.getTime()}`, () => eclipsesBetween(start, end).map((e) => ({ at: e.at, kind: e.kind }))),
};
