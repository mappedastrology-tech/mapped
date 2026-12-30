// The Sun for a place, small enough for the theme to load on every page.
// Everything else the Almanac says about the sky tonight is in tonightSky.ts.

// --------------------------------------------------------------------------
// Constants
// --------------------------------------------------------------------------

/**
 * @deprecated Last-resort fallback only. Prefer the user's real location via
 * src/lib/userLocation.ts (fetchUserLocation / getCachedLocation).
 */
export const DEFAULT_COORDS = { lat: 30.267, lng: -97.743 }; // Austin, TX

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

// --------------------------------------------------------------------------
// Utility: Julian Date
// --------------------------------------------------------------------------

function toJulianDate(date: Date): number {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d =
    date.getUTCDate() +
    date.getUTCHours() / 24 +
    date.getUTCMinutes() / 1440 +
    date.getUTCSeconds() / 86400;

  let yr = y;
  let mo = m;
  if (mo <= 2) {
    yr -= 1;
    mo += 12;
  }

  const A = Math.floor(yr / 100);
  const B = 2 - A + Math.floor(A / 4);

  return (
    Math.floor(365.25 * (yr + 4716)) +
    Math.floor(30.6001 * (mo + 1)) +
    d +
    B -
    1524.5
  );
}

// --------------------------------------------------------------------------
// Sun Position Calculations
// --------------------------------------------------------------------------

interface SolarPosition {
  declination: number; // degrees
  equationOfTime: number; // minutes
}

function getSolarPosition(jd: number): SolarPosition {
  // Number of days from J2000.0
  const n = jd - 2451545.0;

  // Mean longitude (degrees)
  const L = (280.46 + 0.9856474 * n) % 360;

  // Mean anomaly (degrees)
  const g = ((357.528 + 0.9856003 * n) % 360) * DEG_TO_RAD;

  // Ecliptic longitude (degrees)
  const lambda =
    (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG_TO_RAD;

  // Obliquity of ecliptic
  const epsilon = 23.439 * DEG_TO_RAD;

  // Declination
  const declination =
    Math.asin(Math.sin(epsilon) * Math.sin(lambda)) * RAD_TO_DEG;

  // Right ascension
  const ra =
    Math.atan2(
      Math.cos(epsilon) * Math.sin(lambda),
      Math.cos(lambda)
    ) * RAD_TO_DEG;

  // Equation of time (minutes).
  // Wrap (L - ra) to [-180, 180) — note the +180 must be subtracted back
  // after the modulo. The previous version omitted that, shifting every
  // result by -720 minutes (12 hours) and flipping AM/PM downstream.
  const eot = (((L - ra + 180) % 360) + 360) % 360 - 180;
  const equationOfTime = eot * 4; // 4 minutes per degree

  return { declination, equationOfTime };
}

/**
 * Compute hour angle for when the sun reaches a given altitude.
 * Returns NaN if the sun never reaches that altitude (polar day/night).
 */
function hourAngle(lat: number, declination: number, altitude: number): number {
  const latRad = lat * DEG_TO_RAD;
  const decRad = declination * DEG_TO_RAD;
  const altRad = altitude * DEG_TO_RAD;

  const cosH =
    (Math.sin(altRad) - Math.sin(latRad) * Math.sin(decRad)) /
    (Math.cos(latRad) * Math.cos(decRad));

  if (cosH > 1 || cosH < -1) return NaN;
  return Math.acos(cosH) * RAD_TO_DEG;
}

/**
 * Hours ahead of UTC in `timeZone` at `date`, or the device's own offset when
 * no zone is given. A place's sunrise has to be told in that place's clock:
 * with the device's offset, a New York birthplace read on a Texas phone
 * showed sunrise at 6:18 AM (New York's 7:18 AM in Central time).
 */
export function zoneOffsetHours(date: Date, timeZone?: string | null): number {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone, hourCycle: "h23",
        year: "numeric", month: "numeric", day: "numeric",
        hour: "numeric", minute: "numeric", second: "numeric",
      }).formatToParts(date);
      const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
      const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
      return (asUtc - Math.floor(date.getTime() / 1000) * 1000) / 3600000;
    } catch { /* unknown zone: fall through to the device */ }
  }
  return -date.getTimezoneOffset() / 60;
}

function computeSunTimes(
  date: Date,
  lat: number,
  lng: number,
  altitude: number,
  timeZone?: string | null
): { rise: number; set: number; noon: number } | null {
  const jd = toJulianDate(date);
  const { declination, equationOfTime } = getSolarPosition(jd);
  const tzOffset = zoneOffsetHours(date, timeZone); // hours ahead of UTC

  // Solar noon in local time (hours)
  const solarNoon = 12 - equationOfTime / 60 - lng / 15 + tzOffset;

  const ha = hourAngle(lat, declination, altitude);
  if (isNaN(ha)) return null;

  const haHours = ha / 15; // convert degrees to hours
  const rise = solarNoon - haHours;
  const set = solarNoon + haHours;

  return { rise, set, noon: solarNoon };
}

/**
 * Sunrise/sunset (decimal local hours) for real coordinates.
 * Returns null in polar day/night conditions.
 */
export function getSunriseSunset(
  date: Date,
  lat: number,
  lng: number
): { sunrise: number; sunset: number } | null {
  const times = computeSunTimes(date, lat, lng, -0.833);
  if (!times) return null;
  return { sunrise: times.rise, sunset: times.set };
}
