import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync("src/app/onboarding/page.tsx", "utf8");

test("the reveal cards use plain names, not astrologer terms", () => {
  for (const t of ["The planet steering your chart", "Your guiding light", "This year's planet"]) assert.ok(src.includes(t), t);
  assert.doesNotMatch(src, /title: "Your sect light"|title: "Lord of the year"|title: "Your chart ruler"/);
  assert.doesNotMatch(src, /&middot; house \{card\.house\}/);
});
