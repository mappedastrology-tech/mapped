/**
 * The Insights tab (Dec 26 2026): every finding gets a title, a one-line answer
 * and the full text behind it, for any chart, with or without a birth time.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { calculateChart } from "../src/lib/astro/calculateChart";
import { analyzeChart, type Planet } from "../src/lib/chartAnalysis";
import { detectContradictions, detectStelliums } from "../src/lib/contradictions";
import { Tiles } from "../src/components/chart/ReadingTiles";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GROUP_MEANS, PLANET_THEMES } from "../src/lib/chartWheel/themes";
import { TENSION_LINE, balanceFindings, chartFindings, houseFindings, linkFindings, skyFindings, strengthFindings, tensionFindings } from "../src/components/ChartInsightsPanel";

const charts = Array.from({ length: 160 }, (_, i) => {
  const unknownTime = i % 4 === 0;
  const c = calculateChart({ name: "T", birthDate: `${1950 + (i * 7) % 60}-${String(1 + (i * 5) % 12).padStart(2, "0")}-${String(1 + (i * 11) % 28).padStart(2, "0")}`, birthTime: unknownTime ? "12:00" : `${String((i * 5) % 24).padStart(2, "0")}:20`, unknownTime, latitude: 30.27, longitude: -97.74, timezone: "America/Chicago" } as never) as unknown as { planets: Planet[]; aspects: never[]; houses: { number: number; sign: string }[] };
  const planets = unknownTime ? c.planets.map((p) => ({ ...p, house: null })) : c.planets, houses = unknownTime ? [] : c.houses;
  return { planets, houses, unknownTime, a: analyzeChart(planets as never, houses as never, c.aspects) };
});

test("every finding in 160 charts has a name, an answer and a reading, and none repeats", () => {
  for (const { planets, houses, a } of charts) {
    const pulls = tensionFindings(detectContradictions(planets as never)), strengths = strengthFindings(a, planets), mix = balanceFindings(a), home = houseFindings(a, planets, houses), sky = skyFindings(a);
    const links = [...linkFindings(a), ...chartFindings(a, planets, detectStelliums(planets as never))];
    for (const list of [pulls, links, strengths.rows, home.rows, sky.rows, [mix.mix, mix.mode]]) {
      assert.equal(new Set(list.map((f) => f.key)).size, list.length);
      for (const f of list) {
        assert.ok(f.title && f.line && f.parts.length, f.key);
        assert.ok(f.line.length <= 110, `${f.key}: ${f.line}`);
        for (const p of f.parts) assert.ok(p.text.trim(), f.key);
        assert.doesNotMatch(JSON.stringify(f), /undefined|NaN|\bnull\b|\[object/, f.key);
        assert.doesNotMatch(f.title + f.line, /—| vs\. /);
      }
    }
    for (const h of [strengths.rows.length ? strengths.headline : "x", mix.headline, home.headline, sky.moon.title]) assert.doesNotMatch(h, /undefined|^None/);
    assert.equal(mix.elements.reduce((n, e) => n + e.count, 0), 10);
    assert.equal(mix.modes.reduce((n, m) => n + m[1], 0), 10);
  }
});

test("no birth time: no house rows, and a planet's own text never names a house", () => {
  for (const { planets, a, unknownTime } of charts) if (unknownTime) {
    assert.deepEqual(houseFindings(a, planets, []).rows, []);
    assert.doesNotMatch(JSON.stringify(strengthFindings(a, planets).rows.map((r) => r.parts[0])), /It sits in your/);
  }
});

test("full and empty houses add up to twelve", () => {
  for (const { planets, houses, a, unknownTime } of charts) if (!unknownTime) {
    const { lit, rows } = houseFindings(a, planets, houses), empty = rows.find((r) => r.key === "empty");
    assert.equal(lit.length + (empty ? empty.parts.length - 1 : 0), 12);
  }
});

test("every kind of tension has its own short line", () => {
  const themes = [...readFileSync("src/lib/contradictions.ts", "utf8").matchAll(/theme: "([^"]+)"/g)].map((m) => m[1]);
  assert.ok(themes.length >= 10);
  for (const t of themes) assert.ok(TENSION_LINE[t], t);
});

test("two real planets lead the links before a point such as Lilith", () => {
  for (const { a } of charts) {
    const l = linkFindings(a), pointed = l.map((f) => f.bodies!.some((b) => /Node|Lilith|Chiron/.test(b)));
    assert.deepEqual(pointed, [...pointed].sort((x, y) => Number(x) - Number(y)));
  }
});

test("the moon turns from waxing to waning at the full moon", () => {
  const moon = (angle: number) => skyFindings({ ...charts[1].a, moonPhase: { ...charts[1].a.moonPhase, angle } }).moon.light!;
  assert.ok(moon(0).illum < 0.01 && moon(180).illum > 99.9);
  assert.equal(moon(90).waning, false);
  assert.equal(moon(270).waning, true);
});

test("a tile shows its whole text at once, with nothing to tap", () => {
  const long = "You feel things before you can name them. ".repeat(12).trim();
  const html = renderToStaticMarkup(createElement(Tiles, { items: [{ tone: "clay", art: null, title: "The hard part", text: long }, { tone: "lilac", art: null, title: "Empty", text: null }] }));
  assert.ok(html.includes(long));
  assert.doesNotMatch(html, /<button|aria-expanded|hidden|Empty/);
});

test("the pictures the tab asks for exist", () => {
  for (const n of ["fire", "air", "earth", "water", "spirit", "growth"]) assert.ok(existsSync(`public/ritual icons/${n}.webp`), n);
});

/* Dec 29 2026: a lone Saturn said its "themes" counted for more, and never said which. */
const NAMED = /themes?\b/i, SAID = /themes? (?:are|\([a-z])/;
test("every finding says in view what the planets, signs or houses it names stand for", () => {
  for (const { planets, houses, a } of charts) {
    const mix = balanceFindings(a);
    const all = [...tensionFindings(detectContradictions(planets as never)), ...linkFindings(a), ...chartFindings(a, planets, detectStelliums(planets as never)), ...strengthFindings(a, planets).rows, ...houseFindings(a, planets, houses).rows, ...skyFindings(a).rows, mix.mix, mix.mode];
    for (const f of all) {
      assert.ok(f.about.length >= 30, `${f.key}: ${f.about}`);
      assert.doesNotMatch(f.about, /—|undefined|\s{2}|\s$|(?:^|[.]\s)[a-z]/, `${f.key}: ${f.about}`);
      // Wherever the word turns up, open or closed, the meaning follows it.
      for (const text of [f.line, f.about, ...f.parts.map((p) => p.text)]) for (const s of text.split(/(?<=[.!?]) /)) if (NAMED.test(s)) assert.match(s, SAID, `${f.key}: ${s}`);
    }
  }
});

test("a planet that stands alone names its themes, where they show up, and what alone means", () => {
  for (const { planets, a } of charts) {
    const found = chartFindings(a, planets, detectStelliums(planets as never));
    for (const p of [...a.singletons.map((s) => s.planet), ...a.unaspectedPlanets]) assert.ok(found.some((f) => /^(single|alone)-/.test(f.key) && f.bodies?.includes(p) && f.about.includes(PLANET_THEMES[p].is) && f.about.includes(PLANET_THEMES[p].day)), p);
  }
});

test("a kind of sign, or half of the chart, named on a card is explained on that card", () => {
  for (const { planets, a } of charts) for (const f of chartFindings(a, planets, detectStelliums(planets as never))) {
    const kind = f.line.match(/\b(fire|earth|air|water|starter|sustainer|adapter) signs?\b/)?.[1] ?? ({ top: "above", bottom: "below", left: "east", right: "west" } as Record<string, string>)[f.line.match(/\b(top|bottom|left|right) half\b/)?.[1] ?? ""];
    if (kind) assert.ok(f.about.includes(GROUP_MEANS[kind]), `${f.key}: ${f.line} / ${f.about}`);
    if (/^single-/.test(f.key)) assert.ok(kind, f.line);
  }
});
