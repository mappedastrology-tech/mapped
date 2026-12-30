/** Learn's trail and the Library's sections, Dec 29 2026. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { ALL_COURSES, DOMAINS, courseLessons } from "../src/lib/learn/registry";
import { LESSON_ART } from "../src/lib/learn/lessonArt";
import { ALL_REFERENCE, referenceByDomain } from "../src/lib/learn/reference";
import { entryArt, entryLabel, librarySections } from "../src/lib/learn/librarySections";
import { signsFromChart } from "../src/lib/learn/mySky";

const file = (src: string) => existsSync(`public${decodeURIComponent(src)}`);

test("every published lesson has a picture, and every picture is a real file", () => {
  for (const c of ALL_COURSES.filter((x) => x.status === "published")) {
    const art = LESSON_ART[c.id] ?? [];
    assert.equal(art.length, courseLessons(c).length, c.id);
    for (const a of art) assert.ok(file(a), `${c.id}: ${a}`);
    assert.equal(new Set(art).size, art.length, `${c.id} shows a picture twice`);
  }
});

test("every Library entry is in exactly one section, with a name and a unique button", () => {
  for (const d of DOMAINS) {
    const sections = librarySections(d.id);
    const ids = sections.flatMap((s) => s.entries.map((e) => e.id));
    assert.equal(ids.length, new Set(ids).size, `${d.id} repeats an entry`);
    assert.equal(ids.length, referenceByDomain(d.id).length, `${d.id} loses an entry`);
    assert.equal(new Set(sections.map((s) => s.id)).size, sections.length);
    assert.equal(new Set(sections.map((s) => s.chip)).size, sections.length);
    for (const s of sections) assert.ok(s.entries.length > 0 && s.title && s.chip, `${d.id} ${s.id}`);
  }
});

test("a picture section never leaves a blank picture", () => {
  for (const d of DOMAINS) for (const s of librarySections(d.id)) if (s.view !== "rows") for (const e of s.entries) assert.ok(entryArt(e), `${d.id}: ${e.name}`);
  for (const e of ALL_REFERENCE) { const a = entryArt(e); if (a) assert.ok(file(a), `${e.name}: ${a}`); }
});

test("sections go in the order you'd learn them", () => {
  const names = (d: "astrology" | "tarot" | "almanac", id: string) => librarySections(d).find((s) => s.id === id)!.entries.map((e) => e.name);
  assert.equal(names("astrology", "signs")[0], "Aries");
  assert.equal(names("astrology", "signs")[11], "Pisces");
  assert.deepEqual(names("astrology", "planets").slice(0, 3), ["Sun", "Moon", "Mercury"]);
  assert.equal(names("astrology", "planets").length, 10);
  assert.equal(names("astrology", "houses")[0], "First House");
  assert.equal(names("astrology", "houses")[11], "Twelfth House");
  assert.equal(names("tarot", "major")[0], "The Fool");
  assert.equal(names("tarot", "major")[21], "The World");
  assert.equal(names("tarot", "cups")[0], "Ace of Cups");
  assert.equal(names("tarot", "cups")[13], "King of Cups");
  assert.equal(names("almanac", "phases")[0], "New Moon");
});

test("labels read as words", () => {
  const n = referenceByDomain("numerology").find((e) => e.name.startsWith("1 —"))!;
  assert.equal(entryLabel(n), "1: The Leader");
  assert.equal(entryLabel(referenceByDomain("runes").find((e) => e.name.startsWith("Fehu"))!), "Fehu");
});

test("the Library's own row uses the chart, and skips a rising sign without a birth time", () => {
  assert.deepEqual(signsFromChart({ big_three: { sun: "Cancer", moon: "Leo", rising: "Lib" } }).map((s) => s.sign), ["Cancer", "Leo", "Libra"]);
  assert.deepEqual(signsFromChart({ big_three: { sun: "Cancer", moon: "Leo", rising: "Libra" }, unknown_time: true }).map((s) => s.role), ["Your Sun sign", "Your Moon sign"]);
  assert.deepEqual(signsFromChart(null), []);
});

test("nothing is marked as next until the record has loaded", () => {
  const s = readFileSync("src/components/learn/LearnPath.tsx", "utf8");
  assert.match(s, /!known \|\| certified \? -1/);
  assert.match(readFileSync("src/components/learn/LibraryHome.tsx", "utf8"), /known=\{loaded && !failed\}/);
});
