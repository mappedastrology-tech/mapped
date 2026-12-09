import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync("src/app/api/dolly/route.ts", "utf8");

test("eating disorder resource is the Alliance, and NEDA's closed line is ruled out", () => {
  assert.match(src, /National Alliance for Eating Disorders helpline, 1-866-662-1235/);
  assert.match(src, /never name the NEDA helpline/);
});

test("non-English crisis replies lead with local help, not 988", () => {
  assert.match(src, /lead with their local emergency number and findahelpline\.com first/);
});

test("no health forecasts and no narrowing of timing under pressure", () => {
  assert.match(src, /Never forecast someone's physical health from their chart or transits/);
  assert.match(src, /don't narrow it, even "if I had to bet"/);
});
