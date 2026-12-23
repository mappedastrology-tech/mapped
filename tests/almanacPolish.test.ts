/**
 * The Almanac review of Dec 23, 2026: the week view keeps seven different
 * days when the clocks change, the quiet-Moon line says when, "For your
 * chart" reads the reader's own transits, and the homepage example days are
 * the real next three days.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getWeekData, getHoldOffToday, getGoodForToday, getVoidOfCourseMoon } from "../src/lib/almanacData";
import { aspectSentence, aspectForPlanet, headlineAspect } from "../src/lib/almanacPersonal";
import { buildExampleDays } from "../src/components/home/liveExampleDays";

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

test("the week view has seven different days in the weeks the clocks change", () => {
  for (const anchor of [new Date(2027, 2, 17), new Date(2027, 10, 7), new Date(2027, 10, 10), new Date(2026, 10, 3)]) {
    const week = getWeekData(anchor);
    assert.equal(week.days[0].date.getDay(), 0, `${anchor.toDateString()} starts on a Sunday`);
    for (let i = 1; i < 7; i++) {
      const expected = new Date(week.days[0].date.getFullYear(), week.days[0].date.getMonth(), week.days[0].date.getDate() + i);
      assert.ok(sameDay(week.days[i].date, expected), `${anchor.toDateString()}: day ${i} is ${week.days[i].date.toDateString()}`);
    }
    assert.ok(week.days.some((d) => sameDay(d.date, anchor)), `${anchor.toDateString()} is in its own week`);
  }
});

test("the quiet-Moon hold-off line says when, and Good for doesn't suggest starting during a quiet day", () => {
  for (let i = 0; i < 60; i++) {
    const d = new Date(2027, 0, 1 + i);
    const hold = getHoldOffToday(d).items.map((x) => x.activity);
    assert.ok(!hold.includes("Starting anything you want to last"), d.toDateString());
    const quiet = hold.find((x) => x.startsWith("Starting anything new"));
    if (quiet) assert.match(quiet, /\d{1,2}:\d{2} [AP]M/, quiet);
    const voc = getVoidOfCourseMoon(d);
    const wake0 = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 8).getTime();
    const wake1 = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 22).getTime();
    if (voc && Math.min(wake1, voc.endAt.getTime()) - Math.max(wake0, voc.startAt.getTime()) > (wake1 - wake0) / 2) {
      const good = getGoodForToday(d).activities.map((x) => x.activity.toLowerCase());
      assert.ok(!good.some((g) => /^starting a (new project|home improvement)/.test(g)), `${d.toDateString()}: ${good.join(", ")}`);
    }
  }
});

test("For your chart turns an aspect into what it means, and only for the planet it concerns", () => {
  const aspects = [
    { transitPlanet: "Mars", natalPlanet: "Venus", aspect: "square", orb: 1.2 },
    { transitPlanet: "Moon", natalPlanet: "Mercury", aspect: "trine", orb: 0.4 },
  ];
  const s = aspectSentence(aspects[0]);
  assert.match(s, /rubs against your Venus/);
  assert.match(s, /birth chart/);
  assert.doesNotMatch(s, /square|orb|°/);
  assert.equal(headlineAspect(aspects)?.transitPlanet, "Moon");
  assert.equal(aspectForPlanet(aspects, "Venus")?.transitPlanet, "Mars");
  assert.equal(aspectForPlanet(aspects, "Saturn"), null);
  const page = readFileSync("src/app/(tabs)/almanac/AlmanacPageContent.tsx", "utf8");
  assert.doesNotMatch(page, /mapped:transits/);
});

test("the homepage example days are today and the two days after", () => {
  const now = new Date(2027, 4, 10, 9);
  const days = buildExampleDays(now);
  assert.deepEqual(days.map((d) => d.label).slice(0, 2), ["Today", "Tomorrow"]);
  assert.equal(days.length, 3);
  for (const d of days) {
    assert.ok(d.goodFor.length > 0 && d.holdOff.length > 0);
    assert.ok(d.moonTheme.endsWith("."));
    assert.doesNotMatch(d.horoscope, /one moment at a time/);
  }
});

test("almanac copy says what the sky means, not only what it does", () => {
  const data = readFileSync("src/lib/almanacData.ts", "utf8");
  assert.doesNotMatch(data, /depths · rest & reflect|deepening as it travels|natal Saturn|launch window|Station \+ void Moon/);
  const page = readFileSync("src/app/(tabs)/almanac/AlmanacPageContent.tsx", "utf8");
  assert.doesNotMatch(page, /today is \$\{ruler\.planet\}'s day|text-\[(8|9|9\.5|10|10\.5)px\]|"90vh"/);
  assert.doesNotMatch(page, /plain words/i);
});
