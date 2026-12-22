"use client";

/**
 * AlmanacPageContent — redesigned daily almanac with new card-based layout.
 *
 * Sections: Header, Moon status bar, Today Is Good For, Skip Today,
 * Why These Picks (collapsible), Your Tracked Categories.
 */

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import {
  getTodaySky,
  getGoodForToday,
  getHoldOffToday,
  vocStillAhead,
  getActivityDetail,
  getCategoryDefinitions,
  readCategoryForDay,
  SCORE_EXPLAINER,
  getWeekData,
  getMonthData,
  type ActivityDetail,
  type ActivityFactor,
  type CategoryDefinition,
  type CategoryReading,
  type MonthData,
} from "@/lib/almanacData";
import { useAlmanacCategories } from "@/components/almanac/useAlmanacCategories";
import { getCelestialData, DEFAULT_COORDS } from "@/lib/celestialMechanics";
import { supabase } from "@/lib/supabase";
import {
  getCachedLocation,
  fetchUserLocation,
  estimateGardenZone,
  getCachedGarden,
  fetchGardenSettings,
  saveGardenSettings,
  type UserLocation,
} from "@/lib/userLocation";
import { getGardeningData, getPlantingCalendar, USDA_ZONES } from "@/lib/gardeningAlmanac";
import { getZoneFromZip } from "@/lib/zipToZone";
import { fetchSetting, saveSetting, clearSetting } from "@/lib/syncedSettings";
import { getSabianSymbolForDate } from "@/lib/sabianSymbols";
import HappeningNow from "@/components/almanac/HappeningNow";
import { getOnThisDay } from "@/lib/onThisDay";
// weatherLore removed — kept in celestialCalendar only
import { getFishingForecast, getUniversalBiteForecast, searchWaterBodies } from "@/lib/fishingForecast";
import { getBodyTiming } from "@/lib/bodyTiming";
import { getDailyEnergy, eventSpanDay, eventPrepDue } from "@/lib/celestialCalendar";

// ─── CONSTANTS ──────────────────────────────────────────────────────────────

const TRANSITS_KEY = "mapped:transits";

/** Decorative stars scattered behind the moon hero — [x%, y%, size, opacity]. */
const HERO_STARS: [number, number, number, number][] = [
  [12, 22, 1.6, 0.5], [28, 12, 2.1, 0.35], [48, 30, 1.4, 0.45], [68, 16, 1.9, 0.3],
  [82, 34, 2.2, 0.4], [90, 20, 1.5, 0.28], [20, 62, 1.7, 0.32], [40, 78, 1.3, 0.4],
  [72, 70, 2.0, 0.3], [88, 60, 1.6, 0.36],
];

// ─── HELPERS ────────────────────────────────────────────────────────────────

/** Convert a slug like "filming-tiktok-videos" to "Filming Tiktok Videos" */
function unslugify(slug: string): string {
  return slug
    .split("-")
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

// ─── INLINE SVG ICONS ───────────────────────────────────────────────────────

function CalendarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68 1.65 1.65 0 0 0 10 3.17V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function ChevronDownIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}


function StarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}

/**
 * Themed moon-phase disk. `illum` 0–100 lit fraction; `waning` = losing light.
 * Ported from the Almanac design's _phaseSvg — a lit crescent/gibbous over a
 * shadow disk, colored by the --moon-* CSS variables so it flips with the theme.
 */
function MoonPhaseGlyph({ illum, waning, size = 22 }: { illum: number; waning: boolean; size?: number }) {
  const k = Math.max(0, Math.min(1, illum / 100));
  let path: string | null = null;
  if (k > 0.015 && k < 0.985) {
    const rx = Math.abs(10 * (1 - 2 * k)).toFixed(2);
    if (!waning) {
      const sweep = k < 0.5 ? 1 : 0;
      path = `M11 1 A 10 10 0 0 1 11 21 A ${rx} 10 0 0 ${sweep} 11 1 Z`;
    } else {
      const sweep = k < 0.5 ? 0 : 1;
      path = `M11 1 A 10 10 0 0 0 11 21 A ${rx} 10 0 0 ${sweep} 11 1 Z`;
    }
  }
  return (
    <svg viewBox="0 0 22 22" width={size} height={size} style={{ display: "block", flex: "0 0 auto" }} aria-hidden="true">
      <circle cx="11" cy="11" r="10" fill="var(--moon-shadow)" />
      {k >= 0.985 && <circle cx="11" cy="11" r="10" fill="var(--moon-lit)" />}
      {path && <path d={path} fill="var(--moon-lit)" />}
      <circle cx="11" cy="11" r="10" fill="none" stroke="var(--moon-ring)" strokeWidth="0.6" />
    </svg>
  );
}

/** Map a moment accent tone to a themed CSS color var. */
function momentToneColor(tone: string): string {
  return tone === "brass" ? "var(--brass)" : tone === "go" ? "var(--sage)" : "var(--foreground-muted)";
}

/** Small line/phase glyph for the "mark your week" / "month's moments" event rows. */
function MomentIcon({ icon, color }: { icon: string; color: string }) {
  if (icon === "full") return <MoonPhaseGlyph illum={100} waning={false} size={18} />;
  if (icon === "new") return <MoonPhaseGlyph illum={0} waning={false} size={18} />;
  if (icon === "fq") return <MoonPhaseGlyph illum={50} waning={false} size={18} />;
  if (icon === "lq") return <MoonPhaseGlyph illum={50} waning={true} size={18} />;
  const paths: Record<string, string> = {
    enter: "M5 12h14M13 6l6 6-6 6",
    pause: "M10 4v16M14 4v16",
    heart: "M20.8 7.6a4.7 4.7 0 0 0-8.8-1.6A4.7 4.7 0 0 0 3.2 7.6c0 4.4 8.8 10 8.8 10s8.8-5.6 8.8-10z",
    moon: "M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z",
  };
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[icon] || paths.enter} />
    </svg>
  );
}

// ─── DETAIL VIEW ICONS ─────────────────────────────────────────────────────

function BackArrowIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  );
}

function BookmarkIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function FactorMoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function FactorPlanetIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
  );
}

function FactorRetrogradeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 14l-4 4 4 4" />
      <path d="M5 18h14a4 4 0 0 0 0-8H9" />
      <circle cx="9" cy="6" r="3" />
    </svg>
  );
}

function FactorVoidIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
    </svg>
  );
}

// ─── YOUR DAY ───────────────────────────────────────────────────────────────

/** Bar and chip colour by tier. "Quiet" is muted, not red: it is weather, not a warning. */
const TIER_ACCENT: Record<CategoryReading["tier"], string> = {
  favorable: "var(--sage)",
  mixed: "var(--brass)",
  quiet: "var(--foreground-muted)",
};
/** Chip text: sage pulled toward the foreground so it reads on both themes. */
const TIER_TEXT: Record<CategoryReading["tier"], string> = {
  favorable: "color-mix(in srgb, var(--sage) 62%, var(--foreground))",
  mixed: "var(--brass)",
  quiet: "var(--foreground-muted)",
};
/** Month tint by colorLevel (0 = quiet … 4 = favorable): one calm sage ramp. */
const MONTH_RAMP = [
  "color-mix(in srgb, var(--foreground) 3%, transparent)",
  "color-mix(in srgb, var(--sage) 9%, transparent)",
  "color-mix(in srgb, var(--sage) 18%, transparent)",
  "color-mix(in srgb, var(--sage) 30%, transparent)",
  "color-mix(in srgb, var(--sage) 44%, transparent)",
] as const;

/** A category reading in the detail sheet's shape. */
function readingAsDetail(r: CategoryReading): ActivityDetail {
  const icon = (k: CategoryReading["reasons"][number]["kind"]): ActivityFactor["icon"] =>
    k === "moon" || k === "phase" ? "moon" : k === "motion" ? "retrograde" : k === "void" ? "void" : "planet";
  const readAs = r.readAs && r.readAs !== "General" ? ` “${r.name}” is read like ${r.readAs}.` : "";
  return {
    activity: r.name,
    type: "good",
    score: r.score,
    word: r.word,
    scoreContext: `${SCORE_EXPLAINER}${readAs}`,
    factors: r.reasons.map((x) => ({ label: x.label, description: x.note, weight: x.weight, icon: icon(x.kind) })),
    bestWindow: r.bestWindow ? { start: r.bestWindow.start, end: r.bestWindow.end, reason: r.bestWindow.reason } : null,
    windowNote: r.windowNote,
    personalTransit: null,
    historyNote: null,
  };
}

function getFactorIcon(icon: ActivityFactor["icon"]) {
  switch (icon) {
    case "moon": return <FactorMoonIcon />;
    case "planet": return <FactorPlanetIcon />;
    case "retrograde": return <FactorRetrogradeIcon />;
    case "void": return <FactorVoidIcon />;
    default: return <FactorPlanetIcon />;
  }
}

// ─── ACTIVITY DETAIL VIEW ──────────────────────────────────────────────────

