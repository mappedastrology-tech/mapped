import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync("src/app/api/horoscope/route.ts", "utf8");
test("horoscope prompt asks for meaning, not mechanics, and full-sentence headlines", () => {
  assert.match(src, /Say what today's sky means in everyday life, not what it is/);
  assert.match(src, /one short, complete sentence/);
  assert.doesNotMatch(src, /Like a wise friend reading the weather for your soul/);
  assert.doesNotMatch(src, /Make it emotional and poetic/);
});
