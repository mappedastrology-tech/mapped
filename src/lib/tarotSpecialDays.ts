/**
 * The days that get their own tarot pull: full and new moons, solstices and
 * equinoxes, eclipses, the person's birthday, New Year, and the 1st of each
 * month for the monthly pull.
 *
 * The sky dates come in as instants from the app's own moon and season
 * calendar (see skySource.ts) and are placed on the day they fall on where
 * the person is, using this device's clock. That is what fixed the mockup's
 * day-late moons: an instant placed on a UTC calendar can land on tomorrow.
 *
 * Pure: the sky source is passed in, so this file has no astronomy import.
 */

import { localDayKey, dayKeyToDate, type JournalReading, type PullKind, kindOf } from "./tarotJournal";

export type SpecialKind = Exclude<PullKind, "daily" | "spread" | "own-deck">;

export interface SkySource {
  moons(kind: "new" | "full", year: number): Date[];
  seasons(year: number): { springEquinox: Date; summerSolstice: Date; autumnEquinox: Date; winterSolstice: Date };
  eclipses(start: Date, end: Date): { at: Date; kind: "solar" | "lunar" }[];
}

export interface SpecialDay {
  /** YYYY-MM-DD on the person's own calendar. */
  key: string;
  kind: SpecialKind;
  /** "Full moon", "Winter solstice", "Your birthday"... */
  title: string;
}

export interface PullPosition { name: string; description: string }

export interface SpecialPull extends SpecialDay {
  /** "Full moon pull" */
  pullName: string;
  /** How often it comes round, for the "What each pull is for" panel. */
  how: string;
  /** What the pull is for, written for someone new to tarot. */
  purpose: string;
  positions: PullPosition[];
}

/* ─── What each pull is for ─── */

interface PullInfo { how: string; purpose: string; positions: PullPosition[] }

const P = (name: string, description: string): PullPosition => ({ name, description });

export const PULL_INFO: Record<SpecialKind, PullInfo> = {
  "full-moon": {
    how: "Once a month",
    purpose: "The moon is fully lit. People use a full moon to look at what has come to a head, and to let go of what they no longer need.",
    positions: [
      P("What came to a head", "Something that has been building and is now out in the open."),
      P("What to let go of", "A habit, worry or plan you can put down now."),
      P("What to keep", "What is working, and worth carrying into the next month."),
    ],
  },
  "new-moon": {
    how: "Once a month, when the moon is dark",
    purpose: "The moon is dark and a new cycle begins. People use a new moon to choose what to start.",
    positions: [
      P("What to start", "The thing that is ready to begin."),
      P("What will help it grow", "What to lean on as it gets going."),
      P("What to watch for", "What could get in the way."),
    ],
  },
  monthly: {
    how: "The 1st of each month",
    purpose: "A look at the month ahead, so you go in knowing where to put your energy.",
    positions: [
      P("The month ahead", "The main thread running through this month."),
      P("Where to put your energy", "What is most worth your time."),
      P("What to watch for", "What could trip you up."),
    ],
  },
  solstice: {
    how: "Twice a year",
    purpose: "The longest or shortest day of the year marks a new season. People use it to look at the season ahead.",
    positions: [
      P("The season ahead", "What the next three months are about."),
      P("What to tend", "What needs your care this season."),
      P("What to rest", "What can wait until the season turns."),
    ],
  },
  equinox: {
    how: "Twice a year",
    purpose: "Day and night are the same length, and a new season starts. People use it to look at the season ahead.",
    positions: [
      P("The season ahead", "What the next three months are about."),
      P("What to tend", "What needs your care this season."),
      P("What to rest", "What can wait until the season turns."),
    ],
  },
  eclipse: {
    how: "A few times a year",
    purpose: "An eclipse is known as a time of sudden change. People use it to look at what is shifting.",
    positions: [
      P("What is changing", "The part of your life that is on the move."),
      P("What to release", "What the change is asking you to let go of."),
      P("Where it leads", "Where this is taking you."),
    ],
  },
  birthday: {
    how: "Once a year",
    purpose: "Your birthday starts your own new year. People use it to look at the year ahead.",
    positions: [
      P("Your year ahead", "The theme of the year you are starting."),
      P("What to grow into", "Who you are becoming this year."),
      P("What to leave behind", "What belongs to the year you are finishing."),
    ],
  },
  "new-year": {
    how: "January 1",
    purpose: "One card for each season of the new year, so you can see the shape of the year ahead.",
    positions: [
      P("Winter", "January through March."),
      P("Spring", "April through June."),
      P("Summer", "July through September."),
      P("Fall", "October through December."),
    ],
  },
};

