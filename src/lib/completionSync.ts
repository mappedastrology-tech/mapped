/**
 * Completion Sync — dual-write layer for ritual completions.
 *
 * Strategy: localStorage is the fast, always-available source of truth.
 * Supabase is the durable backup that syncs when the user is online
 * and authenticated. On login, we merge: any local-only records get
 * pushed to Supabase, and any Supabase-only records get pulled to local.
 *
 * Also syncs tarot reading history.
 */

import { supabase } from "./supabase";
import {
  type JournalReading, type ReadingDetails, detailsOf, mergeDetails, readJournal, writeJournal, JOURNAL_CHANGED_EVENT,
} from "./tarotJournal";
import { type CompletionRecord, getAllCompletions } from "./feedback";

// ═══════════════════════════════════════════════════════════════════════════
// COMPLETIONS — push local records to Supabase
// ═══════════════════════════════════════════════════════════════════════════

const COMPLETIONS_TABLE = "ritual_completions";
const TAROT_TABLE = "tarot_readings";
const COMPLETIONS_KEY = "mapped:completions";
const TAROT_KEY_BASE = "mapped:tarot-history";

/** Return the user-scoped tarot history localStorage key. */
export function getTarotHistoryKey(userId?: string | null): string {
  return userId ? `${TAROT_KEY_BASE}:${userId}` : TAROT_KEY_BASE;
}

/**
 * Push a single completion to Supabase (fire-and-forget).
 * Called from saveCompletion() after writing to localStorage.
 */
export async function pushCompletionToSupabase(record: CompletionRecord): Promise<void> {
  try {
    // The table requires a mood word and a fit rating (NOT NULL). A check-in
    // skipped before those were answered stays on this device only.
    if (!isSyncableCompletion(record)) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return; // Not logged in — skip silently

    await supabase.from(COMPLETIONS_TABLE).upsert({
      id: record.id,
      user_id: session.user.id,
      ritual_id: record.ritualId,
      ritual_title: record.ritualTitle,
      completed_at: record.completedAt,
      mood_word: record.moodWord,
      mood_category: record.moodCategory,
      fit_rating: record.fitRating,
      journal_entry: record.journalEntry || null,
      moon_phase: record.moonPhase,
      zodiac_season: record.zodiacSeason,
      day_of_week: record.dayOfWeek,
      time_of_day: record.timeOfDay,
      was_recommendation: record.wasRecommendation,
      was_override: record.wasOverride,
      was_user_searched: record.wasUserSearched,
    }, { onConflict: "id" });
  } catch {
    // Network error — local copy is fine, will sync later
  }
}

/** Whether a completion has the answers the ritual_completions table requires. */
export function isSyncableCompletion(r: CompletionRecord): boolean {
  return !!r.moodWord && !!r.fitRating;
}

/**
 * Full sync on login or app startup.
 * 1. Push any local records missing from Supabase
 * 2. Pull any Supabase records missing from local
 */
