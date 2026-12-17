/**
 * What the Home Screen and Lock Screen widgets show, worked out in the app.
 *
 * Widgets can't run the app's code, so the app writes a small snapshot for
 * them each time it opens (see syncWidgets.ts). Everything about the sky is
 * worked out for the next seven days ahead of time, so the moon, the week, the
 * countdowns, the Almanac lines and the day's tarot card stay right even on
 * days the person doesn't open Mapped. Only the personal reading (the daily
 * horoscope) and the journal streak need the app to have been opened that day.
 *
 * Wording is for someone who has never opened a birth chart: what the moon is
 * doing, said as what it means for their day.
 *
 * Pure: no React, no storage, no network. Tested in tests/widgetData.test.ts.
 */
import { getMoonLongitude, getMoonPhaseFraction, getMoonIllumination, nextMoonEventInstant } from "@/lib/astro/currentSky";
import { getGoodForToday } from "@/lib/almanacData";
import { overallDayScore, tierFor, TIER_WORD } from "@/lib/almanacCategories";
import { ALL_CARDS } from "@/lib/tarot";
import { mixDailySeed } from "@/lib/dailyCardSeed";

export const WIDGET_DATA_VERSION = 1;

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
] as const;
export type SignName = (typeof SIGNS)[number];

/** What the moon in each sign means for the day, as one plain sentence. */
export const MOON_SIGN_LINE: Record<SignName, string> = {
  Aries: "Energy comes back today.",
  Taurus: "Slow down and enjoy something real.",
  Gemini: "Talk it out and ask the question.",
  Cancer: "Home and feelings come first today.",
  Leo: "Let yourself be seen today.",
  Virgo: "Tidy up the one thing that's bugging you.",
  Libra: "Look for the fair middle ground.",
  Scorpio: "Feelings run deep, so be honest.",
  Sagittarius: "Say yes to something new.",
  Capricorn: "Do the serious work first.",
  Aquarius: "Try it a different way today.",
  Pisces: "Rest, dream and go easy on yourself.",
};

/** One word for each day of the week strip, from the moon's sign. */
export const MOON_SIGN_WORD: Record<SignName, string> = {
  Aries: "Start", Taurus: "Savor", Gemini: "Talk", Cancer: "Nest",
  Leo: "Shine", Virgo: "Tidy", Libra: "Balance", Scorpio: "Go deep",
  Sagittarius: "Explore", Capricorn: "Work", Aquarius: "Change", Pisces: "Rest",
};

export type PhaseKey =
  | "new" | "waxing-crescent" | "first-quarter" | "waxing-gibbous"
  | "full" | "waning-gibbous" | "last-quarter" | "waning-crescent";

/** Plain names for the moon's shapes, and what each part of the month is for. */
export const PHASES: Record<PhaseKey, { name: string; line: string }> = {
  "new": { name: "New moon", line: "Set one intention for the month." },
  "waxing-crescent": { name: "Growing crescent", line: "Take the first small step." },
  "first-quarter": { name: "Half moon", line: "Push on what you started." },
  "waxing-gibbous": { name: "Almost full", line: "Fine-tune what you've started." },
  "full": { name: "Full moon", line: "Let go of something heavy." },
  "waning-gibbous": { name: "Just past full", line: "Share what you've learned." },
  "last-quarter": { name: "Half moon", line: "Clear out what's in your way." },
  "waning-crescent": { name: "Thin crescent", line: "Rest before the new moon." },
};

export function phaseKeyFor(fraction: number): PhaseKey {
  if (fraction < 0.0625) return "new";
  if (fraction < 0.1875) return "waxing-crescent";
  if (fraction < 0.3125) return "first-quarter";
  if (fraction < 0.4375) return "waxing-gibbous";
  if (fraction < 0.5625) return "full";
  if (fraction < 0.6875) return "waning-gibbous";
  if (fraction < 0.8125) return "last-quarter";
  if (fraction < 0.9375) return "waning-crescent";
  return "new";
}

export function moonSignAt(date: Date): SignName {
  const lon = ((getMoonLongitude(date) % 360) + 360) % 360;
  return SIGNS[Math.floor(lon / 30) % 12];
}

/** "YYYY-MM-DD" for the device's own calendar day. */
export function localDayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * The next few times the moon changes sign, from `from` on. The moon moves
 * about half a degree an hour and never goes backward, so stepping in
 * ten-minute jumps and then narrowing to the minute is exact enough for a
 * clock time on a Lock Screen.
 */
