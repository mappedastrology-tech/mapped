/**
 * Lesson blocks are server-rendered, so their first order must be the same on
 * the server and in the browser. A Math.random() shuffle during render made
 * React throw away every lesson with a match block (hydration error #418,
 * caught by the e2e click-through on three lessons).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { seededShuffle } from "../src/lib/learn/seededShuffle";

test("seededShuffle gives the same order every time for the same seed", () => {
  const items = ["Hope", "Will", "Intuition", "Abundance", "Change", "Balance"];
  assert.deepEqual(seededShuffle(items, "Match each card"), seededShuffle(items, "Match each card"));
  assert.deepEqual([...seededShuffle(items, "x")].sort(), [...items].sort());
});

test("match and sort blocks never shuffle with Math.random during render", () => {
  for (const f of ["src/components/learn/blocks/MatchBlock.tsx", "src/components/learn/blocks/SortBlock.tsx"]) {
    const src = readFileSync(f, "utf8");
    assert.match(src, /useState<string\[\]>\(\(\) => seededShuffle\(/, `${f} should seed its first order`);
    assert.doesNotMatch(src, /useState[^\n]*\n?[^\n]*Math\.random/, `${f} shuffles randomly in a useState initializer`);
  }
});
