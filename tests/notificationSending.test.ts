/**
 * The sender: whose hour it is, how often, and what is true today.
 *
 * Each of these replaced something that was written down and not enforced. The
 * delivery-time setting existed on a settings screen and was never read; the
 * frequency caps existed as functions with no callers; the sky events existed
 * only in a strategy document.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { localNow, candidatesFor, houseOf } from "../src/app/api/cron/notifications/route";
import {
  DEFAULT_PREFERENCES, exceedsCaps, dailyReadingBlocked, isQuietHour,
  groupEnabled, setGroup, getPriority,
  CAP_PER_WEEK, type SentNotification, type NotificationPreferences,
} from "../src/lib/notifications/catalogue";
import { stationsOn, ingressesOn, eclipseOn, eclipseSeasonOpensOn, solarReturnInstant } from "../src/lib/notifications/skyEvents";
import type { ChartRow } from "../src/lib/notifications/transitPush";

const CHART: ChartRow = {
  user_id: "t",
  planets: [
    { name: "Sun", sign: "Aries", absPosition: 15 },
    { name: "Moon", sign: "Cancer", absPosition: 100 },
    { name: "Mercury", sign: "Aries", absPosition: 25 },
    { name: "Venus", sign: "Taurus", absPosition: 45 },
    { name: "Mars", sign: "Leo", absPosition: 135 },
    { name: "Jupiter", sign: "Libra", absPosition: 195 },
    { name: "Saturn", sign: "Capricorn", absPosition: 285 },
  ],
  houses: Array.from({ length: 12 }, (_, i) => ({ number: i + 1, sign: "Aries", absPosition: i * 30 })),
  zodiac_system: "tropical",
  ayanamsa: "lahiri",
};

/* ─── Whose hour is it ─── */

test("7 PM means their 7 PM, not the server's", () => {
  // 2026-09-16 00:00 UTC is still the evening of the 15th in Chicago.
  const at = new Date("2026-09-16T00:00:00Z");
  assert.equal(localNow(at, "America/Chicago").hour, 19);
  assert.equal(localNow(at, "America/Chicago").ymd, "2026-09-15");
  assert.equal(localNow(at, "UTC").hour, 0);
  assert.equal(localNow(at, "UTC").ymd, "2026-09-16");
  assert.equal(localNow(at, "Asia/Tokyo").hour, 9);
  assert.equal(localNow(at, "Asia/Tokyo").ymd, "2026-09-16");
});

test("an unknown timezone falls back to UTC instead of throwing", () => {
  const at = new Date("2026-09-16T00:00:00Z");
  assert.equal(localNow(at, "Mars/Olympus_Mons").hour, localNow(at, "UTC").hour);
  assert.equal(localNow(at, null).hour, localNow(at, "UTC").hour);
});

test("the old fixed hour would have reached nobody at their chosen time", () => {
  // 14:00 UTC, which is what every user used to get, against the default 7 PM.
  const at = new Date("2026-09-16T14:00:00Z");
  for (const tz of ["America/Chicago", "America/Los_Angeles", "Europe/London", "Asia/Tokyo"]) {
    assert.notEqual(localNow(at, tz).hour, DEFAULT_PREFERENCES.preferred_hour, tz);
  }
  // and in Tokyo it landed inside quiet hours
  assert.equal(isQuietHour(localNow(at, "Asia/Tokyo").hour), true);
});

/* ─── How often ─── */

const ago = (days: number) => new Date(Date.now() - days * 86400000).toISOString();

test("the caps are enforced against a real log", () => {
  const now = new Date();
  assert.equal(exceedsCaps([], now), false);
  assert.equal(exceedsCaps([{ category: "full_moon", sent_at: ago(0.2) }], now), true, "one a day");

  const four: SentNotification[] = [1, 2, 3, 4].map((d) => ({ category: "full_moon", sent_at: ago(d) }));
  assert.equal(four.length, CAP_PER_WEEK);
  assert.equal(exceedsCaps(four, now), true, "four a week");

  const three: SentNotification[] = [2, 3, 4].map((d) => ({ category: "full_moon", sent_at: ago(d) }));
  assert.equal(exceedsCaps(three, now), false);

  const ten: SentNotification[] = Array.from({ length: 10 }, (_, i) => ({ category: "full_moon", sent_at: ago(8 + i * 2) }));
  assert.equal(exceedsCaps(ten, now), true, "ten a month");
});

