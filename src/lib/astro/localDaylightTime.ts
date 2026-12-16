/**
 * Before 1970, daylight saving time in the United States was a local choice.
 *
 * The time-zone database (IANA tzdata, which every runtime uses) only promises
 * to be right from 1970 on. Before the Uniform Time Act of 1967, each town or
 * county decided for itself whether to move its clocks in summer, and the
 * database records only ONE place per zone: its reference city. So
 * America/Chicago is Chicago's history, America/New_York is New York City's,
 * America/Denver is Denver's, America/Los_Angeles is Los Angeles's. A 1955
 * birth in rural Iowa resolves to America/Chicago and is read on Chicago's
 * daylight time, whether or not that town moved its clocks.
 *
 * Nothing in the app can know what a given town did in a given year without a
 * historical atlas (astrologers use Shanks' "American Atlas"; Mapped does not
 * have one). So this module does not guess. It only works out WHEN the chart
 * rests on the reference city's daylight time, so the chart page and the
 * onboarding reveal can say so and offer a one-tap switch to standard time.
 *
 * The note is offered only when ALL of these hold:
 *   1. the birth has a time (an untimed chart has no houses to move);
 *   2. the date is before 1 Jan 1970;
 *   3. the zone's history puts that date on daylight time;
 *   4. the date is outside the nationwide changes, which every town kept:
 *      the federal daylight time of 1918 and 1919, and War Time (9 Feb 1942
 *      to 30 Sep 1945);
 *   5. the zone is one of the United States zones listed below;
 *   6. the birthplace is outside the reference city's own metro area, where
 *      the database's history is the right one.
 *
 * Texas keeps its own rule (texasStandardTime.ts): those births are already
 * read on standard time, so they are not "on daylight time" and get no note.
 *
 * The switch is the existing manual override: a fixed offset one hour behind
 * the daylight offset ("UTC-06:00" for Central). Undo looks the zone up again.
 * No state-by-state tables live here on purpose; see the Texas file for the
 * one exception.
 */

import { formatFixedZone, parseZone, resolveBirthOffset, type BirthOffset } from "./birthTimezone";

/** The city each zone's pre-1970 history actually describes. */
export const ZONE_REFERENCE_CITY: Record<string, { city: string; lat: number; lon: number }> = {
  "America/New_York": { city: "New York City", lat: 40.7128, lon: -74.006 },
  "America/Chicago": { city: "Chicago", lat: 41.8781, lon: -87.6298 },
  "America/Denver": { city: "Denver", lat: 39.7392, lon: -104.9903 },
  "America/Los_Angeles": { city: "Los Angeles", lat: 34.0522, lon: -118.2437 },
  "America/Phoenix": { city: "Phoenix", lat: 33.4484, lon: -112.074 },
  "America/Detroit": { city: "Detroit", lat: 42.3314, lon: -83.0458 },
  "America/Boise": { city: "Boise", lat: 43.615, lon: -116.2023 },
  "America/Indiana/Indianapolis": { city: "Indianapolis", lat: 39.7684, lon: -86.1581 },
  "America/Kentucky/Louisville": { city: "Louisville", lat: 38.2527, lon: -85.7585 },
};

/**
 * How far from the reference city still counts as its metro area, in km.
 * About 50 miles: wide enough for a city's suburbs and commuter towns, which
 * kept the city's clocks, and narrow enough that the next town over does not.
 */
export const METRO_RADIUS_KM = 80;

/** First year the time-zone database promises to be right everywhere. */
export const TZ_RELIABLE_FROM_YEAR = 1970;

/** Local wall-clock seconds (the local time read as if it were UTC). */
const wallAt = (y: number, m: number, d: number, h = 0) => Date.UTC(y, m - 1, d, h) / 1000;

/** Daylight time that was national law, so every town was on it. */
const NATIONWIDE: [number, number][] = [
  [wallAt(1918, 3, 31, 2), wallAt(1918, 10, 27, 2)],
  [wallAt(1919, 3, 30, 2), wallAt(1919, 10, 26, 2)],
  [wallAt(1942, 2, 9, 2), wallAt(1945, 9, 30, 2)],
];

/** Great-circle distance in km. */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export interface LocalDaylightInput {
  /** The stored zone value: an IANA zone, a manual offset, "LMT", or null. */
  timezone: string | null | undefined;
  latitude: number;
  longitude: number;
  /** "YYYY-MM-DD" */
  birthDate: string;
  /** "HH:MM", or null when unknown. */
  birthTime: string | null | undefined;
  unknownTime?: boolean;
}

export type LocalDaylightNote =
  /** The chart is on the reference city's daylight time. Offer the switch. */
  | { state: "assumed-daylight"; city: string; standardZone: string }
  /** The person already switched to standard time. Offer the undo. */
  | { state: "standard-chosen"; city: string };

/** The reference city, when this resolved offset rests on its local daylight time. */
function borrowedDaylightCity(r: BirthOffset, lat: number, lon: number, wall: number): string | null {
  if (!r.dst || r.lmt || r.regionalRule || r.source === "manual" || r.source === "lmt") return null;
  if (NATIONWIDE.some(([a, b]) => wall >= a && wall < b)) return null;
  const ref = ZONE_REFERENCE_CITY[r.zoneUsed];
  if (!ref) return null;
  if (distanceKm(lat, lon, ref.lat, ref.lon) <= METRO_RADIUS_KM) return null;
  return ref.city;
}

/**
 * Whether to show the "clocks weren't standardized" note for this birth, and
 * in which state. Null means show nothing.
 */
export function localDaylightNote(input: LocalDaylightInput): LocalDaylightNote | null {
  if (input.unknownTime || !input.birthTime) return null;
  const [y, m, d] = String(input.birthDate || "").split("-").map(Number);
  const [hh, mm] = String(input.birthTime).split(":").map(Number);
  if (!y || !m || !d || !Number.isFinite(hh)) return null;
  if (y >= TZ_RELIABLE_FROM_YEAR) return null;
  const lat = Number(input.latitude), lon = Number(input.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const hour = hh + (mm || 0) / 60;
  const wall = wallAt(y, m, d) + Math.round(hour * 3600);
  const spec = parseZone(input.timezone);

  if (spec?.kind === "lmt") return null;

  if (spec?.kind === "fixed") {
    // A manual offset. It is "the switch" only when it sits exactly one hour
    // behind what the place's zone would have given. The stored value no
    // longer names that zone, so it is estimated from the map; that estimate
    // is only used to decide whether to offer Undo, never to cast the chart.
    const natural = resolveBirthOffset(null, lat, lon, y, m, d, hour);
    const city = borrowedDaylightCity(natural, lat, lon, wall);
    if (city && spec.offsetSeconds === Math.round(natural.offsetHours * 3600) - 3600) {
      return { state: "standard-chosen", city };
    }
    return null;
  }

  const r = resolveBirthOffset(input.timezone, lat, lon, y, m, d, hour);
  const city = borrowedDaylightCity(r, lat, lon, wall);
  if (!city) return null;
  return { state: "assumed-daylight", city, standardZone: formatFixedZone(Math.round(r.offsetHours * 3600) - 3600) };
}
