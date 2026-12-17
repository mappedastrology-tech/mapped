/**
 * The happy birthday banner: it shows on the person's own local calendar day,
 * handles February 29, and names the solar return on the right day with the
 * right clock time.
 */

import test from "node:test";
import assert from "node:assert/strict";
import * as Astronomy from "astronomy-engine";

import { birthdayCopy, isBirthdayToday, returnDay } from "../src/lib/birthday";
import { solarReturnInstant } from "../src/lib/astro/calculateSolarReturn";

const CHICAGO = "America/Chicago";

test("the birthday is the local calendar day, not UTC", () => {
  // 11:30 PM Nov 11 in Texas is already Nov 12 in UTC: not the birthday yet.
  assert.equal(isBirthdayToday("1993-11-12", new Date("2026-11-12T05:30:00Z"), CHICAGO), false);
  // 12:30 AM Nov 12 in Texas.
  assert.equal(isBirthdayToday("1993-11-12", new Date("2026-11-12T06:30:00Z"), CHICAGO), true);
  // 11:30 PM Nov 12 in Texas is Nov 13 in UTC: still the birthday.
  assert.equal(isBirthdayToday("1993-11-12", new Date("2026-11-13T05:30:00Z"), CHICAGO), true);
  assert.equal(isBirthdayToday("1993-11-12", new Date("2026-11-13T06:30:00Z"), CHICAGO), false);
});

test("a February 29 birthday is greeted on February 28 in other years", () => {
  assert.equal(isBirthdayToday("2000-02-29", new Date("2027-02-28T18:00:00Z"), CHICAGO), true);
  assert.equal(isBirthdayToday("2000-02-29", new Date("2027-03-01T18:00:00Z"), CHICAGO), false);
  assert.equal(isBirthdayToday("2000-02-29", new Date("2028-02-28T18:00:00Z"), CHICAGO), false);
  assert.equal(isBirthdayToday("2000-02-29", new Date("2028-02-29T18:00:00Z"), CHICAGO), true);
});

test("no banner without a birth date, or on the day someone was born", () => {
  assert.equal(isBirthdayToday(null, new Date(), CHICAGO), false);
  assert.equal(isBirthdayToday("", new Date(), CHICAGO), false);
  assert.equal(isBirthdayToday("2026-12-14", new Date("2026-12-14T18:00:00Z"), CHICAGO), false);
});

test("the return is placed on yesterday, today or tomorrow", () => {
  const now = new Date("2026-11-12T18:00:00Z"); // noon in Texas
  assert.equal(returnDay(new Date("2026-11-12T06:10:00Z"), now, CHICAGO), "today"); // 12:10 AM
  assert.equal(returnDay(new Date("2026-11-12T05:50:00Z"), now, CHICAGO), "yesterday"); // 11:50 PM the night before
  assert.equal(returnDay(new Date("2026-11-13T06:10:00Z"), now, CHICAGO), "tomorrow");
  assert.equal(returnDay(new Date("2026-11-15T06:10:00Z"), now, CHICAGO), null);
});

test("the copy names the day and the device's clock time", () => {
  const now = new Date("2026-11-12T18:00:00Z");
  const today = birthdayCopy("Taylor", new Date("2026-11-12T21:12:00Z"), now, CHICAGO);
  assert.equal(today.title, "Happy birthday, Taylor.");
  assert.match(today.body, /^At 3:12 PM today, the Sun gets back/);

  const yesterday = birthdayCopy("Taylor", new Date("2026-11-12T05:40:00Z"), now, CHICAGO);
  assert.match(yesterday.body, /^At 11:40 PM yesterday, the Sun got back/);

  const unknown = birthdayCopy(null, null, now, CHICAGO);
  assert.equal(unknown.title, "Happy birthday.");
  assert.match(unknown.body, /^Around today/);
  assert.doesNotMatch(unknown.body, /\d:\d\d/, "no clock time without a birth time");
});

test("every sentence is complete and free of predictions", () => {
  const now = new Date("2026-11-12T18:00:00Z");
  for (const instant of [null, new Date("2026-11-12T21:12:00Z"), new Date("2026-11-12T05:40:00Z"), new Date("2026-11-13T07:00:00Z")]) {
    const c = birthdayCopy("Ana", instant, now, CHICAGO);
    for (const line of [c.title, c.body, c.signoff]) {
      assert.match(line, /[.!?]$/, `ends a sentence: ${line}`);
      assert.doesNotMatch(line, /\bwill (bring|happen|be a)\b|\bdestin|\bfated?\b|\blucky\b/i, line);
    }
  }
});

test("the solar return instant puts the Sun back on its natal degree", () => {
  // Born 1990-07-04 at 9:30 AM in Houston (Central Daylight Time, UTC-5).
  const birthUtc = new Date("1990-07-04T14:30:00Z");
  const natal = Astronomy.SunPosition(birthUtc).elon;
  const instant = solarReturnInstant({
    birthDate: "1990-07-04", birthTime: "09:30", unknownTime: false,
    birthTimezone: CHICAGO, birthLatitude: 29.7604, birthLongitude: -95.3698, year: 2026,
  });
  assert.ok(instant, "a known birth time gives an instant");
  const back = Astronomy.SunPosition(instant!).elon;
  const gap = Math.abs(((back - natal + 540) % 360) - 180);
  assert.ok(gap < 0.01, `Sun within 0.01° of natal (got ${gap.toFixed(4)}°)`);
  // It lands within a day of the calendar birthday.
  const days = Math.abs(instant!.getTime() - Date.parse("2026-07-04T14:30:00Z")) / 86400000;
  assert.ok(days < 1.5, `return within a day and a half of the birthday (got ${days.toFixed(2)})`);
});

test("no clock time is invented when the birth time is unknown", () => {
  assert.equal(solarReturnInstant({
    birthDate: "1990-07-04", birthTime: null, unknownTime: true,
    birthTimezone: CHICAGO, birthLatitude: 29.76, birthLongitude: -95.37, year: 2026,
  }), null);
});

test("days since the birthday, and Dolly's birthday note", async () => {
  const { daysSinceBirthday } = await import("../src/lib/birthday");
  const { buildBirthdaySection } = await import("../src/lib/dollyUserData");
  const tz = "America/Chicago";
  // 11 PM Chicago on Nov 12 is already Nov 13 in UTC.
  const lateOnBirthday = new Date("2026-11-13T05:00:00Z");
  assert.equal(daysSinceBirthday("1993-11-12", lateOnBirthday, tz), 0);
  assert.equal(daysSinceBirthday("1993-11-12", lateOnBirthday, "UTC"), 1);
  assert.equal(daysSinceBirthday("1993-11-12", new Date("2026-11-11T18:00:00Z"), tz), 364);
  assert.equal(daysSinceBirthday("2000-02-29", new Date("2027-03-01T18:00:00Z"), tz), 1);
  assert.equal(daysSinceBirthday("2026-11-12", new Date("2026-11-13T18:00:00Z"), tz), null);

  const today = buildBirthdaySection("1993-11-12", lateOnBirthday, tz);
  assert.match(today, /Today is their birthday, their 33rd/);
  assert.match(buildBirthdaySection("1993-11-12", new Date("2026-11-14T18:00:00Z"), tz), /33rd birthday was 2 days ago/);
  assert.equal(buildBirthdaySection("1993-11-12", new Date("2026-11-25T18:00:00Z"), tz), "");
  assert.equal(buildBirthdaySection(null, lateOnBirthday, tz), "");
});
