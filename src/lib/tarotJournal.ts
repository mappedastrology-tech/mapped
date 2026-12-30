/**
 * Saved tarot readings: the "Readings" list and the calendar.
 *
 * Readings have always lived on the device under the user's tarot-history key
 * (see getTarotHistoryKey in completionSync), newest first, in the shape the
 * phone and desktop Tarot pages write. This module keeps that shape and adds
 * optional fields on top, so every reading saved before this change still
 * reads exactly as it did:
 *
 *   name     what the person called it (a name is made up from the date
 *            and the kind of pull when they haven't given one)
 *   tags     their own labels, like "work" or "love"
 *   note     what they wrote about it afterwards
 *   mood     how they felt, one of MOODS
 *   kind     which pull it was: the daily card, a spread, a moon pull...
 *   source   "own-deck" for a reading done with a physical deck and logged here
 *   updatedAt  when any of the above last changed, so the newer copy wins
 *
 * Everything here is pure (no Supabase, no React), so it can be tested.
 */

import { ALL_CARDS, getCardImagePath, SUIT_INFO } from "./tarot";
import { tarotMeanings } from "./tarotMeanings";
import { ORACLE_DECKS, getOracleDeck } from "./oracleDecks";

/** How many readings stay on the device. It was 50, which quietly dropped old ones. */
export const TAROT_HISTORY_LIMIT = 5000;

/** Fired on window whenever the saved readings change, so open screens refresh. */
export const JOURNAL_CHANGED_EVENT = "mapped:tarot-journal-changed";

export type PullKind =
  | "daily" | "spread" | "monthly"
  | "full-moon" | "new-moon" | "solstice" | "equinox" | "eclipse"
  | "birthday" | "new-year" | "own-deck";

export const MOODS = ["Calm", "Hopeful", "Curious", "Unsettled", "Low"] as const;
export type Mood = (typeof MOODS)[number];

export interface JournalCard {
  name: string;
  keywords?: string[];
  reversed?: boolean;
  position?: string;
  /** Set for cards from a deck the app doesn't have art for. */
  image?: string;
}

export interface JournalReading {
  id: string;
  /** ISO time of the reading. */
  date: string;
  deck: string;
  spreadName: string;
  cards: JournalCard[];
  question?: string;
  name?: string;
  tags?: string[];
  note?: string;
  mood?: Mood;
  kind?: PullKind;
  source?: "app" | "own-deck";
  /** Label of a physical deck the app doesn't sell, for own-deck readings. */
  deckLabel?: string;
  updatedAt?: string;
}

/** The extra fields, as stored in the account copy's `details` column. */
export type ReadingDetails = Pick<JournalReading,
  "name" | "tags" | "note" | "mood" | "kind" | "source" | "deckLabel" | "question" | "updatedAt">;

export const DETAIL_KEYS: (keyof ReadingDetails)[] = [
  "name", "tags", "note", "mood", "kind", "source", "deckLabel", "question", "updatedAt",
];

export function detailsOf(r: JournalReading): ReadingDetails {
  const out: ReadingDetails = {};
  for (const k of DETAIL_KEYS) {
    const v = r[k];
    if (v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0)) {
      (out as Record<string, unknown>)[k] = v;
    }
  }
  return out;
}

/* ─── Reading the device copy ─── */

function isCard(x: unknown): x is JournalCard {
  return !!x && typeof x === "object" && typeof (x as JournalCard).name === "string";
}

/** Cleans one stored entry, or returns null for something that isn't a reading. */
export function normalizeReading(raw: unknown): JournalReading | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string" || typeof r.date !== "string") return null;
  const cards = Array.isArray(r.cards) ? r.cards.filter(isCard) : [];
  const out: JournalReading = {
    ...(r as unknown as JournalReading),
    id: r.id,
    date: r.date,
    deck: typeof r.deck === "string" ? r.deck : "classic-tarot",
    spreadName: typeof r.spreadName === "string" ? r.spreadName : "Reading",
    cards,
  };
  // Pulls saved from Home used other names for the deck and the note, so they
  // showed as "Your own deck", with no picture, and the note never appeared.
  const old = r as { notes?: unknown };
  if (typeof old.notes === "string" && old.notes.trim() && !out.note) {
    out.note = old.notes.trim();
    out.updatedAt ??= r.date;
  }
  delete (out as { notes?: unknown }).notes;
  if (out.deck === "rider-waite") out.deck = "classic-tarot";
  if (out.deck === "animal-oracle" || out.deck === "stitched-animal-oracle") {
    out.deck = ORACLE_DECKS.find((d) => cards.length > 0 && cards.every((c) => d.cards.some((x) => x.animal === c.name)))?.id ?? "stitched-animal";
  }
  if (out.tags && !Array.isArray(out.tags)) delete out.tags;
  if (Array.isArray(out.tags)) out.tags = out.tags.filter((t) => typeof t === "string" && t.length > 0);
  if (out.mood && !(MOODS as readonly string[]).includes(out.mood)) delete out.mood;
  return out;
}

