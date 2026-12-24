/**
 * Tier System — Feature gating, paywall logic, and tier definitions.
 *
 * Three tiers:
 *   - free ($0): the whole astrology app — chart, transits, almanac, journal,
 *     learn, the one oracle deck every account picks at signup. No AI.
 *   - mid ($11.11/mo "Mapped+"): the above plus every AI feature — Dolly, the
 *     ritual wizard, horoscopes, chart interpretation, palmistry.
 *   - max ($22.22/mo "Mapped Complete"): the above plus every oracle deck,
 *     included for as long as the subscription is active.
 *
 * Pricing uses numerology: 11:11 (manifestation), 22:22 (master builder),
 * 5:55 (change/freedom) for one-off deck purchases.
 *
 * Note what is NOT here: the monthly spend ceilings that back the AI tiers.
 * Those live in src/lib/ai/budget.ts, which never reaches the browser — this
 * file is imported by client components, so anything in it ships in the JS
 * bundle and can be read by anyone who opens devtools.
 */

/* ─── Tier definitions ─── */

export type TierLevel = "free" | "mid" | "max";

export interface TierInfo {
  level: TierLevel;
  name: string;
  price: number;         // monthly USD
  annualPrice: number;   // annual USD
}

export const TIERS: Record<TierLevel, TierInfo> = {
  free: { level: "free", name: "Free", price: 0, annualPrice: 0 },
  // Annual is 25% off twelve months, on both tiers — a shade over nine
  // months' money for twelve months of access.
  mid: { level: "mid", name: "Mapped+", price: 11.11, annualPrice: 100 },
  max: { level: "max", name: "Mapped Complete", price: 22.22, annualPrice: 200 },
};

export const DECK_PRICE = 5.55;

/**
 * What the Free plan includes, in the words the plans screen uses.
 *
 * One list for two readers: the Free card in Paywall.tsx, and the plan facts
 * Dolly is given (lib/dollyContext.ts), so she cannot describe Free as having
 * more — or less — than the screen does.
 */
export const FREE_PLAN_INCLUDES: readonly string[] = [
  "Your full birth chart, Western or Vedic",
  "The almanac, transits and moon phases",
  "One oracle deck, chosen by you",
  "A card pull each day",
  "Journal and Learn",
  "One person on the map, with basic compatibility",
];

/* ─── The new-account trial ─── */

/**
 * Days of Mapped+ every new account gets, so people meet Dolly before paying.
 *
 * Seven, not five. This product's value compounds — the almanac is daily,
 * Dolly's memory builds across conversations, a ritual practice is a habit —
 * and five days never covers a full week or a weekend. Seven is also what
 * people expect a trial to be, so it reads as standard rather than stingy.
 */
export const TRIAL_DAYS = 7;

/**
 * Whether an account is still inside its opening trial.
 *
 * Derived from the profile's created_at rather than a trial_ends_at column
 * that gets written at signup. created_at is set by the database default, so
 * there is nothing for a client to set, nothing to backfill for accounts that
 * already exist, and no way for the trial to be silently re-armed by writing a
 * new date. The cost is that a trial cannot be extended by hand — if that is
 * ever wanted, it should be a promo code, which is already built.
 *
 * A missing or unparseable created_at means no trial: an unknown signup date
 * must not hand out paid access.
 */
export function isTrialActive(createdAt: string | null | undefined, now: Date = new Date()): boolean {
  if (!createdAt) return false;
  const started = new Date(createdAt).getTime();
  if (Number.isNaN(started)) return false;
  return now.getTime() < started + TRIAL_DAYS * 24 * 60 * 60 * 1000;
}

/** Whole days of trial left, rounded up, for display. Zero once it has ended. */
export function trialDaysLeft(createdAt: string | null | undefined, now: Date = new Date()): number {
  if (!isTrialActive(createdAt, now)) return 0;
  const endsAt = new Date(createdAt as string).getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000;
  return Math.max(0, Math.ceil((endsAt - now.getTime()) / (24 * 60 * 60 * 1000)));
}

/**
 * The tier a user actually gets right now: whatever they pay for, or Mapped+
 * while the trial runs, whichever is higher.
 *
 * Taking the higher of the two matters — a trialling user who subscribes to
 * Mapped Complete on day two must not be dropped to Mapped+ for three days.
 *
 * Both the browser (TierProvider) and the server (src/lib/ai/budget.ts) call
 * this, so what the UI offers and what the API allows cannot drift apart.
 */
