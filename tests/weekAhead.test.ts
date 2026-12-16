import test from "node:test";
import assert from "node:assert/strict";

import { skyEventsBetween, weekStartCentral, weekWindow, weekLabel, centralWhen } from "../src/lib/weekAhead/sky";
import { signCards, signsLine, normalizeSign } from "../src/lib/newsletter/personalize";
import { weeklyEmail, esc } from "../src/lib/newsletter/email";

/**
 * The week of December 21 to 27, 2026 is the sample on the design page, checked
 * against a second ephemeris (PyEphem). If these drift, either astronomy-engine
 * changed or the event search broke, and a published post would be wrong.
 */
const monday = weekStartCentral(new Date("2026-12-19T15:00:00Z")); // a Saturday morning

test("the week starts on the coming Monday at Central midnight", () => {
  assert.equal(monday.toISOString(), "2026-12-21T06:00:00.000Z");
  assert.equal(weekLabel(monday), "December 21 to 27");
});

test("a Monday is its own week start", () => {
  assert.equal(weekStartCentral(new Date("2026-12-21T18:00:00Z")).toISOString(), "2026-12-21T06:00:00.000Z");
});

test("a week across a month boundary names both months", () => {
  assert.equal(weekLabel(weekStartCentral(new Date("2026-12-26T15:00:00Z"))), "December 28 to January 3");
});

test("the Dec 21 to 27 sky has the solstice, the Full Moon in Cancer and Mercury's moves", () => {
  const { start, end } = weekWindow(monday);
  const ev = skyEventsBetween(start, end);
  const find = (label: string) => ev.find((e) => e.label === label);
  const near = (iso: string | undefined, target: string, minutes: number) =>
    assert.ok(iso && Math.abs(Date.parse(iso) - Date.parse(target)) < minutes * 60000, `${iso} vs ${target}`);

  near(find("Sun moves into Capricorn")?.at, "2026-12-21T20:50:00Z", 5);
  near(find("Full Moon in Cancer")?.at, "2026-12-24T01:28:00Z", 5);
  near(find("Mercury moves into Capricorn")?.at, "2026-12-25T18:20:00Z", 15);
  near(find("Mercury trines Jupiter")?.at, "2026-12-23T18:00:00Z", 30);
  near(find("Sun squares Neptune")?.at, "2026-12-23T11:30:00Z", 30);
  assert.ok(!ev.some((e) => e.bodies.includes("Moon") && e.kind === "aspect"), "Moon aspects are left out");
  const times = ev.map((e) => e.at);
  assert.deepEqual(times, [...times].sort(), "events are in time order");
});

test("Central times read the way a person says them", () => {
  const w = centralWhen("2026-12-24T01:28:00Z");
  assert.equal(w.weekday, "Wed");
  assert.equal(w.day, "Dec 23");
  assert.equal(w.time, "7:28 PM");
});

const SIGNS = { Aries: "A", Scorpio: "S", Cancer: "C", Leo: "L" };

test("Rising comes first and a shared sign gets one card", () => {
  const cards = signCards({ sun: "Scorpio", moon: "scorpio", rising: "Aries" }, SIGNS);
  assert.deepEqual(cards.map((c) => [c.sign, c.heading]), [["Aries", "Your Rising"], ["Scorpio", "Your Sun and Moon"]]);
  assert.ok(cards[1].moonNote);
  assert.equal(signsLine({ sun: "Scorpio", moon: "Scorpio", rising: "Aries" }), "Aries Rising, Scorpio Sun and Moon");
});

test("three different signs get three cards; unknown placements are skipped", () => {
  assert.equal(signCards({ sun: "Leo", moon: "Cancer", rising: "Aries" }, SIGNS).length, 3);
  assert.deepEqual(signCards({ sun: "Leo", moon: null, rising: "not sure" }, SIGNS).map((c) => c.heading), ["Your Sun"]);
  assert.equal(normalizeSign(" SCORPIO "), "Scorpio");
  assert.equal(normalizeSign("Ophiuchus"), null);
});

test("the email escapes names and post text", () => {
  const { html, text } = weeklyEmail(
    { sun: "Leo", moon: null, rising: null, first_name: "<b>T</b>" },
    { slug: "week-ahead-2026-12-21", title: "t", intro: "Fish & <chips>", signs: SIGNS, dates_to_know: ["Mon"], week_label: "December 21 to 27" },
    { unsubscribe: "https://x.test/u?token=a", manage: "https://x.test/m?token=a" }, "PO Box 1, Town, TX",
  );
  assert.ok(!html.includes("<b>T</b>") && html.includes(esc("<b>T</b>")));
  assert.ok(html.includes("Fish &amp; &lt;chips&gt;"));
  assert.ok(html.includes("PO Box 1, Town, TX") && html.includes("https://x.test/u?token=a"));
  assert.ok(text.includes("Unsubscribe: https://x.test/u?token=a"));
});
