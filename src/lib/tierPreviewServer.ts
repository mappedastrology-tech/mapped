/**
 * Server side of the tier preview (see lib/tierPreview.ts).
 *
 * Reads the stored preview with the service-role client, so the answer comes
 * from the database rather than anything the browser sends. Only accounts on
 * TIER_PREVIEW_USER_IDS are ever looked up; for everyone else this returns
 * null without a query.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { TierLevel } from "@/lib/tier";
import { canPreviewTier, parseTierPreview, TIER_PREVIEW_SETTING_KEY } from "@/lib/tierPreview";

/**
 * The preview this account has switched on, or null.
 *
 * A failed read means no preview: the preview only ever lowers access, so
 * missing it shows the tester their real access, which is the safe side.
 */
export async function readTierPreview(db: SupabaseClient, userId: string): Promise<TierLevel | null> {
  if (!canPreviewTier(userId)) return null;
  try {
    const { data, error } = await db
      .from("user_settings")
      .select("value")
      .eq("user_id", userId)
      .eq("key", TIER_PREVIEW_SETTING_KEY)
      .maybeSingle();
    if (error) return null;
    return parseTierPreview(data?.value);
  } catch {
    return null;
  }
}
