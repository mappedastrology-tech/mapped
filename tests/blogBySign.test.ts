import { test } from "node:test";
import assert from "node:assert/strict";
import { houseOf, areaFor, readingOf, placedEvents } from "../src/lib/blog/bySign";
import { areaLines } from "../src/lib/weekAhead/write";
import { termLinker } from "../src/lib/blog/linkTerms";
import { skyEventsBetween, centralWhen } from "../src/lib/weekAhead/sky";
import { publishDue } from "../src/lib/blog/posts";
import { checkDraft, centralMidnight } from "../scripts/blog-check";

test("whole-sign houses count from the rising sign", () => {
  assert.equal(houseOf("Aries", "Capricorn"), 10);
  assert.equal(houseOf("Scorpio", "Cancer"), 9); // the Dec 21 draft called this one the 8th
  assert.equal(houseOf("Capricorn", "Cancer"), 7);
  assert.equal(houseOf("Leo", "Leo"), 1);
  assert.equal(areaFor("Pisces", "Virgo"), "partnership");
  assert.throws(() => houseOf("Leo", "Ophiuchus"));
});

test("January 2027's placed dates are the New Moon, Mars turning and the Full Moon", () => {
  const ev = skyEventsBetween(centralMidnight("2027-01-01"), centralMidnight("2027-02-01"));
  assert.deepEqual(placedEvents(ev).map((e) => `${centralWhen(e.at).day} ${e.label}`), [
    "Jan 7 New Moon in Capricorn", "Jan 10 Mars turns retrograde in Virgo", "Jan 22 Full Moon in Leo",
  ]);
  assert.match(areaLines(ev).split("\n")[0], /^- Aries: .*Full Moon in Leo = romance, fun and creative work/);
});

test("a reading can be the email's paragraph or the fuller monthly one", () => {
  assert.deepEqual(readingOf("Hello there."), { body: ["Hello there."] });
  assert.equal(readingOf({ line: "x", body: [] }), null);
  assert.deepEqual(readingOf({ line: "x", body: ["y"], days: [["2027-01-07", "z"], ["bad"]] }), { line: "x", body: ["y"], days: [["2027-01-07", "z"]] });
});

test("glossary words are linked once, the longer word first", () => {
  const link = termLinker([{ term: "Retrograde", slug: "retrograde" }, { term: "Mars retrograde", slug: "mars-retrograde" }, { term: "Square", slug: "square" }]);
  const out = link("Mars retrograde starts, and a retrograde slows a square deal. Another retrograde.") as unknown[];
  assert.equal(out.filter((x) => typeof x !== "string").length, 2);
  assert.equal(link("The next Mars retrograde is in 2029."), "The next Mars retrograde is in 2029.");
});

test("only approved posts whose time has come are published", async () => {
  const calls: unknown[][] = [];
  const q: Record<string, unknown> = {};
  for (const m of ["from", "update", "eq", "not", "lte"]) q[m] = (...a: unknown[]) => { calls.push([m, ...a]); return q; };
  q.select = async () => ({ data: [{ slug: "a", kind: "article" }], error: null });
  const r = await publishDue(q as never, new Date("2027-01-01T12:00:00Z"));
  assert.deepEqual(r, { published: ["a"] });
  assert.ok(calls.some((c) => c[0] === "not" && c[1] === "published_at" && c[3] === null), "a draft with no publish time is left alone");
  assert.ok(calls.some((c) => c[0] === "eq" && c[1] === "status" && c[2] === "draft"));
  assert.ok(calls.some((c) => c[0] === "lte" && c[2] === "2027-01-01T12:00:00.000Z"));
});

test("the checker catches a made-up event, a thin sign and a long dash", () => {
  const { fix } = checkDraft({ kind: "week-ahead", week_start: "2027-01-04", title: "T", dek: "d", answer: "a", signs: { Aries: "Short — line." },
    sections: [{ label: "Full Moon in Leo", heading: "x", body: "y" }], faq: [] }, new Set());
  assert.ok(fix.some((f) => f.startsWith("No such event")));
  assert.ok(fix.some((f) => f.startsWith("Aries is thin")));
  assert.ok(fix.some((f) => f.includes("long dash")));
  assert.ok(fix.some((f) => f.startsWith("Taurus has no reading")));
});