export function parseJournal(json: string | null | undefined): JournalReading[] {
  if (!json) return [];
  try {
    const raw: unknown = JSON.parse(json);
    if (!Array.isArray(raw)) return [];
    return sortNewestFirst(raw.map(normalizeReading).filter((r): r is JournalReading => !!r));
  } catch {
    return [];
  }
}

export function sortNewestFirst(list: JournalReading[]): JournalReading[] {
  return [...list].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function readJournal(storage: Pick<Storage, "getItem">, key: string): JournalReading[] {
  try { return parseJournal(storage.getItem(key)); } catch { return []; }
}

export function writeJournal(storage: Pick<Storage, "setItem">, key: string, list: JournalReading[]): JournalReading[] {
  const kept = sortNewestFirst(list).slice(0, TAROT_HISTORY_LIMIT);
  try { storage.setItem(key, JSON.stringify(kept)); } catch { /* storage full or unavailable */ }
  return kept;
}

/** Adds a reading, or replaces the one with the same id. */
export function upsertReading(list: JournalReading[], reading: JournalReading): JournalReading[] {
  return sortNewestFirst([reading, ...list.filter((r) => r.id !== reading.id)]);
}

/** Changes the extra fields of one reading and stamps updatedAt. */
export function editReading(
  list: JournalReading[], id: string, patch: Partial<ReadingDetails>, now: Date = new Date(),
): JournalReading[] {
  return list.map((r) => {
    if (r.id !== id) return r;
    const next: JournalReading = { ...r, ...patch, updatedAt: now.toISOString() };
    if (patch.tags) next.tags = uniqueTags(patch.tags);
    for (const k of DETAIL_KEYS) {
      const v = next[k];
      if (v === "" || (Array.isArray(v) && v.length === 0)) delete next[k];
    }
    return next;
  });
}

/**
 * Merges the account copy of a reading into the device copy. Cards, date and
 * deck never change after a reading is made; the extra fields go with
 * whichever side changed them last.
 */
export function mergeDetails(local: JournalReading, remote: ReadingDetails | null | undefined): JournalReading {
  if (!remote || typeof remote !== "object") return local;
  const localAt = local.updatedAt ? Date.parse(local.updatedAt) : 0;
  const remoteAt = remote.updatedAt ? Date.parse(remote.updatedAt) : 0;
  if (remoteAt <= localAt) return local;
  const next: JournalReading = { ...local };
  for (const k of DETAIL_KEYS) delete next[k];
  return { ...next, ...remote };
}

/* ─── Days ─── */

/** YYYY-MM-DD of an instant on this device's own calendar. */
export function localDayKey(at: Date | string): string {
  const d = typeof at === "string" ? new Date(at) : at;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function dayKeyToDate(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function byDay(list: JournalReading[]): Map<string, JournalReading[]> {
  const out = new Map<string, JournalReading[]>();
  for (const r of list) {
    const k = localDayKey(r.date);
    const arr = out.get(k) ?? [];
    arr.push(r);
    out.set(k, arr);
  }
  return out;
}

/* ─── Kinds and names ─── */

const SPECIAL_KINDS: PullKind[] = ["monthly", "full-moon", "new-moon", "solstice", "equinox", "eclipse", "birthday", "new-year"];

export function isSpecialKind(kind: PullKind): boolean {
  return SPECIAL_KINDS.includes(kind);
}

/** Which pull a reading was. Older readings carry no kind, so it is worked out. */
export function kindOf(r: JournalReading): PullKind {
  if (r.kind) return r.kind;
  if (r.source === "own-deck") return "own-deck";
  const s = r.spreadName.toLowerCase();
  if (s.includes("daily") || s.includes("card of the day") || s === "single card" || s.endsWith("— card of the day")) return "daily";
  if (r.cards.length === 1 && (s.includes("single") || s.includes("one card"))) return "daily";
  return "spread";
}

function monthDay(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

function monthName(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long" });
}

/** Spread name without a deck prefix like "Dog Oracle — " or a trailing "pull". */
function cleanSpreadName(spreadName: string): string {
  const parts = spreadName.split(" — ");
  const last = parts[parts.length - 1] || spreadName;
  return last.replace(/\s+pull$/i, "").trim();
}

/** The name a reading shows when the person hasn't named it. */
export function defaultName(r: JournalReading): string {
  const d = new Date(r.date);
  const kind = kindOf(r);
  switch (kind) {
    case "daily": return `Daily pull, ${monthDay(d)}`;
    case "monthly": return `${monthName(d)} pull`;
    case "new-year": return `New Year ${d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear()}`;
    case "own-deck": return `${r.deckLabel || "Own deck"}, ${monthDay(d)}`;
    case "full-moon":
    case "new-moon":
    case "solstice":
    case "equinox":
    case "eclipse":
    case "birthday":
      return `${cleanSpreadName(r.spreadName)}, ${monthDay(d)}`;
    default:
      // The date already shows beside every reading, so a spread's default
      // name says which deck it came from instead. Several readings from one
      // day could otherwise all read "Past · Present · Future, December 22".
      return `${cleanSpreadName(r.spreadName)}, ${(r.deckLabel || deckLabel(r.deck)).replace(/^The /, "")}`;
  }
}

export function displayName(r: JournalReading): string {
  return r.name?.trim() || defaultName(r);
}

/* ─── Decks and card art ─── */

export function isClassicDeck(deck: string): boolean {
  return deck === "classic" || deck === "classic-tarot" || deck === "";
}

export function deckLabel(deck: string): string {
  if (isClassicDeck(deck)) return "Classic Tarot";
  return getOracleDeck(deck)?.name ?? "Your own deck";
}

/** Every deck a reading can be logged against, with its card names. */
export function deckChoices(): { id: string; label: string; cards: string[] }[] {
  return [
    { id: "classic-tarot", label: "Classic Tarot", cards: ALL_CARDS.map((c) => c.name) },
    ...ORACLE_DECKS.map((d) => ({ id: d.id, label: d.name, cards: d.cards.map((c) => c.animal) })),
  ];
}

const CLASSIC_BY_NAME = new Map(ALL_CARDS.map((c) => [c.name.toLowerCase(), c]));

/**
 * The art for a saved card. Saved cards keep only the name, so the picture is
 * looked up by name in the deck it came from.
 */
export function cardImage(card: JournalCard, deck: string): string | null {
  if (card.image) return card.image;
  const key = card.name.trim().toLowerCase();
  if (isClassicDeck(deck)) {
    const c = CLASSIC_BY_NAME.get(key);
    return c ? getCardImagePath(c.id) : null;
  }
  const oracle = getOracleDeck(deck);
  const hit = oracle?.cards.find((c) => c.animal.toLowerCase() === key);
  if (hit) return hit.image;
  // A physical classic deck logged as "another deck" can still use the art.
  const classic = CLASSIC_BY_NAME.get(key);
  return classic ? getCardImagePath(classic.id) : null;
}

/**
 * What a saved card means, for reading it again later: the upright or
 * upside-down meaning from the deck. Null for a card the app doesn't know,
 * such as one logged from a physical deck of another kind.
 */
export function cardMeaning(card: JournalCard, deck: string): string | null {
  const key = card.name.trim().toLowerCase();
  const classic = CLASSIC_BY_NAME.get(key);
  if (isClassicDeck(deck) || (classic && !getOracleDeck(deck))) {
    if (!classic) return null;
    const m = tarotMeanings[classic.id];
    if (!m) return null;
    return card.reversed ? m.reversed : m.upright;
  }
  const hit = getOracleDeck(deck)?.cards.find((c) => c.animal.toLowerCase() === key);
  if (!hit) return null;
  if (card.reversed) return hit.reversed || hit.shadow || hit.meaning;
  return hit.meaning;
}

/** The card shown on a calendar day: the daily pull's card, or the first card of the day. */
export function dayCover(readings: JournalReading[]): { card: JournalCard; deck: string } | null {
  const daily = readings.find((r) => kindOf(r) === "daily" && r.cards.length > 0);
  const pick = daily ?? readings.find((r) => r.cards.length > 0);
  return pick ? { card: pick.cards[0], deck: pick.deck } : null;
}

/* ─── Tags and search ─── */

export function normalizeTag(tag: string): string {
  return tag.trim().replace(/^#+/, "").toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9\-_]/g, "").slice(0, 24);
}

export function uniqueTags(tags: string[]): string[] {
  const out: string[] = [];
  for (const t of tags) {
    const n = normalizeTag(t);
    if (n && !out.includes(n)) out.push(n);
  }
  return out;
}

/** Tags in use, the most used first. */
export function tagsByUse(list: JournalReading[]): string[] {
  const counts = new Map<string, number>();
  for (const r of list) for (const t of r.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
}

export interface ReadingFilter {
  text?: string;
  tag?: string | null;
  mood?: Mood | null;
}

function haystack(r: JournalReading): string {
  return [
    displayName(r), r.spreadName, deckLabel(r.deck), r.deckLabel ?? "",
    r.question ?? "", r.note ?? "", r.mood ?? "",
    ...(r.tags ?? []).map((t) => `#${t} ${t}`),
    ...r.cards.flatMap((c) => [c.name, c.position ?? "", ...(c.keywords ?? [])]),
  ].join(" \n ").toLowerCase();
}

export function filterReadings(list: JournalReading[], f: ReadingFilter): JournalReading[] {
  const words = (f.text ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((r) => {
    if (f.tag && !(r.tags ?? []).includes(f.tag)) return false;
    if (f.mood && r.mood !== f.mood) return false;
    if (words.length === 0) return true;
    const h = haystack(r);
    return words.every((w) => h.includes(w));
  });
}

/* ─── Patterns ─── */

const RANKS: Record<number, string> = { 1: "Aces", 11: "Pages", 12: "Knights", 13: "Queens", 14: "Kings" };
const NUMBER_WORDS = ["", "Aces", "Twos", "Threes", "Fours", "Fives", "Sixes", "Sevens", "Eights", "Nines", "Tens"];

/** What each suit and number tends to point to, for someone new to tarot. */
export const SUIT_MEANING: Record<string, string> = {
  major: "big life lessons and turning points",
  wands: "energy, drive and new ideas",
  cups: "feelings and relationships",
  swords: "thoughts, decisions and hard truths",
  pentacles: "money, work, home and the body",
};

export const NUMBER_MEANING: Record<string, string> = {
  Aces: "fresh starts", Twos: "choices and partnerships", Threes: "growth and teamwork",
  Fours: "rest and stability", Fives: "conflict and change", Sixes: "healing and balance",
  Sevens: "testing what you believe", Eights: "steady effort and movement", Nines: "nearly there",
  Tens: "endings that make room for what is next", Pages: "learning something new",
  Knights: "going after something", Queens: "looking after something well", Kings: "taking charge",
};

export interface Count { label: string; count: number }

export interface PatternReport {
  readings: number;
  cards: number;
  topCards: Count[];
  topSuit: Count | null;
  topNumber: Count | null;
  reversedPercent: number | null;
  topTags: Count[];
  moods: Count[];
}

function top(counts: Map<string, number>, n: number): Count[] {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([label, count]) => ({ label, count }));
}

function bump(m: Map<string, number>, k: string) { m.set(k, (m.get(k) ?? 0) + 1); }

/** Counts across the readings dated from `from` up to and including `to` (day keys). */
export function patterns(list: JournalReading[], from: string, to: string): PatternReport {
  const inRange = list.filter((r) => { const k = localDayKey(r.date); return k >= from && k <= to; });
  const cards = new Map<string, number>();
  const suits = new Map<string, number>();
  const numbers = new Map<string, number>();
  const tags = new Map<string, number>();
  const moods = new Map<string, number>();
  let total = 0, reversed = 0, couldReverse = 0;
  for (const r of inRange) {
    for (const t of r.tags ?? []) bump(tags, t);
    if (r.mood) bump(moods, r.mood);
    for (const c of r.cards) {
      total++;
      bump(cards, c.name);
      const classic = CLASSIC_BY_NAME.get(c.name.trim().toLowerCase());
      const reversible = isClassicDeck(r.deck) || !!getOracleDeck(r.deck)?.hasReversals || r.source === "own-deck";
      if (reversible) { couldReverse++; if (c.reversed) reversed++; }
      if (classic) {
        bump(suits, classic.suit);
        if (classic.suit !== "major") {
          const label = RANKS[classic.number] ?? NUMBER_WORDS[classic.number];
          if (label) bump(numbers, label);
        }
      }
    }
  }
  const topSuit = top(suits, 1)[0] ?? null;
  return {
    readings: inRange.length,
    cards: total,
    topCards: top(cards, 5),
    topSuit: topSuit ? { label: SUIT_INFO[topSuit.label]?.name ?? topSuit.label, count: topSuit.count } : null,
    topNumber: top(numbers, 1)[0] ?? null,
    reversedPercent: couldReverse > 0 ? Math.round((reversed / couldReverse) * 100) : null,
    topTags: top(tags, 3),
    moods: top(moods, 5),
  };
}

/** The suit key ("cups") from its display name ("Cups"), for SUIT_MEANING. */
export function suitKey(label: string): string {
  const hit = Object.entries(SUIT_INFO).find(([, v]) => v.name === label);
  return hit ? hit[0] : label.toLowerCase();
}

/* ─── New readings ─── */

export function newReadingId(now: Date = new Date()): string {
  return `${now.getTime()}${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`;
}
