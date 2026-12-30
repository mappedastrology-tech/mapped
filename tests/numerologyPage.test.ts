/**
 * The Numerology page's numbers, and the words around them.
 *
 * What these pin:
 *  - the page shows exactly the numbers the engine works out
 *  - a first name on its own never becomes three made-up name numbers
 *  - the working shown on the Name tab reaches the same number as the engine
 *  - every number a person can have has its words
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { computeNumerology, nameParts } from "@/lib/numerology";
import { getArchetype, getMeaning, KARMIC_DEBT } from "@/lib/numerologyMeanings";
import { getApplication } from "@/lib/numerologyApplications";
import {
  CHAPTER_FROM, CHAPTER_LESSON, CHAPTER_LINE, CHAPTER_TITLE, DEBT_INFO, KARMIC_LESSON_INFO, LIFE_PATH_LINE, YEAR_INFO,
  addingDown, bridgePairs, canReadName, chapterWhen, corePositions, cycleYears, deepPositions, deepWorking, karmicDebts, listed, masterNumbers, nameWorking, nowInfo,
} from "@/lib/numerologyPage";

const NOW = new Date(2026, 11, 25);
const NAMES = ["Juniper Belle Lane", "José García", "Freya Þórsdóttir", "Mary Lynn O'Neil", "Yvonne Kyle Barry", "Ng Shyh", "Anne-Marie de la Cruz", "Zoë Quinn Walker"];
const DATES: string[] = [];
for (let y = 1930; y <= 2020; y += 3) for (let m = 1; m <= 12; m++) DATES.push(`${y}-${String(m).padStart(2, "0")}-${String(((y + m * 7) % 28) + 1).padStart(2, "0")}`);

const everyone = NAMES.flatMap((name) => DATES.map((date) => ({ name, date, p: computeNumerology(name, date, { now: NOW })! })));

test("every number shown is the engine's own", () => {
  for (const { name, date, p } of everyone) {
    const positions = corePositions(p, true);
    assert.equal(positions[0].id, "lifePath");
    for (const c of positions) assert.equal(c.value, p[c.id].value, `${name} ${date} ${c.id}`);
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

test("every number a person can have has its words and its reading", () => {
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33];
  for (const n of all) {
    assert.ok(LIFE_PATH_LINE[n] && getArchetype(n) && CHAPTER_TITLE[n], `words for ${n}`);
  }
  for (const { p } of everyone) {
    for (const c of corePositions(p, true)) {
      assert.ok(getMeaning(c.id, c.value) && getApplication(c.id, c.value), `${c.id} ${c.value}`);
    }
    for (const x of p.pinnacles) assert.ok(CHAPTER_TITLE[x.value] && getMeaning("pinnacle", x.value) && getApplication("pinnacle", x.value), `chapter ${x.value}`);
    for (const x of p.challenges) assert.ok(CHAPTER_LESSON[x.value] && getMeaning("challenge", x.value), `lesson ${x.value}`);
    assert.ok(YEAR_INFO[p.personalYear]);
  }
});

test("the deeper numbers are the engine's own, and each one has its reading", () => {
  const p = computeNumerology("Juniper Belle Lane", "1995-10-23", { now: NOW })!;
  assert.deepEqual(deepPositions(p), [
    { id: "maturity", values: [11] }, { id: "hiddenPassion", values: [5] }, { id: "balance", values: [6] },
    { id: "karmicLesson", values: [4, 6, 8] }, { id: "subconsciousSelf", values: [6] }, { id: "bridge", values: [5, 4] },
  ]);
  for (const { name, p } of everyone) {
    for (const d of deepPositions(p)) for (const n of d.values) assert.ok(getMeaning(d.id, n) && getApplication(d.id, n), `${name} ${d.id} ${n}`);
    // Only a very short name can miss one, and then the page leaves it out.
    if (name !== "Ng Shyh") assert.equal(deepPositions(p).length, 6, name);
  }
  const none = computeNumerology("", "1995-10-23", { now: NOW })!;
  assert.deepEqual(bridgePairs(none), []);
});

test("the working shown for a number ends on that number", () => {
  const end = (text: string) => Number(text.match(/(\d+)\.$/)?.[1]);
  for (const { name, date, p } of everyone) {
    assert.equal(end(deepWorking(p, "maturity", name)), p.maturity.value, `${name} ${date} maturity`);
    assert.equal(end(deepWorking(p, "balance", name)), p.balance, `${name} balance: ${deepWorking(p, "balance", name)}`);
    for (const [y, m, d] of [[2026, 11, 25], [2026, 1, 28], [2027, 9, 31]]) {
      const now = new Date(y, m, d), q = computeNumerology(name, date, { now })!;
      assert.equal(end(nowInfo(q, "month", now).from), q.personalMonth, nowInfo(q, "month", now).from);
      assert.equal(end(nowInfo(q, "day", now).from), q.personalDay, nowInfo(q, "day", now).from);
    }
  }
});

test("this month and today have their own heading and advice", () => {
  const p = computeNumerology("", "1995-10-23", { now: NOW })!;
  assert.deepEqual([p.personalYear, p.personalMonth, p.personalDay], [7, 1, 8]);
  assert.equal(nowInfo(p, "month", NOW).title, "A month to begin again");
  assert.equal(nowInfo(p, "day", NOW).title, "A day for results");
  assert.equal(nowInfo(p, "day", NOW).when, "Today, December 25");
  for (let n = 1; n <= 9; n++) assert.ok(getApplication("personalMonth", n) && getApplication("personalDay", n));
});

test("every master number and karmic debt gets its panel, once, with every place it is in", () => {
  const p = computeNumerology("Juniper Belle Lane", "1995-10-23", { now: NOW })!;
  assert.deepEqual(masterNumbers(p, true), [{ value: 11, places: ["personality", "maturity"] }]);
  assert.deepEqual(karmicDebts(p, true), []);
  for (const { p } of everyone) {
    assert.deepEqual(new Set(karmicDebts(p, true).map((k) => k.value)), new Set(p.karmicDebts.map((k) => k.debt)));
    assert.equal(karmicDebts(p, true).flatMap((k) => k.places).length, p.karmicDebts.length);
    for (const k of karmicDebts(p, true)) assert.ok(KARMIC_DEBT[k.value] && getApplication("karmicDebt", k.value));
    for (const m of masterNumbers(p, false)) assert.ok(m.places.every((x) => x === "life path" || x === "birthday"));
  }
  assert.equal(listed(["life path", "soul urge", "birthday"]), "life path, soul urge and birthday");
});

test("each life path has its own sentence", () => {
  const lines = Object.values(LIFE_PATH_LINE);
  assert.equal(new Set(lines).size, lines.length);
  for (const l of lines) assert.match(l, /^You .*\.$/);
});

test("the pinned row sits under the page's own header", () => {
  const src = readFileSync("src/components/numerology/NumerologyReading.tsx", "utf8");
  assert.match(src, /className="nm-pin sticky [^"]*" style=\{\{ top: headerHeight \}\}/);
});

test("My life has words for every life period, karmic debt and karmic lesson", () => {
  const sentences = /^[A-Z].*[^.]\.$/;
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]) assert.match(CHAPTER_LINE[n], sentences, `period ${n}`);
  for (const n of [13, 14, 16, 19]) assert.ok(DEBT_INFO[n].title && sentences.test(DEBT_INFO[n].line) && KARMIC_DEBT[n], `debt ${n}`);
  for (let n = 1; n <= 9; n++) assert.ok(KARMIC_LESSON_INFO[n].title && sentences.test(KARMIC_LESSON_INFO[n].line) && getMeaning("karmicLesson", n) && getApplication("karmicLesson", n), `lesson ${n}`);
  assert.equal(CHAPTER_FROM.length, 4);
  for (const { p } of everyone) {
    assert.equal(p.pinnacles.length, 4);
    assert.equal(p.pinnacles.filter((x) => x.active).length, 1);
    for (const n of p.karmicLessons) assert.ok(KARMIC_LESSON_INFO[n]);
  }
});

test("a life period says when it is, and starts on the birthday they reach its first age", () => {
  const birth = "1991-07-19", at = (now: Date) => computeNumerology("", birth, { now })!.pinnacles;
  const now = at(new Date(2026, 11, 29));
  assert.deepEqual(now.map((x) => [x.value, x.startAge, x.endAge]), [[8, 0, 35], [3, 36, 44], [11, 45, 53], [9, 54, null]]);
  assert.deepEqual(now.map((_, i) => chapterWhen(now, i, birth)), ["You are here, through age 35", "Next, from July 2027", "From July 2036", "From July 2045"]);
  // The day before the birthday is still the first one, and the birthday is the second.
  assert.equal(at(new Date(2027, 6, 18)).findIndex((x) => x.active), 0);
  assert.equal(at(new Date(2027, 6, 19)).findIndex((x) => x.active), 1);
  const later = at(new Date(2050, 0, 1));
  assert.deepEqual(later.map((_, i) => chapterWhen(later, i, birth)), ["Behind you, from birth to 35", "Behind you, from 36 to 44", "Behind you, from 45 to 53", "You are here"]);
});
