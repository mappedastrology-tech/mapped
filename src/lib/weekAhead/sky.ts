/**
 * The week's sky, as a list of events a week-ahead post can be written from.
 *
 * Everything is computed, never typed in: the same astronomy-engine searches
 * the Almanac uses (lib/astro/skyCalendar), plus the faster planets' sign
 * changes and the Moon's quarters, which skyCalendar doesn't list.
 *
 * What counts as an event worth a reader's attention, on purpose:
 *   - the Full and New Moon (and eclipses), the two quarters as minor notes
 *   - every planet changing sign, Sun through Pluto
 *   - every station (a planet turning retrograde or direct)
 *   - exact aspects between two planets. The Moon's aspects are left out:
 *     there are dozens a week and none lasts long enough to plan around.
 *
 * Times are instants. Which day an instant lands on is decided in the
 * reader's zone at render time; the post itself is written in Central time,
 * Mapped's home zone, and says so.
 */

import * as Astronomy from "astronomy-engine";
import {
  SIGNS, apparentLongitude, stationsBetween, ingressesBetween,
  exactAspectsBetween, eclipsesBetween,
} from "@/lib/astro/skyCalendar";

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

export type SkyEventKind =
  | "full-moon" | "new-moon" | "first-quarter" | "last-quarter"
  | "eclipse" | "ingress" | "station" | "aspect";

export interface SkyEvent {
  kind: SkyEventKind;
  /** ISO instant. */
  at: string;
  /** Bodies involved, e.g. ["Mercury", "Jupiter"] or ["Sun"]. */
  bodies: string[];
  /** Sign(s) involved: the sign entered, the lunation's sign, each body's sign for an aspect. */
  signs: string[];
  /** Aspect name or station direction, where it applies. */
  detail?: string;
  /** "major" events get their own section in a post; "minor" ones a line. */
  weight: "major" | "minor";
  /** A plain one-line label for lists and emails, e.g. "Mercury moves into Capricorn". */
  label: string;
}

const signOf = (lon: number) => SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30) % 12];

/** Sun, Mercury and Venus change sign too often for skyCalendar's yearly cache. */
const FAST = ["Sun", "Mercury", "Venus"] as const;

function fastIngresses(start: Date, end: Date): SkyEvent[] {
  const out: SkyEvent[] = [];
  for (const body of FAST) {
    const idx = (t: number) => Math.floor(apparentLongitude(body, new Date(t)) / 30) % 12;
    let prevT = start.getTime();
    let prevI = idx(prevT);
    for (let t = prevT + 2 * HOUR; t <= end.getTime(); t += 2 * HOUR) {
      const i = idx(t);
      if (i !== prevI) {
        let lo = prevT, hi = t;
        while (hi - lo > 30 * 1000) {
          const mid = (lo + hi) / 2;
          if (idx(mid) === prevI) lo = mid; else hi = mid;
        }
        const back = (prevI - i + 12) % 12 === 1;
        out.push({
          kind: "ingress", at: new Date(hi).toISOString(), bodies: [body], signs: [SIGNS[i]],
          detail: back ? "retrograde" : undefined, weight: body === "Sun" ? "major" : "minor",
          label: `${body} ${back ? "moves back into" : "moves into"} ${SIGNS[i]}`,
        });
      }
      prevT = t;
      prevI = i;
    }
  }
  return out;
}

const QUARTERS: Record<number, { kind: SkyEventKind; name: string; weight: "major" | "minor" }> = {
  0: { kind: "new-moon", name: "New Moon", weight: "major" },
  1: { kind: "first-quarter", name: "First Quarter Moon", weight: "minor" },
  2: { kind: "full-moon", name: "Full Moon", weight: "major" },
  3: { kind: "last-quarter", name: "Last Quarter Moon", weight: "minor" },
};

function lunations(start: Date, end: Date): SkyEvent[] {
  const out: SkyEvent[] = [];
  let q = Astronomy.SearchMoonQuarter(start);
  while (q.time.date < end) {
    const at = q.time.date;
    const sign = signOf(apparentLongitude("Moon", at));
    const meta = QUARTERS[q.quarter];
    out.push({
      kind: meta.kind, at: at.toISOString(), bodies: ["Moon"], signs: [sign],
      weight: meta.weight, label: `${meta.name} in ${sign}`,
    });
    q = Astronomy.NextMoonQuarter(q);
  }
  return out;
}

const ASPECT_VERB: Record<string, string> = {
  conjunction: "meets", sextile: "sextiles", square: "squares", trine: "trines", opposition: "opposes",
};

