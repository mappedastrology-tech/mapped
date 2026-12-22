/**
 * The winter holidays that run over several nights (Dec 2026).
 *
 * Taylor missed the Rauhnächte because the app had no multi-night holidays,
 * no heads-up before one, and dropped anything that crossed New Year. These
 * pin the fixes.
 */
import "./helpers/supabaseEnv";
import test from "node:test";
import assert from "node:assert/strict";

import {
  getCelestialEvents,
  getDailyEnergy,
  eventSpanDay,
  eventPrepDue,
} from "../src/lib/celestialCalendar";
import { ALL_RITUALS, ritualsForEvent, ritualKind, RITUAL_KINDS } from "../src/lib/ritualCatalog";
import { WINTER_FOLK_RITUALS } from "../src/lib/ritualFolkWinter";
import { getDailyRituals } from "../src/lib/rituals";

const ids = (es: { id: string }[]) => es.map((e) => e.id);

test("the rough nights run Christmas night to January 5, across New Year", () => {
  const rauh = getCelestialEvents(2026).find((e) => e.id === "rauhnachte-2026")!;
  assert.ok(rauh, "Rauhnächte are on the calendar");
  assert.equal(rauh.date.toDateString(), new Date(2026, 11, 25).toDateString());
  assert.equal(rauh.endDate!.toDateString(), new Date(2027, 0, 5).toDateString());

  assert.equal(eventSpanDay(rauh, new Date(2026, 11, 25))?.label, "Night 1 of 12");
  assert.equal(eventSpanDay(rauh, new Date(2026, 11, 28))?.label, "Night 4 of 12");
  assert.equal(eventSpanDay(rauh, new Date(2027, 0, 5))?.label, "Night 12 of 12");
  assert.equal(eventSpanDay(rauh, new Date(2027, 0, 6)), null);

  // On January 3 the event belongs to last year's list; it must still show.
  assert.ok(ids(getDailyEnergy(new Date(2027, 0, 3)).currentEvents).includes("rauhnachte-2026"));
});

test("late December can see January's wassail nights", () => {
  const up = ids(getDailyEnergy(new Date(2026, 11, 20)).upcomingEvents);
  assert.ok(up.includes("twelfth-night-2027"));
  assert.ok(up.includes("old-twelfth-night-2027"));
});

test("Saturnalia and the twelve nights of Yule count their days", () => {
  const now = getDailyEnergy(new Date(2026, 11, 17));
  assert.ok(ids(now.currentEvents).includes("saturnalia-2026"));
  const sat = now.currentEvents.find((e) => e.id === "saturnalia-2026")!;
  assert.equal(eventSpanDay(sat, new Date(2026, 11, 19))?.label, "Day 3 of 7");
  const yule12 = getCelestialEvents(2026).find((e) => e.id === "twelve-nights-yule-2026")!;
  assert.equal(eventSpanDay(yule12, new Date(2026, 11, 31))?.label, "Night 12 of 12");
});

test("the 13 wishes get two weeks' notice, other holidays one", () => {
  const rauh = getCelestialEvents(2026).find((e) => e.id === "rauhnachte-2026")!;
  assert.equal(eventPrepDue(rauh, new Date(2026, 11, 11)), true);
  assert.equal(eventPrepDue(rauh, new Date(2026, 11, 10)), false);
  assert.equal(eventPrepDue(rauh, new Date(2026, 11, 25)), false, "not once it has started");
  const mothers = getCelestialEvents(2026).find((e) => e.id === "mothers-night-2026")!;
  assert.equal(eventPrepDue(mothers, new Date(2026, 11, 13)), true);
  assert.equal(eventPrepDue(mothers, new Date(2026, 11, 12)), false);
});

test("every event that points at written rituals has some", () => {
  for (const e of getCelestialEvents(2026)) {
    if (!e.ritualEvent) continue;
    assert.ok(ritualsForEvent(e.ritualEvent).length > 0, `${e.id} -> ${e.ritualEvent}`);
  }
});

test("the winter batch is varied, and not candles", () => {
  const kinds = new Set(WINTER_FOLK_RITUALS.map((r) => ritualKind(r)));
  assert.ok(kinds.size >= 8, `only ${kinds.size} kinds`);
  for (const r of WINTER_FOLK_RITUALS) {
    assert.ok(r.kind, `${r.id} has a kind`);
    assert.ok(r.eventType, `${r.id} has an occasion`);
    assert.doesNotMatch((r.toolsNeeded ?? []).join(" "), /\bcandle/i, `${r.id} needs a candle`);
  }
  assert.ok(ritualsForEvent("full-moon").some((r) => ritualKind(r) === "knots"), "a string ritual for the full moon");
});

test("every ritual has a kind the browse filter knows", () => {
  const known = new Set(RITUAL_KINDS.map((k) => k.key));
  for (const r of ALL_RITUALS) assert.ok(known.has(ritualKind(r)), r.id);
});

test("during the rough nights, the featured ritual is one written for them", () => {
  const featured = getDailyRituals(new Date(2026, 11, 28)).featured;
  const written = new Set(
    ["rauhnachte", "twelve-nights-yule"].flatMap((t) => ritualsForEvent(t).map((r) => r.id)),
  );
  assert.ok(written.has(featured.id), `featured ${featured.id}`);
});