function ActivityDetailView({
  detail,
  transitData,
  skyLine,
  onClose,
  eyebrow,
  accent,
}: {
  detail: ActivityDetail;
  transitData: string | null;
  skyLine: string;
  onClose: () => void;
  /** Overrides for a "Your day" category reading. */
  eyebrow?: string;
  accent?: string;
}) {
  const isGood = detail.type === "good";
  const accentColor = accent ?? (isGood ? "var(--sage)" : "var(--hold)");

  // Parse transit data
  let personalTransitText: string | null = null;
  if (transitData) {
    try {
      const data = JSON.parse(transitData);
      if (data && typeof data === "object") {
        if (data.summary) personalTransitText = data.summary as string;
        else if (data.transits && Array.isArray(data.transits) && data.transits.length > 0) {
          personalTransitText = (data.transits[0].interpretation as string) || null;
        }
      }
    } catch {
      /* no-op */
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col justify-end"
      style={{ background: "var(--modal-overlay)" }}
      onClick={onClose}
    >
      <div
        className="max-w-lg lg:max-w-2xl mx-auto w-full px-5 pt-2.5 pb-8 flex flex-col gap-5 rounded-t-3xl"
        style={{
          background: "var(--background)",
          maxHeight: "90vh",
          overflowY: "auto",
          fontFamily: "'DM Sans', system-ui, -apple-system, sans-serif",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={detail.activity}
      >
        {/* Grab handle + close */}
        <div className="relative flex justify-center items-center pt-1 pb-1 min-h-[36px]">
          <button
            onClick={onClose}
            aria-label="Close"
            className="px-6 py-2 -my-2"
          >
            <div className="w-10 h-1 rounded-full" style={{ background: "var(--border)" }} />
          </button>
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute right-0 top-0 w-9 h-9 flex items-center justify-center rounded-full"
            style={{ color: "var(--foreground-muted)", background: "color-mix(in srgb, var(--foreground) 6%, transparent)" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Title */}
        <div>
          <p
            className="text-[10px] uppercase tracking-[0.18em] font-bold mb-1.5"
            style={{ color: accentColor }}
          >
            {eyebrow ?? (isGood ? "GOOD FOR TODAY" : "HOLD OFF ON")}
          </p>
          <h2
            className="text-[25px] leading-tight"
            style={{ fontFamily: "var(--font-serif)", color: "var(--foreground)" }}
          >
            {detail.activity}
          </h2>
        </div>

        {/* Score circle + lead why */}
        <div className="flex items-center gap-4">
          <div
            className="w-[68px] h-[68px] rounded-full flex flex-col items-center justify-center shrink-0"
            style={{
              background: `color-mix(in srgb, ${accentColor} 12%, var(--background-card))`,
              border: `1.5px solid color-mix(in srgb, ${accentColor} 32%, transparent)`,
            }}
          >
            <span
              className="text-[24px] font-bold leading-none tabular-nums"
              style={{ fontFamily: "var(--font-heading)", color: accentColor }}
            >
              {detail.score.toFixed(1)}
            </span>
            <span className="text-[9px] leading-none mt-0.5" style={{ color: "var(--foreground-muted)" }}>
              / 10
            </span>
            <span className="text-[9px] leading-none mt-1 font-bold uppercase" style={{ letterSpacing: "0.08em", color: accentColor }}>
              {detail.word}
            </span>
          </div>
          <p className="text-[14px] leading-relaxed flex-1" style={{ color: "var(--foreground-secondary)" }}>
            {detail.scoreContext}
          </p>
        </div>

        {/* The sky right now */}
        <div
          className="rounded-xl px-4 py-3.5"
          style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}
        >
          <p className="text-[10px] uppercase tracking-[0.18em] font-bold mb-1.5" style={{ color: "var(--foreground-muted)" }}>
            The Sky Right Now
            <InfoTip text="A snapshot of the Moon's phase and sign and the Sun's sign right now — the live sky these picks are timed to." />
          </p>
          <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>
            {skyLine}
          </p>
        </div>

        {/* Factors */}
        <section>
          <p
            className="text-[11px] uppercase tracking-[0.15em] font-bold mb-3"
            style={{ color: "var(--foreground-muted)" }}
          >
            {eyebrow ? "What The Sky Is Doing" : isGood ? "Why The Sky Agrees" : "Why To Skip"}
            <InfoTip text="The real configurations in today's sky behind this score — the planet's sign, the Moon's sign and phase, and exact aspects — and how much each one adds or takes away." />
          </p>
          <div className="flex flex-col gap-3">
            {detail.factors.map((factor, i) => (
              <div
                key={i}
                className="rounded-xl px-4 py-3.5"
                style={{
                  background: "var(--background-card)",
                  border: "1px solid var(--border-card)",
                }}
              >
                <div className="flex items-center gap-3">
                  <span style={{ color: factor.weight > 0 ? "var(--sage)" : factor.weight < 0 ? "var(--terracotta)" : "var(--foreground-on-card-faint)" }}>
                    {getFactorIcon(factor.icon)}
                  </span>
                  <span className="flex-1 text-[14px] font-semibold" style={{ color: "var(--foreground-on-card)" }}>
                    {factor.label}
                  </span>
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                    style={{
                      background: factor.weight > 0
                        ? "color-mix(in srgb, var(--sage) 12%, transparent)"
                        : factor.weight < 0
                        ? "color-mix(in srgb, var(--terracotta) 12%, transparent)"
                        : "color-mix(in srgb, var(--foreground) 6%, transparent)",
                      color: factor.weight > 0 ? "var(--sage)" : factor.weight < 0 ? "var(--terracotta)" : "var(--foreground-on-card-muted)",
                    }}
                  >
                    {factor.weight === 0 ? "Neutral" : `${factor.weight > 0 ? "Helps +" : "Hinders −"}${Math.abs(factor.weight).toFixed(1)}`}
                  </span>
                </div>
                <p className="text-[12px] leading-relaxed mt-2 ml-[30px]" style={{ color: "var(--foreground-on-card-muted)" }}>
                  {factor.description}
                </p>
                {factor.timing && (
                  <p className="text-[11px] mt-1 ml-[30px]" style={{ color: "var(--foreground-on-card-faint)" }}>
                    {factor.timing}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Best Window — computed from the day's aspects and the void Moon, or a note that nothing stands out */}
        {!detail.bestWindow && detail.windowNote && (
          <section>
            <p className="text-[11px] uppercase tracking-[0.15em] font-bold mb-3" style={{ color: "var(--foreground-muted)" }}>
              Best Window
            </p>
            <p className="text-[13px] leading-relaxed rounded-xl px-4 py-3.5" style={{ color: "var(--foreground-on-card-muted)", background: "var(--background-card)", border: "1px solid var(--border-card)" }}>
              {detail.windowNote}
            </p>
          </section>
        )}
        {detail.bestWindow && (
          <section>
            <p
              className="text-[11px] uppercase tracking-[0.15em] font-bold mb-3"
              style={{ color: "var(--foreground-muted)" }}
            >
              Best Window
              <InfoTip text="Computed: the hours leading up to the day's most supportive exact Moon aspect, within waking hours and outside any void-of-course stretch. Applying aspects are traditionally the stronger side." />
            </p>
            <div
              className="rounded-xl px-5 py-4 flex items-center gap-4"
              style={{
                background: "color-mix(in srgb, var(--sage) 8%, var(--background-card))",
                border: "1px solid color-mix(in srgb, var(--sage) 15%, transparent)",
              }}
            >
              <div className="flex-1">
                <p
                  className="text-[20px] font-bold"
                  style={{ fontFamily: "var(--font-display)", color: "var(--foreground-on-card)" }}
                >
                  {detail.bestWindow.start} – {detail.bestWindow.end}
                </p>
                <p className="text-[12px] mt-1" style={{ color: "var(--foreground-on-card-muted)" }}>
                  {detail.bestWindow.reason}
                </p>
              </div>
              <span style={{ color: "var(--foreground-on-card-faint)" }}>
                <BellIcon />
              </span>
            </div>
          </section>
        )}

        {/* For Your Chart Specifically — only when there is real transit data.
            (It used to fall back to "Moon hits your …-related houses today",
            which nothing computed.) */}
        {(personalTransitText || detail.personalTransit) && <section>
          <p
            className="text-[11px] uppercase tracking-[0.15em] font-bold mb-3"
            style={{ color: "var(--sage)" }}
          >
            For Your Chart Specifically
            <InfoTip text="How today's sky touches your own birth chart in particular — not just a general read." />
          </p>
          <div
            className="rounded-xl px-4 py-4"
            style={{
              background: "color-mix(in srgb, var(--sage) 6%, var(--background-card))",
              border: "1px solid color-mix(in srgb, var(--sage) 12%, transparent)",
            }}
          >
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5" style={{ color: "var(--sage)" }}>
                <StarIcon />
              </span>
              <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>
                {personalTransitText || detail.personalTransit}
              </p>
            </div>
          </div>
        </section>}

        {/* From Your History */}
        {detail.historyNote && (
          <section>
            <p
              className="text-[11px] uppercase tracking-[0.15em] font-bold mb-3"
              style={{ color: "var(--foreground-muted)" }}
            >
              From Your History
              <InfoTip text="Patterns pulled from your own tracked practice with this activity over time." />
            </p>
            <div
              className="rounded-xl px-4 py-3.5 flex items-start gap-3"
              style={{
                background: "var(--background-card)",
                border: "1px solid var(--border-card)",
              }}
            >
              <span className="mt-0.5" style={{ color: "var(--foreground-on-card-faint)" }}>
                <ClockIcon />
              </span>
              <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card-muted)" }}>
                {detail.historyNote}
              </p>
            </div>
          </section>
        )}

        {/* Got it */}
        <div className="mt-1">
          <button
            onClick={onClose}
            className="w-full rounded-full py-3.5 text-[14px] font-semibold active:scale-[0.99] transition-transform"
            style={{ background: "var(--brass)", color: "#1D1813" }}
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── COLLAPSIBLE DRAWER ─────────────────────────────────────────────────────

/** Small (i) icon that reveals an inline explainer on tap */
function InfoTip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  // Position the popover when opened
  useEffect(() => {
    if (!open || !btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const popW = 260;
    // Center below the button, clamped to viewport
    let left = r.left + r.width / 2 - popW / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - popW - 12));
    setPos({ top: r.bottom + 6, left });
  }, [open]);

  // Close on outside click or scroll
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (
        btnRef.current?.contains(e.target as Node) ||
        popRef.current?.contains(e.target as Node)
      ) return;
      setOpen(false);
    };
    const closeScroll = () => setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close as EventListener);
    window.addEventListener("scroll", closeScroll, true);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close as EventListener);
      window.removeEventListener("scroll", closeScroll, true);
    };
  }, [open]);

  return (
    <span className="inline-block align-middle ml-1">
      <button
        ref={btnRef}
        onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
        className="inline-flex items-center justify-center w-[15px] h-[15px] rounded-full"
        style={{
          background: open
            ? "color-mix(in srgb, var(--brass) 30%, transparent)"
            : "color-mix(in srgb, var(--foreground) 10%, transparent)",
          color: open ? "var(--brass)" : "var(--foreground-muted)",
          // Pinned rather than inherited. The size is set inline, so it never
          // matched a size class and picked up whatever face its ancestor had:
          // the same 8px "i" rendered in DM Sans, Le Jour Serif and Georgia in
          // three places on this one page. Le Jour Serif is all-caps, so its
          // version was not even a lowercase i.
          fontFamily: "var(--font-ui)",
          fontSize: "8px",
          fontWeight: 700,
          lineHeight: 1,
        }}
        aria-label="More info"
      >
        i
      </button>
      {open && pos && typeof document !== "undefined" && createPortal(
        <div
          ref={popRef}
          className="rounded-lg px-3.5 py-3 shadow-xl"
          style={{
            position: "fixed",
            top: pos.top,
            left: pos.left,
            width: 260,
            zIndex: 9999,
            background: "var(--background-card)",
            border: "1px solid var(--border-card)",
            boxShadow: "0 4px 24px rgba(0,0,0,0.15)",
          }}
        >
          <p
            className="text-[11px] leading-[1.65]"
            style={{
              color: "var(--foreground-muted)",
              fontWeight: 400,
              textTransform: "none",
              letterSpacing: "0",
              fontFamily: "Georgia, 'Times New Roman', serif",
              margin: 0,
            }}
          >
            {text}
          </p>
        </div>,
        document.body,
      )}
    </span>
  );
}

/**
 * A single "Explore the day" accordion row — an icon tile, a Bodoni Moda
 * title, a one-line subtitle, and expandable content. Designed to sit inside
 * the grouped Explore card (rows separated by hairlines), matching the design.
 */
function AlmanacDrawer({
  title,
  icon,
  preview,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  preview?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: "0.5px solid var(--border-card)" }}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-[14px] px-4 py-4 text-left"
        aria-expanded={open}
      >
        {icon && (
          <span
            className="shrink-0 flex items-center justify-center"
            style={{ width: 34, height: 34, borderRadius: 9, background: "color-mix(in srgb, var(--brass) 8%, var(--background-card))", border: "0.5px solid var(--border-card)", color: "var(--brass)" }}
          >
            {icon}
          </span>
        )}
        <div className="flex-1 min-w-0">
          <p style={{ fontFamily: "var(--font-serif)", fontSize: 17, lineHeight: 1.15, color: "var(--foreground-on-card)" }}>
            {title}
          </p>
          {preview && (
            <p className="text-[11px] mt-[1px] truncate" style={{ color: "var(--foreground-on-card-faint)" }}>
              {preview}
            </p>
          )}
        </div>
        <svg
          width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          className="shrink-0 transition-transform duration-200"
          style={{ color: "var(--brass)", transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      <div
        className="grid transition-all duration-200 ease-out"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-4 pt-1 pl-[52px]">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** SVG icons for the Explore rows, matching the design's line-art tiles. */
const ALMANAC_ICONS: Record<string, React.ReactNode> = {
  garden: (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M11 20A7 7 0 0 1 18 4h3v3a7 7 0 0 1-10 13z" /><path d="M8 21c0-5 3-9 8-12" /></svg>),
  water: (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0" /><path d="M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0" /></svg>),
  body: (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h4l2-6 4 12 2-6h4" /></svg>),
  visible: (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l2.2 6.6H21l-5.4 4 2 6.6L12 16.2 6.4 20.2l2-6.6L3 9.6h6.8z" /></svg>),
  history: (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h13a2 2 0 0 1 2 2v13H6a2 2 0 0 1-2-2z" /><path d="M8 9h7M8 13h5" /></svg>),
  upcoming: (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 9h18M8 3v4M16 3v4" /></svg>),
};

/** Always-visible section wrapper (no collapse) */
function AlmanacSection({
  title,
  icon,
  color,
  defaultOpen,
  children,
}: {
  title: string;
  icon?: string;
  color?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section>
      <p
        className="text-[10px] uppercase tracking-[0.15em] font-bold mb-2"
        style={{ color: color || "var(--foreground-muted)" }}
      >
        {icon && <span className="mr-1.5">{icon}</span>}{title}
      </p>
      {children}
    </section>
  );
}

// ─── COMPONENT ──────────────────────────────────────────────────────────────

export default function AlmanacPageContent() {
  const today = useMemo(() => new Date(), []);

  // ── User location (profile → birth chart fallback; DEFAULT_COORDS last) ───
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const uid = session?.user?.id;
        if (!uid || cancelled) return;
        setUserId(uid);
        const cached = getCachedLocation(uid);
        if (cached && !cancelled) setUserLocation(cached);
        const fresh = await fetchUserLocation(uid);
        if (fresh && !cancelled) setUserLocation(fresh);
      } catch {
        // signed out / offline — fall back to DEFAULT_COORDS
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const coords = useMemo(
    () => (userLocation ? { lat: userLocation.lat, lng: userLocation.lng } : DEFAULT_COORDS),
    [userLocation]
  );
  // Below the equator, month-keyed gardening data shifts by six months
  const isSouthernHemisphere = coords.lat < 0;

  // ── Data ──────────────────────────────────────────────────────────────────
  const sky = useMemo(() => getTodaySky(today, coords), [today, coords]);
  // Only while the quiet stretch is still running or still ahead today.
  const liveVoc = useMemo(() => vocStillAhead(sky.voidOfCourseMoon, new Date()), [sky]);
  const goodFor = useMemo(() => getGoodForToday(today), [today]);
  const holdOff = useMemo(() => getHoldOffToday(today), [today]);
  const celestial = useMemo(() => getCelestialData(today, coords.lat, coords.lng), [today, coords]);
  const [gardenZone, setGardenZone] = useState<string>(() => {
    if (typeof window === "undefined") return "8b";
    return localStorage.getItem("mapped:garden-zone") || "8b";
  });
  const gardening = useMemo(
    () => getGardeningData(today, sky.moonSign, sky.moonPhase.phase, gardenZone, isSouthernHemisphere),
    [today, sky.moonSign, sky.moonPhase.phase, gardenZone, isSouthernHemisphere]
  );

  // No explicit zone saved — estimate from the user's location once it loads
  useEffect(() => {
    if (!userLocation) return;
    try {
      if (!localStorage.getItem("mapped:garden-zone")) {
        setGardenZone(estimateGardenZone(userLocation.lat));
      }
    } catch {
      // localStorage unavailable — keep current zone
    }
  }, [userLocation]);
  const [gardenZip, setGardenZip] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("mapped:garden-zip") || "";
  });

  // Account-synced garden zip/zone: once we know the user, apply their saved
  // settings (cache-first, then the profile) so the calendar follows them
  // across devices. Account values win over the location-based estimate.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const cached = getCachedGarden(userId);
    if (cached) {
      if (cached.zone) setGardenZone(cached.zone);
      if (cached.zip) setGardenZip(cached.zip);
    }
    (async () => {
      const garden = await fetchGardenSettings(userId);
      if (garden && !cancelled) {
        if (garden.zone) setGardenZone(garden.zone);
        setGardenZip(garden.zip);
      }
    })();
    return () => { cancelled = true; };
  }, [userId]);
  const [fishingLocation, setFishingLocation] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("mapped:fishing-location") || "";
  });
  const [fishingSearch, setFishingSearch] = useState("");
  const [fishingSearchOpen, setFishingSearchOpen] = useState(false);

  // Account-synced fishing spot — apply the saved value once the user is known.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      const spot = await fetchSetting(userId, "fishing-location");
      if (spot != null && !cancelled) {
        setFishingLocation(spot);
        try { localStorage.setItem("mapped:fishing-location", spot); } catch { /* ignore */ }
      }
    })();
    return () => { cancelled = true; };
  }, [userId]);
  const plantingCal = useMemo(() => {
    const vocEnd = liveVoc?.end;
    return getPlantingCalendar(today, sky.moonSign, sky.moonPhase.phase, vocEnd, gardenZone, isSouthernHemisphere);
  }, [today, sky, liveVoc, gardenZone, isSouthernHemisphere]);
  const weekData = useMemo(() => getWeekData(today), [today]);
  const sabianSymbol = useMemo(() => getSabianSymbolForDate(today), [today]);
  const onThisDay = useMemo(() => getOnThisDay(today), [today]);
  // weatherLore drawer removed
  const fishingForecast = useMemo(() => getFishingForecast(today, fishingLocation || undefined), [today, fishingLocation]);
  // Moon-based bite data is pure astronomy — works anywhere, even without a US water body
  const universalBite = useMemo(() => getUniversalBiteForecast(today), [today]);
  const fishingBite = fishingForecast ?? universalBite;
  const dailyEnergy = useMemo(() => getDailyEnergy(today), [today]);
  // "Coming up": holidays already running over several nights first, so the
  // rough nights don't vanish the day they start, then what's ahead.
  const comingUp = useMemo(
    () => [
      ...dailyEnergy.currentEvents.filter((e) => e.category !== "moon" && !!e.endDate),
      ...dailyEnergy.upcomingEvents,
    ],
    [dailyEnergy],
  );
  const [bodyTimingDate, setBodyTimingDate] = useState<Date>(() => new Date());
  const bodyTiming = useMemo(() => getBodyTiming(bodyTimingDate), [bodyTimingDate]);

  // ── State ─────────────────────────────────────────────────────────────────
  const [viewMode, setViewMode] = useState<"day" | "week" | "month">("day");
  const [monthOffset, setMonthOffset] = useState(0); // 0 = current month
  const [monthCategoryFilter, setMonthCategoryFilter] = useState<string | null>(null);
  const [showTwilightDetail, setShowTwilightDetail] = useState(false);
  const [showMoonDetail, setShowMoonDetail] = useState(false);
  const [showGardeningTasks, setShowGardeningTasks] = useState(false);
  const [showZonePicker, setShowZonePicker] = useState(false);

  // ── Month data ───────────────────────���──────────────────────────────���─────
  const monthData = useMemo(() => {
    const d = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
    return getMonthData(d.getFullYear(), d.getMonth(), monthCategoryFilter || undefined);
  }, [today, monthOffset, monthCategoryFilter]);
  // Tracked categories: localStorage + the account setting (useAlmanacCategories).
  const { categories, customNames, add: handleAddCategory, remove: handleRemoveCategory, addCustom } = useAlmanacCategories();
  const [showCategoryLibrary, setShowCategoryLibrary] = useState(false);
  const [customCategoryInput, setCustomCategoryInput] = useState("");
  const [customCategoryNote, setCustomCategoryNote] = useState<string | null>(null);
  const [transitData, setTransitData] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<ActivityDetail | null>(null);
  const [selectedReading, setSelectedReading] = useState<CategoryReading | null>(null);
  const [expandedDomains, setExpandedDomains] = useState<Set<string>>(new Set());

  // Load transit data from sessionStorage
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(TRANSITS_KEY);
      if (stored) {
        setTransitData(stored);
      }
    } catch {
      /* no-op */
    }
  }, []);

  const handleAddCustomCategory = useCallback(() => {
    const note = addCustom(customCategoryInput);
    setCustomCategoryNote(note);
    setCustomCategoryInput("");
  }, [customCategoryInput, addCustom]);

  const toggleDomain = useCallback((domain: string) => {
    setExpandedDomains(prev => {
      const next = new Set(prev);
      if (next.has(domain)) next.delete(domain);
      else next.add(domain);
      return next;
    });
  }, []);

  // A filter for a category no longer tracked falls back to the whole day.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (monthCategoryFilter && !categories.includes(monthCategoryFilter)) setMonthCategoryFilter(null);
  }, [categories, monthCategoryFilter]);

  const handleOpenDetail = useCallback((activity: string, type: "good" | "skip") => {
    const detail = getActivityDetail(activity, type, today, sky.moonSign, sky);
    // Inject transit data if available
    if (transitData) {
      try {
        const data = JSON.parse(transitData);
        if (data && typeof data === "object") {
          if (data.summary) detail.personalTransit = data.summary as string;
          else if (data.transits && Array.isArray(data.transits) && data.transits.length > 0) {
            detail.personalTransit = (data.transits[0].interpretation as string) || null;
          }
        }
      } catch {
        /* no-op */
      }
    }
    setSelectedDetail(detail);
  }, [today, sky, transitData]);

  // ── Formatted values ──────────────────────────────────────────────────────
  // "New Moon in Scorpio", not "New Moon Moon in Scorpio" (the full and new labels already end in Moon).
  const skyLine = `${/Moon$/.test(sky.moonPhase.label) ? sky.moonPhase.label : `${sky.moonPhase.label} Moon`} in ${sky.moonSign} · ${Math.round(sky.moonPhase.illumination)}% · Sun in ${sky.sunSign}${liveVoc ? " · quiet Moon" : ""}`;
  const dayOfWeek = today.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
  const dateLabel = today.toLocaleDateString("en-US", { month: "long", day: "numeric" });
  const moonPhaseLabel = sky.moonPhase.label;
  const moonIllumination = sky.moonPhase.illumination;
  // Moon-phase artwork lives at /public root; a few phase keys map to different filenames.
  const moonImageSrc = `/moons/${(
    { new: "new-moon", full: "full-moon", "last-quarter": "third-quarter" } as Record<string, string>
  )[sky.moonPhase.phase] ?? sky.moonPhase.phase}.webp`;

  // Personal transit interpretation — always returns meaningful content
  const transitInterpretation = useMemo(() => {
    // Try parsing real transit data first
    if (transitData) {
      try {
        const data = JSON.parse(transitData);
        if (data && typeof data === "object") {
          if (data.summary) return data.summary as string;
          if (data.transits && Array.isArray(data.transits) && data.transits.length > 0) {
            const interp = data.transits[0].interpretation as string;
            if (interp) return interp;
          }
        }
      } catch {
        /* no-op */
      }
    }
    // Generate a meaningful fallback from the sky data we already have
    const element = sky.moonSignElement;
    const ruler = sky.planetaryRuler;
    const phase = sky.moonPhase;
    const isWaxing = phase.phase.startsWith("waxing") || phase.phase === "new" || phase.phase === "first-quarter";
    const elementDescriptions: Record<string, string> = {
      fire: "people move fast today, so trust your quick decisions",
      water: "feelings sit close to the surface today, so listen to yours, because they're telling you something useful",
      earth: "practical jobs go well today, so pick one you can actually finish",
      air: "conversations go further than usual today, so say what you've been meaning to say",
    };
    const phaseNote = isWaxing
      ? "The Moon is growing, which makes this a good stretch for starting things."
      : "The Moon is shrinking, which makes this a good stretch for finishing and clearing out.";
    // Capitalised: it starts a sentence after the full stop.
    const desc = elementDescriptions[element] || "nothing pulls hard in one direction today";
    return `The Moon is in ${sky.moonSign}, and today is ${ruler.planet}'s day. ${desc.charAt(0).toUpperCase()}${desc.slice(1)}. ${phaseNote}`;
  }, [transitData, sky]);

  // "Your day": one real-sky reading per tracked category (almanacCategories).
  const categoryReadings = useMemo(
    () => categories
      .map((id) => readCategoryForDay(id, today, { name: customNames[id] }))
      .filter((r) => r.scored),
    [categories, today, customNames]
  );
  const categoryName = useCallback((id: string) =>
    getCategoryDefinitions().find((d) => d.id === id)?.name || customNames[id] || unslugify(id), [customNames]);

  // Category library grouped by domain
  const categoryLibrary = useMemo(() => {
    const allDefs = getCategoryDefinitions();
    const domains = new Map<string, CategoryDefinition[]>();
    for (const def of allDefs) {
      if (def.isBase) continue; // base categories shown separately
      const existing = domains.get(def.domain) || [];
      existing.push(def);
      domains.set(def.domain, existing);
    }
    return domains;
  }, []);

  const baseCategoriesNotTracked = useMemo(() => {
    const allDefs = getCategoryDefinitions();
    return allDefs.filter(d => d.isBase && !categories.includes(d.id));
  }, [categories]);

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <main
      className="flex-1 flex flex-col"
      style={{ color: "var(--foreground)" }}
    >
      <div className="max-w-lg lg:max-w-5xl mx-auto w-full px-5 py-5 lg:pt-8 pb-4 flex flex-col gap-5">
        {/* ━━━ Header ━━━ */}
        <header className="pt-1">
          <p
            className="mb-0.5"
            style={{
              fontFamily: "var(--font-script)",
              fontSize: 30,
              lineHeight: 1,
              color: "var(--brass)",
            }}
          >
            {viewMode === "month"
              ? "This month"
              : viewMode === "week"
              ? "This week"
              : today.toLocaleDateString("en-US", { weekday: "long" })}
          </p>
          <h1
            style={{
              fontFamily: "var(--font-heading)",
              fontSize: 40,
              fontWeight: 400,
              letterSpacing: "0.04em",
              lineHeight: 1.02,
              color: "var(--foreground)",
            }}
          >
            {viewMode === "month"
              ? monthData.monthLabel.split(" ")[0].toUpperCase()
              : viewMode === "week"
              ? weekData.rangeLabel.toUpperCase()
              : dateLabel.toUpperCase()}
          </h1>
        </header>

        {/* Whatever the sky is in the middle of, for as long as it lasts.
            Independent of the home screen's banner, which can be dismissed —
            see components/almanac/HappeningNow. */}
        <HappeningNow />

        {/* ━━━ View Mode Tabs ━━━ */}
        <div
          className="flex rounded-lg overflow-hidden"
          style={{
            background: "color-mix(in srgb, var(--foreground) 6%, transparent)",
            border: "1px solid var(--border-card)",
          }}
        >
          {(["day", "week", "month"] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className="flex-1 py-2 text-[13px] font-semibold capitalize transition-colors"
              style={{
                background: viewMode === mode ? "var(--background-card)" : "transparent",
                color: viewMode === mode ? "var(--foreground)" : "var(--foreground-muted)",
                boxShadow: viewMode === mode ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              }}
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>

        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        {/* ━━━ WEEK VIEW ━━━ */}
        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        {viewMode === "week" && (
          <>
            {/* ── The Moon's week strip ── */}
            <div
              style={{
                borderRadius: 20,
                background: "var(--background-card)",
                border: "0.5px solid var(--border-card)",
                padding: "16px 12px 14px",
                boxShadow: "0 2px 14px rgba(0,0,0,0.08)",
              }}
            >
              <p
                style={{
                  fontFamily: "var(--font-ui)", fontSize: 9,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  fontWeight: 700,
                  color: "var(--foreground-muted)",
                  margin: "0 0 13px",
                  padding: "0 4px",
                }}
              >
                The Moon&rsquo;s week &middot; {weekData.reading.eyebrow}
              </p>
              <div style={{ display: "flex", alignItems: "stretch", gap: 2 }}>
                {weekData.days.map((wd, i) => (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 7,
                      padding: "11px 2px 12px",
                      borderRadius: 13,
                      background: wd.isToday
                        ? "color-mix(in srgb, var(--brass) 14%, transparent)"
                        : "transparent",
                      border: wd.isToday
                        ? "0.5px solid color-mix(in srgb, var(--brass) 38%, transparent)"
                        : "0.5px solid transparent",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--font-ui)", fontSize: 10,
                        fontWeight: 700,
                        letterSpacing: "0.04em",
                        color: wd.isToday ? "var(--brass)" : "var(--foreground-muted)",
                      }}
                    >
                      {wd.dayLabel.charAt(0)}
                    </span>
                    <MoonPhaseGlyph illum={wd.illumination} waning={wd.waning} size={30} />
                    <span
                      style={{
                        fontSize: 13,
                        lineHeight: 1,
                        color: wd.isToday ? "var(--brass)" : "var(--foreground-secondary)",
                      }}
                    >
                      {wd.signGlyph}
                    </span>
                    <span
                      style={{
                        fontFamily: "var(--font-ui)", fontSize: 9.5,
                        color: wd.isToday ? "var(--foreground)" : "var(--foreground-faint)",
                        fontWeight: wd.isToday ? 700 : 400,
                      }}
                    >
                      {wd.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Week reading (plum card) ── */}
            <div
              style={{
                position: "relative",
                overflow: "hidden",
                padding: 20,
                borderRadius: 20,
                background: "var(--plum)",
                border: "0.5px solid color-mix(in srgb, var(--brass) 18%, transparent)",
                boxShadow: "0 4px 22px rgba(0,0,0,0.14)",
              }}
            >
              <p
                style={{
                  fontFamily: "var(--font-ui)", fontSize: 9,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  fontWeight: 700,
                  color: "var(--brass-light)",
                  margin: "0 0 10px",
                }}
              >
                The week ahead
              </p>
              <p
                style={{
                  fontFamily: "var(--font-heading)",
                  fontSize: 21,
                  fontWeight: 400,
                  letterSpacing: "0.02em",
                  lineHeight: 1.25,
                  color: "var(--lib-on-plum)",
                  margin: "0 0 12px",
                }}
              >
                {weekData.reading.title}
              </p>
              <p
                style={{
                  fontSize: 13,
                  lineHeight: 1.65,
                  color: "color-mix(in srgb, var(--lib-on-plum) 82%, transparent)",
                  margin: 0,
                  textWrap: "pretty",
                }}
              >
                {weekData.reading.body}
              </p>
            </div>

            {/* ── Brightest day / go gently ── */}
            <div style={{ display: "flex", gap: 11 }}>
              <div
                style={{
                  flex: 1,
                  padding: "14px 15px",
                  borderRadius: 15,
                  background: "color-mix(in srgb, var(--sage) 9%, var(--background-card))",
                  border: "0.5px solid color-mix(in srgb, var(--sage) 20%, transparent)",
                }}
              >
                <p
                  style={{
                    fontFamily: "var(--font-ui)", fontSize: 9,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    fontWeight: 700,
                    color: "var(--sage)",
                    margin: "0 0 5px",
                  }}
                >
                  Brightest day
                </p>
                <p style={{ fontFamily: "'Bodoni Moda', Georgia, serif", fontSize: 17, color: "var(--foreground)", margin: 0 }}>
                  {weekData.brightest.label}
                </p>
                <p style={{ fontFamily: "var(--font-ui)", fontSize: 11, color: "var(--foreground-muted)", margin: "2px 0 0" }}>
                  {weekData.brightest.note}
                </p>
              </div>
              <div
                style={{
                  flex: 1,
                  padding: "14px 15px",
                  borderRadius: 15,
                  background: "color-mix(in srgb, var(--brass) 9%, var(--background-card))",
                  border: "0.5px solid color-mix(in srgb, var(--brass) 20%, transparent)",
                }}
              >
                <p
                  style={{
                    fontFamily: "var(--font-ui)", fontSize: 9,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    fontWeight: 700,
                    color: "var(--brass)",
                    margin: "0 0 5px",
                  }}
                >
                  Go gently
                </p>
                <p style={{ fontFamily: "'Bodoni Moda', Georgia, serif", fontSize: 17, color: "var(--foreground)", margin: 0 }}>
                  {weekData.gentle.label}
                </p>
                <p style={{ fontFamily: "var(--font-ui)", fontSize: 11, color: "var(--foreground-muted)", margin: "2px 0 0" }}>
                  {weekData.gentle.note}
                </p>
              </div>
            </div>

            {/* ── Mark your week ── */}
            {weekData.moments.length > 0 && (
              <>
                <h3
                  style={{
                    fontFamily: "var(--font-heading)",
                    fontSize: 21,
                    fontWeight: 400,
                    letterSpacing: "0.06em",
                    margin: "10px 0 0",
                    color: "var(--foreground)",
                  }}
                >
                  MARK YOUR WEEK
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {weekData.moments.map((ev, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 13,
                        padding: "13px 15px",
                        borderRadius: 15,
                        background: "var(--background-card)",
                        border: "0.5px solid var(--border-card)",
                      }}
                    >
                      <span
                        style={{
                          flex: "0 0 auto",
                          width: 38,
                          height: 38,
                          borderRadius: 11,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: `color-mix(in srgb, ${momentToneColor(ev.tone)} 12%, var(--background-card))`,
                          border: `0.5px solid color-mix(in srgb, ${momentToneColor(ev.tone)} 24%, transparent)`,
                        }}
                      >
                        <MomentIcon icon={ev.icon} color={momentToneColor(ev.tone)} />
                      </span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, color: "var(--foreground)" }}>
                          {ev.title}
                        </span>
                        <span
                          style={{
                            display: "block",
                            fontFamily: "var(--font-ui)", fontSize: 11.5,
                            lineHeight: 1.45,
                            marginTop: 2,
                            color: "var(--foreground-muted)",
                            textWrap: "pretty",
                          }}
                        >
                          {ev.desc}
                        </span>
                      </span>
                      <span style={{ flex: "0 0 auto", textAlign: "right" }}>
                        <span
                          style={{
                            display: "block",
                            fontFamily: "var(--font-ui)", fontSize: 9,
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                            fontWeight: 700,
                            color: "var(--foreground-faint)",
                          }}
                        >
                          {ev.day}
                        </span>
                        <span style={{ display: "block", fontFamily: "var(--font-ui)", fontSize: 12, fontWeight: 700, color: "var(--foreground-secondary)" }}>
                          {ev.date}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        {/* ━━━ MONTH VIEW ━━━ */}
        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        {viewMode === "month" && (
          <>
            {/* ── Month overview (plum "at a glance" card) ── */}
            <div
              style={{
                position: "relative",
                overflow: "hidden",
                padding: 20,
                borderRadius: 20,
                background: "var(--plum)",
                border: "0.5px solid color-mix(in srgb, var(--brass) 18%, transparent)",
                boxShadow: "0 4px 22px rgba(0,0,0,0.14)",
              }}
            >
              <p
                style={{
                  fontFamily: "var(--font-ui)", fontSize: 9,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  fontWeight: 700,
                  color: "var(--brass-light)",
                  margin: "0 0 10px",
                }}
              >
                {monthData.overview.eyebrow}
              </p>
              <p
                style={{
                  fontFamily: "var(--font-heading)",
                  fontSize: 21,
                  fontWeight: 400,
                  letterSpacing: "0.02em",
                  lineHeight: 1.25,
                  color: "var(--lib-on-plum)",
                  margin: "0 0 12px",
                }}
              >
                {monthData.overview.title}
              </p>
              <p
                style={{
                  fontSize: 13,
                  lineHeight: 1.65,
                  color: "color-mix(in srgb, var(--lib-on-plum) 82%, transparent)",
                  margin: "0 0 16px",
                  textWrap: "pretty",
                }}
              >
                {monthData.overview.body}
              </p>
              <div style={{ display: "flex", gap: 9 }}>
                {[
                  { label: "Full Moon", value: monthData.overview.fullMoon },
                  { label: "New Moon", value: monthData.overview.newMoon },
                  { label: monthCategoryFilter ? `Best for ${categoryName(monthCategoryFilter)}` : "Best window", value: monthData.overview.bestWindow },
                ].map((chip, i) => (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      textAlign: "center",
                      padding: "11px 6px",
                      borderRadius: 12,
                      background: "rgba(201,169,97,0.10)",
                      border: "0.5px solid rgba(201,169,97,0.2)",
                    }}
                  >
                    <p
                      style={{
                        fontFamily: "var(--font-ui)", fontSize: 8.5,
                        letterSpacing: "0.1em",
                        textTransform: "uppercase",
                        color: "color-mix(in srgb, var(--lib-on-plum) 62%, transparent)",
                        margin: "0 0 3px",
                      }}
                    >
                      {chip.label}
                    </p>
                    <p style={{ fontFamily: "'Bodoni Moda', Georgia, serif", fontSize: 15, color: "var(--lib-on-plum)", margin: 0 }}>
                      {chip.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Lunar calendar ── */}
            <div
              style={{
                padding: "16px 14px 18px",
                borderRadius: 20,
                background: "var(--background-card)",
                border: "0.5px solid var(--border-card)",
                boxShadow: "0 2px 14px rgba(0,0,0,0.08)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "0 2px 14px" }}>
                <p
                  style={{
                    fontFamily: "var(--font-ui)", fontSize: 9,
                    letterSpacing: "0.16em",
                    textTransform: "uppercase",
                    fontWeight: 700,
                    color: "var(--foreground-muted)",
                    margin: 0,
                  }}
                >
                  Lunar calendar
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    onClick={() => setMonthOffset((o) => o - 1)}
                    aria-label="Previous month"
                    style={{ color: "var(--foreground-muted)", fontSize: 16, lineHeight: 1, padding: "0 2px", background: "transparent", border: "none", cursor: "pointer" }}
                  >
                    ‹
                  </button>
                  <p style={{ fontFamily: "var(--font-ui)", fontSize: 15, letterSpacing: "0.05em", color: "var(--foreground-secondary)", margin: 0, minWidth: 96, textAlign: "center" }}>
                    {monthData.monthLabel.toUpperCase()}
                  </p>
                  <button
                    onClick={() => setMonthOffset((o) => o + 1)}
                    aria-label="Next month"
                    style={{ color: "var(--foreground-muted)", fontSize: 16, lineHeight: 1, padding: "0 2px", background: "transparent", border: "none", cursor: "pointer" }}
                  >
                    ›
                  </button>
                </div>
              </div>

              {/* Category filter: tint each day by how the sky reads for one tracked category */}
              {categoryReadings.length > 0 && (
                <div className="flex gap-1.5 overflow-x-auto pb-3 -mx-0.5 px-0.5" role="group" aria-label="Read the month for a category" style={{ scrollbarWidth: "none" }}>
                  {[{ id: null as string | null, name: "Phases" }, ...categoryReadings.map((r) => ({ id: r.id as string | null, name: r.name }))].map((chip) => {
                    const on = monthCategoryFilter === chip.id;
                    return (
                      <button
                        key={chip.id ?? "none"}
                        onClick={() => setMonthCategoryFilter(chip.id)}
                        aria-pressed={on}
                        className="shrink-0 rounded-full px-3 py-[5px] text-[11.5px] font-semibold"
                        style={{
                          fontFamily: "var(--font-ui)",
                          background: on ? "color-mix(in srgb, var(--brass) 18%, transparent)" : "color-mix(in srgb, var(--foreground) 5%, transparent)",
                          border: on ? "0.5px solid color-mix(in srgb, var(--brass) 50%, transparent)" : "0.5px solid var(--border-card)",
                          color: on ? "var(--foreground)" : "var(--foreground-muted)",
                        }}
                      >
                        {chip.name}
                      </button>
                    );
                  })}
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 1, marginBottom: 6 }}>
                {["S", "M", "T", "W", "T", "F", "S"].map((dl, i) => (
                  <span key={i} style={{ textAlign: "center", fontFamily: "var(--font-ui)", fontSize: 9, fontWeight: 700, letterSpacing: "0.04em", color: "var(--foreground-faint)" }}>
                    {dl}
                  </span>
                ))}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 3 }}>
                {monthData.weeks.flat().map((cell, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 3,
                      padding: "6px 2px",
                      borderRadius: 11,
                      minHeight: 50,
                      justifyContent: "center",
                      opacity: cell.isCurrentMonth ? 1 : 0.34,
                      background: monthCategoryFilter && cell.isCurrentMonth
                        ? MONTH_RAMP[cell.colorLevel]
                        : cell.isToday
                        ? "color-mix(in srgb, var(--brass) 16%, transparent)"
                        : cell.isKeyPhase && cell.isCurrentMonth
                        ? "color-mix(in srgb, var(--foreground) 4%, transparent)"
                        : "transparent",
                      border: cell.isToday
                        ? "0.5px solid color-mix(in srgb, var(--brass) 42%, transparent)"
                        : cell.isKeyPhase && cell.isCurrentMonth
                        ? "0.5px solid var(--border-card)"
                        : "0.5px solid transparent",
                    }}
                    title={monthCategoryFilter && cell.isCurrentMonth ? `${cell.score.toFixed(1)} for ${categoryName(monthCategoryFilter)}` : undefined}
                  >
                    {cell.isCurrentMonth && (
                      <MoonPhaseGlyph illum={cell.illumination} waning={cell.waning} size={cell.isToday ? 21 : 19} />
                    )}
                    <span
                      style={{
                        fontFamily: "var(--font-ui)", fontSize: 10,
                        lineHeight: 1,
                        color: cell.isToday
                          ? "var(--brass)"
                          : cell.isKeyPhase && cell.isCurrentMonth
                          ? "var(--foreground-secondary)"
                          : "var(--foreground-muted)",
                        fontWeight: cell.isToday || (cell.isKeyPhase && cell.isCurrentMonth) ? 700 : 400,
                      }}
                    >
                      {cell.dayNum}
                    </span>
                  </div>
                ))}
              </div>

              {/* legend */}
              <div style={{ display: "flex", justifyContent: "space-between", gap: 6, marginTop: 15, paddingTop: 14, borderTop: "0.5px solid var(--border-card)" }}>
                {[
                  { label: "New", illum: 0, waning: false },
                  { label: "First ¼", illum: 50, waning: false },
                  { label: "Full", illum: 100, waning: false },
                  { label: "Last ¼", illum: 50, waning: true },
                ].map((pl, i) => (
                  <span key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <MoonPhaseGlyph illum={pl.illum} waning={pl.waning} size={14} />
                    <span style={{ fontFamily: "var(--font-ui)", fontSize: 9.5, lineHeight: 1.1, color: "var(--foreground-muted)" }}>{pl.label}</span>
                  </span>
                ))}
              </div>
              {monthCategoryFilter && (
                <div className="mt-3 pt-3" style={{ borderTop: "0.5px solid var(--border-card)" }}>
                  <div className="flex items-center gap-2">
                    <span className="text-[9.5px]" style={{ fontFamily: "var(--font-ui)", color: "var(--foreground-muted)" }}>Quiet</span>
                    {[0, 1, 2, 3, 4].map((lvl) => (
                      <span key={lvl} className="rounded" style={{ width: 18, height: 10, background: MONTH_RAMP[lvl], border: "0.5px solid var(--border-card)" }} />
                    ))}
                    <span className="text-[9.5px]" style={{ fontFamily: "var(--font-ui)", color: "var(--foreground-muted)" }}>Favorable</span>
                  </div>
                  {monthData.peakDay.dateStr && (
                    <p className="text-[11.5px] mt-2" style={{ lineHeight: 1.5, color: "var(--foreground-muted)" }}>
                      Most favorable for {categoryName(monthCategoryFilter)}: <span style={{ color: "var(--foreground-secondary)", fontWeight: 600 }}>{monthData.peakDay.dateStr}</span> ({monthData.peakDay.score.toFixed(1)}) — {monthData.peakDay.reason}.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* ── Month's moments ── */}
            {monthData.moments.length > 0 && (
              <>
                <h3
                  style={{
                    fontFamily: "var(--font-heading)",
                    fontSize: 21,
                    fontWeight: 400,
                    letterSpacing: "0.06em",
                    margin: "10px 0 0",
                    color: "var(--foreground)",
                  }}
                >
                  {monthData.monthLabel.split(" ")[0].toUpperCase()}&rsquo;S MOMENTS
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {monthData.moments.map((ev, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 13,
                        padding: "13px 15px",
                        borderRadius: 15,
                        background: "var(--background-card)",
                        border: "0.5px solid var(--border-card)",
                      }}
                    >
                      <span
                        style={{
                          flex: "0 0 auto",
                          width: 38,
                          height: 38,
                          borderRadius: 11,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: `color-mix(in srgb, ${momentToneColor(ev.tone)} 12%, var(--background-card))`,
                          border: `0.5px solid color-mix(in srgb, ${momentToneColor(ev.tone)} 24%, transparent)`,
                        }}
                      >
                        <MomentIcon icon={ev.icon} color={momentToneColor(ev.tone)} />
                      </span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, color: "var(--foreground)" }}>
                          {ev.title}
                        </span>
                        <span
                          style={{
                            display: "block",
                            fontFamily: "var(--font-ui)", fontSize: 11.5,
                            lineHeight: 1.45,
                            marginTop: 2,
                            color: "var(--foreground-muted)",
                            textWrap: "pretty",
                          }}
                        >
                          {ev.desc}
                        </span>
                      </span>
                      <span style={{ flex: "0 0 auto", textAlign: "right" }}>
                        <span
                          style={{
                            display: "block",
                            fontFamily: "var(--font-ui)", fontSize: 9,
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                            fontWeight: 700,
                            color: "var(--foreground-faint)",
                          }}
                        >
                          {ev.day}
                        </span>
                        <span style={{ display: "block", fontFamily: "var(--font-ui)", fontSize: 12, fontWeight: 700, color: "var(--foreground-secondary)" }}>
                          {ev.date}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        {/* ━━━ DAY VIEW ━━━ */}
        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        {viewMode === "day" && <>

        {/* ════════════════════════════════════════════════════════════════════
            ALWAYS VISIBLE — the day's essential snapshot
           ════════════════════════════════════════════════════════════════════ */}

        {/* ━━━ MOON HERO — the day led by the Moon ━━━ */}
        <div
          className="relative overflow-hidden"
          style={{
            borderRadius: 22,
            padding: "26px 22px 22px",
            background: "var(--plum)",
            border: "0.5px solid rgba(201,169,97,0.28)",
          }}
        >
          {/* starfield */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {HERO_STARS.map(([x, y, s, o], i) => (
              <span key={i} className="absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, background: "#e8dfc4", opacity: o }} />
            ))}
          </div>

          <div className="relative flex items-center gap-[18px]">
            <div className="relative shrink-0" style={{ width: 98, height: 98 }}>
              <div className="absolute rounded-full" style={{ inset: -12, background: "radial-gradient(circle, rgba(232,223,196,0.22), transparent 68%)" }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={moonImageSrc}
                alt={`${moonPhaseLabel} moon`}
                className="relative"
                style={{ width: 98, height: 98, objectFit: "contain", filter: "drop-shadow(0 4px 14px rgba(0,0,0,0.4))" }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] uppercase font-bold mb-[5px]" style={{ letterSpacing: "0.18em", color: "#d8c285" }}>
                {moonPhaseLabel} · {moonIllumination}%
              </p>
              <h2 className="mb-2" style={{ fontFamily: "'Bodoni Moda', serif", fontSize: 23, fontWeight: 500, lineHeight: 1.15, color: "#f3ecd8" }}>
                The Moon in {sky.moonSign}
              </h2>
              <p className="text-[13px] m-0" style={{ lineHeight: 1.5, color: "#cdc1a8", textWrap: "pretty" }}>
                {transitInterpretation}
              </p>
            </div>
          </div>

          <div className="relative flex mt-5 pt-4" style={{ borderTop: "0.5px solid rgba(201,169,97,0.2)" }}>
            <div className="flex-1 text-center">
              <p className="text-[9px] uppercase mb-[3px]" style={{ letterSpacing: "0.12em", color: "#a89a7e" }}>Sunrise</p>
              <p className="m-0 tabular-nums" style={{ fontFamily: "'Bodoni Moda', serif", fontSize: 16, color: "#f3ecd8" }}>{celestial.sunrise}</p>
            </div>
            <div style={{ width: "0.5px", background: "rgba(201,169,97,0.2)" }} />
            <div className="flex-1 text-center">
              <p className="text-[9px] uppercase mb-[3px]" style={{ letterSpacing: "0.12em", color: "#a89a7e" }}>Sunset</p>
              <p className="m-0 tabular-nums" style={{ fontFamily: "'Bodoni Moda', serif", fontSize: 16, color: "#f3ecd8" }}>{celestial.sunset}</p>
            </div>
            <div style={{ width: "0.5px", background: "rgba(201,169,97,0.2)" }} />
            <div className="flex-1 text-center">
              <p className="text-[9px] uppercase mb-[3px]" style={{ letterSpacing: "0.12em", color: "#a89a7e" }}>Daylight</p>
              <p className="m-0 tabular-nums" style={{ fontFamily: "'Bodoni Moda', serif", fontSize: 16, color: "#f3ecd8" }}>
                {Math.floor(celestial.dayLengthMinutes / 60)}h {Math.round(celestial.dayLengthMinutes % 60)}m
              </p>
            </div>
          </div>
        </div>

        {/* ━━━ V/C NOTE ━━━ */}
        {liveVoc && (
          <div
            className="flex items-center gap-[9px] px-[14px] py-[9px]"
            style={{
              borderRadius: 11,
              background: "color-mix(in srgb, var(--oxblood-light) 10%, transparent)",
              border: "0.5px solid color-mix(in srgb, var(--oxblood-light) 24%, transparent)",
            }}
          >
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 shrink-0"
              style={{ letterSpacing: "0.05em", borderRadius: 5, background: "color-mix(in srgb, var(--brass) 18%, transparent)", color: "var(--brass)" }}
            >
              Quiet Moon
            </span>
            <span className="text-[11.5px]" style={{ lineHeight: 1.4, color: "var(--foreground-muted)" }}>
              {liveVoc.summary.replace(/^Moon void of course/, "The Moon goes quiet")}. It&rsquo;s a quiet stretch before the Moon moves into {liveVoc.nextSign}: good for routine, and better to save fresh starts until after.
              <InfoTip text="Void-of-Course Moon: from the Moon's last exact major aspect (conjunction, sextile, square, trine or opposition to any planet, Sun through Pluto) until it enters the next sign. Tradition treats it as a pause, associated with routine more than fresh starts." />
            </span>
          </div>
        )}

        {/* On a laptop the day reads in two columns; on a phone the two
            columns stack in the same order as before. */}
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start">
        <div className="flex flex-col gap-5">
        {/* ━━━ DEGREE IMAGE — today's image (written for Mapped; not the Sabian set) ━━━ */}
        <div
          className="px-[22px] py-[22px]"
          style={{ borderRadius: 18, background: "var(--background-card)", border: "0.5px solid var(--border-card)" }}
        >
          <p className="text-[10px] uppercase font-bold mb-3" style={{ letterSpacing: "0.14em", color: "var(--brass)" }}>
            {sabianSymbol.sign} {sabianSymbol.degree}&deg; · Today&apos;s image
            <InfoTip text="An image for today's Sun degree, written for Mapped. The idea of an image for each of the zodiac's 360 degrees comes from the Sabian Symbols tradition; these images are our own. Think of it as a daily reflection based on where the Sun actually is." />
          </p>
          <p
            className="text-[19px] mb-3"
            style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", lineHeight: 1.4, color: "var(--foreground-on-card)" }}
          >
            &ldquo;{sabianSymbol.symbol}&rdquo;
          </p>
          <p className="text-[12.5px]" style={{ lineHeight: 1.6, color: "var(--foreground-on-card-muted)" }}>
            {sabianSymbol.keynote}
          </p>
        </div>

        {/* ━━━ GOOD FOR TODAY ━━━ (on a card: on the bare background it was hard to read, Taylor, Dec 16 2026) */}
        <div className="almanac-list-card" style={{ borderRadius: 18, background: "var(--background-card)", border: "0.5px solid var(--border-card)", padding: "18px 18px 8px" }}>
          <h3 style={{ fontFamily: "var(--font-heading)", fontSize: 21, fontWeight: 400, letterSpacing: "0.06em", margin: 0, color: "var(--foreground-on-card)" }}>
            Good for today
            <InfoTip text="Activities the current Moon sign and phase support today. Tap any line for the full why, the best window, and how it hits your chart." />
          </h3>
          <p className="text-[13px]" style={{ lineHeight: 1.5, color: "var(--foreground-on-card-muted)", margin: "4px 0 6px" }}>
            Timed to the Moon&apos;s sign and phase. Tap any line for why.
          </p>
          <div>
            {goodFor.activities.slice(0, 5).map((item, i) => (
              <button
                key={i}
                onClick={() => handleOpenDetail(item.activity, "good")}
                className="flex items-center gap-[13px] w-full text-left px-1 py-[13px]"
                style={{ background: "transparent", border: "none", borderBottom: "0.5px solid var(--border-card)" }}
              >
                <span className="shrink-0 rounded-full" style={{ width: 7, height: 7, background: "var(--sage)", boxShadow: "0 0 0 4px color-mix(in srgb, var(--sage) 18%, transparent)" }} />
                <span className="flex-1 min-w-0 text-[16px]" style={{ color: "var(--foreground-on-card)" }}>{item.activity}</span>
                <span className="text-[13px] shrink-0" style={{ color: "var(--foreground-on-card-muted)" }}>→</span>
              </button>
            ))}
          </div>
        </div>

        {/* ━━━ HOLD OFF ON ━━━ */}
        <div className="almanac-list-card" style={{ borderRadius: 18, background: "var(--background-card)", border: "0.5px solid var(--border-card)", padding: "18px 18px 8px" }}>
          <h3 className="mb-1.5" style={{ fontFamily: "var(--font-heading)", fontSize: 21, fontWeight: 400, letterSpacing: "0.06em", margin: "0 0 6px", color: "var(--foreground-on-card)" }}>
            Hold off on
            <InfoTip text="Activities the sky discourages today — better to wait. Tap any line to see why." />
          </h3>
          <div>
            {holdOff.items.slice(0, 3).map((item, i) => (
              <button
                key={i}
                onClick={() => handleOpenDetail(item.activity, "skip")}
                className="flex items-center gap-[13px] w-full text-left px-1 py-[13px]"
                style={{ background: "transparent", border: "none", borderBottom: "0.5px solid var(--border-card)" }}
              >
                <span className="shrink-0 rounded-full" style={{ width: 7, height: 7, background: "var(--hold)", boxShadow: "0 0 0 4px color-mix(in srgb, var(--hold) 18%, transparent)" }} />
                <span className="flex-1 min-w-0 text-[16px]" style={{ color: "var(--foreground-on-card)" }}>{item.activity}</span>
                <span className="text-[13px] shrink-0" style={{ color: "var(--foreground-on-card-muted)" }}>→</span>
              </button>
            ))}
          </div>
        </div>

        </div>
        <div className="flex flex-col gap-5">
        {/* ━━━ YOUR DAY — the categories this person tracks, read from the real sky ━━━ */}
        <section aria-labelledby="your-day-heading" className="almanac-list-card" style={{ borderRadius: 18, background: "var(--background-card)", border: "0.5px solid var(--border-card)", padding: "18px 18px 8px" }}>
          <div className="flex items-baseline justify-between gap-3">
            <h3 id="your-day-heading" style={{ fontFamily: "var(--font-heading)", fontSize: 21, fontWeight: 400, letterSpacing: "0.06em", margin: 0, color: "var(--foreground-on-card)" }}>
              Your day
              <InfoTip text="Each score starts at 5 and adds what is really in today's sky for that kind of thing: the sign and dignity of its planet (Venus for love, Mercury for communication, Mars for the body), retrogrades, the Moon's sign and phase, the void-of-course Moon, and the exact aspects of the day. Tap a line to see the configurations behind it." />
            </h3>
            <button
              onClick={() => setShowCategoryLibrary(true)}
              className="text-[12px] font-semibold shrink-0 px-1 py-1"
              style={{ color: "var(--brass)", background: "transparent", border: "none" }}
            >
              Edit
            </button>
          </div>
          <p className="text-[13px]" style={{ lineHeight: 1.5, color: "var(--foreground-on-card-muted)", margin: "4px 0 6px" }}>
            {SCORE_EXPLAINER}
          </p>
          {categoryReadings.length === 0 ? (
            <button
              onClick={() => setShowCategoryLibrary(true)}
              className="w-full rounded-xl px-4 py-4 text-left text-[13px]"
              style={{ background: "var(--background-card)", border: "1px dashed var(--border-card)", color: "var(--foreground-on-card-muted)" }}
            >
              You aren&apos;t tracking any categories. Add a few — love, rest, creativity — to see how the sky reads for them each day.
            </button>
          ) : (
            <div>
              {categoryReadings.map((r) => {
                const accent = TIER_ACCENT[r.tier];
                const top = r.headline;
                return (
                  <button
                    key={r.id}
                    onClick={() => setSelectedReading(r)}
                    className="flex items-center gap-3 w-full text-left px-1 py-[12px]"
                    style={{ background: "transparent", border: "none", borderBottom: "0.5px solid var(--border-card)" }}
                    aria-label={`${r.name}: ${r.word}, ${r.score.toFixed(1)} out of 10. ${top?.label ?? ""}`}
                  >
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="text-[16px]" style={{ color: "var(--foreground-on-card)" }}>{r.name}</span>
                        <span
                          className="text-[9.5px] font-bold uppercase px-1.5 py-[2px] rounded"
                          style={{ letterSpacing: "0.07em", color: TIER_TEXT[r.tier], background: `color-mix(in srgb, ${accent} 14%, transparent)` }}
                        >
                          {r.word}
                        </span>
                      </span>
                      {top && (
                        <span className="block text-[13px] truncate mt-[3px]" style={{ color: "var(--foreground-on-card-muted)" }}>
                          {top.label}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 flex items-center gap-2" aria-hidden="true">
                      <span className="block rounded-full overflow-hidden" style={{ width: 52, height: 5, background: "color-mix(in srgb, var(--foreground) 11%, transparent)" }}>
                        <span className="block h-full rounded-full" style={{ width: `${r.score * 10}%`, background: accent }} />
                      </span>
                      <span className="text-[13px] tabular-nums text-right" style={{ width: 26, fontFamily: "var(--font-ui)", color: "var(--foreground-on-card)" }}>
                        {r.score.toFixed(1)}
                      </span>
                    </span>
                    <span className="text-[13px] shrink-0" style={{ color: "var(--foreground-on-card-muted)" }} aria-hidden="true">→</span>
                  </button>
                );
              })}
            </div>
          )}
          <button
            onClick={() => setShowCategoryLibrary(true)}
            className="mt-3 text-[12.5px] font-semibold px-1"
            style={{ color: "var(--brass)", background: "transparent", border: "none" }}
          >
            + Add or remove categories
          </button>
        </section>

        {/* ════════════════════════════════════════════════════════════════════
            DRAWERS — tap-to-expand, grouped by theme
           ════════════════════════════════════════════════════════════════════ */}

        {/* Divider */}
        <div className="flex items-center gap-3 py-1">
          <span className="text-[11px] uppercase tracking-[0.2em] font-bold" style={{ color: "var(--foreground-secondary)" }}>
            Explore the day
          </span>
          <div className="flex-1 h-px" style={{ background: "var(--border-card)" }} />
        </div>

        {/* ── Explore the day — one grouped accordion card ── */}
        <div className="overflow-hidden" style={{ borderRadius: 18, background: "var(--background-card)", border: "0.5px solid var(--border-card)", boxShadow: "0 2px 14px rgba(0,0,0,0.08)" }}>

        {/* Planting Calendar */}
        <AlmanacDrawer
          title="In the garden"
          icon={ALMANAC_ICONS.garden}
          preview={`${plantingCal.todayVerdict.crop} · Score ${plantingCal.todayVerdict.score}/10`}
        >
          {/* Location + zone — one clean row; tap to correct the zone.
              A div (not a button) so the InfoTip's own button can live inside
              it without nesting <button> in <button>. */}
          <div
            role="button"
            tabIndex={0}
            aria-expanded={showZonePicker}
            onClick={() => setShowZonePicker((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setShowZonePicker((v) => !v);
              }
            }}
            className="w-full rounded-xl px-4 py-3 flex items-center gap-3 text-left cursor-pointer"
            style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}
          >
            <span style={{ color: "var(--terracotta)" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="2.5" />
              </svg>
            </span>
            <span className="flex-1 min-w-0 truncate text-[14px] font-semibold" style={{ color: "var(--foreground-on-card)" }}>
              {gardenZip.length === 5 && getZoneFromZip(gardenZip)
                ? `ZIP ${gardenZip}`
                : userLocation
                  ? userLocation.label.split(",").slice(0, 2).join(", ").trim()
                  : `Zone ${gardenZone} garden`}
            </span>
            <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: "color-mix(in srgb, var(--sage) 14%, transparent)", color: "var(--sage)" }}>
              Zone {gardenZone}
            </span>
            <InfoTip text="Your USDA Hardiness Zone sets your frost dates and what's plantable now. We estimate it from your location — tap the row to set it exactly with your zip code." />
          </div>
          {showZonePicker && (
            <div className="mt-2 rounded-xl px-4 py-3" style={{ background: "color-mix(in srgb, var(--foreground) 4%, transparent)", border: "1px solid var(--border-card)" }}>
              <label className="block text-[10px] uppercase tracking-[0.12em] font-bold mb-2" style={{ color: "var(--sage)" }}>
                Enter your zip code
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={5}
                placeholder="e.g. 97201"
                value={gardenZip}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 5);
                  setGardenZip(val);
                  try { localStorage.setItem("mapped:garden-zip", val); } catch { /* ignore */ }
                  if (val.length === 5) {
                    const zone = getZoneFromZip(val);
                    if (zone) {
                      setGardenZone(zone);
                      try { localStorage.setItem("mapped:garden-zone", zone); } catch { /* ignore */ }
                      if (userId) saveGardenSettings(userId, { zip: val, zone });
                      setShowZonePicker(false);
                    } else if (userId) {
                      saveGardenSettings(userId, { zip: val });
                    }
                  }
                }}
                className="w-full rounded-lg px-3 py-2.5 text-[15px] tabular-nums"
                style={{
                  background: "var(--background)",
                  border: "1px solid var(--border-card)",
                  color: "var(--foreground)",
                  outline: "none",
                }}
                aria-label="Zip code for garden zone"
              />
              {gardenZip.length === 5 && !getZoneFromZip(gardenZip) && (
                <>
                  <p className="text-[10px] mt-2 mb-1.5" style={{ color: "var(--terracotta)" }}>
                    We couldn&apos;t match that zip — pick your zone below.
                  </p>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" style={{ scrollbarWidth: "none" }}>
                    {USDA_ZONES.map((z) => (
                      <button
                        key={z.zone}
                        onClick={() => {
                          setGardenZone(z.zone);
                          try { localStorage.setItem("mapped:garden-zone", z.zone); } catch { /* ignore */ }
                          if (userId) saveGardenSettings(userId, { zone: z.zone });
                          setShowZonePicker(false);
                        }}
                        className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-medium active:scale-[0.96]"
                        style={{
                          background: z.zone === gardenZone ? "var(--sage)" : "color-mix(in srgb, var(--foreground) 6%, transparent)",
                          color: z.zone === gardenZone ? "var(--background)" : "var(--foreground-muted)",
                        }}
                      >
                        {z.zone}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Zone info bar */}
          <div
            className="rounded-xl px-4 py-3 mt-2 flex items-center justify-between"
            style={{
              background: "color-mix(in srgb, var(--sage) 10%, var(--background-card))",
              border: "1px solid color-mix(in srgb, var(--sage) 20%, transparent)",
            }}
          >
            <div className="min-w-0 pr-3">
              <p className="text-[9px] uppercase tracking-[0.15em] font-bold" style={{ color: "var(--sage)" }}>
                Frost calendar
              </p>
              <p className="text-[13px] font-semibold truncate" style={{ color: "var(--foreground)" }}>
                Zone {plantingCal.zone}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px]" style={{ color: "var(--foreground-muted)" }}>
                Last frost: {plantingCal.lastFrost}
              </p>
              <p className="text-[10px]" style={{ color: "var(--foreground-muted)" }}>
                First frost: {plantingCal.firstFrost}
              </p>
            </div>
          </div>

          {/* Today's verdict */}
          <div
            className="rounded-xl px-4 py-4 mt-3"
            style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}
          >
            <div className="flex items-center gap-3.5">
              <div
                className="w-[58px] h-[58px] rounded-full flex flex-col items-center justify-center shrink-0"
                style={{
                  background: "color-mix(in srgb, var(--sage) 14%, var(--background-card))",
                  border: "1px solid color-mix(in srgb, var(--sage) 30%, transparent)",
                }}
              >
                <span className="text-[23px] font-bold leading-none tabular-nums" style={{ fontFamily: "var(--font-heading)", color: "var(--sage)" }}>
                  {plantingCal.todayVerdict.score}
                </span>
                <span className="text-[9px] leading-none mt-0.5" style={{ color: "var(--foreground-muted)" }}>/ 10</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-bold" style={{ color: "var(--foreground-on-card)" }}>
                  {plantingCal.todayVerdict.crop}
                </p>
                <p className="text-[12px] mt-0.5" style={{ color: "var(--foreground-on-card-muted)" }}>
                  Zone {plantingCal.zone} · {plantingCal.todayVerdict.moonSign} ({plantingCal.todayVerdict.moonElement} sign)
                </p>
              </div>
              <InfoTip text="Planting score from the Moon's sign fertility and phase. 7+ is great for planting, 4–6 is moderate, below 4 is better for weeding, pruning, and rest." />
            </div>
            <div className="mt-3 pt-3" style={{ borderTop: "1px solid var(--border-card)" }}>
              <p className="text-[9px] uppercase tracking-[0.12em] font-bold mb-1" style={{ color: "var(--sage)" }}>
                Best For
              </p>
              <p className="text-[12px] leading-relaxed" style={{ color: "var(--foreground-on-card-muted)" }}>
                {plantingCal.todayVerdict.bestFor}
              </p>
            </div>
            {plantingCal.todayVerdict.vocNote && (
              <p className="text-[10px] mt-2 italic" style={{ color: "var(--amber)" }}>
                {plantingCal.todayVerdict.vocNote}
              </p>
            )}
          </div>

          {/* The Four Quarters */}
          <div className="mt-4">
            <p className="text-[11px] uppercase tracking-[0.15em] font-bold mb-1" style={{ color: "var(--foreground-muted)" }}>
              The Four Quarters
            </p>
            <p className="text-[10px] leading-relaxed mb-3" style={{ color: "var(--foreground-muted)", opacity: 0.7 }}>
              The lunar month divides into four quarters. Each favors different types of planting based on whether energy is rising (above-ground crops) or falling (roots).
            </p>
            <div className="grid grid-cols-2 gap-2">
              {plantingCal.quarters.map((q) => (
                <div
                  key={q.quarter}
                  className="rounded-lg px-3 py-3 relative"
                  style={{
                    background: q.isCurrent
                      ? "color-mix(in srgb, var(--sage) 12%, var(--background-card))"
                      : "var(--background-card)",
                    border: q.isCurrent
                      ? "1px solid color-mix(in srgb, var(--sage) 25%, transparent)"
                      : "1px solid var(--border-card)",
                  }}
                >
                  {q.isCurrent && (
                    <span
                      className="absolute top-2 right-2 text-[8px] font-bold uppercase tracking-wider"
                      style={{ color: "#2d5a27" }}
                    >
                      NOW
                    </span>
                  )}
                  <p className="text-[12px] mb-0.5" style={{ color: "var(--foreground-on-card-faint)" }}>
                    {q.quarter === 1 ? "🌑" : q.quarter === 2 ? "🌓" : q.quarter === 3 ? "🌕" : "🌗"} Q{q.quarter}
                  </p>
                  <p className="text-[12px] font-bold" style={{ color: "var(--foreground-on-card)" }}>
                    {q.cropType}
                  </p>
                  <p className="text-[10px] mt-1 leading-snug" style={{ color: "var(--foreground-on-card-muted)" }}>
                    {q.description}
                  </p>
                  <p className="text-[10px] mt-1 italic" style={{ color: "var(--foreground-on-card-faint)" }}>
                    {q.examples}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Best Days This Week */}
          <div className="mt-4">
            <p className="text-[11px] uppercase tracking-[0.15em] font-bold mb-2" style={{ color: "var(--foreground-muted)" }}>
              Best Days This Week
            </p>
            {/* Legend — matches day tile colors exactly */}
            <div className="flex items-center gap-4 mb-3 pl-7">
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md" style={{ background: "#4a6e2e" }} />
                <span className="text-[9px]" style={{ color: "var(--foreground-muted)" }}>Plant</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md" style={{ background: "#8aab6e" }} />
                <span className="text-[9px]" style={{ color: "var(--foreground-muted)" }}>OK</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md" style={{ background: "#d5d0c5" }} />
                <span className="text-[9px]" style={{ color: "var(--foreground-muted)" }}>Skip</span>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              {plantingCal.cropCategories.map((cat, ci) => (
                <div key={ci}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold w-5 h-5 rounded flex items-center justify-center" style={{ background: "color-mix(in srgb, var(--sage) 12%, transparent)", color: "var(--sage)" }}>
                        {cat.icon}
                      </span>
                      <span className="text-[12px] font-semibold" style={{ color: "var(--foreground)" }}>{cat.name}</span>
                    </div>
                    <span className="text-[10px]" style={{ color: "var(--foreground-muted)" }}>{cat.examples}</span>
                  </div>
                  {cat.seasonalNote ? (
                    <p className="text-[11px] italic pl-7" style={{ color: "var(--terracotta)" }}>
                      {cat.seasonalNote}
                    </p>
                  ) : (
                    <div className="flex gap-1 pl-7">
                      {cat.bestDays.map((day, di) => {
                        // 3 visual tiers: plant (dark green), ok (light green), skip (beige)
                        const isPlant = day.rating === "best" || day.rating === "good";
                        const isSkip = day.rating === "skip" || day.rating === "poor";
                        const bg = isPlant ? (day.rating === "best" ? "#4a6e2e" : "#8aab6e")
                          : isSkip ? "#d5d0c5"
                          : "#c4c0b5"; // ok
                        const fg = isPlant ? "#ffffff"
                          : "#7a756a";
                        return (
                          <span
                            key={di}
                            className="w-7 h-7 rounded-md flex items-center justify-center text-[10px] font-bold"
                            style={{ background: bg, color: fg }}
                          >
                            {day.dayNum}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Plant Now in Zone 8a */}
          <div className="mt-4">
            <p className="text-[11px] uppercase tracking-[0.15em] font-bold mb-3" style={{ color: "var(--foreground-muted)" }}>
              Plant Now in Zone {plantingCal.zone}
            </p>
            <div
              className="rounded-xl px-4 py-4"
              style={{
                background: "color-mix(in srgb, var(--brass) 6%, var(--background-card))",
                border: "1px solid color-mix(in srgb, var(--brass) 15%, transparent)",
              }}
            >
              <div className="mb-2">
                <span className="text-[11px] font-bold" style={{ color: "var(--foreground-on-card)" }}>Direct sow: </span>
                <span className="text-[11px]" style={{ color: "var(--foreground-on-card-muted)" }}>
                  {plantingCal.plantNow.directSow.join(", ")}
                </span>
              </div>
              <div className="mb-2">
                <span className="text-[11px] font-bold" style={{ color: "var(--foreground-on-card)" }}>Transplant: </span>
                <span className="text-[11px]" style={{ color: "var(--foreground-on-card-muted)" }}>
                  {plantingCal.plantNow.transplant.join(", ")}
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold" style={{ color: "var(--foreground-on-card)" }}>Start indoors for fall: </span>
                <span className="text-[11px]" style={{ color: "var(--foreground-on-card-muted)" }}>
                  {plantingCal.plantNow.startIndoors.join(", ")}
                </span>
              </div>
            </div>
          </div>

          {/* Old Wisdom */}
          <div className="mt-4">
            <div
              className="rounded-xl px-4 py-4"
              style={{
                background: "color-mix(in srgb, var(--brass) 5%, var(--background-card))",
                border: "1px solid color-mix(in srgb, var(--brass) 12%, transparent)",
              }}
            >
              <p className="text-[9px] uppercase tracking-[0.15em] font-bold mb-2" style={{ color: "var(--brass)" }}>
                Old Wisdom
              </p>
              <p
                className="text-[14px] leading-relaxed"
                style={{
                  fontFamily: "var(--font-ui)",
                  fontStyle: "italic",
                  color: "var(--foreground-on-card)",
                }}
              >
                &ldquo;{plantingCal.wisdom.saying}&rdquo;
              </p>
              <p className="text-[10px] mt-2" style={{ color: "var(--sage)" }}>
                — {plantingCal.wisdom.attribution}
              </p>
            </div>
          </div>
        </AlmanacDrawer>

        {/* Fishing Forecast */}
        <AlmanacDrawer
          title="On the water"
          icon={ALMANAC_ICONS.water}
          preview={fishingForecast ? `${fishingForecast.ratingLabel} · ${fishingForecast.rating.toFixed(1)} · ${fishingForecast.waterBody.name}` : "Set your location"}
        >
          <div className="flex flex-col gap-4">

            <p className="text-[10px] leading-relaxed" style={{ color: "var(--foreground-muted)" }}>
              Fishing ratings are based on Moon phase, sign, and solunar theory — the idea that fish feed more actively during certain lunar positions. Major/minor feeding periods shift daily.
            </p>

            {/* ── Location picker (always shown so user can set location) ── */}
            <div
              className="rounded-lg px-3 py-2.5"
              style={{
                background: "color-mix(in srgb, var(--sage) 8%, var(--background-card))",
                border: "1px solid color-mix(in srgb, var(--sage) 15%, transparent)",
              }}
            >
              <div className="flex items-center gap-2.5">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="shrink-0" style={{ color: "var(--sage)" }}>
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <div className="flex-1 relative">
                  <input
                    type="text"
                    placeholder="Search lake, river, bay..."
                    value={fishingSearchOpen ? fishingSearch : (fishingForecast?.waterBody.name || "")}
                    onFocus={() => {
                      setFishingSearchOpen(true);
                      setFishingSearch("");
                    }}
                    onChange={(e) => setFishingSearch(e.target.value)}
                    onBlur={() => {
                      // Delay so tap on result registers before blur closes dropdown
                      setTimeout(() => setFishingSearchOpen(false), 200);
                    }}
                    /* text-base, not text-[13px]: below 16px iOS zooms the page
                       in on focus and leaves it zoomed. */
                    className="w-full rounded-lg px-3 py-2 text-base"
                    style={{
                      background: "color-mix(in srgb, var(--foreground) 6%, transparent)",
                      border: "1px solid color-mix(in srgb, var(--foreground) 10%, transparent)",
                      color: "var(--foreground)",
                      outline: "none",
                      fontFamily: "var(--font-body)",
                    }}
                    aria-label="Search for a fishing location"
                  />
                  {fishingSearchOpen && fishingSearch.length >= 2 && (() => {
                    const results = searchWaterBodies(fishingSearch);
                    if (results.length === 0) return (
                      <div
                        className="absolute left-0 right-0 top-full mt-1 rounded-lg px-3 py-2 z-50"
                        style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}
                      >
                        <p className="text-[11px]" style={{ color: "var(--foreground-muted)" }}>No results</p>
                      </div>
                    );
                    return (
                      <div
                        className="absolute left-0 right-0 top-full mt-1 rounded-lg overflow-hidden z-50"
                        style={{ background: "var(--background-card)", border: "1px solid var(--border-card)", boxShadow: "0 4px 12px rgba(0,0,0,0.15)" }}
                      >
                        {results.map((wb, i) => (
                          <button
                            key={wb.name + i}
                            className="w-full text-left px-3 py-2 flex items-center justify-between"
                            style={{
                              borderBottom: i < results.length - 1 ? "1px solid var(--border-card)" : "none",
                            }}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setFishingLocation(wb.name);
                              setFishingSearch(wb.name);
                              setFishingSearchOpen(false);
                              localStorage.setItem("mapped:fishing-location", wb.name);
                              if (userId) saveSetting(userId, "fishing-location", wb.name);
                            }}
                          >
                            <div>
                              <p className="text-[12px] font-medium" style={{ color: "var(--foreground-on-card)" }}>{wb.name}</p>
                              <p className="text-[10px]" style={{ color: "var(--foreground-muted)" }}>{wb.county}</p>
                            </div>
                            <span className="text-[9px] uppercase tracking-wider shrink-0 ml-2" style={{ color: "var(--sage)" }}>
                              {wb.type}
                            </span>
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <p className="text-[10px]" style={{ color: "var(--foreground-muted)" }}>
                  {fishingForecast ? `${fishingForecast.waterBody.county} · ${fishingForecast.waterBody.type}${fishingForecast.waterBody.isSaltwater ? " · saltwater" : ""}` : "Search for a lake, river, or bay near you"}
                </p>
                {fishingLocation && (
                  <button
                    className="text-[9px] uppercase tracking-wider"
                    style={{ color: "var(--foreground-faint)" }}
                    onClick={() => {
                      setFishingLocation("");
                      setFishingSearch("");
                      localStorage.removeItem("mapped:fishing-location");
                      if (userId) clearSetting(userId, "fishing-location");
                    }}
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {!fishingForecast && (
              <div className="rounded-lg px-4 py-5 text-center" style={{ background: "color-mix(in srgb, var(--sage) 6%, var(--background-card))", border: "1px solid color-mix(in srgb, var(--sage) 12%, transparent)" }}>
                <p className="text-[13px] font-medium mb-1" style={{ color: "var(--foreground-on-card)" }}>No location set</p>
                <p className="text-[11px]" style={{ color: "var(--foreground-muted)" }}>Search for a lake, river, or bay (or US ZIP code) above to see your local fishing forecast. Water-body and species details are US-only for now — the Moon-based bite windows below work anywhere.</p>
              </div>
            )}

            {/* ── Today summary card (US water body set) ── */}
            {fishingForecast && (
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                style={{ background: "color-mix(in srgb, var(--sage) 12%, transparent)" }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: "var(--sage)" }}>
                  <path d="M6.5 12c0 0 1-3 5.5-3s5.5 3 5.5 3" />
                  <circle cx="9" cy="9" r="1.5" fill="currentColor" stroke="none" />
                  <path d="M2 16s3-2 5.5-2 4 2 6.5 2 5.5-2 5.5-2" />
                  <path d="M2 20s3-2 5.5-2 4 2 6.5 2 5.5-2 5.5-2" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-bold" style={{ color: "var(--foreground-on-card)" }}>
                  {fishingForecast.ratingLabel} · {fishingForecast.rating.toFixed(1)}
                </p>
                <p className="text-[11px]" style={{ color: "var(--foreground-on-card-muted)" }}>
                  {fishingForecast.moonPhaseLabel} · {fishingForecast.moonSign} ({fishingForecast.moonElement} sign)
                </p>
              </div>
            </div>
            )}

            {/* ── Bite intensity through the day (universal — works anywhere) ── */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.12em] font-bold mb-2" style={{ color: "var(--foreground-muted)" }}>
                Bite Intensity Through the Day
              </p>
              <div className="flex items-end gap-[3px]" style={{ height: 60 }}>
                {fishingBite.biteIntensity.map((bar, i) => {
                  const heights = [0, 20, 38, 56];
                  const colors = [
                    "transparent",
                    "color-mix(in srgb, var(--sage) 30%, transparent)",
                    "color-mix(in srgb, var(--sage) 55%, transparent)",
                    "var(--sage)",
                  ];
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div
                        className="w-full rounded-sm transition-all"
                        style={{
                          height: heights[bar.intensity],
                          background: colors[bar.intensity],
                          minHeight: bar.intensity > 0 ? 4 : 0,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-[3px] mt-1">
                {fishingBite.biteIntensity.map((bar, i) => (
                  <span key={i} className="flex-1 text-center text-[8px]" style={{ color: "var(--foreground-faint)" }}>
                    {bar.label}
                  </span>
                ))}
              </div>
            </div>

            {/* ── Bite windows ── */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.12em] font-bold mb-2" style={{ color: "var(--foreground-muted)" }}>
                Bite Windows
              </p>
              <div className="flex flex-col gap-2">
                {fishingBite.biteWindows.map((win, i) => (
                  <div
                    key={i}
                    className="rounded-lg px-3 py-3 flex items-center gap-3"
                    style={{
                      background: win.type === "major"
                        ? "color-mix(in srgb, var(--sage) 6%, var(--background-card))"
                        : "var(--background-card)",
                      border: win.type === "major"
                        ? "1px solid color-mix(in srgb, var(--sage) 18%, transparent)"
                        : "1px solid var(--border-card)",
                    }}
                  >
                    {/* Direction icon */}
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        background: win.type === "major"
                          ? "color-mix(in srgb, var(--sage) 15%, transparent)"
                          : "color-mix(in srgb, var(--foreground) 6%, transparent)",
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                        style={{ color: win.type === "major" ? "var(--sage)" : "var(--foreground-muted)" }}
                      >
                        {win.direction === "down" && <><line x1="12" y1="5" x2="12" y2="19" /><polyline points="19 12 12 19 5 12" /></>}
                        {win.direction === "up" && <><line x1="12" y1="19" x2="12" y2="5" /><polyline points="5 12 12 5 19 12" /></>}
                        {win.direction === "right" && <><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>}
                      </svg>
                    </div>

                    {/* Times + label */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-bold tabular-nums" style={{ color: "var(--foreground-on-card)" }}>
                          {win.start} – {win.end}
                        </span>
                        <span
                          className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                          style={{
                            background: win.type === "major"
                              ? "color-mix(in srgb, var(--sage) 20%, transparent)"
                              : "color-mix(in srgb, var(--foreground) 8%, transparent)",
                            color: win.type === "major" ? "var(--sage)" : "var(--foreground-muted)",
                          }}
                        >
                          {win.type}
                        </span>
                      </div>
                      <p className="text-[11px] mt-0.5" style={{ color: "var(--foreground-on-card-muted)" }}>
                        {win.label} · {win.description}
                      </p>
                    </div>

                    {/* Bell icon */}
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
                      className="shrink-0" style={{ color: "var(--foreground-faint)" }}
                    >
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                      <line x1="18" y1="3" x2="18" y2="7" />
                      <line x1="16" y1="5" x2="20" y2="5" />
                    </svg>
                  </div>
                ))}
              </div>
            </div>

            {/* ── US-only details below: conditions, species, week, wisdom ── */}
            {fishingForecast && (<>
            {/* ── Conditions 2x2 grid ── */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.12em] font-bold mb-2" style={{ color: "var(--foreground-muted)" }}>
                Conditions
              </p>
              <div className="grid grid-cols-2 gap-2">
                {/* Water temp */}
                <div className="rounded-lg px-3 py-2.5" style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}>
                  <p className="text-[9px] uppercase tracking-wider mb-0.5 flex items-center gap-1" style={{ color: "var(--foreground-on-card-faint)" }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" /></svg>
                    Water Temp
                  </p>
                  <p className="text-[16px] font-bold" style={{ color: "var(--foreground-on-card)" }}>{fishingForecast.conditions.waterTemp.value}</p>
                  <p className="text-[10px]" style={{ color: "var(--sage)" }}>{fishingForecast.conditions.waterTemp.qualifier}</p>
                </div>
                {/* Sky */}
                <div className="rounded-lg px-3 py-2.5" style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}>
                  <p className="text-[9px] uppercase tracking-wider mb-0.5 flex items-center gap-1" style={{ color: "var(--foreground-on-card-faint)" }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" /></svg>
                    Sky
                  </p>
                  <p className="text-[16px] font-bold" style={{ color: "var(--foreground-on-card)" }}>{fishingForecast.conditions.sky.value}</p>
                  <p className="text-[10px]" style={{ color: "var(--sage)" }}>{fishingForecast.conditions.sky.qualifier}</p>
                </div>
                {/* Wind */}
                <div className="rounded-lg px-3 py-2.5" style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}>
                  <p className="text-[9px] uppercase tracking-wider mb-0.5 flex items-center gap-1" style={{ color: "var(--foreground-on-card-faint)" }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" /></svg>
                    Wind
                  </p>
                  <p className="text-[16px] font-bold" style={{ color: "var(--foreground-on-card)" }}>{fishingForecast.conditions.wind.value}</p>
                  <p className="text-[10px]" style={{ color: "var(--sage)" }}>{fishingForecast.conditions.wind.qualifier}</p>
                </div>
                {/* Barometer */}
                <div className="rounded-lg px-3 py-2.5" style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}>
                  <p className="text-[9px] uppercase tracking-wider mb-0.5 flex items-center gap-1" style={{ color: "var(--foreground-on-card-faint)" }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
                    Barometer
                  </p>
                  <p className="text-[16px] font-bold" style={{ color: "var(--foreground-on-card)" }}>{fishingForecast.conditions.barometer.value}</p>
                  <p className="text-[10px]" style={{
                    color: fishingForecast.conditions.barometer.trend === "falling" ? "var(--terracotta)" : "var(--sage)",
                  }}>{fishingForecast.conditions.barometer.qualifier}</p>
                </div>
              </div>
            </div>

            {/* ── Ocean data (saltwater only) ── */}
            {fishingForecast.oceanData && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.12em] font-bold mb-2" style={{ color: "var(--foreground-muted)" }}>
                  Ocean Conditions
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg px-3 py-2.5" style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}>
                    <p className="text-[9px] uppercase tracking-wider mb-0.5" style={{ color: "var(--foreground-on-card-faint)" }}>Tides</p>
                    <p className="text-[11px] font-medium" style={{ color: "var(--foreground-on-card)" }}>{fishingForecast.oceanData.tide}</p>
                  </div>
                  <div className="rounded-lg px-3 py-2.5" style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}>
                    <p className="text-[9px] uppercase tracking-wider mb-0.5" style={{ color: "var(--foreground-on-card-faint)" }}>Swell</p>
                    <p className="text-[14px] font-bold" style={{ color: "var(--foreground-on-card)" }}>{fishingForecast.oceanData.swellFt} ft {fishingForecast.oceanData.swellDirection}</p>
                  </div>
                  <div className="rounded-lg px-3 py-2.5" style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}>
                    <p className="text-[9px] uppercase tracking-wider mb-0.5" style={{ color: "var(--foreground-on-card-faint)" }}>Surf Temp</p>
                    <p className="text-[14px] font-bold" style={{ color: "var(--foreground-on-card)" }}>{fishingForecast.oceanData.surfTemp}</p>
                  </div>
                  <div className="rounded-lg px-3 py-2.5" style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}>
                    <p className="text-[9px] uppercase tracking-wider mb-0.5" style={{ color: "var(--foreground-on-card-faint)" }}>Clarity</p>
                    <p className="text-[12px] font-medium" style={{ color: "var(--foreground-on-card)" }}>{fishingForecast.oceanData.waterClarity}</p>
                  </div>
                </div>
              </div>
            )}

            {/* ── What's biting ── */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.12em] font-bold mb-2" style={{ color: "var(--foreground-muted)" }}>
                {"What's Biting"}
              </p>
              <div
                className="rounded-lg overflow-hidden"
                style={{ border: "1px solid var(--border-card)" }}
              >
                {fishingForecast.species.map((sp, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between px-3 py-2.5"
                    style={{
                      borderBottom: i < fishingForecast.species.length - 1 ? "1px solid var(--border-card)" : "none",
                      opacity: sp.active ? 1 : 0.5,
                    }}
                  >
                    <span className="text-[13px] font-medium" style={{ color: "var(--foreground-on-card)" }}>
                      {sp.name}
                    </span>
                    <span className="text-[11px]" style={{ color: "var(--foreground-on-card-muted)" }}>
                      {sp.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Best days this week ── */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.12em] font-bold mb-2" style={{ color: "var(--foreground-muted)" }}>
                Best Days This Week
              </p>
              <div className="flex gap-1">
                {fishingForecast.weekScores.map((day, i) => {
                  // Color intensity based on score
                  const bg = day.score >= 7 ? "var(--sage)"
                    : day.score >= 5 ? "color-mix(in srgb, var(--sage) 50%, var(--background-card))"
                    : day.score >= 3 ? "color-mix(in srgb, var(--foreground) 8%, var(--background-card))"
                    : "var(--background-card)";
                  const textColor = day.score >= 6 ? "#fff" : "var(--foreground)";
                  const labelColor = day.score >= 6 ? "rgba(255,255,255,0.7)" : "var(--foreground-muted)";

                  return (
                    <div
                      key={i}
                      className="flex-1 rounded-lg py-2 text-center"
                      style={{
                        background: bg,
                        border: day.isToday
                          ? "2px solid var(--brass)"
                          : day.isPeak ? "2px solid var(--sage)" : "1px solid var(--border-card)",
                      }}
                    >
                      <p className="text-[9px] font-bold uppercase" style={{ color: labelColor }}>
                        {day.dayLabel}
                      </p>
                      <p className="text-[15px] font-bold tabular-nums" style={{ fontFamily: "var(--font-ui)", color: textColor }}>
                        {day.dayNum}
                      </p>
                      <p className="text-[9px] font-medium tabular-nums" style={{ color: labelColor }}>
                        {day.score.toFixed(1)}
                      </p>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-3 mt-2">
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "var(--sage)" }} />
                  <span className="text-[8px]" style={{ color: "var(--foreground-muted)" }}>7+ Great</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "color-mix(in srgb, var(--sage) 50%, var(--background-card))" }} />
                  <span className="text-[8px]" style={{ color: "var(--foreground-muted)" }}>5+ Fair</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ background: "color-mix(in srgb, var(--foreground) 8%, var(--background-card))", border: "1px solid var(--border-card)" }} />
                  <span className="text-[8px]" style={{ color: "var(--foreground-muted)" }}>Slow</span>
                </div>
                {fishingForecast.peakDayNote && <span className="text-[9px] ml-auto" style={{ color: "var(--foreground-muted)" }}>★ = peak</span>}
              </div>
              <p className="text-[11px] leading-relaxed mt-1.5" style={{ color: "var(--foreground-on-card-muted)" }}>
                {fishingForecast.peakDayNote}
              </p>
            </div>


            {/* ── Old wisdom ── */}
            <div
              className="rounded-lg px-4 py-3.5"
              style={{
                background: "color-mix(in srgb, var(--brass) 6%, var(--background-card))",
                border: "1px solid color-mix(in srgb, var(--brass) 15%, transparent)",
              }}
            >
              <p className="text-[9px] uppercase tracking-[0.15em] font-bold mb-2" style={{ color: "var(--brass)" }}>
                Old Wisdom
              </p>
              <p
                className="text-[13px] leading-relaxed"
                style={{
                  fontFamily: "var(--font-ui)",
                  fontStyle: "italic",
                  color: "var(--foreground-on-card)",
                }}
              >
                &ldquo;{fishingForecast.wisdom.saying}&rdquo;
              </p>
              <p className="text-[10px] mt-2" style={{ color: "var(--sage)" }}>
                {fishingForecast.wisdom.attribution}
              </p>
            </div>

            </>)}
          </div>
        </AlmanacDrawer>

        {/* Moon & body lore (was "body timing") */}
        <AlmanacDrawer
          title="Moon & body lore"
          icon={ALMANAC_ICONS.body}
          preview={bodyTiming.summaryLabel}
        >
          <div className="flex flex-col gap-4">

            {/* Day picker */}
            <div>
              <p className="text-[9px] uppercase tracking-[0.15em] font-bold mb-2" style={{ color: "var(--foreground-muted)" }}>
                Look at a day
              </p>
              <label
                className="rounded-lg px-3 py-2.5 flex items-center justify-between cursor-pointer"
                style={{
                  background: "color-mix(in srgb, var(--brass) 8%, var(--background-card))",
                  border: "1px solid color-mix(in srgb, var(--brass) 20%, transparent)",
                }}
              >
                <div>
                  <p className="text-[13px] font-semibold" style={{ color: "var(--foreground-on-card)", fontFamily: "var(--font-ui)" }}>
                    {bodyTiming.dayLabel.charAt(0) + bodyTiming.dayLabel.slice(1).toLowerCase()}, {bodyTiming.dateLabel}
                  </p>
                  <p className="text-[10px] mt-0.5" style={{ color: "var(--foreground-on-card-muted)" }}>
                    {bodyTiming.daysAway === 0 ? "Today" : bodyTiming.daysAway === 1 ? "Tomorrow" : bodyTiming.daysAway < 0 ? `${Math.abs(bodyTiming.daysAway)} days ago` : `In ${bodyTiming.daysAway} days`}
                  </p>
                </div>
                <div className="relative shrink-0">
                  <span className="text-[14px]" style={{ color: "var(--brass)" }}>change</span>
                  <input
                    type="date"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    aria-label="Pick a date to read its moon and body lore"
                    value={`${bodyTimingDate.getFullYear()}-${String(bodyTimingDate.getMonth() + 1).padStart(2, "0")}-${String(bodyTimingDate.getDate()).padStart(2, "0")}`}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) {
                        const [y, m, d] = val.split("-").map(Number);
                        setBodyTimingDate(new Date(y, m - 1, d));
                      }
                    }}
                  />
                </div>
              </label>
            </div>

            {/* Moon summary pill */}
            <div
              className="rounded-full px-3 py-1.5 text-center"
              style={{
                background: "color-mix(in srgb, var(--sage) 10%, var(--background-card))",
                border: "1px solid color-mix(in srgb, var(--sage) 15%, transparent)",
              }}
            >
              <p className="text-[11px] font-semibold" style={{ color: "var(--foreground-on-card)" }}>
                In almanac lore: {bodyTiming.bodyArea}
              </p>
              <p className="text-[9px] mt-0.5" style={{ color: "var(--foreground-on-card-muted)" }}>
                Moon in {bodyTiming.moonSign} · {bodyTiming.moonPhase}
              </p>
            </div>

            {/* The lore — reflection only. The old "Maybe Skip / Good To Go"
                lists told people which check-ups and procedures to avoid by
                Moon sign; that was medical scheduling and has been removed. */}
            <p
              className="text-[12px] leading-relaxed"
              style={{ color: "var(--foreground-on-card)", fontFamily: "var(--font-ui)" }}
            >
              {bodyTiming.lore}
            </p>

            {/* Worth Knowing */}
            <div>
              <p className="text-[9px] uppercase tracking-[0.15em] font-bold mb-2" style={{ color: "var(--foreground-muted)" }}>
                Worth Knowing
              </p>
              <div className="flex flex-col gap-1.5">
                {bodyTiming.notes.map((note, i) => (
                  <div
                    key={i}
                    className="rounded-lg px-3 py-2 flex items-center gap-2.5"
                    style={{
                      background: "color-mix(in srgb, var(--foreground-muted) 5%, var(--background-card))",
                      border: "1px solid color-mix(in srgb, var(--foreground-muted) 10%, transparent)",
                    }}
                  >
                    <span className="text-[14px] shrink-0">{note.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-semibold" style={{ color: "var(--foreground-on-card)" }}>
                        {note.label}
                      </p>
                      <p className="text-[10px]" style={{ color: "var(--foreground-on-card-muted)" }}>
                        {note.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Disclaimer */}
            <p className="text-[9px] leading-relaxed italic text-center" style={{ color: "var(--foreground-on-card-faint)" }}>
              Folklore, offered for reflection. It isn&apos;t health guidance and shouldn&apos;t shape when you seek or schedule care.
            </p>

          </div>
        </AlmanacDrawer>

        {/* Visible Tonight */}
        {(celestial.visiblePlanets.length > 0 || celestial.meteorShower) && (
          <AlmanacDrawer
            title="Visible tonight"
            icon={ALMANAC_ICONS.visible}
            preview={celestial.visiblePlanets.map(p => p.name).join(", ") || "Meteor shower active"}
          >
            <p className="text-[10px] leading-relaxed mb-3" style={{ color: "var(--foreground-muted)" }}>
              Planets and events visible to the naked eye tonight. Look in the direction listed shortly after sunset or before sunrise.
            </p>
            <div className="flex flex-col gap-2">
              {celestial.visiblePlanets.map((planet, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-[15px] w-5 text-center shrink-0">
                    {planet.name === "Venus" ? "♀" : planet.name === "Mars" ? "♂" : planet.name === "Jupiter" ? "♃" : planet.name === "Saturn" ? "♄" : "☿"}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-semibold" style={{ color: "var(--foreground-on-card)" }}>{planet.name}</p>
                    <p className="text-[10px]" style={{ color: "var(--foreground-on-card-muted)" }}>
                      {planet.direction} · {planet.brightness}{planet.note ? ` · ${planet.note}` : ""}
                    </p>
                  </div>
                </div>
              ))}
              {celestial.meteorShower && (
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-[15px] w-5 text-center shrink-0">☄️</span>
                  <div>
                    <p className="text-[12px] font-semibold" style={{ color: "var(--foreground-on-card)" }}>{celestial.meteorShower.name}</p>
                    <p className="text-[10px]" style={{ color: "var(--foreground-on-card-muted)" }}>
                      Peak: {celestial.meteorShower.peakDate} · ~{celestial.meteorShower.zhr}/hr
                    </p>
                  </div>
                </div>
              )}
            </div>
          </AlmanacDrawer>
        )}

        {/* On This Day */}
        {onThisDay.length > 0 && (
          <AlmanacDrawer
            title="On this day"
            icon={ALMANAC_ICONS.history}
            preview={`${onThisDay.length} events — ${onThisDay[0]?.year}`}
          >
            <div>
              <p className="text-[10px] leading-relaxed mb-3" style={{ color: "var(--foreground-muted)" }}>
                What happened on this date throughout history, with the astrological weather at the time.
              </p>
              <div className="flex flex-col gap-0">
                {onThisDay.map((evt, i) => {
                  const catIcon = evt.category === "science" ? "🔬" : evt.category === "culture" ? "🎭" : evt.category === "politics" ? "🏛️" : evt.category === "achievement" ? "🏆" : evt.category === "nature" ? "🌿" : "📌";
                  return (
                    <div
                      key={i}
                      className="flex gap-3 py-2.5"
                      style={{ borderBottom: i < onThisDay.length - 1 ? "1px solid color-mix(in srgb, var(--foreground-muted) 10%, transparent)" : "none" }}
                    >
                      <div className="flex flex-col items-center shrink-0 w-10">
                        <span className="text-[12px] font-bold tabular-nums" style={{ fontFamily: "var(--font-ui)", color: "var(--brass)" }}>
                          {evt.year}
                        </span>
                        <span className="text-[11px] mt-0.5">{catIcon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>
                          {evt.event}
                        </p>
                        <p className="text-[10px] mt-0.5 italic" style={{ color: "var(--foreground-on-card-faint)" }}>
                          {evt.astroNote}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </AlmanacDrawer>
        )}

        {/* Coming Up */}
        {comingUp.length > 0 && (
          <AlmanacDrawer
            title="Coming up"
            icon={ALMANAC_ICONS.upcoming}
            preview={`${comingUp[0]?.name} — ${eventSpanDay(comingUp[0], today)?.label ?? comingUp[0]?.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
          >
            <div>
              <p className="text-[10px] leading-relaxed mb-3" style={{ color: "var(--foreground-muted)" }}>
                Key celestial events in the days ahead — retrogrades, eclipses, sign changes, and more. Use these to plan ahead or simply stay curious.
              </p>
              <div className="flex flex-col gap-2.5">
              {comingUp.slice(0, 5).map((evt, i) => {
                const span = eventSpanDay(evt, today);
                const prep = eventPrepDue(evt, today) ? evt.prep : undefined;
                return (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-[11px] font-bold tabular-nums shrink-0 w-10" style={{ color: "var(--brass)" }}>
                    {span ? "Now" : evt.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-semibold" style={{ color: "var(--foreground-on-card)" }}>
                      {evt.name}{span ? ` · ${span.label}` : ""}
                    </p>
                    {prep ? (
                      <p className="text-[10px] mt-0.5" style={{ color: "var(--foreground-on-card)" }}>
                        <span className="font-bold" style={{ color: "var(--sage)" }}>Get ready: </span>{prep}
                      </p>
                    ) : (
                      <p className="text-[10px] mt-0.5 truncate" style={{ color: "var(--foreground-on-card-faint)" }}>
                        {evt.description}
                      </p>
                    )}
                  </div>
                </div>
                );
              })}
              </div>
            </div>
          </AlmanacDrawer>
        )}

        </div>{/* end Explore the day card */}
        </div>
        </div>{/* end the two laptop columns */}

        {/* ━━━ The Moon's week — a bridge to the week view ━━━ */}
        <button
          onClick={() => setViewMode("week")}
          className="w-full mt-5 rounded-2xl p-4 text-left active:scale-[0.99] transition-transform"
          style={{ background: "var(--background-card)", border: "1px solid var(--border-card)", boxShadow: "var(--card-shadow)" }}
        >
          <div className="flex items-center justify-between mb-3.5">
            <p className="text-[10px] uppercase tracking-[0.15em] font-bold" style={{ color: "var(--brass)" }}>The Moon&rsquo;s week</p>
            <span className="text-[11px] font-medium" style={{ color: "var(--brass-light)" }}>The week ahead →</span>
          </div>
          <div className="flex justify-between">
            {weekData.days.map((d, i) => {
              const isToday = d.eventTag === "TODAY";
              return (
                <div key={i} className="flex flex-col items-center gap-1.5" style={{ opacity: isToday ? 1 : 0.68 }}>
                  <span className="text-[9px] font-bold uppercase" style={{ color: isToday ? "var(--brass)" : "var(--foreground-muted)" }}>{d.dayLabel[0]}</span>
                  <MoonPhaseGlyph illum={d.illumination} waning={d.waning} size={17} />
                  <span className="text-[12px] font-semibold leading-none" style={{ fontFamily: "var(--font-ui)", color: "var(--foreground)" }}>{d.dayNum}</span>
                  <span className="w-1 h-1 rounded-full" style={{ background: isToday ? "var(--brass)" : "transparent" }} />
                </div>
              );
            })}
          </div>
          {/* The headline's body, not its title: the title alone ("THIS
              WEEK'S ENERGY") read as a heading with nothing under it. */}
          {weekData.headline?.body && (
            <p className="text-[11px] leading-relaxed mt-3.5" style={{ color: "var(--foreground-muted)" }}>{weekData.headline.body}</p>
          )}
        </button>

        {/* Closing line */}
        <p className="text-[11px] text-center px-2.5 mt-6" style={{ lineHeight: 1.6, color: "var(--foreground-faint)", textWrap: "pretty" }}>
          An almanac is a companion, not a rulebook. Read the sky, then trust yourself.
        </p>

        </>}
      </div>

      {/* ━━━ Activity Detail View ━━━ */}
      {selectedDetail && (
        <ActivityDetailView
          detail={selectedDetail}
          transitData={transitData}
          skyLine={skyLine}
          onClose={() => setSelectedDetail(null)}
        />
      )}

      {/* ━━━ Your day: one category's reading ━━━ */}
      {selectedReading && (
        <ActivityDetailView
          detail={readingAsDetail(selectedReading)}
          transitData={null}
          skyLine={skyLine}
          onClose={() => setSelectedReading(null)}
          eyebrow="YOUR DAY"
          accent={TIER_ACCENT[selectedReading.tier]}
        />
      )}

      {/* ━━━ Category Library Browser ━━━ */}
      {showCategoryLibrary && (
        <div
          className="fixed inset-0 z-[100] flex flex-col"
          style={{
            background: "var(--background)",
            overflowY: "auto",
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Your categories"
          onKeyDown={(e) => { if (e.key === "Escape") setShowCategoryLibrary(false); }}
        >
          <div className="max-w-lg lg:max-w-2xl mx-auto w-full px-5 py-5 lg:pt-8 pb-10 flex flex-col gap-6">
            {/* Header */}
            <header className="flex items-center gap-3">
              <button
                onClick={() => setShowCategoryLibrary(false)}
                className="w-9 h-9 flex items-center justify-center rounded-full"
                style={{
                  color: "var(--foreground)",
                  background: "color-mix(in srgb, var(--foreground) 5%, transparent)",
                }}
                aria-label="Back"
              >
                <BackArrowIcon />
              </button>
              <h2
                className="text-[22px]"
                style={{ fontFamily: "var(--font-display)", color: "var(--foreground)" }}
              >
                Your Categories
              </h2>
            </header>

            {/* Currently tracked */}
            <section>
              <p
                className="text-[11px] uppercase tracking-[0.15em] font-bold mb-3"
                style={{ color: "var(--foreground-muted)" }}
              >
                Currently Tracked
              </p>
              <div className="flex flex-wrap gap-2">
                {categories.length === 0 && (
                  <p className="text-[12px]" style={{ color: "var(--foreground-muted)" }}>Nothing yet — add one below.</p>
                )}
                {categories.map((catId) => {
                  const name = categoryName(catId);
                  return (
                    <span
                      key={catId}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium"
                      style={{
                        background: "var(--background-card)",
                        border: "1px solid var(--border-card)",
                        color: "var(--foreground-on-card)",
                      }}
                    >
                      {name}
                      <button
                        onClick={() => handleRemoveCategory(catId)}
                        className="w-6 h-6 -mr-1.5 flex items-center justify-center rounded-full"
                        style={{ color: "var(--terracotta)" }}
                        aria-label={`Remove ${name}`}
                      >
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </span>
                  );
                })}
              </div>
            </section>

            {/* Base categories */}
            {baseCategoriesNotTracked.length > 0 && (
              <section>
                <p
                  className="text-[11px] uppercase tracking-[0.15em] font-bold mb-3"
                  style={{ color: "var(--foreground-muted)" }}
                >
                  Base Categories
                </p>
                <div className="flex flex-col gap-2">
                  {baseCategoriesNotTracked.map((def) => (
                    <div
                      key={def.id}
                      className="rounded-xl px-4 py-3 flex items-center gap-3"
                      style={{
                        background: "var(--background-card)",
                        border: "1px solid var(--border-card)",
                      }}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-semibold" style={{ color: "var(--foreground-on-card)" }}>
                          {def.name}
                        </p>
                        <p className="text-[11px] mt-0.5" style={{ color: "var(--foreground-on-card-faint)" }}>
                          {def.description}
                        </p>
                      </div>
                      <button
                        onClick={() => handleAddCategory(def.id)}
                        className="px-3 py-1 rounded-full text-[11px] font-bold shrink-0"
                        style={{ background: "var(--sage)", color: "#fff" }}
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Expanded library by domain */}
            {Array.from(categoryLibrary.entries()).map(([domain, defs]) => {
              const isExpanded = expandedDomains.has(domain);
              const untrackedDefs = defs.filter(d => !categories.includes(d.id));
              if (untrackedDefs.length === 0) return null;
              return (
                <section key={domain}>
                  <button
                    className="flex items-center gap-2 w-full text-left mb-2"
                    onClick={() => toggleDomain(domain)}
                    aria-expanded={isExpanded}
                  >
                    <p
                      className="text-[11px] uppercase tracking-[0.15em] font-bold"
                      style={{ color: "var(--foreground-muted)" }}
                    >
                      {domain}
                    </p>
                    <span className="text-[11px]" style={{ color: "var(--foreground-faint)" }}>
                      ({untrackedDefs.length})
                    </span>
                    <span style={{ color: "var(--foreground-faint)" }}>
                      <ChevronDownIcon open={isExpanded} />
                    </span>
                  </button>
                  {isExpanded && (
                    <div className="flex flex-col gap-2">
                      {untrackedDefs.map((def) => (
                        <div
                          key={def.id}
                          className="rounded-xl px-4 py-3 flex items-center gap-3"
                          style={{
                            background: "var(--background-card)",
                            border: "1px solid var(--border-card)",
                          }}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-[14px] font-semibold" style={{ color: "var(--foreground-on-card)" }}>
                              {def.name}
                            </p>
                            <p className="text-[11px] mt-0.5" style={{ color: "var(--foreground-on-card-faint)" }}>
                              {def.description}
                            </p>
                          </div>
                          <button
                            onClick={() => handleAddCategory(def.id)}
                            className="px-3 py-1 rounded-full text-[11px] font-bold shrink-0"
                            style={{ background: "var(--sage)", color: "#fff" }}
                          >
                            Add
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}

            {/* Custom category */}
            <section>
              <p
                className="text-[11px] uppercase tracking-[0.15em] font-bold mb-3"
                style={{ color: "var(--foreground-muted)" }}
              >
                Create Your Own
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customCategoryInput}
                  onChange={(e) => setCustomCategoryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddCustomCategory();
                  }}
                  placeholder="e.g. Focus, Romance, Fitness"
                  className="flex-1 rounded-lg px-3 py-2.5 text-[14px] outline-none"
                  style={{
                    background: "color-mix(in srgb, var(--foreground) 5%, transparent)",
                    color: "var(--foreground)",
                    border: "1px solid var(--border-card)",
                  }}
                  aria-label="Custom category name"
                />
                <button
                  onClick={handleAddCustomCategory}
                  className="px-4 py-2 rounded-lg text-[13px] font-bold shrink-0"
                  style={{ background: "var(--sage)", color: "#fff" }}
                >
                  Add
                </button>
              </div>
              {customCategoryNote && (
                <p className="text-[11px] mt-2" role="status" style={{ color: "var(--foreground-muted)" }}>
                  {customCategoryNote}
                </p>
              )}
            </section>
          </div>
        </div>
      )}
    </main>
  );
}
