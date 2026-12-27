import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

import { ageOn, latestAdultBirthDate, MIN_AGE, signupAgeError, UNDER_AGE_MESSAGE } from "../src/lib/age";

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
  const gate = src.indexOf("signupAgeError(birthDate)");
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

test("one check decides every sign-up form", () => {
  assert.match(signupAgeError("", today)!, /add your birth date/);
  assert.equal(signupAgeError("2008-12-10", today), UNDER_AGE_MESSAGE);
  assert.equal(signupAgeError("2030-05-05", today), UNDER_AGE_MESSAGE, "a birth date in the future");
  assert.equal(signupAgeError("2008-12-09", today), null);
});

test("no form can make an account without that check", () => {
  // Every file that calls signUp. A new one has to be added here on purpose.
  const forms = ["src/app/onboarding/page.tsx", "src/app/account/page.tsx", "src/app/chart/new/page.tsx", "src/components/AuthModal.tsx"];
  const found = readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => `src/${f}`)
    .filter((f) => /auth\.signUp\(/.test(readFileSync(f, "utf8")));
  assert.deepEqual(found.sort(), [...forms].sort());
  for (const f of forms.slice(1)) {
    const src = readFileSync(f, "utf8");
    const check = src.indexOf("if (ageProblem)");
    assert.ok(check > 0 && check < src.indexOf("auth.signUp("), `${f} signs people up before asking`);
  }
});

test("Apple and Google wait for the birth date too", () => {
  for (const f of ["src/app/account/page.tsx", "src/components/AuthModal.tsx"]) {
    const src = readFileSync(f, "utf8");
    const locked = src.indexOf("inert={!!ageProblem}");
    assert.ok(locked > 0 && locked < src.indexOf("<GoogleSignInButton\n"), f);
    assert.match(src, /mode === "signup" \? signupAgeError\(ownBirthDate\) : null/, `${f} would also stop people signing in`);
  }
});