export function effectiveTier(
  storedTier: string | null | undefined,
  createdAt: string | null | undefined,
  now: Date = new Date(),
): TierLevel {
  const paid: TierLevel =
    storedTier === "mid" || storedTier === "max" ? storedTier : "free";
  if (paid === "free" && isTrialActive(createdAt, now)) return "mid";
  return paid;
}

/**
 * Where someone stands with the opening trial, for the quiet note on Home and
 * the Dolly tab.
 *
 *   - "trial": nothing paid, nothing from a promo, and the seven days are not
 *     up yet. Shown as "Dolly: N days left in your trial".
 *   - "ended": nothing paid, nothing from a promo, the account was created
 *     after the trial existed (TRIAL_STARTED_AT), and its trial is over, so it
 *     is on Free — which has no Dolly (AI_TIER_MULTIPLIER.free is 0).
 *   - "free": on Free, but the account is older than the trial itself, so it
 *     never had one. Telling these people their trial "has ended" would be
 *     untrue — they get a neutral line instead.
 *   - "none": they pay or hold a promo. Nothing to say.
 *
 * The paid and promo checks come first on purpose: someone who subscribes on
 * day two is still inside the trial window, and must not be told their trial
 * is running out.
 */
export type TrialStatus =
  | { state: "trial"; daysLeft: number }
  | { state: "ended" }
  | { state: "free" }
  | { state: "none" };

/**
 * When the opening trial first shipped: commit 78da57d, "Free horoscopes, a
 * five-day trial, and one profile read per screen", 2026-09-22 18:50:26 UTC.
 * (Seven days came two days later in 89ec0c9; both are a trial.) Found in
 * GitHub's commit history for src/lib/tier.ts — the local clones start at a
 * squashed root that already contains the trial, so `git log` cannot show it.
 *
 * Any account created at or after this instant had a trial. Earlier
 * accounts — the friendly beta users among them — mostly never did, so they
 * are not told one ended. (A few created in the five days before it got a
 * partial trial retroactively, since the trial reads created_at; the neutral
 * line is still true for them.)
 */
export const TRIAL_STARTED_AT = "2026-09-22T18:50:26Z";

export function trialStatus(
  storedTier: string | null | undefined,
  createdAt: string | null | undefined,
  promoTier: TierLevel | null | undefined,
  now: Date = new Date(),
): TrialStatus {
  const paid = storedTier === "mid" || storedTier === "max";
  const promo = promoTier === "mid" || promoTier === "max";
  if (paid || promo) return { state: "none" };
  if (isTrialActive(createdAt, now)) return { state: "trial", daysLeft: trialDaysLeft(createdAt, now) };
  const created = createdAt ? new Date(createdAt).getTime() : NaN;
  if (Number.isNaN(created)) return { state: "none" };
  return created >= new Date(TRIAL_STARTED_AT).getTime() ? { state: "ended" } : { state: "free" };
}

/**
 * The words TrialNote shows, each only where it is true: days left during a
 * trial, "has ended" only for an account that had one, and a neutral line for
 * accounts older than the trial. Null when there is nothing to say.
 */
export function trialNoteText(trial: TrialStatus): string | null {
  switch (trial.state) {
    case "trial":
      return `Dolly: ${trial.daysLeft} ${trial.daysLeft === 1 ? "day" : "days"} left in your trial.`;
    case "ended":
      return "Your Mapped+ trial has ended. Free keeps your chart, transits, almanac, journal and learning. Dolly is part of Mapped+.";
    case "free":
      return "Dolly is part of Mapped+. Free keeps your chart, transits, almanac, journal and learning.";
    default:
      return null;
  }
}

const TIER_RANK: Record<TierLevel, number> = { free: 0, mid: 1, max: 2 };

/**
 * The better of two tiers.
 *
 * Someone can hold a paid subscription and a promo at once, and whichever
 * gives more is the one they get. Nothing may ever lower what a person is
 * paying for: a Complete subscriber who also redeemed a Mapped+ code stays on
 * Complete.
 */
export function higherTier(a: TierLevel | null | undefined, b: TierLevel | null | undefined): TierLevel {
  const left = a ?? "free";
  const right = b ?? "free";
  return TIER_RANK[left] >= TIER_RANK[right] ? left : right;
}

/* ─── Feature definitions ─── */

import { DAILY_AI_LIMITS, AI_TIER_MULTIPLIER, AI_MULTIPLIER_WORD, dailyLimit } from "@/lib/ai/dailyLimits";

