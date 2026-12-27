/** The birth chart wheel: every planet in its own slice, at its true degree, the right way up. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Module from "node:module";
import { calculateChart } from "../src/lib/astro/calculateChart";
import { mod360, packSlice, polar, signKeyOf, slicesOf, sliceIndexOf, spanDeg, turnDeg, openMiddle } from "../src/lib/chartWheel/geometry";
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
  const xy = polar(180, 186, 0);
  for (const c of charts) {
    const slices = slicesOf(c.houses);
    slices.forEach((s, i) => {
      const n = c.planets.filter((p: { absPosition: number }) => sliceIndexOf(slices, p.absPosition) === i).length;
      const packed = packSlice(s.start, s.end, n, { outer: 141, inner: 60, max: 36, min: 9 });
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

test("the small points fit in the same slice, and stay a good deal smaller than the planets", () => {
  const xy = polar(180, 186, 0);
  for (const c of charts) {
    const slices = slicesOf(c.houses), small = [...c.specialPoints, ...c.asteroids, c.partOfFortune, c.vertex].filter(Boolean);
    slices.forEach((s, i) => {
      const count = (l: { absPosition: number }[]) => l.filter((p) => sliceIndexOf(slices, p.absPosition) === i).length;
      const n = count(c.planets), m = count(small), packed = packSlice(s.start, s.end, n, { outer: 141, inner: 60, max: 36, min: 9 }, m);
      assert.equal(packed.length, n + m, `${c.birthDate} house ${s.house}: ${n} planets and ${m} points in ${spanDeg(s.start, s.end).toFixed(1)} degrees`);
      if (n && m && packed[0].size > 16) assert.ok(packed[n].size < packed[0].size * 0.6, `${c.birthDate} house ${s.house}`);
      packed.forEach((a, k) => packed.slice(k + 1).forEach((b) => {
        const [x1, y1] = xy(a.at, a.r), [x2, y2] = xy(b.at, b.r);
        assert.ok(Math.hypot(x1 - x2, y1 - y2) >= (a.size + b.size) / 2 - 0.6, `${c.birthDate} house ${s.house} overlap`);
      }));
    });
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
      const deg = mod360((Math.atan2(171 - Number(m[2]), Number(m[1]) - 190) * 180) / Math.PI - 180 + asc);
      assert.ok(Math.abs(turnDeg(deg, p.absPosition)) < 0.05, `${p.name} ${deg} ${p.absPosition}`);
      assert.ok(html.includes(`data-body="${p.name}"`));
    }
    assert.ok(html.includes("data-rising"));
    assert.ok(!html.includes('data-dot="Ceres"'), "small points wait for the switch");
    const all = renderToStaticMarkup(React.createElement(ChartSlices, { planets: c.planets, houses: c.houses, points: c.asteroids, showPoints: true }));
    assert.ok(all.includes('data-dot="Ceres"') && all.includes('data-body="Vesta"'));
  }
  const untimed = renderToStaticMarkup(React.createElement(ChartSlices, { planets: charts[0].planets, houses: [] }));
  assert.ok(!untimed.includes("data-rising") && !untimed.includes(">Rising<") && !/\d(st|nd|rd|th) house/.test(untimed));
});

test("the wheel names the rising sign at its line without any switch, and never without a birth time", async () => {
  const { default: ChartSlices } = await import("../src/components/chart/ChartSlices");
  const { SIGN_NAMES } = await import("../src/components/ChartWheel");
  const c = charts[1], points = [{ name: "Rising", absPosition: c.ascendant.absPosition }];
  const name = `>${SIGN_NAMES[signKeyOf(c.ascendant.absPosition)]} rising</textPath>`;
  const draw = (props: object) => renderToStaticMarkup(React.createElement(ChartSlices, { planets: c.planets, houses: c.houses, points, ...props } as never));
  assert.ok(draw({}).includes(name) && draw({}).includes("data-rising=") && draw({}).includes(`rising. Read about it"`));
  assert.ok(draw({ points: [] }).includes(name), "the line is enough");
  assert.ok(!draw({}).includes('data-body="Rising"'), "never squeezed in with the planets");
  // Whole-sign houses with no saved degree: the sign is named, and no line claims a degree.
  const first = Math.floor(c.ascendant.absPosition / 30) * 30;
  const whole = c.houses.map((h: object, i: number) => ({ ...h, absPosition: (first + i * 30) % 360 }));
  const signOnly = draw({ houses: whole, either: { Rising: [signKeyOf(c.ascendant.absPosition)] } });
  assert.ok(signOnly.includes(name) && !signOnly.includes("data-rising="));
  assert.ok(draw({ either: { Rising: ["Lib", "Sco"] } }).includes(">Libra or Scorpio rising<"));
  assert.ok(!/rising<|data-rising/.test(draw({ houses: [], points: [] })));
});

test("the list names every planet and point, with its house and whether it is in fall", async () => {
  const { default: ChartList } = await import("../src/components/chart/ChartList");
  const { dignityOf } = await import("../src/components/chart/ChartSlices");
  assert.equal(dignityOf("Sun", 199), "fall"); // Libra
  assert.equal(dignityOf("Saturn", 292), "domicile"); // Capricorn
  assert.equal(dignityOf("Mars", 293), "exaltation"); // Capricorn
  assert.equal(dignityOf("Mars", 190), "detriment"); // Libra
  assert.equal(dignityOf("Neptune", 284), null);
  assert.equal(dignityOf("Juno", 199), null);
  const c = calculateChart({ name: "Test", birthDate: "1988-10-12", birthTime: "15:20", ...PLACES[0] }) as unknown as { planets: { name: string; absPosition: number; house: number; retrograde: boolean }[]; asteroids: { name: string; absPosition: number; house: number; retrograde: boolean }[] };
  const html = renderToStaticMarkup(React.createElement(ChartList, { title: "Test\u2019s planets", groups: [{ title: "The planets", items: c.planets }, { title: "Asteroids", items: c.asteroids }], onOpen: () => {}, wordOf: (h: number) => HOUSE_WORD[h] }));
  for (const b of [...c.planets, ...c.asteroids]) assert.ok(html.includes(`<b>${b.name}</b>`), b.name);
  assert.match(html, /<b>Sun<\/b><small>In fall<\/small>/);
  assert.match(html, /<b>Mercury<\/b><small>Retrograde<\/small>/);
  assert.match(html, /<b>Juno<\/b>/);
  // The Moon could be in either sign when the birth time is unknown, so nothing is claimed about how it does there.
  const moon = renderToStaticMarkup(React.createElement(ChartList, { title: "x", groups: [{ title: "p", items: [{ name: "Moon", absPosition: 221, signs: "Libra or Scorpio" }] }], onOpen: () => {}, wordOf: () => "" }));
  assert.ok(moon.includes("Libra or Scorpio") && !moon.includes("In fall") && !moon.includes("°"));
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