export function nextSignChanges(from: Date, count = 5): { at: string; sign: SignName }[] {
  const out: { at: string; sign: SignName }[] = [];
  const STEP = 10 * 60 * 1000;
  let t = from.getTime();
  let sign = moonSignAt(new Date(t));
  const limit = t + 20 * 24 * 60 * 60 * 1000;
  while (out.length < count && t < limit) {
    const next = t + STEP;
    const s = moonSignAt(new Date(next));
    if (s !== sign) {
      // Narrow to the minute inside this ten-minute step.
      let lo = t, hi = next;
      while (hi - lo > 60 * 1000) {
        const mid = Math.floor((lo + hi) / 2);
        if (moonSignAt(new Date(mid)) === sign) lo = mid; else hi = mid;
      }
      out.push({ at: new Date(hi).toISOString(), sign: s });
      sign = s;
    }
    t = next;
  }
  return out;
}

export interface WidgetDay {
  /** Local calendar day this entry is for. */
  date: string;
  phase: PhaseKey;
  phaseName: string;
  phaseLine: string;
  /** Percent of the moon that's lit, 0–100. */
  lit: number;
  /** The moon's sign at local noon. */
  moonSign: SignName;
  moonSignLine: string;
  /** One word for the week strip. On a full or new moon day, the phase wins. */
  word: string;
  /** Two Almanac "good for" lines. */
  goodFor: string[];
  /** The Almanac's overall score for the day, out of 10, and its word. */
  score: number;
  scoreWord: string;
  /** This person's tarot card for the day (same as the app's card of the day). */
  card: { id: string; name: string; line: string };
}

export interface WidgetPersonal {
  /** The day this reading is for. Widgets show it on that day only. */
  date: string;
  headline: string;
  doLine: string;
  avoidLine: string;
}

export interface WidgetData {
  v: number;
  generatedAt: string;
  days: WidgetDay[];
  signChanges: { at: string; sign: SignName }[];
  moonEvents: { at: string; kind: "full" | "new"; sign: SignName }[];
  personal: WidgetPersonal | null;
  /** Journal streak as of `streakDate`; widgets drop it once that day has passed. */
  journalStreak: number | null;
  streakDate: string;
}

function noon(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
}

function sentence(s: string): string {
  const t = s.trim();
  if (!t) return t;
  const cap = t[0].toUpperCase() + t.slice(1);
  return /[.!?]$/.test(cap) ? cap : `${cap}.`;
}

export function buildWidgetDay(day: Date, cardSalt: number): WidgetDay {
  const at = noon(day);
  const phase = phaseKeyFor(getMoonPhaseFraction(at));
  const moonSign = moonSignAt(at);
  const good = getGoodForToday(at).activities.slice(0, 2).map((a) => a.activity);
  const score = overallDayScore(at);
  const card = ALL_CARDS[mixDailySeed(day, cardSalt) % ALL_CARDS.length];
  const word = phase === "full" ? "Let go" : phase === "new" ? "Begin" : MOON_SIGN_WORD[moonSign];
  return {
    date: localDayKey(day),
    phase,
    phaseName: PHASES[phase].name,
    phaseLine: PHASES[phase].line,
    lit: getMoonIllumination(at),
    moonSign,
    moonSignLine: MOON_SIGN_LINE[moonSign],
    word,
    goodFor: good,
    score,
    scoreWord: TIER_WORD[tierFor(score)],
    card: { id: card.id, name: card.name, line: sentence(card.uprightKeywords.slice(0, 2).join(" and ")) },
  };
}

export function buildWidgetData(opts: {
  now?: Date;
  cardSalt: number;
  horoscope?: { headline?: string; vibes?: string[]; avoid?: string[] } | null;
  /** The local day the horoscope was written for. */
  horoscopeDate?: string | null;
  journalStreak?: number | null;
}): WidgetData {
  const now = opts.now ?? new Date();
  const days: WidgetDay[] = [];
  for (let i = 0; i < 7; i++) {
    days.push(buildWidgetDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), opts.cardSalt));
  }

  const events: { at: string; kind: "full" | "new"; sign: SignName }[] = [];
  for (const kind of ["full", "new"] as const) {
    const at = nextMoonEventInstant(kind, now);
    events.push({ at: at.toISOString(), kind, sign: moonSignAt(at) });
  }
  events.sort((a, b) => a.at.localeCompare(b.at));

  const h = opts.horoscope;
  const personal: WidgetPersonal | null =
    h && h.headline && opts.horoscopeDate
      ? {
          date: opts.horoscopeDate,
          headline: sentence(h.headline),
          doLine: h.vibes?.[0] ? sentence(h.vibes[0]) : "",
          avoidLine: h.avoid?.[0] ? sentence(h.avoid[0]) : "",
        }
      : null;

  return {
    v: WIDGET_DATA_VERSION,
    generatedAt: now.toISOString(),
    days,
    signChanges: nextSignChanges(now),
    moonEvents: events,
    personal,
    journalStreak: typeof opts.journalStreak === "number" ? opts.journalStreak : null,
    streakDate: localDayKey(now),
  };
}