test("the daily reading is exempt from the caps, and alerts never block it", () => {
  // It is anticipated content someone asked for, not an interruption — capping
  // it at four a week would just make it erratic.
  const now = new Date();
  const week: SentNotification[] = [1, 2, 3, 4].map((d) => ({ category: "daily_content", sent_at: ago(d) }));
  assert.equal(dailyReadingBlocked(week, now), false);
  // Alerts never block it: the horoscope is its own thing now.
  assert.equal(dailyReadingBlocked([{ category: "full_moon", sent_at: ago(0.1) }], now), false);
});

test("the daily reading arrives every day, not every other day", () => {
  // Yesterday's 7 PM push lands a few seconds after the hour, so at today's
  // 7 PM run it is just under 24 hours old.
  const now = new Date("2026-12-17T01:00:05Z");
  const yesterday = [{ category: "daily_content" as const, sent_at: "2026-12-16T01:00:59Z" }];
  assert.equal(dailyReadingBlocked(yesterday, now), false);
  // Two on the same evening are still blocked.
  assert.equal(dailyReadingBlocked([{ category: "daily_content", sent_at: "2026-12-16T23:00:00Z" }], now), true);
});

test("daily readings do not use up the budget for real sky events", () => {
  const now = new Date();
  const month: SentNotification[] = Array.from({ length: 25 }, (_, i) => ({ category: "daily_content", sent_at: ago(1 + i) }));
  assert.equal(exceedsCaps(month, now), false, "a full moon still gets through");
  const withEvents = month.concat([2, 3, 4, 5].map((d) => ({ category: "full_moon" as const, sent_at: ago(d + 0.5) })));
  assert.equal(exceedsCaps(withEvents, now), true, "four real interruptions a week is still the limit");
});

test("quiet hours cover the night and nothing else", () => {
  for (const h of [22, 23, 0, 3, 6]) assert.equal(isQuietHour(h), true, String(h));
  for (const h of [7, 9, 12, 19, 21]) assert.equal(isQuietHour(h), false, String(h));
});

/* ─── Groups ─── */

test("a group switch restores that group's defaults, not everything in it", () => {
  // Turning "The sky" on should not opt someone into the second-order beats
  // that are deliberately off.
  const off = setGroup(DEFAULT_PREFERENCES, "sky", false);
  assert.equal(groupEnabled(off, "sky"), false);
  assert.equal(groupEnabled(off, "chart"), true, "other groups untouched");

  const on = setGroup(off, "sky", true);
  assert.equal(on.full_moon, true);
  assert.equal(on.new_moon_act, false, "the act beat stays off");
  assert.equal(on.retrograde_shadow, false, "shadow periods stay off");
});

test("the learning streak is off unless someone asks for it", () => {
  // It is the app talking about itself rather than about the sky or the chart.
  assert.equal(DEFAULT_PREFERENCES.learning_reminder, false);
  assert.equal(DEFAULT_PREFERENCES.daily_content, false);
});

/* ─── What is true today ─── */

test("the rarest thing wins when two are true at once", () => {
  assert.ok(getPriority("solar_return") < getPriority("full_moon"));
  assert.ok(getPriority("eclipses") < getPriority("new_moon"));
  assert.ok(getPriority("major_transits") < getPriority("journal_checkin"));
  assert.ok(getPriority("daily_content") > getPriority("practice_reminders"));
});

test("an ordinary day produces nothing at all", () => {
  // The default is silence. If this starts returning something on a random
  // Tuesday, the budget is being spent on manufactured reasons to open the app.
  const quiet = new Date(2026, 8, 18);   // no moon peak, no station, no eclipse
  const prefs: NotificationPreferences = { ...DEFAULT_PREFERENCES };
  assert.deepEqual(candidatesFor(quiet, prefs, CHART, undefined).map((c) => c.category), []);
});

test("a whole year stays inside the budget", () => {
  // Roughly three a fortnight for someone who has not opted into the daily
  // reading, which is the whole design.
  const prefs: NotificationPreferences = { ...DEFAULT_PREFERENCES };
  let total = 0;
  const start = new Date(2026, 0, 1);
  for (let i = 0; i < 365; i++) {
    const day = new Date(start.getTime() + i * 86400000);
    if (candidatesFor(day, prefs, CHART, undefined).length > 0) total++;
  }
  assert.ok(total >= 40 && total <= 110, `${total} notification days a year is outside the intended range`);
});

