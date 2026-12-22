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

test("the number for the year matches the Numerology tab", async () => {
  const { personalYearFor } = await import("../src/lib/birthdayReading");
  const { computeNumerology } = await import("../src/lib/numerology");
  for (const [bd, y] of [["1993-11-12", 2026], ["1990-07-04", 2026], ["2000-02-29", 2027], ["1985-01-31", 2030]] as const) {
    const [, m, d] = bd.split("-").map(Number);
    const tab = computeNumerology("Test Person", bd, { now: new Date(y, m - 1, Math.min(d, 28)) })!.personalYear;
    assert.equal(personalYearFor(m, d, y), tab, bd);
  }
});

test("the tarot year card follows the month + day + year method", async () => {
  const { tarotYearCardNumber } = await import("../src/lib/birthdayReading");
  assert.equal(tarotYearCardNumber(11, 12, 2026), 15); // 2049 -> 15, The Devil
  assert.equal(tarotYearCardNumber(3, 4, 2026), 8);    // 2033 -> 8
  assert.equal(tarotYearCardNumber(1, 1, 2000), 4);    // 2002 -> 4
  assert.equal(tarotYearCardNumber(12, 9, 2024), 11);  // 2045 -> 11
  assert.equal(tarotYearCardNumber(0, 0, 22), 0);      // a total of 22 is The Fool
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 31; d++) {
    const n = tarotYearCardNumber(m, d, 2026);
    assert.ok(n >= 0 && n <= 21, `${m}/${d}`);
  }
});

test("the reading carries the extras for the overview", () => {
  const r = buildBirthdayReading(rowFor("1993-11-12", "08:15"), "Taylor", {}, new Date(2026, 11, 16));
  assert.equal(r.personalYear.number, 6);
  assert.ok(r.personalYear.title && r.personalYear.body);
  assert.equal(r.yearCard, 15);
  assert.equal(r.animalRelations[0].kind, "neutral"); // Rooster and Horse
  assert.deepEqual([r.lastYear.from, r.lastYear.to], ["2025-11-12", "2026-11-12"]);
  assert.ok(r.lastYear.lord, "last year's planet in charge");
  const r2 = buildBirthdayReading(rowFor("1993-11-12", "12:00", true), null, {}, new Date(2026, 11, 16));
  assert.equal(r2.lastYear.lord, null);
});

test("every overview card has one short sentence", () => {
  const r = buildBirthdayReading(rowFor("1993-11-12", "08:15"), "Taylor", {}, new Date(2026, 11, 16));
  for (const line of [r.feel?.line, r.heart?.line, r.planet?.line, r.personalYear.line, r.comingUp?.line, r.animalLine, r.moons.short]) {
    assert.ok(line && line.length <= 90, `too long or missing: ${line}`);
    assert.match(line!, /^[A-Z].*[.]$/);
  }
  assert.equal(r.personalYear.line, "Home, family and the people who count on you take center stage.");
  assert.equal(r.animalLine, "A year that's neither helpful nor hard for you.");
});
