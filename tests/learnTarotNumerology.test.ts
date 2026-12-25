/** The rewritten topics: the final tests explain themselves, the answers aren't given away by length, and the examples add up. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { getCourse, getLesson, courseLessons } from "../src/lib/learn/registry";
import { plainNote } from "../src/lib/learn/answerNotes";
import { computeNumerology, pythagoreanValue, reduceNumber } from "../src/lib/numerology";
import { SPREADS } from "../src/lib/tarot";
import { seededShuffle } from "../src/lib/learn/seededShuffle";
import type { Course, LessonBlock } from "../src/lib/learn/types";

const TAROT = getCourse("tarot-foundations")!;
const NUM = getCourse("numerology-foundations")!;
/** Every topic whose questions have been rewritten so far. */
const DONE = [TAROT, NUM, ...["crystals", "chakras", "herbalism", "essential-oils", "almanac", "meditation", "dreams", "runes"].map((d) => getCourse(`${d}-foundations`)!)];
const blocks = (c: Course, id: string) => getLesson(c, id)!.blocks;
const text = (c: Course, id: string) => JSON.stringify(blocks(c, id));
const of = <K extends LessonBlock["kind"]>(c: Course, id: string, kind: K) =>
  blocks(c, id).filter((b): b is Extract<LessonBlock, { kind: K }> => b.kind === kind);
const sum = (letters: string) => [...letters].reduce((n, l) => n + pythagoreanValue(l), 0);

test("every final-test answer says why, and names the lesson that teaches it", () => {
  for (const c of DONE) {
    for (const q of c.finalTest!) {
      const where = `${c.id} ${q.id}`;
      assert.ok(q.lessonId && getLesson(c, q.lessonId), `${where} names a real lesson`);
      const notes = q.options.map((o) => plainNote(o.explanation));
      for (const [i, n] of notes.entries()) {
        assert.ok(n.length >= 12, `${where} / ${q.options[i].text} has no reason`);
        assert.match(n, /[.?!]$/, `${where}: "${n}" is a whole sentence`);
        assert.doesNotMatch(n, /—|^(correct|yes|right|exactly)\b/i, `${where}: "${n}"`);
      }
      assert.equal(new Set(notes).size, notes.length, `${where}: each answer has its own reason`);
    }
    const asked = new Set(c.finalTest!.map((q) => q.lessonId));
    for (const l of courseLessons(c)) assert.ok(asked.has(l.id), `${c.id}: no final-test question on ${l.id}`);
  }
});

test("you can't pass by picking the longest answer", () => {
  const astrology = ["foundations", "intermediate", "advanced"].map((l) => getCourse(`astrology-${l}`)!);
  for (const c of [...astrology, ...DONE]) {
    const mcqs = [...courseLessons(c).flatMap((l) => l.quiz.map((q) => ({ q, at: l.id }))), ...c.finalTest!.map((q) => ({ q, at: "final" }))].filter(({ q }) => q.type === "mcq");
    let longest = 0;
    for (const { q, at } of mcqs) {
      const right = q.options.find((o) => o.correct)!.text.length;
      const wrong = Math.max(...q.options.filter((o) => !o.correct).map((o) => o.text.length));
      if (right > wrong) longest++;
      assert.ok(right <= wrong + 8, `${c.id} ${at} ${q.id}: the right answer sticks out (${right} against ${wrong})`);
    }
    assert.ok(longest / mcqs.length <= 0.4, `${c.id}: right answer is the longest in ${longest} of ${mcqs.length}`);
  }
});

test("the card lessons show the cards, and every picture exists", () => {
  for (const id of ["l4-major-arcana", "l5-suits-elements", "l6-minor-pips", "l8-court-cards", "l9-reversals", "l10-spreads"]) {
    const flips = of(TAROT, id, "flip");
    assert.ok(flips.length, `${id} has cards to turn over`);
    assert.ok(of(TAROT, id, "match").length + of(TAROT, id, "sort").length, `${id} has something to do`);
    for (const f of flips) for (const card of f.cards) {
      assert.ok(existsSync(`public${card.img}`), card.img);
      assert.ok(card.caption, `${id}: ${card.name} says what it means`);
    }
    for (const m of of(TAROT, id, "match")) for (const p of m.pairs) assert.ok(existsSync(`public${p.img}`), p.img);
  }
});

test("each picture is the card it says it is", () => {
  const RANK: Record<string, number> = { Ace: 1, Two: 2, Three: 3, Five: 5, Six: 6, Eight: 8, Nine: 9, Ten: 10, Page: 11, Knight: 12, Queen: 13, King: 14 };
  const MAJOR: Record<string, number> = { "The Hermit": 9, "The Star": 17 };
  let checked = 0;
  for (const id of ["l6-minor-pips", "l8-court-cards", "l9-reversals", "l10-spreads"]) {
    const shown = [...of(TAROT, id, "flip").flatMap((f) => f.cards.map((c) => [c.name, c.img])), ...of(TAROT, id, "match").flatMap((m) => m.pairs.map((p) => [p.cue, p.img!]))];
    for (const [name, img] of shown) {
      const minor = name.match(/(\w+) of (\w+)/);
      const major = Object.keys(MAJOR).find((m) => name.includes(m));
      assert.equal(img, minor ? `/images/tarot/${minor[2].toLowerCase()}-${RANK[minor[1]]}.webp` : `/images/tarot/major-${MAJOR[major!]}.webp`, name);
      checked++;
    }
  }
  assert.ok(checked >= 28);
});

