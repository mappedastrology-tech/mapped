/**
 * Ritual history for the Rituals page: what was done today, and how much this
 * month — no streak.
 *
 * The page used to count a "practice streak" from a `date` field on each
 * completion. saveCompletion (lib/feedback) has never written one; it writes
 * `completedAt`, an ISO timestamp. So the count was always zero and the page
 * said "Start your streak" forever, however many rituals someone had done.
 * This reads `completedAt`, and still accepts `date` in case any older record
 * carries it.
 *
 * Pure, local-time.
 */

import { activeDaySet, activeDaysThisMonth, dayKey } from "./activityHistory";

/** The fields a stored completion might carry. */
export interface CompletionLike {
  ritualId?: string;
  /** What saveCompletion writes: an ISO timestamp. */
  completedAt?: string;
  /** Older shape: a 'YYYY-MM-DD' day. */
  date?: string;
}

/** The local day a completion counts toward, or null if it has no usable date. */
export function completionDay(rec: CompletionLike): string | null {
  if (rec.completedAt) {
    const d = new Date(rec.completedAt);
    if (!isNaN(d.getTime())) return dayKey(d);
  }
  if (rec.date && /^\d{4}-\d{2}-\d{2}/.test(rec.date)) return rec.date.slice(0, 10);
  return null;
}

export interface RitualHistory {
  /** Every day with at least one ritual. */
  activeDays: Set<string>;
  /** Rituals logged this calendar month (two on one day count as two). */
  thisMonth: number;
  /** Distinct days with a ritual this month. */
  daysThisMonth: number;
  /** Ritual ids completed today, for the card's "done today" state. */
  doneToday: Set<string>;
}

export function ritualHistory(records: readonly CompletionLike[], now: Date = new Date()): RitualHistory {
  const days: string[] = [];
  const doneToday = new Set<string>();
  const today = dayKey(now);
  const month = today.slice(0, 7);
  let thisMonth = 0;
  for (const r of records) {
    const day = completionDay(r);
    if (!day) continue;
    days.push(day);
    if (day.startsWith(month)) thisMonth++;
    if (day === today && r.ritualId) doneToday.add(r.ritualId);
  }
  const activeDays = activeDaySet(days);
  return { activeDays, thisMonth, daysThisMonth: activeDaysThisMonth(activeDays, now), doneToday };
}
