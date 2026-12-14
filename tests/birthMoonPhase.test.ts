/**
 * The birth moon phase shown under the birth details on the chart page.
 *
 * Checked against real lunations (US Naval Observatory phase times, UTC): at an
 * exact new moon the Moon is 0° past the Sun, at first quarter 90°, at full
 * 180°, at last quarter 270°. The phase names follow Rudhyar's eight 45°
 * phases, and the chart header must name the same phase as the Insights card.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { birthPhaseForAngle, birthPhaseLabel } from "../src/lib/astro/birthMoonPhase";
import { elongationAtUtc, moonPhaseRange } from "../src/lib/astro/moonRange";

/** Angular distance on a circle, in degrees. */
function gap(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return Math.min(d, 360 - d);
}

const LUNATIONS: [string, number][] = [
  ["2000-01-06T18:14:00Z", 0], // new moon
  ["2000-01-14T13:34:00Z", 90], // first quarter
  ["2000-01-21T04:40:00Z", 180], // full moon (total lunar eclipse)
  ["2000-01-28T07:57:00Z", 270], // last quarter
  ["2017-08-21T18:30:00Z", 0], // new moon (great American eclipse)
  ["2019-01-21T05:16:00Z", 180], // full moon (total lunar eclipse)
  ["2024-04-08T18:21:00Z", 0], // new moon (total solar eclipse)
];

test("Moon-minus-Sun angle matches real new, quarter and full moons", () => {
  for (const [iso, expected] of LUNATIONS) {
    const got = elongationAtUtc(new Date(iso));
    assert.ok(gap(got, expected) < 0.5, `${iso}: got ${got.toFixed(2)}°, expected ${expected}°`);
  }
});

test("a day either side of an exact lunation lands in the right phase", () => {
  // One day after the Jan 2000 new moon: just past it, still the New Moon phase.
  assert.equal(birthPhaseForAngle(elongationAtUtc(new Date("2000-01-07T18:00:00Z"))).name, "New Moon");
  // One day before it: the last sliver of the cycle.
  assert.equal(birthPhaseForAngle(elongationAtUtc(new Date("2000-01-05T18:00:00Z"))).name, "Balsamic");
  // One day after the full moon: Full Moon phase; one day before: Waxing Gibbous.
  assert.equal(birthPhaseForAngle(elongationAtUtc(new Date("2000-01-22T04:00:00Z"))).name, "Full Moon");
  assert.equal(birthPhaseForAngle(elongationAtUtc(new Date("2000-01-20T04:00:00Z"))).name, "Waxing Gibbous");
  // Between first quarter and full: about 2.5 days before full is past 135°.
  assert.equal(birthPhaseForAngle(elongationAtUtc(new Date("2000-01-18T18:00:00Z"))).name, "Waxing Gibbous");
});

test("the eight phases split the cycle at 45° steps", () => {
  const names = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => birthPhaseForAngle(a + 1).name);
  assert.deepEqual(names, [
    "New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous",
    "Full Moon", "Waning Gibbous", "Last Quarter", "Balsamic",
  ]);
  assert.equal(birthPhaseForAngle(-10).name, "Balsamic");
  assert.equal(birthPhaseForAngle(359.99).name, "Balsamic");
  assert.equal(birthPhaseForAngle(360).name, "New Moon");
});

test("labels read as a sentence", () => {
  assert.equal(birthPhaseLabel(birthPhaseForAngle(10)), "New Moon");
  assert.equal(birthPhaseLabel(birthPhaseForAngle(60)), "Waxing Crescent Moon");
  assert.equal(birthPhaseLabel(birthPhaseForAngle(330)), "Balsamic Moon");
});

test("every phase has a moon picture", async () => {
  const { existsSync } = await import("node:fs");
  for (let a = 0; a < 360; a += 45) {
    const img = birthPhaseForAngle(a + 1).image;
    assert.ok(existsSync(`public/moons/${img}.webp`), `missing public/moons/${img}.webp`);
  }
});

const NYC = { latitude: 40.7128, longitude: -74.006 };

test("unknown birth time: a day that crosses a phase line names both phases", () => {
  // Exact full moon 2000-01-21 04:40 UTC = Jan 20, 11:40 PM in New York.
  // On Jan 20 local the Moon starts Waxing Gibbous and ends Full.
  const r = moonPhaseRange({ birthDate: "2000-01-20", ...NYC })!;
  assert.equal(r.start.name, "Waxing Gibbous");
  assert.equal(r.end.name, "Full Moon");
  assert.equal(r.changesPhase, true);
});

test("unknown birth time: a day inside one phase names just that phase", () => {
  const r = moonPhaseRange({ birthDate: "2000-01-11", ...NYC })!;
  assert.equal(r.changesPhase, false);
  assert.equal(r.start.name, "Waxing Crescent");
});

test("bad input returns nothing rather than a wrong phase", () => {
  assert.equal(moonPhaseRange({ birthDate: "", ...NYC }), null);
  assert.equal(moonPhaseRange({ birthDate: "2000-01-11", latitude: NaN, longitude: 0 }), null);
});
