"use client";

/**
 * Today's personal horoscope: one source for mobile Home and the desktop
 * Today page, so both show the same reading for the same account.
 *
 * Moved here verbatim from the Home page's effect (the comments inside are its
 * history). Same day cache key, same tier rule (free accounts get the local
 * reading built from today's sky and their own Big Three; paid accounts get it
 * instantly and then the AI reading), same force-refresh after a chart-system
 * change.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { authedFetch } from "@/lib/authedFetch";
import { useTier } from "@/components/TierProvider";
import { buildFallbackHoroscope } from "@/lib/fallbackHoroscope";
import { getMoonPhase, getCurrentZodiacSeason, getCurrentNakshatra, PLANETARY_DAYS } from "@/lib/celestialCalendar";
import { chartSystemFromRow, transitParams } from "@/lib/astro/vedic/system";
import { FORCE_HOROSCOPE_KEY } from "@/lib/chartSystemSync";
import { syncWidgets } from "@/lib/widgets/syncWidgets";

export interface DailyHoroscope {
  headline: string;
  horoscope: string;
  vibes: string[];
  avoid: string[];
  generatedAt: string;
}

export type HoroscopeStatus = "idle" | "loading" | "done" | "error";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function useDailyHoroscope(opts: {
  /** Only build a reading once the person has a chart. */
  enabled: boolean;
  /** Used for the day cache key; null falls back to a date-only key, as before. */
  userId: string | null;
  userName: string | null;
  /** Called with the saved chart and today's transits once they load. */
  onChartLoaded?: (chart: any, transits: any) => void;
}): { horoscope: DailyHoroscope | null; status: HoroscopeStatus; upgrading: boolean } {
  const { enabled, userName } = opts;
  const currentUserId = opts.userId;
  const { tier, loading: tierLoading } = useTier();
  const [horoscope, setHoroscope] = useState<DailyHoroscope | null>(null);
  const [horoscopeStatus, setHoroscopeStatus] = useState<HoroscopeStatus>("idle");
  const [horoscopeUpgrading, setHoroscopeUpgrading] = useState<boolean>(false);
  const onChartLoadedRef = useRef(opts.onChartLoaded);
  onChartLoadedRef.current = opts.onChartLoaded;

  const today = useMemo(() => new Date(), []);
  // Local date string for cache keys — avoids UTC rollover mid-evening
  const todayLocal = useMemo(() => {
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, [today]);
  const moon = useMemo(() => getMoonPhase(today), [today]);
  const season = useMemo(() => getCurrentZodiacSeason(today), [today]);
  const nakshatra = useMemo(() => getCurrentNakshatra(today), [today]);
  const planetaryDay = useMemo(() => PLANETARY_DAYS[today.getDay()], [today]);

  useEffect(() => {
    // Wait for the real tier before deciding which horoscope to build.
    //
    // useTier() starts at the literal "free" and only resolves after a
    // profiles round trip. This effect used to run on that placeholder: it
    // wrote the local fallback, marked the state "done", and only then checked
    // the tier — so by the time the real one arrived the guard on the first
    // line turned the re-run straight back around. Nothing ever reset the
    // status to "idle", and because only the AI path writes the day's cache,
    // nothing was cached either, so the same coin flip repeated on every cold
    // start. Out of onboarding it was not even a coin flip: hasChart is set
    // synchronously, so the race was lost every time.
    if (!enabled || tierLoading || horoscopeStatus !== "idle") return;

    // Check localStorage cache — horoscope persists for the whole day
    const todayKey = currentUserId ? `horoscope-v4-${currentUserId}-${todayLocal}` : `horoscope-v4-${todayLocal}`;
    try {
      const cached = localStorage.getItem(todayKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.horoscope) {
          setHoroscope(parsed);
          setHoroscopeStatus("done");
          return;
        }
      }
      // Clean up old days
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("horoscope-v4-") && k !== todayKey && (!currentUserId || k.includes(currentUserId))) {
          localStorage.removeItem(k);
        }
      }
    } catch { /* stale cache — refetch */ }

    // Celestial context comes from real sky data already on this page.
    const celestial = {
      moonPhase: moon.label,
      moonIllumination: moon.illumination,
      zodiacSeason: season.sign,
      seasonElement: season.element,
      planetaryDay: planetaryDay.day,
      planetaryDayPlanet: planetaryDay.planet,
      nakshatra: nakshatra.name,
      nakshatraQuality: nakshatra.quality,
    };

    // Best-effort: read the user's own signs from any cache so even the instant
    // (and offline) reading is personalized to THEIR chart — not identical for
    // everyone on the same day.
    let cachedBigThree: { sun: string; moon: string; rising: string } | undefined;
    try {
      const cr = sessionStorage.getItem("chartResult");
      if (cr) { const p = JSON.parse(cr); if (p?.bigThree?.sun) cachedBigThree = p.bigThree; }
      if (!cachedBigThree) {
        const cd = sessionStorage.getItem("mapped:chartData");
        if (cd) { const p = JSON.parse(cd); if (p?.bigThree?.sun) cachedBigThree = p.bigThree; }
      }
    } catch { /* ignore */ }

    // Populate INSTANTLY with a real reading from today's sky + their chart, then
    // upgrade to the fuller AI version in the background (generation can take ~10s).
    // This avoids a long spinner on the first open of the day. Status is "done"
    // so the section renders immediately; the upgrading flag drives a subtle hint.
    setHoroscope(buildFallbackHoroscope(celestial, cachedBigThree));
    setHoroscopeStatus("done");
    setHoroscopeUpgrading(true);

    // On any AI failure we keep a chart-personalized fallback (rebuilt with the
    // real big three once it loads), never a one-size-fits-all reading.
    const showFallback = (bigThree?: { sun: string; moon: string; rising: string }) => {
      console.warn("[horoscope] AI unavailable — using personalized local reading");
      setHoroscope(buildFallbackHoroscope(celestial, bigThree ?? cachedBigThree));
      setHoroscopeUpgrading(false);
    };

    async function doFetch() {
      try {
        const { data: { session: authSession } } = await supabase.auth.getSession();
        if (!authSession?.user) {
          showFallback();
          return;
        }

        // Use select("*") like every other page does — avoids column mismatch issues
        const { data: chartData, error: chartErr } = await supabase
          .from("charts")
          .select("*")
          .eq("user_id", authSession.user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (chartErr || !chartData?.big_three) {
          showFallback();
          return;
        }

        // The chart's own zodiac decides the transit zodiac — a sidereal natal
        // chart compared against tropical transits puts every aspect ~24° off.
        const system = chartSystemFromRow(chartData);

        // Try to get transits (optional)
        let transits = undefined;
        try {
          if (chartData.planets?.length) {
            const transitRes = await fetch("/api/transits", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                natalPlanets: chartData.planets,
                natalHouses: chartData.houses || [],
                transitDate: todayLocal,
                ...transitParams(system),
              }),
            });
            if (transitRes.ok) transits = await transitRes.json();
          }
        } catch { /* transits are a bonus */ }

        // Hand the chart and transits to the caller (Home keeps them for Dolly notes).
        onChartLoadedRef.current?.({
          bigThree: chartData.big_three,
          planets: chartData.planets || [],
          houses: chartData.houses || [],
          specialPoints: chartData.special_points || [],
          ascendant: chartData.ascendant || null,
          ...system,
        }, transits || null);

        // Persist chart + transits so journal prompts can use them
        try {
          sessionStorage.setItem("mapped:chartData", JSON.stringify({
            bigThree: chartData.big_three,
            planets: chartData.planets || [],
            lordOfYear: chartData.lord_of_year || undefined,
            ...system,
          }));
          if (transits?.transitAspects) {
            sessionStorage.setItem("mapped:transits", JSON.stringify(transits.transitAspects));
          }
        } catch { /* storage full or unavailable */ }

        // After a zodiac/house change in Account, today's server-cached reading
        // was written for the old chart — ask for a fresh one, once.
        let forceRefresh = false;
        try { forceRefresh = localStorage.getItem(FORCE_HOROSCOPE_KEY) === "1"; } catch { /* storage unavailable */ }

        const res = await authedFetch("/api/horoscope", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chart: {
              bigThree: chartData.big_three,
              planets: chartData.planets || [],
              houses: chartData.houses || [],
              aspects: chartData.aspects || [],
              specialPoints: chartData.special_points || [],
              ...system,
            },
            celestial,
            transits,
            userName: userName || undefined,
            userId: authSession.user.id,
            localDate: todayLocal,
            ...(forceRefresh ? { forceRefresh: true } : {}),
          }),
        });

        if (!res.ok) {
          showFallback(chartData.big_three as { sun: string; moon: string; rising: string });
          return;
        }

        const data = await res.json();
        if (forceRefresh) { try { localStorage.removeItem(FORCE_HOROSCOPE_KEY); } catch { /* */ } }
        setHoroscope(data);
        setHoroscopeStatus("done");
        setHoroscopeUpgrading(false);
        try { localStorage.setItem(todayKey, JSON.stringify(data)); } catch { /* quota */ }

      } catch {
        showFallback();
      }
    }

    // Free accounts keep the local reading and never call the AI route.
    //
    // This is not a degraded experience: buildFallbackHoroscope composes from
    // today's sky and their own Sun, Moon and Rising, so it is already specific
    // to this person on this day, and it is instant and works offline. Calling
    // the AI route for a free account would only earn a 402 and a visible
    // "upgrading" hint that never resolves.
    if (tier === "free") {
      setHoroscopeUpgrading(false);
      return;
    }

    doFetch();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, horoscopeStatus, tier, tierLoading]);

  // Give the phone's Home Screen and Lock Screen widgets today's reading once
  // it has settled (the AI version, or the local one when that's all there is).
  // Does nothing outside the iPhone and Android apps.
  useEffect(() => {
    if (!horoscope || horoscopeStatus !== "done" || horoscopeUpgrading) return;
    void syncWidgets({ horoscope, horoscopeDate: todayLocal });
  }, [horoscope, horoscopeStatus, horoscopeUpgrading, todayLocal]);

  return { horoscope, status: horoscopeStatus, upgrading: horoscopeUpgrading };
}
