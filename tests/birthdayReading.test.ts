/**
 * The birthday reading the banner opens: slides, then one overview page.
 */

import test from "node:test";
import assert from "node:assert/strict";
import * as Astronomy from "astronomy-engine";

import { calculateChart } from "../src/lib/astro/calculateChart";
import {
  buildBirthdayReading, latestBirthday, nextReturn, ordinal,
  YEAR_FEEL, HEART_NEEDS, PLANET_IN_CHARGE, YEAR_AREA, type ChartRow,
} from "../src/lib/birthdayReading";
import { julday } from "../src/lib/astro/ephemeris";

function rowFor(birthDate: string, birthTime: string, unknown = false): ChartRow {
  const lat = 29.7604, lng = -95.3698; // Houston
  const c = calculateChart({ name: "Test", birthDate, birthTime, latitude: lat, longitude: lng, unknownTime: unknown, timezone: "America/Chicago" } as Parameters<typeof calculateChart>[0]);
  return {
    name: "Test Person", birth_date: birthDate, birth_time: unknown ? null : birthTime, unknown_time: unknown,
    latitude: lat, longitude: lng, timezone: "America/Chicago",
    planets: c.planets as ChartRow["planets"], houses: c.houses as ChartRow["houses"],
  };
}

test("the reading is for the most recent birthday, Feb 29 included", () => {
  assert.deepEqual(latestBirthday("1993-11-12", new Date(2026, 11, 16)), { y: 2026, m: 11, d: 12 });
  assert.deepEqual(latestBirthday("1993-11-12", new Date(2026, 10, 11)), { y: 2025, m: 11, d: 12 });
  assert.deepEqual(latestBirthday("1993-11-12", new Date(2026, 10, 12, 0, 5)), { y: 2026, m: 11, d: 12 });
  assert.deepEqual(latestBirthday("2000-02-29", new Date(2027, 2, 1)), { y: 2027, m: 2, d: 28 });
});

test("a known birth time fills every part of the reading", () => {
  const r = buildBirthdayReading(rowFor("1990-07-04", "09:30"), "Ana", {}, new Date(2026, 6, 10));
  assert.equal(r.age, 36);
  assert.equal(r.birthday, "2026-07-04");
  assert.ok(r.returnInstant, "return time");
  assert.ok(r.feel && r.heart && r.planet, "feel, heart and planet in charge");
  assert.ok(r.moons.born, "birth moon");
  assert.ok(r.comingUp, "coming up");
  assert.equal(r.animals.born, "Horse"); // 1990 is a Horse year
  assert.equal(r.animals.birthday, "Horse"); // so is 2026
});

test("without a birth time, the parts that need one are left out", () => {
  const r = buildBirthdayReading(rowFor("1990-07-04", "12:00", true), null, {}, new Date(2026, 6, 10));
  assert.equal(r.returnInstant, null);
  assert.equal(r.feel, null);
  assert.equal(r.heart, null);
  assert.equal(r.planet, null);
  assert.ok(r.moons.line.length > 0);
});

test("the next Jupiter return really puts Jupiter back on its birth degree", () => {
  // Geocentric, as the app's ephemeris measures it.
  const geo = (d: Date) => Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Jupiter, d, true)).elon;
  const birth = new Date("1990-07-04T14:30:00Z");
  const when = nextReturn("Jupiter", geo(birth), julday(2026, 7, 4, 12), 13);
  assert.ok(when);
  const gap = Math.abs(((geo(when!) - geo(birth) + 540) % 360) - 180);
  assert.ok(gap < 0.01, `Jupiter within 0.01° of its birth degree (got ${gap.toFixed(4)}°)`);
  assert.ok(when! > new Date("2026-07-04"), "after the birthday");
});

test("every sentence is complete and plain", () => {
  const texts = [
    ...Object.values(YEAR_FEEL).map((t) => t.body),
    ...Object.values(HEART_NEEDS).map((t) => t.body),
    ...Object.values(PLANET_IN_CHARGE),
  ];
  for (const t of texts) {
    assert.match(t, /[.!?]$/, t);
    assert.doesNotMatch(t, /\bwill (bring|happen|meet|get)\b|\bdestin|\bfated?\b|\bguaranteed?\b/i, t);
    assert.doesNotMatch(t, /—/, `no dashes: ${t}`);
  }
  assert.equal(Object.keys(YEAR_FEEL).length, 12);
  assert.equal(Object.keys(HEART_NEEDS).length, 12);
  assert.equal(Object.keys(YEAR_AREA).length, 12);
});

test("ordinals", () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 33, 101, 111].map(ordinal),
    ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "33rd", "101st", "111th"]);
});
