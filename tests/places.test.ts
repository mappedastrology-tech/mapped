import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { calculateAstrocartography } from "../src/lib/astro/calculateAstrocartography";
import { ANGLE_IS, PLACE_LINES, PLACE_QUESTIONS, whyLine } from "../src/lib/astro/places/meanings";
import { citiesFor, colorIndex, firstLine, LINE_COLORS, lineKey, linesNear, litColors, PLACE_ANGLES, PLACE_PLANETS, readLines, strengthOf } from "../src/lib/astro/places/places";
import { COAST_STARS, LAND_STARS, STAR_LINKS } from "../src/lib/astro/places/stars";

/** A made-up birth: Austin, August 26 1998, 18:46 UT. */
const map = calculateAstrocartography({ birthYear: 1998, birthMonth: 8, birthDay: 26, birthHourUtc: 18 + 46 / 60, birthLat: 30.27, birthLng: -97.74 }) as { lines: { planet: string; angle: string; points: [number, number][] }[] };
const lines = readLines(map.lines);
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

test("every line the app draws has a reading, and all 44 are there", () => {
  assert.equal(lines.length, 44);
  for (const p of PLACE_PLANETS) for (const a of PLACE_ANGLES) {
    assert.ok(lines.some((l) => l.key === lineKey(p, a)), `${p} ${a}`);
    const r = PLACE_LINES[p][a];
    for (const part of [r.title, r.feel, r.goodFor, r.watch]) assert.ok(part.length > 10, `${p} ${a}`);
  }
});

test("the reason under a reading names that line's own planet and angle", () => {
  for (const p of PLACE_PLANETS) for (const a of PLACE_ANGLES) {
    const why = whyLine(p, a);
    assert.ok(why.includes(ANGLE_IS[a].why));
    for (const other of PLACE_PLANETS) if (other !== p) assert.doesNotMatch(why, new RegExp(`\\b${other}\\b`), `${p} ${a} talks about ${other}`);
  }
});

test("a reading never promises, and never warns anyone off a place", () => {
  const all = JSON.stringify(PLACE_LINES);
  assert.doesNotMatch(all, /\b(?:will definitely|guarantee|destined|fated|soulmate|cursed|dangerous|avoid this|never go)\b/i);
  assert.doesNotMatch(all, /[\u2014\u2013]/, "a dash is in a reading");
});

test("strength uses one set of words with the researched steps", () => {
  assert.deepEqual([0, 150, 151, 350, 351, 700, 701].map(strengthOf), ["Strong", "Strong", "Noticeable", "Noticeable", "Faint", "Faint", null]);
});

test("every question has lines, and opens on one that passes a city", () => {
  const by = new Map(lines.map((l) => [l.key, l]));
  for (const q of PLACE_QUESTIONS) {
    const group = q.lines.flatMap(([p, a]) => by.get(lineKey(p, a)) ?? []);
    assert.ok(group.length >= 4, q.id);
    const first = firstLine(group)!;
    assert.ok(first.near[0].miles <= 350, q.id);
    const cities = citiesFor(group);
    assert.ok(cities.length > 5, q.id);
    // Strong before Noticeable before Faint, and each city once.
    const step = cities.map((c) => ["Strong", "Noticeable", "Faint"].indexOf(strengthOf(c.miles)!));
    assert.deepEqual(step, [...step].sort());
    assert.equal(new Set(cities.map((c) => c.city.name)).size, cities.length);
  }
});

test("lines near a place are the ones that pass it, nearest first", () => {
  const near = linesNear(55.95, -3.19, lines);
  assert.ok(near.some((n) => n.line.key === "Venus|DSC" && n.miles < 150), "the Venus setting line passes Edinburgh");
  assert.deepEqual(near.map((n) => n.miles), near.map((n) => n.miles).sort((a, b) => a - b));
});

test("each tap changes the color, and lines shown together never match", () => {
  for (const p of PLACE_PLANETS) assert.equal(new Set(PLACE_ANGLES.map((a) => colorIndex(p, a))).size, 4, p);
  for (let i = 1; i < PLACE_PLANETS.length; i++) for (const a of PLACE_ANGLES) assert.notEqual(colorIndex(PLACE_PLANETS[i], a), colorIndex(PLACE_PLANETS[i - 1], a));
  const together = litColors(lines.filter((l) => l.angle === "IC"));
  assert.equal(new Set(together.values()).size, 11);
});

test("a line's name can be read on its own color, day and night", () => {
  const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  for (const [day, night] of LINE_COLORS) { assert.ok(ratio(day, "#fbf0d8") >= 4.5, day); assert.ok(ratio(night, "#0b0d1c") >= 4.5, night); }
});

test("without a birth time Places asks for one instead of drawing noon", () => {
  const page = strip(readFileSync("src/app/(tabs)/maps/page.tsx", "utf8"));
  const load = page.slice(page.indexOf("if (!showAstroMap || astroLines || astroLoading) return;"), page.indexOf("fetch(\"/api/astrocartography\""));
  assert.ok(load.length > 200);
  assert.doesNotMatch(load, /12:00/);
  assert.match(load, /!birthTime[\s\S]*setAstroNoTime\(true\); return;/);
  assert.match(page, /ready=\{!astroNoTime\}/);
});

test("the globe's pictures ship with the app, and its links join real stars", () => {
  const src = readFileSync("src/components/places/globe.ts", "utf8");
  for (const f of ["globe-day.webp", "globe-night.webp", "ring.webp", "coast.json"]) { assert.ok(src.includes(f), f); assert.ok(existsSync(`public/images/places/${f}`), f); }
  assert.ok(COAST_STARS.length > 100);
  for (const [a, b] of STAR_LINKS) assert.ok(LAND_STARS[a] && LAND_STARS[b]);
});

test("a phone can still scroll past the globe", () => {
  assert.match(readFileSync("src/components/places/places.css", "utf8"), /touch-action: pan-y/);
});
