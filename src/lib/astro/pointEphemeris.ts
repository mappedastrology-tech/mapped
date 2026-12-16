/**
 * Ceres, Pallas, Juno, Vesta and mean Black Moon Lilith from interpolated
 * Swiss Ephemeris tables (pointTables.ts, made by
 * scripts/generate_point_tables.py), the same method as chironEphemeris.ts.
 *
 * Accuracy: within 0.01° of Swiss Ephemeris inside 1900–2100 (checked in
 * tests/pointEphemeris.test.ts). Outside that span the asteroid functions
 * return NaN, so callers leave the asteroid out; Lilith falls back to the
 * Meeus polynomial in ephemeris.ts.
 */

import {
  POINT_TABLE_SCALE,
  CERES_TABLE, PALLAS_TABLE, JUNO_TABLE, VESTA_TABLE, LILITH_TABLE,
  type PointTable,
} from "./pointTables";

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const OFFSET = 1 << 17;

export const ASTEROID_NAMES = ["Ceres", "Pallas", "Juno", "Vesta"] as const;
export type AsteroidName = (typeof ASTEROID_NAMES)[number];
type TablePoint = AsteroidName | "Lilith";

const TABLES: Record<TablePoint, PointTable> = {
  Ceres: CERES_TABLE,
  Pallas: PALLAS_TABLE,
  Juno: JUNO_TABLE,
  Vesta: VESTA_TABLE,
  Lilith: LILITH_TABLE,
};

const decoded: Partial<Record<TablePoint, Float64Array>> = {};

function getTable(name: TablePoint): Float64Array {
  const cached = decoded[name];
  if (cached) return cached;
  const src = TABLES[name];
  const digit = new Int8Array(128);
  for (let i = 0; i < 64; i++) digit[B64.charCodeAt(i)] = i;
  const t = new Float64Array(src.count);
  let units = src.first;
  t[0] = units / POINT_TABLE_SCALE;
  for (let i = 1; i < src.count; i++) {
    const k = (i - 1) * 3;
    const v = (digit[src.deltas.charCodeAt(k)] << 12)
      | (digit[src.deltas.charCodeAt(k + 1)] << 6)
      | digit[src.deltas.charCodeAt(k + 2)];
    units += v - OFFSET;
    t[i] = units / POINT_TABLE_SCALE;
  }
  decoded[name] = t;
  return t;
}

/** True when the table covers this Julian Day (UT). */
export function pointAvailable(name: TablePoint, jd: number): boolean {
  const src = TABLES[name];
  return jd >= src.startJd && jd <= src.startJd + (src.count - 1) * src.stepDays;
}

/**
 * Longitude (0–360) and speed (°/day) by 4-point Lagrange cubic; NaN when
 * the date is outside the table.
 */
export function getPointData(name: TablePoint, jd: number): { longitude: number; speed: number } {
  if (!pointAvailable(name, jd)) return { longitude: NaN, speed: NaN };
  const src = TABLES[name];
  const t = getTable(name);
  const x = (jd - src.startJd) / src.stepDays;
  const i = Math.min(Math.max(Math.floor(x), 1), src.count - 3);
  const u = x - i;
  const y0 = t[i - 1], y1 = t[i], y2 = t[i + 1], y3 = t[i + 2];
  const lon =
    -y0 * u * (u - 1) * (u - 2) / 6
    + y1 * (u + 1) * (u - 1) * (u - 2) / 2
    - y2 * (u + 1) * u * (u - 2) / 2
    + y3 * (u + 1) * u * (u - 1) / 6;
  const dLon =
    -y0 * (3 * u * u - 6 * u + 2) / 6
    + y1 * (3 * u * u - 4 * u - 1) / 2
    - y2 * (3 * u * u - 2 * u - 2) / 2
    + y3 * (3 * u * u - 1) / 6;
  return { longitude: ((lon % 360) + 360) % 360, speed: dLon / src.stepDays };
}
