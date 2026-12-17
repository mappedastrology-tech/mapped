/**
 * The snapshot the Home Screen and Lock Screen widgets read. The widgets can't
 * run the app's code, so whatever this builds is all they will ever show:
 * seven days of sky, the reading for the day it was written for, and nothing
 * that could sign anyone in.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  buildWidgetData,
  buildWidgetDay,
  phaseKeyFor,
  MOON_SIGN_LINE,
  MOON_SIGN_WORD,
  PHASES,
  WIDGET_DATA_VERSION,
} from "../src/lib/widgets/widgetData";
import { getMoonLongitude } from "../src/lib/astro/currentSky";

const NOW = new Date(2026, 11, 16, 9, 30); // Dec 16, 2026, 9:30 local
const SIGNS = Object.keys(MOON_SIGN_LINE);

test("seven days, starting today, one local day apart", () => {
  const d = buildWidgetData({ now: NOW, cardSalt: 7 });
  assert.equal(d.v, WIDGET_DATA_VERSION);
  assert.equal(d.days.length, 7);
  assert.equal(d.days[0].date, "2026-12-16");
  assert.equal(d.days[6].date, "2026-12-22");
  const dates = new Set(d.days.map((x) => x.date));
  assert.equal(dates.size, 7);
});

test("every day has plain words filled in", () => {
  const d = buildWidgetData({ now: NOW, cardSalt: 7 });
  for (const day of d.days) {
    assert.ok(SIGNS.includes(day.moonSign), day.moonSign);
    assert.equal(day.moonSignLine, MOON_SIGN_LINE[day.moonSign]);
    assert.equal(day.phaseName, PHASES[day.phase].name);
    assert.ok(day.word.length > 0 && day.word.length <= 8, `"${day.word}" fits under a moon`);
    assert.ok(day.lit >= 0 && day.lit <= 100);
    assert.ok(day.card.name.length > 0);
    assert.ok(day.goodFor.length <= 2);
  }
});

test("the full and new moon days say what to do, not the sign word", () => {
  for (let i = 0; i < 40; i++) {
    const day = buildWidgetDay(new Date(2026, 11, 1 + i), 3);
    if (day.phase === "full") assert.equal(day.word, "Let go");
    else if (day.phase === "new") assert.equal(day.word, "Begin");
    else assert.equal(day.word, MOON_SIGN_WORD[day.moonSign]);
  }
});

test("phase buckets cover the whole month", () => {
  assert.equal(phaseKeyFor(0), "new");
  assert.equal(phaseKeyFor(0.25), "first-quarter");
  assert.equal(phaseKeyFor(0.5), "full");
  assert.equal(phaseKeyFor(0.75), "last-quarter");
  assert.equal(phaseKeyFor(0.99), "new");
});

test("sign changes are in the future, in order, and land on the new sign", () => {
  const d = buildWidgetData({ now: NOW, cardSalt: 7 });
  assert.ok(d.signChanges.length >= 3);
  let last = NOW.getTime();
  for (const c of d.signChanges) {
    const t = Date.parse(c.at);
    assert.ok(t > last, "after the one before");
    last = t;
    // A minute after the change the moon is in the new sign.
    const lon = getMoonLongitude(new Date(t + 60_000));
    assert.equal(SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)], c.sign);
  }
});

test("next full and new moon are both ahead and sorted", () => {
  const d = buildWidgetData({ now: NOW, cardSalt: 7 });
  const kinds = d.moonEvents.map((e) => e.kind).sort();
  assert.deepEqual(kinds, ["full", "new"]);
  assert.ok(Date.parse(d.moonEvents[0].at) <= Date.parse(d.moonEvents[1].at));
  for (const e of d.moonEvents) assert.ok(Date.parse(e.at) > NOW.getTime());
});

test("the reading is kept only with the day it was written for", () => {
  const withReading = buildWidgetData({
    now: NOW,
    cardSalt: 7,
    horoscope: { headline: "Say the thing you've been holding back", vibes: ["text her back"], avoid: ["doom scrolling"] },
    horoscopeDate: "2026-12-16",
  });
  assert.equal(withReading.personal?.date, "2026-12-16");
  assert.equal(withReading.personal?.headline, "Say the thing you've been holding back.");
  assert.ok(withReading.personal?.doLine.startsWith("Text her back"));
  assert.ok(withReading.personal?.avoidLine.startsWith("Doom scrolling"));

  const noDate = buildWidgetData({ now: NOW, cardSalt: 7, horoscope: { headline: "Hi" } });
  assert.equal(noDate.personal, null);
  const none = buildWidgetData({ now: NOW, cardSalt: 7 });
  assert.equal(none.personal, null);
});

test("the same day and person always get the same card", () => {
  const a = buildWidgetData({ now: NOW, cardSalt: 11 });
  const b = buildWidgetData({ now: new Date(2026, 11, 16, 22, 0), cardSalt: 11 });
  assert.equal(a.days[0].card.id, b.days[0].card.id);
});

test("the snapshot carries no sign-in, token or account detail", () => {
  const d = buildWidgetData({
    now: NOW,
    cardSalt: 7,
    horoscope: { headline: "Rest", vibes: ["nap"], avoid: ["noise"] },
    horoscopeDate: "2026-12-16",
    journalStreak: 4,
  });
  const json = JSON.stringify(d);
  assert.ok(json.length < 200_000, "fits the native size limit");
  for (const bad of [/token/i, /session/i, /password/i, /email/i, /user_?id/i, /supabase/i, /bearer/i]) {
    assert.doesNotMatch(json, bad);
  }
  assert.deepEqual(Object.keys(d).sort(), [
    "days", "generatedAt", "journalStreak", "moonEvents", "personal", "signChanges", "streakDate", "v",
  ]);
});