export type FeatureKey =
  | "wizard"
  | "custom_rituals"
  | "full_transits"
  | "multiple_synastry"
  | "astrocartography"
  | "unlimited_dolly"
  | "unlimited_pulls"
  | "skeptic_mode"
  | "antiscia"
  | "deck_purchase"
  | "deep_aspects"
  | "profection_detail"
  | "bookmarks"
  | "push_customization"
  | "almuten"
  | "zr_timeline"
  | "triplicity_lords"
  | "fixed_stars"
  | "lots_beyond_fortune"
  | "planetary_hour_precision"
  | "pdf_export"
  | "composite_charts"
  | "unlimited_family"
  | "unlimited_wizard"
  | "voice_memo_wizard"
  | "multi_day_rituals"
  | "practice_patterns"
  | "multiple_moon_practices"
  | "birth_time_rectification"
  | "ai_features"
  | "more_dolly"
  | "all_decks";

interface FeatureDef {
  key: FeatureKey;
  minTier: TierLevel;
  label: string;
  description: string; // plain language, no jargon
}

const TIER_ORDER: Record<TierLevel, number> = { free: 0, mid: 1, max: 2 };

export const FEATURES: FeatureDef[] = [
  // The two tier-defining gates.
  { key: "ai_features", minTier: "mid", label: "Everything with Dolly", description: "Dolly, the ritual wizard, daily horoscopes, chart readings and palm readings." },
  { key: "more_dolly", minTier: "max", label: `${AI_MULTIPLIER_WORD[AI_TIER_MULTIPLIER.max] ?? `${AI_TIER_MULTIPLIER.max}x`} the time with Dolly`, description: "The same Dolly, with room for longer conversations." },
  { key: "all_decks", minTier: "max", label: "Every Oracle Deck", description: "All oracle decks, yours to read with while your subscription is active." },
  // Mapped+ features
  { key: "wizard", minTier: "mid", label: "Ritual Wizard", description: "Create personalized rituals guided by your chart and the current sky." },
  { key: "custom_rituals", minTier: "mid", label: "Custom Rituals", description: "Build and save your own rituals to your daily rotation." },
  { key: "full_transits", minTier: "mid", label: "Everything the sky is doing to you", description: "Every planet movement touching your chart right now, most important first, with what each one means." },
  // Moved to Complete. Mapped+ gets one person — your partner — with every
  // depth tool pointed at them; Complete is what opens the whole map.
  { key: "multiple_synastry", minTier: "max", label: "Everyone on your map", description: "Add as many people as you like — family, friends, colleagues — not just one." },
  { key: "astrocartography", minTier: "mid", label: "Your places on the map", description: "Where in the world your planets are strongest, and what each place tends to bring out in you." },
  // Not "Unlimited Dolly — ask as much as you like", which was false, and not
  // a message count either, which is not a thing a subscription advertises
  // and would invite a comparison nobody benefits from. Non-absolute language
  // here; the actual limits live in the Terms, where limits belong.
  { key: "unlimited_dolly", minTier: "mid", label: "Dolly, every day", description: "Ask about your chart, your timing, the people in your life — and she remembers your past conversations. Usage limits apply." },
  { key: "unlimited_pulls", minTier: "mid", label: "Unlimited Pulls", description: "Pull cards as many times as you want each day." },
  { key: "skeptic_mode", minTier: "mid", label: "Skeptic Mode", description: "See the reasoning and tradition behind every interpretation." },
  { key: "antiscia", minTier: "mid", label: "Hidden links between two charts", description: "Quieter connections between your chart and someone else's that most apps never show." },
  { key: "deck_purchase", minTier: "mid", label: "Deck Purchases", description: "Buy additional tarot and oracle decks." },
  { key: "deep_aspects", minTier: "mid", label: "How your planets get along", description: "Detailed readings of where the planets in your chart work together or pull against each other, with examples." },
  { key: "profection_detail", minTier: "mid", label: "Your year in depth", description: "A closer look at the planet in charge of your year, from this birthday to the next, and what it asks of you." },
  { key: "bookmarks", minTier: "mid", label: "Bookmarks", description: "Save your favorite reads to come back to." },
  { key: "push_customization", minTier: "mid", label: "Notification Customization", description: "Fine-tune which notifications you receive and when." },
  // Mapped+ features (formerly split across mid/top)
  { key: "almuten", minTier: "mid", label: "Your chart's strongest planet", description: "The one planet with the most say in your chart, worked out the way astrologers did it centuries ago." },
  { key: "zr_timeline", minTier: "mid", label: "The chapters of your life", description: "A timeline of the big chapters of your life, past and future, and which one you are in now." },
  { key: "triplicity_lords", minTier: "mid", label: "Three planets for three stages", description: "The planets that look after the early, middle and later parts of your life." },
  { key: "fixed_stars", minTier: "mid", label: "Bright stars in your chart", description: "Famous stars that sit close to your planets, and what each one adds." },
  { key: "lots_beyond_fortune", minTier: "mid", label: "Points for luck, purpose and love", description: "Extra points in your chart for luck, purpose, desire and the things you can't avoid." },
  { key: "planetary_hour_precision", minTier: "mid", label: "Rituals timed to the hour", description: "Ritual times set to the hour of the day that suits each one best." },
  { key: "pdf_export", minTier: "mid", label: "PDF Chart Export", description: "Download your full chart as a formatted PDF." },
  { key: "composite_charts", minTier: "mid", label: "Your relationship's own chart", description: "One chart for the two of you together, showing what you make as a pair." },
  { key: "unlimited_family", minTier: "max", label: "The full family map", description: "Everyone who matters, mapped together, with the patterns that run between them." },
  { key: "unlimited_wizard", minTier: "mid", label: "Rituals on demand", description: "Create a ritual whenever you need one, shaped to your chart and the current sky. Usage limits apply." },
  { key: "voice_memo_wizard", minTier: "mid", label: "Voice Memo Input", description: "Speak your intention to the wizard instead of typing." },
  { key: "multi_day_rituals", minTier: "mid", label: "Multi-Day Sequences", description: "Rituals that span multiple days as a connected practice." },
  { key: "practice_patterns", minTier: "mid", label: "Practice Patterns", description: "See trends and insights across your ritual practice over time." },
  { key: "multiple_moon_practices", minTier: "mid", label: "Multiple Moon Practices", description: "Run more than one moon practice simultaneously." },
  { key: "birth_time_rectification", minTier: "mid", label: "Find your birth time", description: "Don't know your birth time? Work out a likely one from big moments in your life." },
];

