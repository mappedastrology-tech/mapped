/**
 * The Free plan's one card a day, counted by the server.
 *
 * The count used to live only in the browser (localStorage on the phone, a
 * user_settings row keyed by the device's date on the computer), so clearing
 * the browser, switching between phone and computer, or moving the device's
 * clock gave another pull. The database now keeps one row per person per day
 * (public.tarot_daily_pulls), and the day is worked out on the server from the
 * server's clock and the time zone saved on the profile. Rows can't be
 * written, changed or deleted by the app directly, only through
 * claim_tarot_daily_pull, so deleting a saved reading never gives a pull back.
 *
 * Both calls return null when the server can't answer (no connection, or the
 * database change isn't in place yet). Callers then fall back to the old
 * browser count, so nobody loses their pull to a dropped connection and the
 * app keeps working before and after the database change.
 *
 * Only Free accounts call these. Mapped+, the trial and Complete never do, so
 * a plan change takes effect as soon as the app knows about it. Full and new
 * moon pulls never call them either.
 */

import { supabase } from "@/lib/supabase";
import { pullDeckId } from "@/lib/tarotDailyPullIds";

export { pullDeckId, sameDeck } from "@/lib/tarotDailyPullIds";

/** Today's daily pull, as the server sees it. deck and card are null until drawn. */
export interface DailyPull {
  /** The person's own date on the server, YYYY-MM-DD. */
  day: string;
  deck: string | null;
  /** The card's name: a classic card's name, or an oracle card's animal/name. */
  card: string | null;
  reversed: boolean | null;
  /** On a claim: true when this call recorded the pull, false when one was already there. */
  claimed?: boolean;
}

function parse(data: unknown): DailyPull | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (typeof d.day !== "string") return null;
  return {
    day: d.day,
    deck: typeof d.deck === "string" ? d.deck : null,
    card: typeof d.card === "string" ? d.card : null,
    reversed: typeof d.reversed === "boolean" ? d.reversed : null,
    ...(typeof d.claimed === "boolean" ? { claimed: d.claimed } : {}),
  };
}

/** Today's pull, or null when the server can't say. */
export async function getDailyPull(): Promise<DailyPull | null> {
  try {
    const { data, error } = await supabase.rpc("get_tarot_daily_pull");
    if (error) return null;
    return parse(data);
  } catch {
    return null;
  }
}

/**
 * Records today's pull. When one is already there (another tab or device got
 * there first) the stored one comes back with claimed false, and that is the
 * card to show. Null when the server can't say.
 */
export async function claimDailyPull(deck: string, card: string, reversed: boolean | null): Promise<DailyPull | null> {
  try {
    const { data, error } = await supabase.rpc("claim_tarot_daily_pull", {
      p_deck: pullDeckId(deck),
      p_card: card,
      p_reversed: reversed,
    });
    if (error) return null;
    return parse(data);
  } catch {
    return null;
  }
}