/** Every calendar day of a year, as the app's "day" shape (local fields). */
function daysOf(year: number): Date[] {
  const out: Date[] = [];
  for (let d = new Date(year, 0, 1); d.getFullYear() === year; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    out.push(d);
  }
  return out;
}
const md = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;

// These pass an explicit zone, so they hold on any machine — run the suite
// with TZ=UTC, TZ=Asia/Tokyo and TZ=America/Chicago and they must all agree.

test("the sky events are the ones that actually happened in 2026, on each reader's day", () => {
  // Swiss Ephemeris: Mercury stations retrograde 26 Feb 06:48, 29 Jun 17:35
  // and 24 Oct 07:12 UT; Venus 3 Oct 07:15 UT; Venus stations direct
  // 14 Nov 00:27 UT — which is still the evening of 13 Nov in Chicago.
  const stationsIn = (tz: string) => {
    const out: string[] = [];
    for (const d of daysOf(2026)) for (const s of stationsOn(d, tz)) out.push(`${md(d)} ${s.planet} ${s.direction}`);
    return out;
  };
  for (const tz of ["UTC", "America/Chicago"]) {
    const stations = stationsIn(tz);
    assert.ok(stations.includes("2/26 Mercury retrograde"), `${tz}: ${stations.join(", ")}`);
    assert.ok(stations.includes("6/29 Mercury retrograde"), tz);
    assert.ok(stations.includes("10/24 Mercury retrograde"), tz);
    assert.ok(stations.includes("10/3 Venus retrograde"), tz);
    // Mercury alone stations six times a year; this must not be empty, which
    // is exactly what happened when the longitude was heliocentric.
    assert.ok(stations.length >= 14, `only ${stations.length} stations in a year`);
  }
  assert.ok(stationsIn("UTC").includes("11/14 Venus direct"));
  assert.ok(stationsIn("America/Chicago").includes("11/13 Venus direct"));
});

test("the four 2026 eclipses land on their real days, and open two seasons", () => {
  // Swiss Ephemeris: 17 Feb 12:12 UT annular solar, 3 Mar 11:34 total lunar,
  // 12 Aug 17:46 total solar, 28 Aug 04:13 partial lunar. The last is the
  // evening of 27 Aug in Chicago, and a UTC server used to push it on the 28th.
  const run = (tz: string) => {
    const eclipses: string[] = [], seasons: string[] = [];
    for (const d of daysOf(2026)) {
      const e = eclipseOn(d, tz);
      if (e) eclipses.push(`${md(d)} ${e.kind}`);
      if (eclipseSeasonOpensOn(d, tz)) seasons.push(md(d));
    }
    return { eclipses, seasons };
  };
  const utc = run("UTC");
  assert.deepEqual(utc.eclipses, ["2/17 solar", "3/3 lunar", "8/12 solar", "8/28 lunar"]);
  assert.equal(utc.seasons.length, 2, `seasons: ${utc.seasons.join(", ")}`);
  const chicago = run("America/Chicago");
  assert.deepEqual(chicago.eclipses, ["2/17 solar", "3/3 lunar", "8/12 solar", "8/27 lunar"]);
  assert.equal(chicago.seasons.length, 2);
});

test("the eclipse types are the real ones, not swapped", () => {
  const types = (year: number) => daysOf(year)
    .map((d) => eclipseOn(d, "UTC"))
    .filter((e): e is NonNullable<typeof e> => !!e)
    .map((e) => `${e.at.toISOString().slice(0, 16)} ${e.label}`);
  assert.deepEqual(types(2026), [
    "2026-02-17T12:11 Annular Solar Eclipse",
    "2026-03-03T11:33 Total Lunar Eclipse",
    "2026-08-12T17:45 Total Solar Eclipse",
    "2026-08-28T04:12 Partial Lunar Eclipse",
  ]);
  assert.deepEqual(types(2027), [
    "2027-02-06T15:59 Annular Solar Eclipse",
    "2027-02-20T23:12 Penumbral Lunar Eclipse",
    "2027-07-18T16:02 Penumbral Lunar Eclipse",
    "2027-08-02T10:06 Total Solar Eclipse",
    "2027-08-17T07:13 Penumbral Lunar Eclipse",
  ]);
});

