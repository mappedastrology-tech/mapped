/**
 * GET /api/cron/notifications — the sender.
 *
 * Runs HOURLY, not daily, and that is the point. The old cron ran once at 14:00
 * UTC and pushed to everybody in that single pass, which meant the six delivery
 * times offered on the settings screen did nothing at all: 14:00 UTC is 9am in
 * Texas, 7am in California, 3pm in London and 11pm in Tokyo, inside anyone's
 * quiet hours. Running every hour and sending only to the people whose own
 * clock has reached their chosen hour is what makes that setting real.
 *
 * It also enforces the frequency budget, which was previously written down in
 * one file and enforced in none: the old rate limiter kept its log in
 * localStorage, and this runs on a server.
 *
 * Auth: CRON_SECRET (Vercel sends it as Authorization: Bearer <secret>).
 */

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getTodaysMoonEvent } from "@/lib/celestialCalendar";
import {
  effectivePreferences,
  getPriority,
  isPaused,
  isQuietHour,
  isDailyDay,
  exceedsCaps,
  dailyReadingBlocked,
  tarotReminderBlocked,
  isTarotReminderDay,
  type NotificationPreferences,
  type NotificationCategory,
  type SentNotification,
} from "@/lib/notifications/catalogue";
import { copyFor, renderCopy, shortPoint } from "@/lib/notifications/copy";
import {
  personalTransitNotification,
  journalCheckinNotification,
  exactTransitToday,
  type ChartRow,
} from "@/lib/notifications/transitPush";
import {
  stationsOn, ingressesOn, eclipseOn, eclipseSeasonOpensOn, solarReturnOn, SLOW_MOVERS,
} from "@/lib/notifications/skyEvents";
import {
  apparentLongitude, clockIn, hourIn, ymdIn, localDayWindow, retrogradePeriodsBetween, STATION_PLANETS,
} from "@/lib/astro/skyCalendar";
import { ayanamsaDegrees, normalizeAyanamsa, toSidereal } from "@/lib/astro/vedic/ayanamsa";
import { allRows, allRowsFor } from "@/lib/db/allRows";
import * as Astronomy from "astronomy-engine";
import { dailyHoroscopePush } from "@/lib/notifications/dailyHoroscope";
import { witchyHolidayOn } from "@/lib/notifications/witchyHolidays";

import { sendPush } from "@/lib/push/send";
/* ─── Types ─── */

interface PushSubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  keys_p256dh: string;
  keys_auth: string;
}

interface ProfileRow {
  id: string;
  notification_preferences: NotificationPreferences | null;
  timezone: string | null;
}

export interface Candidate {
  category: NotificationCategory;
  title: string;
  body: string;
  /**
   * The hour this fires at, when the event has one of its own. A solar return
   * announced at 7pm when it happened at 4:12am is a worse notification than
   * one that arrives when it happens.
   */
  atHour?: number;
  /** The page a tap opens. Home when the category has none of its own. */
  url?: string;
}

/** Where a tap goes: the page the message is about, not always Home. */
const OPENS: Partial<Record<NotificationCategory, string>> = {
  daily_content: "/home",
  tarot_reminder: "/tarot",
  new_moon: "/almanac",
  new_moon_act: "/journal",
  full_moon: "/almanac",
  quarter_moon: "/almanac",
  eclipses: "/almanac",
  eclipse_season: "/almanac",
  retrograde_stations: "/almanac",
  retrograde_shadow: "/almanac",
  major_ingresses: "/almanac",
  witchy_holidays: "/almanac",
  learning_reminder: "/learn",
  journal_checkin: "/journal",
};
export function opensAt(category: NotificationCategory): string {
  return OPENS[category] ?? "/home";
}

/* ─── The user's own clock ─── */

/**
 * The wall-clock date and hour where this person actually is.
 *
 * Everything downstream is a calendar question — is it their hour, is it their
 * quiet time, did the moon peak on their today — and the calendar is theirs,
 * not the server's. A missing or unrecognised timezone falls back to UTC rather
 * than throwing: a notification an hour or two off is better than none.
 */
