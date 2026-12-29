/**
 * Your Patterns: what someone's own journal entries have in common. Worked out
 * on the device from when they wrote and how much, never by an AI.
 */
import { detectCrisis } from "./crisis";
import type { JournalEntry } from "./journal";

/** Written entries needed before Your Patterns says anything. */
export const PATTERNS_MIN_ENTRIES = 5;
const HIDDEN_KEY = "mapped:journal_dismissed_patterns";

export interface JournalPattern {
  id: string;
  kind: "year" | "time" | "day" | "moon";
  /** The small line above the title. */
  kicker: string;
  title: string;
  text: string;
  /** Counts to draw. `on` marks the one the title is about. */
  bars?: { label: string; name: string; n: number; on: boolean }[];
  /** What the bars count, for a screen reader and the line under them. */
  unit?: "entries" | "words";
  /** The day of the week's planet, when one day leads. */
  planet?: string;
  /** The entry behind it, when it's a single one. */
  entryId?: string;
  /** When it was written. */
  date?: Date;
}

const TIMES = [
  { key: "morning", label: "Morning", title: "In the morning", when: "between 5 AM and noon" },
  { key: "afternoon", label: "Afternoon", title: "In the afternoon", when: "between noon and 5 PM" },
  { key: "evening", label: "Evening", title: "In the evening", when: "between 5 and 9 PM" },
  { key: "night", label: "Night", title: "Late at night", when: "between 9 PM and 5 AM" },
] as const;

const DAYS = [
  { planet: "Sun", label: "S", name: "Sunday", about: "Sunday is the Sun’s day in astrology, a day for yourself and what lights you up." },
  { planet: "Moon", label: "M", name: "Monday", about: "Monday is the Moon’s day in astrology, a day for feelings, home and rest." },
  { planet: "Mars", label: "T", name: "Tuesday", about: "Tuesday is Mars’s day in astrology, a day for energy, courage and getting started." },
  { planet: "Mercury", label: "W", name: "Wednesday", about: "Wednesday is Mercury’s day in astrology, a day for thinking, talking and writing." },
  { planet: "Jupiter", label: "T", name: "Thursday", about: "Thursday is Jupiter’s day in astrology, a day for growth, generosity and big plans." },
  { planet: "Venus", label: "F", name: "Friday", about: "Friday is Venus’s day in astrology, a day for love, beauty and pleasure." },
  { planet: "Saturn", label: "S", name: "Saturday", about: "Saturday is Saturn’s day in astrology, a day for patience, limits and finishing things." },
] as const;

const textOf = (e: JournalEntry) => (e.text || e.content || "").trim();
const wordsIn = (e: JournalEntry) => textOf(e).split(/\s+/).filter(Boolean).length;
/** The biggest count, or -1 when two are level: a tie isn't a habit. */
const leader = (counts: number[]) => {
  const top = Math.max(...counts);
  return counts.filter((n) => n === top).length === 1 ? counts.indexOf(top) : -1;
};

