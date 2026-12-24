/**
 * The notification catalogue: what Mapped is allowed to say, and how often.
 *
 * Every push does exactly one of four jobs, and a push that does none of them
 * has no business being sent:
 *
 *   SKY       Something happened overhead. Factual, dateable, the same for
 *             everyone — a moon peaked, a planet stopped, an eclipse season
 *             opened. The app is reporting, not interpreting.
 *   CHART     Something happened in THIS person's chart. Rare and specific: a
 *             transit perfected on their natal placement, their Sun came back
 *             to where it started. It is the thing a generic horoscope app
 *             structurally cannot send, and the research on personalization
 *             says it is the form that actually works — chart-derived
 *             specificity, not a name merged into a template.
 *   PRACTICE  Something of theirs is waiting. Their journal prompt, the ritual
 *             they saved for tonight. The app hands something back rather than
 *             asking for attention.
 *   QUIET     Nothing is happening. Counter-intuitive, and the one that makes
 *             the other three trustworthy — an app that only ever finds
 *             something portentous to say is an app you stop believing.
 *
 * Two jobs a push must never do: sell something, or manufacture a reason to
 * open the app. The single most-upvoted complaint against a competitor in this
 * category is from someone who opted in for their daily reading and got
 * celebrity gossip. That pipe stays clean.
 *
 * This module is pure. Nothing here reads a clock, a browser, or a database —
 * the caller passes in the time and the log, which is what makes it testable
 * and what makes it usable from the cron, where the old localStorage version
 * silently did nothing at all.
 */

/* ─── Categories ─── */

export type NotificationCategory =
  // Sky
  | "new_moon"
  | "new_moon_act"
  | "full_moon"
  | "quarter_moon"
  | "eclipses"
  | "eclipse_season"
  | "retrograde_stations"
  | "retrograde_shadow"
  | "mercury_retrograde"
  | "major_ingresses"
  // Holidays
  | "witchy_holidays"
  // Chart
  | "major_transits"
  | "transit_approaching"
  | "solar_return"
  | "birthday_week"
  // Practice
  | "journal_checkin"
  | "practice_reminders"
  | "learning_reminder"
  // Daily
  | "daily_content"
  /** The pull reminder the person sets on the Tarot screen. */
  | "tarot_reminder"
  // Lifecycle
  | "re_engagement";

export type NotificationGroup = "sky" | "holidays" | "chart" | "practice" | "daily" | "lifecycle";

/**
 * Which group each category belongs to.
 *
 * The settings screen shows the groups; the per-category switches live behind
 * a disclosure for people who want them. Three decisions before anyone gets a
 * notification, not fourteen.
 */
export const CATEGORY_GROUP: Record<NotificationCategory, NotificationGroup> = {
  new_moon: "sky",
  new_moon_act: "sky",
  full_moon: "sky",
  quarter_moon: "sky",
  eclipses: "sky",
  eclipse_season: "sky",
  retrograde_stations: "sky",
  retrograde_shadow: "sky",
  mercury_retrograde: "sky",
  major_ingresses: "sky",

  witchy_holidays: "holidays",

  major_transits: "chart",
  transit_approaching: "chart",
  solar_return: "chart",
  birthday_week: "chart",

  journal_checkin: "practice",
  practice_reminders: "practice",
  learning_reminder: "practice",

  daily_content: "daily",
  tarot_reminder: "daily",
  re_engagement: "lifecycle",
};

export function categoriesInGroup(group: NotificationGroup): NotificationCategory[] {
  return (Object.keys(CATEGORY_GROUP) as NotificationCategory[])
    .filter((c) => CATEGORY_GROUP[c] === group);
}

/* ─── Preferences ─── */

export type DailyDays = "every" | "weekdays" | "weekends";
export type AlertAmount = "big" | "few" | "all";

