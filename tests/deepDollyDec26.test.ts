/**
 * What Dolly is told about people with no birth time, and about everyone on a
 * Vedic reader's map. Found in the Dec 26 2026 feature test.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildChartSummary, buildConnectionsSummary, buildTransitSummary, upcomingLunations, type ConnectionContext } from "../src/lib/dollyContext";
import { buildConnectionTransits } from "../src/lib/dollyConnectionTransits";
import { dollyChartFromRow, eitherSignsFromRow } from "../src/lib/dollyChart";
import { calculateChart } from "../src/lib/astro/calculateChart";
import { certainChart } from "../src/lib/dollyUntimed";
import { getPlanetLongitude, julday } from "../src/lib/astro/ephemeris";
import { ayanamsaDegrees } from "../src/lib/astro/vedic/ayanamsa";

const page = readFileSync("src/app/(tabs)/dolly/page.tsx", "utf8");
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const lon = (p: { sign: string; position: number }) => SIGNS.findIndex((s) => s.startsWith(p.sign.slice(0, 3))) * 30 + p.position;

type Chart = { bigThree: { sun: string; moon: string; rising: string }; planets: NonNullable<ConnectionContext["planets"]>; houses: never[] };
function person(birthDate: string, over: Record<string, unknown> = {}): ConnectionContext {
  const input = { name: "", birthDate, birthTime: "12:00", unknownTime: true, latitude: -3.73, longitude: -38.53, timezone: "America/Fortaleza", ...over };
  const c = calculateChart(input as never) as unknown as Chart;
  return {
    name: "Moon Turner", relationship: "mother", category: "family",
    bigThree: c.bigThree, planets: c.planets, houses: c.houses,
    unknownTime: !!input.unknownTime,
    eitherSign: input.unknownTime
      ? eitherSignsFromRow({ birth_date: birthDate, latitude: input.latitude, longitude: input.longitude, timezone: input.timezone })
      : null,
  };
}

test("someone with no birth time: Dolly is told both Moon signs, and that the time is unknown", () => {
  const text = buildConnectionsSummary([person("1995-11-15")]);
  assert.match(text, /Leo or Virgo Moon/);
  assert.match(text, /BIRTH TIME UNKNOWN/);
  assert.match(text, /- Moon: Leo or Virgo$/m);
  assert.doesNotMatch(text, /HOUSE:|House \d|\d° *Rising|Leo Moon/);
});

test("the Sun is named both ways when it changed sign that day", () => {
  const text = buildConnectionsSummary([person("2000-04-19", { latitude: 39.74, longitude: -104.99, timezone: "America/Denver" })]);
  assert.match(text, /Aries or Taurus Sun/);
  const mine = buildChartSummary(dollyChartFromRow({
    birth_date: "2000-04-19", birth_time: "12:00", unknown_time: true, latitude: 39.74, longitude: -104.99, timezone: "America/Denver",
    big_three: { sun: "Ari", moon: "Lib", rising: "" }, planets: [{ name: "Sun", sign: "Ari", position: 29.8, house: null, retrograde: false }],
  }) as never);
  assert.match(mine, /Aries or Taurus Sun/);
  assert.match(mine, /- Sun: Aries or Taurus/);
});

test("nothing is built on a Moon whose place isn't known", async () => {
  const c = person("1995-11-15");
  assert.doesNotMatch(await buildConnectionTransits([c], new Date("2026-12-26T18:00:00Z")), /Moon \(|natal Moon|& Moon/);
  assert.ok(!certainChart(c).planets?.some((p) => p.name === "Moon"));
  const lun = upcomingLunations({ ...c, bigThree: c.bigThree ?? undefined, planets: c.planets ?? [], houses: [] } as never, new Date("2026-12-26T18:00:00Z"));
  assert.ok(!lun.some((l) => l.contacts.some((x) => /natal Moon/.test(x))));
});

test("a transit to a chart with no houses names no house", () => {
  const t = { transitAspects: [{ transitPlanet: "Saturn", transitSign: "Ari", natalPlanet: "Sun", aspect: "square", orb: 1, transitHouse: 0 }] };
  assert.doesNotMatch(buildTransitSummary(t), /house/);
});

test("a Vedic reader's people get transits measured in the same zodiac as their charts", async () => {
  const now = new Date("2026-12-26T00:00:00Z");
  const owner = { zodiacSystem: "sidereal", ayanamsa: "lahiri", houseSystem: "whole_sign" };
  const c = person("1985-12-31", { unknownTime: false, birthTime: "23:59", ...owner });
  const text = await buildConnectionTransits([c], now, owner);
  const angle: Record<string, number> = { conjunction: 0, sextile: 60, square: 90, trine: 120, quincunx: 150, opposition: 180 };
  const jd = julday(2026, 12, 26, 12);
  let checked = 0;
  for (const [, planet, sign, aspect, natal, orb] of text.matchAll(/- Transit (\w+) in (\w+) (\w+) their natal (\w+)[^(]*\(([\d.]+)° orb/g)) {
    const at = (getPlanetLongitude(jd, planet as never) - ayanamsaDegrees(jd, "lahiri") + 360) % 360;
    assert.equal(SIGNS[Math.floor(at / 30)], sign, planet);
    const p = c.planets!.find((x) => x.name === natal);
    if (!p || planet === "Moon") continue;
    const apart = Math.abs(((at - lon(p) + 540) % 360) - 180);
    assert.ok(Math.abs(Math.abs(apart - angle[aspect]) - Number(orb)) < 1.2, `${planet} ${aspect} ${natal} ${orb}`);
    checked++;
  }
  assert.ok(checked > 5, `checked ${checked}`);
});

test("asking again replaces the turn that failed, in the thread and in what is sent", () => {
  assert.match(page, /handleSend\(messages\[at\]\.content, messages\.slice\(0, at\)[,)]/);
  assert.match(page, /history: thread\s/);
  assert.match(page, /\[\.\.\.thread, userMsg\]/);
});

test("she is never asked without a chart that failed to load, and offline promises nothing", () => {
  assert.match(page, /skyFailedRef\.current && currentUserId/);
  assert.doesNotMatch(page, /pick this up when you/);
});