/**
 * Special pulls open to Free accounts (her call, Dec 2026: "All moons free").
 * One of each per moon; the other special pulls are part of Mapped+.
 */
export const FREE_SPECIAL_KINDS: SpecialKind[] = ["full-moon", "new-moon"];

export function isFreeSpecialKind(kind: SpecialKind): boolean {
  return FREE_SPECIAL_KINDS.includes(kind);
}

/** True for the spread id a free special pull is drawn as ("special-full-moon"). */
export function isFreeSpecialId(id: string | null | undefined): boolean {
  return FREE_SPECIAL_KINDS.some((k) => id === `special-${k}`);
}

/** The kinds in the order the "What each pull is for" panel lists them. */
export const PULL_ORDER: SpecialKind[] = ["full-moon", "new-moon", "monthly", "solstice", "equinox", "eclipse", "birthday", "new-year"];

export const PULL_LABEL: Record<SpecialKind, string> = {
  "full-moon": "Full moon", "new-moon": "New moon", monthly: "Your monthly pull",
  solstice: "Solstices", equinox: "Equinoxes", eclipse: "Eclipses",
  birthday: "Your birthday", "new-year": "New Year",
};

/* ─── Hemisphere ─── */

const SOUTHERN_ZONE = /^(Australia\/|Pacific\/Auckland|Pacific\/Chatham|Pacific\/Fiji|America\/(Argentina|Sao_Paulo|Santiago|Montevideo|Asuncion|Lima|La_Paz)|Africa\/(Johannesburg|Maputo|Harare|Windhoek|Lusaka|Gaborone)|Indian\/(Mauritius|Reunion))/;

/** True where the seasons are flipped, judged from the device's time zone. */
export function isSouthern(timeZone?: string): boolean {
  let tz = timeZone;
  if (!tz) { try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { tz = ""; } }
  return SOUTHERN_ZONE.test(tz || "");
}

/* ─── The days ─── */

export interface Birthday { month: number; day: number } // month 1-12

/** Reads a chart birth date like "1993-11-12" or "11/12/1993". */
export function parseBirthday(text: string | null | undefined): Birthday | null {
  if (!text) return null;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text.trim());
  if (m) return { month: Number(m[2]), day: Number(m[3]) };
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(text.trim());
  if (m) return { month: Number(m[1]), day: Number(m[2]) };
  return null;
}

