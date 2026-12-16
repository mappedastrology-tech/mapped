/**
 * Texas before 1967: Central Standard Time, not Chicago's daylight time.
 *
 * Texas births resolve to the IANA zone America/Chicago, and the runtime's
 * history for that zone is CHICAGO's. Chicago kept its own local daylight
 * saving time from 1920 to 1941 and again from 1946 to 1966. Texas did not:
 * before the Uniform Time Act brought statewide DST on 30 April 1967, local
 * observance was a matter of local choice, and the tz database's own
 * maintainers note that America/Chicago is not valid for Houston before 1970
 * ("Chicago and Houston have been the same since 1970, but they differed
 * before that"; Houston did not observe DST in 1960 per Shanks, the atlas
 * astrologers use). Without this rule a 1959 Lubbock birth at 08:15 was read
 * as CDT (UTC−5), an hour off, which moves the Ascendant by roughly 15°.
 *
 * The rule covers only the Chicago-local stretches: 1 Jan 1920 until War Time
 * began (9 Feb 1942), and from the end of War Time (30 Sep 1945) until the
 * Uniform Time Act took effect (30 Apr 1967). The 1918–19 federal DST and
 * War Time were national, so the tz history is already right for them.
 *
 * If someone knows their town did keep daylight time in a given year, the
 * chart page's time-zone control takes a fixed offset (UTC-05:00), and a
 * manual offset always wins over this rule.
 *
 * "In Texas" is a simplified outline of the state's Central-time area (the
 * Red River, the Arkansas and Louisiana lines, the panhandle). It is accurate
 * to a few kilometres; a birth within that distance of the border may need the
 * manual control. El Paso and Hudspeth counties are in America/Denver and are
 * not covered.
 */

/** [lon, lat] — simplified outline, clockwise from the panhandle's NW corner. */
const TEXAS: [number, number][] = [
  [-103.06, 36.5], [-100.0, 36.5], [-100.0, 34.56],
  // Red River (Texas–Oklahoma line)
  [-99.2, 34.37], [-98.6, 34.15], [-97.95, 33.88], [-97.2, 33.85], [-96.6, 33.85],
  [-95.8, 33.86], [-95.3, 33.88], [-94.5, 33.64], [-94.04, 33.55],
  // Arkansas and Louisiana lines, then the Sabine River to the Gulf
  [-94.04, 33.02], [-94.04, 31.99], [-93.8, 31.5], [-93.55, 31.0], [-93.7, 30.4], [-93.84, 29.7],
  // The Gulf and the Rio Grande are drawn generously: no Mexican or offshore
  // point resolves to America/Chicago, so only the land borders above matter.
  [-93.84, 28.0], [-96.5, 25.5], [-99.5, 26.3], [-101.4, 29.6], [-103.0, 28.8],
  [-104.6, 29.5], [-106.7, 31.9], [-106.7, 32.0], [-103.06, 32.0],
];

export function inTexas(lat: number, lon: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  let inside = false;
  for (let i = 0, j = TEXAS.length - 1; i < TEXAS.length; j = i++) {
    const [xi, yi] = TEXAS[i];
    const [xj, yj] = TEXAS[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Local wall-clock seconds (the local time read as if it were UTC). */
const wallAt = (y: number, m: number, d: number, h = 0) => Date.UTC(y, m - 1, d, h) / 1000;

/** The stretches when Chicago kept local DST and Texas kept standard time. */
const WINDOWS: [number, number][] = [
  [wallAt(1920, 1, 1), wallAt(1942, 2, 9, 2)],
  [wallAt(1945, 9, 30, 2), wallAt(1967, 4, 30, 2)],
];

/** CST, UTC−6, in seconds. */
export const TEXAS_STANDARD_OFFSET = -6 * 3600;

/**
 * True when a birth at this place and LOCAL wall time should be read on
 * Central Standard Time instead of America/Chicago's history.
 */
export function texasKeptStandardTime(zone: string, lat: number, lon: number, localWallSeconds: number): boolean {
  if (zone !== "America/Chicago") return false;
  if (!WINDOWS.some(([a, b]) => localWallSeconds >= a && localWallSeconds < b)) return false;
  return inTexas(lat, lon);
}
