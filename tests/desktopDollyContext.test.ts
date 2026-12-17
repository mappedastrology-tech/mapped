/**
 * Desktop Dolly gets the same chart as mobile Dolly.
 *
 * The bug this pins: "on desktop, Dolly couldn't read my chart." WebDolly
 * rendered its composer and starter chips immediately and sent whatever its
 * chart ref held at the moment of the tap. On a fresh desktop tab that was
 * nothing — the chart was still loading, and sessionStorage (which it
 * consulted first) is per tab — so the request went out with `chart: null`
 * and the route had no Birth Chart section to give her. The mobile tab never
 * had this, because it shows a spinner until the chart has loaded.
 *
 * These checks are structural, like crisisPaths: the component cannot be
 * rendered under node, but the order of a few lines is exactly the bug.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { dollyChartFromRow } from "../src/lib/dollyChart";

const read = (p: string) => readFileSync(p, "utf8");
const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

function indexOfOrFail(src: string, needle: string, what: string): number {
  const at = src.indexOf(needle);
  assert.ok(at >= 0, `could not find ${what} (${needle})`);
  return at;
}

const WEB = "src/components/web/WebDolly.tsx";
const MOBILE = "src/app/(tabs)/dolly/page.tsx";

test("a saved chart row becomes the chart the Dolly route reads", () => {
  const chart = dollyChartFromRow({
    big_three: { sun: "Leo", moon: "Pisces", rising: "Virgo" },
    planets: [{ name: "Sun", sign: "Leo", position: 12.3, house: "12", retrograde: false }],
    houses: [{ number: 1, sign: "Virgo", position: 4.1 }],
    special_points: null,
    birth_date: "1990-08-05",
    birth_time: "06:30",
    ascendant: { sign: "Virgo", position: 4.1 },
    midheaven: null,
    zodiac_system: "sidereal",
    ayanamsa: null,
    house_system: null,
    node_type: null,
  });
  // bigThree is the field buildChartSummary in api/dolly/route.ts requires;
  // without it the route writes no chart section at all.
  assert.deepEqual(chart.bigThree, { sun: "Leo", moon: "Pisces", rising: "Virgo" });
  assert.equal(chart.planets.length, 1);
  assert.equal(chart.houses.length, 1);
  assert.deepEqual(chart.specialPoints, []);
  assert.equal(chart.birthDate, "1990-08-05");
  assert.equal(chart.midheaven, null);
  // The chart's own zodiac travels with it, never assumed tropical.
  assert.equal(chart.zodiacSystem, "sidereal");
  assert.ok(chart.houseSystem && chart.ayanamsa && chart.nodeType);
});

test("the Dolly page builds the chart with the shared helper", () => {
  assert.match(read(MOBILE), /dollyChartFromRow\(/);
});

test("desktop Dolly is the phone page, so it waits for the chart the same way", () => {
  // The phone page shows a spinner until the chart has loaded, so a tap can
  // never go out with chart: null. Desktop now renders that page.
  const src = stripComments(read(WEB));
  assert.match(src, /import\("@\/app\/\(tabs\)\/dolly\/page"\)/);
  assert.doesNotMatch(src, /authedFetch\("\/api\/dolly"/, "desktop is sending its own requests again");
});

test("the Dolly page asks for AI consent", () => {
  const src = read(MOBILE);
  assert.match(src, /readAiConsent\(\)/);
  assert.match(src, /<AiConsentScreen/);
  assert.match(src, /ai_consent_required/, "a 403 for missing consent should reopen the question, not read as a failure");
});
