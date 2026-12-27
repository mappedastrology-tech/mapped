/** Faults found testing Home in depth, Dec 26 2026. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildFallbackHoroscope } from "../src/lib/fallbackHoroscope";
import { certainForAi } from "../src/lib/chartForAi";
import { normalizeReading } from "../src/lib/tarotJournal";
import { getActiveRetrogrades } from "../src/lib/astro/currentSky";
import { getTodaysSolarEvent } from "../src/lib/celestialCalendar";
import { isSouthern } from "../src/lib/southern";

const sky = { moonPhase: "Full Moon", zodiacSeason: "Capricorn", seasonElement: "earth", planetaryDay: "Saturday", planetaryDayPlanet: "Saturn" };

test("the free horoscope uses the person's own signs as charts save them", () => {
  const gem = buildFallbackHoroscope(sky, { sun: "Gem", moon: "Pis", rising: "Lib" }).horoscope;
  assert.match(gem, /Gemini Sun/);
  assert.match(gem, /Your Moon in Pisces/);
  assert.notEqual(gem, buildFallbackHoroscope(sky, { sun: "Leo", moon: "Ari", rising: "Lib" }).horoscope);
  assert.equal(gem, buildFallbackHoroscope(sky, { sun: "Gemini", moon: "Pisces", rising: "Libra" }).horoscope);
});

test("a Moon that could be in two signs is never stated", () => {
  assert.doesNotMatch(buildFallbackHoroscope(sky, { sun: "Gem", moon: "Leo or Vir", rising: "" }).horoscope, /Your Moon in/);
});

test("with no birth time the AI is given no rising sign, houses or Moon degree", () => {
  const p = (name: string, sign: string) => ({ name, sign, position: 10, house: "3", retrograde: false });
  const row = {
    unknown_time: true, big_three: { sun: "Ari", moon: "Leo", rising: "Lib" },
    planets: [p("Sun", "Ari"), p("Moon", "Leo"), p("Mars", "Tau"), p("Venus", "Gem")],
    houses: [{ number: 1, sign: "Lib", position: 1 }],
    aspects: [{ planet1: "Sun", planet2: "Moon", aspect: "trine", orb: 1 }, { planet1: "Sun", planet2: "Mars", aspect: "square", orb: 1 }],
    special_points: [p("Part of Fortune", "Can"), p("Chiron", "Can")],
  };
  const transits = { transitAspects: [
    { transitPlanet: "Saturn", natalPlanet: "Moon", aspect: "square", orb: 1, transitHouse: 4 },
    { transitPlanet: "Saturn", natalPlanet: "Mars", aspect: "square", orb: 1, transitHouse: 4 },
  ] };
  const { chart, transits: t } = certainForAi(row, transits, { Moon: ["Leo", "Vir"], Venus: ["Tau", "Gem"] } as never);
  assert.equal(chart.bigThree.rising, "");
  assert.equal(chart.bigThree.moon, "Leo or Vir");
  assert.deepEqual(chart.planets.map((x: { name: string }) => x.name), ["Sun", "Mars"]);
  assert.ok(chart.planets.every((x: { house: unknown }) => x.house === null));
  assert.deepEqual([chart.houses.length, chart.aspects.length], [0, 1]);
  assert.deepEqual(chart.specialPoints.map((x: { name: string }) => x.name), ["Chiron"]);
  assert.deepEqual(t.transitAspects.map((a: { natalPlanet: string; transitHouse: unknown }) => [a.natalPlanet, a.transitHouse]), [["Mars", null]]);
});

test("pulls the old Home saved get their deck and note back", () => {
  const owl = normalizeReading({ id: "a", date: "2026-12-01T00:00:00Z", deck: "animal-oracle", spreadName: "Daily Oracle Pull", cards: [{ name: "Great Horned Owl", keywords: [], reversed: false }], notes: " mine " });
  assert.equal(owl?.deck, "bird");
  assert.equal(owl?.note, "mine");
  assert.equal(owl?.updatedAt, "2026-12-01T00:00:00Z");
  assert.equal(normalizeReading({ id: "b", date: "2026-12-01T00:00:00Z", deck: "rider-waite", spreadName: "Daily Pull", cards: [] })?.deck, "classic-tarot");
});

test("Home saves pulls the way Tarot does", () => {
  const home = readFileSync("src/app/(tabs)/home/page.tsx", "utf8");
  assert.doesNotMatch(home, /slice\(0, 50\)|"rider-waite"|"animal-oracle"/);
  assert.equal(home.match(/saveReading\(currentUserId/g)?.length, 2);
});

test("a retrograde starts at the turn, not half a day after it", () => {
  // Swiss Ephemeris: Mercury turns retrograde 2027-02-09 at about 17:37 UTC.
  const on = (t: string) => getActiveRetrogrades(new Date(t)).some((r) => r.planet === "Mercury");
  assert.equal(on("2027-02-09T12:00:00Z"), false);
  assert.equal(on("2027-02-09T23:00:00Z"), true);
});

test("June is midwinter below the equator", () => {
  assert.equal(isSouthern("America/Argentina/Buenos_Aires"), true);
  assert.equal(isSouthern("America/Chicago"), false);
  const real = Intl.DateTimeFormat;
  const at = (timeZone: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (Intl as any).DateTimeFormat = Object.assign(() => ({ resolvedOptions: () => ({ timeZone }) }), { prototype: real.prototype });
    try { return getTodaysSolarEvent(new Date("2026-12-21T20:50:00Z")); } finally { Intl.DateTimeFormat = real; }
  };
  assert.deepEqual([at("Australia/Sydney")?.name, at("Australia/Sydney")?.sign], ["Summer Solstice", "Capricorn"]);
  assert.equal(at("America/Chicago")?.name, "Winter Solstice");
});
