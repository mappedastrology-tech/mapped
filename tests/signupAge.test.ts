import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { ageOn, latestAdultBirthDate, MIN_AGE } from "../src/lib/age";

const today = new Date(2026, 11, 9); // 9 Dec 2026, local time

test("age counts whole years and respects the birthday", () => {
  assert.equal(ageOn("2008-12-09", today), 18);
  assert.equal(ageOn("2008-12-10", today), 17);
  assert.equal(ageOn("2013-06-20", today), 13);
  assert.equal(ageOn("1990-06-20", today), 36);
  assert.equal(ageOn("not a date", today), null);
});

test("the date picker's latest date is exactly 18 years ago", () => {
  assert.equal(latestAdultBirthDate(today), "2008-12-09");
  assert.equal(ageOn(latestAdultBirthDate(today), today), MIN_AGE);
});

test("onboarding refuses under-18 birth dates before building a chart", () => {
  const src = readFileSync("src/app/onboarding/page.tsx", "utf8");
  const gate = src.indexOf("age < MIN_AGE");
  const calc = src.indexOf('fetch("/api/chart/calculate"');
  assert.ok(gate > 0 && gate < calc);
  assert.match(src, /max=\{latestAdultBirthDate\(\)\}/);
});

test("a failed chart save after Google/Apple sign-in is not swallowed", () => {
  const src = readFileSync("src/app/auth/verify/page.tsx", "utf8");
  assert.doesNotMatch(src, /Chart save failed — not blocking/);
  assert.match(src, /router\.replace\("\/onboarding"\)/);
});

test("the account step does not save the same chart twice", () => {
  const src = readFileSync("src/app/onboarding/page.tsx", "utf8");
  assert.match(src, /if \(!already\?\.length\)/);
});
