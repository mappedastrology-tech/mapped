"use client";
/**
 * Reads and writes the saved readings on this device and keeps the account
 * copy in step. Every change fires JOURNAL_CHANGED_EVENT so the calendar, the
 * Readings list and the save panel all show the same thing.
 */
import { useCallback, useEffect, useState } from "react";
import {
  getTarotHistoryKey, pushReadingToSupabase, deleteReadingFromSupabase,
} from "@/lib/completionSync";
import {
  JOURNAL_CHANGED_EVENT, readJournal, writeJournal, upsertReading, editReading, sortNewestFirst,
  type JournalReading, type ReadingDetails,
} from "@/lib/tarotJournal";

function storage(): Storage | null {
  try { return typeof window === "undefined" ? null : window.localStorage; } catch { return null; }
}

function announce() {
  try { window.dispatchEvent(new Event(JOURNAL_CHANGED_EVENT)); } catch { /* not in a browser */ }
}

export function loadReadings(userId: string | null | undefined): JournalReading[] {
  const s = storage();
  return s ? readJournal(s, getTarotHistoryKey(userId)) : [];
}

/** Saves a finished reading (or replaces one with the same id). */
export function saveReading(userId: string | null | undefined, reading: JournalReading): void {
  const s = storage();
  if (!s) return;
  const key = getTarotHistoryKey(userId);
  writeJournal(s, key, upsertReading(readJournal(s, key), reading));
  announce();
  void pushReadingToSupabase(reading);
}

/** Changes a reading's name, tags, note, mood or question. */
export function updateReading(userId: string | null | undefined, id: string, patch: Partial<ReadingDetails>): JournalReading | null {
  const s = storage();
  if (!s) return null;
  const key = getTarotHistoryKey(userId);
  const list = writeJournal(s, key, editReading(readJournal(s, key), id, patch));
  announce();
  const changed = list.find((r) => r.id === id) ?? null;
  if (changed) void pushReadingToSupabase(changed);
  return changed;
}

export function removeReading(userId: string | null | undefined, id: string): void {
  const s = storage();
  if (!s) return;
  const key = getTarotHistoryKey(userId);
  writeJournal(s, key, readJournal(s, key).filter((r) => r.id !== id));
  announce();
  void deleteReadingFromSupabase(id);
}

export interface JournalApi {
  readings: JournalReading[];
  save: (r: JournalReading) => void;
  update: (id: string, patch: Partial<ReadingDetails>) => void;
  remove: (id: string) => void;
}

/**
 * The saved readings, kept current. `demo` shows a fixed set held in memory
 * and changes nothing on the device or the account (used for the preview
 * pictures only).
 */
export function useJournal(userId: string | null | undefined, demo?: JournalReading[]): JournalApi {
  const [readings, setReadings] = useState<JournalReading[]>(() => (demo ? sortNewestFirst(demo) : []));
  useEffect(() => {
    if (demo) return;
    const refresh = () => setReadings(loadReadings(userId));
    refresh();
    const onStorage = (e: StorageEvent) => { if (!e.key || e.key === getTarotHistoryKey(userId)) refresh(); };
    window.addEventListener(JOURNAL_CHANGED_EVENT, refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(JOURNAL_CHANGED_EVENT, refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, [userId, demo]);

  const save = useCallback((r: JournalReading) => {
    if (demo) { setReadings((prev) => upsertReading(prev, r)); return; }
    saveReading(userId, r);
  }, [userId, demo]);
  const update = useCallback((id: string, patch: Partial<ReadingDetails>) => {
    if (demo) { setReadings((prev) => editReading(prev, id, patch)); return; }
    updateReading(userId, id, patch);
  }, [userId, demo]);
  const remove = useCallback((id: string) => {
    if (demo) { setReadings((prev) => prev.filter((r) => r.id !== id)); return; }
    removeReading(userId, id);
  }, [userId, demo]);

  return { readings, save, update, remove };
}
