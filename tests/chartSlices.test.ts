/** The birth chart wheel: every planet in its own slice, at its true degree, the right way up. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Module from "node:module";
import { calculateChart } from "../src/lib/astro/calculateChart";
import { mod360, packSlice, polar, slicesOf, sliceIndexOf, spanDeg, spreadBodies, turnDeg, openMiddle, type WheelBody } from "../src/lib/chartWheel/geometry";
import { aboutThem, HOUSE_TITLE, HOUSE_WORD, planetReading, houseReading } from "../src/lib/chartWheel/words";

// Styles don't matter here, and node can't load a .css file.
(Module as unknown as { _extensions: Record<string, () => void> })._extensions[".css"] = () => {};

const PLACES = [
  { latitude: 29.7604, longitude: -95.3698, timezone: "America/Chicago" },
  { latitude: 59.33, longitude: 18.07, timezone: "Europe/Stockholm" },
  { latitude: -33.87, longitude: 151.21, timezone: "Australia/Sydney" },
];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const charts: any[] = Array.from({ length: 90 }, (_, i) => calculateChart({
  name: "Test", birthDate: `${1935 + ((i * 7) % 85)}-${String((i % 12) + 1).padStart(2, "0")}-${String((i * 5) % 28 + 1).padStart(2, "0")}`,
  birthTime: `${String((i * 7) % 24).padStart(2, "0")}:${String((i * 13) % 60).padStart(2, "0")}`,
  ...PLACES[i % 3], houseSystem: i % 5 === 0 ? "whole_sign" : null,
}));

test("a planet always lands in the slice its house says", () => {
  for (const c of charts) for (const p of c.planets) {
    assert.equal(slicesOf(c.houses)[sliceIndexOf(slicesOf(c.houses), p.absPosition)].house, p.house, `${c.birthDate} ${p.name}`);
  }
});

test("planets fit inside their slice without touching", () => {
  const xy = polar(195, 196, 0);
  for (const c of charts) {
    const slices = slicesOf(c.houses);
    slices.forEach((s, i) => {
      const n = c.planets.filter((p: { absPosition: number }) => sliceIndexOf(slices, p.absPosition) === i).length;
      const packed = packSlice(s.start, s.end, n);
      assert.equal(packed.length, n, `${c.birthDate} house ${s.house}: ${n} planets in ${spanDeg(s.start, s.end).toFixed(1)} degrees`);
      packed.forEach((a, k) => {
        const reach = (Math.asin(a.size / 2 / a.r) * 180) / Math.PI;
        assert.ok(Math.abs(turnDeg(s.start + spanDeg(s.start, s.end) / 2, a.at)) + reach <= spanDeg(s.start, s.end) / 2 + 0.6, `${c.birthDate} house ${s.house}`);
        packed.slice(k + 1).forEach((b) => {
          const [x1, y1] = xy(a.at, a.r), [x2, y2] = xy(b.at, b.r);
          assert.ok(Math.hypot(x1 - x2, y1 - y2) >= a.size - 0.6, `${c.birthDate} house ${s.house} overlap`);
        });
      });
    });
  }
});

test("the close-up keeps planets apart and in order", () => {
  for (const c of charts) {
    const s = spreadBodies<WheelBody>(c.planets, 11);
    assert.equal(s.length, c.planets.length);
    s.forEach((p, i) => { if (i) { assert.ok(p.at - s[i - 1].at >= 10.9); assert.ok(p.absPosition >= s[i - 1].absPosition); } });
    assert.ok(s[0].at + 360 - s[s.length - 1].at >= 10.9);
  }
});

test("rising is on the left, the Midheaven is above, and signs run counterclockwise", () => {
  for (const c of charts) {
    const asc = c.ascendant.absPosition, xy = polar(195, 196, asc);
    assert.deepEqual(xy(asc, 100), [95, 196]);
    assert.ok(xy(c.midheaven.absPosition, 100)[1] < 196, c.birthDate);
    assert.ok(xy(asc + 10, 100)[1] > 196, "the 1st house is below the rising line");
  }
});

test("the drawn wheel shows every planet at its true degree, and no houses without a birth time", async () => {
  const { default: ChartSlices } = await import("../src/components/chart/ChartSlices");
  for (const c of charts.slice(0, 12)) {
    const asc = c.ascendant.absPosition;
    const html = renderToStaticMarkup(React.createElement(ChartSlices, { planets: c.planets, houses: c.houses, aspects: c.aspects, ascendant: asc, points: c.asteroids }));
    for (const p of c.planets) {
      const m = new RegExp(`data-dot="${p.name}" cx="([\\d.]+)" cy="([\\d.]+)"`).exec(html);
      assert.ok(m, p.name);
      const deg = mod360((Math.atan2(196 - Number(m[2]), Number(m[1]) - 195) * 180) / Math.PI - 180 + asc);
      assert.ok(Math.abs(turnDeg(deg, p.absPosition)) < 0.05, `${p.name} ${deg} ${p.absPosition}`);
      assert.ok(html.includes(`data-body="${p.name}"`));
    }
    assert.ok(html.includes("data-rising"));
    assert.ok(!html.includes('data-dot="Ceres"'), "small points wait for the switch");
    assert.ok(html.includes("Show Chiron and the smaller points"));
  }
  const untimed = renderToStaticMarkup(React.createElement(ChartSlices, { planets: charts[0].planets, houses: [] }));
  assert.ok(!untimed.includes("data-rising") && !untimed.includes("Rising sign") && !/\d(st|nd|rd|th) house/.test(untimed));
});

test("every planet has a painting on disk, and every house has its words", () => {
  const src = readFileSync("src/components/chart/ChartSlices.tsx", "utf8");
  for (const [, file] of src.matchAll(/src: "(\/[^"]+\.webp)"/g)) assert.ok(readFileSync(`public${file}`).length > 5000, file);
  for (let h = 1; h <= 12; h++) assert.ok(HOUSE_WORD[h] && HOUSE_TITLE[h] && houseReading(h, 0).includes("None of your planets"));
  assert.match(planetReading("Saturn", "Cap", "Capricorn", 11, false), /friends and groups/);
  assert.doesNotMatch(planetReading("Neptune", "Cap", "Capricorn", null, false), /house/);
});

test("a sign's name moves clear of the rising line", () => {
  assert.equal(openMiddle(330, 0, 340), 350);
  assert.equal(openMiddle(330, 0, 355), 342.5);
  assert.equal(openMiddle(330, 0, 100), 345);
});

test("someone else's chart never says you", () => {
  const names = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
  for (let h = 1; h <= 12; h++) {
    const all = [HOUSE_TITLE[h], houseReading(h, 0), houseReading(h, 4), ...names.map((n) => planetReading(n, "Aqu", "Aquarius", h, true))].map(aboutThem).join(" ");
    assert.doesNotMatch(all, /\byou/i);
    assert.doesNotMatch(all, /comforts they|for they|about they/);
  }
  assert.equal(aboutThem("The Moon is how you feel and what comforts you."), "The Moon is how they feel and what comforts them.");
});
