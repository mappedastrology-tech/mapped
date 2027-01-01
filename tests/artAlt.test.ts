import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { artAlt } from "../src/lib/blog/artAlt";
import { HOLIDAYS, LESSON_TOPICS, holidayArt } from "../src/lib/blog/guides";

test("the top picture of every kind of post has its own words", () => {
  const words = [...readFileSync("src/lib/blog/wordArt.ts", "utf8").matchAll(/"(\/[a-z0-9/._-]+\.webp)"/g)].map((m) => m[1]);
  assert.ok(words.length > 20);
  const all = [...words, ...LESSON_TOPICS.map((t) => t.art), ...HOLIDAYS.map((h) => holidayArt(h).hero), "/rituals/pp-long-night.webp"];
  for (const src of all) assert.ok(!artAlt(src, "x").startsWith("A painting for"), src);
});