export interface NotificationPreferences {
  new_moon: boolean;
  new_moon_act: boolean;
  full_moon: boolean;
  quarter_moon: boolean;
  eclipses: boolean;
  eclipse_season: boolean;
  retrograde_stations: boolean;
  retrograde_shadow: boolean;
  mercury_retrograde: boolean;
  major_ingresses: boolean;

  witchy_holidays: boolean;

  major_transits: boolean;
  transit_approaching: boolean;
  solar_return: boolean;
  birthday_week: boolean;

  journal_checkin: boolean;
  practice_reminders: boolean;
  learning_reminder: boolean;

  daily_content: boolean;
  /**
   * A reminder to pull your cards, set on the Tarot screen. Asked for (Dec
   * 2026) as part of saved readings, and separate from the practice reminders
   * that were taken out: it is off until the person turns it on there.
   */
  tarot_reminder: boolean;
  tarot_reminder_every: "day" | "week";
  /** 0 = Sunday, for a weekly reminder. */
  tarot_reminder_weekday: number;
  /** Hour in the person's own time zone. */
  tarot_reminder_hour: number;
  re_engagement: boolean;

  /** Hour in the user's own timezone, 0–23. When the daily horoscope arrives. */
  preferred_hour: number;
  /** 0 or 30: the daily horoscope can be set to any half hour. */
  preferred_minute: number;
  /** Which days the daily horoscope comes. */
  daily_days: DailyDays;
  /** How many alerts: the preset the person picked, which also sets the weekly cap. */
  alert_amount: AlertAmount;
  /** Suppress everything between quiet_start and quiet_end, local hours. */
  quiet_hours: boolean;
  quiet_start: number;
  quiet_end: number;
  paused_until: string | null;
  email_marketing: boolean;
}

export const DEFAULT_PREFERENCES: NotificationPreferences = {
  // Sky — the peaks are on, the second-order beats are not.
  new_moon: true,
  new_moon_act: false,
  full_moon: true,
  quarter_moon: false,
  eclipses: true,
  eclipse_season: true,
  retrograde_stations: true,
  retrograde_shadow: false,
  mercury_retrograde: false,   // the stations say it better; see the copy note
  major_ingresses: true,

  // The eight witchy holidays. Asked for by name (Dec 2026).
  witchy_holidays: true,

  // Chart — the rarest and most specific things the app can say.
  major_transits: true,
  transit_approaching: false,
  solar_return: true,
  birthday_week: true,

  // Practice — taken out of the app's notifications in Dec 2026 at the owner's
  // request ("no my practice"). See RETIRED_CATEGORIES: stored values are
  // ignored, so nobody keeps receiving them.
  journal_checkin: false,
  practice_reminders: false,
  /**
   * Off by default, and deliberately.
   *
   * A streak nudge is the app talking about itself: it isn't the sky, it isn't
   * their chart, and it isn't something of theirs waiting — it fails all four
   * jobs above. It sits badly next to "default to silence", and an app that
   * guilts people about a lapsed streak is a different app from this one.
   * Anyone who wants it can switch it on.
   */
  learning_reminder: false,

  daily_content: false,        // opt-in; a daily push has to be asked for
  tarot_reminder: false,       // opt-in, from the Tarot screen
  tarot_reminder_every: "day",
  tarot_reminder_weekday: 0,
  tarot_reminder_hour: 9,
  re_engagement: false,        // see shouldSendReengagement

  preferred_hour: 19,
  preferred_minute: 0,
  daily_days: "every",
  alert_amount: "few",
  quiet_hours: true,
  quiet_start: 22,
  quiet_end: 7,
  paused_until: null,
  email_marketing: false,
};

/** A group is on when any of its categories is on. */
export function groupEnabled(prefs: NotificationPreferences, group: NotificationGroup): boolean {
  return categoriesInGroup(group).some((c) => prefs[c] === true);
}

/**
 * Turn a whole group on or off.
 *
 * Switching a group ON restores that group's defaults rather than enabling
 * everything in it — otherwise one tap on "The sky" would opt someone into the
 * second-order beats (the act beat, shadow periods) that are deliberately off.
 */
