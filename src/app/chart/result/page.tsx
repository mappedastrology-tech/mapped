"use client";

/**
 * Chart Results Page
 *
 * The full flow on this page:
 * 1. Show the chart wheel, Big 3 pills, all placements
 * 2. Show the Big 3 reading — in-house text before signup, Dolly's once
 *    signed in with AI allowed (nothing goes to an AI before that)
 * 3. Show auth prompt to save the chart
 * 4. After auth, save chart + interpretations to Supabase
 */

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SIGN_NAMES } from "@/components/ChartWheel";
import ChartSlices from "@/components/chart/ChartSlices";
import SignPlate from "@/components/SignPlate";
import Interpretations from "@/components/Interpretations";
import AuthModal from "@/components/AuthModal";
import { OTHER_CHART_KEY, saveChart, saveChartIfNone } from "@/lib/saveChart";
import { supabase } from "@/lib/supabase";
import { clockTime, longDate } from "@/lib/birthWords";
import { degreeInSign } from "@/lib/astro/degrees";
import type { MoonRange } from "@/lib/astro/moonRange";

// Types for chart data (matches what our Python script returns)
interface Planet {
  name: string;
  sign: string;
  signNum: number;
  position: number;
  absPosition: number;
  house: string | null;
  retrograde: boolean;
}

interface House {
  number: number;
  sign: string;
  signNum: number;
  position: number;
  absPosition: number;
}

interface ChartData {
  name: string;
  birthDate: string;
  birthTime: string;
  unknownTime: boolean;
  cityName: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  /** No birth time: the sign at each end of that day (api/chart/calculate). */
  previewSun?: MoonRange | null;
  previewMoon?: MoonRange | null;
  /** The same for every body that changed sign that day. */
  eitherSign?: Record<string, [string, string]>;
  bigThree: {
    sun: string;
    moon: string;
    rising: string;
  };
  planets: Planet[];
  houses: House[];
  ascendant?: { absPosition: number } | null;
  midheaven?: { absPosition: number } | null;
  aspects: Array<{
    p1Name: string;
    p2Name: string;
    aspect: string;
    orbit: number;
    aspectDegrees: number;
  }>;
}

const PLANET_SYMBOLS: Record<string, string> = {
  Sun: "\u2609", Moon: "\u263D", Mercury: "\u263F", Venus: "\u2640",
  Mars: "\u2642", Jupiter: "\u2643", Saturn: "\u2644", Uranus: "\u2645",
  Neptune: "\u2646", Pluto: "\u2647",
};

function elementColor(sign: string): string {
  if (["Ari", "Leo", "Sag"].includes(sign)) return "text-terracotta";
  if (["Tau", "Vir", "Cap"].includes(sign)) return "text-sage";
  if (["Gem", "Lib", "Aqu"].includes(sign)) return "text-amber";
  return "text-lavender";
}

function elementBg(sign: string): string {
  if (["Ari", "Leo", "Sag"].includes(sign)) return "bg-terracotta/15 border-terracotta/25";
  if (["Tau", "Vir", "Cap"].includes(sign)) return "bg-sage/15 border-sage/25";
  if (["Gem", "Lib", "Aqu"].includes(sign)) return "bg-amber/15 border-amber/25";
  return "bg-lavender/15 border-lavender/25";
}

function formatHouse(house: string | number | null): string {
  if (house == null) return "";
  if (typeof house === "number") {
    const ord: Record<number, string> = {
      1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th", 6: "6th",
      7: "7th", 8: "8th", 9: "9th", 10: "10th", 11: "11th", 12: "12th",
    };
    return `${ord[house] || house} House`;
  }
  const ordinals: Record<string, string> = {
    First: "1st", Second: "2nd", Third: "3rd", Fourth: "4th",
    Fifth: "5th", Sixth: "6th", Seventh: "7th", Eighth: "8th",
    Ninth: "9th", Tenth: "10th", Eleventh: "11th", Twelfth: "12th",
  };
  const word = String(house).split("_")[0];
  return `${ordinals[word] || word} House`;
}

