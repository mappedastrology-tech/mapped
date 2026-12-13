/**
 * What Dolly is told about a user's chart, the sky and the plans.
 *
 * From the Dec 13 2026 panel run: she called a natal retrograde "retrograde
 * right now" and a 2027 square "currently", named one Moon sign for an untimed
 * chart whose Moon changed sign that day, told a trial user she'd be there
 * "free or paid", and headlined "Venus rules you" on a Virgo-rising chart.
 * These pin the data side of each fix: the labels, the Moon range, the plan
 * facts (from lib/tier.ts, not typed out twice) and the chart ruler.
 */

import test from "node:test";
import assert from "node:assert/strict";
import {
  buildChartSummary,
  buildTransitSummary,
  buildRetrogradesNow,
  labelUpcoming,
  buildPlanFacts,
  buildUserPlanLine,
  chartRulerLine,
  upcomingLunations,
  buildUpcomingLunations,
  type ChartContext,
} from "../src/lib/dollyContext";
import { dollyChartFromRow } from "../src/lib/dollyChart";
import { TIERS, TRIAL_DAYS, FREE_PLAN_INCLUDES, TRIAL_STARTED_AT, trialStatus, trialNoteText } from "../src/lib/tier";
import { getMoonLongitude, getSunLongitude, nextMoonEventInstant } from "../src/lib/astro/currentSky";

const SIGNS = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"];

/** Virgo rising, Mercury in Leo, Saturn retrograde in the birth chart. */
const VIRGO: ChartContext = {
  bigThree: { sun: "Leo", moon: "Pis", rising: "Vir" },
  birthDate: "1990-08-10",
  birthTime: "06:30",
  ascendant: { sign: "Vir", position: 12.4 },
  midheaven: { sign: "Gem", position: 9.1 },
  planets: [
    { name: "Sun", sign: "Leo", position: 17.5, house: "12", retrograde: false },
    { name: "Moon", sign: "Pis", position: 3.2, house: "7", retrograde: false },
    { name: "Mercury", sign: "Leo", position: 28.1, house: "12", retrograde: false },
    { name: "Venus", sign: "Can", position: 20.0, house: "11", retrograde: false },
    { name: "Saturn", sign: "Cap", position: 19.0, house: "5", retrograde: true },
  ],
  houses: [{ number: 1, sign: "Vir", position: 12.4 }],
};

/** No birth time, 1995-11-03 in Guadalajara — the Moon went from Pisces into Aries that day. */
const UNTIMED_ROW = {
  big_three: { sun: "Sco", moon: "Pis", rising: "" },
  planets: [
    { name: "Sun", sign: "Sco", position: 10.4, house: null, retrograde: false },
    { name: "Moon", sign: "Pis", position: 26.0, house: null, retrograde: false },
  ],
  houses: [],
  special_points: [],
  birth_date: "1995-11-03",
  birth_time: "12:00",
  unknown_time: true,
  latitude: 20.6597,
  longitude: -103.3496,
  zodiac_system: "tropical",
};

/* ─── labels ─── */

