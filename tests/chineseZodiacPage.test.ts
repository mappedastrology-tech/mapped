/** /chinese-zodiac: the dates, the counts and the edges of the year. */
import test from "node:test";
import assert from "node:assert/strict";
import { animalFor, chineseYears } from "../src/lib/calculators/chineseZodiac";
import { EARLY, ELEMENT_DIGITS } from "../src/lib/calculators/chineseZodiacCopy";
import { chineseNewYear } from "../src/lib/chineseZodiac";

const TODAY = new Date("2026-12-30T18:00:00Z");

test("a January birthday belongs to the year before", () => {
  const r = animalFor("1990-01-20", TODAY)!;
  assert.deepEqual([r.z.animal, r.z.element, r.wrongAnimal, r.newYear], ["Snake", "Earth", "Horse", "1990-01-27"]);
  const after = animalFor("1990-02-20", TODAY)!;
  assert.deepEqual([after.z.animal, after.wrongAnimal], ["Horse", null]);
  assert.equal(animalFor("1990-01-27", TODAY)!.close, true);
});

test("what the questions say about 2026 and 2027", () => {
  const [horse, goat, monkey] = chineseYears(2026, 2028);
  assert.deepEqual([horse.animal, horse.element], ["Horse", "Fire"]);
  assert.deepEqual([goat.start, goat.animal, goat.element], ["2027-02-06", "Goat", "Fire"]);
  assert.equal(monkey.start, "2028-01-26");
  assert.deepEqual([chineseYears(1966, 1966)[0].animal, chineseYears(1966, 1966)[0].element], ["Horse", "Fire"]);
});

test("the year ahead takes over once it's close, and moves on by itself", () => {
  assert.equal(animalFor("1990-07-04", TODAY)!.year.animal, "Goat");
  assert.equal(animalFor("1990-07-04", new Date("2026-06-01T12:00:00Z"))!.year.animal, "Horse");
  assert.equal(animalFor("1990-07-04", new Date("2027-06-01T12:00:00Z"))!.year.animal, "Goat");
});

test("the count of birthdays before Chinese New Year", () => {
  let days = 0, before = 0;
  for (let y = EARLY.from; y <= EARLY.to; y++) {
    days += (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / 864e5;
    before += (Date.parse(`${chineseNewYear(y)}T00:00:00Z`) - Date.UTC(y, 0, 1)) / 864e5;
  }
  assert.deepEqual([days, before, Math.round(days / before)], [EARLY.days, EARLY.before, EARLY.percent]);
});

test("the element table and the range of dates", () => {
  for (const y of chineseYears(1936, 2031)) {
    assert.ok(ELEMENT_DIGITS[y.element].includes(String(y.year % 10)), String(y.year));
    assert.equal(y.polarity, y.year % 2 ? "Yin" : "Yang");
    assert.ok(y.start.slice(5) >= "01-21" && y.start.slice(5) <= "02-20", y.start);
  }
});
