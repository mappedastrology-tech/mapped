"use client";

/**
 * Account page — full account management.
 *
 * Signed out: Create account / Sign in (with Google + Apple social login)
 * Signed in: Edit profile, change password, zodiac prefs, delete account, sign out
 * Reset mode: Set a new password after clicking email reset link
 */

import { accountRitualTools, localRitualTools, storeRitualTools } from "@/lib/ritualTools";
import { chosenNameOf } from "@/lib/chosenName";
import { Suspense, useEffect, useState, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { isNativeApp } from "@/lib/isNativeApp";
import { supabase } from "@/lib/supabase";
import { signInWithProvider } from "@/lib/socialSignIn";
import { signedOutLanding } from "@/lib/signedOutLanding";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import SignupBirthDate from "@/components/SignupBirthDate";
import { signupAgeError } from "@/lib/age";
import { authedFetch } from "@/lib/authedFetch";
import { useTheme } from "@/components/ThemeProvider";
import { useTier } from "@/components/TierProvider";
import { TierPreviewSection } from "@/components/TierPreviewSwitch";
import { PlansPage } from "@/components/Paywall";
import CitySearch from "@/components/CitySearch";
import BugReportModal from "@/components/BugReportModal";
import DataExportButton from "@/components/DataExportButton";
import ConfirmDialog from "@/components/ConfirmDialog";
import DollyMemorySection from "@/components/DollyMemorySection";
import AiConsentScreen from "@/components/AiConsentScreen";
import { AI_PROVIDER_NAME, readAiConsent, declineAiConsent, type AiConsentState } from "@/lib/aiConsent";
import Link from "next/link";
import { ORACLE_DECKS } from "@/lib/oracleDecks";
import {
  PAUSE_OPTIONS, getPauseUntil,
  DAILY_TIMES, DAILY_DAY_OPTIONS, ALERT_AMOUNTS, applyAlertAmount, effectivePreferences, formatClock,
  groupEnabled, setGroup, isPaused,
  type NotificationPreferences, type NotificationGroup, type AlertAmount,
} from "@/lib/notifications/catalogue";
import { useOracleAccess } from "@/lib/oracleAccess";
import { useHashTarget } from "@/lib/useHashTarget";
import { getProfile, invalidateProfile, profileReadFailed } from "@/lib/profileCache";
import { describeRedemption } from "@/lib/promoCodes";
import { isNativeIOS } from "@/lib/nativePush";
import { clearOnSignOut } from "@/lib/accountIsolation";
import { TIERS, TRIAL_DAYS, type TierLevel } from "@/lib/tier";
import { fetchSetting, saveSetting } from "@/lib/syncedSettings";
import {
  getCachedLocation,
  fetchUserLocation,
  saveUserLocation,
  type UserLocation,
} from "@/lib/userLocation";
import { goBack } from "@/lib/goBack";
import { isAdmin } from "@/lib/admin";
import { applyChartSystem, loadChartSystemPreference, saveChartSystemPreference } from "@/lib/chartSystemSync";
import { chartSystemFromRow, chartSystemLabel, type ChartSystem } from "@/lib/astro/vedic/system";
import { defaultHouseSystem } from "@/lib/astro/vedic/houses";
import { openCheckout } from "@/lib/openCheckout";
import { activeTierPreview, TIER_PREVIEW_CHECKOUT_MESSAGE } from "@/lib/tierPreview";
import { useCheckoutAvailability } from "@/lib/checkoutAvailability";
import { CHECKOUT_UNAVAILABLE_MESSAGE } from "@/lib/checkoutPolicy";
import { restoreStorePurchases, storeBillingAvailable, storeManagementUrl, storePlatform, NotSignedInError } from "@/lib/iap";
import PasswordInput from "@/components/PasswordInput";
import { authLinkMessage, readAuthLink, type AuthLinkResult } from "@/lib/authLink";
import { friendlyAuthError } from "@/lib/authErrors";
import { trackEvent } from "@/lib/tracking";

export default function AccountPageWrapper() {
  return (
    <Suspense fallback={
      <main className="acct-scope flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    }>
      <AccountPage />
    </Suspense>
  );
}

/* ─── Social login button components ─── */

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  );
}

/* ─── Inline editable field ─── */

/** Long enough for any real name, short enough to fit on a phone. */
const NAME_MAX = 80;

function EditableField({
  label,
  value,
  onSave,
  type = "text",
  autoComplete,
  placeholder,
  helpText,
  savedText,
}: {
  label: string;
  value: string;
  onSave: (newValue: string) => Promise<string | null>; // returns error or null
  type?: string;
  /** Passed to the input so platform autofill works — see the call sites. */
  autoComplete?: string;
  placeholder?: string;
  helpText?: string;
  /** Shown in place of "Saved" when saving is only the first step. It stays up. */
  savedText?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => { setDraft(value); }, [value]);

  async function handleSave() {
    if (draft.trim() === value) { setEditing(false); return; }
    setSaving(true);
    setError(null);
    const err = await onSave(draft.trim());
    setSaving(false);
    if (err) {
      setError(err);
    } else {
      setEditing(false);
      setSuccess(true);
      if (!savedText) setTimeout(() => setSuccess(false), 2000);
    }
  }

  return (
    <div className="rounded-2xl bg-surface border border-foreground/15 p-5">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-xs uppercase tracking-widest text-muted">{label}</h2>
        {!editing && (
          <button
            onClick={() => { setEditing(true); setError(null); setSuccess(false); }}
            className="-mr-3 -my-3.5 px-3 py-3.5 text-xs text-terracotta hover:text-terracotta transition-colors"
          >
            Edit
          </button>
        )}
      </div>

      {editing ? (
        <div className="flex flex-col gap-2 mt-2">
          <input
            type={type}
            autoComplete={autoComplete}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={placeholder}
            maxLength={type === "text" ? NAME_MAX : undefined}
            aria-label={label}
            autoFocus
            className="w-full px-3 py-2.5 rounded-xl bg-background border border-foreground/18
                       text-foreground text-base placeholder:text-muted
                       focus:outline-none focus:border-terracotta/50 focus:ring-1 focus:ring-terracotta/25"
            onKeyDown={(e) => { if (e.key === "Enter") handleSave(); if (e.key === "Escape") { setEditing(false); setDraft(value); } }}
          />
          {error && <p className="text-xs" style={{ color: "var(--danger-text)" }}>{error}</p>}
          {helpText && <p className="text-muted text-[10px]">{helpText}</p>}
          <div className="flex gap-2">
            <button
              onClick={() => { setEditing(false); setDraft(value); setError(null); }}
              disabled={saving}
              style={{ minHeight: 44 }}
              className="flex-1 py-2 rounded-xl border border-foreground/15 text-muted text-xs
                         hover:border-foreground/20 transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !draft.trim()}
              style={{ minHeight: 44 }}
              className="flex-1 py-2 rounded-xl bg-terracotta text-cream text-xs font-medium
                         hover:bg-terracotta-light transition-all disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <p className="text-foreground text-sm min-w-0" style={{ overflowWrap: "anywhere" }}>{value || "—"}</p>
          {success && !savedText && (
            <span className="text-xs animate-in fade-in duration-200" style={{ color: "var(--sage-bright)" }}>Saved</span>
          )}
        </div>
      )}
      {!editing && success && savedText && (
        <p role="status" className="text-xs mt-2" style={{ color: "var(--sage-bright)" }}>{savedText}</p>
      )}
    </div>
  );
}

/* ─── Ritual Tools section ─── */

const TOOL_OPTIONS = [
  { id: "candles", icon: "🕯️", label: "Candles", desc: "Any color candle" },
  { id: "salt", icon: "🧂", label: "Salt", desc: "Sea salt or Epsom" },
  { id: "herbs", icon: "🌿", label: "Kitchen Herbs", desc: "Cinnamon, rosemary, bay, lavender" },
  { id: "bath", icon: "🛁", label: "Bathtub", desc: "For ritual baths and soaks" },
  { id: "mirror", icon: "🪞", label: "Mirror", desc: "Any mirror you can sit in front of" },
  { id: "rose-quartz", icon: "💗", label: "Rose Quartz", desc: "Love and self-love" },
  { id: "clear-quartz", icon: "🤍", label: "Clear Quartz", desc: "Clarity and amplification" },
  { id: "amethyst", icon: "💜", label: "Amethyst", desc: "Peace and intuition" },
  { id: "incense", icon: "🪔", label: "Incense", desc: "Frankincense, sandalwood, palo santo" },
  { id: "crystals-other", icon: "💎", label: "Other Crystals", desc: "Citrine, black tourmaline, selenite, etc." },
  { id: "oils", icon: "💧", label: "Essential Oils", desc: "For anointing and scent" },
  { id: "tarot", icon: "🃏", label: "Tarot / Oracle Deck", desc: "For card-based rituals" },
];