export function localNow(
  now: Date,
  timezone: string | null,
): { date: Date; hour: number; minute: number; weekday: number; dayIndex: number; ymd: string; timeZone: string } {
  const read = (tz: string) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false,
    }).formatToParts(now);

  let parts: Intl.DateTimeFormatPart[];
  let timeZone = timezone || "UTC";
  try {
    parts = read(timeZone);
  } catch {
    timeZone = "UTC";
    parts = read(timeZone);
  }
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  const y = Number(get("year")), m = Number(get("month")), d = Number(get("day"));
  const hour = Number(get("hour")) % 24;
  const minute = Number(get("minute")) || 0;
  const dayIndex = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  return {
    // Their calendar date, carried in the Date's local fields. It is a LABEL,
    // not an instant: on its own it says nothing about where their midnight
    // falls, so it always travels with `timeZone` into the sky helpers.
    date: new Date(y, m - 1, d, 12),
    hour,
    minute,
    weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay(),
    dayIndex,
    ymd: `${get("year")}-${get("month")}-${get("day")}`,
    timeZone,
  };
}

function getPrefs(profile: ProfileRow | undefined): NotificationPreferences {
  return effectivePreferences(profile?.notification_preferences);
}

/* ─── What is true for this person today ─── */

/**
 * `localDay` names the person's calendar date (in its local fields, as
 * localNow() builds it) and `timeZone` says whose midnight bounds it. Every sky
 * helper gets the zone: without it they measure the day from the SERVER's
 * midnight, which on a UTC host files any event between 00:00 and ~05:00 UTC
 * on the wrong day for everyone in the Americas.
 */
