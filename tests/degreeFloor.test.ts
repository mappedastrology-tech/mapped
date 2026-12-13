/**
 * Degrees inside a sign run 0–29. "Taurus 30°" came from rounding 29.6 up.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { degreeInSign, positionInSign } from "../src/lib/astro/degrees";
import { posToSign } from "../src/lib/astro/constants";
import { getMeanLilithData } from "../src/lib/astro/lilithClient";
import { formatDegreesMinutes } from "../src/lib/astro/vedic/ayanamsa";
import { navamsaOf } from "../src/lib/astro/vedic/varga";

test("degreeInSign truncates and never shows 30", () => {
  assert.equal(degreeInSign(29.6), 29);
  assert.equal(degreeInSign(29.999), 29);
  assert.equal(degreeInSign(30), 29, "a value rounded up to 30.00 upstream still reads 29");
  assert.equal(degreeInSign(0), 0);
  assert.equal(degreeInSign(0.99), 0);
  assert.equal(degreeInSign(14.5), 14);
  assert.equal(degreeInSign(Number.NaN), 0);
});

test("positions in a sign stay below 30 everywhere they are computed", () => {
  for (let lon = 0; lon < 360; lon += 0.0037) {
    assert.ok(positionInSign(lon) < 30);
    assert.ok(posToSign(lon).position < 30);
    assert.ok(navamsaOf(lon).position < 30);
  }
  assert.ok(positionInSign(59.9999) < 30);
  assert.equal(positionInSign(60), 0);
});

test("the Lilith fallback never lands on 30° or a 13th sign", () => {
  const start = Date.UTC(1950, 0, 1);
  for (let i = 0; i < 4000; i++) {
    const l = getMeanLilithData(new Date(start + i * 9.13 * 86400000).toISOString().slice(0, 10), "07:41");
    assert.ok(l.sign, "has a sign");
    assert.ok(l.position >= 0 && l.position < 30, String(l.position));
  }
});

test("degrees-and-minutes never rounds up into the next sign", () => {
  assert.equal(formatDegreesMinutes(29.999), "29°59'");
  assert.equal(formatDegreesMinutes(12.5), "12°30'");
});

test("no screen formats a sign degree with toFixed(0)", () => {
  for (const f of [
    "src/app/(tabs)/you/page.tsx", "src/components/PlacementAccordion.tsx", "src/components/ChartInsightsPanel.tsx",
    "src/app/chart/result/page.tsx", "src/app/(tabs)/maps/page.tsx",
  ]) {
    const src = readFileSync(f, "utf8");
    assert.ok(!/position\??\.toFixed\(0\)/.test(src), `${f} rounds a sign degree`);
  }
  assert.match(readFileSync("src/app/(tabs)/home/page.tsx", "utf8"), /degreeInSign\(currentMoonSign\.degree\)/);
});
