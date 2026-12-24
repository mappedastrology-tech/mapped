import { test } from "node:test";
import assert from "node:assert/strict";
import { moonGlyphPath } from "../src/lib/moonGlyphPath";

/**
 * Reads the two arcs of a glyph path and works out, along the middle row of
 * the 22×22 box, where the lit part starts and ends. In SVG's y-down box a
 * sweep flag of 1 runs clockwise on screen, so the rim from the top goes
 * right with 1 and left with 0, and the terminator from the bottom back to
 * the top goes through the right with 0 and through the left with 1.
 */
function litSpan(path: string): { side: "right" | "left"; from: number; to: number } {
  const m = path.match(/^M11 1 A 10 10 0 0 ([01]) 11 21 A ([\d.]+) 10 0 0 ([01]) 11 1 Z$/);
  assert.ok(m, `unexpected path ${path}`);
  const rimSweep = Number(m[1]);
  const rx = Number(m[2]);
  const termSweep = Number(m[3]);
  const side = rimSweep === 1 ? "right" : "left";
  const termX = termSweep === 0 ? 11 + rx : 11 - rx;
  return side === "right" ? { side, from: termX, to: 21 } : { side, from: 1, to: termX };
}

for (const pct of [5, 25, 50, 75, 95]) {
  for (const waning of [false, true]) {
    test(`moon glyph at ${pct}% lit, ${waning ? "waning" : "waxing"}, draws that much light on the correct side`, () => {
      const path = moonGlyphPath(pct, waning);
      assert.ok(path);
      const span = litSpan(path);
      assert.equal(span.side, waning ? "left" : "right");
      const litShare = (span.to - span.from) / 20;
      assert.ok(Math.abs(litShare - pct / 100) < 0.01, `lit share ${litShare} for ${pct}%`);
    });
  }
}

test("moon glyph draws nothing for a dark Moon and the whole disk for a full one", () => {
  assert.equal(moonGlyphPath(0, false), null);
  assert.equal(moonGlyphPath(1, true), null);
  assert.equal(moonGlyphPath(99, false), null);
  assert.equal(moonGlyphPath(100, true), null);
});

test("a nearly full Moon draws as nearly full, not as a sliver", () => {
  const nearlyFull = litSpan(moonGlyphPath(95, false)!);
  const sliver = litSpan(moonGlyphPath(5, false)!);
  assert.ok(nearlyFull.to - nearlyFull.from > 18);
  assert.ok(sliver.to - sliver.from < 2);
});

test("the Almanac's Moon drawing uses the shared path", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/app/(tabs)/almanac/AlmanacPageContent.tsx", import.meta.url), "utf8");
  assert.match(src, /moonGlyphPath\(illum, waning\)/);
  assert.doesNotMatch(src, /const sweep = k < 0\.5/);
});