test("the sender asks about the person's day, not the server's", () => {
  // 28 Aug 2026, 04:13 UTC lunar eclipse. A Chicago user's "today" for it is
  // 27 Aug; candidatesFor must find it there and not on the 28th.
  const prefs: NotificationPreferences = { ...DEFAULT_PREFERENCES, eclipses: true };
  const cats = (d: Date, tz: string) => candidatesFor(d, prefs, CHART, undefined, tz).map((c) => c.category);
  assert.ok(cats(new Date(2026, 7, 27, 12), "America/Chicago").includes("eclipses"));
  assert.ok(!cats(new Date(2026, 7, 28, 12), "America/Chicago").includes("eclipses"));
  assert.ok(cats(new Date(2026, 7, 28, 12), "UTC").includes("eclipses"));
  // localNow hands the resolved zone through with the date.
  assert.equal(localNow(new Date(Date.UTC(2026, 7, 28, 4)), "America/Chicago").timeZone, "America/Chicago");
  assert.equal(localNow(new Date(Date.UTC(2026, 7, 28, 4)), "Not/AZone").timeZone, "UTC");
});

test("only the slow planets are announced changing sign", () => {
  let count = 0;
  const start = new Date(2026, 0, 1);
  for (let i = 0; i < 365; i++) {
    for (const g of ingressesOn(new Date(start.getTime() + i * 86400000))) {
      assert.ok(["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"].includes(g.planet), g.planet);
      count++;
    }
  }
  assert.ok(count <= 8, `${count} ingresses a year is too many to be the slow ones`);
});

test("a late-December birthday still gets its solar return", () => {
  // Natal Sun at 8° Capricorn (~29 Dec). The search used to start on
  // 20 Dec of the previous year, return LAST year's instant, and never fire.
  const at = solarReturnInstant(278, 2026);
  assert.equal(at.getUTCFullYear(), 2026);
  assert.equal(at.getUTCMonth(), 11);
  const day = new Date(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate(), 12);
  const prefs: NotificationPreferences = { ...DEFAULT_PREFERENCES, solar_return: true };
  const chart = { ...CHART, planets: [{ name: "Sun", sign: "Capricorn", absPosition: 278 }] };
  assert.ok(candidatesFor(day, prefs, chart, undefined, "UTC").some((c) => c.category === "solar_return"));
});

test("a solar return is one moment a year, exact to the minute", () => {
  const at = solarReturnInstant(15, 2026);       // natal Sun at 15 Aries
  assert.equal(at.getUTCFullYear(), 2026);
  assert.equal(at.getUTCMonth(), 3, "the Sun reaches 15 Aries in early April");
  // and the following year is within a day and a half of the same date
  const next = solarReturnInstant(15, 2027);
  const drift = Math.abs((next.getTime() - at.getTime()) / 86400000 - 365.25);
  assert.ok(drift < 1.5, `solar return drifted ${drift.toFixed(2)} days`);
});

test("house lookup degrades to something sayable when the chart has no houses", () => {
  // Someone without a birth time still gets transits; the copy must not render
  // "your undefined house".
  assert.equal(houseOf(undefined, 200), "1st");
  assert.equal(houseOf({ ...CHART, houses: null }, 200), "1st");
  assert.equal(houseOf(CHART, 35), "2nd");
  assert.equal(houseOf(CHART, 340), "12th");
});

/* ─── Customizable notifications (Dec 2026) ─── */

import { dueNotification } from "../src/app/api/cron/notifications/route";
import {
  effectivePreferences, applyAlertAmount, isDailyDay, DAILY_TIMES,
} from "../src/lib/notifications/catalogue";
import { dailyHoroscopePush, houseNumber } from "../src/lib/notifications/dailyHoroscope";
import { witchyHolidayOn } from "../src/lib/notifications/witchyHolidays";

const CHI = "America/Chicago";
const readingOn = (over: Partial<NotificationPreferences> = {}) =>
  effectivePreferences({ daily_content: true, preferred_hour: 19, preferred_minute: 30, ...over });

test("the daily horoscope comes at the half hour they picked, every day", () => {
  const prefs = readingOn();
  // Thursday 17 Dec 2026, 7:30 PM in Chicago is 01:30 UTC on the 18th.
  const at = new Date("2026-12-18T01:30:04Z");
  const due = dueNotification(at, localNow(at, CHI), prefs, [], [], CHART);
  assert.equal(due?.category, "daily_content");
  assert.match(due!.title, /^Your Thursday horoscope: a day for /);
  // Not at 7:00.
  const early = new Date("2026-12-18T01:00:04Z");
  assert.equal(dueNotification(early, localNow(early, CHI), prefs, [], [], CHART), null);
  // Not twice.
  const later = new Date("2026-12-18T02:00:04Z");
  const log = [{ category: "daily_content" as const, sent_at: at.toISOString() }];
  assert.equal(dueNotification(later, localNow(later, CHI), prefs, [], log, CHART), null);
});

