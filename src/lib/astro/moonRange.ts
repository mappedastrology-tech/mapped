/**
 * The Moon's possible signs for a birth date with no known time.
 *
 * The Moon moves 12–15° a day, so on roughly 40–45% of dates it changes sign
 * at some point between midnight and midnight. An unknown-time chart is cast
 * for a placeholder time (noon), and its Moon sign is only one of two
 * possibilities on those dates. Telling someone "your Moon sign is still
 * accurate" without checking was false for nearly half of them.
 *
 * This casts the Moon at 00:00 and 23:59 LOCAL time on the birth date. The Moon
 * never goes retrograde and never covers 30° in a day, so if the two ends agree
 * the sign is certain, and if they differ it is one of exactly those two
 * adjacent signs.
 *
 * Uses the same pieces the chart does — the location's historical UTC offset
 * (calculateChart.getUtcOffsetHours), astronomy-engine via ephemeris.ts, and the
 * per-instant ayanamsa for sidereal charts — so the result matches the chart
 * screen's zodiac.
 */

import { getUtcOffsetHours } from "./calculateChart";
import { SIGN_NAMES } from "./constants";
import { getPlanetLongitude, julday, type PlanetName } from "./ephemeris";
import { ayanamsaDegrees, type AyanamsaName } from "./vedic/ayanamsa";
import { birthPhaseForAngle, norm360, type BirthMoonPhase } from "./birthMoonPhase";

export interface MoonRangeInput {
  birthDate: string; // "YYYY-MM-DD"
  latitude: number;
  longitude: number;
  zodiacSystem?: "tropical" | "sidereal" | string | null;
  ayanamsa?: AyanamsaName | null;
  /** The birthplace's stored zone. Without it the day's edges are estimated,
   *  and a sign change near midnight could be missed or invented. */
  timezone?: string | null;
}

export interface MoonRange {
  /** Moon sign (abbreviation, e.g. "Leo") at 00:00 local. */
  start: string;
  /** Moon sign at 23:59 local. */
  end: string;
  /** True when the Moon changed sign during the day. */
  changesSign: boolean;
}

function signAt(body: PlanetName, year: number, month: number, day: number, localHour: number, input: MoonRangeInput): string {
  const offset = getUtcOffsetHours(input.latitude, input.longitude, year, month, day, localHour, input.timezone);
  const jd = julday(year, month, day, localHour - offset);
  let lon = getPlanetLongitude(jd, body);
  if (input.zodiacSystem === "sidereal") {
    lon = (((lon - ayanamsaDegrees(jd, input.ayanamsa ?? "lahiri")) % 360) + 360) % 360;
  }
  return SIGN_NAMES[Math.floor((((lon % 360) + 360) % 360) / 30)];
}

export function moonSignRange(input: MoonRangeInput): MoonRange | null {
  return signRange("Moon", input);
}

/**
 * The same check for a slower planet. The Sun changes sign on about 1 date in
 * 30, so without a birth time even a Sun sign can be one of two.
 */
export function signRange(body: PlanetName, input: MoonRangeInput): MoonRange | null {
  const [year, month, day] = String(input.birthDate || "").split("-").map(Number);
  if (!year || !month || !day) return null;
  if (!Number.isFinite(input.latitude) || !Number.isFinite(input.longitude)) return null;
  const start = signAt(body, year, month, day, 0, input);
  const end = signAt(body, year, month, day, 23 + 59 / 60, input);
  return { start, end, changesSign: start !== end };
}

/**
 * The same check for the Sun. It changes sign on about 12 days a year, and on
 * those days a chart with no birth time can't say which side someone is on.
 */
export function sunSignRange(input: MoonRangeInput): MoonRange | null {
  return signRange("Sun", input);
}

// ─── Moon phase across the birth date ──────────────────────────────────────────
//
// Same idea as the sign range above. The Moon gains about 12° a day on the Sun,
// so on some dates the birth phase (Moon minus Sun, in 45° steps) changes
// between midnight and midnight. It never gains 45° in a day, so if the two
// ends differ the phase is one of exactly those two neighbours.

export interface MoonPhaseRangeInput {
  birthDate: string; // "YYYY-MM-DD"
  latitude: number;
  longitude: number;
  timezone?: string | null;
}

export interface MoonPhaseRange {
  /** Phase at 00:00 local on the birth date. */
  start: BirthMoonPhase;
  /** Phase at 23:59 local on the birth date. */
  end: BirthMoonPhase;
  changesPhase: boolean;
}

function elongationAt(year: number, month: number, day: number, localHour: number, input: MoonPhaseRangeInput): number {
  const offset = getUtcOffsetHours(input.latitude, input.longitude, year, month, day, localHour, input.timezone);
  const jd = julday(year, month, day, localHour - offset);
  // Moon minus Sun is the same in tropical and sidereal (the ayanamsa cancels).
  return norm360(getPlanetLongitude(jd, "Moon") - getPlanetLongitude(jd, "Sun"));
}

/** The Moon-minus-Sun angle at a moment given in UTC. Exposed for tests. */
export function elongationAtUtc(date: Date): number {
  const jd = julday(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
    date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600,
  );
  return norm360(getPlanetLongitude(jd, "Moon") - getPlanetLongitude(jd, "Sun"));
}

/** Possible birth phases across the whole birth date (for unknown birth times). */
export function moonPhaseRange(input: MoonPhaseRangeInput): MoonPhaseRange | null {
  const [year, month, day] = String(input.birthDate || "").split("-").map(Number);
  if (!year || !month || !day) return null;
  if (!Number.isFinite(input.latitude) || !Number.isFinite(input.longitude)) return null;
  const start = birthPhaseForAngle(elongationAt(year, month, day, 0, input));
  const end = birthPhaseForAngle(elongationAt(year, month, day, 23 + 59 / 60, input));
  return { start, end, changesPhase: start.name !== end.name };
}