/** All events with start <= at < end, earliest first. */
export function skyEventsBetween(start: Date, end: Date): SkyEvent[] {
  const events: SkyEvent[] = [...lunations(start, end), ...fastIngresses(start, end)];

  for (const g of ingressesBetween(start, end)) {
    events.push({
      kind: "ingress", at: g.at.toISOString(), bodies: [g.planet], signs: [g.sign],
      detail: g.retrograde ? "retrograde" : undefined,
      // An outer planet changing sign is rare and big news; Mars is every ~6 weeks.
      weight: g.planet === "Mars" ? "minor" : "major",
      label: `${g.planet} ${g.retrograde ? "moves back into" : "moves into"} ${g.sign}`,
    });
  }

  for (const s of stationsBetween(start, end)) {
    events.push({
      kind: "station", at: s.at.toISOString(), bodies: [s.planet], signs: [s.sign], detail: s.direction,
      weight: s.planet === "Mercury" || s.planet === "Venus" || s.planet === "Mars" ? "major" : "minor",
      label: `${s.planet} turns ${s.direction} in ${s.sign}`,
    });
  }

  for (const e of eclipsesBetween(start, end)) {
    events.push({
      kind: "eclipse", at: e.at.toISOString(), bodies: e.kind === "solar" ? ["Sun", "Moon"] : ["Moon"],
      signs: [e.sign], detail: `${e.type} ${e.kind}`, weight: "major",
      label: `A ${e.type} ${e.kind} eclipse in ${e.sign}`,
    });
  }

  for (const x of exactAspectsBetween(start, end)) {
    if (x.a === "Moon" || x.b === "Moon") continue;
    const at = x.at;
    const outer = ["Saturn", "Uranus", "Neptune", "Pluto"];
    const bothOuter = outer.includes(x.a) && outer.includes(x.b);
    events.push({
      kind: "aspect", at: at.toISOString(), bodies: [x.a, x.b],
      signs: [signOf(apparentLongitude(x.a, at)), signOf(apparentLongitude(x.b, at))],
      detail: x.aspect,
      // The Sun meeting Mercury happens every few weeks and means little on its own.
      weight: bothOuter || (x.a === "Sun" && (x.b === "Mercury" || x.b === "Venus")) ? "minor" : "major",
      label: `${x.a} ${ASPECT_VERB[x.aspect]} ${x.b}`,
    });
  }

  events.sort((a, b) => a.at.localeCompare(b.at));
  return events;
}

/** Monday 00:00 in Central time for the week that contains `day`'s next Monday-or-today. */
export function weekStartCentral(from: Date): Date {
  // Find the next Monday (or today, if Monday) as a Central calendar date.
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" })
    .formatToParts(from);
  const get = (t: string) => ymd.find((p) => p.type === t)?.value ?? "";
  const dow = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday"));
  const ahead = dow === 0 ? 0 : 7 - dow;
  const base = Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day")) + ahead);
  // Central midnight is 05:00 or 06:00 UTC; take the later one and step back if DST.
  const guess = new Date(base + 6 * HOUR);
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", hourCycle: "h23" }).format(guess));
  return new Date(guess.getTime() - hour * HOUR);
}

/** The seven days starting at `monday` (Central). */
export function weekWindow(monday: Date): { start: Date; end: Date } {
  return { start: monday, end: new Date(monday.getTime() + 7 * DAY) };
}

/** "December 21 to 27" or "December 28 to January 3". */
export function weekLabel(monday: Date): string {
  const fmt = (d: Date, withMonth: boolean) => new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago", month: withMonth ? "long" : undefined, day: "numeric",
  }).format(d);
  const sunday = new Date(monday.getTime() + 6 * DAY + 12 * HOUR);
  const sameMonth = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "numeric" }).format(monday)
    === new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", month: "numeric" }).format(sunday);
  return `${fmt(monday, true)} to ${fmt(sunday, !sameMonth)}`;
}

/** "Wed Dec 23, 7:30 PM" in Central. */
export function centralWhen(iso: string): { day: string; date: number; time: string; weekday: string } {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return {
    weekday: get("weekday"), day: `${get("month")} ${get("day")}`, date: Number(get("day")),
    time: `${get("hour")}:${get("minute")} ${get("dayPeriod")}`,
  };
}

/**
 * The signs that feel an event most, as astrologers usually read it: the
 * sign it happens in plus the three that share its mode (cardinal, fixed or
 * mutable), because those sit on the same cross of the chart and are hit by
 * the conjunction, the opposition or a square. For an aspect, both planets'
 * signs count. Read for your Rising first, then your Sun.
 *
 * Computed, never written by the model, so "who is affected" can't drift
 * from the sky.
 */
const MODES: Record<string, string[]> = {
  cardinal: ["Aries", "Cancer", "Libra", "Capricorn"],
  fixed: ["Taurus", "Leo", "Scorpio", "Aquarius"],
  mutable: ["Gemini", "Virgo", "Sagittarius", "Pisces"],
};
const modeOf = (sign: string) => Object.keys(MODES).find((m) => MODES[m].includes(sign));

export function whoFeelsIt(e: Pick<SkyEvent, "kind" | "signs" | "detail">): string[] {
  const out = new Set<string>();
  for (const s of e.signs) {
    const m = modeOf(s);
    if (!m) continue;
    // A trine or sextile joins signs of different modes; only the two signs themselves are named.
    if (e.kind === "aspect" && (e.detail === "trine" || e.detail === "sextile")) out.add(s);
    else for (const x of MODES[m]) out.add(x);
  }
  return SIGNS.filter((s) => out.has(s));
}
