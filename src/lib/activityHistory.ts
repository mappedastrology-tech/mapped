/**
 * Activity history without the streak.
 *
 * Learn, Rituals and the Journal each used to headline a streak — a flame, a
 * "day streak" count, "Start your streak", "learn today to keep it". Taylor's
 * call: keep the history (it is genuinely motivating to see), drop the
 * pressure. A streak punishes the one day you were busy by resetting to zero;
 * a count of the days you DID show up this month only ever goes up.
 *
 * So this is the one place that turns a pile of dates into the neutral numbers
 * and the small month calendar those screens show instead. Pure, local-time.
 */

/** 'YYYY-MM-DD' in local time. */
export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Distinct active days, from dates or already-made 'YYYY-MM-DD' keys. */
export function activeDaySet(dates: Iterable<Date | string>): Set<string> {
  const out = new Set<string>();
  for (const d of dates) {
    if (typeof d === "string") {
      if (/^\d{4}-\d{2}-\d{2}/.test(d)) out.add(d.slice(0, 10));
    } else if (!isNaN(d.getTime())) {
      out.add(dayKey(d));
    }
  }
  return out;
}

/** How many distinct days in `now`'s calendar month had activity. */
export function activeDaysThisMonth(active: ReadonlySet<string>, now: Date = new Date()): number {
  const prefix = dayKey(now).slice(0, 7);
  let n = 0;
  for (const k of active) if (k.startsWith(prefix)) n++;
  return n;
}

/** How many of `items` fall in `now`'s calendar month (counts repeats). */
export function countThisMonth(dates: Iterable<Date | string>, now: Date = new Date()): number {
  const prefix = dayKey(now).slice(0, 7);
  let n = 0;
  for (const d of dates) {
    const k = typeof d === "string" ? d.slice(0, 10) : isNaN(d.getTime()) ? "" : dayKey(d);
    if (k.startsWith(prefix)) n++;
  }
  return n;
}

export interface CalendarCell {
  /** null for the blank cells before the 1st, so the grid starts on Sunday. */
  day: number | null;
  key: string | null;
  active: boolean;
  isToday: boolean;
  isFuture: boolean;
}

/** The current month as a Sunday-first grid of cells. */
export function monthCells(active: ReadonlySet<string>, now: Date = new Date()): CalendarCell[] {
  const y = now.getFullYear();
  const m = now.getMonth();
  const first = new Date(y, m, 1);
  const days = new Date(y, m + 1, 0).getDate();
  const todayKey = dayKey(now);
  const cells: CalendarCell[] = [];
  for (let i = 0; i < first.getDay(); i++) {
    cells.push({ day: null, key: null, active: false, isToday: false, isFuture: false });
  }
  for (let d = 1; d <= days; d++) {
    const key = dayKey(new Date(y, m, d));
    cells.push({ day: d, key, active: active.has(key), isToday: key === todayKey, isFuture: key > todayKey });
  }
  return cells;
}

/** The last `n` days, oldest first, each marked active or not. */
export function recentDays(active: ReadonlySet<string>, n = 7, now: Date = new Date()): { key: string; label: string; active: boolean; isToday: boolean }[] {
  const DOW = ["S", "M", "T", "W", "T", "F", "S"];
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = dayKey(d);
    out.push({ key, label: DOW[d.getDay()], active: active.has(key), isToday: i === 0 });
  }
  return out;
}
