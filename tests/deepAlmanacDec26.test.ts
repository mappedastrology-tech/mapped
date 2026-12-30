/** Faults found testing the Almanac and rituals in depth, Dec 26 2026. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Body, Ecliptic, GeoVector, MakeTime } from "astronomy-engine";
import { getOnThisDay } from "../src/lib/onThisDay";
import { getPlantingCalendar } from "../src/lib/gardeningAlmanac";
import { getFishingForecast } from "../src/lib/fishingForecast";
import { estimateGardenZone } from "../src/lib/userLocation";
import { getCelestialEvents } from "../src/lib/celestialCalendar";
import { ALL_RITUALS, SUGGESTABLE_RITUALS } from "../src/lib/ritualCatalog";
import { parseWizardOutput } from "../src/lib/customRituals";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const signAt = (planet: string, at: Date) =>
  SIGNS[Math.floor(Ecliptic(GeoVector(planet as Body, MakeTime(at), true)).elon / 30) % 12];

test("every 'On this day' sky note has the planets where they were", () => {
  const wrong: string[] = [];
  let checked = 0;
  for (let i = 0; i < 366; i++) {
    const day = new Date(2028, 0, 1 + i, 12);
    const events = getOnThisDay(day);
    assert.ok(events.length > 0, `nothing on ${day.toDateString()}`);
    for (const e of events) {
      if (e.year < 1700) continue; // the old calendar; checked against Swiss Ephemeris when written
      for (const part of e.astroNote.split(", ")) {
        const m = /^(\w+) in (\w+)/.exec(part);
        if (!m || !SIGNS.includes(m[2])) continue;
        const from = new Date(Date.UTC(e.year, day.getMonth(), day.getDate()));
        checked++;
        if (![0, 24].some((h) => signAt(m[1], new Date(from.getTime() + h * 3600000)) === m[2])) wrong.push(`${e.year} ${day.toDateString()} ${part}`);
      }
    }
  }
  assert.ok(checked > 2500, `only ${checked} checked`);
  assert.deepEqual(wrong, []);
});

test("the planting days are real dates over a month end", () => {
  for (const d of [new Date(2026, 11, 28, 12), new Date(2027, 1, 26, 12), new Date(2028, 1, 27, 12), new Date(2026, 3, 29, 12)]) {
    const cal = getPlantingCalendar(d, "Virgo", "Waning Gibbous", undefined, "8a");
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const days = Object.values(cal).flatMap((v) => (Array.isArray(v) ? v : [])).flatMap((c: { bestDays?: { dayNum: number }[] }) => c.bestDays?.map((b) => b.dayNum) ?? []);
    assert.ok(days.length > 6);
    assert.ok(days.every((n) => n >= 1 && n <= last), `${d.toDateString()}: ${days}`);
    assert.ok(days.includes(1), `never reaches the 1st: ${days}`);
  }
});

test("a garden zone is close to the official one", () => {
  const near: [string, number, number, string][] = [
    ["Seattle", 47.6, -122.3, "9a"], ["Minneapolis", 44.98, -93.27, "5a"], ["Miami", 25.76, -80.19, "11a"],
    ["Denver", 39.74, -104.99, "6a"], ["San Antonio", 29.42, -98.49, "9a"], ["Boston", 42.36, -71.06, "7a"],
  ];
  const n = (z: string) => parseInt(z) + (z.endsWith("b") ? 0.5 : 0);
  for (const [city, lat, lng, zone] of near) {
    const got = estimateGardenZone(lat, lng);
    assert.ok(Math.abs(n(got) - n(zone)) <= 0.5, `${city}: ${got}, official ${zone}`);
  }
});

test("nobody is given a made-up tide, wind, swell or water temperature", () => {
  const f = getFishingForecast(new Date(2026, 11, 26, 9), "Lake Travis", { lat: 30.4, lng: -97.9, timeZone: "America/Chicago" });
  assert.ok(f);
  for (const k of Object.keys(f)) assert.doesNotMatch(k, /tide|^wind|swell|baromet|waterTemp|conditions|ocean/i);
  assert.doesNotMatch(JSON.stringify(f), /\bmph\b|inHg|\bknots\b/);
});

test("Makar Sankranti is on the 15th in the years the Sun crosses after dark in India", () => {
  for (const [year, day] of [[2027, 15], [2028, 15], [2031, 15], [2035, 15]] as const) {
    const e = getCelestialEvents(year).find((x) => /Makar Sankranti/.test(x.name));
    assert.ok(e, `none in ${year}`);
    assert.equal(e.date.getDate(), day, String(year));
  }
});

test("a ritual that was cut off before its steps isn't offered as one", () => {
  const inputs = { intentionText: "love", minutes: 15, timing: "now", tools: [], bodyLevel: "both" } as unknown as Parameters<typeof parseWizardOutput>[1];
  assert.equal(parseWizardOutput("TITLE: Half\nWHY: Because it", inputs), null);
  assert.equal(parseWizardOutput("TITLE: Whole\nWHY: Why.\nSTEPS:\n1. Sit.\n2. Breathe.", inputs)?.steps.length, 2);
});

test("rituals that could hurt someone say how not to", () => {
  const text = (id: string) => ALL_RITUALS.find((r) => r.id === id)!.steps.join(" ");
  assert.match(text("folk-hecate-three-roads"), /never in the road/);
  assert.doesNotMatch(text("folk-hecate-three-roads"), /Stand in the middle/);
  assert.match(text("folk-saturnalia-little-figures"), /away from dogs and cats/);
  assert.match(text("folk-dongzhi-tangyuan"), /cut them small for young children/);
  assert.match(text("folk-holi-colors"), /away from any flame/);
});

test("the library speaks to anyone, not only to women", () => {
  for (const r of SUGGESTABLE_RITUALS) assert.doesNotMatch(r.steps.join(" "), /\b(Ask her|Hug her|she stopped|she doing)\b/, r.id);
});

test("the jump rows stay pinned under the app's header, and no box round them stops that", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  assert.match(css, /\.rr-tabs \{[^}]*position: sticky; top: var\(--rr-top/);
  assert.match(readFileSync("src/components/rituals/RitualRecipe.tsx", "utf8"), /"--rr-top"/);
  const page = readFileSync("src/app/(tabs)/learn/RitualPageContent.tsx", "utf8");
  for (const m of page.matchAll(/<div className="([^"]*)"[^>]*>\s*<RitualDetailCard/g)) assert.doesNotMatch(m[1], /overflow-hidden/);
  assert.doesNotMatch(readFileSync("src/app/(tabs)/almanac/AlmanacPageContent.tsx", "utf8"), /sticky top-\[68px\]/);
});
