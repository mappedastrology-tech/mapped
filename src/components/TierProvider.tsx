"use client";

/**
 * TierProvider — React context for the user's current tier level.
 *
 * Reads tier from Supabase profile on mount. Falls back to "free".
 * Exposes: tier, setTier, hasAccess(feature), limits.
 */

import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import {
  type TierLevel,
  type FeatureKey,
  hasAccess as checkAccess,
  getLimits,
  USAGE_LIMITS,
  effectiveTier,
  higherTier,
  trialDaysLeft,
  trialStatus,
  type TrialStatus,
} from "@/lib/tier";
import { getActivePromoTier } from "@/lib/promoCodes";
import { getProfile, invalidateProfile, profileReadFailed } from "@/lib/profileCache";
import { storedUserId } from "@/lib/accountIsolation";
import { rememberTier, rememberedTier } from "@/lib/lastTier";
import { API_BASE } from "@/lib/apiBase";
import { storeBillingAvailable, syncStorePurchases } from "@/lib/iap";
import { takeLeftForStripe } from "@/lib/openCheckout";
import {
  applyTierPreview,
  canPreviewTier as canPreviewTierFor,
  parseTierPreview,
  setActiveTierPreview,
  TIER_PREVIEW_SETTING_KEY,
} from "@/lib/tierPreview";
import { clearSetting, fetchSetting, saveSetting } from "@/lib/syncedSettings";

type Limits = { dollyMessagesPerDay: number; pullsPerDay: number; synastryPartners: number; familyMembers: number; wizardPerMonth: number; transitsShown: number };

interface TierContextValue {
  tier: TierLevel;
  loading: boolean;
  /** Check if current tier has access to a feature */
  hasAccess: (feature: FeatureKey) => boolean;
  /** Get usage limits for current tier */
  limits: Limits;
  /** The account couldn't be read, so `tier` is what it was last time. */
  loadFailed: boolean;
  /** A plan is on file with Stripe, as opposed to a trial or a promo. */
  hasSubscription: boolean;
  /** Force-refresh tier from Supabase */
  refreshTier: () => Promise<void>;
  /**
   * Whole days left of the opening trial, 0 once it has ended. Drives the
   * "N days left" note in account settings — the tier itself already reflects
   * the trial, so nothing needs to branch on this to decide access.
   */
  trialDaysLeft: number;
  /**
   * Trial state for the quiet note on Home and the Dolly tab (TrialNote).
   * "none" for anyone who pays or holds a promo, so a subscriber inside their
   * first seven days is never told their trial is running out.
   */
  trial: TrialStatus;
  /**
   * Tier preview, for the team's test accounts only (lib/tierPreview.ts).
   * `tier` above already reflects the preview; these say whether one is on,
   * what the account really has, and let the switch change it.
   */
  canPreviewTier: boolean;
  tierPreview: TierLevel | null;
  realTier: TierLevel;
  /** Pick a plan to preview, or null for the account's own access. Reloads the page. */
  setTierPreview: (tier: TierLevel | null) => Promise<void>;
}

const TierContext = createContext<TierContextValue>({
  tier: "free",
  loading: true,
  loadFailed: false,
  hasSubscription: false,
  hasAccess: () => true,
  limits: USAGE_LIMITS.free as unknown as Limits,
  refreshTier: async () => {},
  trialDaysLeft: 0,
  trial: { state: "none" },
  canPreviewTier: false,
  tierPreview: null,
  realTier: "free",
  setTierPreview: async () => {},
});

