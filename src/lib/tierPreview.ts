/**
 * Tier preview — let the team's own test accounts see Mapped as a Free,
 * Mapped+ or Complete customer would.
 *
 * Taylor's accounts are granted Complete in the database (profiles.tier =
 * "max"), so every gate is open on all of them and there was no way to check
 * what a paying-less customer actually sees. This adds a switch for those
 * accounts only.
 *
 * The rules that keep it safe, and why:
 *
 *   - Only accounts on TIER_PREVIEW_USER_IDS can use it. The list is by
 *     Supabase user id, like ADMIN_USER_IDS, because an id comes from the
 *     signed session and cannot be claimed by editing anything. The ids are
 *     not secrets; knowing one gets you nothing without that account's session.
 *   - A preview can only LOWER the tier, never raise it (applyTierPreview).
 *     So even if someone not on the list wrote the setting, or an id on the
 *     list were somehow abused, the worst outcome is seeing less.
 *   - The choice is stored as an ordinary account setting (user_settings,
 *     key "tier-preview"), so it follows the account between desktop and
 *     phone, and the server reads the same row: Dolly's AI gate refuses a
 *     Free preview exactly as it would refuse a Free customer.
 *   - Checkout is refused while a preview is on (client and server), so a
 *     Subscribe button tapped while looking at the Free view cannot charge.
 *   - Nothing about billing, Stripe or the stored tier changes. Clearing the
 *     preview puts the account straight back to everything.
 *
 * This file is imported by client components, so it ships in the bundle.
 * Nothing in it is sensitive.
 */

import type { TierLevel } from "@/lib/tier";
import { ADMIN_USER_IDS } from "@/lib/admin";

/**
 * Accounts that may switch tiers for testing. Admins are included
 * automatically; the rest are Taylor's other test logins.
 *
 * To add or remove a tester, edit this list and deploy. There is deliberately
 * no way to get on it from inside the app.
 */
export const TIER_PREVIEW_USER_IDS: ReadonlySet<string> = new Set([
  ...ADMIN_USER_IDS,
  "48169b65-78a7-4618-99f3-d232bbd3543b", // Taylor, test account
  "134ed910-affc-4e3a-bede-15571d2a87a1", // Taylor, test account
  "374dea87-c889-4b4f-b41d-ec8acb224369", // Taylor, test account
  "3ed42d47-6ad7-4a45-8fe8-29123f249cb4", // Mapped test account
]);

/** The account setting that holds the chosen preview. */
export const TIER_PREVIEW_SETTING_KEY = "tier-preview";

export function canPreviewTier(userId: string | null | undefined): boolean {
  return !!userId && TIER_PREVIEW_USER_IDS.has(userId);
}

/** A stored value, read strictly: anything but the three tier names is no preview. */
export function parseTierPreview(value: unknown): TierLevel | null {
  return value === "free" || value === "mid" || value === "max" ? value : null;
}

const RANK: Record<TierLevel, number> = { free: 0, mid: 1, max: 2 };

/**
 * The tier to act on, given the real one and a stored preview.
 *
 * Returns the real tier unless the account may preview AND the preview is
 * valid AND it is lower. Never higher than real: a preview can only take
 * access away.
 */
export function applyTierPreview(
  realTier: TierLevel,
  preview: unknown,
  userId: string | null | undefined,
): TierLevel {
  if (!canPreviewTier(userId)) return realTier;
  const p = parseTierPreview(preview);
  if (!p) return realTier;
  return RANK[p] < RANK[realTier] ? p : realTier;
}

/**
 * Whether a preview is actually in force — the account may preview and the
 * stored choice is a real tier. Used to refuse checkout while previewing.
 */
export function isTierPreviewOn(preview: unknown, userId: string | null | undefined): boolean {
  return canPreviewTier(userId) && parseTierPreview(preview) !== null;
}

/** What the switch and the floating label call each tier. */
export const TIER_PREVIEW_LABEL: Record<TierLevel, string> = {
  free: "Free",
  mid: "Mapped+",
  max: "Complete",
};

/** Shown instead of a checkout while a preview is on. */
export const TIER_PREVIEW_CHECKOUT_MESSAGE =
  "You're previewing a plan, so checkout is turned off. Switch back to your full access to leave preview.";

/* ─── Client-side flag for checkout guards ─── */

/**
 * The preview in force in this browser tab, set by TierProvider. Checkout
 * buttons read it synchronously so they can refuse before any request goes
 * out. The server refuses too; this just gives a clear message first.
 */
let activePreview: TierLevel | null = null;

export function setActiveTierPreview(tier: TierLevel | null): void {
  activePreview = tier;
}

export function activeTierPreview(): TierLevel | null {
  return activePreview;
}