test("the birth chart is labelled NATAL and its retrogrades as natal, not now", () => {
  const s = buildChartSummary(VIRGO, "Ana");
  assert.match(s, /^## NATAL \(birth chart, permanent\)/);
  assert.match(s, /Saturn: Capricorn at 19° \[HOUSE: 5th\] \(retrograde at birth — natal, not now\)/);
  assert.doesNotMatch(s, /\(retrograde\)$/m);
});

test("today's transits and retrogrades are labelled TRANSITING NOW with the date", () => {
  const now = new Date("2026-12-13T12:00:00Z");
  const t = buildTransitSummary({
    transitDate: "2026-12-13",
    transitAspects: [{ transitPlanet: "Saturn", transitSign: "Ari", natalPlanet: "Moon", aspect: "conjunct", orb: 1.2, transitHouse: 7 }],
  }, now);
  assert.match(t, /## TRANSITING NOW \(2026-12-13\)/);
  const r = buildRetrogradesNow([{ planet: "Jupiter", sign: "Cancer" }], now);
  assert.match(r, /## TRANSITING NOW \(2026-12-13\) — planets retrograde today/);
  assert.match(r, /Jupiter in Cancer/);
  assert.match(buildRetrogradesNow([], now), /No major planets are retrograde right now/);
});

test("upcoming exact transits are relabelled UPCOMING (dated) and told never to say now", () => {
  const out = labelUpcoming("## Upcoming exact transits (next 18 months)\n- Saturn square your natal Sun — exact Sep 14, 2027");
  assert.match(out, /^## UPCOMING \(dated\) — exact transits in the next 18 months/);
  assert.match(out, /never call them now or currently/);
  assert.match(out, /Sep 14, 2027/);
});

/* ─── chart ruler ─── */

test("a Virgo-rising chart's ruler is stated as Mercury, with where it sits", () => {
  const line = chartRulerLine(VIRGO);
  assert.ok(line);
  assert.match(line!, /^CHART RULER: Mercury \(ruler of Virgo Rising\)\. Mercury is in Leo, 12th house\./);
  assert.match(buildChartSummary(VIRGO), /CHART RULER: Mercury/);
});

test("a modern-ruled rising sign names both rulers", () => {
  const line = chartRulerLine({ ...VIRGO, ascendant: { sign: "Sco", position: 3 }, bigThree: { sun: "Leo", moon: "Pis", rising: "Sco" } });
  assert.match(line!, /CHART RULER: Pluto, traditionally Mars/);
});

/* ─── unknown birth time and the Moon ─── */

test("an untimed chart row carries unknownTime and the Moon range the /you screen uses", () => {
  const chart = dollyChartFromRow(UNTIMED_ROW);
  assert.equal(chart.unknownTime, true);
  assert.deepEqual(chart.moonRange, { start: "Pis", end: "Ari", changesSign: true });
});

test("a timed chart row has no Moon range", () => {
  const chart = dollyChartFromRow({ ...UNTIMED_ROW, unknown_time: false });
  assert.equal(chart.unknownTime, false);
  assert.equal(chart.moonRange, null);
});

test("Dolly is told both possible Moon signs, no Rising, no birth time and no chart ruler", () => {
  const chart = dollyChartFromRow(UNTIMED_ROW) as unknown as ChartContext;
  const s = buildChartSummary(chart, "Luz");
  assert.match(s, /Big Three: Scorpio Sun, Pisces or Aries Moon, Rising unknown/);
  assert.match(s, /MOON SIGN NOT CERTAIN/);
  assert.match(s, /name BOTH signs/);
  assert.match(s, /- Moon: Pisces or Aries/);
  assert.match(s, /birth time UNKNOWN/);
  assert.doesNotMatch(s, /at 12:00/, "a placeholder time must not read as a real one");
  assert.doesNotMatch(s, /CHART RULER/);
});

test("an untimed chart whose Moon stayed in one sign says it is certain", () => {
  const s = buildChartSummary({
    ...(dollyChartFromRow(UNTIMED_ROW) as unknown as ChartContext),
    moonRange: { start: "Pis", end: "Pis", changesSign: false },
  });
  assert.match(s, /stayed in Pisces all day/);
  assert.match(s, /Pisces Moon/);
});

/* ─── lunations against the natal chart ─── */

test("a full moon that falls on the natal Sun is flagged as a close contact", () => {
  const now = new Date("2026-12-13T12:00:00Z");
  const full = nextMoonEventInstant("full", now);
  // Put a natal Sun exactly where that full moon's Moon will be.
  const lon = getMoonLongitude(full);
  const norm = ((lon % 360) + 360) % 360;
  const chart: ChartContext = {
    ...VIRGO,
    planets: [{ name: "Sun", sign: SIGNS[Math.floor(norm / 30)], position: (norm % 30) + 1, house: "1", retrograde: false }],
  };
  const l = upcomingLunations(chart, now).find((x) => x.lunation === "full")!;
  assert.equal(l.contacts.length, 1);
  assert.match(l.contacts[0], /falls on their natal Sun \(on the Moon's side\), 1\.0° away/);
  assert.match(buildUpcomingLunations(chart, now), /CLOSE CONTACT: falls on their natal Sun/);
});

test("the Sun's end of a full moon counts too, and a distant planet does not", () => {
  const now = new Date("2026-12-13T12:00:00Z");
  const full = nextMoonEventInstant("full", now);
  const sun = ((getSunLongitude(full) % 360) + 360) % 360;
  const far = (sun + 60) % 360;
  const chart: ChartContext = {
    ...VIRGO,
    ascendant: null,
    midheaven: null,
    planets: [
      { name: "Venus", sign: SIGNS[Math.floor(sun / 30)], position: sun % 30, house: null, retrograde: false },
      { name: "Mars", sign: SIGNS[Math.floor(far / 30)], position: far % 30, house: null, retrograde: false },
    ],
  };
  const l = upcomingLunations(chart, now).find((x) => x.lunation === "full")!;
  assert.equal(l.contacts.length, 1);
  assert.match(l.contacts[0], /natal Venus \(on the Sun's side\)/);
});

test("lunations are labelled UPCOMING and never checked against an untimed Moon", () => {
  const now = new Date("2026-12-13T12:00:00Z");
  const untimed = dollyChartFromRow(UNTIMED_ROW) as unknown as ChartContext;
  const out = buildUpcomingLunations(untimed, now);
  assert.match(out, /^\n## UPCOMING \(dated\) — the next new and full moon/);
  assert.doesNotMatch(out, /natal Moon/);
});

/* ─── plans ─── */

test("plan facts come from lib/tier.ts and say Free has no Dolly", () => {
  const f = buildPlanFacts();
  assert.match(f, new RegExp(`${TIERS.free.name} \\(\\$0\\)`));
  for (const item of FREE_PLAN_INCLUDES) assert.ok(f.includes(item), `missing free item: ${item}`);
  assert.match(f, /does NOT include you \(Dolly\)/);
  assert.ok(f.includes(`$${TIERS.mid.price.toFixed(2)}/month`));
  assert.ok(f.includes(`$${TIERS.max.price.toFixed(2)}/month`));
  assert.ok(f.includes(`${TRIAL_DAYS} days of ${TIERS.mid.name} free`));
  assert.match(f, /conversations with you stop/);
  assert.match(f, /Never say or imply you'll be there for them without a paid plan/);
});

test("the user's plan line names the trial days and what happens after", () => {
  assert.match(buildUserPlanLine("mid", 3), /Mapped\+ trial, 3 days left\. After that, unless they subscribe, they move to Free, which does not include you\./);
  assert.match(buildUserPlanLine("mid", 1), /1 day left/);
  assert.match(buildUserPlanLine("mid", 0), /^\n## Their plan right now\nMapped\+\.$/);
  assert.match(buildUserPlanLine("max", 0), /Mapped Complete\./);
});

test("trialStatus: trial, ended, and never for someone who pays or has a promo", () => {
  const now = new Date("2026-12-13T12:00:00Z");
  const twoDaysAgo = new Date(now.getTime() - 2 * 86400000).toISOString();
  const monthAgo = new Date(now.getTime() - 30 * 86400000).toISOString();
  assert.deepEqual(trialStatus("free", twoDaysAgo, null, now), { state: "trial", daysLeft: 5 });
  assert.deepEqual(trialStatus(null, monthAgo, null, now), { state: "ended" });
  assert.deepEqual(trialStatus("mid", twoDaysAgo, null, now), { state: "none" }, "subscribed on day two: no trial note");
  assert.deepEqual(trialStatus("free", monthAgo, "mid", now), { state: "none" }, "promo holders are not told their trial ended");
  assert.deepEqual(trialStatus("free", null, null, now), { state: "none" });
});

test("accounts older than the trial are never told their trial ended", () => {
  const now = new Date("2026-12-13T12:00:00Z");
  const cutoff = new Date(TRIAL_STARTED_AT).getTime();
  const beta = new Date("2026-08-01T00:00:00Z").toISOString();
  const justBefore = new Date(cutoff - 1000).toISOString();
  const atCutoff = new Date(cutoff).toISOString();
  const october = new Date("2026-10-15T00:00:00Z").toISOString();

  assert.deepEqual(trialStatus("free", beta, null, now), { state: "free" });
  assert.deepEqual(trialStatus(null, justBefore, null, now), { state: "free" });
  assert.deepEqual(trialStatus("free", atCutoff, null, now), { state: "ended" });
  assert.deepEqual(trialStatus("free", october, null, now), { state: "ended" });

  assert.equal(
    trialNoteText(trialStatus("free", beta, null, now)),
    "Dolly is part of Mapped+. Free keeps your chart, transits, almanac, journal and learning.",
  );
  assert.doesNotMatch(trialNoteText(trialStatus("free", beta, null, now))!, /trial/i);
  assert.equal(
    trialNoteText(trialStatus("free", october, null, now)),
    "Your Mapped+ trial has ended. Free keeps your chart, transits, almanac, journal and learning. Dolly is part of Mapped+.",
  );
  assert.equal(trialNoteText({ state: "trial", daysLeft: 1 }), "Dolly: 1 day left in your trial.");
  assert.equal(trialNoteText({ state: "none" }), null);
});