function RitualToolsSection() {
  const [myTools, setMyTools] = useState<Record<string, boolean>>({});
  const [saveState, setSaveState] = useState<"idle" | "saved" | "failed">("idle");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMyTools(localRitualTools());
    let alive = true;
    accountRitualTools().then((t) => { if (alive && t) setMyTools(t); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  /**
   * Saved, and said so.
   *
   * This wrote to localStorage and gave no signal at all, which left two
   * questions unanswered: whether the tap registered, and — because the write
   * can throw on a full or locked store — whether it was kept. The failure
   * path was an empty catch.
   */
  const toggleTool = (id: string) => {
    setMyTools((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        storeRitualTools(next);
        setSaveState("saved");
        window.setTimeout(() => setSaveState("idle"), 1800);
      } catch {
        setSaveState("failed");
      }
      return next;
    });
  };

  const enabledCount = Object.values(myTools).filter(Boolean).length;

  return (
    <div id="ritual-tools" className="rounded-2xl bg-surface border border-foreground/15 p-5">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-xs uppercase tracking-widest text-muted">Ritual Tools</h2>
        {saveState !== "idle" && (
          <span
            role="status"
            className="text-xs"
            style={{ color: saveState === "saved" ? "var(--sage-bright)" : "var(--danger-text)" }}
          >
            {saveState === "saved" ? "Saved" : "Couldn't save"}
          </span>
        )}
      </div>
      <p className="text-[11px] text-muted mb-4">
        {enabledCount > 0
          ? `${enabledCount} selected — rituals are filtered to match`
          : "Tell us what you have at home so we can suggest rituals that work for you"}
        {" "}
        {/* Every neighbouring card syncs to the account. These two do not, and
            nothing on screen said so — you would find out after reinstalling. */}
        <span>Kept on this device.</span>
      </p>
      <div className="grid grid-cols-2 gap-2">
        {TOOL_OPTIONS.map((tool) => (
          /* aria-pressed, and a state you can actually see.
             These were plain buttons whose only "on" cue was a 28x16 pill
             that measured 1.02:1 selected vs unselected in light mode and
             1.35:1 for the track itself — so in daylight the twelve tiles
             looked identical whatever you had chosen, and a screen reader
             announced nothing at all. The pill keeps its shape but the tile
             now carries a real border and a check. */
          <button
            key={tool.id}
            onClick={() => toggleTool(tool.id)}
            aria-pressed={!!myTools[tool.id]}
            className="flex items-center gap-2.5 p-3 rounded-xl text-left transition-all"
            style={{
              minHeight: 44,
              backgroundColor: myTools[tool.id] ? "var(--tag-green-bg, rgba(46,59,94,0.12))" : "var(--background, #faf5ef)",
              border: myTools[tool.id]
                ? "1.5px solid var(--sage-strong, #34467A)"
                : "1px solid var(--border, rgba(0,0,0,0.08))",
            }}
          >
            <span className="text-[16px] shrink-0" aria-hidden="true">{tool.icon}</span>
            <div className="min-w-0">
              <p className={`text-[12px] font-medium ${myTools[tool.id] ? "text-foreground" : "text-muted"}`}>
                {tool.label}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="ml-auto w-7 h-4 rounded-full flex items-center px-0.5 shrink-0 transition-all"
              style={{
                backgroundColor: myTools[tool.id] ? "var(--sage-strong, #34467A)" : "transparent",
                // An outline on the off state, so the track is visible at all
                // on the cream canvas rather than being a blank rectangle.
                border: myTools[tool.id] ? "1px solid transparent" : "1px solid var(--foreground-muted)",
                justifyContent: myTools[tool.id] ? "flex-end" : "flex-start",
              }}
            >
              <span
                className="w-3 h-3 rounded-full"
                style={{ background: myTools[tool.id] ? "#fff" : "var(--foreground-muted)" }}
              />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Almanac Preferences section ─── */

function BirthTimeSettingsSection() {
  const router = useRouter();
  const [precision, setPrecision] = useState<string>("unknown");
  const [loading, setLoading] = useState(true);
  /** Couldn't look, which is not the same as "no birth time entered". */
  const [loadFailed, setLoadFailed] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [savedTime, setSavedTime] = useState<string>("");

  // The editor is inline. It used to be a button that pushed
  // "/account#edit-birth-time" — from /account, to an anchor that exists
  // nowhere in the app — so it navigated to the page you were already on and
  // did nothing at all.
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      // Shared with every other section on this screen; see lib/profileCache.
      const profile = await getProfile();
      if (!profile) { setLoadFailed(profileReadFailed()); setLoading(false); return; }
      const user = { id: profile.id };
      setUserId(user.id);

      // The time itself always comes from the chart. profiles carries only the
      // precision — it has no birth_time column, so reading one off the profile
      // silently yielded undefined and left the field blank.
      const { data: chart, error: chartError } = await supabase
        .from("charts")
        .select("birth_time, unknown_time")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (chartError) { setLoadFailed(true); setLoading(false); return; }
      setLoadFailed(false);

      if (chart?.birth_time) setSavedTime(String(chart.birth_time).slice(0, 5));

      {
        // The chart decides WHETHER there is a time; the profile only says how
        // good it is. These two disagree on live accounts — several have
        // birth_time_precision 'unknown' while their chart holds a real time
        // and unknown_time false — and trusting the profile alone told those
        // people "No birth time entered" while the app was quite happily
        // drawing their houses from the time it had.
        const storedPrecision = profile?.birth_time_precision;
        if (chart?.unknown_time) {
          setPrecision("unknown");
        } else if (chart?.birth_time) {
          setPrecision(
            storedPrecision === "approximate" || storedPrecision === "rectified"
              ? storedPrecision
              : "exact",
          );
        } else if (storedPrecision) {
          setPrecision(storedPrecision);
        }
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  /**
   * Save the time and rebuild the chart around it.
   *
   * applyBirthTime does the part that actually matters: the Rising sign, every
   * house cusp and everything derived from them change with the minute of
   * birth, so storing the time without recalculating would leave the chart the
   * rest of the app reads still built on the old one.
   */
  async function handleSave() {
    if (!userId) return;
    const time = draft.trim();
    if (!/^\d{2}:\d{2}$/.test(time)) {
      setSaveError("Enter a time as HH:MM.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const { applyBirthTime } = await import("@/lib/chartSystemSync");
      const res = await applyBirthTime(userId, time);
      if (res.charts === 0 && res.failed > 0) {
        setSaveError("Couldn't rebuild your chart. Try again.");
        setSaving(false);
        return;
      }
      // Only the precision. profiles has no birth_time column — the time
      // itself lives on charts, which applyBirthTime has just written.
      // Including it here made PostgREST reject the whole statement, which is
      // what "couldn't save" was.
      const { error } = await supabase
        .from("profiles")
        .update({ birth_time_precision: "exact" })
        .eq("id", userId);
      if (error) {
        setSaveError("Couldn't save. Try again.");
        setSaving(false);
        return;
      }
      invalidateProfile();
      setPrecision("exact");
      setSavedTime(time);
      setEditing(false);
      await load();
      // The chart changed underneath every screen that caches a copy, so send
      // them back to a freshly read one rather than a stale render.
      router.refresh();
    } catch {
      setSaveError("Something went wrong. Try again.");
    }
    setSaving(false);
  }

  // A skeleton rather than nothing: see CardPlaceholder.
  if (loading) return <CardPlaceholder title="Birth Time" />;
  if (loadFailed) {
    return (
      <CardPlaceholder title="Birth Time" failed
        onRetry={() => { invalidateProfile(); setLoading(true); setLoadFailed(false); void load(); }} />
    );
  }

  const precisionLabels: Record<string, string> = {
    exact: "Exact time recorded",
    approximate: "Approximate time",
    rectified: "Rectified (estimated)",
    unknown: "No birth time entered",
  };

  // Token, not a class: --sage as text measured 3.50:1 on the dark card.
  const badgeColors: Record<string, string> = {
    exact: "var(--sage-bright)",
    approximate: "var(--amber, #c9881f)",
    rectified: "var(--amber, #c9881f)",
    unknown: "var(--foreground-muted)",
  };

  return (
    <div id="birth-time" className="rounded-2xl bg-surface border border-foreground/15 p-5">
      <h2 className="text-xs uppercase tracking-widest text-muted mb-3">Birth Time</h2>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium" style={{ color: badgeColors[precision] ?? "var(--foreground-muted)" }}>
          {precisionLabels[precision] || "Unknown"}
        </span>
        {precision === "rectified" && (
          <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber/10 border border-amber/20 text-amber italic">rectified</span>
        )}
      </div>

      {editing ? (
        <div className="flex flex-col gap-2 mt-2">
          <label htmlFor="birth-time-input" className="text-[11px] text-muted">
            Your birth time, in the local time of where you were born.
          </label>
          <input
            id="birth-time-input"
            type="time"
            value={draft}
            onChange={(e) => { setDraft(e.target.value); setSaveError(null); }}
            className="w-full px-3 py-2.5 rounded-xl bg-background border border-foreground/15 text-foreground text-base focus:outline-none focus:border-terracotta/40"
            style={{ minHeight: 44 }}
            disabled={saving}
          />
          {saveError && <p className="text-[11px]" style={{ color: "var(--danger-text)" }}>{saveError}</p>}
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={saving || !draft}
              className="flex-1 py-2.5 rounded-xl bg-terracotta text-cream text-xs font-semibold disabled:opacity-40 active:scale-[0.98] transition-all"
              style={{ minHeight: 44 }}
            >
              {saving ? "Rebuilding your chart…" : "Save birth time"}
            </button>
            <button
              onClick={() => { setEditing(false); setSaveError(null); }}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl border border-foreground/18 text-muted text-xs font-medium disabled:opacity-40"
              style={{ minHeight: 44 }}
            >
              Cancel
            </button>
          </div>
          <p className="text-[10px] text-muted leading-relaxed">
            Saving recalculates your Rising sign, houses and everything built on them.
          </p>
        </div>
      ) : precision === "exact" ? (
        <button
          onClick={() => { setDraft(savedTime); setEditing(true); }}
          className="w-full py-2.5 rounded-xl border border-foreground/15 text-muted text-xs font-medium hover:border-foreground/25 transition-colors"
          style={{ minHeight: 44 }}
        >
          Change birth time
        </button>
      ) : (
        <div className="flex flex-col gap-2 mt-2">
          <button
            onClick={() => { setDraft(savedTime); setEditing(true); }}
            className="w-full py-2.5 rounded-xl bg-terracotta/10 border border-terracotta/20 text-terracotta text-xs font-medium hover:bg-terracotta/15 transition-colors"
            style={{ minHeight: 44 }}
          >
            Update with exact time
          </button>
          {precision === "unknown" && (
            <button
              onClick={() => router.push("/rectification")}
              className="w-full py-2.5 rounded-xl border border-foreground/15 text-muted text-xs font-medium hover:border-foreground/25 transition-colors"
            >
              Try rectification
            </button>
          )}
          <p className="text-[10px] text-muted leading-relaxed mt-1">
            {precision === "unknown"
              ? "Your chart is reduced without a birth time. Most features work, but some (like astrocartography) need the exact minute."
              : "Your Rising sign and houses are best-guess based on the window you provided."}
          </p>
        </div>
      )}
    </div>
  );
}

/* ─── Location section ─── */

function LocationSection({ userId }: { userId: string }) {
  const [location, setLocation] = useState<UserLocation | null>(() => getCachedLocation(userId));
  const [editing, setEditing] = useState(false);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchUserLocation(userId).then((loc) => {
      if (loc && !cancelled) setLocation(loc);
    });
    return () => { cancelled = true; };
  }, [userId]);

  async function handleSelect(result: { display_name: string; lat: string; lon: string }) {
    setSaving(true);
    setError(null);
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    const err = await saveUserLocation(userId, { lat, lng, label: result.display_name });
    setSaving(false);
    if (err) {
      setError(err);
    } else {
      setLocation({ lat, lng, label: result.display_name, source: "profile" });
      setEditing(false);
      setSearch("");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    }
  }

  return (
    <div id="location" className="rounded-2xl bg-surface border border-foreground/15 p-5">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-xs uppercase tracking-widest text-muted">Location</h2>
        {!editing && (
          <button
            onClick={() => { setEditing(true); setError(null); setSuccess(false); setSearch(""); }}
            className="-mr-3 -my-3.5 px-3 py-3.5 text-xs text-terracotta hover:text-terracotta transition-colors"
          >
            Edit
          </button>
        )}
      </div>

      {editing ? (
        <div className="flex flex-col gap-2 mt-2">
          <CitySearch value={search} onChange={setSearch} onSelect={handleSelect} />
          {saving && <p className="text-muted text-xs">Saving...</p>}
          {error && <p className="text-xs" style={{ color: "var(--danger-text)" }}>{error}</p>}
          <button
            onClick={() => { setEditing(false); setSearch(""); setError(null); }}
            disabled={saving}
            className="py-2 rounded-xl border border-foreground/15 text-muted text-xs
                       hover:border-foreground/20 transition-all disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-foreground text-sm">{location ? location.label : "Not set"}</p>
          {location?.source === "birth" && (
            <span className="text-muted text-xs italic">(from your birth chart — tap Edit to change)</span>
          )}
          {success && (
            <span className="text-xs animate-in fade-in duration-200" style={{ color: "var(--sage-bright)" }}>Saved</span>
          )}
        </div>
      )}

      <p className="text-muted text-[10px] mt-2">Used for sunrise, almanac and garden timing.</p>
    </div>
  );
}


/**
 * A settings card that is still loading, or couldn't load.
 *
 * Both of the sections below used to `return null` in these states, so on a
 * flaky connection the entire Notifications or Birth Time card simply was not
 * there — no skeleton, no error, just a shorter page and no reason to suspect
 * anything was missing. The app is a static bundle talking to a remote API
 * over HTTPS, which makes an unreachable server the ordinary case rather than
 * the edge case.
 */
function CardPlaceholder({ title, failed, onRetry }: { title: string; failed?: boolean; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl bg-surface border border-foreground/15 p-5">
      <h2 className="text-xs uppercase tracking-widest text-muted mb-3">{title}</h2>
      {failed ? (
        <div role="status">
          <p className="text-[13px] text-secondary">Couldn&rsquo;t load this. Check your connection.</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-3 px-4 rounded-full border border-foreground/18 text-secondary text-xs font-semibold"
              style={{ minHeight: 44 }}
            >
              Try again
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2" aria-hidden="true">
          <div className="h-4 rounded" style={{ background: "var(--lib-track)", width: "60%" }} />
          <div className="h-4 rounded" style={{ background: "var(--lib-track)", width: "85%" }} />
        </div>
      )}
    </div>
  );
}

/* ─── Toggle Switch component ─── */

function ToggleSwitch({ checked, onChange, disabled, label }: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  /**
   * What this switch controls, for screen readers.
   *
   * The visible text sits in a sibling element with no association, so without
   * this the twenty switches in this section all announced as an unnamed
   * "switch, on" — you could hear the state of every alert and never which
   * alert it was.
   */
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-[26px] w-[46px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta/50 disabled:opacity-40 disabled:cursor-not-allowed ${
        checked ? "bg-terracotta" : "bg-foreground/20"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-[22px] w-[22px] transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
          checked ? "translate-x-[20px]" : "translate-x-0"
        }`}
      />
    </button>
  );
}

/* ─── Notification Settings section ─── */

function NotificationSettingsSection() {
  const [prefs, setPrefs] = useState<Record<string, boolean | number | string | null>>({});
  const [loaded, setLoaded] = useState(false);
  /** Shown when a preference write fails — see save() below. */
  const [saveError, setSaveError] = useState<string | null>(null);
  /** The profile read failed, as opposed to still being in flight. */
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [permissionState, setPermissionState] = useState<string>("default");
  const [requesting, setRequesting] = useState(false);
  // Off by choice on this device. The browser's own permission stays "granted".
  const [turnedOff, setTurnedOff] = useState(false);
  // Why push can't be switched on, if it can't — iOS in a Safari tab is the
  // common one, and it is invisible to a plain permission check.
  const [blocker, setBlocker] = useState<string>("ok");
  const [testState, setTestState] = useState<{ kind: "idle" | "sending" | "sent" | "error"; msg?: string }>({ kind: "idle" });
  const [showDetail, setShowDetail] = useState(false);
  // Only decides whether the link is drawn. The send page and its API check
  // admin status on the server themselves; hiding a link protects nothing.
  const [adminUser, setAdminUser] = useState(false);

  useEffect(() => {
    // Through lib/notifications rather than window.Notification, which does
    // not exist inside the app — where iOS answers instead.
    import("@/lib/notifications").then(async ({ pushBlocker, readPermissionState }) => {
      setBlocker(pushBlocker());
      setPermissionState(await readPermissionState());
    });

    async function load() {
      // A failed read has to be distinguishable from a slow one, or the card
      // sits on a skeleton for ever and the user has nothing to act on.
      const profile = await getProfile().catch(() => null);
      if (!profile) { setLoadFailed(true); return; }
      setLoadFailed(false);
      setAdminUser(isAdmin(profile.id));
      // Merged over the defaults so a preference added since this profile was
      // last saved arrives with its intended default rather than undefined.
      setPrefs(effectivePreferences(profile.notification_preferences) as unknown as Record<string, boolean | number | string | null>);
      setLoaded(true);
    }
    load();

    // Permission granted on an earlier build could still mean NO stored
    // subscription — that was the silent failure. Re-register on every visit
    // (subscribing is idempotent) and say so if it still doesn't take.
    import("@/lib/notifications").then(async ({ initPushNotifications, readPermissionState, pushTurnedOff }) => {
      setTurnedOff(pushTurnedOff());
      if (pushTurnedOff()) return;
      if ((await readPermissionState()) !== "granted") return;
      const r = await initPushNotifications();
      if (!r.ok && r.reason === "not-configured") {
        setTestState({ kind: "error", msg: "Notifications aren't configured on the server yet." });
      } else if (!r.ok && r.reason === "save-failed") {
        setTestState({ kind: "error", msg: "This device couldn't be linked to your account. Try again." });
      }
    });
  }, [reloadKey]);

  async function handleToggleNotifications() {
    if (permissionState === "granted" && !turnedOff) {
      // The switch is on, so this press means off.
      setRequesting(true);
      const { turnOffPush } = await import("@/lib/notifications");
      await turnOffPush();
      setTurnedOff(true);
      setTestState({ kind: "idle" });
      setRequesting(false);
      return;
    }
    if (permissionState === "granted") {
      // Permission is already granted, but that does NOT mean this device is
      // registered — the old code returned here, which left anyone whose
      // subscription had silently failed with no way to create one. Retry it;
      // subscribing is idempotent when a subscription already exists.
      setRequesting(true);
      const { subscribeToPush } = await import("@/lib/notifications");
      const again = await subscribeToPush();
      setTurnedOff(false);
      setTestState(
        again.ok
          ? { kind: "sent", msg: "This device is registered." }
          : { kind: "error", msg: "Couldn't register this device. Reopen Mapped from your Home Screen and try again." },
      );
      setRequesting(false);
      return;
    }
    setRequesting(true);
    try {
      const { requestPermission, registerServiceWorker, subscribeToPush } = await import("@/lib/notifications");
      const result = await requestPermission();
      setPermissionState(result);
      if (result === "granted") {
        await registerServiceWorker();
        const sub = await subscribeToPush();
        // Say so when the subscription didn't actually store. Reporting this as
        // "on" is how an account ends up with the switch flipped and nothing
        // registered server-side.
        if (!sub.ok) {
          setTestState({
            kind: "error",
            msg:
              sub.reason === "not-configured"
                ? "Notifications aren't configured on the server yet."
                : sub.reason === "not-signed-in"
                  ? "Sign in first so this device can be linked to your account."
                  : "Couldn't register this device. Try again, or reopen the app from your Home Screen.",
          });
        }
      }
    } catch (err) {
      console.error("Permission request failed:", err);
      setTestState({ kind: "error", msg: "The browser refused the request." });
    }
    setRequesting(false);
  }

  /** Prove the whole chain: subscription -> server -> push service -> device. */
  async function sendTest() {
    setTestState({ kind: "sending" });
    try {
      const res = await authedFetch("/api/notifications/test", { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        setTestState({ kind: "sent", msg: "Sent — it should arrive in a few seconds." });
      } else {
        setTestState({ kind: "error", msg: body.fix || body.error || "Couldn't send it." });
      }
    } catch {
      setTestState({ kind: "error", msg: "Couldn't reach the server." });
    }
  }

  /**
   * Save what this press changed, on top of what the account holds now.
   *
   * The whole object used to be written from this screen's copy. A page left
   * open on the laptop put back everything changed since on the phone: a pull
   * reminder set in Tarot, a pause, even a "no" to marketing email.
   *
   * One save at a time, in the order they were pressed. If one fails, the
   * switch goes back to where it was: it used to stay where they put it, with
   * a small line saying it hadn't saved.
   */
  const queue = useRef<Promise<void>>(Promise.resolve());
  function savePatch(patch: Record<string, boolean | number | string | null>) {
    const before = Object.fromEntries(Object.keys(patch).map((k) => [k, prefs[k] ?? null]));
    setPrefs((p) => ({ ...p, ...patch }));
    setSaveError(null);
    queue.current = queue.current.then(async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          setPrefs((p) => ({ ...p, ...before }));
          setSaveError("Sign in again to change your notification settings.");
          return;
        }
        const { data, error: readError } = await supabase
          .from("profiles").select("notification_preferences").eq("id", session.user.id).single();
        if (readError) throw readError;
        const { error } = await supabase
          .from("profiles")
          .update({ notification_preferences: { ...effectivePreferences(data.notification_preferences), ...patch } })
          .eq("id", session.user.id);
        if (error) throw error;
        invalidateProfile();
      } catch {
        setPrefs((p) => ({ ...p, ...before }));
        setSaveError("Couldn't save that. Check your connection and try again.");
      }
    });
  }

  /** Only what `next` changes, so nothing else is written over. */
  function saveChanged(next: Record<string, boolean | number | string | null>) {
    savePatch(Object.fromEntries(Object.entries(next).filter(([k, v]) => prefs[k] !== v)));
  }

  function applyGroup(group: NotificationGroup, on: boolean) {
    saveChanged(setGroup(prefs as unknown as NotificationPreferences, group, on) as unknown as Record<string, boolean | number | string | null>);
  }

  function setValue(key: string, value: boolean | number | string | null) {
    savePatch({ [key]: value });
  }

  function setValues(patch: Record<string, boolean | number | string | null>) {
    savePatch(patch);
  }

  function applyAmount(amount: AlertAmount) {
    saveChanged(applyAlertAmount(prefs as unknown as NotificationPreferences, amount) as unknown as Record<string, boolean | number | string | null>);
  }

  if (!loaded) {
    return (
      <CardPlaceholder
        title="Notifications"
        failed={loadFailed}
        onRetry={() => { setLoadFailed(false); invalidateProfile(); setReloadKey((k) => k + 1); }}
      />
    );
  }

  const isEnabled = permissionState === "granted" && !turnedOff;

  const typed = prefs as unknown as NotificationPreferences;

  // The three switches most people will ever touch. Each one maps to a job:
  // something happened overhead, something happened in your chart, something
  // of yours is waiting.
  const groups: { key: NotificationGroup; label: string; desc: string }[] = [
    { key: "sky", label: "The sky", desc: "Full moons, eclipses, retrogrades. A heads-up when the sky shifts, so you can plan around it instead of finding out after." },
    { key: "chart", label: "My chart", desc: "When a planet lands on a point in your own chart: the moments that are about you, not everyone. Plus your solar return." },
    { key: "holidays", label: "Witchy holidays", desc: "Yule, Imbolc, Ostara, Beltane, Litha, Lughnasadh, Mabon and Samhain, with one thing to do on each." },
  ];

  // Everything, for anyone who wants to tune it. Astrologers disagree with each
  // other about most of this, so the per-alert switches are a real answer
  // rather than a hedge.
  const detail: { key: keyof NotificationPreferences; label: string; desc: string }[] = [
    { key: "new_moon", label: "New moons", desc: "A fresh start. The night to set an intention." },
    { key: "new_moon_act", label: "Four days after a new moon", desc: "When it's time to take the first real step on what you intended." },
    { key: "full_moon", label: "Full moons", desc: "Things come to a head. A night for letting go and wrapping up." },
    { key: "quarter_moon", label: "Quarter moons", desc: "Mid-cycle check-ins: adjust course or push through." },
    { key: "eclipses", label: "Eclipses", desc: "Four to six a year, and they tend to mark turning points. Better to know before than after." },
    { key: "eclipse_season", label: "Eclipse season opening", desc: "Five weeks' notice, so big decisions don't land in the most unpredictable stretch." },
    { key: "retrograde_stations", label: "Retrograde stations", desc: "The day a planet turns. Mercury is the famous one: traditionally a time to double-check plans and hold off on big commitments." },
    { key: "retrograde_shadow", label: "Shadow periods clearing", desc: "The all-clear: a retrograde's aftereffects are over and it's safe to move forward." },
    { key: "major_ingresses", label: "Planets changing sign", desc: "Jupiter and slower. The shifts that set the tone for a year or more." },
    { key: "major_transits", label: "Transits to your chart", desc: "When a planet exactly hits your chart. Only the real ones, no filler." },
    { key: "transit_approaching", label: "Transits approaching", desc: "Four days' warning before a big one, so it doesn't catch you off guard." },
    { key: "solar_return", label: "Your solar return", desc: "Your astrological new year, to the minute. A good moment to set the year's intentions." },
    { key: "birthday_week", label: "Birthday week", desc: "A few days ahead, to look at what your coming year holds." },
  ];

  return (
    <div className="rounded-2xl bg-surface border border-foreground/15 overflow-hidden">
      {/* Master toggle row */}
      <div className="flex items-center justify-between px-5 py-4">
        <div>
          <p className="text-foreground text-[15px] font-semibold">Notifications</p>
          {blocker === "ok" && permissionState !== "denied" && (
            <p className="text-muted text-[12px] mt-0.5 max-w-[16rem]">
              A heads-up when something in the sky, or in your chart, is worth knowing about. You choose what counts.
            </p>
          )}
          {blocker === "ios-needs-install" && (
            <p className="text-muted text-[11px] mt-0.5 max-w-[15rem]">
              On iPhone, add Mapped to your Home Screen first — tap Share, then Add to Home Screen, and open it from there.
            </p>
          )}
          {(blocker === "ok" || blocker === "denied") && permissionState === "denied" && (
            <p className="text-muted text-[11px] mt-0.5">{isNativeApp() ? "Turned off in your phone’s Settings, under Mapped" : "Blocked in browser settings"}</p>
          )}
          {blocker === "unsupported" && (
            <p className="text-muted text-[11px] mt-0.5">Notifications aren&rsquo;t available on this device yet</p>
          )}
          {blocker === "not-configured" && (
            <p className="text-muted text-[11px] mt-0.5">Not switched on for this build yet</p>
          )}
        </div>
        {blocker !== "unsupported" && blocker !== "ios-needs-install" && (
          <ToggleSwitch
            label="Notifications"
            checked={isEnabled}
            onChange={handleToggleNotifications}
            disabled={requesting || permissionState === "denied"}
          />
        )}
      </div>

      {/* Failures everyone can see.
          These messages already existed and were carefully written, but the
          only place they rendered was inside the admin-only diagnostics block
          below — so for every ordinary user a failed registration or a failed
          save was completely silent: the toggle moved and nothing ever
          arrived. The admin-only detail (body.fix, the test sender) stays
          where it is. */}
      {(saveError || testState.kind === "error") && (
        <p role="alert" className="px-5 pb-3 text-[12px]" style={{ color: "var(--danger-text)" }}>
          {saveError ?? testState.msg}
        </p>
      )}

      {/* Diagnostics, not a feature. A push that never arrives looks identical
          to one that was never sent, and this is the only way to tell the two
          apart from the device itself — but that is a thing the people who run
          Mapped need, not something to put in front of every subscriber. Both
          controls are admin-only; the real lock is the server-side check in the
          routes they call, this just stops them cluttering the screen. */}
      {isEnabled && adminUser && (
        <div className="px-5 pb-4 -mt-1">
          <button
            type="button"
            onClick={sendTest}
            disabled={testState.kind === "sending"}
            className="text-[12px] font-semibold underline underline-offset-2 disabled:opacity-50"
            style={{ color: "var(--brass)" }}
          >
            {testState.kind === "sending" ? "Sending…" : "Send me a test notification"}
          </button>
          <Link
            href="/admin/push"
            className="ml-4 text-[12px] font-semibold underline underline-offset-2"
            style={{ color: "var(--brass)" }}
          >
            Write a push
          </Link>
          {testState.msg && (
            <p
              className="text-[11px] mt-1.5 max-w-[19rem]"
              style={{ color: testState.kind === "error" ? "var(--terracotta, #b76b48)" : "var(--foreground-muted)" }}
            >
              {testState.msg}
            </p>
          )}
        </div>
      )}

      {/* The daily horoscope first (a time, the days), then how many alerts and
          which kinds, then quiet hours and a pause. Everything else is one tap down. */}
      {isEnabled && (
        <div className="border-t border-foreground/8">
          <p className="px-5 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Your daily horoscope</p>

          <div className="flex items-center justify-between px-5 py-3.5 border-b border-foreground/5">
            <div className="flex-1 mr-4">
              <p className="text-foreground text-[14px] font-medium">A horoscope every day</p>
              <p className="text-muted text-[12px] mt-0.5">A short horoscope written from your own chart, at the time you pick.</p>
            </div>
            <ToggleSwitch
              label="A horoscope every day"
              checked={!!prefs.daily_content}
              onChange={() => setValue("daily_content", !prefs.daily_content)}
            />
          </div>

          {/* Delivery time: any half hour from 6 AM to 10 PM, on their own clock. */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-foreground/5">
            <div className="flex-1 mr-4">
              <p className="text-foreground text-[14px] font-medium">Send at</p>
              <p className="text-muted text-[12px] mt-0.5">Your time, wherever you are</p>
            </div>
            <select
              id="notif-hour"
              aria-label="Send your daily horoscope at"
              value={`${prefs.preferred_hour ?? 19}:${prefs.preferred_minute === 30 ? 30 : 0}`}
              onChange={(e) => {
                const [h, m] = e.target.value.split(":").map(Number);
                setValues({ preferred_hour: h, preferred_minute: m });
              }}
              className="text-[13px] bg-transparent border border-foreground/20 rounded-lg px-2 py-1.5 text-foreground"
            >
              {DAILY_TIMES.map((t) => (
                <option key={`${t.hour}:${t.minute}`} value={`${t.hour}:${t.minute}`}>{t.label}</option>
              ))}
            </select>
          </div>

          <div className="px-5 py-3.5 border-b border-foreground/5">
            <p className="text-foreground text-[14px] font-medium">Which days</p>
            <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Which days">
              {DAILY_DAY_OPTIONS.map((o) => (
                <ChoiceChip
                  key={o.key}
                  label={o.label}
                  selected={(prefs.daily_days ?? "every") === o.key}
                  onClick={() => setValue("daily_days", o.key)}
                />
              ))}
            </div>
          </div>

          <p className="px-5 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Alerts, sent when they happen</p>

          <div className="px-5 py-3.5 border-b border-foreground/5">
            <p className="text-foreground text-[14px] font-medium">How many</p>
            <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="How many alerts">
              {ALERT_AMOUNTS.map((a) => (
                <ChoiceChip
                  key={a.key}
                  label={a.label}
                  selected={(prefs.alert_amount ?? "few") === a.key}
                  onClick={() => applyAmount(a.key)}
                />
              ))}
            </div>
            <p className="text-muted text-[12px] mt-2">
              {(ALERT_AMOUNTS.find((a) => a.key === (prefs.alert_amount ?? "few")) ?? ALERT_AMOUNTS[1]).desc}
            </p>
          </div>

          {groups.map((g) => (
            <div key={g.key} className="flex items-center justify-between px-5 py-3.5 border-b border-foreground/5">
              <div className="flex-1 mr-4">
                <p className="text-foreground text-[14px] font-medium">{g.label}</p>
                <p className="text-muted text-[12px] mt-0.5">{g.desc}</p>
              </div>
              <ToggleSwitch
                label={g.label}
                checked={groupEnabled(typed, g.key)}
                onChange={() => applyGroup(g.key, !groupEnabled(typed, g.key))}
              />
            </div>
          ))}

          <div className="flex items-center justify-between px-5 py-3.5 border-b border-foreground/5">
            <div className="flex-1 mr-4">
              <p className="text-foreground text-[14px] font-medium">Quiet hours</p>
              <p className="text-muted text-[12px] mt-0.5">
                {prefs.quiet_hours === false
                  ? "Off: alerts can come at any hour"
                  : `No alerts from ${formatClock(Number(prefs.quiet_start ?? 22))} to ${formatClock(Number(prefs.quiet_end ?? 7))}`}
              </p>
            </div>
            <ToggleSwitch
              label="Quiet hours"
              checked={prefs.quiet_hours !== false}
              onChange={() => setValue("quiet_hours", prefs.quiet_hours === false)}
            />
          </div>

          {prefs.quiet_hours !== false && (
            <div className="flex items-center gap-2 px-5 py-3 border-b border-foreground/5 text-[13px] text-foreground">
              <span className="text-muted text-[12px] mr-auto">From</span>
              <select
                aria-label="Quiet hours start"
                value={String(prefs.quiet_start ?? 22)}
                onChange={(e) => setValue("quiet_start", Number(e.target.value))}
                className="text-[13px] bg-transparent border border-foreground/20 rounded-lg px-2 py-1.5 text-foreground"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>{formatClock(h)}</option>
                ))}
              </select>
              <span className="text-muted text-[12px]">to</span>
              <select
                aria-label="Quiet hours end"
                value={String(prefs.quiet_end ?? 7)}
                onChange={(e) => setValue("quiet_end", Number(e.target.value))}
                className="text-[13px] bg-transparent border border-foreground/20 rounded-lg px-2 py-1.5 text-foreground"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>{formatClock(h)}</option>
                ))}
              </select>
            </div>
          )}

          <div className="px-5 py-3.5 border-b border-foreground/5">
            <div className="flex items-center justify-between">
              <div className="flex-1 mr-4">
                <p className="text-foreground text-[14px] font-medium">Pause</p>
                <p className="text-muted text-[12px] mt-0.5">
                  {isPaused(typed)
                    ? `Quiet until ${new Date(String(prefs.paused_until)).toLocaleDateString()}`
                    : "Everything off for a while"}
                </p>
              </div>
              {isPaused(typed) ? (
                <button
                  type="button"
                  onClick={() => setValue("paused_until", null)}
                  className="text-[12px] font-semibold underline underline-offset-2"
                  style={{ color: "var(--brass)" }}
                >
                  Resume
                </button>
              ) : (
                <div className="flex gap-2">
                  {PAUSE_OPTIONS.map((o) => (
                    <button
                      key={o.hours}
                      type="button"
                      onClick={() => setValue("paused_until", getPauseUntil(o.hours))}
                      className="text-[12px] border border-foreground/20 rounded-lg px-2 py-1"
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDetail((v) => !v)}
            className="w-full text-left px-5 py-3.5 text-[13px] font-semibold"
            style={{ color: "var(--brass)" }}
            aria-expanded={showDetail}
          >
            {showDetail ? "Done" : "Choose individually"}
          </button>

          {showDetail && (
            <div className="border-t border-foreground/8">
              {detail.map((cat) => (
                <div key={cat.key} className="flex items-center justify-between px-5 py-3 border-b border-foreground/5">
                  <div className="flex-1 mr-4">
                    <p className="text-foreground text-[13px] font-medium">{cat.label}</p>
                    <p className="text-muted text-[11px] mt-0.5">{cat.desc}</p>
                  </div>
                  <ToggleSwitch
                    label={cat.label}
                    checked={prefs[cat.key] === true}
                    onChange={() => setValue(cat.key, prefs[cat.key] !== true)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}

/** A pill that shows one choice of a few as selected. */
function ChoiceChip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="text-[12px] rounded-full px-3 py-1.5 border transition-colors"
      style={selected
        ? { background: "var(--brass)", borderColor: "var(--brass)", color: "var(--background)" }
        : { borderColor: "color-mix(in srgb, var(--foreground) 20%, transparent)", color: "var(--foreground)" }}
    >
      {label}
    </button>
  );
}

/* ─── Subscription / Plan section ─── */

function SubscriptionSection() {
  const { tier, refreshTier, trialDaysLeft, loadFailed } = useTier();
  const [showPlans, setShowPlans] = useState(false);
  const [loadingPortal, setLoadingPortal] = useState(false);
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);

  /**
   * Whether this person is actually subscribed, as opposed to merely having
   * the access a subscription would give them.
   *
   * These came apart badly. `isPaid` is tier !== "free", and both the 5-day
   * trial and a promo grant raise the tier — so someone who had never entered
   * a card was shown "Mapped+ · $11.11/mo", a "Manage Subscription" button
   * and a note about cancelling. Tapping it hit the portal, which 400s with
   * "No subscription found" because there is no Stripe customer, and said
   * nothing. A bill and a cancel route, neither of them real.
   */
  const [hasSubscription, setHasSubscription] = useState<boolean | null>(null);
  /**
   * Stripe's view of the subscription — specifically whether a payment has
   * failed.
   *
   * `subscription_status` has been written to the profile all along and read
   * nowhere, so a renewal that failed was completely invisible: Stripe spends
   * about three weeks retrying the card, and in that window the subscriber
   * had no way to learn anything was wrong. (Until today they were also
   * silently demoted to free for the duration — see the webhook.) Most failed
   * renewals are an expired card, and most are fixable in a minute by
   * somebody who knows.
   */
  const [subStatus, setSubStatus] = useState<string | null>(null);
  /** "month" | "year" — what they are actually being billed. */
  const [subInterval, setSubInterval] = useState<string | null>(null);
  /** When the next charge lands. */
  const [renewsAt, setRenewsAt] = useState<string | null>(null);
  /** They have cancelled; renewsAt is the end of access, not the next charge. */
  const [cancelling, setCancelling] = useState(false);
  /**
   * A plan bought inside the iOS or Android app, through the App Store or
   * Google Play (lib/iap.ts). Kept apart from Stripe: it is managed and
   * cancelled in the store, never in the Stripe portal.
   */
  const [storeSub, setStoreSub] = useState<{ platform: string | null; periodEnd: string | null; willRenew: boolean | null } | null>(null);
  /** Purchases inside this app go through the App Store / Google Play. */
  const storeMode = storeBillingAvailable();
  const [restoring, setRestoring] = useState(false);
  const [restoreNote, setRestoreNote] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getProfile()
      .then((p) => {
        if (!alive) return;
        setHasSubscription(!!p?.stripe_subscription_id);
        setStoreSub(p?.store_tier === "mid" || p?.store_tier === "max"
          ? { platform: p.store_platform ?? null, periodEnd: p.store_period_end ?? null, willRenew: p.store_will_renew ?? null }
          : null);
        setSubStatus(p?.subscription_status ?? null);
        setSubInterval(p?.subscription_interval ?? null);
        setRenewsAt(p?.subscription_period_end ?? null);
        setCancelling(p?.subscription_cancel_at_period_end === true);
      })
      .catch(() => { if (alive) setHasSubscription(false); });
    return () => { alive = false; };
  }, [tier]);

  /** Stripe is retrying their card right now. */
  const paymentFailing = subStatus === "past_due";
  /** Billed by a store, and not also by Stripe. */
  const storeBilled = !!storeSub && !hasSubscription;
  const storeLabel = storeSub?.platform === "play_store" ? "Google Play" : "the App Store";
  const checkout = useCheckoutAvailability();
  /**
   * A plan paid through Stripe, seen where the app may not link to Stripe
   * (lib/payOptions). So it is said, not linked. On an iPhone in the US the
   * billing portal opens in the browser, the same as on the website.
   */
  const webPlanInApp = storeMode && hasSubscription === true && checkout !== "allowed";
  /**
   * An app build without the store keys, where Stripe is not allowed either:
   * this card shows the plan with no price and no buttons.
   */
  const stripeBlocked = !storeMode && checkout !== "allowed";

  // Any paid tier, not just Mapped+. Testing for "mid" alone showed a Mapped
  // Complete subscriber the Free card and an upgrade button.
  const isPaid = tier !== "free";
  const onTrial = trialDaysLeft > 0 && tier === "mid";
  const planName = TIERS[tier].name;
  // Only bill someone who is being billed. Access without a subscription says
  // how it was granted instead of quoting a price nobody is paying.
  /**
   * What they are actually paying.
   *
   * This said "$11.11/month" for every paying subscriber, because that is
   * what TIERS[tier].price holds and nothing recorded which plan they bought.
   * Since annual shipped, someone paying $100 a year was quoted a monthly
   * figure they are not being charged — on the one screen where money is
   * discussed. The interval comes off the Stripe price now, so a plan changed
   * in the billing portal is reflected too.
   *
   * Falls back to the monthly figure only when the interval is genuinely
   * unknown, which is the case for subscriptions that predate the column.
   */
  const planPrice =
    tier === "free" ? "Free"
    : storeBilled ? `Billed by ${storeLabel}`
    : hasSubscription
      ? subInterval === "year"
        ? `$${TIERS[tier].annualPrice}/year`
        : `$${TIERS[tier].price.toFixed(2)}/month`
    : onTrial ? "Free trial"
    : "Included — no charge";

  /** "25 September 2027", or null when we do not know. */
  const renewalDate = (() => {
    const at = storeBilled ? storeSub?.periodEnd : renewsAt;
    if (!at) return null;
    const d = new Date(at);
    return Number.isNaN(d.getTime())
      ? null
      : d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  })();

  // What this plan actually includes now. The old free list promised a daily
  // horoscope and five Dolly messages, neither of which free has any more.
  const highlights: Record<TierLevel, string[]> = {
    free: ["Your full birth chart", "Almanac and transits", "One oracle deck", "A card pull each day"],
    mid: ["Dolly, every day", "Daily horoscopes for your chart", "Unlimited card pulls", "Astrocartography"],
    max: ["Three times the time with Dolly", "Everyone on your map, not just one", "Every oracle deck included"],
  };

  /**
   * Billing portal and checkout.
   *
   * Both of these used to `return` early when there was no session, which
   * skipped the setLoading(false) after the try — the button span forever. And
   * both swallowed every failure into console.error with no `else` on the
   * `if (data.url)`, so a Stripe outage, an unconfigured price or a 400 all
   * looked identical from the outside: you tapped Upgrade and nothing
   * happened. On the money path that is the worst possible behaviour.
   */
  async function handleManageSubscription() {
    setLoadingPortal(true);
    setBillingError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setBillingError("Please sign in again, then try once more.");
        return;
      }

      const res = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        openCheckout(data.url);
        return; // navigating away; leave the button busy
      }
      setBillingError("We couldn't open the billing portal. Please try again in a moment.");
    } catch (err) {
      console.error("Portal error:", err);
      setBillingError("We couldn't reach the billing portal. Check your connection and try again.");
    } finally {
      setLoadingPortal(false);
    }
  }

  /**
   * Store subscriptions are managed in the store. On a phone this opens the
   * App Store or Google Play subscriptions page RevenueCat reports.
   */
  async function handleManageStore() {
    setLoadingPortal(true);
    setBillingError(null);
    try {
      const url = await storeManagementUrl();
      if (url) { openCheckout(url); return; }
      setBillingError(`Open ${storeLabel} on your phone and go to Subscriptions to change or cancel your plan.`);
    } finally {
      setLoadingPortal(false);
    }
  }

  async function handleRestore() {
    setRestoring(true);
    setRestoreNote(null);
    try {
      const result = await restoreStorePurchases();
      await refreshTier();
      invalidateProfile();
      setRestoreNote(result && (result.tier !== "free" || result.decks.length > 0)
        ? "Your purchases are restored."
        : `We didn't find a Mapped purchase on this ${storePlatform() === "android" ? "Google account" : "Apple ID"}.`);
    } catch (err) {
      setRestoreNote(err instanceof NotSignedInError
        ? "Please sign in again, then try once more."
        : "We couldn't reach the store. Check your connection and try again.");
    } finally {
      setRestoring(false);
    }
  }

  async function handleUpgrade() {
    // Previewing a plan on a test account: no checkout (lib/tierPreview.ts).
    if (activeTierPreview()) { setBillingError(TIER_PREVIEW_CHECKOUT_MESSAGE); return; }
    // Inside the apps, the plans screen is the one place that shows every way
    // to pay and the store's own price.
    if (storeMode) { setShowPlans(true); return; }
    setLoadingCheckout(true);
    setBillingError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setBillingError("Please sign in again, then try once more.");
        return;
      }

      trackEvent("begin_checkout", { item_category: "plan", item_id: "account-page" });
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        openCheckout(data.url);
        return;
      }
      // Explicitly says nothing was charged: the common worry when a payment
      // button fails is that it half-worked.
      setBillingError(data.message ?? "We couldn't open checkout. Nothing has been charged. Please try again.");
    } catch (err) {
      console.error("Checkout error:", err);
      setBillingError("We couldn't reach checkout. Nothing has been charged — check your connection and try again.");
    } finally {
      setLoadingCheckout(false);
    }
  }

  // Without the account there is no telling whether they already pay, so there
  // is nothing here to buy.
  if (loadFailed) {
    return (
      <div id="your-plan">
        <CardPlaceholder title="Your plan" failed onRetry={() => { void refreshTier(); }} />
      </div>
    );
  }

  return (
    <>
      <div className="rounded-2xl bg-surface border border-foreground/15 p-5">
        <h2 id="your-plan" style={{ scrollMarginTop: 96 }} className="text-xs uppercase tracking-widest text-muted mb-3">Your plan</h2>

        {/*
          A failed renewal, said out loud.
          This is the highest-value thing on the screen when it applies: the
          person is still a subscriber, Stripe is still trying, and a minute
          in the billing portal saves the account. Silence loses it.
        */}
        {paymentFailing && (
          <div
            role="alert"
            className="mb-4 rounded-xl p-3.5"
            style={{ background: "var(--background-elevated)", border: "1px solid var(--danger-text)" }}
          >
            <p className="text-sm font-semibold mb-1" style={{ color: "var(--danger-text)" }}>
              Your last payment didn&rsquo;t go through
            </p>
            <p className="text-xs leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>
              It&rsquo;s usually an expired card. Everything still works while we retry &mdash; update your
              card and it&rsquo;ll sort itself out.
            </p>
            {webPlanInApp ? (
              <p className="text-xs mt-2" style={{ color: "var(--foreground-secondary)" }}>
                Update it from the website where you subscribed.
              </p>
            ) : stripeBlocked ? null : (
              <button
                onClick={handleManageSubscription}
                className="mt-2.5 px-4 min-h-[44px] rounded-full text-sm font-semibold"
                style={{ background: "var(--brass)", color: "var(--btn-primary-text)" }}
              >
                Update payment method
              </button>
            )}
          </div>
        )}

        {/* Current tier badge */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${
              isPaid ? "bg-sage" : "bg-foreground/30"
            }`} />
            <span className="text-foreground text-base font-semibold">
              {planName}
            </span>
          </div>
          {!stripeBlocked && (
          <span className="text-muted text-sm">
            {planPrice}
          </span>
          )}
        </div>

        {/*
          When the next charge lands.
          Nothing said this anywhere. On a $100 annual plan the renewal is the
          single most material fact about the subscription, and "cancel any
          time" means little without the date it would be cancelling before.
        */}
        {isPaid && storeBilled && renewalDate && (
          <p className="text-muted text-[11.5px] mb-3" style={{ fontFamily: "var(--font-ui)" }}>
            {storeSub?.willRenew === false
              ? `Cancelled — ${planName} is yours until ${renewalDate}.`
              : `Renews ${renewalDate}.`}
          </p>
        )}
        {isPaid && hasSubscription && renewalDate && !paymentFailing && (
          <p className="text-muted text-[11.5px] mb-3" style={{ fontFamily: "var(--font-ui)" }}>
            {/*
              Cancelling first. Somebody who cancelled in the portal keeps the
              status "active" until the period runs out, so a check on the
              status alone told them their plan renews on the very date it
              ends — backwards, on the one line they came back to verify.
            */}
            {cancelling
              ? `Cancelled — ${planName} is yours until ${renewalDate}.`
              : subStatus === "canceled" || subStatus === "unpaid"
                ? `Access until ${renewalDate}.`
                : `Renews ${renewalDate}.`}
          </p>
        )}

        {/* On the house right now. Said plainly and with the end date, because
            the thing people resent is not the trial ending, it is not having
            been told it would. */}
        {onTrial && (
          <p className="text-[11.5px] leading-relaxed mb-3 px-3 py-2 rounded-lg"
             style={{ backgroundColor: "rgba(122,138,184,0.12)", color: "var(--foreground-on-card, inherit)", fontFamily: "var(--font-ui)" }}>
            Dolly is on us for your first {TRIAL_DAYS} days —{" "}
            <strong>{trialDaysLeft} {trialDaysLeft === 1 ? "day" : "days"} left</strong>.
            After that she lives in Mapped+.
          </p>
        )}

        {/* Feature highlights */}
        <div className="space-y-1.5 mb-4">
          {highlights[tier].map((h, i) => (
            <div key={i} className="flex items-center gap-2 text-secondary text-xs">
              <span className="" style={{ color: "var(--sage-bright)" }}>&#10003;</span>
              <span>{h}</span>
            </div>
          ))}
        </div>

        {/* Upgrade, Manage, or — for access that was granted rather than
            bought — neither. */}
        {isPaid && (hasSubscription || storeBilled) ? (
          <>
          {/*
            A way up.
            A Mapped+ subscriber's only control here was "Manage Subscription",
            which opens Stripe's portal — so there was no way to even SEE the
            plans from inside the app, let alone move to Complete. That is the
            tier now sold on three times the time with Dolly and the whole
            relational map, and this is the screen where someone is already
            thinking about their plan. Shown only to Mapped+, because there is
            nothing above Complete.
          */}
          {tier === "mid" && !stripeBlocked && (
            <button
              onClick={() => setShowPlans(true)}
              className="w-full py-3 mb-2 rounded-full text-sm font-semibold active:scale-[0.98] transition-all"
              style={{ background: "var(--brass)", color: "var(--btn-primary-text)" }}
            >
              Compare with {TIERS.max.name}
            </button>
          )}
          {!webPlanInApp && !(stripeBlocked && !storeBilled) && (
          <button
            onClick={storeBilled ? handleManageStore : handleManageSubscription}
            disabled={loadingPortal}
            className="w-full py-3 rounded-full border border-foreground/18 text-secondary text-sm font-semibold active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {loadingPortal ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-foreground/30 border-t-foreground rounded-full animate-spin" role="status" aria-label="Loading" />
                Opening...
              </span>
            ) : (
              "Manage Subscription"
            )}
          </button>
          )}
          </>
        ) : !isPaid && stripeBlocked ? (
          checkout === "blocked" && (
            <p className="text-center text-muted text-xs">{CHECKOUT_UNAVAILABLE_MESSAGE}</p>
          )
        ) : (!isPaid || (onTrial && hasSubscription === false && !storeBilled)) ? (
          <div className="flex flex-col gap-2">
            <button
              onClick={handleUpgrade}
              disabled={loadingCheckout}
              className="w-full py-3 rounded-full bg-ink text-cream text-sm font-semibold active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loadingCheckout ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-cream/30 border-t-cream rounded-full animate-spin" role="status" aria-label="Loading" />
                  Connecting...
                </span>
              ) : storeMode ? (
                `See ${TIERS.mid.name} plans`
              ) : (
                `${onTrial ? "Keep" : "Upgrade to"} ${TIERS.mid.name} — $${TIERS.mid.price.toFixed(2)}/mo`
              )}
            </button>
            {!storeMode && (
            <button
              onClick={() => setShowPlans(true)}
              className="w-full py-2 text-muted text-xs hover:text-secondary transition-colors"
            >
              {/* The direct button above is the monthly price, which is the
                  more expensive of the two. Annual exists and is a quarter
                  cheaper; someone deciding deserves to know that before they
                  press the other one. */}
              Compare plans &mdash; yearly is ${TIERS.mid.annualPrice}, about {Math.round((1 - TIERS.mid.annualPrice / (TIERS.mid.price * 12)) * 100)}% less
            </button>
            )}
          </div>
        ) : null /* paid without a subscription (given at no charge): nothing to buy or manage */}

        {billingError && (
          <p role="alert" className="text-center text-[11px] mt-2" style={{ color: "var(--danger-text)" }}>
            {billingError}
          </p>
        )}

        {/* Manage billing note — only where there is billing to manage. */}
        {isPaid && storeBilled && (
          <p className="text-center text-muted text-[10px] mt-2">
            Cancel or change your plan any time in {storeLabel} subscriptions.
          </p>
        )}
        {webPlanInApp && (
          <p className="text-center text-muted text-[10px] mt-2">
            Your plan is billed on the web, so change or cancel it from the website where you subscribed.
          </p>
        )}
        {isPaid && hasSubscription && !webPlanInApp && !stripeBlocked && (
          <p className="text-center text-muted text-[10px] mt-2">
            {cancelling
              ? "Changed your mind? You can restart it in the billing portal before it ends."
              : "Cancel or change your plan any time through the billing portal."}
          </p>
        )}
        {isPaid && hasSubscription === false && !storeBilled && (
          <p className="text-center text-muted text-[10px] mt-2">
            {onTrial
              ? `No card, no charge. Your trial has ${trialDaysLeft} ${trialDaysLeft === 1 ? "day" : "days"} left — subscribe any time to keep Dolly after it ends.`
              : "This access was added to your account, so there's nothing to pay and nothing to cancel."}
          </p>
        )}

        {/* Both stores expect a way to restore purchases wherever they are sold. */}
        {storeMode && (
          <div className="text-center mt-2">
            <button
              onClick={handleRestore}
              disabled={restoring}
              className="text-xs underline underline-offset-2 disabled:opacity-50"
              style={{ color: "var(--foreground-secondary)", minHeight: 44 }}
            >
              {restoring ? "Restoring..." : "Restore purchases"}
            </button>
            {restoreNote && <p role="status" className="text-muted text-[11px]">{restoreNote}</p>}
          </div>
        )}

        {/* Limits are disclosed, but in the Terms rather than on the plan —
            see the note on the same line in Paywall.tsx. */}
        <p className="text-center text-muted text-[10px] mt-2">
          AI features have usage limits — see the{" "}
          <a href="/terms" className="underline underline-offset-2">Terms</a>.
        </p>
      </div>

      {/* Plans comparison modal */}
      {showPlans && (
        <PlansPage
          currentTier={tier}
          currentInterval={subInterval === "year" ? "year" : subInterval === "month" ? "month" : undefined}
          hasSubscription={hasSubscription === true}
          storeSubscription={!!storeSub}
          onTrial={onTrial && hasSubscription === false && !storeBilled}
          onClose={() => setShowPlans(false)}
        />
      )}
    </>
  );
}

/* ─── Promo Code section ─── */

function PromoCodeSection() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const { refreshTier } = useTier();
  // Anything this account was given for free is listed below, rather than only
  // quietly changing what works. Someone who redeemed a code months ago should
  // be able to see what they hold and when it runs out.
  const [perks, setPerks] = useState<{ label: string; detail: string }[]>([]);
  // Apple's rule 3.1.1: an iPhone app may not unlock features with its own
  // codes. Codes are entered on the website; what they gave still shows here.
  const [canEnterCode, setCanEnterCode] = useState(true);
  useEffect(() => { setCanEnterCode(!isNativeIOS()); }, []);

  const loadPerks = useCallback(async () => {
    try {
      const profile = await getProfile();
      if (!profile) { setPerks([]); return; }
      const { data } = await supabase
        .from("promo_redemptions")
        .select("*")
        .eq("user_id", profile.id);
      const active = (data ?? [])
        .map((r) => describeRedemption(r as Parameters<typeof describeRedemption>[0]))
        .filter((x): x is { label: string; detail: string } => x !== null);
      setPerks(active);
    } catch {
      // The table may not exist in every environment — an empty list is the
      // right answer, not an error message about promo plumbing.
      setPerks([]);
    }
  }, []);

  useEffect(() => { loadPerks(); }, [loadPerks]);

  const handleRedeem = async () => {
    if (!code.trim()) return;
    setStatus("loading");
    setMessage("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setStatus("error");
        setMessage("Please sign in first.");
        return;
      }

      const res = await fetch("/api/promo/redeem", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ code: code.trim() }),
      });

      const data = await res.json();

      if (data.success) {
        setStatus("success");
        setMessage(data.message || "Code redeemed!");
        setCode("");
        // Refresh tier in case it was upgraded, and show the new perk in the
        // list straight away rather than only after a reload.
        await refreshTier();
        await loadPerks();
      } else {
        setStatus("error");
        setMessage(data.error || "Invalid code.");
      }
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Try again.");
    }
  };

  if (!canEnterCode && perks.length === 0) return null;

  return (
    <div className="rounded-2xl bg-surface border border-foreground/15 p-5">
      <h2 className="text-xs uppercase tracking-widest text-muted mb-3">{canEnterCode ? "Promo Code" : "Extras"}</h2>
      {canEnterCode && <div className="flex gap-2">
        <input
          type="text"
          autoComplete="off"
          value={code}
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setStatus("idle"); setMessage(""); }}
          placeholder="Enter code"
          aria-label="Promo code"
          /* text-base, not text-sm: below 16px iOS zooms the page in on focus. */
          className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-background border border-foreground/15 text-foreground text-base placeholder:text-muted focus:outline-none focus:border-sage/50 tracking-wider font-mono"
          onKeyDown={(e) => e.key === "Enter" && handleRedeem()}
          disabled={status === "loading"}
        />
        <button
          onClick={handleRedeem}
          disabled={!code.trim() || status === "loading"}
          className="px-4 py-2.5 rounded-xl bg-ink text-cream text-sm font-semibold disabled:opacity-40 active:scale-[0.97] transition-all"
        >
          {status === "loading" ? "..." : "Apply"}
        </button>
      </div>}
      {message && (
        <p
          role={status === "success" ? "status" : "alert"}
          className="text-xs mt-2"
          style={{ color: status === "success" ? "var(--sage-bright)" : "var(--danger-text)" }}
        >
          {message}
        </p>
      )}

      {perks.length > 0 && (
        <div className="mt-4 pt-4 border-t border-foreground/10">
          <p className="text-[11px] uppercase tracking-widest text-muted mb-2">Active on your account</p>
          <ul className="space-y-2">
            {perks.map((perk, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3">
                <span className="text-secondary text-[12.5px]">{perk.label}</span>
                <span className="text-muted text-[11px] shrink-0">{perk.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ─── Theme / Appearance section ─── */

/* ─── AI features (Dolly) section ─── */

/**
 * Where "You can change your mind" on the consent screen actually leads.
 *
 * Off records a decline exactly as "Not now" does (declineAiConsent), and from
 * then on every AI route refuses on the server (lib/ai/consent.ts). On
 * re-shows the full consent screen rather than flipping a switch, so turning
 * it back on is the same informed yes as the first time — the person sees the
 * current list of what is sent before agreeing to it.
 */
function AiFeaturesSection() {
  const [state, setState] = useState<AiConsentState | "loading">("loading");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    readAiConsent().then((s) => { if (alive) setState(s); });
    return () => { alive = false; };
  }, []);

  const on = state === "granted";

  async function turnOff() {
    setBusy(true);
    setStatus(null);
    const ok = await declineAiConsent();
    setBusy(false);
    if (ok) {
      setState("declined");
      setStatus({ ok: true, text: "Switched off. Nothing more is sent." });
    } else {
      setStatus({ ok: false, text: "That didn't save — check your connection and try again." });
    }
  }

  return (
    <div className="rounded-2xl bg-surface border border-foreground/15 p-5">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h2 className="text-xs uppercase tracking-widest text-muted">AI features (Dolly)</h2>
        <ToggleSwitch
          checked={on}
          disabled={state === "loading" || busy}
          onChange={() => (on ? void turnOff() : setAsking(true))}
          label="AI features (Dolly)"
        />
      </div>
      <p className="text-[11px] text-muted leading-relaxed">
        {state === "loading"
          ? "Checking…"
          : on
            ? `On. Dolly and the other AI features — your daily horoscope, journal prompts, rituals and palmistry — send what they need to our AI provider, ${AI_PROVIDER_NAME}.`
            : `Off. Nothing is sent to ${AI_PROVIDER_NAME}, and Dolly stays switched off. Everything else in Mapped keeps working.`}
      </p>
      {status && (
        <p role="status" className="text-[11px] mt-2" style={{ color: status.ok ? "var(--sage-bright)" : "var(--danger-text)" }}>
          {status.text}
        </p>
      )}

      {asking && (
        <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "var(--background)" }}>
          <div className="flex justify-end px-4 pt-[max(env(safe-area-inset-top),12px)]">
            <button
              onClick={() => setAsking(false)}
              className="text-sm text-muted hover:text-foreground"
              style={{ minHeight: 44, minWidth: 44 }}
            >
              Close
            </button>
          </div>
          <AiConsentScreen
            onGranted={() => { setAsking(false); setState("granted"); setStatus({ ok: true, text: "Switched on." }); }}
            onDeclined={() => { setAsking(false); setState("declined"); }}
          />
        </div>
      )}
    </div>
  );
}

function ThemeSection() {
  const { mode, setMode, theme, autoWithoutLocation } = useTheme();

  return (
    <div className="rounded-2xl bg-surface border border-foreground/15 p-5">
      <h2 className="text-xs uppercase tracking-widest text-muted mb-3">Appearance</h2>
      <div className="flex gap-2">
        {([
          { value: "light" as const, label: "Day", desc: "Cream canvas", icon: "☀️" },
          { value: "dark" as const, label: "Night", desc: "Midnight canvas", icon: "🌙" },
          { value: "auto" as const, label: "Auto", desc: "Follows the sun", icon: "🌗" },
        ]).map((opt) => (
          <button
            key={opt.value}
            onClick={() => setMode(opt.value)}
            aria-pressed={mode === opt.value}
            className={`flex-1 flex flex-col items-center gap-1.5 py-4 rounded-xl text-sm font-medium transition-all border ${
              mode === opt.value
                ? "bg-terracotta/15 border-terracotta/40 text-terracotta"
                : "bg-background border-foreground/18 text-muted hover:border-foreground/20"
            }`}
            style={{ minHeight: 44 }}
          >
            <span className="text-lg">{opt.icon}</span>
            <span>{opt.label}</span>
            <span className="text-[10px] opacity-90">{opt.desc}</span>
          </button>
        ))}
      </div>

      {mode === "auto" ? (
        autoWithoutLocation ? (
          // Only reachable if the device will not report a timezone at all,
          // which is rare — but silently doing nothing would be worse.
          <p className="text-muted text-[10px] mt-2 leading-relaxed">
            Following your device appearance setting — this device isn&apos;t reporting
            a timezone, so there&apos;s no sunrise to follow.
          </p>
        ) : (
          <p className="text-muted text-[10px] mt-2 leading-relaxed">
            Light from sunrise to sunset wherever your device says you are, so it
            follows you when you travel. Currently {theme === "light" ? "day" : "night"}.
          </p>
        )
      ) : (
        <p className="text-muted text-[10px] mt-2">
          Changes how the entire app looks.
        </p>
      )}
    </div>
  );
}

/* ─── Oracle Deck section ─── */

function OracleDeckSection() {
  // The list is what the account OWNS, not the catalog. Every account gets one
  // oracle deck free, so a new user sees exactly one option here — the deck
  // they picked — and the list grows as they buy more. This is the only place
  // the choice is made; the home screen just reads it.
  const { decks, activeId, loading, choose } = useOracleAccess();

  return (
    <div className="rounded-2xl bg-surface border border-foreground/15 p-5">
      <h2 className="text-xs uppercase tracking-widest text-muted mb-1">Oracle Deck</h2>
      <p className="text-muted text-[11px] mb-3">
        The oracle deck used for your daily pull on the home screen.
      </p>

      {loading ? (
        <p className="text-muted text-[12px] py-2">Loading your decks…</p>
      ) : decks.length === 0 ? (
        <div>
          <p className="text-secondary text-[12.5px] leading-relaxed mb-3">
            You haven&rsquo;t picked an oracle deck yet — one is free with your account.
          </p>
          <Link
            href="/tarot?store=1"
            className="inline-flex items-center justify-center px-5 py-3 rounded-xl text-[13px] font-semibold bg-terracotta text-cream hover:bg-terracotta-light"
            style={{ minHeight: 44 }}
          >
            Choose your free deck
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {decks.map((deck) => (
              <button
                key={deck.id}
                onClick={() => choose(deck.id)}
                aria-pressed={activeId === deck.id}
                className={`flex-1 min-w-[45%] flex flex-col items-center gap-1 py-3 rounded-xl text-sm font-medium transition-all border ${
                  activeId === deck.id
                    ? "bg-terracotta/15 border-terracotta/40 text-terracotta"
                    : "bg-background border-foreground/18 text-muted hover:border-foreground/20"
                }`}
              >
                <span>{deck.name}</span>
                <span className="text-[10px] opacity-90">{deck.cardCount} cards</span>
              </button>
            ))}
          </div>
          {decks.length < ORACLE_DECKS.length && (
            <p className="text-muted text-[11px] mt-3">
              More decks appear here as you add them —{" "}
              <Link href="/tarot?store=1" className="underline" style={{ color: "var(--brass)" }}>
                visit the Deck Store
              </Link>
              .
            </p>
          )}
        </>
      )}
    </div>
  );
}

/* ─── Report a Bug section ─── */

function ReportBugSection() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-between py-3 text-left"
      >
        <div className="flex items-center gap-3">
          <span className="text-terracotta">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 2l1.5 2.5M16 2l-1.5 2.5" />
              <rect x="8" y="6" width="8" height="12" rx="4" />
              <path d="M8 11H4M16 11h4M8 15H4M16 15h4M9 18l-2 3M15 18l2 3M12 6V4" />
            </svg>
          </span>
          <span className="text-foreground text-sm" style={{ fontFamily: "var(--font-ui)" }}>
            Report a Bug
          </span>
        </div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
      <BugReportModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/* ─── About Our Sources section ─── */

function SourcesSection() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-2xl bg-surface border border-foreground/15 p-5">
      <button
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between"
        style={{ minHeight: 44 }}
      >
        <h2 className="text-xs uppercase tracking-widest text-muted">About Our Sources</h2>
        <svg
          width="14" height="14" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round"
          aria-hidden="true"
          className={`text-muted transition-transform ${expanded ? "rotate-180" : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {expanded && (
        <div className="mt-4 space-y-3 text-[12px] leading-[1.7] text-secondary">
          <p>
            Mapped synthesizes practices from many traditions: Hellenistic astrology (2nd century CE onward),
            Western magical practice, Hermetic Qabalah, traditional Western herbalism, color symbolism,
            crystal correspondences, and chakra theory.
          </p>
          <p>
            Some of these practices originate in closed traditions, including Hindu and Buddhist chakras,
            Indigenous American sage rituals, and African diasporic practices. We use these correspondences
            with respect for their origins and try to flag where attribution matters.
          </p>
          <p>
            We are not the keepers of any closed tradition. We are a Western synthesis. If you want to go
            deeper into any specific tradition, we encourage you to seek out teachers from within those traditions.
          </p>
          <div className="pt-2 border-t border-foreground/8 space-y-2 text-[11px] text-muted">
            <p>
              <strong className="text-muted">Chakras:</strong> The chakra framework Mapped uses is a Western
              synthesis of practices originating in Hindu and Buddhist tantric tradition.
            </p>
            <p>
              <strong className="text-muted">Sage:</strong> White sage is sacred to Indigenous communities in
              California (especially Chumash and Cahuilla peoples). Mapped recommends garden sage by default.
            </p>
            <p>
              <strong className="text-muted">Crystals:</strong> Crystals are mined globally, often in conditions
              that are environmentally or ethically concerning. Buy from sellers you trust.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Chart system (zodiac / ayanamsa / houses / nodes) ─── */

/** One row of equal-width choices. Tapping saves, so it is disabled while a save runs. */
function SystemChoice<T extends string>({ label, value, options, onPick, disabled, small }: {
  label?: string;
  value: T;
  options: { value: T; label: string; sub?: string }[];
  onPick: (v: T) => void;
  disabled: boolean;
  small?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      {label && <p className="text-xs text-muted">{label}</p>}
      <div className="flex gap-2" role="radiogroup" aria-label={label}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => { if (!active) onPick(opt.value); }}
              style={{ minHeight: 44 }}
              className={`flex-1 ${small ? "py-2 rounded-lg text-xs" : "py-2.5 rounded-xl text-sm"} font-medium transition-all border disabled:opacity-60
                ${active
                  ? "bg-terracotta/15 border-terracotta/40 text-terracotta"
                  : "bg-background border-foreground/18 text-muted hover:border-foreground/20"
                }`}
            >
              {opt.label}
              {opt.sub && <span className="block text-[10px] mt-0.5 opacity-90">{opt.sub}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Main account page ─── */

/** Email links already handed to Supabase on this page load, by token. */
const spentLinks: Record<string, ReturnType<typeof supabase.auth.verifyOtp>> = {};

function AccountPage() {
  useHashTarget();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode") === "signin" ? "signin" : "signup";
  const isResetMode = searchParams.get("reset") === "true";
  const emailChanged = searchParams.get("emailChanged") === "true";
  const authError = searchParams.get("authError") === "true";
  // What the email link brought back; "failed" also when its token is refused.
  const [linkResult, setLinkResult] = useState<AuthLinkResult>(() =>
    typeof window === "undefined" ? "ok" : readAuthLink(window.location.search, window.location.hash));
  const linkMessage = authLinkMessage(linkResult, isResetMode ? "reset" : "email");

  // User state
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // True from the moment Sign out is pressed until /welcome takes over. Without
  // it, clearing the email below re-rendered this page as its signed-out view
  // ("Create an account") for a moment before the redirect landed, so signing
  // out flickered a sign-up form (Taylor, Dec 17 2026).
  const [signingOut, setSigningOut] = useState(false);
  /** Journal entries that could not be sent before signing out; null until checked. */
  const [unsentCount, setUnsentCount] = useState<number | null>(null);
  const [unsentWhat, setUnsentWhat] = useState("");

  // Chart system preference. Saving it recalculates the user's chart and
  // connections (lib/chartSystemSync.ts), so it is authoritative everywhere.
  const [chartSystem, setChartSystem] = useState<ChartSystem>(() => chartSystemFromRow(null));
  const [systemFailed, setSystemFailed] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsStatus, setPrefsStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  // Auth form state
  const [mode, setMode] = useState<"signup" | "signin">(initialMode);
  const [formName, setFormName] = useState("");
  // Only checked, never saved (see SignupBirthDate).
  const [ownBirthDate, setOwnBirthDate] = useState("");
  const ageProblem = mode === "signup" ? signupAgeError(ownBirthDate) : null;
  const [formEmail, setFormEmail] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState(
    emailChanged && linkResult === "ok" ? "Your email has been updated." :
    authError ? "Something went wrong with that link. Try again." : ""
  );

  // Forgot password state
  const [showForgotPassword, setShowForgotPassword] = useState(isResetMode && linkResult !== "ok");
  const [resetEmail, setResetEmail] = useState("");
  const [resetSending, setResetSending] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState("");

  // Change password state (signed in)
  const [showChangePassword, setShowChangePassword] = useState(isResetMode && linkResult === "ok");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  // Which sign-in methods this account has. Google and Apple accounts have no
  // password, so "Password ••••••••  Change" was showing a password that did
  // not exist.
  const [socialProvider, setSocialProvider] = useState<string | null>(null);

  // Delete account state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const closeDelete = useCallback(() => { setShowDeleteConfirm(false); setDeleteError(null); }, []);
  const [deleting, setDeleting] = useState(false);
  /**
   * Whether there is a subscription that deleting the account will NOT stop.
   *
   * Read here rather than reached for from SubscriptionSection, which is a
   * sibling — the warning has to be in the dialog, and the dialog lives in
   * this component.
   */
  const [hasSubscription, setHasSubscription] = useState(false);
  /** "play_store" | "app_store" when a store plan is live; the server cannot cancel those. */
  const [storePlan, setStorePlan] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getProfile()
      .then((p) => {
        if (!alive) return;
        setHasSubscription(!!p?.stripe_subscription_id);
        setStorePlan(p?.store_tier === "mid" || p?.store_tier === "max" ? (p.store_platform ?? "app_store") : null);
      })
      .catch(() => { /* no warning is better than a wrong one */ });
    return () => { alive = false; };
  }, []);

  const [connectionError, setConnectionError] = useState(false);

  const loadUser = useCallback(async () => {
    try {
      // If we arrived via a recovery or email_change link, verify the token first
      const tokenHash = searchParams.get("token_hash");
      const type = searchParams.get("type");
      if (tokenHash && type) {
        // A laptop mounts this page twice while it settles on its layout, and a
        // link only works once. Both mounts share one answer.
        spentLinks[tokenHash] ??= supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as "recovery" | "email_change" | "signup" | "email",
        });
        const { error: linkProblem } = await spentLinks[tokenHash];
        if (linkProblem) {
          // Refused links used to pass for good ones: "Your email has been
          // updated" and "Set your new password" both showed anyway.
          setLinkResult("expired");
          setSuccessMessage("");
          if (type === "recovery") { setShowChangePassword(false); setShowForgotPassword(true); }
        }
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
        setEmail(session.user.email || null);
        {
          const chosen = chosenNameOf(session.user);
          if (chosen) setUserName(chosen);
          else {
            const { data: c } = await supabase.from("charts").select("name").eq("user_id", session.user.id)
              .order("created_at", { ascending: false }).limit(1).maybeSingle();
            setUserName(c?.name || null);
          }
        }
        {
          const providers: string[] =
            (session.user.app_metadata?.providers as string[] | undefined) ??
            (session.user.app_metadata?.provider ? [session.user.app_metadata.provider as string] : []);
          const social = providers.find((p) => p === "google" || p === "apple");
          const hasPassword = providers.includes("email") || session.user.user_metadata?.has_password === true;
          setSocialProvider(social && !hasPassword ? social : null);
        }
        try {
          setSystemFailed(false);
          const profile = await loadChartSystemPreference(session.user.id);
          // The chart row is what the user actually sees. People who picked
          // Vedic during onboarding may have a chart that says sidereal while
          // the profile still holds the tropical default — show the chart's
          // system and quietly bring the profile into line.
          const { data: chartRow } = await supabase
            .from("charts")
            .select("zodiac_system, ayanamsa")
            .eq("user_id", session.user.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          const fromProfile = chartSystemFromRow(profile);
          const fromChart = chartRow ? chartSystemFromRow(chartRow) : null;
          if (fromChart && (fromChart.zodiacSystem !== fromProfile.zodiacSystem
            || (fromChart.zodiacSystem === "sidereal" && fromChart.ayanamsa !== fromProfile.ayanamsa))) {
            const aligned = chartSystemFromRow({ ...profile, zodiac_system: fromChart.zodiacSystem, ayanamsa: fromChart.ayanamsa, house_system: null });
            setChartSystem(aligned);
            void saveChartSystemPreference(session.user.id, aligned);
          } else {
            setChartSystem(fromProfile);
          }
        } catch {
          // Couldn't read it. Showing the Western default as if it were their
          // choice let one tap on "Houses" turn a Vedic chart Western.
          setSystemFailed(true);
        }
      } else if (isResetMode) {
        // A reset link that signed nobody in (used twice, or opened in another
        // browser) leaves nothing to set a password on. Offer a fresh one.
        setLinkResult((r) => (r === "ok" ? "failed" : r));
        setShowForgotPassword(true);
      }
    } catch {
      setConnectionError(true);
    }
    setIsLoading(false);
  }, [searchParams]);

  useEffect(() => { loadUser(); }, [loadUser]);

  /* ─── Auth handlers ─── */

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (ageProblem) { setError(ageProblem); return; }
    setIsSubmitting(true);
    setError("");
    setSuccessMessage("");

    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: formEmail,
          password: formPassword,
          options: { data: { name: formName } },
        });

        if (signUpError) throw signUpError;

        if (data.user && data.session) {
          setUserId(data.user.id);
          setEmail(data.user.email || null);
          setUserName(formName);
          const stored = sessionStorage.getItem("chartResult");
          if (stored) {
            const chartData = JSON.parse(stored);
            const { saveChartIfNone } = await import("@/lib/saveChart");
            await saveChartIfNone(data.user.id, chartData);
            sessionStorage.removeItem("chartResult");
          }
        } else if (data.user && !data.session) {
          setSuccessMessage("Check your email to confirm your account, then sign in.");
          setMode("signin");
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: formEmail,
          password: formPassword,
        });

        if (signInError) throw signInError;

        if (data.user) {
          setUserId(data.user.id);
          setEmail(data.user.email || null);
          setUserName(chosenNameOf(data.user));
          const stored = sessionStorage.getItem("chartResult");
          if (stored) {
            const chartData = JSON.parse(stored);
            const { saveChartIfNone } = await import("@/lib/saveChart");
            await saveChartIfNone(data.user.id, chartData);
            sessionStorage.removeItem("chartResult");
          }
          router.push("/home");
          return;
        }
      }
    } catch (err) {
      if (err instanceof Error) {
        if (err.message.includes("Failed to fetch") || err.message.includes("NetworkError") || err.message.includes("fetch")) {
          setError("Can't reach the server. Check your connection and try again.");
        } else if (err.message.includes("already registered")) {
          setError("This email already has an account. Try signing in.");
        } else if (err.message.includes("Invalid login")) {
          setError("Wrong email or password.");
        } else if (err.message.includes("Password should be")) {
          setError("Password needs to be at least 6 characters.");
        } else {
          setError(err.message);
        }
      } else {
        setError("Something went wrong.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSocialLogin(provider: "google" | "apple") {
    if (ageProblem) { setError(ageProblem); return; }
    setError("");
    try {
      const { error } = await signInWithProvider(provider);
      if (error) throw error;
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Something went wrong with social login.");
      }
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setResetSending(true);
    setResetError("");

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/auth/verify?type=recovery`,
      });
      if (error) throw error;
      setResetSent(true);
    } catch (err) {
      if (err instanceof Error) {
        setResetError(err.message);
      } else {
        setResetError("Something went wrong.");
      }
    } finally {
      setResetSending(false);
    }
  }

  async function handleChangePassword() {
    setPasswordError("");
    if (newPassword.length < 6) {
      setPasswordError("Password needs to be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords don't match.");
      return;
    }

    setChangingPassword(true);
    try {
      // has_password: Supabase doesn't list a password added to a Google or
      // Apple account as a sign-in method, so remember it ourselves.
      const { error } = await supabase.auth.updateUser({ password: newPassword, data: { has_password: true } });
      if (!error) setSocialProvider(null);
      if (error) throw error;
      setPasswordSuccess(true);
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        setShowChangePassword(false);
        setPasswordSuccess(false);
        // Drop ?reset=true and its spent token. Left there, "Set your new
        // password below" came back two seconds after it had been set, and a
        // refresh said the link had expired.
        if (isResetMode) router.replace("/account");
      }, 2000);
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      setPasswordError(/different from the old/i.test(raw) ? "That’s your current password. Pick a new one." : friendlyAuthError(err));
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleUpdateName(newName: string): Promise<string | null> {
    try {
      // The name lives in two places. The profile goes first and is put back if
      // the other half fails, so "Saved" means both and an error means neither.
      if (userId) {
        const { error: profileError } = await supabase.from("profiles").update({ name: newName }).eq("id", userId);
        if (profileError) return "Couldn't save that. Check your connection and try again.";
        invalidateProfile();
      }
      const { error } = await supabase.auth.updateUser({
        // preferred_name survives Google/Apple rewriting `name` on sign-in.
        data: { name: newName, preferred_name: newName },
      });
      if (error) {
        if (userId) await supabase.from("profiles").update({ name: userName }).eq("id", userId);
        invalidateProfile();
        throw error;
      }
      setUserName(newName);
      return null;
    } catch (err) {
      return friendlyAuthError(err);
    }
  }

  async function handleUpdateEmail(newEmail: string): Promise<string | null> {
    try {
      const { error } = await supabase.auth.updateUser(
        { email: newEmail },
        { emailRedirectTo: `${window.location.origin}/auth/verify?type=email_change` }
      );
      if (error) throw error;
      // Supabase sends a confirmation email to the new address
      return null;
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      return /already/i.test(raw) ? "That email already has a Mapped account." : friendlyAuthError(err);
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    setDeleteError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not signed in");

      const res = await fetch("/api/account/delete", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || "Couldn't delete your account. Try again in a minute.");

      // Sign out locally and redirect.
      //
      // clearOnSignOut() as well as signOut(): deleting an account has to take
      // the device's copy with it. Sign-out already did this; deletion did
      // not, so someone who deleted their account left their journal, chart
      // and profile photo cached in this browser — the one outcome "delete
      // everything" most clearly promises against.
      await supabase.auth.signOut();
      clearOnSignOut();
      invalidateProfile();
      sessionStorage.clear();
      router.replace("/welcome");
    } catch (err) {
      setDeleting(false);
      const raw = err instanceof Error ? err.message : "";
      setDeleteError(/fetch|network|load failed/i.test(raw) || !raw
        ? "We couldn't reach Mapped just then. Check your connection and try again."
        : raw);
    }
  }

  async function saveChartSystem(next: ChartSystem) {
    if (!userId || savingPrefs) return;
    const previous = chartSystem;
    setChartSystem(next);
    setSavingPrefs(true);
    setPrefsStatus(null);
    try {
      const r = await applyChartSystem(userId, next);
      const people = r.connections ? ` and ${r.connections} ${r.connections === 1 ? "person" : "people"} on your map` : "";
      setPrefsStatus(r.failed
        ? { kind: "error", text: `Saved, but ${r.failed} chart${r.failed === 1 ? "" : "s"} couldn't be recalculated. Try again, or re-enter the birth details.` }
        : { kind: "ok", text: `Done — your chart${people} now use${r.charts + r.connections === 1 ? "s" : ""} ${chartSystemLabel(next)}.` });
    } catch (err) {
      console.error("Failed to save chart system:", err);
      setChartSystem(previous);
      setPrefsStatus({ kind: "error", text: "Couldn't save that. Check your connection and try again." });
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    // Signing out clears this device, so anything written while the account
    // couldn't be reached goes up first. If some still can't, say so and let
    // them choose: it used to be erased without a word.
    if (unsentCount === null && userId) {
      try {
        const [journal, done, rituals] = await Promise.all([
          import("@/lib/journal"), import("@/lib/completionSync"), import("@/lib/customRituals"),
        ]);
        await Promise.race([
          Promise.allSettled([journal.pullJournalEntries(userId), done.syncAllData(), rituals.syncCustomRituals()]),
          new Promise((r) => setTimeout(r, 8000)),
        ]);
        const entries = journal.unsentEntryCount();
        const readings = done.unsentReadingCount(userId);
        const left = entries + readings;
        if (left > 0) {
          setUnsentCount(left);
          setUnsentWhat([
            entries > 0 ? (entries === 1 ? "One journal entry" : `${entries} journal entries`) : "",
            readings > 0 ? (readings === 1 ? "one tarot reading" : `${readings} tarot readings`) : "",
          ].filter(Boolean).join(" and "));
          setSigningOut(false);
          return;
        }
      } catch { /* never keep someone signed in because of this */ }
    }
    // Before the session goes, hand back this device's push subscription.
    // push_subscriptions is unique per endpoint and keyed to a user, so leaving
    // it behind means this phone keeps receiving notifications written for the
    // account that just left it. Done first, because deleting the row needs the
    // session that is about to end.
    try {
      const { unsubscribeFromPush } = await import("@/lib/notifications");
      await unsubscribeFromPush();
    } catch { /* the sign-out matters more than the tidy-up */ }

    try { await supabase.auth.signOut(); } catch { /* clear local state anyway */ }
    // Everything cached for this account goes, keeping only the handful of
    // device-level preferences. This used to be an allowlist of about a dozen
    // known-personal keys, which meant every feature added afterwards was
    // silently left behind on the device — journal entries, the chart, the
    // profile photo and the numerology name among them. See lib/accountIsolation.
    clearOnSignOut();
    invalidateProfile();
    setEmail(null);
    setUserName(null);
    setUserId(null);
    // The app (installed, or phone-sized) lands on its sign-in screen; a laptop
    // browser lands on the website's front page (lib/signedOutLanding).
    // replace(), so Back can't return to a signed-in page that no longer has
    // anyone behind it.
    router.replace(signedOutLanding());
  }

  const inputClass = `w-full px-4 py-3.5 rounded-xl bg-surface border border-foreground/18
                      text-foreground placeholder:text-muted
                      focus:outline-none focus:border-terracotta/50 focus:ring-1 focus:ring-terracotta/25
                      text-base`;

  if (isLoading || signingOut) {
    return (
      <main className="acct-scope flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    );
  }

  return (
    <main className="acct-scope flex-1 flex flex-col px-6 py-8 max-w-lg lg:max-w-5xl mx-auto w-full">
      <button
        onClick={() => goBack("/home", (href) => router.push(href))}
        className="text-muted text-sm mb-8 self-start hover:text-foreground transition-colors"
        style={{ minHeight: 44, display: "inline-flex", alignItems: "center" }}
      >
        &larr; Back
      </button>

      <h1
        className="text-2xl text-foreground mb-6"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Account
      </h1>

      {connectionError && (
        <div className="rounded-2xl bg-terracotta/10 border border-terracotta/25 p-4 mb-5">
          <p className="text-terracotta text-sm font-medium mb-1">Can&apos;t reach the server</p>
          <p className="text-secondary text-xs leading-relaxed">
            Your account features need an internet connection. Check your Wi-Fi and try refreshing.
          </p>
        </div>
      )}

      {linkMessage && !isLoading && (
        <div role="status" className="rounded-2xl border p-4 mb-5" style={{ background: "var(--background-card)", borderColor: "var(--brass)" }}>
          <p className="text-foreground text-sm leading-relaxed">{linkMessage}</p>
        </div>
      )}

      {email ? (
        /* ═══════════════════════════════════════════
           ═══  SIGNED IN VIEW  ═══
           ═══════════════════════════════════════════ */
        // On a laptop the sections flow into two columns; each one stays whole.
        // Those columns don't stretch what's in them, so a bare button here needs w-full.
        <div className="flex flex-col gap-4 lg:block lg:columns-2 lg:gap-6 lg:[&>*]:mb-4 lg:[&>*]:break-inside-avoid">

          {/* Password reset banner */}
          {isResetMode && linkResult === "ok" && !passwordSuccess && (
            <div className="rounded-2xl bg-amber/10 border border-amber/25 p-4 mb-1 animate-in fade-in duration-300">
              <p className="text-amber text-sm font-medium">Set your new password below</p>
            </div>
          )}

          {/* ─── Tier preview: test accounts only (lib/tierPreview.ts) ─── */}
          <TierPreviewSection />

          {/* ─── Subscription Plan ─── */}
          <SubscriptionSection />

          {/* ─── Editable name ─── */}
          <EditableField
            label="Name"
            value={userName || ""}
            onSave={handleUpdateName}
            placeholder="Your name"
          />

          {/* ─── Editable email ─── */}
          <EditableField
            label="Email"
            value={email}
            onSave={handleUpdateEmail}
            type="email"
            autoComplete="email"
            placeholder="your@email.com"
            helpText="We'll send a confirmation link to your new email address."
            savedText="Check your email for a confirmation link. Your address changes once you open it."
          />

          {/* ─── Change password ─── */}
          <div className="rounded-2xl bg-surface border border-foreground/15 p-5">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-xs uppercase tracking-widest text-muted">Password</h2>
              {!showChangePassword && (
                <button
                  onClick={() => setShowChangePassword(true)}
                  className="-mr-3 -my-3.5 px-3 py-3.5 text-xs text-terracotta hover:text-terracotta transition-colors"
                >
                  {socialProvider ? "Add one" : "Change"}
                </button>
              )}
            </div>

            {showChangePassword ? (
              <div className="flex flex-col gap-3 mt-3 animate-in fade-in slide-in-from-top-2 duration-200">
                <PasswordInput
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (6+ characters)"
                  aria-label="New password"
                  autoFocus
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-foreground/18
                             text-foreground text-base placeholder:text-muted
                             focus:outline-none focus:border-terracotta/50 focus:ring-1 focus:ring-terracotta/25"
                />
                <PasswordInput
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  aria-label="Confirm new password"
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-foreground/18
                             text-foreground text-base placeholder:text-muted
                             focus:outline-none focus:border-terracotta/50 focus:ring-1 focus:ring-terracotta/25"
                  onKeyDown={(e) => { if (e.key === "Enter") handleChangePassword(); }}
                />
                {passwordError && <p role="alert" className="text-xs" style={{ color: "var(--danger-text)" }}>{passwordError}</p>}
                {passwordSuccess && (
                  <p role="status" className="text-xs animate-in fade-in duration-200" style={{ color: "var(--sage-bright)" }}>
                    Password updated!
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => { setShowChangePassword(false); setNewPassword(""); setConfirmPassword(""); setPasswordError(""); }}
                    disabled={changingPassword}
                    className="flex-1 py-2 rounded-xl border border-foreground/15 text-muted text-xs
                               hover:border-foreground/20 transition-all disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleChangePassword}
                    disabled={changingPassword || !newPassword}
                    className="flex-1 py-2 rounded-xl bg-terracotta text-cream text-xs font-medium
                               hover:bg-terracotta-light transition-all disabled:opacity-50"
                  >
                    {changingPassword ? "Updating..." : "Update password"}
                  </button>
                </div>
              </div>
            ) : (
              socialProvider ? (
                <p className="text-muted text-sm">
                  You sign in with {socialProvider === "apple" ? "Apple" : "Google"}, so there&rsquo;s no password on this account. Add one if you&rsquo;d also like to sign in with your email.
                </p>
              ) : (
                <p className="text-foreground text-sm">••••••••</p>
              )
            )}
          </div>

          {/* ─── Zodiac System Preference ─── */}
          {systemFailed ? (
            <CardPlaceholder title="Zodiac System" failed onRetry={() => { void loadUser(); }} />
          ) : (
          <div className="rounded-2xl bg-surface border border-foreground/15 p-5">
            <h2 className="text-xs uppercase tracking-widest text-muted mb-3">Zodiac System</h2>
            <div className="flex flex-col gap-4">
              <SystemChoice
                label="Zodiac system"
                value={chartSystem.zodiacSystem}
                disabled={savingPrefs}
                options={[
                  { value: "tropical", label: "Western", sub: "Tropical" },
                  { value: "sidereal", label: "Vedic", sub: "Sidereal" },
                ]}
                // Switching zodiac resets houses to that zodiac's convention
                // (whole sign for Vedic, Placidus for Western).
                onPick={(z) => saveChartSystem({ ...chartSystem, zodiacSystem: z, houseSystem: defaultHouseSystem(z) })}
              />

              {chartSystem.zodiacSystem === "sidereal" && (
                <>
                  <SystemChoice
                    small
                    label="Ayanamsa"
                    value={chartSystem.ayanamsa}
                    disabled={savingPrefs}
                    options={[
                      { value: "lahiri", label: "Lahiri" },
                      { value: "krishnamurti", label: "KP" },
                      { value: "raman", label: "Raman" },
                    ]}
                    onPick={(a) => saveChartSystem({ ...chartSystem, ayanamsa: a })}
                  />
                  <SystemChoice
                    small
                    label="Rahu & Ketu"
                    value={chartSystem.nodeType}
                    disabled={savingPrefs}
                    options={[
                      { value: "mean", label: "Mean node" },
                      { value: "true", label: "True node" },
                    ]}
                    onPick={(n) => saveChartSystem({ ...chartSystem, nodeType: n })}
                  />
                  <p className="text-[10px] text-muted -mt-2">
                    Most Vedic astrologers use Lahiri and the mean node. Choose based on your tradition.
                  </p>
                </>
              )}

              <SystemChoice
                small
                label="Houses"
                value={chartSystem.houseSystem}
                disabled={savingPrefs}
                options={[
                  { value: "whole_sign", label: "Whole sign" },
                  { value: "placidus", label: "Placidus" },
                ]}
                onPick={(h) => saveChartSystem({ ...chartSystem, houseSystem: h })}
              />
            </div>

            <p className="text-[10px] mt-3" aria-live="polite" style={{ color: prefsStatus?.kind === "error" ? "var(--terracotta)" : undefined }}>
              {savingPrefs ? "Recalculating your chart…" : prefsStatus?.text ?? ""}
            </p>
            <p className="text-muted text-[10px] mt-1">
              Changing this recalculates your chart and the people on your map. Your horoscope, transits and Dolly all use it.
            </p>
          </div>
          )}

          {/* ─── Birth Time ─── */}
          <BirthTimeSettingsSection />

          {/* ─── Ritual Tools ─── */}
          <RitualToolsSection />

          {/* ─── Location ─── */}
          {userId && <LocationSection userId={userId} />}

          {/* ─── Almanac Preferences ─── */}

          {/* ─── Oracle Deck ─── */}
          <OracleDeckSection />

          {/* ─── AI features (Dolly) ─── */}
          <AiFeaturesSection />

          {/* ─── Notifications ─── */}
          <NotificationSettingsSection />

          {/* ─── Appearance / Theme ─── */}
          <ThemeSection />

          {/* ─── About Our Sources ─── */}
          <SourcesSection />

          {/* ─── Promo Code ─── */}
          <PromoCodeSection />

          {/* ─── Report a Bug ─── */}
          <ReportBugSection />

          {unsentCount !== null && (
            <div role="alert" className="rounded-2xl p-4 mb-3" style={{ background: "var(--background-card)", border: "0.5px solid var(--border-card)", color: "var(--foreground)", fontSize: 14, lineHeight: 1.55 }}>
              {unsentWhat.charAt(0).toUpperCase() + unsentWhat.slice(1)} {unsentCount === 1 ? "has" : "have"} not reached your account yet. Signing out now erases {unsentCount === 1 ? "it" : "them"}. Check your connection and try again, or press Sign out once more to go ahead.
              <button onClick={() => { setUnsentCount(null); router.push("/journal"); }} className="block mt-2 min-h-[44px] font-semibold underline underline-offset-2">Open my journal</button>
            </div>
          )}
          {/* ─── Sign out ─── */}
          <button
            onClick={handleSignOut}
            className="w-full mt-4 py-3 rounded-full border border-foreground/18 text-muted
                       text-sm hover:border-foreground/20 hover:text-foreground transition-all"
          >
            Sign out
          </button>

          {/* ─── Your data ─── */}
          <div className="pt-2">
            {/* Above the export, because it answers the question the export
                raises: what does this thing actually know about me? */}
            <DollyMemorySection />
            <div className="mt-5">
              <DataExportButton />
            </div>
          </div>

          {/* ─── Delete account ─────────────────────────────────────────────
              Deliberately last, behind a rule and its own spacing, so it reads
              as the end of the page rather than another settings row. */}
          <div
            className="mt-6 pt-6"
            style={{ borderTop: "1px solid var(--border-card)" }}
          />
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="w-full py-3 rounded-full text-sm font-semibold transition-all"
            style={{
              color: "var(--danger-text)",
              // A real border, so the most consequential control on the screen
              // is not the faintest thing on it. It measured 1.79:1 as a 60%
              // tinted label — unreadable in daylight, and indistinguishable
              // from the routine "Sign out" row sitting 8px above it.
              border: "1px solid color-mix(in srgb, var(--danger-text) 45%, transparent)",
              minHeight: 44,
            }}
          >
            Delete account
          </button>

          {/* ─── Legal ─── */}
          <div className="flex items-center justify-center gap-4 pt-2">
            <a
              href="/privacy" target="_blank" rel="noopener noreferrer"
              className="text-muted hover:text-foreground text-[11px] transition-colors"
              style={{ minHeight: 44, display: "inline-flex", alignItems: "center" }}
            >
              Privacy Policy
            </a>
            <span className="text-muted/40 text-[11px]" aria-hidden="true">&middot;</span>
            <a
              href="/terms" target="_blank" rel="noopener noreferrer"
              className="text-muted hover:text-foreground text-[11px] transition-colors"
              style={{ minHeight: 44, display: "inline-flex", alignItems: "center" }}
            >
              Terms of Service
            </a>
          </div>

          {/* Error display */}
          {error && (
            <p className="text-xs text-center" style={{ color: "var(--danger-text)" }}>{error}</p>
          )}

          {/* Delete confirmation modal */}
          {showDeleteConfirm && (
            <ConfirmDialog
              title="Delete your account?"
              /*
                The subscription sentence is Guideline 5.1.1(v): deleting an
                account must not be mistaken for cancelling what you pay for.
                Which sentence depends on who takes the money — inside the app
                that is Apple, and only iPhone Settings can stop it, so saying
                "manage it here" would be telling somebody their billing had
                stopped when it had not. On the web it is Stripe, and the
                billing portal is ours.
              */
              /*
                Stripe plans are cancelled by /api/account/delete itself before
                anything is removed. A plan bought in the App Store or Google
                Play cannot be cancelled by anyone but its owner, in the store.
              */
              message={`This will permanently delete your account, your birth chart, journal entries, Dolly conversations, and all other data. This can't be undone.${
                storePlan
                  ? storePlan === "play_store"
                    ? " Your subscription is billed by Google Play and is not cancelled by this — cancel it in the Play Store → Payments & subscriptions → Subscriptions."
                    : " Your subscription is billed by the App Store and is not cancelled by this — cancel it in iPhone Settings → your name → Subscriptions."
                  : hasSubscription
                    ? " Your web subscription is cancelled along with your account, so you won't be charged again."
                    : ""
              }`}
              confirmLabel="Delete everything"
              confirmDestructive
              onConfirm={handleDeleteAccount}
              onCancel={closeDelete}
              isLoading={deleting}
              error={deleteError}
            />
          )}
        </div>
      ) : (
        /* ═══════════════════════════════════════════
           ═══  NOT SIGNED IN — AUTH FORMS  ═══
           ═══════════════════════════════════════════ */
        <div className="flex flex-col gap-6">

          {showForgotPassword ? (
            /* ─── Forgot password form ─── */
            <div className="rounded-2xl bg-surface border border-foreground/15 p-6 animate-in fade-in duration-200">
              <h3
                className="text-[19px] font-semibold tracking-[-0.01em] text-foreground mb-1"
              >
                Reset your password
              </h3>
              <p className="text-muted text-sm mb-5">
                Enter your email and we&apos;ll send you a link to reset your password.
              </p>

              {resetSent ? (
                <div className="text-center py-4">
                  <div className="w-12 h-12 rounded-full bg-sage/15 flex items-center justify-center mx-auto mb-3">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--sage)"
                         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                  </div>
                  <p className="text-foreground text-sm font-medium mb-1">Check your email</p>
                  <p className="text-muted text-xs mb-4">
                    We sent a reset link to <span className="text-secondary">{resetEmail}</span>.
                    Click the link in the email to set a new password.
                  </p>
                  <button
                    onClick={() => { setShowForgotPassword(false); setResetSent(false); setResetEmail(""); setMode("signin"); }}
                    className="text-terracotta text-sm hover:text-terracotta-light transition-colors"
                  >
                    Back to sign in
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} className="flex flex-col gap-3">
                  <input
                    type="email"
                    autoComplete="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="Email address"
                    aria-label="Email address"
                    required
                    autoFocus
                    className={inputClass}
                  />
                  {resetError && <p className="text-xs" style={{ color: "var(--danger-text)" }}>{resetError}</p>}
                  <button
                    type="submit"
                    disabled={resetSending}
                    className="w-full py-3.5 rounded-full bg-terracotta text-cream font-semibold text-sm
                               tracking-wide hover:bg-terracotta-light active:scale-[0.98]
                               transition-all duration-200 disabled:opacity-50 mt-1"
                  >
                    {resetSending ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="w-3.5 h-3.5 border-2 border-cream/30 border-t-cream rounded-full animate-spin" role="status" aria-label="Loading" />
                        Sending...
                      </span>
                    ) : "Send reset link"}
                  </button>
                </form>
              )}

              {!resetSent && (
                <p className="text-center text-muted text-xs mt-4">
                  <button
                    onClick={() => { setShowForgotPassword(false); setResetError(""); }}
                    className="text-terracotta hover:text-terracotta-light transition-colors"
                  >
                    Back to sign in
                  </button>
                </p>
              )}
            </div>
          ) : (
            /* ─── Sign up / Sign in form ─── */
            <div className="rounded-2xl bg-surface border border-foreground/15 p-6">
              <h3
                className="text-[19px] font-semibold tracking-[-0.01em] text-foreground mb-1"
              >
                {mode === "signup" ? "Create an account" : "Welcome back"}
              </h3>
              <p className="text-muted text-sm mb-5">
                {mode === "signup"
                  ? "Save your chart so it's always here when you come back."
                  : "Sign in to load your saved chart."}
              </p>

              {successMessage && (
                <p
                  role={authError ? "alert" : "status"}
                  className="text-sm mb-4 p-3 rounded-xl border"
                  style={authError
                    ? { color: "var(--danger-text)", background: "color-mix(in srgb, var(--danger-text) 10%, transparent)", borderColor: "color-mix(in srgb, var(--danger-text) 20%, transparent)" }
                    : { color: "var(--sage-bright)", background: "color-mix(in srgb, var(--sage-bright) 10%, transparent)", borderColor: "color-mix(in srgb, var(--sage-bright) 20%, transparent)" }}
                >
                  {successMessage}
                </p>
              )}

              {mode === "signup" && (
                <SignupBirthDate value={ownBirthDate} onChange={(v) => { setOwnBirthDate(v); setError(""); }} className={inputClass} />
              )}

              {/* ─── Social login buttons ─── */}
              {/* Apple sits beside Google because App Store guideline 4.8
                  requires Sign in with Apple wherever a third-party login is
                  offered, and this ships to iOS through Capacitor. The handler
                  already accepted "apple"; only the button was missing, so the
                  app would have failed review over markup that was three lines
                  short. Apple goes first, which is the platform convention on
                  iOS. */}
              {/* Not pressable until the birth date is fine: Google draws its own
                  button, so nothing here can check when it is pressed. */}
              <div inert={!!ageProblem} className={`flex flex-col gap-2.5 mb-5 transition-opacity ${ageProblem ? "opacity-40" : ""}`}>
                <button
                  onClick={() => handleSocialLogin("apple")}
                  className="w-full flex items-center justify-center gap-3 py-3 rounded-xl
                             bg-card border border-foreground/15 text-foreground text-sm font-medium
                             hover:bg-elevated active:scale-[0.98] transition-all duration-200"
                  style={{ minHeight: 44 }}
                >
                  <AppleIcon />
                  Continue with Apple
                </button>
                <GoogleSignInButton
                  onError={(err) => setError(err instanceof Error ? err.message : "Something went wrong with social login.")}
                  fallbackClassName="w-full flex items-center justify-center gap-3 py-3 rounded-xl bg-card border border-foreground/15 text-foreground text-sm font-medium hover:bg-elevated active:scale-[0.98] transition-all duration-200"
                />
              </div>

              {/* ─── Divider ─── */}
              <div className="flex items-center gap-3 mb-5">
                <div className="flex-1 h-px bg-foreground/10" />
                <span className="text-muted text-xs">or</span>
                <div className="flex-1 h-px bg-foreground/10" />
              </div>

              {/* ─── Email/password form ─── */}
              <form onSubmit={handleAuthSubmit} className="flex flex-col gap-3">
                {mode === "signup" && (
                  <input
                    type="text"
                    autoComplete="name"
                    value={formName}
                    maxLength={NAME_MAX}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Your name"
                    aria-label="Your name"
                    className={inputClass}
                  />
                )}

                <input
                  type="email"
                  autoComplete="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="Email"
                  aria-label="Email"
                  required
                  className={inputClass}
                />

                <PasswordInput
                  autoComplete="current-password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder="Password (6+ characters)"
                  aria-label="Password"
                  required
                  minLength={6}
                  className={inputClass}
                />

                {mode === "signin" && (
                  <button
                    type="button"
                    onClick={() => { setShowForgotPassword(true); setResetEmail(formEmail); setError(""); }}
                    className="text-xs text-terracotta hover:text-terracotta transition-colors self-end -mt-1"
                  >
                    Forgot password?
                  </button>
                )}

                {error && (
                  <p className="text-terracotta text-xs">{error}</p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-full bg-terracotta text-cream font-semibold text-sm
                             tracking-wide hover:bg-terracotta-light active:scale-[0.98]
                             transition-all duration-200 disabled:opacity-50 mt-1"
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-cream/30 border-t-cream rounded-full animate-spin" role="status" aria-label="Loading" />
                      {mode === "signup" ? "Creating account..." : "Signing in..."}
                    </span>
                  ) : mode === "signup" ? (
                    "Create account"
                  ) : (
                    "Sign in"
                  )}
                </button>
                {mode === "signup" && (
                  <p className="text-center text-secondary text-[11px] leading-relaxed mt-3">
                    By creating an account, you agree to our{" "}
                    <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-terracotta hover:text-terracotta-light transition-colors">Terms</a>{" "}
                    and{" "}
                    <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-terracotta hover:text-terracotta-light transition-colors">Privacy Policy</a>.
                  </p>
                )}
              </form>

              <p className="text-center text-muted text-xs mt-4">
                {mode === "signup" ? (
                  <>
                    Already have an account?{" "}
                    <button
                      onClick={() => { setMode("signin"); setError(""); setSuccessMessage(""); }}
                      className="text-terracotta hover:text-terracotta-light transition-colors"
                    >
                      Sign in
                    </button>
                  </>
                ) : (
                  <>
                    Need an account?{" "}
                    <button
                      onClick={() => { setMode("signup"); setError(""); setSuccessMessage(""); }}
                      className="text-terracotta hover:text-terracotta-light transition-colors"
                    >
                      Sign up
                    </button>
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