test("a run that fails is caught up within three hours, and not after", () => {
  const prefs = readingOn({ preferred_minute: 0 });
  const late = new Date("2026-12-18T03:30:00Z");   // 9:30 PM, 2.5 h after 7 PM
  assert.equal(dueNotification(late, localNow(late, CHI), prefs, [], [], CHART)?.category, "daily_content");
  const tooLate = new Date("2026-12-18T04:00:00Z"); // 10 PM
  assert.equal(dueNotification(tooLate, localNow(tooLate, CHI), prefs, [], [], CHART), null);
});

test("an alert never stops the horoscope, and waits half an hour behind it", () => {
  const prefs = readingOn({ preferred_minute: 0 });
  const transit = { category: "major_transits" as const, title: "t", body: "b" };
  const seven = new Date("2026-12-18T01:00:00Z");
  assert.equal(dueNotification(seven, localNow(seven, CHI), prefs, [transit], [], CHART)?.category, "daily_content");
  const log = [{ category: "daily_content" as const, sent_at: seven.toISOString() }];
  const sevenThirty = new Date("2026-12-18T01:30:00Z");
  assert.equal(dueNotification(sevenThirty, localNow(sevenThirty, CHI), prefs, [transit], log, CHART)?.category, "major_transits");
});

test("weekdays means no horoscope on Saturday", () => {
  const prefs = readingOn({ daily_days: "weekdays", preferred_minute: 0 });
  const sat = new Date("2026-12-20T01:00:00Z");   // Saturday 19 Dec, 7 PM Chicago
  assert.equal(localNow(sat, CHI).weekday, 6);
  assert.equal(dueNotification(sat, localNow(sat, CHI), prefs, [], [], CHART), null);
  assert.equal(isDailyDay("weekends", 6), true);
  assert.equal(isDailyDay("weekends", 3), false);
  assert.equal(isDailyDay("every", 3), true);
});

test("an alert with its own moment arrives then, or when quiet hours end", () => {
  const prefs = readingOn();
  const moon = { category: "full_moon" as const, title: "m", body: "b", atHour: 15 };
  const three = new Date("2026-12-17T21:00:00Z");  // 3 PM Chicago
  assert.equal(dueNotification(three, localNow(three, CHI), prefs, [moon], [], CHART)?.category, "full_moon");
  const night = { ...moon, atHour: 3 };
  const threeAm = new Date("2026-12-17T09:00:00Z");
  assert.equal(dueNotification(threeAm, localNow(threeAm, CHI), prefs, [night], [], CHART), null, "quiet");
  const sevenAm = new Date("2026-12-17T13:00:00Z");
  assert.equal(dueNotification(sevenAm, localNow(sevenAm, CHI), prefs, [night], [], CHART)?.category, "full_moon");
});

test("quiet hours can be set to any window, including one inside the day", () => {
  assert.equal(isQuietHour(23, 21, 8), true);
  assert.equal(isQuietHour(8, 21, 8), false);
  assert.equal(isQuietHour(13, 12, 14), true);
  assert.equal(isQuietHour(14, 12, 14), false);
  assert.equal(isQuietHour(3, 9, 9), false, "the same start and end is no window");
});

test("the amount picked sets which alerts are on and how many a week", () => {
  const big = applyAlertAmount(DEFAULT_PREFERENCES, "big");
  assert.equal(big.eclipses, true);
  assert.equal(big.full_moon, false);
  assert.equal(big.alert_amount, "big");
  const all = applyAlertAmount(DEFAULT_PREFERENCES, "all");
  assert.equal(all.quarter_moon, true);
  const few = applyAlertAmount(all, "few");
  assert.equal(few.quarter_moon, false);
  assert.equal(few.full_moon, true);

  const now = new Date();
  const one = [{ category: "eclipses" as const, sent_at: ago(2) }];
  assert.equal(exceedsCaps(one, now, "big"), true, "one a week on big");
  assert.equal(exceedsCaps(one, now, "few"), false);
  const five = [2, 3, 4, 5, 6].map((d) => ({ category: "full_moon" as const, sent_at: ago(d) }));
  assert.equal(exceedsCaps(five, now, "all"), false);
  // Still one a day on everything.
  assert.equal(exceedsCaps([{ category: "full_moon", sent_at: ago(0.1) }], now, "all"), true);
});