/* ─── Feature gating utilities ─── */

/**
 * Check if a user's tier level allows access to a feature.
 */
export function hasAccess(userTier: TierLevel, feature: FeatureKey): boolean {
  const def = FEATURES.find(f => f.key === feature);
  if (!def) return true; // Unknown feature = allow
  return TIER_ORDER[userTier] >= TIER_ORDER[def.minTier];
}

/**
 * Get the minimum tier needed for a feature.
 */
export function getMinTier(feature: FeatureKey): TierLevel {
  const def = FEATURES.find(f => f.key === feature);
  return def?.minTier || "free";
}

/**
 * Get feature info for paywall display.
 */
export function getFeatureInfo(feature: FeatureKey): FeatureDef | null {
  return FEATURES.find(f => f.key === feature) || null;
}

/* ─── Usage limits ─── */

export const USAGE_LIMITS = {
  free: {
    // Zero, not five: AI is what separates free from paid, so the free tier
    // gets none of it rather than a trial trickle.
    dollyMessagesPerDay: 0,
    pullsPerDay: 1,
    synastryPartners: 1,
    /**
     * One, matching synastryPartners — the map counts people, not categories.
     *
     * This said 10 while mid said 1, so read literally, upgrading to Mapped+
     * would have SHRUNK your map from ten people to one. Nothing consumes this
     * key yet (the gate reads synastryPartners), which is exactly why it was
     * free to drift; the next person to wire it up would have shipped that.
     */
    familyMembers: 1,
    wizardPerMonth: 0,
    transitsShown: 3,
  },
  mid: {
    // Not Infinity: the server enforces this, and a UI that believes otherwise
    // cannot warn anyone they are close to it.
    dollyMessagesPerDay: dailyLimit("dolly", "mid"),
    pullsPerDay: Infinity,
    /**
     * One person on the map — your partner.
     *
     * Free gets one too, so Mapped+ does not differ here by COUNT; it differs
     * by what you can do with them. Free sees basic compatibility, Mapped+
     * points every depth tool at that one chart: composite, antiscia, deep
     * aspects. Complete is what opens the map to everyone else.
     */
    synastryPartners: 1,
    familyMembers: 1,
    wizardPerMonth: Infinity,
    transitsShown: Infinity,
  },
  max: {
    dollyMessagesPerDay: dailyLimit("dolly", "max"),
    pullsPerDay: Infinity,
    synastryPartners: Infinity,
    familyMembers: Infinity,
    wizardPerMonth: Infinity,
    transitsShown: Infinity,
  },
} as const;

