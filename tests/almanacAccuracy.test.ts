/**
 * The Almanac's dates, signs, phase names and sun times, checked against the
 * published values (Cafe Astrology's Eastern-time lunar tables and
 * timeanddate.com, read Dec 23, 2026) so the fixes can't slip back.
 */
process.env.TZ = "America/Chicago";

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as Astronomy from "astronomy-engine";
import { getMonthData, getGardenTips, getActivityDetail, moonQuartersInMonth } from "../src/lib/almanacData";
import { getMoonPhase, broadPhaseKey } from "../src/lib/celestialCalendar";
import { getCelestialData } from "../src/lib/celestialMechanics";
import { getCurrentMoonSign } from "../src/lib/astro/currentSky";

const fmt = (d: Date) => `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]} ${d.getDate()}`;

test("month card puts December 2026's Full and New Moon on the Central-time day", () => {
  const m = getMonthData(2026, 11);
  // Full Moon Dec 23, 7:28 PM CT; New Moon Dec 8, 6:52 PM CT.
  assert.equal(m.overview.fullMoon, "Dec 23");
  assert.equal(m.overview.newMoon, "Dec 8");
  const full = m.events.find((e) => e.name === "Full Moon");
  assert.ok(full && /Full Moon in Cancer/.test(full.detail), "Dec 23 Full Moon is in Cancer");
});

test("every month of 2027: Full and New Moon dates and signs match the exact moments", () => {
  for (let month = 0; month < 12; month++) {
    const m = getMonthData(2027, month);
    const start = new Date(2027, month, 1), end = new Date(2027, month + 1, 1);
    const fulls: string[] = [], news: string[] = [];
    let q = Astronomy.SearchMoonQuarter(start);
    while (q.time.date < end) {
      const sign = getCurrentMoonSign(q.time.date).full;
      if (q.quarter === 2) fulls.push(fmt(q.time.date));
      if (q.quarter === 0) news.push(fmt(q.time.date));
      if (q.quarter === 0 || q.quarter === 2) {
        const name = q.quarter === 2 ? "Full Moon" : "New Moon";
        const ev = m.events.find((e) => e.name === name && e.date.getDate() === q.time.date.getDate());
        assert.ok(ev, `${name} on ${fmt(q.time.date)} is listed`);
        assert.match(ev!.detail, new RegExp(`${name} in ${sign}\\.`), `${name} ${fmt(q.time.date)} named ${sign}`);
      }
      q = Astronomy.NextMoonQuarter(q);
    }
    if (fulls.length) assert.equal(m.overview.fullMoon, fulls[0], `month ${month + 1} full`);
    if (news.length) assert.equal(m.overview.newMoon, news[0], `month ${month + 1} new`);
  }
});

test("Full Jan 22 2027 is in Leo, not Cancer (the sign at the moment, not at midnight)", () => {
  const ev = getMonthData(2027, 0).events.find((e) => e.name === "Full Moon");
  assert.match(ev!.detail, /Full Moon in Leo\./);
});

test("a principal phase is named on its own day only", () => {
  assert.equal(getMoonPhase(new Date("2026-12-22T12:00")).label, "Waxing Gibbous");
  assert.equal(getMoonPhase(new Date("2026-12-23T09:00")).label, "Full Moon");
  assert.equal(getMoonPhase(new Date("2026-12-25T12:00")).label, "Waning Gibbous");
  assert.equal(getMoonPhase(new Date("2027-01-07T12:00")).label, "New Moon");
  assert.equal(getMoonPhase(new Date("2027-01-06T12:00")).label, "Waning Crescent");
});

test("filling or thinning turns at the exact Full Moon, not at the phase name", () => {
  assert.equal(getMoonPhase(new Date("2026-12-23T09:00")).waxing, true);
  assert.equal(getMoonPhase(new Date("2026-12-23T21:00")).waxing, false);
  assert.equal(getMoonPhase(new Date("2027-01-06T12:00")).waxing, false);
});

test("the garden doesn't say to plant the day before a New Moon", () => {
  const tips = getGardenTips(new Date("2027-01-06T09:00"), 30);
  assert.ok(!tips.bestDays.some((d) => /Plant leafy|Sow seeds/.test(d.activity)), JSON.stringify(tips.bestDays));
});

test("rituals keep the broad Full Moon window", () => {
  assert.equal(broadPhaseKey(0.53), "full");
  assert.equal(broadPhaseKey(0.97), "new");
});

test("a suggestion picked by the Moon's new sign is explained by that sign", () => {
  const d = getActivityDetail("Nurturing an important relationship", "good", new Date("2026-12-23T20:20"), "Cancer");
  const moon = d.factors.find((f) => f.icon === "moon" && /Moon in/.test(f.label))!;
  assert.match(moon.description, /Cancer Moon/);
  assert.match(moon.label, /Moon in Cancer from 3:58 PM/);
});

