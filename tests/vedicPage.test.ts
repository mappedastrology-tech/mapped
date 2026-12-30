/** /vedic-birth-chart: the star list, the share of signs that move, and the chart itself. */
import test from "node:test";
import assert from "node:assert/strict";
import { vedicFor } from "../src/lib/calculators/vedic";
import { GRAHAS, SHIFT, STARS } from "../src/lib/calculators/vedicCopy";
import { ayanamsaDegrees } from "../src/lib/astro/vedic/ayanamsa";
import { DASHA_ORDER, NAKSHATRA_NAMES } from "../src/lib/astro/vedic/nakshatra";
import { DASHA_YEARS } from "../src/lib/astro/vedic/dasha";
import { GRAHA_ORDER } from "../src/lib/astro/vedic/vedicChart";
import { getPlanetLongitude, julday } from "../src/lib/astro/ephemeris";
import { NAKSHATRAS } from "../src/lib/celestialCalendar";

const BORN = { birthDate: "1990-07-04", birthTime: "09:05", latitude: 41.88, longitude: -87.63, timezone: "America/Chicago" };

test("all 27 birth stars, in order, with the app's gods and rulers", () => {
  assert.deepEqual(Object.keys(STARS), [...NAKSHATRA_NAMES]);
  NAKSHATRAS.forEach((n, i) => {
    const [, god, ruler] = STARS[n.name], first = n.deity.replace("Ashwini Kumaras", "Ashwins").replace(/^Pitris.*/, "ancestors").split(/[-\s]/)[0];
    assert.ok(god.includes(first), `${n.name}: ${god} / ${n.deity}`);
    assert.equal(ruler.replace("the ", ""), DASHA_ORDER[i % 9], n.name);
  });
  assert.deepEqual(Object.keys(GRAHAS).sort(), [...GRAHA_ORDER].sort());
  assert.equal(Object.values(DASHA_YEARS).reduce((a, b) => a + b, 0), 120);
});

test("how often the Sun is in an earlier sign", () => {
  let days = 0, moved = 0;
  for (let t = Date.UTC(1960, 0, 1); t < Date.UTC(2010, 0, 1); t += 864e5) {
    const d = new Date(t), jd = julday(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), 18), lon = getPlanetLongitude(jd, "Sun");
    days++;
    if (Math.floor(lon / 30) !== Math.floor(((((lon - ayanamsaDegrees(jd)) % 360) + 360) % 360) / 30)) moved++;
  }
  assert.deepEqual([days, Math.round((moved / days) * 100)], [SHIFT.days, SHIFT.percent]);
  assert.equal(Math.round(ayanamsaDegrees(julday(2027, 1, 1, 0))), SHIFT.degrees);
});

test("a chart with a time and one without", () => {
  const v = vedicFor(BORN, new Date("2026-12-30T18:00:00Z"))!;
  assert.equal(v.bodies.length, 9);
  assert.deepEqual([v.stars, v.moonSigns, v.rising, v.period!.lord], [["Anuradha"], ["Sco"], "Leo", "Venus"]);
  assert.equal(v.bodies[0].western, "Can");
  const no = vedicFor({ ...BORN, birthTime: null })!;
  assert.deepEqual(no.stars, ["Anuradha", "Jyeshtha"]);
  assert.deepEqual([no.rising, no.period], [null, null]);
});
