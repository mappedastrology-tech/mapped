/** The missing-hour lesson: its sky, the learner's own chart, and the corrected facts. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import "./helpers/supabaseEnv";
import { clockLabel, degreesApart, risingDegree, signIndex, sunHeight, sunInEast, wheelPoint } from "../src/lib/learn/skyClock";
import { skyFromChart } from "../src/lib/learn/mySky";
import { courseLessons, getCourse, getLesson } from "../src/lib/learn/registry";
import { isRecallCorrect } from "../src/lib/learn/quiz";

const ODETTE = 342;
const LAT = 29.3;
const lessonText = (course: string) => JSON.stringify(getCourse(course));

test("at sunrise the sun is on the rising edge, and two hours later the next sign is", () => {
  const dawn = risingDegree(6.25, ODETTE, LAT);
  assert.ok(degreesApart(dawn, ODETTE) < 1);
  assert.equal(signIndex(dawn), 11, "Pisces");
  assert.equal(signIndex(risingDegree(8.25, ODETTE, LAT)), 0, "Aries");
});

test("every sign rises once a day, in order", () => {
  const seen: number[] = [];
  for (let h = 0; h < 24; h += 0.1) {
    const s = signIndex(risingDegree(h, 230, 30));
    if (seen[seen.length - 1] !== s) seen.push(s);
  }
  if (seen[0] === seen[seen.length - 1]) seen.pop();
  assert.equal(seen.length, 12);
  seen.forEach((s, i) => assert.equal(s, (seen[0] + i) % 12));
});

test("the sun is high at noon, down at midnight, and in the east in the morning", () => {
  const at = (h: number) => risingDegree(h, ODETTE, LAT);
  assert.ok(sunHeight(at(12), ODETTE) > 0.9);
  assert.ok(sunHeight(at(0), ODETTE) < -0.9);
  assert.ok(sunHeight(at(9), ODETTE) > 0 && sunInEast(at(9), ODETTE));
  assert.ok(sunHeight(at(16), ODETTE) > 0 && !sunInEast(at(16), ODETTE));
});

test("the wheel starts at the left and runs counterclockwise", () => {
  const p = (deg: number) => wheelPoint(deg, 0, 100, 0);
  assert.ok(Math.abs(p(0).x + 100) < 1e-9);
  assert.ok(p(30).y > 0, "the first house is below the ground");
  assert.ok(p(270).y < -99, "the tenth house is at the top");
});

test("clock labels", () => {
  assert.deepEqual([0, 6.25, 12, 23.75, 24, -1].map(clockLabel), ["12:00 AM", "6:15 AM", "12:00 PM", "11:45 PM", "12:00 AM", "11:00 PM"]);
});

test("the learner's own sky: full chart, no birth time, signs only, nothing saved", () => {
  const planets = [{ name: "Sun", absPosition: 230 }];
  assert.deepEqual(skyFromChart({ big_three: { sun: "Sco", rising: "Ari" }, planets }), { sun: 230, rising: 0 });
  assert.deepEqual(skyFromChart({ big_three: { sun: "Sco", rising: "Ari" }, planets, unknown_time: true }), { sun: 230, rising: null });
  assert.deepEqual(skyFromChart({ big_three: { sun: "Scorpio", rising: "" } }), { sun: 225, rising: null });
  assert.equal(skyFromChart({ big_three: null, planets: null }), null);
  assert.equal(skyFromChart(null), null);
});

test("the chart diagram counts its houses counterclockwise from the left", () => {
  const svg = readFileSync("public/images/learn/chart-wheel-diagram.svg", "utf8");
  const at = new Map([...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>(\d+)</g)].map((m) => [Number(m[3]), { x: Number(m[1]), y: Number(m[2]) }]));
  assert.equal(at.size, 12);
  assert.ok(at.get(1)!.x < 80 && at.get(1)!.y > 120, "house 1 is at the left, just below the horizon");
  assert.ok(at.get(4)!.y > 170 && at.get(4)!.x > 120, "house 4 follows on from the bottom");
  assert.ok(at.get(10)!.y < 75 && at.get(10)!.x < 120, "house 10 follows on from the top");
});

test("the case has its art, and what it teaches answers the quiz", () => {
  const lesson = getLesson(getCourse("astrology-foundations")!, "l2-the-birth-chart")!;
  const block = lesson.blocks[0];
  assert.ok(block.kind === "case" && block.teaches.length >= 4);
  const source = readFileSync("src/components/learn/blocks/CaseBlock.tsx", "utf8") + readFileSync("src/components/learn/blocks/SkyWheel.tsx", "utf8");
  const art = [...source.matchAll(/art: "([a-z]+)"/g)].map((m) => m[1]).concat("sun", "cabinet", "drawer", "moon-0", "moon-1", "moon-2", "moon-3", "moon-4");
  for (const name of art) assert.ok(existsSync(`public/images/learn/case/${name}.webp`), name);
  const text = JSON.stringify(lesson.blocks);
  for (const word of ["Ascendant", "Midheaven", "exact time", "houses"]) assert.ok(text.includes(word), word);
});

test("typed answers the lessons teach are accepted", () => {
  const ask = (course: string, starts: string, answer: string) => {
    const q = courseLessons(getCourse(course)!).flatMap((l) => l.quiz).find((x) => x.type === "recall" && x.prompt.includes(starts))!;
    assert.ok(q, starts);
    return isRecallCorrect(q, answer);
  };
  for (const a of ["earth", "Earth element", "the earth"]) assert.ok(ask("tarot-foundations", "element do Pentacles", a), a);
  for (const a of ["11", "2", "eleven"]) assert.ok(ask("numerology-foundations", "name ANN", a), a);
  for (const a of ["pennyroyal", "mugwort", "wormwood", "black cohosh", "rue"]) assert.ok(ask("herbalism-foundations", "dangerously toxic", a), a);
});

test("the wrong facts are gone and the safety notes are in", () => {
  assert.ok(!lessonText("tarot-foundations").includes("Afro-Caribbean"));
  assert.ok(!lessonText("crystals-foundations").includes("icicle"));
  assert.ok(!/ground lapis lazuli into eyeshadow/.test(lessonText("crystals-foundations")));
  assert.ok(!/coined it in the 1920s/.test(lessonText("essential-oils-foundations")));
  assert.match(lessonText("crystals-foundations"), /focus sunlight like a magnifying glass/);
  assert.match(lessonText("essential-oils-foundations"), /Not straight into the bath/);
  assert.match(lessonText("herbalism-foundations"), /Before you try ashwagandha/);
  assert.match(lessonText("herbalism-foundations"), /Cook elderberries first/);
  assert.match(lessonText("herbalism-foundations"), /call or text 988/);
});
