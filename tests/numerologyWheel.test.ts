/**
 * The Numerology page's wheel, and the words around it.
 *
 * What these pin:
 *  - the wheel shows exactly the numbers the engine works out
 *  - a first name on its own never becomes three made-up name numbers
 *  - the working shown on the Name tab reaches the same number as the engine
 *  - every number a person can have has its words and its painting
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { computeNumerology, nameParts } from "@/lib/numerology";
import { getMeaning } from "@/lib/numerologyMeanings";
import { getApplication } from "@/lib/numerologyApplications";
import {
  CHAPTER_LESSON, CHAPTER_TITLE, LIFE_PATH_LINE, NUMBER_WORD, YEAR_WORD,
  addingDown, canReadName, corePositions, coreSlices, cycleYears, heavyNumbers, nameWorking, numberArt, sliceOf,
} from "@/lib/numerologyWheel";

const NOW = new Date(2026, 11, 25);
const NAMES = ["Juniper Belle Lane", "José García", "Freya Þórsdóttir", "Mary Lynn O'Neil", "Yvonne Kyle Barry", "Ng Shyh", "Anne-Marie de la Cruz", "Zoë Quinn Walker"];
const DATES: string[] = [];
for (let y = 1930; y <= 2020; y += 3) for (let m = 1; m <= 12; m++) DATES.push(`${y}-${String(m).padStart(2, "0")}-${String(((y + m * 7) % 28) + 1).padStart(2, "0")}`);

const everyone = NAMES.flatMap((name) => DATES.map((date) => ({ name, date, p: computeNumerology(name, date, { now: NOW })! })));

test("every number lands once, in the slice of its own digit", () => {
  for (const { name, date, p } of everyone) {
    const positions = corePositions(p, true);
    const slices = coreSlices(positions);
    assert.deepEqual(slices.map((s) => s.digit), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.equal(slices.flatMap((s) => s.positions).length, positions.length, `${name} ${date}`);
    for (const s of slices) for (const c of s.positions) {
      assert.equal(c.value, p[c.id].value);
      assert.equal(sliceOf(c.value), s.digit);
      assert.ok(s.numbers.includes(c.value));
    }
  }
});

test("without a full birth name, only the birthday's numbers show", () => {
  const p = computeNumerology("Juniper", "1995-10-23", { now: NOW })!;
  assert.deepEqual(corePositions(p, false).map((c) => c.id), ["lifePath", "birthday"]);
  assert.deepEqual(corePositions(computeNumerology("", "1995-10-23", { now: NOW })!, false).map((c) => c.value), [3, 5]);
  assert.deepEqual(corePositions(computeNumerology("Juniper Belle Lane", "1995-10-23", { now: NOW })!, true).map((c) => c.value), [3, 8, 6, 11, 5]);
  // The page passes an account name on as a suggestion, never as the full name.
  const page = readFileSync("src/app/(tabs)/numerology/NumerologyPageContent.tsx", "utf8");
  assert.match(page, /setFullName\(storedName\);/);
  assert.doesNotMatch(page, /setFullName\(metaName\)/);
});

test("the nine-year cycle puts this year on this year's number, and each year matches the engine", () => {
  for (const date of DATES) {
    const n = computeNumerology("", date, { now: NOW })!.personalYear;
    const years = cycleYears(n, 2026);
    assert.equal(years[n - 1], 2026);
    years.forEach((y, i) => assert.equal(computeNumerology("", date, { now: new Date(y, 5, 1) })!.personalYear, i + 1, `${date} in ${y}`));
  }
});

test("the working on the Name tab ends on the engine's number", () => {
  for (const name of NAMES) {
    const p = computeNumerology(name, "1995-10-23", { now: NOW })!;
    for (const id of ["expression", "soulUrge", "personality"] as const) {
      const last = Number(nameWorking(name, id).match(/(\d+)\.$/)?.[1]);
      assert.equal(last, p[id].value, `${name} ${id}: ${nameWorking(name, id)}`);
    }
  }
  assert.equal(nameWorking("Juniper Belle Lane", "expression"), "All the letters make 3 + 9 + 5, which is 17, and 1 + 7 is 8.");
  assert.equal(addingDown(39), "3 + 9 is 12, and 1 + 2 is 3");
  assert.equal(addingDown(7), "");
  assert.equal(addingDown(11), "", "a master number is not added down");
});

test("letters use the engine's own rules: accents are read, and Y is a vowel only where it sounds like one", () => {
  assert.equal(nameParts("José")[0].word, "JOSE");
  assert.deepEqual(nameParts("Mary")[0].letters.map((l) => l.isVowel), [false, true, false, true]);
  assert.deepEqual(nameParts("Yolanda")[0].letters[0].isVowel, false);
});

test("a name in another alphabet is asked for again instead of counting as 0", () => {
  for (const ok of ["Juniper Belle Lane", "José García", "Þóra", "J. R. Smith", "Anne-Marie"]) assert.ok(canReadName(ok), ok);
  for (const no of ["", "   ", "Анна Каренина", "山田 太郎", "Anna Каренина", "123"]) assert.ok(!canReadName(no), no);
});

test("heavy numbers are named once each, with every place they show up", () => {
  const p = computeNumerology("Juniper Rose Ellis", "1994-04-16", { now: NOW })!;
  assert.deepEqual(heavyNumbers(corePositions(p, true)), [{ kind: "karmic", number: 16, where: "life path and birthday" }]);
  const q = computeNumerology("Juniper Belle Lane", "1995-10-23", { now: NOW })!;
  assert.deepEqual(heavyNumbers(corePositions(q, true)), [{ kind: "master", number: 11, where: "personality" }]);
});

test("every number a person can have has its words, its reading and its painting", () => {
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33];
  for (const n of all) {
    assert.ok(LIFE_PATH_LINE[n] && NUMBER_WORD[n] && CHAPTER_TITLE[n], `words for ${n}`);
    assert.ok(existsSync(`public${numberArt(n)}`), `painting for ${n}`);
  }
  for (const { p } of everyone) {
    for (const c of corePositions(p, true)) {
      assert.ok(getMeaning(c.id, c.value) && getApplication(c.id, c.value), `${c.id} ${c.value}`);
    }
    for (const x of p.pinnacles) assert.ok(CHAPTER_TITLE[x.value] && getMeaning("pinnacle", x.value) && getApplication("pinnacle", x.value), `chapter ${x.value}`);
    for (const x of p.challenges) assert.ok(CHAPTER_LESSON[x.value] && getMeaning("challenge", x.value), `lesson ${x.value}`);
    assert.ok(YEAR_WORD[p.personalYear]);
  }
});

test("each life path has its own sentence", () => {
  const lines = Object.values(LIFE_PATH_LINE);
  assert.equal(new Set(lines).size, lines.length);
  for (const l of lines) assert.match(l, /^You .*\.$/);
});

test("the pinned row sits under the page's own header", () => {
  const src = readFileSync("src/components/numerology/NumerologyReading.tsx", "utf8");
  assert.match(src, /className="sticky z-\[30\] py-2" style=\{\{ top: headerHeight \}\}/);
});
