/** The free solar return (/solar-return): the chart of the birthday year someone is in, cast for their birthplace as the app does it. */
import { calculateSolarReturn } from "@/lib/astro/calculateSolarReturn";
import type { PairBirth } from "./pair";

export interface YearChart {
  /** The calendar year this birthday year began in. */
  year: number;
  /** The exact moment the Sun came back, as an ISO time. */
  at: string;
  rising: string; moon: string;
  sunHouse: number; jupiterHouse: number; saturnHouse: number;
}

/** This year's once the birthday has come, last year's until then. The same rule as the app. */
export function yearNow(birthDate: string, today = new Date()): number {
  const md = `${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return today.getFullYear() - (md < birthDate.slice(5) ? 1 : 0);
}

export function yearChartFor(b: PairBirth, year: number): YearChart | null {
  if (!b.birthTime) return null;
  const c = calculateSolarReturn({
    natalSunAbsPos: 0, birthDate: b.birthDate, birthTime: b.birthTime, birthTimezone: b.timezone,
    birthLatitude: b.latitude, birthLongitude: b.longitude, latitude: b.latitude, longitude: b.longitude, year,
  }) as unknown as { returnUtc: string; bigThree: { rising: string; moon: string }; planets: { name: string; house: number }[] };
  const house = (n: string) => c.planets.find((p) => p.name === n)!.house;
  return { year, at: c.returnUtc, rising: c.bigThree.rising, moon: c.bigThree.moon, sunHouse: house("Sun"), jupiterHouse: house("Jupiter"), saturnHouse: house("Saturn") };
}
