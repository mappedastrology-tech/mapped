import { test } from "node:test";
import assert from "node:assert/strict";
import { artAlt } from "../src/lib/blog/artAlt";
import { calendarMonths } from "../src/lib/blog/daily";
import { checkDraft } from "../scripts/blog-check";

test("the calendar covers up to four months and steps aside past that", () => {
  assert.deepEqual(calendarMonths([{ from: "2027-01-10", to: "2027-04-01", name: "a" }]).map((x) => x.m), [1, 2, 3, 4]);
  assert.deepEqual(calendarMonths([{ from: "2027-12-20", to: "2028-01-05", name: "a" }]), [{ y: 2027, m: 12 }, { y: 2028, m: 1 }]);
  assert.deepEqual(calendarMonths([{ from: "2027-01-10", to: "2027-05-01", name: "a" }]), []);
  assert.deepEqual(calendarMonths([{ text: "Until February 8", name: "a" }]), []);
});

test("every picture says what it shows", () => {
  assert.equal(artAlt("/planets/mars.webp", "x"), "A painting of the planet Mars");
  assert.equal(artAlt("/moons/new-moon.webp", "x"), "A painting of the New Moon");
  assert.equal(artAlt("/rituals/a.webp", "Twelfth Night"), "A painting for Twelfth Night");
});

test("a daily draft has to be broken up and quotable", () => {
  const long = Array.from({ length: 60 }, () => "word").join(" ");
  const { fix } = checkDraft({ kind: "article", category: "daily", title: "t", dek: "d", answer: "a", explainer_sections: [{ heading: "Not a question", body: long }] }, new Set());
  for (const want of ["is not a question", "pinned links", "beside it", "60 words"]) assert.ok(fix.some((f) => f.includes(want)), want);
});
