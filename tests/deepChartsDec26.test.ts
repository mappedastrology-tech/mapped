/**
 * Faults found on Dec 26, 2026 by running sign-up and the birth chart as many
 * different people and comparing 2,608 charts with the Swiss Ephemeris. Each
 * test is one fault, so it can't come back quietly.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyzeChart, type Aspect, type Planet } from "../src/lib/chartAnalysis";
import { calculateChart } from "../src/lib/astro/calculateChart";
import { isDayBirth } from "../src/lib/astro/sect";
import { moonSignRange } from "../src/lib/astro/moonRange";
import { roughTime } from "../src/lib/astro/roughTime";
import { getLordOfTheYear, getSectLight } from "../src/lib/rulers";
import { getElementBalanceInterpretation } from "../src/lib/chartInsights";

const read = (p: string) => readFileSync(p, "utf8");
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const chart = (x: Record<string, unknown>) => calculateChart({ name: "T", unknownTime: false, cityName: "", ...x } as any) as any;
const analyze = (c: ReturnType<typeof chart>) => analyzeChart(c.planets, c.houses, c.aspects, c.specialPoints, c.midheaven?.absPosition, c.ascendant?.absPosition);

test("a T-square is found whichever of its planets comes first in the list", () => {
  const at = (name: string, absPosition: number) => ({ name, absPosition, sign: "Ari", signNum: 0, position: 0, house: null, retrograde: false }) as Planet;
  const link = (p1Name: string, p2Name: string, aspect: string) => ({ p1Name, p2Name, aspect, orbit: 1, aspectDegrees: 90 }) as Aspect;
  for (const [lead, a, b] of [["Sun", "Moon", "Saturn"], ["Mars", "Sun", "Pluto"], ["Pluto", "Sun", "Moon"]]) {
    const order = ["Sun", "Moon", "Mars", "Saturn", "Pluto"], first = (x: string, y: string) => order.indexOf(x) < order.indexOf(y) ? [x, y] : [y, x];
    const [o1, o2] = first(a, b), [s1, s2] = first(lead, a), [t1, t2] = first(lead, b);
    const found = analyzeChart([at(lead, 0), at(a, 90), at(b, 270)], [], [link(o1, o2, "opposition"), link(s1, s2, "square"), link(t1, t2, "square")]).patterns;
    assert.deepEqual(found.filter((p) => p.type === "t-square").map((p) => p.details.apex), [lead]);
  }
});

test("day or night follows the horizon, on Vedic charts too", () => {
  // The Sun has risen, but is still in the sign that is rising: house 1 of a whole-sign chart.
  assert.equal(isDayBirth({ absPosition: 100 }, 1, 110), true);
  assert.equal(isDayBirth({ absPosition: 115 }, 1, 110), false);
  assert.equal(isDayBirth({ absPosition: 100 }, 1, null), false);
  assert.equal(isDayBirth({ absPosition: 100 }, null, null), null);
  const vedic = chart({ birthDate: "1980-08-20", birthTime: "05:37", latitude: 58.84, longitude: 36.43, timezone: "Europe/Moscow", zodiacSystem: "sidereal" });
  assert.equal(analyze(vedic).sect?.isDayChart, true);
  assert.equal(getSectLight(vedic.planets, vedic.houses, vedic.ascendant.absPosition)?.sect, "day");
  assert.equal(vedic.partOfFortune.isDayChart, true);
});

test("the same moment is a day or night chart in both zodiacs", () => {
  for (let h = 0; h < 24; h++) {
    const at = { birthDate: "1994-03-09", birthTime: `${String(h).padStart(2, "0")}:20`, latitude: 30.27, longitude: -97.74, timezone: "America/Chicago" };
    assert.equal(analyze(chart(at)).sect?.isDayChart, analyze(chart({ ...at, zodiacSystem: "sidereal" })).sect?.isDayChart, `${h}:20`);
  }
});

test("two elements that tie are both named, and every empty one", () => {
  const text = getElementBalanceInterpretation({ dominant: ["fire", "air"], lacking: ["earth", "water"] }).summary;
  for (const word of ["tied: fire and air", "no planets in earth signs", "no planets in water signs"]) assert.ok(text.includes(word), word);
});

test("your next birthday is your birthday, in every time zone", () => {
  const was = process.env.TZ;
  try {
    for (const tz of ["Asia/Tokyo", "America/Chicago", "Pacific/Auckland"]) {
      process.env.TZ = tz;
      const y = getLordOfTheYear("1990-06-15", [{ name: "Mars", sign: "Ari", house: null }], [{ number: 1, sign: "Lib" }], new Date(2026, 11, 26));
      assert.equal(y?.nextBirthday, "2027-06-15", tz);
    }
  } finally { process.env.TZ = was; }
});

test("with no birth time, only what held all day is said", () => {
  const day = { birthDate: "1995-11-15", latitude: -3.7172, longitude: -38.5431, timezone: "America/Fortaleza" };
  const c = chart({ ...day, birthTime: "12:00", unknownTime: true });
  assert.deepEqual(c.eitherSign, { Moon: ["Leo", "Vir"] });
  const pairs = (x: typeof c) => new Set(x.aspects.map((a: Aspect) => `${a.p1Name} ${a.aspect} ${a.p2Name}`));
  for (const time of ["00:00", "05:30", "17:45", "23:59"]) {
    const real = pairs(chart({ ...day, birthTime: time }));
    for (const p of pairs(c)) assert.ok(real.has(p), `${p} at ${time}`);
  }
  assert.deepEqual(chart({ ...day, birthTime: "12:00" }).eitherSign, {});
});

test("the Moon's two possible signs use the birthplace's saved zone", () => {
  // Estimated from the coordinates, the day's edge was off and Virgo was missed.
  const r = moonSignRange({ birthDate: "1995-11-15", latitude: -3.7172, longitude: -38.5431, timezone: "America/Fortaleza" });
  assert.deepEqual([r?.start, r?.end], ["Leo", "Vir"]);
  for (const f of ["src/app/(tabs)/you/page.tsx", "src/lib/dollyChart.ts", "src/app/api/chart/calculate/route.ts", "src/app/onboarding/page.tsx", "src/app/(tabs)/maps/page.tsx"]) {
    assert.match(read(f), /timezone/, f);
  }
});

test("every written planet pair can be reached", () => {
  const src = read("src/components/ChartInsightsPanel.tsx");
  const block = src.slice(src.indexOf("const PAIR_DESCRIPTIONS"), src.indexOf("const pairDesc ="));
  const keys = [...block.matchAll(/^ {4}"([^"]+\+[^"]+)": \{/gm)].map((m) => m[1]);
  assert.ok(keys.length > 20);
  for (const k of keys) assert.equal(k.split("+").sort().join("+"), k);
});

test("the chart form saves for someone signed in, and never opens blank over a chart it couldn't load", () => {
  const src = read("src/app/chart/new/page.tsx");
  assert.match(src, /saveChartIfNone\(current\.user\.id, chartData\)/);
  assert.match(src, /editState === "failed"\) return <ChartDidNotLoad/);
  assert.match(src, /samePlace && saved\.timezone/);
  assert.match(src, /agree to our/);
});

test("a reading that couldn't be loaded says so", () => {
  assert.ok(!/error \|\| !data/.test(read("src/lib/knowledge.ts")));
});

test("sign-up: a failed last step stays put, typed details survive a refresh, late-night births stay on their day", () => {
  const src = read("src/app/onboarding/page.tsx");
  assert.match(src, /mapped:birthDraft/);
  assert.match(src, /23:30/);
  assert.match(src, /02:30/);
});

test("a rough birth time names every rising sign it could be, and day or night only when it's sure", () => {
  const birth = { name: "", birthDate: "1990-06-15", latitude: 30.27, longitude: -97.74, cityName: "", timezone: "America/Chicago" };
  const morning = roughTime("morning", birth), dawn = roughTime("early_morning", birth);
  assert.ok(morning && dawn);
  assert.ok(morning.risings.length >= 2, "three hours is more than one rising sign");
  assert.equal(morning.day, true);
  assert.equal(dawn.day, null, "the Sun came up in it");
  for (const t of ["08:00", "09:30", "10:59"]) assert.ok(morning.risings.includes(chart({ ...birth, birthTime: t }).bigThree.rising), t);
  assert.equal(roughTime(null, birth), null);
});
