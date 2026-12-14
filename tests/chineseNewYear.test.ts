/**
 * Chinese New Year, and so everyone's zodiac animal, matches the published
 * calendar for every year 1900–2100 (Dec 2026).
 *
 * The old shortcut, "the second new moon after the December solstice", was
 * wrong in four of those years: 1916 (a day out, because the calendar used
 * Beijing's own meridian before 1929), and 1985, 2015 and 2034, where it put
 * New Year a whole month early. People born between 21 January and
 * 19 February 1985, or 20 January and 18 February 2015, were shown the next
 * year's animal; 2034 would have done the same.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chineseNewYear, computeChineseZodiac } from "../src/lib/chineseZodiac";

const REF: Record<string, string> = JSON.parse(readFileSync("tests/fixtures/chineseNewYear.json", "utf8")).dates;

test("every Chinese New Year from 1900 to 2100 matches the published calendar", () => {
  const wrong = Object.entries(REF).filter(([y, d]) => chineseNewYear(Number(y)) !== d).map(([y, d]) => `${y}: ${chineseNewYear(Number(y))} ≠ ${d}`);
  assert.deepEqual(wrong, []);
});

test("the years the old shortcut got wrong", () => {
  assert.equal(chineseNewYear(2034), "2034-02-19"); // leap 11th month in 2033
  assert.equal(chineseNewYear(1985), "1985-02-20");
  assert.equal(chineseNewYear(2015), "2015-02-19");
  assert.equal(chineseNewYear(1916), "1916-02-03"); // Beijing meridian before 1929
});

test("someone born in early February 1985 is still a Rat", () => {
  const z = computeChineseZodiac("1985-02-10", "09:00")!;
  assert.equal(z.animal, "Rat");
  assert.equal(z.zodiacYear, 1984);
  assert.equal(z.newYear, "1984-02-02");
  assert.equal(computeChineseZodiac("1985-02-20")!.animal, "Ox");
});

test("2026 is the Fire Horse year from 17 February", () => {
  assert.equal(computeChineseZodiac("2026-02-16")!.animal, "Snake");
  const z = computeChineseZodiac("2026-02-17")!;
  assert.equal(z.yearName, "Yang Fire Horse");
});

test("the numerology lesson gives Cheiro's reason for no 9, and doesn't treat 33 as settled", () => {
  const lesson = readFileSync("src/lib/learn/content/numerologyFoundations.ts", "utf8");
  assert.doesNotMatch(lesson, /adding 9 to a number and reducing returns the original number — a property that made it feel set apart/);
  assert.match(lesson, /nine-lettered name of God/);
  assert.doesNotMatch(lesson, /The Life Path is identical in Pythagorean and Chaldean systems/);
  assert.match(lesson, /Not everyone counts 33/);
  assert.match(lesson, /Sepharial/);
});
