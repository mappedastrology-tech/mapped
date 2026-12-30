/** Astrology's final tests explain every answer, and Intermediate doesn't repeat Foundations. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { getCourse, getLesson, courseLessons } from "../src/lib/learn/registry";
import { plainNote } from "../src/lib/learn/answerNotes";

const COURSES = ["astrology-foundations", "astrology-intermediate", "astrology-advanced"].map((id) => getCourse(id)!);
const INTERMEDIATE = getCourse("astrology-intermediate")!;
const REWORKED = ["l2-dignities", "l3-retrogrades", "l4-nodes", "l8-shapes", "l9-stelliums"].map((id) => getLesson(INTERMEDIATE, id)!);

test("every final-test answer says why, and names the lesson that teaches it", () => {
  for (const c of COURSES) for (const q of c.finalTest!) {
    const where = `${c.id} ${q.id}`;
    assert.ok(q.lessonId && getLesson(c, q.lessonId), `${where} names a real lesson`);
    const notes = q.options.map((o) => plainNote(o.explanation));
    for (const [i, n] of notes.entries()) {
      assert.ok(n.length >= 15, `${where} / ${q.options[i].text} has no reason`);
      assert.match(n, /[.?!]$/, `${where}: "${n}" is a whole sentence`);
      assert.doesNotMatch(n, /—|^(correct|yes|right|exactly)\b/i, `${where}: "${n}"`);
    }
    assert.equal(new Set(notes).size, notes.length, `${where}: each answer has its own reason`);
  }
});

test("every lesson in the three courses is still covered by its final test", () => {
  for (const c of COURSES) {
    const asked = new Set(c.finalTest!.map((q) => q.lessonId));
    for (const l of courseLessons(c)) assert.ok(asked.has(l.id), `${c.id}: no final-test question on ${l.id}`);
  }
});

test("the five reworked Intermediate lessons have something to do and a note on every answer", () => {
  for (const l of REWORKED) {
    assert.ok(l.blocks.some((b) => b.kind === "sort" || b.kind === "match"), `${l.id} is hands-on`);
    for (const q of l.quiz) {
      if (q.type === "recall") assert.ok(q.explanation, `${l.id} ${q.id}`);
      for (const o of q.options) assert.ok(o.explanation, `${l.id} ${q.id} / ${o.text}`);
    }
    assert.doesNotMatch(JSON.stringify([l.title, l.blocks, l.quiz]), /—/, `${l.id} has no long dashes`);
  }
});

test("they don't ask what Foundations already asked", () => {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const beginner = new Set(courseLessons(COURSES[0]).flatMap((l) => l.quiz.map((q) => norm(q.prompt))).concat(COURSES[0].finalTest!.map((q) => norm(q.prompt))));
  for (const l of REWORKED) for (const q of l.quiz) assert.ok(!beginner.has(norm(q.prompt)), `${l.id}: "${q.prompt}"`);
});

test("the dignity table and its sorting game agree", () => {
  const l = REWORKED[0];
  const table = l.blocks.find((b) => b.kind === "table")!;
  const sort = l.blocks.find((b) => b.kind === "sort")!;
  assert.ok(table.kind === "table" && sort.kind === "sort");
  const col: Record<string, number> = { Home: 1, Detriment: 2, Exaltation: 3, Fall: 4 };
  const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
  const across = (s: string) => SIGNS[(SIGNS.indexOf(s) + 6) % 12];
  for (const r of table.rows) {
    assert.deepEqual(r[1].split(" & ").map(across), r[2].split(" & "), `${r[0]} detriment is across from home`);
    assert.equal(across(r[3]), r[4], `${r[0]} fall is across from exaltation`);
  }
  for (const g of sort.groups) for (const item of g.items) {
    const [planet, sign] = item.split(" in ");
    const row = table.rows.find((r) => r[0] === planet)!;
    for (const [name, i] of Object.entries(col)) assert.equal(row[i].split(" & ").includes(sign), name === g.name, `${item} is ${name}`);
  }
});

test("pictures in the shapes game exist and are described for screen readers", () => {
  const match = REWORKED[3].blocks.find((b) => b.kind === "match")!;
  assert.ok(match.kind === "match");
  for (const p of match.pairs) {
    assert.ok(existsSync(`public${p.img}`), p.img);
    assert.ok(p.alt && !p.alt.toLowerCase().includes(p.match.toLowerCase()), `${p.cue} is described without giving the answer`);
    assert.equal((readFileSync(`public${p.img}`, "utf8").match(/r="6"/g) ?? []).length, 10, `${p.cue} shows ten planets`);
  }
});