export async function syncCompletions(): Promise<{ pushed: number; pulled: number }> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return { pushed: 0, pulled: 0 };

    const userId = session.user.id;
    const localRecords = getAllCompletions();
    const localIds = new Set(localRecords.map((r) => r.id));

    // Fetch all remote records
    const { data: remoteRows, error } = await supabase
      .from(COMPLETIONS_TABLE)
      .select("*")
      .eq("user_id", userId);

    if (error) throw error;
    const remoteRecords = (remoteRows || []) as Record<string, unknown>[];
    const remoteIds = new Set(remoteRecords.map((r) => r.id as string));

    // Push local-only records to Supabase
    const toPush = localRecords.filter((r) => !remoteIds.has(r.id) && isSyncableCompletion(r));
    if (toPush.length > 0) {
      await supabase.from(COMPLETIONS_TABLE).upsert(
        toPush.map((r) => ({
          id: r.id,
          user_id: userId,
          ritual_id: r.ritualId,
          ritual_title: r.ritualTitle,
          completed_at: r.completedAt,
          mood_word: r.moodWord,
          mood_category: r.moodCategory,
          fit_rating: r.fitRating,
          journal_entry: r.journalEntry || null,
          moon_phase: r.moonPhase,
          zodiac_season: r.zodiacSeason,
          day_of_week: r.dayOfWeek,
          time_of_day: r.timeOfDay,
          was_recommendation: r.wasRecommendation,
          was_override: r.wasOverride,
          was_user_searched: r.wasUserSearched,
        })),
        { onConflict: "id" }
      );
    }

    // Pull remote-only records to localStorage
    const toPull = remoteRecords.filter((r) => !localIds.has(r.id as string));
    if (toPull.length > 0) {
      const pulled: CompletionRecord[] = toPull.map((r) => ({
        id: r.id as string,
        ritualId: r.ritual_id as string,
        ritualTitle: r.ritual_title as string,
        completedAt: r.completed_at as string,
        moodWord: r.mood_word as string,
        moodCategory: r.mood_category as CompletionRecord["moodCategory"],
        fitRating: r.fit_rating as CompletionRecord["fitRating"],
        journalEntry: (r.journal_entry as string) || undefined,
        moonPhase: r.moon_phase as string,
        zodiacSeason: r.zodiac_season as string,
        dayOfWeek: r.day_of_week as string,
        timeOfDay: r.time_of_day as CompletionRecord["timeOfDay"],
        wasRecommendation: r.was_recommendation as boolean,
        wasOverride: r.was_override as boolean,
        wasUserSearched: r.was_user_searched as boolean,
      }));
      const merged = [...localRecords, ...pulled];
      merged.sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime());
      try {
        localStorage.setItem(COMPLETIONS_KEY, JSON.stringify(merged));
      } catch {}
    }

    return { pushed: toPush.length, pulled: toPull.length };
  } catch {
    return { pushed: 0, pulled: 0 };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// TAROT READINGS — same pattern
// ═══════════════════════════════════════════════════════════════════════════

type SavedReading = JournalReading;

/**
 * The account copy keeps a reading's name, tags, note, mood, question and kind
 * in a `details` column (an added column; see
 * supabase/migrations/*_tarot_reading_details.sql). Until that column exists
 * the readings still sync exactly as before and the extras stay on the device:
 * a write that the database refuses for the missing column is sent again
 * without it.
 */
let detailsColumnMissing = false;

function readingRow(r: SavedReading, userId: string, withDetails: boolean): Record<string, unknown> {
  const row: Record<string, unknown> = {
    id: r.id,
    user_id: userId,
    read_at: r.date,
    deck: r.deck,
    spread_name: r.spreadName,
    cards: r.cards, // stored as JSONB
  };
  if (withDetails) row.details = detailsOf(r);
  return row;
}

function isMissingDetailsColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST204" || error.code === "42703" || /details/i.test(error.message ?? "");
}

async function upsertReadings(rows: SavedReading[], userId: string): Promise<void> {
  if (rows.length === 0) return;
  if (!detailsColumnMissing) {
    const { error } = await supabase.from(TAROT_TABLE)
      .upsert(rows.map((r) => readingRow(r, userId, true)), { onConflict: "id" });
    if (!error) return;
    if (!isMissingDetailsColumn(error)) return;
    detailsColumnMissing = true;
  }
  await supabase.from(TAROT_TABLE)
    .upsert(rows.map((r) => readingRow(r, userId, false)), { onConflict: "id" });
}

/** Saves a new reading, or a change to one, to the account (fire-and-forget). */
export async function pushReadingToSupabase(reading: SavedReading): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;
    await upsertReadings([reading], session.user.id);
  } catch {}
}

/**
 * Deleting a saved reading.
 *
 * A reading lives on the device and in the account. Deleting it used to clear
 * only the device copy, so the next visit to Tarot pulled it straight back
 * from the account. Now the account copy is deleted too, and the id is kept in
 * a small "deleted" list on the device until the account delete has gone
 * through, so a delete made offline (or one that fails) is finished on the
 * next sync instead of the reading coming back.
 */
function tarotDeletedKey(userId: string): string {
  return `mapped:tarot-deleted:${userId}`;
}

