/**
 * The Learn courses must teach what the app actually does. Each check here
 * pins a lesson to the code it describes, so the two can't drift apart again:
 *
 *  - sign rulers use the one convention (lib/rulerships.ts rulerLabel)
 *  - the orbs a lesson states are the orbs the chart calculates with
 *  - the Celtic Cross positions are numbered the way the tarot reading deals them
 *  - every worked numerology example matches lib/numerology.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { getCourse, courseLessons } from "@/lib/learn/registry";
import { astrologyReference } from "@/lib/learn/reference/astrology";
import type { Lesson, LessonBlock } from "@/lib/learn/types";
import { rulerLabel } from "@/lib/rulerships";
import { ASPECTS } from "@/lib/astro/constants";
import { SPREADS } from "@/lib/tarot";
import { computeNumerology, reduceNumber } from "@/lib/numerology";

function lesson(courseId: string, lessonId: string): Lesson {
  const course = getCourse(courseId);
  assert.ok(course, courseId);
  const l = courseLessons(course!).find((x) => x.id === lessonId);
  assert.ok(l, `${courseId}/${lessonId}`);
  return l!;
}

function tables(l: Lesson) {
  return l.blocks.filter((b): b is Extract<LessonBlock, { kind: "table" }> => b.kind === "table");
}

function allText(l: Lesson): string {
  return l.blocks.map((b) => ("text" in b ? b.text : "")).join("\n");
}

test("sign rulers in the Foundations table and the reference follow rulerLabel", () => {
  const table = tables(lesson("astrology-foundations", "l4-the-twelve-signs")).find((t) => t.headers.includes("Ruler"))!;
  for (const [sign, , , ruler] of table.rows) assert.equal(ruler, rulerLabel(sign), `Foundations table: ${sign}`);

  for (const e of astrologyReference.filter((x) => x.category === "Zodiac sign")) {
    const ruler = e.fields.find((f) => f.label === "Ruling planet")!.value;
    assert.equal(ruler, rulerLabel(e.name), `reference: ${e.name}`);
  }
});

test("the Intermediate chart-ruler table names rulers the same way (modern first)", () => {
  const table = tables(lesson("astrology-intermediate", "l1-chart-ruler")).find((t) => t.headers.includes("Chart ruler"))!;
  assert.ok(table, "chart ruler table");
  for (const [signs, ruler] of table.rows) {
    for (const sign of signs.split(" / ")) assert.equal(ruler, rulerLabel(sign), `Intermediate table: ${sign}`);
  }
});

test("the aspects lesson states the orbs the chart calculates with", () => {
  const text = allText(lesson("astrology-foundations", "l9-the-aspects"));
  const orb = (name: string) => ASPECTS.find(([n]) => n === name)![2];
  assert.match(text, new RegExp(`${orb("conjunction")}° for conjunctions and oppositions`));
  assert.equal(orb("conjunction"), orb("opposition"));
  assert.match(text, new RegExp(`${orb("trine")}° for trines and squares`));
  assert.equal(orb("trine"), orb("square"));
  assert.match(text, new RegExp(`${orb("sextile")}° for sextiles`));
});

test("the Celtic Cross lesson numbers the positions the way the app deals them", () => {
  const app = SPREADS.find((s) => s.id === "celtic-cross")!.positions.map((p) => p.name.toLowerCase());
  const table = tables(lesson("tarot-foundations", "l10-spreads")).find((t) => t.headers.includes("Position"))!;
  const expect: [string, RegExp][] = [
    ["1", /present/], ["2", /challenge/], ["3", /root/], ["4", /recent past/], ["5", /crown/], ["6", /near future/],
  ];
  for (const [num, appPattern] of expect) {
    const row = table.rows.find((r) => r[0] === num)!;
    assert.match(app[Number(num) - 1], appPattern, `app position ${num}`);
    const lessonName = row[1].toLowerCase();
    const same =
      (num === "1" && /heart/.test(lessonName)) ||
      (num === "2" && /cross/.test(lessonName)) ||
      (num === "3" && /foundation|root/.test(lessonName)) ||
      (num === "4" && /recent past/.test(lessonName)) ||
      (num === "5" && /crown/.test(lessonName)) ||
      (num === "6" && /near future/.test(lessonName));
    assert.ok(same, `lesson position ${num} is "${row[1]}", app deals "${app[Number(num) - 1]}"`);
  }
});

test("numerology worked examples match the app's calculation", () => {
  // Life Path examples in the lesson.
  assert.equal(computeNumerology("Ann", "1990-07-23")!.lifePath.value, 4);
  assert.equal(computeNumerology("Ann", "1988-11-04")!.lifePath.value, 5);

  // Personal Year examples (born 15 March).
  assert.equal(computeNumerology("Ann", "1990-03-15", { now: new Date(2026, 5, 1) })!.personalYear, 1);
  assert.equal(computeNumerology("Ann", "1990-03-15", { now: new Date(2027, 5, 1) })!.personalYear, 2);

  // The Life Path recall question keeps the master number, as the lesson teaches and the app does.
  const q = lesson("numerology-foundations", "l3-life-path").quiz.find((x) => x.id === "q5")!;
  assert.equal(q.answer, String(reduceNumber(3 + 7 + 1, true).value));
});
