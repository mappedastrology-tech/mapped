import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SAFETY_RESOURCES, AGE_RULE } from "../src/lib/ai/safetyResources";

test("the shared help lines carry the exact numbers", () => {
  assert.match(SAFETY_RESOURCES, /text START to 88788/);
  assert.match(SAFETY_RESOURCES, /1-800-799-7233/);
  assert.match(SAFETY_RESOURCES, /1-866-662-1235/);
  assert.match(SAFETY_RESOURCES, /Never name the NEDA helpline/);
  assert.match(SAFETY_RESOURCES, /findahelpline\.com/);
  assert.doesNotMatch(SAFETY_RESOURCES, /88771/);
});

test("the age rule says 18", () => {
  assert.match(AGE_RULE, /18 and over/);
});

for (const route of ["src/app/api/wizard/route.ts", "src/app/api/journal/reflect/route.ts"]) {
  test(`${route} uses the shared help lines and age rule`, () => {
    const src = readFileSync(route, "utf8");
    assert.match(src, /\$\{SAFETY_RESOURCES\}/);
    assert.match(src, /\$\{AGE_RULE\}/);
    assert.doesNotMatch(src, /The 988 Suicide & Crisis Lifeline is available 24\/7\. You can call or text 988\./);
  });
}