/**
 * Get usage limits for a tier.
 */
export function getLimits(tier: TierLevel) {
  return USAGE_LIMITS[tier];
}

/* ─── Paywall cooldown ─── */

const PAYWALL_COOLDOWN_KEY = "mapped:paywall-dismissed";
const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Check if a paywall for a feature was recently dismissed.
 */
export function isPaywallCoolingDown(feature: FeatureKey): boolean {
  try {
    const raw = localStorage.getItem(PAYWALL_COOLDOWN_KEY);
    if (!raw) return false;
    const dismissed: Record<string, number> = JSON.parse(raw);
    const ts = dismissed[feature];
    if (!ts) return false;
    return Date.now() - ts < COOLDOWN_MS;
  } catch { return false; }
}

/**
 * Record that a paywall for a feature was dismissed.
 */
export function recordPaywallDismissed(feature: FeatureKey): void {
  try {
    const raw = localStorage.getItem(PAYWALL_COOLDOWN_KEY);
    const dismissed: Record<string, number> = raw ? JSON.parse(raw) : {};
    dismissed[feature] = Date.now();
    localStorage.setItem(PAYWALL_COOLDOWN_KEY, JSON.stringify(dismissed));
  } catch { /* ignore */ }
}

/* ─── Wizard usage tracking ─── */

const WIZARD_USAGE_KEY = "mapped:wizard-usage";

export function getWizardUsageThisMonth(): number {
  try {
    const raw = localStorage.getItem(WIZARD_USAGE_KEY);
    if (!raw) return 0;
    const data: { month: string; count: number } = JSON.parse(raw);
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    if (data.month !== currentMonth) return 0;
    return data.count;
  } catch { return 0; }
}

export function incrementWizardUsage(): void {
  try {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const raw = localStorage.getItem(WIZARD_USAGE_KEY);
    let data: { month: string; count: number } = raw ? JSON.parse(raw) : { month: currentMonth, count: 0 };
    if (data.month !== currentMonth) data = { month: currentMonth, count: 0 };
    data.count += 1;
    localStorage.setItem(WIZARD_USAGE_KEY, JSON.stringify(data));
  } catch { /* ignore */ }
}

/* ─── Dolly usage tracking ─── */

const DOLLY_USAGE_KEY = "mapped:dolly-usage";

export function getDollyUsageToday(): number {
  try {
    const raw = localStorage.getItem(DOLLY_USAGE_KEY);
    if (!raw) return 0;
    const data: { date: string; count: number } = JSON.parse(raw);
    const today = new Date().toISOString().slice(0, 10);
    if (data.date !== today) return 0;
    return data.count;
  } catch { return 0; }
}

export function incrementDollyUsage(): void {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const raw = localStorage.getItem(DOLLY_USAGE_KEY);
    let data: { date: string; count: number } = raw ? JSON.parse(raw) : { date: today, count: 0 };
    if (data.date !== today) data = { date: today, count: 0 };
    data.count += 1;
    localStorage.setItem(DOLLY_USAGE_KEY, JSON.stringify(data));
  } catch { /* ignore */ }
}

/* ─── Pull usage tracking ─── */

const PULL_USAGE_KEY = "mapped:pull-usage";

/**
 * The Tarot tab's own count. Kept apart from the Home daily card on purpose:
 * turning over the card on Home should not use up the one Daily Pull a Free
 * account gets in the Tarot tab.
 */
export const TAROT_TAB_PULL_KEY = "mapped:tarot-tab-pulls";

export function getPullUsageToday(key: string = PULL_USAGE_KEY): number {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;
    const data: { date: string; count: number } = JSON.parse(raw);
    const today = new Date().toISOString().slice(0, 10);
    if (data.date !== today) return 0;
    return data.count;
  } catch { return 0; }
}

export function incrementPullUsage(key: string = PULL_USAGE_KEY): void {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const raw = localStorage.getItem(key);
    let data: { date: string; count: number } = raw ? JSON.parse(raw) : { date: today, count: 0 };
    if (data.date !== today) data = { date: today, count: 0 };
    data.count += 1;
    localStorage.setItem(key, JSON.stringify(data));
  } catch { /* ignore */ }
}