function key(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** Every special day in a calendar year, sorted, on the device's own calendar. */
export function specialDaysForYear(year: number, sky: SkySource, opts: { birthday?: Birthday | null; southern?: boolean } = {}): SpecialDay[] {
  const out: SpecialDay[] = [];
  const add = (at: Date, kind: SpecialKind, title: string) => {
    const k = localDayKey(at);
    if (k.startsWith(`${year}-`)) out.push({ key: k, kind, title });
  };
  for (const at of sky.moons("full", year)) add(at, "full-moon", "Full moon");
  for (const at of sky.moons("new", year)) add(at, "new-moon", "New moon");
  for (const y of [year]) {
    const s = sky.seasons(y);
    const south = !!opts.southern;
    add(s.springEquinox, "equinox", south ? "Fall equinox" : "Spring equinox");
    add(s.summerSolstice, "solstice", south ? "Winter solstice" : "Summer solstice");
    add(s.autumnEquinox, "equinox", south ? "Spring equinox" : "Fall equinox");
    add(s.winterSolstice, "solstice", south ? "Summer solstice" : "Winter solstice");
  }
  const start = new Date(year, 0, 1);
  const end = new Date(year + 1, 0, 1);
  for (const e of sky.eclipses(new Date(start.getTime() - 86400000), new Date(end.getTime() + 86400000))) {
    add(e.at, "eclipse", e.kind === "solar" ? "Solar eclipse" : "Lunar eclipse");
  }
  out.push({ key: key(year, 1, 1), kind: "new-year", title: "New Year" });
  for (let m = 1; m <= 12; m++) out.push({ key: key(year, m, 1), kind: "monthly", title: `${new Date(year, m - 1, 1).toLocaleDateString("en-US", { month: "long" })} pull` });
  if (opts.birthday) {
    const { month, day } = opts.birthday;
    // A February 29 birthday falls on the 28th in other years.
    const lastDay = new Date(year, month, 0).getDate();
    out.push({ key: key(year, month, Math.min(day, lastDay)), kind: "birthday", title: "Your birthday" });
  }
  return out.sort((a, b) => a.key.localeCompare(b.key) || PULL_ORDER.indexOf(a.kind) - PULL_ORDER.indexOf(b.kind));
}

/** Special days that fall in one month (month 0-11). */
export function specialDaysForMonth(year: number, month: number, sky: SkySource, opts: { birthday?: Birthday | null; southern?: boolean } = {}): SpecialDay[] {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  return specialDaysForYear(year, sky, opts).filter((d) => d.key.startsWith(prefix));
}

export function toPull(day: SpecialDay): SpecialPull {
  const info = PULL_INFO[day.kind];
  const pullName = day.kind === "monthly" ? `Your ${day.title}` : `${day.title} pull`;
  return { ...day, pullName, ...info };
}

/** Days between two day keys, b minus a. */
export function daysBetween(a: string, b: string): number {
  return Math.round((dayKeyToDate(b).getTime() - dayKeyToDate(a).getTime()) / 86400000);
}

/**
 * How many days around a special day its pull is offered. A moon or season
 * pull is usually done on the day or the night before or after; the monthly
 * pull any time in the first week.
 */
function pullWindow(kind: SpecialKind): { before: number; after: number } {
  if (kind === "monthly") return { before: 0, after: 6 };
  if (kind === "new-year") return { before: 0, after: 6 };
  if (kind === "birthday") return { before: 0, after: 2 };
  return { before: 1, after: 1 };
}

/** True when a pull of this kind was saved for this day (within its window). */
export function pullDone(day: SpecialDay, readings: JournalReading[]): boolean {
  const w = pullWindow(day.kind);
  return readings.some((r) => {
    if (kindOf(r) !== day.kind) return false;
    const gap = daysBetween(day.key, localDayKey(r.date));
    return gap >= -w.before && gap <= w.after + 1;
  });
}

export interface BannerPull {
  /** The pull to offer now, if one is open today. */
  now: (SpecialPull & { when: string }) | null;
  /** The next one after it. */
  next: (SpecialPull & { when: string }) | null;
}

/** "today", "tomorrow", "tonight"... how the banner says when a day is. */
export function whenText(dayKey: string, todayKey: string): string {
  const gap = daysBetween(todayKey, dayKey);
  if (gap === 0) return "today";
  if (gap === 1) return "tomorrow";
  if (gap === -1) return "yesterday";
  const d = dayKeyToDate(dayKey);
  return `on ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

/**
 * What the pull banner shows: the special pull that is open today and not
 * yet done, and the one coming after it. When two fall together, the rarer
 * one is offered (an eclipse before a full moon, a full moon before the
 * monthly pull).
 */
export function bannerPull(today: Date, sky: SkySource, readings: JournalReading[], opts: { birthday?: Birthday | null; southern?: boolean } = {}): BannerPull {
  const todayKey = localDayKey(today);
  const year = today.getFullYear();
  const days = [...specialDaysForYear(year - 1, sky, opts), ...specialDaysForYear(year, sky, opts), ...specialDaysForYear(year + 1, sky, opts)];
  const rarity: SpecialKind[] = ["eclipse", "birthday", "new-year", "solstice", "equinox", "full-moon", "new-moon", "monthly"];
  const open = days.filter((d) => {
    const w = pullWindow(d.kind);
    const gap = daysBetween(d.key, todayKey);
    return gap >= -w.before && gap <= w.after && !pullDone(d, readings);
  }).sort((a, b) => rarity.indexOf(a.kind) - rarity.indexOf(b.kind) || a.key.localeCompare(b.key));
  // New Year's own pull replaces January's monthly pull on Jan 1.
  const nowDay = open[0] ?? null;
  const upcoming = days.filter((d) => d.key > todayKey && (!nowDay || d.key !== nowDay.key || d.kind !== nowDay.kind))
    .filter((d) => !(nowDay && d.kind === nowDay.kind && Math.abs(daysBetween(d.key, nowDay.key)) <= 2));
  const nextDay = upcoming.find((d) => !open.includes(d)) ?? null;
  return {
    now: nowDay ? { ...toPull(nowDay), when: whenText(nowDay.key, todayKey) } : null,
    next: nextDay ? { ...toPull(nextDay), when: whenText(nextDay.key, todayKey) } : null,
  };
}
