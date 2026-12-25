/** The card table look for lessons: what goes on the table, in what order, and that the games can be won. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { ALL_COURSES, courseLessons, getCourse, getLesson } from "../src/lib/learn/registry";
import { lessonScenes, readingGroups } from "../src/components/learn/LessonBlocks";
import { fanSpot } from "../src/components/learn/blocks/FlipBlock";
import { nameSum } from "../src/components/learn/blocks/NameBlock";

const LESSONS = ALL_COURSES.flatMap((c) => courseLessons(c).map((l) => ({ at: `${c.id}/${l.id}`, l })));

test("the new layout keeps every block of every lesson, in its written order", () => {
  for (const { at, l } of LESSONS) {
    const shown = lessonScenes(l.blocks).flatMap((s) => [...(s.play ? [s.play] : []), ...readingGroups(s.read).flat()]);
    assert.deepEqual(shown, l.blocks, at);
  }
});

test("every game can be won: no word or meaning belongs in two places", () => {
  for (const { at, l } of LESSONS) for (const b of l.blocks) {
    const items = b.kind === "sort" ? b.groups.flatMap((g) => g.items) : b.kind === "match" ? b.pairs.map((p) => p.match) : [];
    const places = b.kind === "sort" ? b.groups.map((g) => g.name) : b.kind === "match" ? b.pairs.map((p) => p.cue) : [];
    assert.equal(new Set(items).size, items.length, `${at}: a repeated item`);
    assert.equal(new Set(places).size, places.length, `${at}: a repeated place`);
    // One word is already in your hand, so nothing tells you to pick one up first.
    if (b.kind === "sort" || b.kind === "match") assert.doesNotMatch(b.instructions ?? "", /tap an? [\w ]+, then tap/i, at);
  }
});

test("the picked card stands in the middle of the screen and the fan stays on it", () => {
  for (const n of [3, 4, 6]) for (let sel = 0; sel < n; sel++) {
    const spots = Array.from({ length: n }, (_, i) => fanSpot(i, sel, n));
    assert.equal(spots[sel].size, 1);
    assert.ok(Math.abs(spots[sel].x) + 71 <= 160, `card ${sel} of ${n} fits a 320px screen`);
    for (let i = 1; i < n; i++) assert.ok(spots[i].x > spots[i - 1].x, "left to right, in order");
    // Every other card shows enough of itself to be tapped.
    for (let i = 1; i < n; i++) assert.ok(spots[i].x - spots[i - 1].x >= 20, `${n} cards, ${i}`);
  }
});

test("HAZEL adds up to six, one and seven", () => {
  assert.deepEqual(nameSum("HAZEL", "vowels"), { used: [false, true, false, true, false], value: 6, steps: ["1 + 5 = 6"] });
  assert.deepEqual(nameSum("HAZEL", "consonants").steps, ["8 + 8 + 3 = 19", "1 + 9 = 10", "1 + 0 = 1"]);
  assert.deepEqual(nameSum("HAZEL", "all").steps, ["8 + 1 + 8 + 5 + 3 = 25", "2 + 5 = 7"]);
  const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  let seen = 0;
  for (const { at, l } of LESSONS) for (const b of l.blocks) if (b.kind === "name") {
    seen++;
    for (const v of b.views) {
      const { value } = nameSum(b.name, v.letters);
      assert.ok(v.title.startsWith(words[value]), `${at}: "${v.title}" but the letters make ${value}`);
      assert.ok(existsSync(`public/images/learn/num-${value}.webp`));
    }
  }
  assert.equal(seen, 1);
});

test("cards laid out with a question exist and are described", () => {
  let n = 0;
  for (const { at, l } of LESSONS) for (const q of l.quiz) for (const c of q.cards ?? []) {
    n++;
    assert.ok(existsSync(`public${c.img}`), `${at} ${q.id}: ${c.img}`);
    assert.ok(c.alt.length > 5);
  }
  assert.ok(n >= 10);
  const sort = getLesson(getCourse("tarot-foundations")!, "l5-suits-elements")!.blocks.find((b) => b.kind === "sort");
  assert.ok(sort?.kind === "sort" && sort.groups.every((g) => g.img && existsSync(`public${g.img}`)));
});

test("text and its background are far enough apart, day and night", () => {
  const css = readFileSync("src/components/learn/lesson.css", "utf8");
  const block = (sel: string) => css.slice(css.indexOf(`\n${sel} {`)).split("}")[0];
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const look = (sel: string, page: string) => {
    const get = (t: string) => block(sel).match(new RegExp(`${t}: (#[0-9a-fA-F]{6})`))![1];
    for (const t of ["--lib-ink", "--lib-body", "--lib-muted", "--brass"]) for (const bg of [page, get("--lib-card")]) assert.ok(ratio(get(t), bg) >= 4.5, `${sel} ${t} on ${bg}: ${ratio(get(t), bg).toFixed(2)}`);
    assert.ok(ratio(get("--lt-right-ink"), get("--correct")) >= 4.5, `${sel} right answer`);
    assert.ok(ratio(get("--lib-cta-ink"), get("--lib-gold-cta")) >= 4.5, `${sel} button`);
  };
  look(".lt", "#ede6d6");
  look('[data-theme="dark"] .lt', "#14110e");
  for (const c of ["#f2efe6", "#ded6eb", "#c9bfdf", "#f0b49c", "#d5cae8"]) assert.ok(ratio(c, "#4a3d6e") >= 4.5, `${c} on the lightest sky: ${ratio(c, "#4a3d6e").toFixed(2)}`);
});
