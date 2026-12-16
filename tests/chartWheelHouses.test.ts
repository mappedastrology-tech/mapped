/**
 * Chart page follow-ups to #86: houses on every placement, the extra
 * placements on the wheel and for Dolly, and the Empty houses insight.
 */

import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { calculateChart } from "../src/lib/astro/calculateChart";
import { emptyHouseReadings, EMPTY_HOUSES_INTRO } from "../src/lib/emptyHouses";
import { extraPointsFromRow } from "../src/lib/dollyChart";
import { buildChartSummary } from "../src/lib/dollyContext";
import ChartWheelStar from "../src/components/ChartWheelStar";

const base = { name: "Test", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York", birthDate: "1987-07-21", birthTime: "10:15" };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const chart: any = calculateChart(base);

test("Descendant, IC and Midheaven carry a house", () => {
  assert.equal(chart.descendant.house, 7);
  assert.equal(chart.ic.house, 4);
  assert.equal(chart.midheaven.house, 10);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ws: any = calculateChart({ ...base, houseSystem: "whole_sign" });
  assert.ok(ws.descendant.house === 7);
  assert.ok([3, 4, 5].includes(ws.ic.house));
  assert.ok([9, 10, 11].includes(ws.midheaven.house));
});

test("empty houses count only the ten planets and read through the ruler", () => {
  const readings = emptyHouseReadings(chart.planets, chart.houses);
  const occupied = new Set(chart.planets.map((p: { house: number }) => p.house));
  assert.equal(readings.length, 12 - occupied.size);
  for (const r of readings) {
    assert.ok(!occupied.has(r.house));
    assert.match(r.text, /^Your \d+(st|nd|rd|th) house is about /);
    assert.ok(!/ruled by (Sun|Moon)\b/.test(r.text), "says 'the Sun' / 'the Moon'");
  }
  // Chiron or a Node in a house doesn't fill it.
  const withPoints = [...chart.planets, { name: "Chiron", sign: "Ari", house: readings[0].house }];
  assert.equal(emptyHouseReadings(withPoints, chart.houses).length, readings.length);
  // No birth time, no houses, no section.
  assert.equal(emptyHouseReadings(chart.planets, []).length, 0);
  assert.equal(EMPTY_HOUSES_INTRO.length, 3);
});

test("Dolly is given the extra placements with degrees and houses", () => {
  const pts = extraPointsFromRow({
    name: "Test", birth_date: base.birthDate, birth_time: base.birthTime,
    latitude: base.latitude, longitude: base.longitude, timezone: base.timezone,
  });
  assert.deepEqual(pts.map((p) => p.name), ["Descendant", "IC", "Part of Fortune", "Vertex", "Ceres", "Pallas", "Juno", "Vesta"]);
  assert.ok(pts.every((p) => p.house != null));
  const summary = buildChartSummary({
    bigThree: chart.bigThree, planets: chart.planets, houses: chart.houses, specialPoints: chart.specialPoints,
    birthDate: base.birthDate, birthTime: base.birthTime, extraPoints: pts,
  }, "Test");
  assert.match(summary, /- Ceres: \w+ at \d+° \[HOUSE: \d+\w+\]/);
  assert.match(summary, /- Part of Fortune: /);
  assert.match(summary, /- Chiron: \w+ at \d+°/);
});

test("the wheel puts the Midheaven at the top and draws the extra points", () => {
  const points = [...chart.specialPoints, ...chart.asteroids, { ...chart.partOfFortune, name: "Part of Fortune", retrograde: false }];
  const html = renderToStaticMarkup(React.createElement(ChartWheelStar, { planets: chart.planets, points, houses: chart.houses, aspects: chart.aspects }));
  const y = (label: string) => Number(new RegExp(`y="([\\d.]+)"[^>]*>${label}<`).exec(html)?.[1]);
  assert.ok(y("MC") < 230, `MC label y ${y("MC")} should be above center`);
  assert.ok(y("IC") > 230, `IC label y ${y("IC")} should be below center`);
  for (const g of ["⚷", "☊", "⚸", "⚳", "⚴", "⚵", "⚶", "⊗"]) assert.ok(html.includes(g), `wheel draws ${g}`);
});
