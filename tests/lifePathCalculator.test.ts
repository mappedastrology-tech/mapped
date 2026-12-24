import { test } from "node:test";
import assert from "node:assert/strict";
import { lifePathFor, sayAdding } from "@/lib/calculators/numerology";
import { BIRTHDAY_COPY, LIFE_PATHS, LIFE_PATH_COPY, LIFE_PATH_QUESTIONS, PERSONAL_YEAR_COPY } from "@/lib/calculators/numerologyCopy";
import { computeNumerology } from "@/lib/numerology";
import { calculatorAddressFor } from "@/lib/calculators/shortAddresses";

const DEC = new Date(2026, 11, 24);
const JAN = new Date(2027, 0, 2);

test("matches World Numerology's chart calculator on birthdays where methods disagree", () => {
  // Made-up birthdays, read on worldnumerology.com on Dec 24 2026: life path, birthday, personal year 2027.
  for (const [d, lp, bd, py] of [["1983-08-22", 33, 22, 5], ["1982-09-29", 22, 11, 4], ["1981-08-11", 2, 11, 3]] as const) {
    const r = lifePathFor(d, JAN)!;
    assert.deepEqual([r.lifePath, r.birthday, r.personalYear, r.year], [lp, bd, py, 2027], d);
  }
});

test("shows the same personal year as the app, December included", () => {
  for (const now of [new Date(2026, 5, 1), new Date(2026, 11, 1), DEC, new Date(2026, 11, 31, 23, 59), new Date(2027, 0, 1)])
    for (const d of ["1983-08-22", "1982-09-29", "1981-08-11"]) {
      const r = lifePathFor(d, now)!;
      assert.equal(r.personalYear, computeNumerology("", d, { now })!.personalYear, `${d} on ${now}`);
      assert.equal(r.year, now.getFullYear());
    }
  assert.equal(lifePathFor("1983-08-22", DEC)!.personalYear, 4, "still 2026 on December 24");
});

test("matches published worked examples", () => {
  for (const [d, lp] of [["1990-08-12", 3], ["1983-11-22", 9], ["1998-10-15", 7], ["1975-01-15", 11], ["1990-05-28", 7], ["2022-11-11", 1]] as const)
    assert.equal(lifePathFor(d, DEC)!.lifePath, lp, d);
});

test("shows the adding the way it was done", () => {
  assert.equal(sayAdding(1983, [1983, 21, 3]).replace(/\u00a0/g, " "), "1 + 9 + 8 + 3 = 21, and 2 + 1 = 3");
  assert.equal(sayAdding(22, [22]), "stays 22");
  assert.equal(lifePathFor("1983-08-22", DEC)!.total.label, "8 + 22 + 3");
});

test("every possible answer has words, and every sum adds up", () => {
  for (let y = 1920; y <= 2026; y++) for (let m = 1; m <= 12; m++) for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) {
    const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const r = lifePathFor(iso, DEC)!;
    assert.ok(LIFE_PATH_COPY[r.lifePath] && BIRTHDAY_COPY[r.birthday] && PERSONAL_YEAR_COPY[r.personalYear], iso);
    assert.equal(r.total.steps.at(-1), r.lifePath, iso);
  }
  assert.equal(LIFE_PATHS.length, Object.keys(LIFE_PATH_COPY).length);
});

test("copy rules and address", () => {
  assert.ok(!/—|plain words/i.test(JSON.stringify([LIFE_PATH_COPY, BIRTHDAY_COPY, PERSONAL_YEAR_COPY, LIFE_PATH_QUESTIONS])));
  for (const p of ["/LifePath", "/life-path", "/LIFEPATH"]) assert.equal(calculatorAddressFor(p), "/lifepath");
  assert.equal(calculatorAddressFor("/numerology"), null);
});