test("only the reversals lesson turns cards upside down, and it turns all of them", () => {
  for (const l of courseLessons(TAROT)) for (const f of of(TAROT, l.id, "flip"))
    for (const c of f.cards) assert.equal(!!c.reversed, l.id === "l9-reversals", `${l.id}: ${c.name}`);
});

test("Tarot teaches the suits before it asks you to sort them", () => {
  const kinds = blocks(TAROT, "l5-suits-elements").map((b) => b.kind);
  assert.ok(kinds.indexOf("table") < kinds.indexOf("sort"));
});

test("Numerology teaches the letter chart before the numbers that need it", () => {
  const ids = courseLessons(NUM).map((l) => l.id);
  assert.ok(ids.indexOf("l3-life-path") < ids.indexOf("l5-letter-chart"));
  assert.equal(ids.indexOf("l5-letter-chart") + 1, ids.indexOf("l4-name-numbers"));
  // The ids are what saved progress is stored under, so moving a lesson must not rename it.
  assert.deepEqual([...ids].sort(), ["l1-what-numerology-is", "l10-personal-year", "l11-compatibility", "l12-cycles", "l2-numbers-meanings", "l3-life-path", "l4-name-numbers", "l5-letter-chart", "l6-master-numbers", "l7-pythagorean", "l8-chaldean", "l9-systems-compared"]);
  assert.doesNotMatch(text(NUM, "l5-letter-chart"), /Soul Urge|Expression/);
  assert.doesNotMatch(text(NUM, "l4-name-numbers"), /next lesson/i);
});

test("the roadmap lists the lessons in the order they're taught", () => {
  for (const c of [TAROT, NUM]) assert.deepEqual(c.outline.map((m) => m.lessons), c.modules!.map((m) => m.lessons.map((l) => l.title)));
});

test("the chart is shown once, in its own lesson", () => {
  const shows = courseLessons(NUM).filter((l) => l.blocks.some((b) => b.kind === "table" && b.rows[0]?.[0] === "A"));
  assert.deepEqual(shows.map((l) => l.id), ["l5-letter-chart"]);
});

test("the letter game matches the app's own chart", () => {
  for (const g of of(NUM, "l5-letter-chart", "sort")[0].groups) for (const l of g.items) assert.equal(pythagoreanValue(l), Number(g.name.replace("Worth ", "")), l);
});

test("the practice names come out the way the app works them out", () => {
  const core = (name: string) => { const p = computeNumerology(name, "1990-03-15")!; return [p.expression.value, p.soulUrge.value, p.personality.value]; };
  assert.deepEqual(core("Hazel"), [7, 6, 1]);
  assert.deepEqual(core("June Mae Holt"), [7, 2, 5]);
  assert.equal(reduceNumber(sum("LEO"), true).value, 5);
  assert.equal(sum("ANN"), 11);
  for (const p of of(NUM, "l7-pythagorean", "match")[0].pairs) assert.equal(sum(p.cue), parseInt(p.match, 10), p.cue);
  assert.equal(sum("UEAEO"), 20);
  assert.equal(sum("JNMHLT"), 23);
  assert.equal(getLesson(NUM, "l7-pythagorean")!.quiz.find((q) => q.id === "q5")!.answer, String(reduceNumber(sum("MAE"), true).value));
});

test("no matching game lists its answers in the same order as its cards", () => {
  for (const c of [TAROT, NUM]) for (const l of courseLessons(c)) for (const m of of(c, l.id, "match")) {
    const inOrder = m.pairs.map((p) => p.match);
    assert.notDeepEqual(seededShuffle(inOrder, m.prompt), inOrder, `${l.id}: ${m.prompt}`);
  }
});

test("the ethics lesson and the Relationship spread agree about cards that stand for someone else", () => {
  const lesson = courseLessons(getCourse("tarot-foundations")!).find((l) => l.id === "l12-ethics")!;
  const words = JSON.stringify(lesson);
  const spread = SPREADS.find((s) => s.id === "relationship")!;
  for (const name of ["Them", "Their Challenge"]) {
    assert.ok(spread.positions.some((p) => p.name === name), `the spread still has a card called ${name}`);
    assert.ok(words.includes(`called ${name}`), `the lesson explains the card called ${name}`);
  }
  assert.doesNotMatch(words, /third part|isn't present|aren't there/i, "the lesson doesn't rule out a spread the app offers");
});