/** Everything worth showing, before anything the person hid is taken out. */
function allPatterns(entries: JournalEntry[], now: Date): JournalPattern[] {
  if (entries.length < PATTERNS_MIN_ENTRIES) return [];
  const out: JournalPattern[] = [];
  const tagged = entries.filter((e) => e.tags);

  // A year ago, within three days, whichever is closest. Never an entry from a
  // day someone was in danger: it shouldn't come back at them unasked.
  const yearAgo = new Date(now);
  yearAgo.setFullYear(yearAgo.getFullYear() - 1);
  const away = (e: JournalEntry) => Math.abs(new Date(e.created_at).getTime() - yearAgo.getTime());
  const then = entries
    .filter((e) => away(e) < 3 * 24 * 60 * 60 * 1000 && textOf(e) && !detectCrisis(textOf(e)))
    .sort((a, b) => away(a) - away(b))[0];
  if (then) {
    const words = textOf(then).split(/\s+/);
    out.push({
      id: `pat_last_year_${then.id}`, kind: "year", kicker: "About a year ago, you wrote", entryId: then.id, date: new Date(then.created_at),
      title: new Date(then.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      text: `“${words.slice(0, 18).join(" ")}${words.length > 18 ? "…" : ""}”`,
    });
  }

  const byTime = TIMES.map((t) => tagged.filter((e) => e.tags.timeOfDay === t.key).length);
  const timed = byTime.reduce((a, b) => a + b, 0);
  if (timed) {
    const at = leader(byTime), clear = at !== -1 && byTime[at] > timed * 0.45;
    out.push({
      id: "pat_time_of_day", kind: "time", kicker: "When you write", unit: "entries",
      title: clear ? TIMES[at].title : "At all hours",
      text: clear ? `You wrote ${byTime[at]} of your ${timed} entries ${TIMES[at].when}.` : "No time of day stands out yet.",
      bars: TIMES.map((t, i) => ({ label: t.label, name: t.label, n: byTime[i], on: clear && i === at })),
    });
  }

  const byDay = DAYS.map((d) => tagged.filter((e) => e.tags.planetaryDay === d.planet).length);
  const dayed = byDay.reduce((a, b) => a + b, 0);
  if (dayed) {
    const at = leader(byDay), clear = at !== -1 && byDay[at] >= 4 && byDay[at] > (dayed / 7) * 1.5;
    out.push({
      id: clear ? `pat_day_${DAYS[at].planet.toLowerCase()}` : "pat_day_none", kind: "day", kicker: "Your writing day", unit: "entries",
      title: clear ? DAYS[at].name : "Any day of the week",
      text: clear ? `You wrote ${byDay[at]} of your ${dayed} entries on a ${DAYS[at].name}. ${DAYS[at].about}` : "No day of the week stands out yet.",
      planet: clear ? DAYS[at].planet : undefined,
      bars: DAYS.map((d, i) => ({ label: d.label, name: d.name, n: byDay[i], on: clear && i === at })),
    });
  }

  // The full moon is one day a month, so writing every day already gives about
  // 3 in 100. It takes twice that to be worth saying.
  const full = tagged.filter((e) => e.tags.moonPhase === "full");
  const rest = tagged.filter((e) => e.tags.moonPhase !== "full");
  if (full.length >= 3) {
    const average = (list: JournalEntry[]) => Math.round(list.reduce((n, e) => n + wordsIn(e), 0) / list.length);
    const often = full.length / tagged.length >= 0.07;
    const more = rest.length >= 3 && average(rest) > 0 && average(full) >= average(rest) * 1.4;
    if (often || more) {
      out.push({
        id: "pat_full_moon", kind: "moon", kicker: "You and the full moon",
        title: often ? "It brings you back" : "You have more to say",
        text: [
          `You wrote ${full.length} of your ${tagged.length} entries on a full moon.`,
          more && "Those entries run longer than the rest.",
        ].filter(Boolean).join(" "),
        ...(more ? {
          unit: "words" as const,
          bars: [
            { label: "Full moon", name: "Full moon", n: average(full), on: true },
            { label: "Other days", name: "Other days", n: average(rest), on: false },
          ],
        } : {}),
      });
    }
  }
  return out;
}

/** What to show, and how many the person has hidden. */
export function journalPatterns(entries: JournalEntry[], now = new Date()): { shown: JournalPattern[]; hidden: number } {
  const all = allPatterns(entries, now), hidden = hiddenIds();
  const shown = all.filter((p) => !hidden.has(p.id));
  return { shown, hidden: all.length - shown.length };
}

function hiddenIds(): Set<string> {
  try {
    const list = JSON.parse(localStorage.getItem(HIDDEN_KEY) || "[]");
    return new Set(Array.isArray(list) ? list : []);
  } catch { return new Set(); }
}

export function hidePattern(id: string) {
  try { localStorage.setItem(HIDDEN_KEY, JSON.stringify([...hiddenIds().add(id)])); } catch { /* the device is full */ }
}

export function showHiddenPatterns() {
  try { localStorage.removeItem(HIDDEN_KEY); } catch { /* ignore */ }
}
