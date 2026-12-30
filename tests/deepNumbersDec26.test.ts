/** Faults found testing numerology in depth, Dec 26 2026. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { computeNumerology, nameParts } from "../src/lib/numerology";
import { buildNumerologySection } from "../src/lib/dollyUserData";

const vowels = (name: string) => nameParts(name).flatMap((w) => w.letters.filter((l) => l.isVowel).map((l) => l.char)).join("");

test("the Y before a hyphen counts as it does in Mary", () => {
  assert.equal(vowels("Mary-Ann"), vowels("Mary") + vowels("Ann"));
  assert.equal(nameParts("Mary-Ann Lynch").length, 2, "a hyphenated name is still one name");
});

test("Jr., Sr. and III are not letters of the birth name", () => {
  const plain = computeNumerology("John Paul Smith", "1990-05-15")!;
  for (const end of ["Jr.", "Jr", ", Jr.", "Sr", "III", "iv"]) {
    const p = computeNumerology(`John Paul Smith ${end}`, "1990-05-15")!;
    assert.deepEqual([p.expression, p.soulUrge, p.balance, p.karmicLessons], [plain.expression, plain.soulUrge, plain.balance, plain.karmicLessons], end);
  }
  assert.equal(nameParts("Li Iv").length, 2, "a two-word name keeps both words");
});

test("name numbers are only ever given from a full birth name", () => {
  const none = buildNumerologySection(computeNumerology("", "1990-05-15"), "");
  assert.match(none, /Life Path: 3/);
  assert.doesNotMatch(none, /Destiny|Maturity: \d|Karmic Lessons \(/);
  const profile = readFileSync("src/app/(tabs)/profile/ProfilePageContent.tsx", "utf8");
  assert.doesNotMatch(profile, /setFullName\(storedFull \|\|/);
});

test("the page has no hidden switch to another letter chart", () => {
  assert.doesNotMatch(readFileSync("src/app/(tabs)/numerology/NumerologyPageContent.tsx", "utf8"), /setSystem/);
});