export function candidatesFor(
  localDay: Date,
  prefs: NotificationPreferences,
  chart: ChartRow | undefined,
  learning: { atRisk: boolean; streak: number } | undefined,
  timeZone?: string | null,
): Candidate[] {
  const out: Candidate[] = [];
  const push = (c: Candidate) => { if (prefs[c.category] === true) out.push(c); };
  const { start: dayStart, end: dayEnd } = localDayWindow(localDay, timeZone);
  /** Another of their calendar days, counted from this one. */
  const dayFrom = (n: number) => new Date(localDay.getFullYear(), localDay.getMonth(), localDay.getDate() + n, 12);
  const ymd = `${localDay.getFullYear()}-${String(localDay.getMonth() + 1).padStart(2, "0")}-${String(localDay.getDate()).padStart(2, "0")}`;

  /* Job 01 — the sky did something */

  const moon = getTodaysMoonEvent(localDay, timeZone);
  if (moon?.isPeak) {
    if (moon.kind === "full") {
      // The named moon is the better title where the month has one: "The
      // Harvest Moon" says more than "Full Moon", and it is the specific half.
      const slots: Record<string, string> = { sign: moon.zodiacSign };
      if (moon.moonName) slots.name = moon.moonName.replace(/ Moon$/, "");
      const variant = moon.moonName ? "named" : "default";
      push({
        category: "full_moon", ...renderCopy(copyFor("full_moon", variant), slots),
        atHour: moon.at ? hourIn(moon.at, timeZone) : undefined,
      });
    } else {
      push({
        category: "new_moon", ...renderCopy(copyFor("new_moon", "default"), { sign: moon.zodiacSign }),
        atHour: moon.at ? hourIn(moon.at, timeZone) : undefined,
      });
    }
  }

  const eclipse = eclipseOn(localDay, timeZone);
  if (eclipse) {
    push({
      category: "eclipses",
      ...renderCopy(copyFor("eclipses", eclipse.kind), {
        // From the eclipse itself. The moon's own "today" can fall on the other
        // side of midnight, and the title then read "Lunar eclipse in the sky".
        sign: SIGNS[Math.floor(apparentLongitude("Moon", eclipse.at) / 30) % 12],
      }),
      atHour: hourIn(eclipse.at, timeZone),
    });
  }

  const season = eclipseSeasonOpensOn(localDay, timeZone);
  if (season) {
    push({
      category: "eclipse_season",
      ...renderCopy(copyFor("eclipse_season", "default"), {
        count: season.count === 2 ? "two" : season.count === 3 ? "three" : String(season.count),
        axis: eclipseAxis(season.firstAt),
      }),
    });
  }

  for (const st of stationsOn(localDay, timeZone)) {
    const variant = st.direction === "direct" && !st.retrogradeSince
      ? "direct-undated"
      : st.direction;
    const slots: Record<string, string> = {
      planet: st.planet,
    };
    if (st.retrogradeSince) slots.month = monthName(st.retrogradeSince, timeZone);
    push({
      category: "retrograde_stations",
      ...renderCopy(copyFor("retrograde_stations", variant), slots),
      atHour: hourIn(st.at, timeZone),
    });
  }

  for (const ing of ingressesOn(localDay, timeZone)) {
    const house = houseOf(chart, signStart(ing.sign), dayEnd);
    push({
      category: "major_ingresses",
      ...renderCopy(copyFor("major_ingresses", house ? "default" : "no-house"), {
        planet: ing.planet, sign: ing.sign, years: ing.years, ...(house ? { house } : {}),
      }),
    });
  }

  // The quieter half of the moon's month, for people who asked for all of it.
  if (prefs.quarter_moon) {
    for (const [angle, variant] of [[90, "first"], [270, "last"]] as const) {
      const at = Astronomy.SearchMoonPhase(angle, dayStart, 1.1)?.date;
      if (at && at < dayEnd) {
        push({ category: "quarter_moon", ...renderCopy(copyFor("quarter_moon", variant)), atHour: hourIn(at, timeZone) });
      }
    }
  }
  if (prefs.new_moon_act) {
    const then = localDayWindow(dayFrom(-4), timeZone);
    const at = Astronomy.SearchMoonPhase(0, then.start, 1.1)?.date;
    if (at && at < then.end) push({ category: "new_moon_act", ...renderCopy(copyFor("new_moon_act", "default")) });
  }
  if (prefs.retrograde_shadow) {
    // Mercury, Venus and Mars: the ones whose aftermath is short enough to feel.
    for (const planet of STATION_PLANETS.slice(0, 3)) {
      const done = retrogradePeriodsBetween(planet, new Date(dayStart.getTime() - 120 * 86400000), dayEnd)
        .some((p) => p.shadowEnd && p.shadowEnd >= dayStart && p.shadowEnd < dayEnd);
      if (done) push({ category: "retrograde_shadow", ...renderCopy(copyFor("retrograde_shadow", "clears"), { planet }) });
    }
  }

  const holiday = witchyHolidayOn(ymd, timeZone);
  if (holiday) push({ category: "witchy_holidays", title: holiday.title, body: holiday.body });

  /* Job 02 — your chart did something */

  // One ephemeris lookup, two notifications: the transit push and the journal
  // check-in are asking the same question.
  const hit = chart ? exactTransitToday(chart, ymd) : null;

  if (chart) {
    // The journal version of a transit is strictly the better one: same
    // specificity, plus a question written for exactly this transit. So it
    // REPLACES the plain transit push rather than competing with it — they
    // fire from the same event, and on priority alone the plain one would win
    // every time and the journal check-in would never be seen at all.
    const journal = prefs.journal_checkin ? journalCheckinNotification(chart, ymd, hit) : null;
    const transit = journal ? null : personalTransitNotification(chart, ymd, hit);
    if (journal) push(journal);
    if (transit) push(transit);

    if (prefs.transit_approaching && !transit && !journal) {
      const d = dayFrom(4);
      const soon = exactTransitToday(chart, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
      // Only the ones worth four days' notice: a slow planet arriving on a point.
      if (soon?.aspect === "conjunction" && (SLOW_MOVERS as readonly string[]).includes(soon.transitPlanet)) {
        push({
          category: "transit_approaching",
          ...renderCopy(copyFor("transit_approaching", "default"), {
            planet: soon.transitPlanet, natal: shortPoint(soon.natalPlanet),
          }),
        });
      }
    }

    const natalSun = chart.planets?.find((p) => p.name === "Sun");
    if (natalSun) {
      const sun = skyLongitude(chart, natalSun.absPosition, dayStart);
      if (prefs.birthday_week && solarReturnOn(dayFrom(4), sun, timeZone)) {
        push({ category: "birthday_week", ...renderCopy(copyFor("birthday_week", "default"), { days: "four" }) });
      }
      const at = solarReturnOn(localDay, sun, timeZone);
      if (at) {
        push({
          category: "solar_return",
          ...renderCopy(copyFor("solar_return", "default"), { time: clockIn(at, timeZone) }),
          atHour: hourIn(at, timeZone),
        });
      }
    }
  }

  /* Job 03 — something of yours is waiting */

  if (learning?.atRisk && learning.streak > 0) {
    push({
      category: "learning_reminder",
      ...renderCopy(copyFor("learning_reminder", "default"), { n: learning.streak }),
    });
  }

  // The daily horoscope is not an alert and is not chosen here: it has its
  // own time and goes out every day it is on, whatever else is happening.
  // See dueNotification.

  out.sort((a, b) => getPriority(a.category) - getPriority(b.category));
  return out;
}

/* ─── Copy slots ─── */

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

function signStart(sign: string): number {
  return Math.max(0, SIGNS.indexOf(sign)) * 30;
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/**
 * A Vedic chart keeps its positions in the sidereal zodiac, about 24 degrees
 * from where the sky helpers measure. Unconverted, a Vedic reader's solar
 * return arrived 24 days early and planets landed in the wrong house.
 */
function skyLongitude(chart: ChartRow, chartLongitude: number, at: Date): number {
  if (chart.zodiac_system !== "sidereal") return chartLongitude;
  return (chartLongitude + ayanamsaDegrees(at.getTime() / 86400000 + 2440587.5, normalizeAyanamsa(chart.ayanamsa))) % 360;
}

/**
 * Which of this person's houses a place in the sky falls in, or null without a
 * birth time. (It used to answer "1st", which told everyone without one that
 * the change was about "you and how you come across".)
 */
export function houseOf(chart: ChartRow | undefined, longitude: number, at: Date = new Date()): string | null {
  const cusps = chart?.houses;
  if (!Array.isArray(cusps) || cusps.length < 12) return null;
  const here = chart!.zodiac_system === "sidereal"
    ? toSidereal(longitude, at.getTime() / 86400000 + 2440587.5, normalizeAyanamsa(chart!.ayanamsa))
    : longitude;
  const sorted = [...cusps].sort((a, b) => a.number - b.number);
  for (let i = 0; i < 12; i++) {
    const from = sorted[i].absPosition;
    const to = sorted[(i + 1) % 12].absPosition;
    const inside = from < to
      ? here >= from && here < to
      : here >= from || here < to;
    if (inside) return ordinal(sorted[i].number);
  }
  return null;
}

/** The sign axis an eclipse falls across — the Sun's sign and its opposite. */
function eclipseAxis(at: Date): string {
  // The real Sun, not a linear approximation: the old one was "good to a
  // degree or two", which is exactly enough to name the wrong axis for an
  // eclipse near a cusp.
  const i = Math.floor(apparentLongitude("Sun", at) / 30) % 12;
  return `${SIGNS[i]}/${SIGNS[(i + 6) % 12]}`;
}

/** The month, as the person's own calendar names it. */
function monthName(d: Date, timeZone?: string | null): string {
  const { y, m } = ymdIn(d, timeZone);
  return new Date(y, m, 15).toLocaleDateString("en-US", { month: "long" });
}

/* ─── What to send on this run ─── */

/** Half-hour slots: 7:00 PM is 38, 7:30 PM is 39. The sender runs every half hour. */
function slotOf(hour: number, minute: number): number {
  return hour * 2 + (minute >= 30 ? 1 : 0);
}

/**
 * A notification is due from its slot until three hours later, on the same
 * local day. The window covers a run that starts late or fails, without
 * sending anything hours after the fact.
 */
const CATCH_UP_SLOTS = 6;

function inWindow(slot: number, target: number): boolean {
  return slot >= target && slot < target + CATCH_UP_SLOTS;
}

export type LocalClock = ReturnType<typeof localNow>;

/**
 * The one notification to send this person on this run, or null.
 *
 *  - The daily horoscope goes at the time they picked, on the days they
 *    picked. It ignores quiet hours (they chose the time) and alerts never
 *    block it, so it comes every day it is on.
 *  - An alert with a moment of its own (a full moon, an eclipse, a planet
 *    turning) goes at that moment, or when quiet hours end if it fell inside
 *    them. Other alerts go half an hour after the horoscope, so the two never
 *    arrive at once.
 *  - At most one alert a day, and no more a week or a month than the amount
 *    they picked allows.
 */
export function dueNotification(
  now: Date,
  local: LocalClock,
  prefs: NotificationPreferences,
  candidates: Candidate[],
  log: SentNotification[],
  chart: ChartRow | undefined,
): Candidate | null {
  const slot = slotOf(local.hour, local.minute);
  const readingSlot = slotOf(prefs.preferred_hour, prefs.preferred_minute);
  const quiet = (h: number) => prefs.quiet_hours && isQuietHour(h, prefs.quiet_start, prefs.quiet_end);

  const readingToday = !!prefs.daily_content && isDailyDay(prefs.daily_days, local.weekday);
  if (readingToday && inWindow(slot, readingSlot) && !dailyReadingBlocked(log, now, local.timeZone)) {
    return { category: "daily_content", ...dailyHoroscopePush(chart, now, local.weekday, local.dayIndex) };
  }

  // The pull reminder, like the horoscope, is something the person set up for
  // themselves at a time they chose: it ignores quiet hours and the alert caps.
  // If it shares the horoscope's half hour it goes half an hour later.
  if (isTarotReminderDay(prefs, local.weekday) && !tarotReminderBlocked(log, now, local.timeZone)) {
    let tarotSlot = slotOf(Math.min(23, Math.max(0, Math.floor(prefs.tarot_reminder_hour ?? 9))), 0);
    if (readingToday && tarotSlot === readingSlot) tarotSlot += 1;
    if (inWindow(slot, tarotSlot)) {
      return {
        category: "tarot_reminder",
        title: prefs.tarot_reminder_every === "week" ? "Time for your weekly pull" : "Time for your daily pull",
        body: "Your cards are ready when you are. Your reading saves itself once the last card is drawn.",
      };
    }
  }

  if (quiet(local.hour)) return null;
  if (exceedsCaps(log, now, prefs.alert_amount, local.timeZone)) return null;

  // Half an hour after the horoscope, unless that is already quiet time: a
  // horoscope at 9:30 or 10 PM used to mean no transit or holiday ever came.
  const slotQuiet = (n: number) => n > 47 || quiet(Math.floor(n / 2));
  let untimedSlot = readingToday ? readingSlot + 1 : readingSlot;
  if (slotQuiet(untimedSlot)) {
    let earlier = untimedSlot;
    while (earlier > 0 && (slotQuiet(earlier) || (readingToday && earlier === readingSlot))) earlier -= 1;
    let later = untimedSlot;
    while (later < 47 && slotQuiet(later)) later += 1;
    // An early-morning time waits for quiet hours to end; a late one goes before they start.
    untimedSlot = !slotQuiet(later) && later - untimedSlot <= 24 ? later : earlier;
  }
  for (const c of candidates) {
    let target: number;
    if (c.atHour === undefined) target = untimedSlot;
    else if (quiet(c.atHour)) target = slotOf(prefs.quiet_end, 0);
    else target = slotOf(c.atHour, 0);
    if (inWindow(slot, target)) return c;
    // There is one alert a day, and they are in order of rarity. A half moon at
    // breakfast must not use it up on the day Saturn reaches their Sun.
    if (slot < target) return null;
  }
  return null;
}

/* ─── Handler ─── */

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidSubject = process.env.VAPID_SUBJECT || "mailto:mappedastrology@gmail.com";
  if (!vapidPrivate || !vapidPublic) {
    return NextResponse.json({ error: "VAPID keys not configured" }, { status: 500 });
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
  const webpush: any = require("web-push");
  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const now = new Date();

  // Every read has to work, and be complete, before anything is sent. A read
  // that failed used to count as "nothing there": no settings meant the
  // defaults for people who had switched everything off, and no record of what
  // was sent meant sending today's horoscope again.
  let subscriptions: PushSubscriptionRow[];
  let profiles: ProfileRow[];
  let charts: (ChartRow & { created_at: string })[];
  let logRows: ({ user_id: string } & SentNotification)[];
  try {
    subscriptions = await allRows<PushSubscriptionRow>((from, to) => supabase
      .from("push_subscriptions").select("id, user_id, endpoint, keys_p256dh, keys_auth")
      .order("id").range(from, to));
    if (subscriptions.length === 0) return NextResponse.json({ sent: 0, skipped: 0, error: "no subscriptions" });
    const userIds = [...new Set(subscriptions.map((s) => s.user_id))];
    const since = new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000).toISOString();
    [profiles, charts, logRows] = await Promise.all([
      allRowsFor<ProfileRow>(userIds, (ids, from, to) => supabase
        .from("profiles").select("id, notification_preferences, timezone").in("id", ids)
        .order("id").range(from, to)),
      allRowsFor<ChartRow & { created_at: string }>(userIds, (ids, from, to) => supabase
        .from("charts").select("user_id, planets, houses, zodiac_system, ayanamsa, created_at").in("user_id", ids)
        .order("created_at", { ascending: false }).order("id").range(from, to)),
      // 31 days covers the longest window any cap looks at.
      allRowsFor<{ user_id: string } & SentNotification>(userIds, (ids, from, to) => supabase
        .from("notification_log").select("user_id, category, sent_at").in("user_id", ids)
        .gte("sent_at", since).order("sent_at").order("id").range(from, to)),
    ]);
  } catch (err) {
    console.error("[notifications] nothing sent, a read failed:", err);
    return NextResponse.json({ sent: 0, error: (err as Error).message }, { status: 503 });
  }

  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const chartMap = new Map<string, ChartRow>();
  for (const c of charts) if (!chartMap.has(c.user_id)) chartMap.set(c.user_id, c);

  const logByUser = new Map<string, SentNotification[]>();
  for (const r of logRows) {
    const list = logByUser.get(r.user_id) ?? [];
    list.push({ category: r.category, sent_at: r.sent_at });
    logByUser.set(r.user_id, list);
  }

  const subsByUser = new Map<string, PushSubscriptionRow[]>();
  for (const sub of subscriptions) {
    const list = subsByUser.get(sub.user_id) ?? [];
    list.push(sub);
    subsByUser.set(sub.user_id, list);
  }

  const staleEndpoints: string[] = [];
  let sent = 0, failed = 0, skipped = 0;

  const one = async (userId: string, userSubs: PushSubscriptionRow[]) => {
    const profile = profileMap.get(userId);
    // No profile means we can't see their choices, so they hear nothing.
    if (!profile) { skipped++; return; }
    const prefs = getPrefs(profile);
    if (isPaused(prefs, now)) { skipped++; return; }

    const local = localNow(now, profile.timezone ?? null);
    const log = logByUser.get(userId) ?? [];
    const chart = chartMap.get(userId);

    // What the sky did to their chart takes real work to find, so it is only
    // looked for when an alert could go out at all.
    const alertsOpen = !(prefs.quiet_hours && isQuietHour(local.hour, prefs.quiet_start, prefs.quiet_end))
      && !exceedsCaps(log, now, prefs.alert_amount, local.timeZone);
    const candidates = alertsOpen ? candidatesFor(local.date, prefs, chart, undefined, local.timeZone) : [];

    const notif = dueNotification(now, local, prefs, candidates, log, chart);
    if (!notif) { skipped++; return; }

    // Written down before it is sent, one person at a time. It used to be
    // written once at the end for everybody, so a run cut short by its time
    // limit left no record and sent the same messages again half an hour later.
    const { data: claim, error: claimError } = await supabase.from("notification_log")
      .insert({ user_id: userId, category: notif.category, sent_at: now.toISOString() }).select("id").single();
    if (claimError) { failed++; return; }

    const payload = JSON.stringify({
      title: notif.title, body: notif.body, url: notif.url ?? opensAt(notif.category), tag: notif.category,
    });
    const results = await Promise.all(userSubs.map(async (sub) => {
      try {
        await sendPush(webpush, sub, payload);
        sent++;
        return true;
      } catch (err: unknown) {
        const code = (err as { statusCode?: number })?.statusCode;
        if (code === 404 || code === 410) staleEndpoints.push(sub.endpoint);
        failed++;
        return false;
      }
    }));

    // One line per person, not per device: the budget is about how often
    // someone hears from us. If no device got it, it doesn't count.
    if (!results.some(Boolean)) await supabase.from("notification_log").delete().eq("id", claim.id);
  };

  // A few people at a time, so one slow phone company doesn't hold up everyone.
  const queue = [...subsByUser];
  await Promise.all(Array.from({ length: 10 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      try { await one(...next); } catch (err) { failed++; console.error("[notifications] one person failed:", err); }
    }
  }));

  if (staleEndpoints.length > 0) {
    await supabase.from("push_subscriptions").delete().in("endpoint", staleEndpoints);
  }

  return NextResponse.json({
    at: now.toISOString(),
    sent, failed, skipped,
    cleaned: staleEndpoints.length,
    users: subsByUser.size,
  });
}