export function setGroup(
  prefs: NotificationPreferences,
  group: NotificationGroup,
  on: boolean,
): NotificationPreferences {
  const next = { ...prefs };
  for (const c of categoriesInGroup(group)) {
    next[c] = on ? DEFAULT_PREFERENCES[c] : false;
  }
  return next;
}

/** "7:30 PM". */
export function formatClock(hour: number, minute = 0): string {
  const h = ((hour % 24) + 24) % 24;
  const suffix = h < 12 ? "AM" : "PM";
  return `${h % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

/** Every half hour from 6 AM to 10 PM: the times the daily horoscope can be set to. */
export const DAILY_TIMES: { hour: number; minute: number; label: string }[] = (() => {
  const out: { hour: number; minute: number; label: string }[] = [];
  for (let h = 6; h <= 22; h++) {
    for (const m of [0, 30]) {
      if (h === 22 && m === 30) continue;
      out.push({ hour: h, minute: m, label: formatClock(h, m) });
    }
  }
  return out;
})();

export const DAILY_DAY_OPTIONS: { key: DailyDays; label: string }[] = [
  { key: "every", label: "Every day" },
  { key: "weekdays", label: "Weekdays" },
  { key: "weekends", label: "Weekends" },
];

/** Is `weekday` (0 = Sunday) one of the days the horoscope comes? */
export function isDailyDay(days: DailyDays | undefined, weekday: number): boolean {
  if (days === "weekdays") return weekday >= 1 && weekday <= 5;
  if (days === "weekends") return weekday === 0 || weekday === 6;
  return true;
}

/* ─── How many alerts ─── */

/**
 * The three amounts on the settings screen. Each one switches the sky and
 * chart alerts to a preset and sets how many can arrive in a week and a month.
 * "Choose individually" can still change single alerts after that.
 */
export const ALERT_AMOUNTS: {
  key: AlertAmount; label: string; desc: string; perWeek: number; perMonth: number;
}[] = [
  { key: "big", label: "Only the big ones", perWeek: 1, perMonth: 4,
    desc: "Up to 1 a week: eclipses, planets turning retrograde and your solar return." },
  { key: "few", label: "A few a week", perWeek: 4, perMonth: 10,
    desc: "Up to 4 a week: full and new moons, eclipses, retrogrades and transits to your chart." },
  { key: "all", label: "Everything", perWeek: 7, perMonth: 30,
    desc: "Every moon phase, sign change and transit, and never more than 1 a day." },
];

const BIG_ONES = new Set<NotificationCategory>([
  "eclipses", "retrograde_stations", "solar_return",
]);

/** Switch the sky and chart alerts to an amount's preset. */
export function applyAlertAmount(
  prefs: NotificationPreferences,
  amount: AlertAmount,
): NotificationPreferences {
  const next: NotificationPreferences = { ...prefs, alert_amount: amount };
  for (const c of [...categoriesInGroup("sky"), ...categoriesInGroup("chart")]) {
    const on = amount === "all" ? true : amount === "big" ? BIG_ONES.has(c) : DEFAULT_PREFERENCES[c];
    (next as unknown as Record<string, boolean>)[c] = on as boolean;
  }
  return next;
}

function capsFor(amount: AlertAmount | undefined): { perWeek: number; perMonth: number } {
  return ALERT_AMOUNTS.find((a) => a.key === amount) ?? ALERT_AMOUNTS[1];
}

/* ─── Retired categories ─── */

/**
 * The practice reminders were taken out in Dec 2026. Anyone who had them on
 * still has `true` stored, so the stored value is ignored rather than trusted.
 */
export const RETIRED_CATEGORIES: NotificationCategory[] = [
  "journal_checkin", "practice_reminders", "learning_reminder",
];

/** Stored preferences, filled out with the defaults, with retired ones off. */
export function effectivePreferences(
  stored: Partial<NotificationPreferences> | null | undefined,
): NotificationPreferences {
  const prefs: NotificationPreferences = { ...DEFAULT_PREFERENCES, ...(stored ?? {}) };
  for (const c of RETIRED_CATEGORIES) (prefs as unknown as Record<string, boolean>)[c] = false;
  if (prefs.preferred_minute !== 30) prefs.preferred_minute = 0;
  return prefs;
}

export const PAUSE_OPTIONS = [
  { label: "A day", hours: 24 },
  { label: "A week", hours: 24 * 7 },
  { label: "A month", hours: 24 * 30 },
] as const;

export function getPauseUntil(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

export function isPaused(prefs: NotificationPreferences, now: Date = new Date()): boolean {
  if (!prefs.paused_until) return false;
  return new Date(prefs.paused_until) > now;
}

/* ─── Priority ─── */

/**
 * When two things are true on the same day, this decides which one is sent.
 * Rarity first: a solar return happens once a year and a full moon happens
 * thirteen times, so the solar return wins.
 */
export const PRIORITY_ORDER: NotificationCategory[] = [
  "solar_return",
  "eclipses",
  "eclipse_season",
  "birthday_week",
  "major_transits",
  "transit_approaching",
  "retrograde_stations",
  "major_ingresses",
  "witchy_holidays",
  "full_moon",
  "new_moon",
  "journal_checkin",
  "practice_reminders",
  "retrograde_shadow",
  "new_moon_act",
  "mercury_retrograde",
  "quarter_moon",
  "daily_content",
  "learning_reminder",
  "re_engagement",
];

export function getPriority(category: NotificationCategory): number {
  const idx = PRIORITY_ORDER.indexOf(category);
  return idx === -1 ? 99 : idx;
}

/* ─── Delivery timing ─── */

/**
 * Categories delivered at their own astronomical moment rather than at the
 * user's chosen hour. A solar return announced at 7pm when it happened at
 * 4:12am is a worse notification than one that arrives when it happens.
 */
const NATURAL_TIME_EVENTS = new Set<NotificationCategory>([
  "full_moon",        // moonrise
  "new_moon",         // sunset
  "quarter_moon",     // sunrise
  "solar_return",     // the exact instant
  "eclipses",         // the exact instant
  "retrograde_stations",
  "major_ingresses",
]);

export function usesNaturalTime(category: NotificationCategory): boolean {
  return NATURAL_TIME_EVENTS.has(category);
}

/**
 * Quiet hours, as a pure function of the user's own local hour.
 *
 * 22:00–07:00 is convention, not evidence — I looked and there is no data
 * establishing an optimal window. It is a reasonable convention and worth
 * keeping, but it should not be described as research-backed.
 */
export const QUIET_START = 22;
export const QUIET_END = 7;

/** Is this local hour inside quiet hours? The window can wrap past midnight. */
export function isQuietHour(localHour: number, start: number = QUIET_START, end: number = QUIET_END): boolean {
  if (start === end) return false;
  return start > end
    ? localHour >= start || localHour < end
    : localHour >= start && localHour < end;
}

/* ─── Frequency caps ─── */

export interface SentNotification {
  category: NotificationCategory;
  /** ISO timestamp. */
  sent_at: string;
}

/**
 * The budget.
 *
 * These numbers were previously written down and enforced nowhere: the old
 * rate limiter kept its log in localStorage, and the only thing that sends
 * notifications is a cron running on a server, where localStorage does not
 * exist. The functions had no callers anywhere in the codebase.
 *
 * The evidence for any specific ceiling is weak — the two most-cited studies
 * contradict each other, and neither covers consumer astrology. What is clear
 * is that unsolicited volume is what drives people to switch push off, so the
 * budget is spent on things that actually happened rather than on reasons to
 * open the app.
 */
export const CAP_PER_DAY = 1;
export const CAP_PER_WEEK = 4;
export const CAP_PER_MONTH = 10;

function countSince(log: SentNotification[], now: Date, ms: number): number {
  const cutoff = now.getTime() - ms;
  return log.filter((e) => new Date(e.sent_at).getTime() > cutoff).length;
}

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

/**
 * "Already sent today" looks back 20 hours, not 24.
 *
 * The sender runs at the top of every hour and a send lands a few seconds
 * after it, so yesterday's 7 PM push was always 23 hours 59 minutes old when
 * today's 7 PM run asked. A 24-hour window therefore blocked every second
 * day: the daily reading arrived Monday, not Tuesday, Wednesday, not
 * Thursday. 20 hours still keeps two pushes off the same evening.
 */
const SAME_DAY = 20 * HOUR;

/**
 * Only interruptions count toward the weekly and monthly caps. The daily
 * reading is something the person asked for, and it used to count: after ten
 * of them in a month every full moon, retrograde and transit alert was over
 * budget and never sent.
 */
function interruptions(log: SentNotification[]): SentNotification[] {
  return log.filter((e) => e.category !== "daily_content" && e.category !== "tarot_reminder");
}

/** The calendar date of an instant where this person is, as YYYY-MM-DD. */
export function ymdInZone(at: Date, timeZone?: string | null): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timeZone || "UTC", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(at);
  } catch {
    return at.toISOString().slice(0, 10);
  }
}

/** Was something in `log` sent on the same local day as `now`? */
function sentToday(log: SentNotification[], now: Date, timeZone?: string | null): boolean {
  if (timeZone === undefined) return countSince(log, now, SAME_DAY) > 0;
  const today = ymdInZone(now, timeZone);
  return log.some((e) => ymdInZone(new Date(e.sent_at), timeZone) === today
    && new Date(e.sent_at).getTime() <= now.getTime());
}

/**
 * Would sending an alert now exceed the budget?
 *
 * The daily horoscope is separate: it never counts here, and alerts never
 * block it. Alerts get one a day, and a weekly and monthly limit set by the
 * amount the person picked.
 */
export function exceedsCaps(
  log: SentNotification[],
  now: Date = new Date(),
  amount: AlertAmount = "few",
  timeZone?: string | null,
): boolean {
  const alerts = interruptions(log);
  const { perWeek, perMonth } = capsFor(amount);
  if (sentToday(alerts, now, timeZone)) return true;
  if (countSince(alerts, now, 7 * DAY) >= perWeek) return true;
  if (countSince(alerts, now, 30 * DAY) >= perMonth) return true;
  return false;
}

/** Has today's horoscope already gone out? Alerts never block it. */
export function dailyReadingBlocked(
  log: SentNotification[],
  now: Date = new Date(),
  timeZone?: string | null,
): boolean {
  return sentToday(log.filter((e) => e.category === "daily_content"), now, timeZone);
}

/** Has today's pull reminder already gone out? */
export function tarotReminderBlocked(
  log: SentNotification[],
  now: Date = new Date(),
  timeZone?: string | null,
): boolean {
  return sentToday(log.filter((e) => e.category === "tarot_reminder"), now, timeZone);
}

/** Is a pull reminder due on this weekday? */
export function isTarotReminderDay(prefs: NotificationPreferences, weekday: number): boolean {
  if (!prefs.tarot_reminder) return false;
  return prefs.tarot_reminder_every === "week" ? weekday === (prefs.tarot_reminder_weekday ?? 0) : true;
}

/**
 * Re-engagement: day 7, day 21, day 60, then never again.
 *
 * Kept behind an off-by-default switch because it is the weakest-evidenced
 * thing in this file — there is no published benchmark for win-back cadence or
 * reactivation rates anywhere I could find. There is also a real cost to
 * getting it wrong now that Apple Intelligence and Android's notification
 * cooldown both learn from per-app engagement: sends that are ignored train
 * the OS to suppress the app for everybody.
 */
export const REENGAGEMENT_DAYS = [7, 21, 60] as const;

export function shouldSendReengagement(daysInactive: number, alreadySent: number): boolean {
  if (alreadySent >= REENGAGEMENT_DAYS.length) return false;
  return daysInactive >= REENGAGEMENT_DAYS[alreadySent];
}
