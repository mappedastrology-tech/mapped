/**
 * Ceres, Pallas, Juno, Vesta and mean Black Moon Lilith against Swiss
 * Ephemeris 2.10.03 (seas_18 / sepl_18 / semo_18), plus the chart points
 * derived from the angles: Descendant, IC and Part of Fortune.
 *
 * Expected longitudes came from pyswisseph calc_ut at the UT given.
 * Lilith used to be a Meeus polynomial that ran up to 7 arcminutes off
 * Swiss's mean apogee; the client-side fallback was the perigee, 180° off.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { julday, getAsteroidPositions, getPlanetLongitude } from "../src/lib/astro/ephemeris";
import { getMeanLilithData } from "../src/lib/astro/lilithClient";
import { calculateChart } from "../src/lib/astro/calculateChart";

// [year, month, day, UT hours, Ceres, Pallas, Juno, Vesta, mean Lilith]
const SWISS: number[][] = [
  [1955, 3, 8, 6.5, 282.281, 262.7879, 228.3727, 79.9069, 239.7594],
  [1987, 7, 21, 14.25, 262.8935, 223.5406, 336.2855, 89.6218, 116.8891],
  [2004, 12, 30, 23.0, 217.7651, 188.5411, 310.8424, 356.0687, 106.6678],
  [2031, 5, 2, 3.75, 71.9982, 19.1465, 354.4336, 83.0965, 98.1065],
];

const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

test("asteroids match Swiss Ephemeris within 0.01°", () => {
  for (const [y, m, d, h, ...want] of SWISS) {
    const got = getAsteroidPositions(julday(y, m, d, h));
    assert.deepEqual(got.map((a) => a.name), ["Ceres", "Pallas", "Juno", "Vesta"]);
    got.forEach((a, i) => assert.ok(gap(a.longitude, want[i]) < 0.01, `${a.name} ${y}: ${a.longitude} vs ${want[i]}`));
  }
});

test("mean Lilith matches Swiss Ephemeris within 0.01°", () => {
  for (const [y, m, d, h, , , , , lilith] of SWISS) {
    const lon = getPlanetLongitude(julday(y, m, d, h), "Lilith");
    assert.ok(gap(lon, lilith) < 0.01, `Lilith ${y}: ${lon} vs ${lilith}`);
  }
});

test("asteroids are left out outside 1900–2100", () => {
  assert.equal(getAsteroidPositions(julday(1850, 1, 1, 0)).length, 0);
  assert.equal(getAsteroidPositions(julday(2150, 1, 1, 0)).length, 0);
});

test("client-side Lilith fallback is the apogee, not the perigee", () => {
  // 1987-07-21 14:15 UT; the fallback reads the time as UTC.
  const l = getMeanLilithData("1987-07-21", "14:15");
  assert.ok(gap(l.absPosition, 116.8891) < 0.1, `fallback Lilith ${l.absPosition}`);
  assert.equal(l.sign, "Can");
});

const base = { name: "Test", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York" };

test("Descendant and IC sit exactly opposite the Ascendant and Midheaven", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const c: any = calculateChart({ ...base, birthDate: "1987-07-21", birthTime: "10:15" });
  assert.ok(gap(c.descendant.absPosition, c.ascendant.absPosition + 180) < 0.011);
  assert.ok(gap(c.ic.absPosition, c.midheaven.absPosition + 180) < 0.011);
});

test("Part of Fortune uses the day formula by day and the night formula by night", () => {
  for (const birthTime of ["13:00", "23:30"]) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c: any = calculateChart({ ...base, birthDate: "1987-07-21", birthTime });
    const sun = c.planets[0].absPosition, moon = c.planets[1].absPosition, asc = c.ascendant.absPosition;
    const day = c.planets[0].house >= 7;
    assert.equal(c.partOfFortune.isDayChart, day);
    assert.equal(day, birthTime === "13:00");
    const want = asc + (day ? moon - sun : sun - moon);
    assert.ok(gap(c.partOfFortune.absPosition, want) < 0.05, `${birthTime}: ${c.partOfFortune.absPosition} vs ${want}`);
    assert.ok(c.partOfFortune.house >= 1 && c.partOfFortune.house <= 12);
  }
});

test("asteroids are placements, not aspect partners; time-based points need a birth time", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const c: any = calculateChart({ ...base, birthDate: "1987-07-21", birthTime: "10:15" });
  assert.equal(c.asteroids.length, 4);
  for (const a of c.aspects) {
    assert.ok(!["Ceres", "Pallas", "Juno", "Vesta"].includes(a.p1Name) && !["Ceres", "Pallas", "Juno", "Vesta"].includes(a.p2Name));
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const u: any = calculateChart({ ...base, birthDate: "1987-07-21", birthTime: "12:00", unknownTime: true });
  assert.equal(u.descendant, null);
  assert.equal(u.ic, null);
  assert.equal(u.partOfFortune, null);
  assert.equal(u.vertex, null);
  assert.equal(u.asteroids.length, 4);
  assert.ok(u.asteroids.every((a: { house: number | null }) => a.house === null));
});
