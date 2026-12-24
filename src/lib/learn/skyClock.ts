/**
 * The small bit of sky math behind the "missing hour" lesson: which degree of
 * the zodiac is coming up over the horizon at a given time of day.
 *
 * It works in sun time (noon is when the sun is highest), which is all a
 * teaching wheel needs. Real charts go through lib/astro/calculateChart.
 */

const RAD = Math.PI / 180;
const TILT = 23.44 * RAD;

const wrap = (n: number, size: number) => ((n % size) + size) % size;

/** Zodiac longitude (0 = 0° Aries) rising at `hour` for a sun at `sunLon`. */
export function risingDegree(hour: number, sunLon: number, latitude: number): number {
  const sun = sunLon * RAD;
  const sunRa = Math.atan2(Math.sin(sun) * Math.cos(TILT), Math.cos(sun));
  const sidereal = sunRa + (hour - 12) * 15 * RAD;
  const lat = Math.max(-60, Math.min(60, latitude)) * RAD;
  const asc = Math.atan2(Math.cos(sidereal), -(Math.sin(sidereal) * Math.cos(TILT) + Math.tan(lat) * Math.sin(TILT)));
  return wrap(asc / RAD, 360);
}

export const signIndex = (degree: number) => Math.floor(wrap(degree, 360) / 30);

/** Shortest distance between two zodiac degrees, 0–180. */
export function degreesApart(a: number, b: number): number {
  const d = wrap(a - b, 360);
  return d > 180 ? 360 - d : d;
}

/**
 * How high the sun stands on the drawn wheel, from -1 (deepest night) through
 * 0 (on the horizon) to 1 (overhead).
 */
export const sunHeight = (rising: number, sunLon: number) => -Math.sin((sunLon - rising) * RAD);

/** True while the sun is on the eastern half of the wheel. */
export const sunInEast = (rising: number, sunLon: number) => Math.cos((sunLon - rising) * RAD) > 0;

/** Where a zodiac degree sits on the wheel: the rising degree is at the left, and the signs run counterclockwise. */
export function wheelPoint(degree: number, rising: number, radius: number, center: number): { x: number; y: number } {
  const a = (180 + degree - rising) * RAD;
  return { x: center + radius * Math.cos(a), y: center - radius * Math.sin(a) };
}

export function clockLabel(hour: number): string {
  const h = wrap(hour, 24);
  const whole = Math.floor(h);
  const minutes = Math.round((h - whole) * 60);
  return `${whole % 12 || 12}:${String(minutes).padStart(2, "0")} ${whole < 12 ? "AM" : "PM"}`;
}