test("practice reminders are gone, even for people who had them on", () => {
  const p = effectivePreferences({ journal_checkin: true, practice_reminders: true, learning_reminder: true });
  assert.equal(p.journal_checkin, false);
  assert.equal(p.practice_reminders, false);
  assert.equal(p.learning_reminder, false);
  assert.equal(p.witchy_holidays, true, "holidays on by default");
});

test("the time list is every half hour from 6 AM to 10 PM", () => {
  assert.equal(DAILY_TIMES[0].label, "6:00 AM");
  assert.equal(DAILY_TIMES[DAILY_TIMES.length - 1].label, "10:00 PM");
  assert.equal(DAILY_TIMES.length, 33);
  assert.ok(DAILY_TIMES.some((t) => t.label === "7:30 PM"));
});

test("the horoscope is about the house the Moon is in, in plain words", () => {
  const at = new Date("2026-12-18T01:30:00Z");
  const push = dailyHoroscopePush(CHART, at, 4, 20000);
  assert.match(push.body, /The Moon is moving through the part of your chart about /);
  assert.doesNotMatch(push.body, /\bhouse\b/, "no house numbers for a beginner");
  assert.doesNotMatch(push.body, /Nothing much today/);
  // Two days in the same house read differently.
  assert.notEqual(dailyHoroscopePush(CHART, at, 4, 20000).body, dailyHoroscopePush(CHART, at, 4, 20001).body);
  // No birth time: houses counted from the Sun's sign.
  const noTime: ChartRow = { ...CHART, houses: null };
  assert.equal(houseNumber(noTime, 15), 1);
  assert.equal(houseNumber(noTime, 100), 4);
  // No chart at all still says something true.
  assert.match(dailyHoroscopePush(undefined, at, 4, 1).title, /^Your Thursday horoscope$/);
});

test("the eight witchy holidays land on the right local days", () => {
  assert.equal(witchyHolidayOn("2026-10-31", CHI)?.name, "Samhain");
  assert.equal(witchyHolidayOn("2026-02-01", CHI)?.name, "Imbolc");
  assert.equal(witchyHolidayOn("2026-12-21", CHI)?.name, "Yule");
  assert.equal(witchyHolidayOn("2026-03-20", CHI)?.name, "Ostara");
  assert.equal(witchyHolidayOn("2026-06-21", CHI)?.name, "Litha");
  assert.equal(witchyHolidayOn("2026-09-22", CHI)?.name, "Mabon");
  assert.equal(witchyHolidayOn("2026-09-18", CHI), null);
  const cats = candidatesFor(new Date(2026, 9, 31, 12), effectivePreferences({}), CHART, undefined, CHI).map((c) => c.category);
  assert.ok(cats.includes("witchy_holidays"));
});

test("the tarot pull reminder comes at its hour, only when it is turned on", () => {
  // Thursday 17 Dec 2026, 9:00 AM in Chicago is 15:00 UTC.
  const at = new Date("2026-12-17T15:00:04Z");
  assert.equal(dueNotification(at, localNow(at, CHI), effectivePreferences({}), [], [], CHART), null);
  const daily = effectivePreferences({ tarot_reminder: true, tarot_reminder_hour: 9 });
  assert.equal(dueNotification(at, localNow(at, CHI), daily, [], [], CHART)?.category, "tarot_reminder");
  const log = [{ category: "tarot_reminder" as const, sent_at: at.toISOString() }];
  const later = new Date("2026-12-17T15:30:04Z");
  assert.equal(dueNotification(later, localNow(later, CHI), daily, [], log, CHART), null);
  // Weekly on Sunday: not on a Thursday.
  const weekly = effectivePreferences({ tarot_reminder: true, tarot_reminder_every: "week", tarot_reminder_weekday: 0, tarot_reminder_hour: 9 });
  assert.equal(dueNotification(at, localNow(at, CHI), weekly, [], [], CHART), null);
  // It never counts against the alert budget.
  assert.equal(exceedsCaps(log, later, "few", CHI), false);
});
