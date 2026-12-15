"use client";

/**
 * The signed-in person's journal, for the desktop Journal and Today pages —
 * the same source as the mobile Journal: remote entries are pulled and merged
 * into localStorage first (a no-op offline or signed out), then read back.
 *
 * Count each journal date once, regardless of other activity.
 */

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getLocalEntries, pullJournalEntries, type JournalEntry } from "@/lib/journal";
import { journalStreak, entryDate } from "@/lib/journalStreak";
import { activeDaySet, activeDaysThisMonth } from "@/lib/activityHistory";

export function useJournalEntries() {
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<JournalEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let userId: string | null = null;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        userId = session?.user?.id ?? null;
        if (userId) await pullJournalEntries(userId);
      } catch { /* offline — the local copy is still the journal */ }
      if (cancelled) return;
      setEntries(getLocalEntries());
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  /** After a save on this screen: re-read the local journal. */
  const refresh = useCallback(() => setEntries(getLocalEntries()), []);

  const allDates = entries.map(entryDate);
  const streak = journalStreak(allDates);
  const activeDays = activeDaySet(allDates);
  const daysThisMonth = activeDaysThisMonth(activeDays);
  return { loading, entries, streak, activeDays, daysThisMonth, refresh };
}
