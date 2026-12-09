import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const tier = readFileSync("src/lib/tier.ts", "utf8");
const alm = readFileSync("src/app/(tabs)/almanac/AlmanacPageContent.tsx", "utf8");
test("the paywall doesn't sell astrologer terms", () => {
  for (const t of ["Almuten Figuris", "Antiscia Contacts", "Full ZR Timeline", "Triplicity Lords", "Arabic Lots", "Profection Detail"]) assert.ok(!tier.includes(`label: "${t}"`), t);
});
test("the almanac says quiet Moon, not V/C, and drops the reversal line", () => {
  assert.doesNotMatch(alm, />\s*V\/C\s*</);
  assert.doesNotMatch(alm, /feelings are data, not noise/);
  assert.doesNotMatch(alm, /ruling the day/);
});
