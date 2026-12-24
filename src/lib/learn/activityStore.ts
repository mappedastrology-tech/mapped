import { supabase } from "@/lib/supabase";
import type { ActivityDay } from "./stats";
import { ask, DUPLICATE, freshStamp, learnUser, sameInstant } from "./learnDb";

/** Supabase persistence for daily learning activity / XP. */

function ymdLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

interface DayRow { xp: number; items: number; updated_at: string }

/**
 * Add XP (and item count) to a day's activity row. Resolves to whether it was
 * saved.
 *
 * The row is a running total, so adding to it means reading it first, and two
 * things can go wrong between the read and the write:
 *   - the read fails. It used to be taken as "zero so far", which replaced the
 *     day's total with this one award. Now nothing is written.
 *   - another tab or device adds to the row in between. The write therefore
 *     only lands if the total is still the one that was read, and otherwise
 *     starts again from the new total.
 */
export async function awardXp(xp: number, items = 1, at: string = freshStamp()): Promise<boolean> {
  const user = await learnUser();
  if (user.status !== "in") return false;
  // XP counts for the day it was earned, even if it is saved the day after.
  const day = ymdLocal(new Date(at));
  // The time also marks the write as ours, so one whose reply got lost on the
  // way back isn't added a second time.
  const stamp = at;

  for (let round = 0; round < 6; round++) {
    const { data: row, error } = await ask<DayRow>(() =>
      supabase
        .from("learning_activity")
        .select("xp, items, updated_at")
        .eq("user_id", user.id)
        .eq("activity_date", day)
        .maybeSingle(),
    );
    if (error) return false;
    if (row && sameInstant(row.updated_at, stamp)) return true;

    if (!row) {
      const { error: failed } = await ask(() =>
        supabase.from("learning_activity").insert({ user_id: user.id, activity_date: day, xp, items, updated_at: stamp }),
      );
      if (!failed) return true;
      if (failed.code === DUPLICATE) continue;
      return false;
    }

    const { data: written, error: failed } = await ask<{ xp: number }[]>(() =>
      supabase
        .from("learning_activity")
        .update({ xp: row.xp + xp, items: row.items + items, updated_at: stamp })
        .eq("user_id", user.id)
        .eq("activity_date", day)
        .eq("xp", row.xp)
        .eq("items", row.items)
        .select("xp"),
    );
    if (failed) return false;
    if (written && written.length > 0) return true;
  }
  return false;
}

/** The most rows the database returns for one request. */
const PAGE = 1000;

/**
 * Every day this person has learned something, oldest first.
 *
 * This read the last 120 days, while the level, the XP total and the badges
 * are all sums over it — so a level 6 learner who took four months off came
 * back to level 1. There is one small row per active day, so reading all of
 * them is cheap; past a thousand it takes a second request.
 */
export async function readActivity(): Promise<{ ok: boolean; days: ActivityDay[] }> {
  const user = await learnUser();
  if (user.status === "out") return { ok: true, days: [] };
  if (user.status === "unknown") return { ok: false, days: [] };
  const days: ActivityDay[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await ask<{ activity_date: string; xp: number; items: number }[]>(() =>
      supabase
        .from("learning_activity")
        .select("activity_date, xp, items")
        .eq("user_id", user.id)
        .order("activity_date", { ascending: true })
        .range(from, from + PAGE - 1),
    );
    if (error || !data) return { ok: false, days: [] };
    for (const r of data) days.push({ date: r.activity_date, xp: r.xp, items: r.items });
    if (data.length < PAGE) return { ok: true, days };
  }
}