export function TierProvider({ children }: { children: ReactNode }) {
  const [tier, setTier] = useState<TierLevel>("free");
  const [trialLeft, setTrialLeft] = useState(0);
  const [trial, setTrial] = useState<TrialStatus>({ state: "none" });
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [realTier, setRealTier] = useState<TierLevel>("free");
  const [tierPreview, setTierPreviewState] = useState<TierLevel | null>(null);
  const [canPreview, setCanPreview] = useState(false);
  /**
   * The account's own tier, without any preview. The Stripe and store
   * reconcilers below compare against this, so previewing Free on a Complete
   * account does not look like a disagreement and trigger a re-read on every
   * app switch.
   */
  const realTierRef = useRef<TierLevel>("free");

  /**
   * Which signed-in user the current `tier` was computed for — null for
   * nobody, undefined before the first read has finished.
   *
   * The auth listener below compares against this to decide whether anything
   * has actually changed, so a token refresh every hour does not cost a
   * profile read.
   */
  const resolvedForRef = useRef<string | null | undefined>(undefined);

  const fetchTier = useCallback(async (opts?: { fresh?: boolean }) => {
    // refreshTier is called right after something changed the tier (a promo
    // redemption, a return from checkout), so it has to bypass the cache or it
    // would re-read the row it is trying to replace.
    if (opts?.fresh) invalidateProfile();
    try {
      // The shared profile read, not a fetch of our own: the account screen
      // mounts several sections that all want this row, and this used to be one
      // of two places that additionally paid for a networked auth.getUser().
      const profile = await getProfile();
      const userId = profile?.id ?? null;
      const signedInAs = storedUserId();
      if (!userId && signedInAs && profileReadFailed()) {
        // Not Free: unknown. Keep the plan they had, and look again shortly.
        // On a device that has never seen their plan, assume they have one: the
        // server still refuses what a Free account can't use, and telling
        // someone who pays that they don't is the worse mistake.
        const last = rememberedTier(signedInAs) ?? "mid";
        setTier(last);
        setRealTier(last);
        realTierRef.current = last;
        resolvedForRef.current = undefined;
        setLoadFailed(true);
        setLoading(false);
        return;
      }
      setLoadFailed(false);
      setHasSubscription(!!profile?.stripe_subscription_id);
      resolvedForRef.current = userId;
      if (!userId) {
        setTier("free");
        setRealTier("free");
        realTierRef.current = "free";
        setTierPreviewState(null);
        setCanPreview(false);
        setActiveTierPreview(null);
        setTrial({ state: "none" });
        setLoading(false);
        return;
      }

      // A promo may RAISE the tier, never lower it. This used to return early
      // with the promo tier, skipping effectiveTier entirely — so a paying
      // Mapped Complete subscriber who also held any promo was shown Mapped+:
      // no oracle decks, map capped at one person, and a paywall on a feature
      // they were being billed for.
      let promoTier: TierLevel | null = null;

      // Check for active promo-based tier (non-fatal — table may not exist)
      try {
        const { data: redemptions } = await supabase
          .from("promo_redemptions")
          .select("*")
          .eq("user_id", userId);
        if (redemptions && redemptions.length > 0) {
          promoTier = getActivePromoTier(redemptions);
        }
      } catch { /* promo_redemptions table may not exist — skip */ }

      // effectiveTier whitelists the stored value (so a stray entry in the
      // column can only read as free) and layers the opening trial on top. The
      // AI routes resolve the tier through the same function, so what this
      // offers and what the server allows cannot drift apart.
      const paidTier = effectiveTier(profile?.tier, profile?.created_at);
      const real = higherTier(paidTier, promoTier);
      realTierRef.current = real;
      setRealTier(real);
      rememberTier(userId, real);

      // Tier preview (lib/tierPreview.ts): only read for the test accounts on
      // the list, and it can only lower the tier. The server reads the same
      // setting, so Dolly and checkout agree with what this shows.
      const allowed = canPreviewTierFor(userId);
      setCanPreview(allowed);
      const stored = allowed ? parseTierPreview(await fetchSetting(userId, TIER_PREVIEW_SETTING_KEY)) : null;
      const shown = applyTierPreview(real, stored, userId);
      const previewing = stored !== null && shown !== real ? shown : null;
      setTierPreviewState(previewing);
      // Any stored preview blocks checkout, even one equal to the real tier.
      setActiveTierPreview(stored);

      setTier(shown);
      if (previewing) {
        // Show the trial note a customer on this plan would see, not the
        // real account's. No promo: a customer previewed here has none.
        setTrialLeft(0);
        setTrial(trialStatus(previewing, profile?.created_at, null));
      } else {
        setTrialLeft(trialDaysLeft(profile?.created_at));
        setTrial(trialStatus(profile?.tier, profile?.created_at, promoTier));
      }
    } catch {
      setLoadFailed(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTier();
  }, [fetchTier]);

  // Look again after a failed read: soon, then every half minute.
  const retriesRef = useRef(0);
  useEffect(() => {
    if (!loadFailed) { retriesRef.current = 0; return; }
    let timer: ReturnType<typeof setTimeout>;
    const again = () => {
      timer = setTimeout(() => { retriesRef.current += 1; void fetchTier({ fresh: true }).finally(again); },
        retriesRef.current < 3 ? 4_000 : 30_000);
    };
    again();
    return () => clearTimeout(timer);
  }, [loadFailed, fetchTier]);

  /**
   * Read the tier again whenever WHO is signed in changes.
   *
   * Without this, the tier was read exactly once, on mount, and never again.
   * That survived only because this provider used to be mounted inside
   * src/app/(tabs)/layout.tsx, which renders nothing until getSession() and a
   * profiles round trip have both come back — so by the time it mounted, the
   * session was always there. Hoisting it to the root layout (so /account and
   * /rectification could see the tier at all) moved that single read to first
   * paint, which is BEFORE supabase has restored the session from storage.
   * The read then found no session, settled on "free", and nothing ever
   * asked again.
   *
   * The visibilitychange path below could not rescue it either: it only
   * re-reads when Stripe disagrees with what is being shown, and for an
   * account whose tier was granted in the database rather than bought — no
   * Stripe customer at all — Stripe says "free" too, which agrees. So a
   * Mapped+ account with no subscription latched on free for the life of the
   * page, and Dolly refused every message.
   *
   * INITIAL_SESSION covers exactly that race. SIGNED_IN and SIGNED_OUT cover
   * switching accounts without a page load, which was never handled here
   * either. Comparing the user id means TOKEN_REFRESHED, which fires roughly
   * hourly with the same user, costs nothing.
   */
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null;
      if (uid === resolvedForRef.current) return;
      // Claim it before the read finishes, so two events in quick succession
      // do not both start one.
      resolvedForRef.current = uid;
      // fresh: AccountIsolation invalidates the shared profile cache on auth
      // events too, but listener order is not guaranteed — this must not read
      // a row cached for the previous account.
      void fetchTier({ fresh: true });
    });
    return () => data.subscription.unsubscribe();
  }, [fetchTier]);

  /**
   * Reconcile with Stripe when the app comes back to the foreground.
   *
   * Checkout finishes OUTSIDE the app now — Apple's 3.1.1 means the native
   * build hands the URL to the system browser, so the sequence is: tap
   * Subscribe, pay in Safari, switch back. The app was never unmounted, so
   * nothing re-read anything, and it still believed the person was on the
   * free tier. They had paid and the app acted as though they had not.
   *
   * The sync route asks Stripe directly rather than waiting for a webhook,
   * which also recovers the cases where a webhook was missed entirely.
   *
   * Guarded so it runs at most once a minute: coming back to the app is a
   * frequent event, and this costs a Stripe API call.
   */
  const lastSyncRef = useRef(0);
  useEffect(() => {
    const onVisible = async () => {
      if (document.visibilityState !== "visible") return;
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;

      /**
       * Before the throttle, not after it.
       *
       * There is a session, and the tier on screen was resolved for somebody
       * else — or for nobody. That is the stuck state described on the auth
       * listener above, and the Stripe comparison further down cannot rescue
       * it, because an account with no Stripe customer agrees that it is
       * "free". This is a read of the local profile row, not a Stripe call,
       * so it does not belong behind a throttle whose whole purpose is to
       * ration Stripe calls.
       */
      if (resolvedForRef.current !== session.user.id) {
        await fetchTier({ fresh: true });
      }

      // A ref, not a local: `tier` is in this effect's deps, so the effect
      // re-runs whenever the tier resolves. A local counter would be reset by
      // that re-run and the throttle would not hold across it.
      // Someone back from paying in the browser is the reason this exists, so
      // the limit does not apply to them.
      if (!takeLeftForStripe() && Date.now() - lastSyncRef.current < 60_000) return;
      lastSyncRef.current = Date.now();
      try {
        const res = await fetch(`${API_BASE}/api/stripe/sync`, {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (!res.ok) return;
        const body = await res.json().catch(() => null);
        // Only re-read when Stripe disagreed with what we are showing;
        // otherwise this would invalidate the shared profile cache on every
        // app switch.
        if (body && body.tier !== realTierRef.current) await fetchTier({ fresh: true });
      } catch {
        /* Best-effort. A failure here must never break the app. */
      }
      // Inside the apps, also ask the server to re-read the App Store /
      // Google Play record: a renewal, a cancellation or a refund made in the
      // store's own settings lands here the next time the app is opened, even
      // if the RevenueCat webhook was missed.
      if (storeBillingAvailable()) {
        const store = await syncStorePurchases();
        if (store && store.tier !== realTierRef.current) await fetchTier({ fresh: true });
      }
    };
    void onVisible();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [fetchTier, tier]);

  /**
   * Save or clear the preview, then reload so every screen re-reads what it
   * shows — decks, Dolly, the map — exactly as it would for that customer.
   * Choosing the account's own tier (or higher) clears the preview.
   */
  const setTierPreview = useCallback(async (next: TierLevel | null) => {
    const profile = await getProfile();
    const userId = profile?.id ?? null;
    if (!userId || !canPreviewTierFor(userId)) return;
    const effective = next === null ? null : applyTierPreview(realTierRef.current, next, userId);
    if (effective === null || effective === realTierRef.current) {
      await clearSetting(userId, TIER_PREVIEW_SETTING_KEY);
    } else {
      await saveSetting(userId, TIER_PREVIEW_SETTING_KEY, effective);
    }
    invalidateProfile();
    if (typeof window !== "undefined") window.location.reload();
  }, []);

  const value: TierContextValue = {
    tier,
    loading,
    loadFailed,
    hasSubscription,
    hasAccess: (feature: FeatureKey) => checkAccess(tier, feature),
    limits: getLimits(tier),
    refreshTier: () => fetchTier({ fresh: true }),
    trialDaysLeft: trialLeft,
    trial,
    canPreviewTier: canPreview,
    tierPreview,
    realTier,
    setTierPreview,
  };

  return <TierContext.Provider value={value}>{children}</TierContext.Provider>;
}

export function useTier() {
  return useContext(TierContext);
}
