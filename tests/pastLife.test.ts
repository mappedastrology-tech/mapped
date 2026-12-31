/**
 * The Past life tab's numbers and words.
 *
 * What these pin:
 *  - every formula lands on the numbers that several independent sites publish as worked examples
 *  - every birthday has a reading for every number on its page, with nothing blank
 *  - the working shown ends on the number shown
 *  - the drawing stays clear of the registered star, and the words stay kind
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CARD, LINES, LINE_ORDER, SPOTS, fold, pastLifeMap, tailKey, whereFrom, working, type PastLifeMap, type SpotId } from "@/lib/pastLife";
import { LEARN_WORDS, NOW_WORDS, NUMBER_WORDS, PAST_WORDS, TAIL_WORDS } from "@/lib/pastLifeReadings";
import { spotWords } from "@/components/numerology/PastLife";

const read = (date: string, ids: SpotId[]) => { const m = pastLifeMap(date)!; return ids.map((id) => m[id].value); };
const ARMS: SpotId[] = ["you1", "you2", "you3", "talent1", "talent2", "talent3", "work1", "work2", "work3", "center"];
const FAMILY: SpotId[] = ["dad1", "mom1", "dad2", "mom2"];

function* everyDay(from = 1900, to = 2030) {
  for (const d = new Date(Date.UTC(from, 0, 1)); d.getUTCFullYear() <= to; d.setUTCDate(d.getUTCDate() + 1)) yield d.toISOString().slice(0, 10);
}

test("the karmic tail matches published examples", () => {
  const published: Record<string, string> = {
    "1979-04-19": "12-16-4", "1993-04-17": "12-19-7", "1990-07-25": "18-6-6", "1990-05-15": "18-3-12", "1978-08-03": "9-9-18",
    "1992-07-14": "18-6-6", "1990-03-18": "12-16-4", "1990-06-14": "18-3-12", "1988-10-31": "3-7-22", "1992-08-17": "21-4-10", "1988-04-29": "15-20-5", "1990-03-15": "21-4-10",
  };
  for (const [date, tail] of Object.entries(published)) assert.equal(tailKey(pastLifeMap(date)!), tail, date);
});

test("the lines, love, money and purposes match published examples from five sites", () => {
  // July 25, 1990
  assert.deepEqual(read("1990-07-25", ARMS), [7, 8, 19, 7, 8, 19, 19, 5, 4, 12]);
  assert.deepEqual(read("1990-07-25", FAMILY), [14, 8, 7, 13]);
  assert.deepEqual(read("1990-07-25", ["love", "meet", "money", "personal", "social", "spiritual"]), [4, 22, 8, 21, 6, 9]);
  // April 19, 1979
  assert.deepEqual(read("1979-04-19", ARMS), [19, 10, 9, 4, 16, 12, 8, 6, 16, 8]);
  assert.deepEqual(read("1979-04-19", ["past", "love", "meet", "work3", "money", "personal", "social"]), [12, 22, 10, 16, 8, 17, 7]);
  // December 25, 1990
  assert.deepEqual(read("1990-12-25", ["past", "love", "meet", "work3", "money", "talent1", "talent2", "talent3", "personal", "social"]), [6, 17, 11, 5, 16, 12, 19, 7, 13, 8]);
  // December 22, 1999, January 1, 2000 and July 14, 1992
  assert.deepEqual(read("1999-12-22", ["love", "meet", "money", "personal", "social", "spiritual"]), [20, 5, 22, 7, 14, 21]);
  assert.deepEqual(read("2000-01-01", ["love", "meet", "money"]), [7, 22, 5]);
  assert.deepEqual(read("1992-07-14", ["love", "meet", "money"]), [6, 6, 12]);
  // April 29, 1988
  assert.deepEqual(read("1988-04-29", ["talent1", "talent2", "talent3", "love", "meet", "money", "personal", "social", "spiritual", "center"]), [4, 18, 14, 21, 6, 6, 10, 20, 3, 10]);
  // November 25, 2002
  assert.deepEqual(read("2002-11-25", ["love", "meet", "money", "personal", "social", "spiritual"]), [18, 15, 9, 17, 16, 6]);
  // March 15, 1990
  assert.deepEqual(read("1990-03-15", ["center", ...FAMILY, "past", "work3", "personal", "you2", "you3", "talent2", "talent3", "work2"]), [11, 18, 22, 11, 7, 21, 3, 20, 5, 8, 17, 14, 22]);
});

test("22 stays 22, and only bigger numbers are added down", () => {
  assert.deepEqual([22, 23, 40, 88].map(fold), [22, 5, 4, 16]);
});

test("a birthday that can't be read shows nothing", () => {
  for (const bad of ["", "1990", "1990-13-01", "1990-00-10", "0000-01-01", "07/25/1990"]) assert.equal(pastLifeMap(bad), null, bad);
});

test("every birthday has words for every number, and exactly 26 tails can happen", () => {
  const tails = new Set<string>();
  for (const date of everyDay()) {
    const map = pastLifeMap(date)!, key = tailKey(map);
    tails.add(key);
    assert.ok(TAIL_WORDS[key], `${date} ${key}`);
    for (const id of Object.keys(map) as SpotId[]) {
      const n = map[id].value;
      assert.ok(n >= 1 && n <= 22, `${date} ${id} ${n}`);
      const w = spotWords(map, id);
      assert.ok(w.title && w.text, `${date} ${id} ${n}`);
    }
  }
  assert.deepEqual([...tails].sort(), Object.keys(TAIL_WORDS).sort());
  assert.equal(tails.size, 26);
});

test("the working ends on the number it explains", () => {
  let shown = 0;
  for (const date of everyDay(1980, 1996)) {
    const map: PastLifeMap = pastLifeMap(date)!;
    for (const id of Object.keys(map) as SpotId[]) {
      const text = working(map[id]);
      if (text) { shown++; assert.equal(Number(text.match(/(\d+)\.$/)?.[1]), map[id].value, `${date} ${id} ${text}`); }
      assert.ok(whereFrom(id, map[id]).includes(CARD[map[id].value]));
    }
  }
  assert.ok(shown > 1000);
  const map = pastLifeMap("1991-07-19")!;
  assert.equal(whereFrom("past", map.past), "The center of your map and the last number of your karmic tail are added together. 11 + 10 is 21. 21 is The World in tarot.");
  assert.equal(whereFrom("you1", pastLifeMap("1990-07-25")!.you1), "This is the day of the month you were born. 2 + 5 is 7. 7 is The Chariot in tarot.");
});

test("every spot is named once and sits on a line or in a panel", () => {
  const onLines = LINE_ORDER.flatMap((l) => LINES[l].spots);
  assert.equal(new Set(onLines).size, onLines.length);
  assert.deepEqual([...onLines, "love", "meet", "money", "personal", "social", "spiritual"].sort(), Object.keys(SPOTS).sort());
});

test("the words are whole sentences, all different, and never frightening", () => {
  const sentences: string[] = [], titles: string[] = [];
  for (let n = 1; n <= 22; n++) {
    const w = NUMBER_WORDS[n];
    sentences.push(w.best, w.watch, w.tryThis, w.love, w.money, w.purpose);
    titles.push(w.title, w.lesson, w.aim);
  }
  for (const set of [PAST_WORDS, NOW_WORDS, LEARN_WORDS]) for (const w of Object.values(set)) { sentences.push(w.text); titles.push(w.title); }
  for (const w of Object.values(TAIL_WORDS)) { sentences.push(w.story, `One where ${w.line}.`); }
  for (const l of Object.values(LINES)) sentences.push(l.about);
  assert.equal(new Set(sentences).size, sentences.length, "a sentence is used twice");
  for (const s of sentences) assert.match(s, /^[A-Z].*[.]$/, s);
  for (const s of [...sentences, ...titles]) assert.doesNotMatch(s, /—|–|suicid|curse|punish|black magic|unborn|evil|\bsin\b|doom|plain words/i, s);
  for (const t of titles) assert.doesNotMatch(t, /\.$/, t);
});

test("the map stays clear of the registered star, and the method is named only where it is credited", () => {
  const map = readFileSync("src/components/numerology/PastLifeMap.tsx", "utf8"), page = readFileSync("src/components/numerology/PastLife.tsx", "utf8");
  assert.doesNotMatch(map, /<polygon|<rect|♥|\$<|heart"/);
  assert.equal(page.match(/destiny matrix/gi)?.length, 1);
  assert.match(page, /credited to Natalia Ladini/);
  assert.doesNotMatch(readFileSync("src/components/numerology/NumerologyReading.tsx", "utf8"), /destiny matrix/i);
});