test("a place's sunrise is told on that place's clock", () => {
  // New York, Dec 23 2026: timeanddate gives 7:17 AM / 4:33 PM Eastern.
  const ny = getCelestialData(new Date("2026-12-23T20:00"), 40.7128, -74.006, "America/New_York");
  assert.match(ny.sunrise, /^7:1[78] AM$/);
  assert.match(ny.sunset, /^4:3[34] PM$/);
  // Austin on its own (Central) clock: 7:24 AM / 5:36 PM.
  const austin = getCelestialData(new Date("2026-12-23T09:00"), 30.2672, -97.7431, "America/Chicago");
  assert.match(austin.sunrise, /^7:2[45] AM$/);
});

test("phones don't download the laptop screens", () => {
  const layout = readFileSync("src/app/(tabs)/layout.tsx", "utf8");
  assert.doesNotMatch(layout, /^import Web\w+ from "@\/components\/web\//m);
  assert.match(layout, /const WebAlmanac = dynamic\(/);
});

test("Happening now and Moon & body lore carry no emoji", () => {
  const emoji = /[\u{1F300}-\u{1FAFF}]|\uFE0F/u;
  const hn = readFileSync("src/components/almanac/HappeningNow.tsx", "utf8");
  assert.doesNotMatch(hn, /emoji=\{moon\.lore/);
  const bt = readFileSync("src/lib/bodyTiming.ts", "utf8");
  assert.doesNotMatch(bt, emoji);
});

test("quarters in a month are in order and inside it", () => {
  const qs = moonQuartersInMonth(2027, 7);
  assert.ok(qs.length >= 4);
  for (const q of qs) assert.equal(q.day.getMonth(), 7);
  assert.equal(qs.filter((q) => q.quarter === 0).length, 2, "August 2027 has two New Moons");
});

test("the month's best window never starts on a day that has already passed", async () => {
  const { getMonthData } = await import("../src/lib/almanacData");
  for (const day of [5, 15, 23, 30]) {
    const now = new Date(2026, 11, day, 12);
    const m = getMonthData(2026, 11, undefined, now);
    const first = Number(m.overview.bestWindow.match(/(\d+)/)![1]);
    assert.ok(first >= day, `on Dec ${day} the window was ${m.overview.bestWindow}`);
    if (day > 8) assert.match(m.overview.body, /the next New Moon/);
  }
  // Looking at a later month, the whole month counts.
  const jan = getMonthData(2027, 0, undefined, new Date(2026, 11, 23, 12));
  assert.ok(jan.overview.bestWindow.length > 0);
});

test("on the Full and New Moon days the words name the phase, not which side of the exact moment it is", async () => {
  const { moonDaySentence } = await import("../src/lib/almanacVoice");
  const { getGoodForToday, getHoldOffToday } = await import("../src/lib/almanacData");
  const { getMoonPhase } = await import("../src/lib/celestialCalendar");
  for (const [iso, phase, wrong] of [
    ["2026-12-23T09:00:00", "full", /thinner|fuller|waxing|waning/i],
    ["2026-12-23T21:00:00", "full", /thinner|fuller|waxing|waning/i],
    ["2027-01-07T09:00:00", "new", /thinner|fuller|waxing|waning/i],
    ["2027-01-07T21:00:00", "new", /thinner|fuller|waxing|waning/i],
  ] as const) {
    const d = new Date(iso);
    const ph = getMoonPhase(d);
    assert.equal(ph.phase, phase, iso);
    assert.doesNotMatch(moonDaySentence(ph.phase, ph.fraction! < 0.5), wrong, iso);
    assert.doesNotMatch(getGoodForToday(d).why, wrong, iso);
    assert.doesNotMatch(getHoldOffToday(d).reason ?? "", wrong, iso);
  }
  assert.match(moonDaySentence("waxing-gibbous", true), /fuller/);
  assert.match(moonDaySentence("waning-crescent", false), /thinner/);
});

test("only the Full Moon's own day reads 100% and only the New Moon's own day reads 0%", async () => {
  const { getMoonPhase } = await import("../src/lib/celestialCalendar");
  for (let h = 0; h < 24 * 400; h += 7) {
    const d = new Date(2026, 11, 1, 0, 0, 0); d.setHours(h);
    const m = getMoonPhase(d);
    if (m.illumination === 100) assert.equal(m.phase, "full", d.toString());
    if (m.illumination === 0) assert.equal(m.phase, "new", d.toString());
  }
});
