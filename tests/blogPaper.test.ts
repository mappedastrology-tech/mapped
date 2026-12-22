import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { GLOSSARY_GROUPS, groupOf, termArt, firstSentence, tornEdge, termLabel } from "../src/lib/blog/paper";

test("every glossary word sits in exactly one group", () => {
  const all = GLOSSARY_GROUPS.flatMap((g) => g.slugs);
  assert.equal(all.length, 45);
  assert.equal(new Set(all).size, all.length);
});

test("a word nobody listed falls into the group its category fits", () => {
  assert.equal(groupOf({ slug: "new-word", category: "timing" }), "sky");
  assert.equal(groupOf({ slug: "new-word", category: "signs-and-houses" }), "basics");
});

test("every picture the pages use exists", () => {
  for (const g of GLOSSARY_GROUPS) {
    for (const p of [g.art, g.accent, ...g.slugs.map((s) => termArt({ slug: s, category: "basics" }))]) {
      if (p) assert.ok(existsSync(`public${p}`), p);
    }
  }
});

test("the short note keeps only the answer's first sentence", () => {
  assert.equal(firstSentence("Your Sun sign is the sign the Sun was in. In astrology it stands for you."), "Your Sun sign is the sign the Sun was in.");
  assert.equal(firstSentence("One sentence only."), "One sentence only.");
});

test("the torn edge is the same on the server and in the browser", () => {
  assert.equal(tornEdge(7), tornEdge(7));
  assert.notEqual(tornEdge(7), tornEdge(8));
  assert.match(tornEdge(3), /^polygon\(/);
});

test("North Node keeps its capital N", () => {
  assert.equal(termLabel({ slug: "north-node", term: "North node" }), "North Node");
});