export default function ChartResult() {
  const router = useRouter();
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  // Their account already has a chart. It was kept, and this one is not saved.
  const [keptOther, setKeptOther] = useState(false);
  // They asked to save on the birth form, and the account waits on an email.
  const [confirmEmail, setConfirmEmail] = useState(false);

  // Store interpretations so we can save them with the chart
  const [interpretations, setInterpretations] = useState<{
    sun: string; moon: string; rising: string;
  } | null>(null);

  // Load chart data from sessionStorage
  useEffect(() => {
    const other = sessionStorage.getItem(OTHER_CHART_KEY);
    const stored = other ?? sessionStorage.getItem("chartResult");
    if (stored) {
      setChartData(JSON.parse(stored));
      setConfirmEmail(sessionStorage.getItem("pendingSave") === "true");
      setKeptOther(!!other);
    } else {
      router.push("/chart/new");
    }
  }, [router]);

  // Check if user is already logged in
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUserId(session.user.id);
      }
    });
  }, []);

  // Save chart after authentication. Never over a chart they already have,
  // unless they press the button that says so (replace).
  const handleSave = useCallback(async (uid: string, replace = false) => {
    if (!chartData || isSaving || isSaved) return;

    setIsSaving(true);
    setSaveError("");

    try {
      if (replace) {
        await saveChart(uid, chartData, interpretations);
      } else if (!(await saveChartIfNone(uid, chartData, interpretations))) {
        sessionStorage.setItem(OTHER_CHART_KEY, JSON.stringify(chartData));
        sessionStorage.removeItem("chartResult");
        sessionStorage.removeItem("pendingSave");
        setKeptOther(true);
        return;
      }
      setKeptOther(false);
      setIsSaved(true);
      // Clean up sessionStorage since it's now in the database
      sessionStorage.removeItem("chartResult");
      sessionStorage.removeItem(OTHER_CHART_KEY);
      sessionStorage.removeItem("pendingSave");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setIsSaving(false);
    }
  }, [chartData, interpretations, isSaving, isSaved]);

  // Called when user authenticates
  function handleAuthenticated(uid: string) {
    setUserId(uid);
    handleSave(uid);
  }

  if (!chartData) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    );
  }

  const { name, bigThree, planets, houses, unknownTime } = chartData;

  // With no birth time, a Sun or Moon that changed sign that day could be
  // either one. Name both instead of the one it was in at noon.
  const either: Record<string, [string, string] | undefined> = !unknownTime ? {} : chartData.eitherSign
    ?? {
        Sun: chartData.previewSun?.changesSign ? [chartData.previewSun.start, chartData.previewSun.end] : undefined,
        Moon: chartData.previewMoon?.changesSign ? [chartData.previewMoon.start, chartData.previewMoon.end] : undefined,
      };
  const signText = (planet: string, sign: string) =>
    (either[planet] ?? [sign]).map((s) => SIGN_NAMES[s] || s).join(" or ");

  return (
    <main className="flex-1 flex flex-col px-6 py-8 max-w-lg mx-auto w-full">
      {/* Header */}
      <div className="text-center mb-6">
        <p className="text-muted text-xs uppercase tracking-widest mb-2">
          Natal Chart
        </p>
        <h1
          className="text-3xl text-foreground mb-1"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {name}
        </h1>
        <p className="text-muted text-sm">
          {longDate(chartData.birthDate)} &middot; {unknownTime ? "Birth time unknown" : clockTime(chartData.birthTime)}
        </p>
      </div>

      {/* Chart Wheel — the hero visual */}
      <div className="mb-8 -mx-4">
        <ChartSlices
          planets={planets}
          houses={unknownTime ? [] : houses}
          aspects={chartData.aspects}
          either={chartData.eitherSign}
          ascendant={unknownTime ? null : chartData.ascendant?.absPosition}
        />
      </div>

      {/* Big 3 pills */}
      <div className="flex flex-wrap justify-center gap-2 mb-10">
        {[
          { label: "Sun", sign: bigThree.sun },
          { label: "Moon", sign: bigThree.moon },
          { label: "Rising", sign: bigThree.rising },
        ].filter(({ sign }) => !!sign).map(({ label, sign }) => (
          <div
            key={label}
            className={`flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-full border text-sm font-medium ${elementBg(sign)}`}
          >
            {(either[label] ?? [sign]).map((s) => <SignPlate key={s} sign={s} size={30} tile />)}
            <span className="text-muted">{label}</span>
            <span className="text-muted mx-1.5">&middot;</span>
            <span className={elementColor(sign)}>{signText(label, sign)}</span>
          </div>
        ))}
      </div>

      {(either.Sun || either.Moon) && (
        <p className="text-secondary text-sm text-center leading-relaxed -mt-5 mb-8">
          The {either.Sun && either.Moon ? "Sun and Moon" : either.Sun ? "Sun" : "Moon"} changed signs on this day,
          so the birth time decides which one is yours. We show both until you add it.
        </p>
      )}

      {/* Divider */}
      <div className="flex items-center gap-3 mb-8">
        <div className="flex-1 h-px bg-foreground/10" />
        <span className="text-terracotta/40 text-lg">&#x2609;</span>
        <div className="flex-1 h-px bg-foreground/10" />
      </div>

      {/* Planetary placements */}
      <h2
        className="text-xl text-foreground mb-4"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Your placements
      </h2>

      <div className="flex flex-col gap-2 mb-10">
        {planets.map((planet) => (
          <div
            key={planet.name}
            className="flex items-center justify-between py-3 px-4 rounded-xl
                       bg-card/50 border border-foreground/15"
          >
            <div className="flex items-center gap-3">
              <span
                className={`text-lg ${elementColor(planet.sign)}`}
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {PLANET_SYMBOLS[planet.name] || "?"}
              </span>
              <span className="text-foreground text-sm font-medium">
                {planet.name}
                {planet.retrograde && (
                  <span className="text-terracotta/60 text-xs ml-1">R</span>
                )}
              </span>
            </div>
            <div className="text-right">
              <span className={`text-sm font-medium ${elementColor(planet.sign)}`}>
                {signText(planet.name, planet.sign)}
              </span>
              <span className="text-muted text-xs ml-2">
                {/* The Moon moves about 13 degrees a day, so without a time its degree is a guess. */}
                {!either[planet.name] && !(unknownTime && planet.name === "Moon") && <>{degreeInSign(planet.position)}&deg;</>}
                {planet.house && ` · ${formatHouse(planet.house)}`}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Big 3 reading — Dolly's only once signed in and AI is allowed;
          before that, Mapped's own library text (see Interpretations). */}
      <Interpretations
        name={name}
        bigThree={bigThree}
        either={{ sun: either.Sun, moon: either.Moon }}
        signedIn={!!userId}
        onLoaded={(data) => setInterpretations(data)}
      />

      {/* Divider before auth */}
      <div className="flex items-center gap-3 my-8">
        <div className="flex-1 h-px bg-foreground/10" />
        <span className="text-terracotta/40 text-lg">&#x263D;</span>
        <div className="flex-1 h-px bg-foreground/10" />
      </div>

      {/* Auth + Save section */}
      {isSaved ? (
        // Success state
        <div className="text-center py-8 rounded-2xl bg-sage/10 border border-sage/20">
          <p className="text-sage text-lg mb-1" style={{ fontFamily: "var(--font-display)" }}>
            Chart saved
          </p>
          <p className="text-muted text-sm">
            Your chart is safe. Come back anytime.
          </p>
          <Link
            href="/home"
            className="inline-flex items-center justify-center mt-5 px-8 py-3 rounded-full bg-terracotta font-semibold text-sm tracking-wide"
            style={{ color: "var(--on-brass)", minHeight: 44 }}
          >
            Go to Today
          </Link>
        </div>
      ) : userId && keptOther ? (
        // They have a chart of their own: say it was kept, and let them choose
        <div role="status" className="text-center py-6 px-5 rounded-2xl bg-surface border border-foreground/15">
          <p className="text-foreground text-lg mb-1" style={{ fontFamily: "var(--font-display)" }}>
            Your own chart is still saved
          </p>
          <p className="text-muted text-sm mb-5">
            This one, for {name}, hasn&apos;t been saved.
          </p>
          {saveError && (
            <p role="alert" className="text-terracotta text-sm mb-3">{saveError}</p>
          )}
          <div className="flex flex-col items-center gap-3">
            <Link
              href="/home"
              onClick={() => sessionStorage.removeItem(OTHER_CHART_KEY)}
              className="inline-flex items-center justify-center px-8 py-3 rounded-full bg-terracotta font-semibold text-sm tracking-wide"
              style={{ color: "var(--on-brass)", minHeight: 44 }}
            >
              Keep my own chart
            </Link>
            <button
              onClick={() => handleSave(userId, true)}
              disabled={isSaving}
              className="text-terracotta text-sm underline underline-offset-2 disabled:opacity-50"
              style={{ minHeight: 44 }}
            >
              {isSaving ? "Saving..." : "Use this one as my chart instead"}
            </button>
          </div>
        </div>
      ) : userId ? (
        // Already logged in — just show a save button
        <div className="text-center">
          {saveError && (
            <p className="text-terracotta text-sm mb-3">{saveError}</p>
          )}
          <button
            onClick={() => handleSave(userId)}
            disabled={isSaving}
            className="px-8 py-3 rounded-full bg-terracotta text-cream font-semibold text-sm
                       tracking-wide hover:bg-terracotta-light active:scale-[0.98]
                       transition-all duration-200 disabled:opacity-50"
          >
            {isSaving ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-cream/30 border-t-cream rounded-full animate-spin" role="status" aria-label="Loading" />
                Saving...
              </span>
            ) : (
              "Save my chart"
            )}
          </button>
        </div>
      ) : (
        // Not logged in — show auth form
        <AuthModal
          // The form reads these once, so remount it if the answer changes.
          key={confirmEmail ? "confirm" : "new"}
          onAuthenticated={handleAuthenticated}
          defaultName={name}
          defaultBirthDate={chartData.birthDate}
          confirmEmail={confirmEmail}
        />
      )}

      {/* Bottom spacing */}
      <div className="h-12" />
    </main>
  );
}