function readDeletedIds(userId: string): Set<string> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(tarotDeletedKey(userId)) || "[]");
    return new Set(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

function writeDeletedIds(userId: string, ids: Set<string>): void {
  try {
    if (ids.size === 0) localStorage.removeItem(tarotDeletedKey(userId));
    else localStorage.setItem(tarotDeletedKey(userId), JSON.stringify([...ids]));
  } catch { /* storage unavailable */ }
}

/** Delete one saved reading from the account (the caller clears the device copy). */
export async function deleteReadingFromSupabase(readingId: string): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return; // Signed out: the reading only ever lived here.
    const userId = session.user.id;
    const pending = readDeletedIds(userId);
    pending.add(readingId);
    writeDeletedIds(userId, pending);
    const { error } = await supabase.from(TAROT_TABLE).delete()
      .eq("user_id", userId).eq("id", readingId);
    if (!error) {
      const after = readDeletedIds(userId);
      after.delete(readingId);
      writeDeletedIds(userId, after);
    }
  } catch { /* left on the deleted list; the next sync finishes it */ }
}

export async function syncTarotReadings(): Promise<{ pushed: number; pulled: number }> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return { pushed: 0, pulled: 0 };

    const userId = session.user.id;
    const scopedKey = getTarotHistoryKey(userId);
    const localReadings: SavedReading[] = readJournal(localStorage, scopedKey);
    const localIds = new Set(localReadings.map((r) => r.id));

    const { data: remoteRows, error } = await supabase
      .from(TAROT_TABLE)
      .select("*")
      .eq("user_id", userId);

    if (error) throw error;
    // Finish any delete that didn't reach the account, and never pull a
    // deleted reading back onto the device.
    const deleted = readDeletedIds(userId);
    if (deleted.size > 0) {
      const { error: delError } = await supabase.from(TAROT_TABLE).delete()
        .eq("user_id", userId).in("id", [...deleted]);
      if (!delError) writeDeletedIds(userId, new Set());
    }
    const remoteRecords = ((remoteRows || []) as Record<string, unknown>[])
      .filter((r) => !deleted.has(r.id as string));
    const remoteIds = new Set(remoteRecords.map((r) => r.id as string));

    const remoteById = new Map(remoteRecords.map((r) => [r.id as string, r]));
    const remoteDetails = (r: Record<string, unknown> | undefined): ReadingDetails | null =>
      r && r.details && typeof r.details === "object" ? r.details as ReadingDetails : null;

    // Push: readings the account doesn't have, and readings whose name, tags
    // or note were changed here more recently than the account copy.
    const toPush = localReadings.filter((r) => {
      const remote = remoteById.get(r.id);
      if (!remote) return true;
      if (!r.updatedAt) return false;
      const theirs = remoteDetails(remote)?.updatedAt;
      return !theirs || Date.parse(r.updatedAt) > Date.parse(theirs);
    });
    await upsertReadings(toPush, userId);

    // Pull: readings made on another device, and newer edits made there.
    const toPull = remoteRecords.filter((r) => !localIds.has(r.id as string));
    const pulled: SavedReading[] = toPull.map((r) => ({
      id: r.id as string,
      date: r.read_at as string,
      deck: r.deck as string,
      spreadName: r.spread_name as string,
      cards: r.cards as SavedReading["cards"],
      ...(remoteDetails(r) ?? {}),
    }));
    let changed = pulled.length > 0;
    const merged = localReadings.map((r) => {
      const next = mergeDetails(r, remoteDetails(remoteById.get(r.id)));
      if (next !== r) changed = true;
      return next;
    });
    if (changed) {
      writeJournal(localStorage, scopedKey, [...merged, ...pulled]);
      try { window.dispatchEvent(new Event(JOURNAL_CHANGED_EVENT)); } catch { /* not in a browser */ }
    }

    return { pushed: toPush.length, pulled: toPull.length };
  } catch {
    return { pushed: 0, pulled: 0 };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// FULL SYNC — call on app startup or login
// ═══════════════════════════════════════════════════════════════════════════

export async function syncAllData(): Promise<void> {
  await Promise.all([syncCompletions(), syncTarotReadings()]);
}
