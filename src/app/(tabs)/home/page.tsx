"use client";

/**
 * Home Tab — the daily hub.
 *
 * Layout is borrowed from the plant/wellness app reference:
 * - Greeting header
 * - Hero "folder" card — today's sky (moon phase + zodiac season), tappable
 * - Compact metric row (planetary day · nakshatra · element), each tappable
 * - Next full moon / new moon cards, tappable to open lore
 * - Widget grid below
 *
 * All celestial elements expand inline with detailed meaning.
 */

import { offerSupport } from "@/lib/supportCheck";
import ChartDidNotLoad from "@/components/ChartDidNotLoad";
import { chosenNameOf } from "@/lib/chosenName";
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSheetDismiss } from "@/lib/useSheetDismiss";
import { supabase } from "@/lib/supabase";
import { rememberedHome, rememberHome } from "@/lib/sessionGate";
import { greetingFor, greetingNameSize } from "@/lib/greeting";
import { useDailyHoroscope } from "@/lib/useDailyHoroscope";
import HoroscopePermission from "@/components/home/HoroscopePermission";
import { authedFetch } from "@/lib/authedFetch";
import { usePaywall } from "@/hooks/usePaywall";
import { useTier } from "@/components/TierProvider";
import TrialNote from "@/components/TrialNote";
import { BirthTimeRepromptBanner } from "@/components/BirthTimeCue";
import BirthdayBanner from "@/components/BirthdayBanner";
import FolderPop from "@/components/home/FolderPop";
import DeskMonthCalendar from "@/components/home/DeskMonthCalendar";
import DeskDayPanel from "@/components/home/DeskDayPanel";
import type { CelestialEvent } from "@/lib/celestialCalendar";
import PersonalDayCard from "@/components/home/PersonalDayCard";
import DeskQuoteBackdrop from "@/components/home/DeskQuoteBackdrop";
import { getPullUsageToday, incrementPullUsage } from "@/lib/tier";
import { getLocalEntries } from "@/lib/journal";
import { dailyPullId } from "@/lib/completionSync";
import { loadReadings, saveReading } from "@/components/tarot/journalStore";
import { JOURNAL_CHANGED_EVENT } from "@/lib/tarotJournal";
import { retrogradeAt } from "@/lib/astro/skyCalendar";

// ─── Almanac tip category preferences ──────────────────────────────────────
const ALMANAC_PREFS_KEY = "mapped:almanac-prefs";

const ALL_TIP_CATEGORIES = [
  { id: "Baby & Kids", icon: "👶", label: "Baby & Kids" },
  { id: "Hair & Beauty", icon: "💇", label: "Hair & Beauty" },
  { id: "Health", icon: "🩺", label: "Health" },
  { id: "Home", icon: "🏠", label: "Home" },
  { id: "Money", icon: "💰", label: "Money" },
  { id: "Relationships", icon: "💕", label: "Relationships" },
  { id: "Cooking & Preserving", icon: "🫙", label: "Cooking" },
  { id: "Fishing & Outdoors", icon: "🎣", label: "Outdoors" },
] as const;

const RITUAL_MODALITY_PREFS_KEY = "mapped:ritual-modalities";

function loadRitualModPrefs(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const stored = localStorage.getItem(RITUAL_MODALITY_PREFS_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return {};
}

function loadAlmanacPrefs(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const stored = localStorage.getItem(ALMANAC_PREFS_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  // Default: everything on
  const defaults: Record<string, boolean> = {};
  ALL_TIP_CATEGORIES.forEach((c) => (defaults[c.id] = true));
  return defaults;
}

function saveAlmanacPrefs(prefs: Record<string, boolean>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ALMANAC_PREFS_KEY, JSON.stringify(prefs));
  } catch {}
}
import {
  getMoonPhase,
  getCurrentZodiacSeason,
  getCurrentNakshatra,
  getNextMoonEvents,
  PLANETARY_DAYS,
  PLANETARY_DAY_CONTEXT,
  MOON_LORE,
  NEW_MOON_LORE,
  type MoonPhaseInfo,
  type ZodiacSeason,
  type NakshatraInfo,
  type PlanetaryDay,
  type NextMoonEvent,
} from "@/lib/celestialCalendar";
import { getDailyRituals, type ModalityPrefs } from "@/lib/rituals";
import { generateShareCard } from "@/lib/shareCard";
import { getDailyQuote } from "@/lib/dailyQuote";
import { ALL_CARDS, getCardImagePath, CARD_BACK_IMAGE } from "@/lib/tarot";
import Image from "next/image";
import FlipCard from "@/components/FlipCard";
import Link from "next/link";
import { ORACLE_DECKS, getDailyOracleCard } from "@/lib/oracleDecks";
import { useOracleAccess } from "@/lib/oracleAccess";
import { getCardSalt, mixDailySeed } from "@/lib/dailyCardSeed";
import { fetchSetting, saveSetting } from "@/lib/syncedSettings";
import { getDailyEnergy, eventSpanDay, eventPrepDue, getCelestialEvents } from "@/lib/celestialCalendar";
import { ritualsForEvent } from "@/lib/ritualCatalog";
import { getGoodForToday, getHoldOffToday } from "@/lib/almanacData";
import FolderCard from "@/components/FolderCard";
import RitualRecipe from "@/components/rituals/RitualRecipe";
import PanchangGrid from "@/components/PanchangGrid";
import StartHereCard from "@/components/StartHereCard";
import MoonPhaseIcon from "@/components/MoonPhaseIcon";
import MoonEventScreen from "@/components/MoonEventScreen";
import SolarEventScreen from "@/components/SolarEventScreen";
import { getTodaysMoonEvent, getTodaysSolarEvent } from "@/lib/celestialCalendar";
import { getCurrentMoonSign, getCurrentPlanetSign, getActiveRetrogrades } from "@/lib/astro/currentSky";
import { chartSystemFromRow, transitParams } from "@/lib/astro/vedic/system";
import { FORCE_HOROSCOPE_KEY } from "@/lib/chartSystemSync";
import { degreeInSign } from "@/lib/astro/degrees";



const PLANET_GLYPH: Record<string, string> = {
  Sun: "☉︎",
  Moon: "☽︎",
  Mars: "♂︎",
  Mercury: "☿︎",
  Jupiter: "♃︎",
  Venus: "♀︎",
  Saturn: "♄︎",
};

type HorizonEvent = {
  name: string;
  daysUntil: number;
  tradition: string;
  category: string;
  date: Date;
  description: string;
  ritualHint: string;
  element?: string;
};


/** Small caps label over each "On the horizon" card, matching Today's energy. */
function horizonEyebrow(category: string, tradition: string): string {
  const kind: Record<string, string> = { solar: "Turning point", eclipse: "Eclipse", festival: "Festival", season: "Season", planetary: "Planetary" };
  const k = kind[category] ?? "Coming up";
  if (!tradition || tradition === "astronomical" || tradition === "western") return k;
  return `${k} · ${tradition.charAt(0).toUpperCase()}${tradition.slice(1)}`;
}

/** Whole calendar days from today to a date: a morning eclipse tomorrow is "tomorrow", not two days off. */
function calendarDaysUntil(date: Date, today: Date): number {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(0, Math.round((day(date) - day(today)) / 86400000));
}

export default function HomeTab() {
  const router = useRouter();
  const { gate, PaywallModal } = usePaywall();
  const { tier, loading: tierLoading } = useTier();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  // Seen already in this tab (lib/sessionGate): start from it instead of a
  // spinner. loadUser below still runs and corrects anything that changed.
  const [remembered] = useState(() => rememberedHome());
  const [userName, setUserName] = useState<string | null>(remembered?.userName ?? null);
  const [hasChart, setHasChart] = useState(remembered?.hasChart ?? false);
  const [isLoading, setIsLoading] = useState(!remembered);
  // Asking for the chart failed, which is not the same as having none.
  const [chartFailed, setChartFailed] = useState(false);
  const [openFolder, setOpenFolder] = useState<string | null>(null);
  // Laptop only: the calendar day open in the side column, in place of "On the horizon".
  const [deskDay, setDeskDay] = useState<{ date: Date; events: CelestialEvent[] } | null>(null);
  const toggleFolder = (id: string) => setOpenFolder(prev => prev === id ? null : id);
  const [horoscopeError, setHoroscopeError] = useState<string>("");
  const [journalPrompt, setJournalPrompt] = useState<string | null>(null);
  const [journalPromptContext, setJournalPromptContext] = useState<string>("");
  // journalPromptLoading removed — prompt now generates on journal page
  const [shareLoading, setShareLoading] = useState(false);
  const [showMoonBanner, setShowMoonBanner] = useState<boolean | null>(null);
  const [showMoonEvent, setShowMoonEvent] = useState(false);
  const [showSolarBanner, setShowSolarBanner] = useState<boolean | null>(null);
  const [showSolarEvent, setShowSolarEvent] = useState(false);
  const [showRetroBanner, setShowRetroBanner] = useState<boolean | null>(null);
  const [pullDeck, setPullDeck] = useState<"tarot" | "oracle">("tarot");
  const [expandedCard, setExpandedCard] = useState<"tarot" | "oracle" | null>(null);
  /**
   * Push the reading sheet down to put it away.
   *
   * Only one sheet is ever open, so both share this. The grab handle at the
   * top of the sheet was drawn from the start and did nothing — the only ways
   * out were a 10px "collapse" link and the backdrop behind it.
   */
  const sheetSwipe = useSheetDismiss(() => setExpandedCard(null));
  const [copiedShare, setCopiedShare] = useState<"tarot" | "oracle" | null>(null);
  const [shareSaid, setShareSaid] = useState("");
  // Which oracle decks this account owns, and which one it pulls from. The
  // choice itself lives in Settings → Oracle deck; the home screen only reads
  // it. See lib/oracleAccess.
  const oracle = useOracleAccess();
  const oracleDeckId = oracle.activeId;

  // Save pull state
  const [savingPull, setSavingPull] = useState<"tarot" | "oracle" | null>(null);
  const [pullNotes, setPullNotes] = useState("");
  const [savedToday, setSavedToday] = useState({ tarot: false, oracle: false });
  const [generatingNotes, setGeneratingNotes] = useState(false);
  const [notesProblem, setNotesProblem] = useState(false);

  // A pull saved earlier today, here or on another device, is still saved
  // after leaving and coming back. The button used to offer it again.
  useEffect(() => {
    const check = () => {
      const d = new Date();
      const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const ids = new Set(loadReadings(currentUserId).map((r) => r.id));
      setSavedToday({ tarot: ids.has(dailyPullId("tarot", day, currentUserId)), oracle: ids.has(dailyPullId("oracle", day, currentUserId)) });
    };
    check();
    window.addEventListener(JOURNAL_CHANGED_EVENT, check);
    return () => window.removeEventListener(JOURNAL_CHANGED_EVENT, check);
  }, [currentUserId]);

  // Journal today check
  const [todayHasEntry, setTodayHasEntry] = useState(false);

  // Store chart + transits for Dolly note generation
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chartRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const transitsRef = useRef<any>(null);


  // Card pull state — remember reveals for today (use local date, not UTC)
  // Initialise as false (matching SSR) then hydrate from localStorage in useEffect
  // to avoid Next.js hydration mismatch that causes blank renders.
  const [tarotRevealed, setTarotRevealed] = useState(false);
  const [oracleRevealed, setOracleRevealed] = useState(false);
  const [cardStateHydrated, setCardStateHydrated] = useState(false);
  // Per-account salt for the daily draw — resolved before the card UI shows so
  // the card identity never swaps mid-view. Without it every account drew the
  // identical card (the seed was date-only).
  const [cardSalt, setCardSalt] = useState(0);

  useEffect(() => {
    try {
      const d = new Date();
      const dateKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      if (localStorage.getItem(`mapped:tarot-revealed-${dateKey}`) === "1") {
        setTarotRevealed(true);
      }
      if (localStorage.getItem(`mapped:oracle-revealed-${dateKey}`) === "1") {
        setOracleRevealed(true);
      }
    } catch { /* SSR or localStorage unavailable */ }
    getCardSalt()
      .then(setCardSalt)
      .catch(() => { /* keep 0 — date-only fallback */ })
      .finally(() => setCardStateHydrated(true));
  }, []);

  // Generate notes from Dolly via API
  const generateDollyNotes = useCallback(async (cardName: string, keywords: string, meaning: string) => {
    setGeneratingNotes(true);
    setNotesProblem(false);
    try {
      const res = await authedFetch("/api/dolly/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardName,
          keywords,
          meaning,
          chart: chartRef.current || undefined,
          transits: transitsRef.current || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      const text = await res.text();
      // The API streams — parse the full text
      const lines = text.split("\n").filter(l => l.startsWith("data: "));
      let full = "";
      for (const line of lines) {
        const payload = line.slice(6);
        if (payload === "[DONE]") break;
        try {
          const parsed = JSON.parse(payload);
          full += parsed.choices?.[0]?.delta?.content || parsed.content || parsed.text || "";
        } catch {
          full += payload;
        }
      }
      if (!full.trim()) throw new Error("empty");
      // Added under what the person typed, never over it.
      setPullNotes((typed) => (typed.trim() ? `${typed.trimEnd()}\n\n${full.trim()}` : full.trim()));
    } catch {
      // Said beside the note: it used to be written into it, and saved with it.
      setNotesProblem(true);
    }
    setGeneratingNotes(false);
  }, []);

  // Today's celestial snapshot (memoized per render — cheap)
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
  const planetaryDay = useMemo(() => {
    const idx = today.getDay(); // 0 = Sunday
    return PLANETARY_DAYS[idx];
  }, [today]);
  const nextMoons = useMemo(() => getNextMoonEvents(today), [today]);
  const todaysMoonEvent = useMemo(() => getTodaysMoonEvent(today), [today]);

  // Auto-show moon event banner on the day the moon event actually happens.
  //
  // Not on every day the moon READS as new or full — that is about three days
  // either side, and an uninvited banner three days running is nagging. The
  // moon page stays reachable across all of them (see the moon card's onClick);
  // it is only this banner that waits for the exact day.
  useEffect(() => {
    if (!todaysMoonEvent?.isPeak) { setShowMoonBanner(false); return; }
    const dismissKey = `mapped:moon-banner-dismissed-${todayLocal}`;
    let dismissed = false;
    try { dismissed = localStorage.getItem(dismissKey) === "1"; } catch {}
    setShowMoonBanner(!dismissed);
  }, [todaysMoonEvent, todayLocal]);

  // When user closes moon banner, mark it dismissed for today
  const handleCloseMoonBanner = useCallback(() => {
    setShowMoonBanner(false);
    try { localStorage.setItem(`mapped:moon-banner-dismissed-${todayLocal}`, "1"); } catch {}
  }, [todayLocal]);

  // Solstice / equinox — the solar wheel of the year, surfaced like moon events.
  const todaysSolarEvent = useMemo(() => getTodaysSolarEvent(today), [today]);

  useEffect(() => {
    if (!todaysSolarEvent) { setShowSolarBanner(false); return; }
    const dismissKey = `mapped:solar-banner-dismissed-${todayLocal}`;
    let dismissed = false;
    try { dismissed = localStorage.getItem(dismissKey) === "1"; } catch {}
    setShowSolarBanner(!dismissed);
  }, [todaysSolarEvent, todayLocal]);

  const handleCloseSolarBanner = useCallback(() => {
    setShowSolarBanner(false);
    try { localStorage.setItem(`mapped:solar-banner-dismissed-${todayLocal}`, "1"); } catch {}
  }, [todayLocal]);

  // Retrogrades — surface the "event" retrogrades everyone tracks (Mercury,
  // Venus, Mars, Jupiter, Saturn). The slow outer planets are retrograde ~40%
  // of the year, so they only appear as context, never as the trigger.
  const activeRetrogrades = useMemo(() => getActiveRetrogrades(today), [today]);
  const bannerRetrogrades = useMemo(
    () => activeRetrogrades.filter((r) => ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"].includes(r.planet)),
    [activeRetrogrades]
  );
  const retroDismissKey = useMemo(
    () => `mapped:retro-banner-dismissed-${bannerRetrogrades.map((r) => {
      // With the month it began: closing one Mercury retrograde used to hide
      // every Mercury retrograde after it.
      const began = retrogradeAt(r.planet, today)?.start;
      return began ? `${r.planet}${began.toISOString().slice(0, 7)}` : r.planet;
    }).join("-")}`,
    [bannerRetrogrades, today]
  );

  useEffect(() => {
    if (bannerRetrogrades.length === 0) { setShowRetroBanner(false); return; }
    let dismissed = false;
    try { dismissed = localStorage.getItem(retroDismissKey) === "1"; } catch {}
    setShowRetroBanner(!dismissed);
  }, [bannerRetrogrades, retroDismissKey]);

  const handleCloseRetroBanner = useCallback(() => {
    setShowRetroBanner(false);
    try { localStorage.setItem(retroDismissKey, "1"); } catch {}
  }, [retroDismissKey]);

  // Deterministic daily seed — same value all day, changes at midnight
  // Per-(user, day) seed — same card all day for one account, different across
  // accounts (cardSalt mixes in the user id / device salt).
  const dailySeed = useMemo(() => mixDailySeed(today, cardSalt), [today, cardSalt]);

  // Daily quote (cached in localStorage)
  const dailyQuote = useMemo(() => {
    const cacheKey = `mapped:quote-${todayLocal}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) return JSON.parse(cached) as { text: string; reason: string };
      // Clean old cache
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k?.startsWith("mapped:quote-") && k !== cacheKey) localStorage.removeItem(k);
      }
    } catch { /* proceed */ }
    const result = getDailyQuote(today);
    const val = { text: result.quote.text, reason: result.reason };
    try { localStorage.setItem(cacheKey, JSON.stringify(val)); } catch { /* full */ }
    return val;
  }, [today]);

  // Daily tarot card (deterministic per day)
  const dailyTarot = useMemo(() => {
    const idx = dailySeed % ALL_CARDS.length;
    return ALL_CARDS[idx];
  }, [dailySeed]);

  // Daily oracle card (deterministic per day, from the deck they own).
  // Null when the account owns no oracle deck yet — there is no deck to draw
  // from, and falling back to one they do not own would be showing them
  // something they have not got.
  const dailyOracle = useMemo(() => {
    if (!oracleDeckId) return null;
    return getDailyOracleCard(oracleDeckId, dailySeed);
  }, [dailySeed, oracleDeckId]);

  // Preload today's card faces so the reveal is instant (no post-flip image load lag).
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const t = getCardImagePath(dailyTarot.id);
      if (t) { const im = new window.Image(); im.src = t; }
      if (dailyOracle?.image) { const io = new window.Image(); io.src = dailyOracle.image; }
    } catch { /* ignore */ }
  }, [dailyTarot, dailyOracle]);

  // Upcoming celestial events (next 30 days, skip raw moon events since we show those separately)
  // Holidays already under way that run several nights (Saturnalia, the
  // rough nights) come first, with which night it is; then what's ahead.
  const upcomingEvents = useMemo(() => {
    const energy = getDailyEnergy(today);
    const running = energy.currentEvents.filter(e => e.category !== "moon" && !!e.endDate);
    const ahead = energy.upcomingEvents.filter(e => e.category !== "moon");
    return [...running, ...ahead]
      .slice(0, 6)
      .map((event) => {
        const eventDate = new Date(event.date);
        const daysUntil = calendarDaysUntil(eventDate, today);
        return {
          name: event.name,
          daysUntil,
          tradition: event.tradition,
          category: event.category,
          date: eventDate,
          description: event.description,
          ritualHint: event.ritualHint,
          element: event.element,
          span: eventSpanDay(event, today),
          prep: eventPrepDue(event, today) ? event.prep : undefined,
          rituals: ritualsForEvent(event.ritualEvent).slice(0, 3),
        };
      });
  }, [today]);

  // "On the horizon" lists only the big sky events: eclipses, solstices and
  // equinoxes (the next full and new moon have their own cards above them).
  // Festivals stay on the calendar and open from there.
  const horizonEvents = useMemo(() => {
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const isBig = (e: CelestialEvent) =>
      /eclipse/i.test(e.name) || ((e.category === "solar" || e.category === "season") && /solstice|equinox/i.test(e.name));
    return [...getCelestialEvents(today.getFullYear()), ...getCelestialEvents(today.getFullYear() + 1)]
      .filter((e) => isBig(e) && e.date >= start)
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .slice(0, 3)
      .map((event) => {
        const eventDate = new Date(event.date);
        const daysUntil = calendarDaysUntil(eventDate, today);
        return {
          name: event.name,
          daysUntil,
          tradition: event.tradition,
          category: /eclipse/i.test(event.name) ? "eclipse" : event.category,
          date: eventDate,
          description: event.description,
          ritualHint: event.ritualHint,
          element: event.element,
          span: eventSpanDay(event, today),
          prep: eventPrepDue(event, today) ? event.prep : undefined,
          rituals: ritualsForEvent(event.ritualEvent ?? (/eclipse/i.test(event.name) ? "eclipse" : undefined)).slice(0, 3),
        };
      });
  }, [today]);

  const dateStr = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const greeting = greetingFor(today);

  useEffect(() => {
    async function loadUser() {
      // Whose Home this is, before anything is saved. Straight after sign-up
      // the shortcut below used to return without it, so a pull saved then
      // went to a list that belongs to nobody.
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) setCurrentUserId(session.user.id);
      } catch { /* the lookup below reports it */ }

      const stored = sessionStorage.getItem("chartResult");
      if (stored) {
        try {
          const data = JSON.parse(stored);
          setUserName(data.name);
          setHasChart(true);
        } catch { /* corrupted session data — ignore */ }
        setIsLoading(false);
        return;
      }

      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setCurrentUserId(session.user.id);
          // Prefer the account name (set during sign-up) over the chart subject name
          const accountName = chosenNameOf(session.user);

          const { data: profile, error: profileErr } = await supabase
            .from("profiles")
            .select("onboarding_completed")
            .eq("id", session.user.id)
            .single();
          if (!profileErr && profile && profile.onboarding_completed === false) {
            router.replace("/onboarding");
            return;
          }

          const { data, error: chartErr } = await supabase
            .from("charts")
            .select("name")
            .eq("user_id", session.user.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (chartErr) setChartFailed(true);

          if (data) {
            setUserName(accountName || data.name);
            setHasChart(true);
            rememberHome(session.user.id, accountName || data.name, true);
          } else if (accountName) {
            setUserName(accountName);
          }
        }
      } catch {
        // Supabase unreachable — show the page with universal content
        console.warn("Could not reach Supabase — showing default home view");
        setChartFailed(true);
      }
      setIsLoading(false);
    }

    loadUser();

    // Check if today's journal entry exists
    try {
      const todayStr = new Date().toLocaleDateString("en-CA");
      const localEntries = getLocalEntries();
      const hasToday = localEntries.some((e) => {
        const d = e.created_at || e.date;
        return d && new Date(d).toLocaleDateString("en-CA") === todayStr;
      });
      setTodayHasEntry(hasToday);
      // Written on another device: only the account knows. Home went on
      // offering a check-in that was already done.
      if (!hasToday) void (async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;
        const { data } = await supabase.from("journal_entries").select("client_id")
          .eq("user_id", session.user.id).eq("date", todayStr).limit(1);
        if (data?.length) setTodayHasEntry(true);
      })().catch(() => { /* offline: what's on this device stands */ });
    } catch {}
  }, [router]);

  // No chart yet → onboarding. This has to be an effect, not a call in the
  // render body: navigating during render updates the Router while HomeTab is
  // still rendering, which React reports as "Cannot update a component (Router)
  // while rendering a different component". The render path below shows a
  // spinner for the frame or two before the redirect lands.
  useEffect(() => {
    if (!isLoading && !hasChart && !chartFailed) router.replace("/onboarding");
  }, [isLoading, hasChart, chartFailed, router]);

  // Today's horoscope — shared with the desktop Today page (useDailyHoroscope).
  // Today's "good for" and "hold off on" lines, the same ones the Almanac
  // shows. Worked out after mount so the server and phone never disagree.
  const [almanacToday, setAlmanacToday] = useState<{ good: string[]; hold: string[] } | null>(null);
  useEffect(() => {
    const now = new Date();
    setAlmanacToday({
      good: getGoodForToday(now).activities.slice(0, 3).map((a) => a.activity),
      hold: getHoldOffToday(now).items.slice(0, 3).map((a) => a.activity),
    });
  }, []);

  const { horoscope, status: horoscopeStatus, upgrading: horoscopeUpgrading, needsPermission, permissionAnswered } = useDailyHoroscope({
    enabled: hasChart,
    userId: currentUserId,
    userName,
    onChartLoaded: (chart, transits) => { chartRef.current = chart; transitsRef.current = transits; },
  });


  // Moon sign label (sidereal, from almanac data or celestial calendar)
  const moonSignLabel = useMemo(() => {
    return getCurrentMoonSign(today).full;
  }, [today]);

  // Venus sign (accurate, via astronomy-engine)
  const venusSign = useMemo(() => {
    return getCurrentPlanetSign("Venus", today).full;
  }, [today]);

  // Next major upcoming event for "Next Up" banner
  const nextUpEvent = useMemo(() => {
    if (upcomingEvents.length > 0) return upcomingEvents[0];
    return null;
  }, [upcomingEvents]);

  const currentMoonSign = useMemo(() => getCurrentMoonSign(today), [today]);

  if (isLoading) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    );
  }

  if (!hasChart && chartFailed) return <ChartDidNotLoad />;

  // First name only — greeting feels more personal
  const firstName = userName?.split(" ")[0] ?? null;

  // Today's check-in and "Go deeper with Dolly". Shared by the phone buttons
  // under the reading and the laptop buttons in the greeting bar.
  const beginCheckIn = () => {
    if (todayHasEntry) {
      router.push("/journal");
      return;
    }
    // Navigate immediately — never block on an API call
    if (journalPrompt) {
      router.push(`/journal?prompt=${encodeURIComponent(journalPrompt)}&context=${encodeURIComponent(journalPromptContext)}`);
    } else if (horoscope?.horoscope) {
      // Pass celestial context so journal page can generate prompt in background
      const ctx = encodeURIComponent(JSON.stringify({
        horoscope: horoscope.horoscope,
        celestial: { moonPhase: moon.label, zodiacSeason: season.sign, planetaryDay: planetaryDay.day, nakshatra: nakshatra.name, nakshatraQuality: nakshatra.quality },
        userName: firstName || undefined,
      }));
      router.push(`/journal?generatePrompt=${ctx}`);
    } else {
      router.push("/journal");
    }
  };
  const goDeeperWithDolly = () => {
    if (horoscope) {
      const dollyContext = `Here's my horoscope for today: "${horoscope.horoscope}" — Vibes: ${horoscope.vibes.join(", ")}. Help me go deeper into what this means for me today.`;
      sessionStorage.setItem("dolly-context", dollyContext);
    }
    router.push("/dolly");
  };

  // If no chart exists yet, redirect to onboarding — never show a half-state home page
  if (!hasChart) {
    return (
      <main className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="w-6 h-6 border-2 border-brass/30 border-t-brass rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    );
  }

  return (
    <>
      <style>{`@keyframes cardFlip { from { transform: rotateY(0deg); } to { transform: rotateY(180deg); } }`}</style>
      <main className="desk-today w-full max-w-lg lg:max-w-none mx-auto px-5 pt-2 pb-32 lg:px-0 lg:pt-2">

        {/* ── Intro: hero + banners (full-width, centered on desktop) ── */}
        <div>
        {/* ─── Birth time re-prompt banner ─── */}
        <BirthTimeRepromptBanner />

        {/* ─── Moon + Greeting hero block ─── */}
        <div className="desk-strip flex flex-col items-center mb-8 lg:flex-row lg:items-center lg:gap-7 lg:px-8 lg:py-5 lg:mb-6 lg:rounded-3xl">
          {/* Moon */}
          <button
            type="button"
            onClick={() => todaysMoonEvent ? setShowMoonEvent(true) : toggleFolder("moon-phase")}

            className="active:scale-95 transition-transform -mb-4 lg:mb-0 lg:shrink-0 lg:[&_img]:!w-[120px] lg:[&_img]:!h-[120px]"
          >
            <MoonPhaseIcon phase={moon.label} size={280} />
          </button>

          <div className="flex flex-col items-center lg:items-start lg:flex-1 lg:min-w-0">
          {/* Greeting — the page's single h1; name styled inline as a span */}
          <h1 className="flex flex-col items-center lg:items-start" style={{ color: "var(--foreground)" }}>
            <span
              className="text-[32px] lg:text-[34px] leading-[1.1] tracking-[0.14em] uppercase"
              style={{ fontFamily: "var(--font-greeting)", fontWeight: 400 }}
            >
              {greeting}.
            </span>
            {firstName && (
              /* A long name must never run off the screen or into the greeting.
                 The script face is wide, so the size steps down with length,
                 the line height leaves room for its tall loops, and a name
                 with no spaces may still wrap rather than overflow. */
              <span
                className="leading-[1.18] mt-1 max-w-full px-4 text-center lg:px-0 lg:text-left"
                style={{
                  fontFamily: "var(--font-script)",
                  fontWeight: 400,
                  color: "var(--brass)",
                  fontSize: greetingNameSize(firstName),
                  overflowWrap: "anywhere",
                }}
              >
                {firstName}
              </span>
            )}
          </h1>
          <p
            className="text-[12px] lg:text-[15px] tracking-[0.08em] mt-2"
            style={{ fontFamily: "var(--font-greeting-line)", color: "var(--foreground)", opacity: 0.72 }}
          >
            {moon.label.toLowerCase()} · moon in {currentMoonSign.full.toLowerCase()}
          </p>
          </div>

          {/* Laptop: today's two actions sit in the greeting bar */}
          <div className="hidden lg:flex flex-col gap-2.5 shrink-0">
            <button type="button" onClick={beginCheckIn} className="desk-cta min-h-[50px] px-7 rounded-full flex items-center justify-center gap-2 text-[16px] font-semibold active:scale-[0.97] transition-all" style={{ fontFamily: "var(--font-ui)" }}>
              {todayHasEntry ? "Today\u2019s check-in is done" : <>Begin today&apos;s check-in <span aria-hidden="true">&rarr;</span></>}
            </button>
            <button type="button" onClick={goDeeperWithDolly} className="desk-cta-2 min-h-[50px] px-7 rounded-full text-[16px] font-semibold active:scale-[0.97] transition-all" style={{ fontFamily: "var(--font-ui)" }}>
              Go deeper with Dolly
            </button>
          </div>
        </div>

        {/* ─── Happy birthday (only on their birthday, closable) ─── */}
        <BirthdayBanner />

        {/* ─── First-session orientation (new users only, dismissible) ─── */}
        <StartHereCard />

        {/* ─── Trial days left / trial ended (renders nothing for paid accounts) ─── */}
        <TrialNote className="text-center mb-6" />

        {/* ─── Moon phase inline expansion ─── */}
        {openFolder === "moon-phase" && (<FolderPop title={moon.label} eyebrow={"Tonight's moon"} onClose={() => setOpenFolder(null)}>{(() => {
          const a = moon.almanac;
          return (
            <div className="rounded-2xl px-5 py-5 mb-6 space-y-4" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)" }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] font-medium" style={{ color: "var(--foreground-on-card-muted)" }}>
                    {moon.illumination}% illuminated · {planetaryDay.day} belongs to {planetaryDay.planet === "Sun" || planetaryDay.planet === "Moon" ? `the ${planetaryDay.planet}` : planetaryDay.planet}
                  </p>
                  <p className="text-[20px] font-medium mt-1" style={{ fontFamily: "var(--font-heading)", color: "var(--foreground-on-card)" }}>
                    {moon.emoji} {moon.label}
                  </p>
                </div>
                <button type="button" onClick={() => toggleFolder("moon-phase")} className="w-8 h-8 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full" style={{ background: "rgba(255,255,255,0.06)" }} aria-label="Close">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--foreground-on-card)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>

              <div className="h-px" style={{ backgroundColor: "var(--border-card)" }} />

              <p className="text-[13px] italic leading-relaxed" style={{ color: "var(--foreground-on-card-muted)" }}>{moon.energy}</p>

              {/* Best for / Avoid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl p-3" style={{ backgroundColor: "rgba(122,138,184,0.12)", border: "1px solid rgba(122,138,184,0.25)" }}>
                  <p className="text-[9px] uppercase tracking-[0.2em] font-bold mb-1.5" style={{ color: "var(--sage)" }}>Good for</p>
                  {a.bestFor.map((item: string, i: number) => (
                    <p key={i} className="text-[13px] leading-snug" style={{ color: "var(--foreground-on-card)" }}>+ {item}</p>
                  ))}
                </div>
                <div className="rounded-xl p-3" style={{ backgroundColor: "rgba(255,255,255,0.04)", border: "1px solid var(--border-card)" }}>
                  <p className="text-[9px] uppercase tracking-[0.2em] font-bold mb-1.5" style={{ color: "var(--foreground-on-card-muted)" }}>Avoid</p>
                  {a.avoid.map((item: string, i: number) => (
                    <p key={i} className="text-[13px] leading-snug" style={{ color: "var(--foreground-on-card)" }}>- {item}</p>
                  ))}
                </div>
              </div>

              {/* Folk wisdom */}
              <div className="rounded-xl p-4" style={{ backgroundColor: "rgba(255,255,255,0.04)", border: "1px solid var(--border-card)" }}>
                <p className="text-[10px] uppercase tracking-[0.2em] font-bold mb-2" style={{ color: "var(--foreground-on-card-muted)" }}>Folk wisdom</p>
                <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{a.folkWisdom}</p>
                <p className="text-[12px] leading-relaxed italic mt-2" style={{ color: "var(--foreground-on-card-muted)" }}>{a.weatherLore}</p>
              </div>
            </div>
          );
        })()}</FolderPop>)}

        {/* ─── New/Full Moon banner ─── */}
        {showMoonBanner && todaysMoonEvent && (() => {
          const lore = todaysMoonEvent.lore;
          const isNew = todaysMoonEvent.kind === "new";
          const title = isNew
            ? `New Moon in ${todaysMoonEvent.zodiacSign}`
            : (todaysMoonEvent.moonName || `Full Moon in ${todaysMoonEvent.zodiacSign}`);
          return (
            <div
              className="relative rounded-2xl px-5 py-5 mb-8 overflow-hidden"
              style={{
                background: isNew
                  ? "linear-gradient(135deg, #181F30 0%, #14110E 100%)"
                  : "linear-gradient(135deg, #2a1f0e 0%, #181F30 100%)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              {/* Close button */}
              <button
                type="button"
                onClick={handleCloseMoonBanner}
                className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full active:scale-90 transition-transform"
                style={{ background: "rgba(255,255,255,0.08)" }}
                aria-label="Dismiss moon banner"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>

              {/* Emoji + title */}
              <div className="flex items-center gap-3 mb-3">
                {/* A painted Moon, not an emoji, matching the Almanac. The
                    Cold Moon's snowflake read as a weather icon. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={isNew ? "/moons/new-moon.webp" : "/moons/full-moon.webp"}
                  alt=""
                  aria-hidden="true"
                  width={36}
                  height={36}
                  style={{ width: 36, height: 36, borderRadius: "50%", flexShrink: 0 }}
                />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.12em] mb-0.5"
                     style={{ color: "rgba(255,255,255,0.4)", fontFamily: "var(--font-ui)" }}>
                    Tonight
                  </p>
                  <p className="text-[18px] font-medium" style={{ color: "#f0e6d2", fontFamily: "var(--font-heading)" }}>
                    {title}
                  </p>
                </div>
              </div>

              {/* Energy / meaning */}
              {lore?.energy && (
                <p className="text-[13px] leading-[1.6] mb-4"
                   style={{ color: "rgba(240,230,210,0.75)", fontFamily: "var(--font-body)" }}>
                  {lore.energy}
                </p>
              )}

              {/* Learn more button */}
              <button
                type="button"
                onClick={() => setShowMoonEvent(true)}
                className="text-[12px] tracking-[0.06em] px-4 py-2 rounded-full active:scale-95 transition-transform"
                style={{
                  background: "rgba(196,106,69,0.2)",
                  color: "#c46a45",
                  border: "1px solid rgba(196,106,69,0.25)",
                  fontFamily: "var(--font-display)",
                }}
                aria-label="View full moon event details"
              >
                Explore this moon →
              </button>
            </div>
          );
        })()}

        {/* ─── Solstice / Equinox banner ─── */}
        {showSolarBanner && todaysSolarEvent && (() => {
          const warm = todaysSolarEvent.kind === "winter-solstice"
            ? "linear-gradient(135deg, #161334 0%, #0a0a18 100%)"
            : "linear-gradient(135deg, #3a2410 0%, #1f1408 100%)";
          const accent = todaysSolarEvent.kind === "winter-solstice" ? "#B4BDD8" : "#e0a458";
          return (
            <div className="relative rounded-2xl px-5 py-5 mb-8 overflow-hidden"
              style={{ background: warm, border: "1px solid rgba(255,255,255,0.08)" }}>
              <button
                type="button"
                onClick={handleCloseSolarBanner}
                className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full active:scale-90 transition-transform"
                style={{ background: "rgba(255,255,255,0.08)" }}
                aria-label="Dismiss solstice banner"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>

              <div className="flex items-center gap-3 mb-3">
                {/* The same painted sun the takeover screen opens with, rather
                    than the ☀︎ glyph, so the banner and the screen it leads to
                    are visibly the same event. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/learn/almanac-sunday-sun.webp"
                  alt=""
                  aria-hidden="true"
                  width={44}
                  height={44}
                  style={{ width: 44, height: 44, objectFit: "contain", flexShrink: 0 }}
                />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.12em] mb-0.5"
                     style={{ color: "rgba(255,255,255,0.4)", fontFamily: "var(--font-ui)" }}>
                    Today · {todaysSolarEvent.dayType}
                  </p>
                  <p className="text-[18px] font-medium" style={{ color: "#f0e6d2", fontFamily: "var(--font-heading)" }}>
                    {todaysSolarEvent.name}
                  </p>
                </div>
              </div>

              <p className="text-[13px] leading-[1.6] mb-4"
                 style={{ color: "rgba(240,230,210,0.75)", fontFamily: "var(--font-body)" }}>
                {todaysSolarEvent.ritualHint}
              </p>

              <button
                type="button"
                onClick={() => setShowSolarEvent(true)}
                className="text-[12px] tracking-[0.06em] px-4 py-2 rounded-full active:scale-95 transition-transform"
                style={{ background: `${accent}33`, color: accent, border: `1px solid ${accent}44`, fontFamily: "var(--font-display)" }}
                aria-label="View full solstice event details"
              >
                Explore this turning point →
              </button>
            </div>
          );
        })()}

        {/* ─── Retrograde banner ─── */}
        {showRetroBanner && bannerRetrogrades.length > 0 && (() => {
          const head = bannerRetrogrades[0];
          const others = activeRetrogrades.filter((r) => r.planet !== head.planet);
          return (
            <div
              className="desk-sky relative rounded-2xl px-5 py-5 mb-8 overflow-hidden"
              style={{ background: "linear-gradient(135deg, #221C16 0%, #14110E 100%)", border: "1px solid rgba(255,255,255,0.08)" }}
            >
              <button
                type="button"
                onClick={handleCloseRetroBanner}
                className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full active:scale-90 transition-transform"
                style={{ background: "rgba(255,255,255,0.08)" }}
                aria-label="Dismiss retrograde banner"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>

              <div className="desk-sky-head flex items-center gap-3 mb-3">
                <span className="desk-sky-glyph text-[26px]" style={{ color: "#B4BDD8" }} aria-hidden="true">℞</span>
                <div>
                  <p className="desk-sky-eyebrow text-[11px] uppercase tracking-[0.12em] mb-0.5" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "var(--font-ui)" }}>
                    In the sky now
                  </p>
                  <p className="desk-sky-title text-[18px] font-medium" style={{ color: "#f0e6d2", fontFamily: "var(--font-heading)" }}>
                    {head.planet} Retrograde in {head.sign}
                  </p>
                </div>
              </div>

              <p className="desk-sky-body text-[13px] leading-[1.6] mb-3" style={{ color: "rgba(240,230,210,0.75)", fontFamily: "var(--font-body)" }}>
                {head.meaning}
              </p>

              {others.length > 0 && (
                <p className="desk-sky-others text-[11px] mb-4" style={{ color: "rgba(240,230,210,0.45)" }}>
                  Also retrograde: {others.map((r) => `${r.planet} in ${r.sign}`).join(" · ")}
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  try { sessionStorage.setItem("dolly-context", `I want to understand the current ${head.planet} retrograde in ${head.sign} and how it affects me specifically based on my chart.`); } catch {}
                  router.push("/dolly");
                }}
                className="desk-sky-cta text-[12px] tracking-[0.06em] px-4 py-2 rounded-full active:scale-95 transition-transform"
                style={{ background: "rgba(180,189,216,0.18)", color: "#B4BDD8", border: "1px solid rgba(180,189,216,0.28)", fontFamily: "var(--font-display)" }}
                aria-label="Ask Dolly about this retrograde"
              >
                Ask Dolly what it means for you →
              </button>
            </div>
          );
        })()}

        </div>{/* ── end intro ── */}

        {/* ── Desktop two-column feed ── */}
        <div className="lg:grid lg:grid-cols-3 lg:gap-5 lg:items-stretch">
        {/* ── Left column: the daily digest (on a laptop its pieces join the grid) ── */}
        <div className="lg:contents">
        {/* ─── Reading card ─── */}
        <div
          className="desk-reading rounded-2xl px-6 py-7 mb-8 lg:mb-0 lg:col-span-2 lg:row-start-1 lg:px-9 lg:pt-8"
          style={{ backgroundColor: "var(--plum)" }}
        >
          <p
            className="text-[9px] lg:text-[12px] lg:tracking-[0.14em] tracking-[0.25em] uppercase font-medium mb-4"
            style={{ color: "#c9a961" }}
          >
            Today&apos;s transits
          </p>

          {horoscope && horoscopeStatus === "done" ? (
            <>
              <h2
                className="text-[20px] leading-[1.3] tracking-[0.04em] mb-4 lg:text-[38px] lg:leading-[1.12] lg:tracking-normal"
                style={{ fontFamily: "var(--font-heading)", fontWeight: 500, color: "#f0e6d2" }}
              >
                {horoscope.headline}
              </h2>
              <p
                className="text-[14px] leading-[1.7] mb-5"
                style={{ fontFamily: "var(--font-body)", color: "#f0e6d2", opacity: 0.85, textTransform: "none", letterSpacing: "normal", fontWeight: 400 }}
              >
                {horoscope.horoscope}
              </p>
              <div className="w-12 mx-auto mb-5" style={{ height: 1, backgroundColor: "#c9a961", opacity: 0.4 }} />
              {horoscopeUpgrading ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-3 h-3 border-2 rounded-full animate-spin" style={{ borderColor: "#f0e6d2", borderTopColor: "#c9a961", opacity: 0.6 }} role="status" aria-label="Personalizing" />
                  <p className="text-[11px] italic text-center" style={{ fontFamily: "var(--font-body)", color: "#f0e6d2", opacity: 0.6 }}>
                    Personalizing your reading&hellip;
                  </p>
                </div>
              ) : (
                <p
                  className="text-[11px] italic text-center"
                  style={{ fontFamily: "var(--font-body)", color: "#f0e6d2", opacity: 0.6 }}
                >
                  {season.sign} season · {capitalize(season.element)} element
                </p>
              )}
              {needsPermission && <HoroscopePermission onAnswered={permissionAnswered} />}
            </>
          ) : horoscopeStatus === "loading" ? (
            <div className="flex items-center justify-center gap-3 py-6">
              <div className="w-4 h-4 border-2 rounded-full animate-spin" style={{ borderColor: "#f0e6d2", borderTopColor: "#c9a961", opacity: 0.6 }} role="status" aria-label="Loading" />
              <p className="text-[12px] uppercase tracking-[0.15em]" style={{ color: "#f0e6d2", opacity: 0.6 }}>
                Reading your chart...
              </p>
            </div>
          ) : horoscopeStatus === "error" ? (
            <p className="text-[14px] leading-relaxed" style={{ color: "#f0e6d2", opacity: 0.7 }}>
              Horoscope unavailable right now.
            </p>
          ) : (
            <p className="text-[14px] leading-relaxed" style={{ color: "#f0e6d2", opacity: 0.7 }}>
              Your reading is on its way.
            </p>
          )}
        </div>

        {/* ─── Do / Don't blocks ───
            The same lists, from the same sky, as the Almanac's "Good for
            today" and "Hold off on", so the two screens never disagree.
            (They used to come from the horoscope, which picked its own.) */}
        {almanacToday && (
          <div className="desk-dodont grid grid-cols-2 gap-3 mb-8 lg:mb-0 lg:col-span-2 lg:row-start-2">
            <Link href="/almanac" className="desk-lean block rounded-2xl px-4 py-5" style={{ backgroundColor: "#1E2740" }}>
              <p
                className="text-[9px] tracking-[0.25em] uppercase font-medium mb-3"
                style={{ color: "#c9a961" }}
              >
                Good for today
              </p>
              <div className="space-y-2">
                {almanacToday.good.map((v, i) => (
                  <p key={i} className="text-[12px] leading-snug" style={{ color: "#f0e6d2" }}>
                    <span style={{ color: "#c9a961", marginRight: 6 }}>+</span>{v}
                  </p>
                ))}
              </div>
            </Link>
            <Link href="/almanac" className="desk-avoid block rounded-2xl px-4 py-5" style={{ backgroundColor: "#5a1f1a" }}>
              <p
                className="text-[9px] tracking-[0.25em] uppercase font-medium mb-3"
                style={{ color: "#c9a961" }}
              >
                Hold off on
              </p>
              <div className="space-y-2">
                {almanacToday.hold.map((a, i) => (
                  <p key={i} className="text-[12px] leading-snug" style={{ color: "#f0e6d2" }}>
                    <span style={{ color: "#c9a961", marginRight: 6 }}>&ndash;</span>{a}
                  </p>
                ))}
              </div>
            </Link>
          </div>
        )}

        {/* ─── Primary CTA ─── */}
        <button
          onClick={beginCheckIn}
          className="w-full rounded-full py-3.5 mb-4 flex items-center justify-center gap-2
                     active:scale-[0.97] transition-all lg:hidden"
          style={{ backgroundColor: todayHasEntry ? "#24304A" : "#c9a961", color: todayHasEntry ? "#C9D0E4" : "#1a1815" }}
        >
          {todayHasEntry ? (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span className="text-[14px] font-semibold" style={{ fontFamily: "var(--font-ui)" }}>
                Today&apos;s check-in is done
              </span>
            </>
          ) : (
            <>
              <span className="text-[14px] font-semibold" style={{ fontFamily: "var(--font-ui)" }}>
                Begin today&apos;s check-in
              </span>
              <span className="text-[14px]" aria-hidden="true">&rarr;</span>
            </>
          )}
        </button>

        {/* ─── Secondary action ─── */}
        <div className="mb-12 lg:hidden">
          <button
            onClick={goDeeperWithDolly}
            className="w-full rounded-full py-2.5 text-center active:scale-[0.97] transition-all"
            style={{ border: "1px solid color-mix(in srgb, var(--foreground) 35%, transparent)", color: "var(--foreground)" }}
          >
            <span className="text-[14px] font-medium" style={{ fontFamily: "var(--font-ui)" }}>Go deeper with Dolly</span>
          </button>
        </div>

        {/* ─── Laptop: today's personal day number fills the space under the reading ─── */}
        <PersonalDayCard className="hidden lg:flex lg:col-span-2 lg:row-start-3" />

        {/* ─── Daily quote (on a laptop it sits on a night-sky picture that changes each day), with the month's calendar under it ─── */}
        <div className="lg:col-span-2 lg:row-start-5 lg:grid lg:grid-cols-2 lg:gap-5 lg:self-start">
        <div className="mb-12 px-1 lg:relative lg:overflow-hidden lg:rounded-3xl lg:min-h-[440px] lg:flex lg:flex-col lg:justify-end lg:mb-0 lg:px-10 lg:pt-[190px] lg:pb-10">
          <DeskQuoteBackdrop moonPhase={moon.label} seasonSign={season.sign} />
          <p
            className="text-[16px] leading-[1.7] italic text-foreground/80 text-center lg:relative lg:text-left lg:text-[30px] lg:leading-[1.25] lg:!text-[#fbf8f0]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            &ldquo;{dailyQuote.text}&rdquo;
          </p>
          <p
            className="text-[9px] uppercase tracking-[0.15em] mt-2.5 text-center lg:relative lg:text-left lg:text-[13px] lg:normal-case lg:tracking-normal lg:![color:#e6e0cf] lg:!opacity-100"
            style={{ color: "var(--terracotta)", opacity: 0.45 }}
          >
            {"✦︎"} {dailyQuote.reason}
          </p>
        </div>
        <DeskMonthCalendar today={today} className="hidden lg:block" selected={deskDay?.date ?? null} onSelectDay={(date, events) => setDeskDay({ date, events })} />
        </div>

        </div>{/* ── end left column ── */}
        {/* ── Right column: pull + energy + horizon (on a laptop its pieces join the grid) ── */}
        <div className="lg:contents">
        {/* ─── Today's Pull ─── */}
        <div className="lg:col-start-3 lg:row-start-1 lg:row-span-3 lg:flex lg:flex-col">
        <p
          className="text-[9px] lg:text-[12px] lg:tracking-[0.14em] tracking-[0.25em] uppercase font-medium mb-3.5"
          style={{ color: "var(--brass)" }}
        >
          Today&apos;s pull
        </p>
        <div
          className="desk-pull rounded-[22px] px-[18px] pt-[18px] pb-[22px] mb-4 lg:mb-0 lg:flex-1 lg:flex lg:flex-col lg:px-6 lg:pt-6 lg:pb-7"
          style={{ background: "linear-gradient(165deg, var(--plum), var(--plum-deep, #1A1612))", border: "0.5px solid rgba(201,169,97,0.16)" }}
        >
          {/* Deck chooser — Tarot / Oracle */}
          <div className="flex gap-1.5 p-1 rounded-xl mb-[18px]" style={{ background: "rgba(0,0,0,0.22)" }}>
            {(["tarot", "oracle"] as const).map((d) => {
              const active = pullDeck === d;
              return (
                <button
                  key={d}
                  onClick={() => setPullDeck(d)}
                  className="flex-1 py-[9px] rounded-[9px] text-[10px] tracking-[0.22em] uppercase font-bold transition-colors"
                  style={{ background: active ? "var(--brass)" : "transparent", color: active ? "var(--on-brass)" : "rgba(240,230,210,0.55)" }}
                >
                  {d}
                </button>
              );
            })}
          </div>

          {/* Single card — the selected deck */}
          {pullDeck === "tarot" ? (() => {
            const tarotFaceSrc = getCardImagePath(dailyTarot.id) || CARD_BACK_IMAGE;
            return (
              <button
                onClick={() => {
                  if (!tarotRevealed) {
                    if (tier === "free" && getPullUsageToday() >= 1) { if (gate("unlimited_pulls")) return; }
                    incrementPullUsage();
                    setTarotRevealed(true);
                    try { localStorage.setItem(`mapped:tarot-revealed-${todayLocal}`, "1"); } catch {}
                  } else {
                    setExpandedCard(expandedCard === "tarot" ? null : "tarot");
                  }
                }}
                className="card-touch block mx-auto"
                style={{ width: "60%", background: "none", border: "none", padding: 0, cursor: "pointer" }}
              >
                {/* Face gated on hydration so the per-account card never flashes the unsalted draw */}
                <FlipCard revealed={cardStateHydrated && tarotRevealed} back={CARD_BACK_IMAGE} face={tarotFaceSrc} faceAlt={dailyTarot.name} />
                <p className="text-center mt-3.5" style={{ color: "#f0e6d2", fontFamily: "var(--font-heading)", fontSize: tarotRevealed ? 15 : 12, opacity: tarotRevealed ? 1 : 0.65 }}>
                  {cardStateHydrated && tarotRevealed ? dailyTarot.name : "Tap to pull"}
                </p>
                {cardStateHydrated && tarotRevealed && (
                  <p className="text-center mt-1" style={{ color: "rgba(240,230,210,0.55)", fontFamily: "var(--font-ui)", fontSize: 10 }}>
                    {dailyTarot.uprightKeywords.slice(0, 3).join(" · ")}
                  </p>
                )}
              </button>
            );
          })() : !dailyOracle ? (
            /* No oracle deck owned yet. Every account gets one free, so the
               honest thing here is an invitation to go and take it — not a
               card from a deck they do not have. */
            <div className="text-center px-6 py-8">
              <p className="text-[13px] leading-relaxed" style={{ color: "rgba(240,230,210,0.75)" }}>
                {oracle.loading
                  ? "Finding your deck…"
                  : "You haven't picked an oracle deck yet — one is free with your account."}
              </p>
              {!oracle.loading && (
                <Link
                  href="/tarot?store=1"
                  className="inline-flex items-center justify-center mt-4 px-6 py-3 rounded-full text-[13px] font-bold active:scale-[0.98] transition-transform"
                  style={{ background: "var(--brass)", color: "var(--on-brass)", minHeight: 44 }}
                >
                  Choose your free deck
                </Link>
              )}
            </div>
          ) : (() => {
            const currentDeck = ORACLE_DECKS.find(d => d.id === oracleDeckId);
            const ORACLE_BACK = currentDeck?.backImage || "/oracle/stitched-animal/back of deck.webp";
            return (
              <button
                onClick={() => {
                  if (!oracleRevealed) {
                    if (tier === "free" && getPullUsageToday() >= 1) { if (gate("unlimited_pulls")) return; }
                    incrementPullUsage();
                    setOracleRevealed(true);
                    try { localStorage.setItem(`mapped:oracle-revealed-${todayLocal}`, "1"); } catch {}
                  } else {
                    setExpandedCard(expandedCard === "oracle" ? null : "oracle");
                  }
                }}
                className="card-touch block mx-auto"
                style={{ width: "60%", background: "none", border: "none", padding: 0, cursor: "pointer" }}
              >
                <FlipCard revealed={cardStateHydrated && oracleRevealed} back={ORACLE_BACK} face={dailyOracle.image} faceAlt={dailyOracle.animal} />
                <p className="text-center mt-3.5" style={{ color: "#f0e6d2", fontFamily: "var(--font-heading)", fontSize: oracleRevealed ? 15 : 12, opacity: oracleRevealed ? 1 : 0.65 }}>
                  {cardStateHydrated && oracleRevealed ? dailyOracle.animal : "Tap to pull"}
                </p>
                {cardStateHydrated && oracleRevealed && (
                  <p className="text-center mt-1" style={{ color: "rgba(240,230,210,0.55)", fontFamily: "var(--font-ui)", fontSize: 10 }}>
                    {dailyOracle.keyword}
                  </p>
                )}
              </button>
            );
          })()}

          {/* Laptop: the revealed card's meaning sits right here, with Dolly one tap away. */}
          {cardStateHydrated && (() => {
            const meaning = pullDeck === "tarot"
              ? (tarotRevealed ? dailyTarot.uprightMeaning : null)
              : (oracleRevealed && dailyOracle ? dailyOracle.meaning : null);
            if (!meaning) return null;
            const dollyContext = pullDeck === "tarot"
              ? `I pulled the ${dailyTarot.name} today (tarot). Keywords: ${dailyTarot.uprightKeywords.join(", ")}. Upright meaning: "${dailyTarot.uprightMeaning}" — Help me understand what this card means for me today.`
              : `I pulled the ${dailyOracle!.animal} oracle card today. Keyword: ${dailyOracle!.keyword}. Meaning: "${dailyOracle!.meaning}" — Help me understand what this animal's message means for me today.`;
            return (
              <div className="hidden lg:block mt-5 desk-pull-meaning">
                <p className="text-[16px] leading-[1.65]" style={{ color: "#f6ece4", fontFamily: "var(--font-ui)" }}>
                  {meaning}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    try { sessionStorage.setItem("dolly-context", dollyContext); } catch {}
                    router.push("/dolly");
                  }}
                  className="desk-cta mt-5 w-full min-h-[48px] rounded-full flex items-center justify-center text-[15px] font-semibold active:scale-[0.98] transition-transform"
                  style={{ fontFamily: "var(--font-ui)" }}
                >
                  Explore with Dolly <span aria-hidden="true" className="ml-1.5">&rarr;</span>
                </button>
              </div>
            );
          })()}
        </div>

        </div>{/* ── end Today's Pull ── */}

        {/* Dim backdrop behind the expanded reading sheet — tap to close */}
        {expandedCard && (
          <div className="fixed inset-0 z-[90]" style={{ background: "var(--modal-overlay)" }} onClick={() => setExpandedCard(null)} aria-hidden="true" />
        )}

        {/* Expanded tarot reading */}
        {pullDeck === "tarot" && expandedCard === "tarot" && tarotRevealed && (
          <div
            ref={sheetSwipe.ref}
            {...sheetSwipe.handlers}
            className="fixed inset-x-0 bottom-0 z-[91] w-full max-w-lg mx-auto rounded-t-3xl px-5 pt-4 pb-9 space-y-3 overflow-y-auto" style={{ backgroundColor: "var(--plum)", color: "#f0e6d2", maxHeight: "86vh" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-center -mt-1 pb-1" aria-hidden="true"><div className="w-10 h-1 rounded-full" style={{ background: "rgba(240,230,210,0.3)" }} /></div>
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-medium" style={{ fontFamily: "var(--font-ui)" }}>
                {dailyTarot.name}
              </p>
              <button onClick={() => setExpandedCard(null)} aria-label="Close reading" className="text-[11px] min-h-[44px] px-2 -mr-2" style={{ color: "#c9a961" }}>collapse</button>
            </div>
            {(dailyTarot.element || dailyTarot.zodiac || dailyTarot.planet) && (
              <div className="flex items-center gap-1.5 text-[9px] opacity-50">
                {dailyTarot.element && <span>{dailyTarot.element}</span>}
                {dailyTarot.zodiac && <><span>·</span><span>{dailyTarot.zodiac}</span></>}
                {dailyTarot.planet && <><span>·</span><span>{dailyTarot.planet}</span></>}
              </div>
            )}
            <p className="text-[13px] leading-[1.65] opacity-85">{dailyTarot.uprightMeaning}</p>
            <div className="rounded-xl px-3.5 py-3" style={{ backgroundColor: "rgba(0,0,0,0.2)" }}>
              <p className="text-[9px] uppercase tracking-widest mb-1 opacity-50">If reversed</p>
              <p className="text-[11px] leading-relaxed opacity-70">{dailyTarot.reversedMeaning}</p>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => {
                  const cardContext = `Tarot: ${dailyTarot.name} — ${dailyTarot.uprightKeywords.slice(0, 3).join(", ")}. ${dailyTarot.uprightMeaning}`;
                  const prompt = `You pulled ${dailyTarot.name} today — ${dailyTarot.uprightKeywords.slice(0, 3).join(", ")}. ${dailyTarot.uprightMeaning} Where does this card meet your life right now?`;
                  router.push(`/journal?prompt=${encodeURIComponent(prompt)}&context=${encodeURIComponent(cardContext)}`);
                }}
                className="flex-1 rounded-full py-2 flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                style={{ backgroundColor: "#c9a961", color: "#1a1815" }}
              >
                <span className="text-[11px] font-medium">Journal this</span>
              </button>
              <button
                onClick={() => {
                  const dollyContext = `I pulled the ${dailyTarot.name} today (tarot). Keywords: ${dailyTarot.uprightKeywords.join(", ")}. Upright meaning: "${dailyTarot.uprightMeaning}" — Help me understand what this card means for me today.`;
                  sessionStorage.setItem("dolly-context", dollyContext);
                  router.push("/dolly");
                }}
                className="flex-1 rounded-full py-2 flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                style={{ border: "0.5px solid #f0e6d2", opacity: 0.6 }}
              >
                <span className="text-[11px] font-medium" style={{ color: "#f0e6d2" }}>Go deeper</span>
              </button>
            </div>

            {/* Save pull */}
            {savedToday.tarot ? (
              <div className="flex items-center justify-center gap-2 py-2 rounded-full" style={{ backgroundColor: "rgba(122,138,184,0.2)", border: "0.5px solid rgba(122,138,184,0.4)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--sage)" strokeWidth="2" strokeLinecap="round"><path d="M20 6L9 17l-5-5"/></svg>
                <span className="text-[11px] font-medium" style={{ color: "var(--sage)" }}>Saved</span>
              </div>
            ) : savingPull === "tarot" ? (
              <div className="rounded-xl p-3 space-y-2.5" style={{ backgroundColor: "rgba(0,0,0,0.25)" }}>
                <p className="text-[10px] uppercase tracking-widest opacity-50">Add notes (optional)</p>
                <textarea
                  value={pullNotes}
                  onChange={(e) => setPullNotes(e.target.value)}
                  placeholder="What does this card mean to you today?"
                  className="w-full rounded-lg p-2.5 text-[12px] leading-relaxed resize-none focus:outline-none"
                  style={{ backgroundColor: "rgba(0,0,0,0.3)", color: "#f0e6d2", border: "0.5px solid rgba(240,230,210,0.15)", minHeight: 60 }}
                  rows={3}
                  aria-label="Pull notes"
                />
                <button
                  onClick={() => {
                    if (!generatingNotes) {
                      generateDollyNotes(dailyTarot.name, dailyTarot.uprightKeywords.slice(0, 3).join(", "), dailyTarot.uprightMeaning);
                    }
                  }}
                  disabled={generatingNotes}
                  className="w-full rounded-full py-2 flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                  style={{ border: "0.5px solid rgba(240,230,210,0.2)" }}
                >
                  {generatingNotes ? (
                    <div className="w-3.5 h-3.5 border border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" strokeWidth="1.5" stroke="currentColor" strokeLinecap="round"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" /></svg>
                  )}
                  <span className="text-[11px] font-medium" style={{ color: "#f0e6d2", opacity: 0.6 }}>
                    {generatingNotes ? "Generating..." : "Generate notes with Dolly"}
                  </span>
                </button>
                {notesProblem && (
                  <p role="alert" className="text-[12px]" style={{ color: "#f0e6d2" }}>
                    Dolly couldn&apos;t write notes just now. What you typed is still here.
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => { setSavingPull(null); setPullNotes(""); }}
                    className="flex-1 rounded-full py-2 text-[11px] font-medium active:scale-[0.97] transition-all"
                    style={{ border: "0.5px solid rgba(240,230,210,0.2)", color: "#f0e6d2", opacity: 0.5 }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      const note = pullNotes.trim();
                      saveReading(currentUserId, {
                        id: dailyPullId("tarot", todayLocal, currentUserId),
                        date: new Date().toISOString(),
                        deck: "classic-tarot",
                        spreadName: "Daily Pull",
                        cards: [{ name: dailyTarot.name, keywords: dailyTarot.uprightKeywords, reversed: false }],
                        kind: "daily",
                        ...(note ? { note, updatedAt: new Date().toISOString() } : {}),
                      });
                      offerSupport(pullNotes);
                      setSavingPull(null);
                      setPullNotes("");
                    }}
                    className="flex-1 rounded-full py-2 text-[11px] font-medium active:scale-[0.97] transition-all"
                    style={{ backgroundColor: "#c9a961", color: "#1a1815" }}
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => { setSavingPull("tarot"); setPullNotes(""); }}
                className="w-full rounded-full py-2 flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                style={{ border: "0.5px solid #c9a961", opacity: 0.7 }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#c9a961" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" />
                </svg>
                <span className="text-[11px] font-medium" style={{ color: "#c9a961" }}>Save this pull</span>
              </button>
            )}

            <button
              onClick={async () => {
                const shareText = `Today I pulled ${dailyTarot.name} from the tarot.\n\n${dailyTarot.uprightKeywords.slice(0, 3).join(" · ")}\n\n— Mapped Astrology`;
                const { shareReadingAsImage, SHARE_SAID } = await import("@/lib/shareCard");
                const how = await shareReadingAsImage(
                  { spreadName: "Daily Pull", date: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" }), cards: [{ name: dailyTarot.name, keywords: dailyTarot.uprightKeywords.slice(0, 4), meaning: dailyTarot.uprightMeaning, image: getCardImagePath(dailyTarot.id) || undefined }] },
                  shareText
                );
                if (how === "cancelled") return;
                setShareSaid(SHARE_SAID[how]);
                setCopiedShare("tarot");
                setTimeout(() => setCopiedShare(null), 2500);
              }}
              className="w-full rounded-full py-2 flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
              style={{ border: "0.5px solid #f0e6d2", opacity: 0.4 }}
            >
              <span className="text-[11px] font-medium" style={{ color: "#f0e6d2" }}>
                {copiedShare === "tarot" ? shareSaid : "Share this pull"}
              </span>
            </button>
          </div>
        )}

        {/* Expanded oracle reading */}
        {pullDeck === "oracle" && expandedCard === "oracle" && oracleRevealed && dailyOracle && (
          <div
            ref={sheetSwipe.ref}
            {...sheetSwipe.handlers}
            className="fixed inset-x-0 bottom-0 z-[91] w-full max-w-lg mx-auto rounded-t-3xl px-5 pt-4 pb-9 space-y-3 overflow-y-auto" style={{ backgroundColor: "var(--plum)", color: "#f0e6d2", maxHeight: "86vh" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-center -mt-1 pb-1" aria-hidden="true"><div className="w-10 h-1 rounded-full" style={{ background: "rgba(240,230,210,0.3)" }} /></div>
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-medium" style={{ fontFamily: "var(--font-ui)" }}>
                {dailyOracle.animal}
              </p>
              <button onClick={() => setExpandedCard(null)} aria-label="Close reading" className="text-[11px] min-h-[44px] px-2 -mr-2" style={{ color: "#c9a961" }}>collapse</button>
            </div>
            <p className="text-[13px] leading-[1.65] opacity-85">{dailyOracle.meaning}</p>
            <div className="rounded-xl px-3.5 py-3" style={{ backgroundColor: "rgba(0,0,0,0.2)" }}>
              <p className="text-[9px] uppercase tracking-widest mb-1 opacity-50">Reflection</p>
              <p className="text-[11px] leading-relaxed opacity-70">
                What part of your life is asking for {dailyOracle.keyword.toLowerCase()} right now? Sit with the {dailyOracle.animal.toLowerCase()}&apos;s energy.
              </p>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => {
                  const cardContext = `Oracle: ${dailyOracle.animal} — ${dailyOracle.keyword}. ${dailyOracle.meaning}`;
                  const prompt = `You drew ${dailyOracle.animal} today — ${dailyOracle.keyword}. ${dailyOracle.meaning} What is this bringing up for you right now?`;
                  router.push(`/journal?prompt=${encodeURIComponent(prompt)}&context=${encodeURIComponent(cardContext)}`);
                }}
                className="flex-1 rounded-full py-2 flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                style={{ backgroundColor: "#c9a961", color: "#1a1815" }}
              >
                <span className="text-[11px] font-medium">Journal this</span>
              </button>
              <button
                onClick={() => {
                  const dollyContext = `I pulled the ${dailyOracle.animal} oracle card today. Keyword: ${dailyOracle.keyword}. Meaning: "${dailyOracle.meaning}" — Help me understand what this animal's message means for me today.`;
                  sessionStorage.setItem("dolly-context", dollyContext);
                  router.push("/dolly");
                }}
                className="flex-1 rounded-full py-2 flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                style={{ border: "0.5px solid #f0e6d2", opacity: 0.6 }}
              >
                <span className="text-[11px] font-medium" style={{ color: "#f0e6d2" }}>Go deeper</span>
              </button>
            </div>
            {/* Save pull */}
            {savedToday.oracle ? (
              <div className="flex items-center justify-center gap-2 py-2 rounded-full" style={{ backgroundColor: "rgba(122,138,184,0.2)", border: "0.5px solid rgba(122,138,184,0.4)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--sage)" strokeWidth="2" strokeLinecap="round"><path d="M20 6L9 17l-5-5"/></svg>
                <span className="text-[11px] font-medium" style={{ color: "var(--sage)" }}>Saved</span>
              </div>
            ) : savingPull === "oracle" ? (
              <div className="rounded-xl p-3 space-y-2.5" style={{ backgroundColor: "rgba(0,0,0,0.25)" }}>
                <p className="text-[10px] uppercase tracking-widest opacity-50">Add notes (optional)</p>
                <textarea
                  value={pullNotes}
                  onChange={(e) => setPullNotes(e.target.value)}
                  placeholder="What does this animal's energy mean to you today?"
                  className="w-full rounded-lg p-2.5 text-[12px] leading-relaxed resize-none focus:outline-none"
                  style={{ backgroundColor: "rgba(0,0,0,0.3)", color: "#f0e6d2", border: "0.5px solid rgba(240,230,210,0.15)", minHeight: 60 }}
                  rows={3}
                  aria-label="Pull notes"
                />
                <button
                  onClick={() => {
                    if (!generatingNotes) {
                      generateDollyNotes(dailyOracle.animal, dailyOracle.keyword, dailyOracle.meaning);
                    }
                  }}
                  disabled={generatingNotes}
                  className="w-full rounded-full py-2 flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                  style={{ border: "0.5px solid rgba(240,230,210,0.2)" }}
                >
                  {generatingNotes ? (
                    <div className="w-3.5 h-3.5 border border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" strokeWidth="1.5" stroke="currentColor" strokeLinecap="round"><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" /></svg>
                  )}
                  <span className="text-[11px] font-medium" style={{ color: "#f0e6d2", opacity: 0.6 }}>
                    {generatingNotes ? "Generating..." : "Generate notes with Dolly"}
                  </span>
                </button>
                {notesProblem && (
                  <p role="alert" className="text-[12px]" style={{ color: "#f0e6d2" }}>
                    Dolly couldn&apos;t write notes just now. What you typed is still here.
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => { setSavingPull(null); setPullNotes(""); }}
                    className="flex-1 rounded-full py-2 text-[11px] font-medium active:scale-[0.97] transition-all"
                    style={{ border: "0.5px solid rgba(240,230,210,0.2)", color: "#f0e6d2", opacity: 0.5 }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      const note = pullNotes.trim();
                      saveReading(currentUserId, {
                        id: dailyPullId("oracle", todayLocal, currentUserId),
                        date: new Date().toISOString(),
                        deck: oracleDeckId ?? "stitched-animal",
                        spreadName: "Daily Oracle Pull",
                        cards: [{ name: dailyOracle.animal, keywords: [dailyOracle.keyword], reversed: false }],
                        kind: "daily",
                        ...(note ? { note, updatedAt: new Date().toISOString() } : {}),
                      });
                      offerSupport(pullNotes);
                      setSavingPull(null);
                      setPullNotes("");
                    }}
                    className="flex-1 rounded-full py-2 text-[11px] font-medium active:scale-[0.97] transition-all"
                    style={{ backgroundColor: "#c9a961", color: "#1a1815" }}
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => { setSavingPull("oracle"); setPullNotes(""); }}
                className="w-full rounded-full py-2 flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
                style={{ border: "0.5px solid #c9a961", opacity: 0.7 }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#c9a961" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" />
                </svg>
                <span className="text-[11px] font-medium" style={{ color: "#c9a961" }}>Save this pull</span>
              </button>
            )}

            <button
              onClick={async () => {
                const shareText = `Today I pulled the ${dailyOracle.animal} oracle card.\n\n${dailyOracle.keyword}\n\n— Mapped Astrology`;
                const { shareReadingAsImage, SHARE_SAID } = await import("@/lib/shareCard");
                const how = await shareReadingAsImage(
                  { spreadName: "Daily Oracle Pull", date: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" }), cards: [{ name: dailyOracle.animal, keywords: [dailyOracle.keyword], meaning: dailyOracle.meaning, image: dailyOracle.image }] },
                  shareText
                );
                if (how === "cancelled") return;
                setShareSaid(SHARE_SAID[how]);
                setCopiedShare("oracle");
                setTimeout(() => setCopiedShare(null), 2500);
              }}
              className="w-full rounded-full py-2 flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all"
              style={{ border: "0.5px solid #f0e6d2", opacity: 0.4 }}
            >
              <span className="text-[11px] font-medium" style={{ color: "#f0e6d2" }}>
                {copiedShare === "oracle" ? shareSaid : "Share this pull"}
              </span>
            </button>
          </div>
        )}

        {!expandedCard && <div className="mb-8 lg:hidden" />}

        {/* ─── Today's Energy ─── */}
        <div className="lg:col-span-3 lg:row-start-4">
        <p
          className="text-[9px] lg:text-[12px] lg:tracking-[0.14em] tracking-[0.25em] uppercase font-medium mb-4"
          style={{ color: "var(--brass)" }}
        >
          Today&apos;s energy
        </p>
        <div className="flex flex-col gap-3 mb-12 lg:mb-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:items-start">
          {/* Planetary Day */}
          <div className="rounded-2xl overflow-hidden transition-all" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)" }}>
            <button
              type="button"
              onClick={() => toggleFolder("planetary-day")}
              className="w-full px-4 py-4 flex items-center gap-3.5 text-left active:scale-[0.98] transition-all"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "#c9a961" }}>
                <span className="text-[16px]">{PLANET_GLYPH[planetaryDay.planet] ?? "✦︎"}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[9px] tracking-[0.2em] uppercase font-medium" style={{ color: "var(--foreground-on-card-muted)" }}>Today&apos;s planet</p>
                <p className="text-[16px] font-medium" style={{ fontFamily: "var(--font-heading)", color: "var(--foreground-on-card)" }}>{planetaryDay.day} belongs to {planetaryDay.planet === "Sun" || planetaryDay.planet === "Moon" ? `the ${planetaryDay.planet}` : planetaryDay.planet}</p>
                <p className="text-[12px] italic mt-0.5" style={{ fontFamily: "var(--font-body)", color: "var(--foreground-on-card-muted)", opacity: 1 }}>{planetaryDay.energy}</p>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--foreground-on-card)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-30 transition-transform" style={{ transform: openFolder === "planetary-day" ? "rotate(90deg)" : "none" }}>
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
            {openFolder === "planetary-day" && (<FolderPop title={`${planetaryDay.planet}'s Day`} eyebrow={"Planetary day"} onClose={() => setOpenFolder(null)}>{(() => {
              const ctx = PLANETARY_DAY_CONTEXT[planetaryDay.day];
              return (
                <div className="px-4 pb-4 space-y-3">
                  <div className="h-px" style={{ backgroundColor: "var(--border-card)" }} />
                  <p className="text-[12px] leading-relaxed" style={{ color: "var(--foreground-on-card-muted)" }}>
                    In an old tradition, each day of the week belongs to one planet. Today belongs to {planetaryDay.planet === "Sun" || planetaryDay.planet === "Moon" ? `the ${planetaryDay.planet}` : planetaryDay.planet}, so its themes set the tone for the day.
                  </p>
                  <p className="text-[12px] italic" style={{ color: "var(--foreground-on-card-muted)" }}>{ctx.vedicName}</p>
                  <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{ctx.planetMeaning}</p>
                  <div className="rounded-xl p-3" style={{ backgroundColor: "var(--background-card-hover)" }}>
                    <p className="text-[9px] uppercase tracking-[0.2em] font-bold mb-1" style={{ color: "var(--foreground-on-card-muted)" }}>Today&apos;s focus</p>
                    <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{planetaryDay.focus}</p>
                    <p className="text-[11px] mt-2" style={{ color: "var(--foreground-on-card-muted)" }}>Body area: {ctx.bodyPart}</p>
                  </div>
                  <div className="rounded-xl p-3" style={{ backgroundColor: "rgba(201, 169, 97, 0.1)", border: "0.5px solid rgba(201, 169, 97, 0.2)" }}>
                    <p className="text-[9px] uppercase tracking-[0.2em] font-bold mb-1" style={{ color: "var(--brass)" }}>Today&apos;s color · {planetaryDay.color}</p>
                    <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{ctx.colorMeaning}</p>
                    <p className="text-[12px] italic mt-1" style={{ color: "var(--foreground-on-card-muted)" }}>{ctx.howToUseColor}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl p-2.5" style={{ backgroundColor: "rgba(46, 59, 94, 0.15)" }}>
                      <p className="text-[9px] uppercase tracking-[0.18em] font-bold mb-1" style={{ color: "var(--sage)" }}>Good for</p>
                      {ctx.doToday.map((item, i) => (
                        <p key={i} className="text-[12px] leading-snug" style={{ color: "var(--foreground-on-card)" }}>+ {item}</p>
                      ))}
                    </div>
                    <div className="rounded-xl p-2.5" style={{ backgroundColor: "var(--background-card-hover)" }}>
                      <p className="text-[9px] uppercase tracking-[0.18em] font-bold mb-1" style={{ color: "var(--foreground-on-card-muted)" }}>Avoid</p>
                      {ctx.avoidToday.map((item, i) => (
                        <p key={i} className="text-[12px] leading-snug" style={{ color: "var(--foreground-on-card-muted)" }}>- {item}</p>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}</FolderPop>)}
          </div>

          {/* Moon Sign */}
          <div className="rounded-2xl overflow-hidden transition-all" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)" }}>
            <button
              type="button"
              onClick={() => toggleFolder("moon-sign")}
              className="w-full px-4 py-4 flex items-center gap-3.5 text-left active:scale-[0.98] transition-all"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "var(--plum)" }}>
                <span className="text-[16px]">{"☽︎"}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[9px] tracking-[0.2em] uppercase font-medium" style={{ color: "var(--foreground-on-card-muted)" }}>Moon Sign</p>
                <p className="text-[16px] font-medium" style={{ fontFamily: "var(--font-heading)", color: "var(--foreground-on-card)" }}>{currentMoonSign.full}</p>
                <p className="text-[12px] italic mt-0.5" style={{ fontFamily: "var(--font-body)", color: "var(--foreground-on-card-muted)", opacity: 1 }}>{moon.illumination}% illuminated · {degreeInSign(currentMoonSign.degree)}&deg;</p>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--foreground-on-card)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-30 transition-transform" style={{ transform: openFolder === "moon-sign" ? "rotate(90deg)" : "none" }}>
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
            {openFolder === "moon-sign" && (<FolderPop title={currentMoonSign.full} eyebrow={"Moon sign"} onClose={() => setOpenFolder(null)}>{(() => {
              const a = moon.almanac;
              return (
                <div className="px-4 pb-4 space-y-3">
                  <div className="h-px" style={{ backgroundColor: "var(--border-card)" }} />
                  <p className="text-[12px] italic" style={{ color: "var(--foreground-on-card-muted)" }}>{moon.energy}</p>
                  <div className="rounded-xl p-3" style={{ backgroundColor: "var(--background-card-hover)" }}>
                    <p className="text-[9px] uppercase tracking-[0.2em] font-bold mb-1" style={{ color: "var(--foreground-on-card-muted)" }}>Folk wisdom</p>
                    <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{a.folkWisdom}</p>
                    <p className="text-[12px] italic mt-1" style={{ color: "var(--foreground-on-card-muted)" }}>{a.weatherLore}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl p-2.5" style={{ backgroundColor: "rgba(46, 59, 94, 0.15)" }}>
                      <p className="text-[9px] uppercase tracking-[0.18em] font-bold mb-1" style={{ color: "var(--sage)" }}>Good for</p>
                      {a.bestFor.map((item, i) => (
                        <p key={i} className="text-[12px] leading-snug" style={{ color: "var(--foreground-on-card)" }}>+ {item}</p>
                      ))}
                    </div>
                    <div className="rounded-xl p-2.5" style={{ backgroundColor: "var(--background-card-hover)" }}>
                      <p className="text-[9px] uppercase tracking-[0.18em] font-bold mb-1" style={{ color: "var(--foreground-on-card-muted)" }}>Avoid</p>
                      {a.avoid.map((item, i) => (
                        <p key={i} className="text-[12px] leading-snug" style={{ color: "var(--foreground-on-card-muted)" }}>- {item}</p>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}</FolderPop>)}
          </div>

          {/* Nakshatra */}
          <div className="rounded-2xl overflow-hidden transition-all" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)" }}>
            <button
              type="button"
              onClick={() => toggleFolder("nakshatra")}
              className="w-full px-4 py-4 flex items-center gap-3.5 text-left active:scale-[0.98] transition-all"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "#1E2740" }}>
                <span className="text-[16px]" style={{ color: "#f0e6d2" }}>{"✦︎"}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[9px] tracking-[0.2em] uppercase font-medium" style={{ color: "var(--foreground-on-card-muted)" }}>The Moon&apos;s star (nakshatra)</p>
                <p className="text-[16px] font-medium" style={{ fontFamily: "var(--font-heading)", color: "var(--foreground-on-card)" }}>{nakshatra.name}</p>
                <p className="text-[12px] italic mt-0.5" style={{ fontFamily: "var(--font-body)", color: "var(--foreground-on-card-muted)", opacity: 1 }}>The star group the Moon is passing through today</p>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--foreground-on-card)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-30 transition-transform" style={{ transform: openFolder === "nakshatra" ? "rotate(90deg)" : "none" }}>
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
            {openFolder === "nakshatra" && (<FolderPop title={nakshatra.name} eyebrow={"Nakshatra"} onClose={() => setOpenFolder(null)}>
              <div className="px-4 pb-4 space-y-3">
                <div className="h-px" style={{ backgroundColor: "var(--border-card)" }} />
                <p className="text-[12px] leading-relaxed" style={{ color: "var(--foreground-on-card-muted)" }}>
                  Vedic astrology divides the sky into 27 star groups called nakshatras, and the Moon passes through one about every day. Each has a guiding deity and a mood that astrologers read as the tone of the day.
                </p>
                <p className="text-[12px] italic" style={{ color: "var(--foreground-on-card-muted)" }}>{nakshatra.quality} energy · {capitalize(nakshatra.element)} element</p>
                <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{nakshatra.brief}</p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl p-2.5" style={{ backgroundColor: "var(--background-card-hover)" }}>
                    <p className="text-[9px] uppercase tracking-[0.18em] font-bold mb-0.5" style={{ color: "var(--foreground-on-card-muted)" }}>Ruling deity</p>
                    <p className="text-[13px] font-semibold" style={{ color: "var(--foreground-on-card)" }}>{nakshatra.deity}</p>
                  </div>
                  <div className="rounded-xl p-2.5" style={{ backgroundColor: "var(--background-card-hover)" }}>
                    <p className="text-[9px] uppercase tracking-[0.18em] font-bold mb-0.5" style={{ color: "var(--foreground-on-card-muted)" }}>Quality</p>
                    <p className="text-[13px] font-semibold capitalize" style={{ color: "var(--foreground-on-card)" }}>{nakshatra.quality}</p>
                  </div>
                </div>
                <PanchangGrid at={today} tone="card" />
              </div>
            </FolderPop>)}
          </div>
        </div>

        </div>{/* ── end Today's Energy ── */}

        {/* ─── On the Horizon ─── */}
        <div className="desk-horizon lg:col-start-3 lg:row-start-5">
        {deskDay ? (
          <DeskDayPanel key={deskDay.date.toISOString()} date={deskDay.date} events={deskDay.events} eyebrowFor={horizonEyebrow} onBack={() => setDeskDay(null)} />
        ) : (<>
        <p
          className="text-[9px] lg:text-[12px] lg:tracking-[0.14em] tracking-[0.25em] uppercase font-medium mb-4"
          style={{ color: "var(--brass)" }}
        >
          On the horizon
        </p>
        <div className="flex flex-col gap-3 mb-12">
          {/* Moon events */}
          {[
            nextMoons.nextFull ? { event: nextMoons.nextFull, sheetKind: "next-full-moon" as const, color: "var(--plum)" } : null,
            nextMoons.nextNew ? { event: nextMoons.nextNew, sheetKind: "next-new-moon" as const, color: "#1E2740" } : null,
          ].filter(Boolean).sort((a, b) => a!.event.daysUntil - b!.event.daysUntil).map((item) => {
            const cardId = `moon-${item!.event.kind}`;
            const isToday = item!.event.daysUntil === 0;
            return (
              <div key={item!.event.kind} className={`hz-card ${item!.event.kind === "full" ? "hz-full" : "hz-new"} rounded-2xl overflow-hidden transition-all`}>
                <button
                  type="button"
                  onClick={() => isToday ? setShowMoonEvent(true) : toggleFolder(cardId)}
                  className="w-full px-4 py-4 flex items-center gap-3.5 text-left active:scale-[0.98] transition-all"
                >
                  <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: item!.color }}>
                    <MoonPhaseIcon phase={item!.event.kind === "full" ? "Full Moon" : "New Moon"} size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[9px] tracking-[0.2em] uppercase font-medium" style={{ color: "var(--foreground-on-card-muted)" }}>{item!.event.kind === "full" ? "Full moon" : "New moon"}</p>
                    <p className="text-[16px] font-medium truncate" style={{ fontFamily: "var(--font-heading)", color: "var(--foreground-on-card)" }}>{item!.event.label}</p>
                    <p className="text-[12px] italic mt-0.5" style={{ fontFamily: "var(--font-body)", color: "var(--foreground-on-card-muted)", opacity: 1 }}>{formatMoonDate(item!.event.date)} · {daysPhrase(item!.event.daysUntil)}</p>
                  </div>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--foreground-on-card)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-30 transition-transform" style={{ transform: openFolder === cardId ? "rotate(90deg)" : "none" }}>
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
                {openFolder === cardId && (<FolderPop title={item!.event.label} eyebrow={item!.event.kind === "full" ? "Full moon" : "New moon"} onClose={() => setOpenFolder(null)}>{(() => {
                  const ev = item!.event;
                  if (ev.kind === "full") {
                    const lore = ev.moonName ? MOON_LORE[ev.moonName] : undefined;
                    return (
                      <div className="px-4 pb-4 space-y-3">
                        <div className="h-px" style={{ backgroundColor: "var(--border-card)" }} />
                        {lore ? (
                          <>
                            <p className="text-[12px] uppercase tracking-[0.2em] font-bold" style={{ color: "var(--foreground-on-card-muted)" }}>{lore.origin}</p>
                            <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{lore.story}</p>
                            {lore.altNames.length > 0 && (
                              <p className="text-[12px] italic" style={{ color: "var(--foreground-on-card-muted)" }}>Also known as: {lore.altNames.join(", ")}.</p>
                            )}
                            <div className="rounded-xl p-3" style={{ backgroundColor: "rgba(201, 169, 97, 0.1)", border: "0.5px solid rgba(201, 169, 97, 0.2)" }}>
                              <p className="text-[9px] uppercase tracking-[0.2em] font-bold mb-1" style={{ color: "var(--brass)" }}>Energy</p>
                              <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{lore.energy}</p>
                            </div>
                          </>
                        ) : (
                          <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>The next full moon — a time of culmination, visibility, and release.</p>
                        )}
                      </div>
                    );
                  }
                  return (
                    <div className="px-4 pb-4 space-y-3">
                      <div className="h-px" style={{ backgroundColor: "var(--border-card)" }} />
                      <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>
                        New moons mark the beginning of a new lunar cycle — a time for setting intentions, planting seeds, and beginning fresh.
                        {ev.label.includes("in ") && ` This one falls in ${ev.label.split("in ")[1]}, coloring the cycle with that sign's energy.`}
                      </p>
                    </div>
                  );
                })()}</FolderPop>)}
              </div>
            );
          })}

          {/* Cultural events */}
          {horizonEvents.map((event, idx) => {
            const cardId = `event-${idx}`;
            return (
              <div key={idx} className={`hz-card ${event.category === "eclipse" ? "hz-eclipse" : "hz-sun"} rounded-2xl overflow-hidden transition-all`}>
                <button
                  type="button"
                  onClick={() => toggleFolder(cardId)}
                  className="w-full px-4 py-4 flex items-center gap-3.5 text-left active:scale-[0.98] transition-all"
                >
                  {/* Solstices and equinoxes get the painted sun instead of a
                      date chip: they are the one category whose takeover screen
                      opens on that same sun, so the card previews it. */}
                  {event.category === "solar" ? (
                    <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "#3a2410" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/images/learn/almanac-sunday-sun.webp" alt="" aria-hidden="true" width={30} height={30} className="w-[30px] h-[30px] object-contain" />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-full flex flex-col items-center justify-center shrink-0" style={{ backgroundColor: "#5a1f1a" }}>
                      <p className="text-[7px] uppercase tracking-wider leading-none" style={{ color: "#f0e6d2", opacity: 0.75 }}>{event.date.toLocaleDateString("en-US", { month: "short" })}</p>
                      <p className="text-[14px] font-semibold leading-tight" style={{ color: "#f0e6d2" }}>{event.date.getDate()}</p>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-[9px] tracking-[0.2em] uppercase font-medium" style={{ color: "var(--foreground-on-card-muted)" }}>{horizonEyebrow(event.category, event.tradition)}</p>
                    <p className="text-[16px] font-medium truncate" style={{ fontFamily: "var(--font-heading)", color: "var(--foreground-on-card)" }}>{event.name}</p>
                    <p className="text-[12px] italic mt-0.5" style={{ fontFamily: "var(--font-body)", color: "var(--foreground-on-card-muted)", opacity: 1 }}>{event.span ? event.span.label : event.daysUntil === 0 ? "today" : event.daysUntil === 1 ? "tomorrow" : `in ${event.daysUntil} days`}{event.prep ? " · get ready" : ""}</p>
                  </div>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--foreground-on-card)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-30 transition-transform" style={{ transform: openFolder === cardId ? "rotate(90deg)" : "none" }}>
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
                {openFolder === cardId && (<FolderPop title={event.name} eyebrow={horizonEyebrow(event.category, event.tradition)} onClose={() => setOpenFolder(null)}>
                  <div className="px-4 pb-4 space-y-3">
                    <div className="h-px" style={{ backgroundColor: "var(--border-card)" }} />
                    {event.description && <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{event.description}</p>}
                    {event.prep && (
                      <div className="rounded-xl p-3" style={{ backgroundColor: "rgba(122, 138, 184, 0.12)", border: "0.5px solid rgba(122, 138, 184, 0.3)" }}>
                        <p className="text-[9px] uppercase tracking-[0.2em] font-bold mb-1" style={{ color: "var(--sage)" }}>Get ready</p>
                        <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{event.prep}</p>
                      </div>
                    )}
                    {event.rituals.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-[9px] uppercase tracking-[0.2em] font-bold" style={{ color: "var(--brass)" }}>{event.rituals.length === 1 ? "A ritual for this" : "Rituals for this"}</p>
                        {event.rituals.map((r) => (
                          <details key={r.id} className="rounded-xl p-3" style={{ backgroundColor: "rgba(201, 169, 97, 0.1)", border: "0.5px solid rgba(201, 169, 97, 0.2)" }}>
                            <summary className="cursor-pointer list-none">
                              <span className="block text-[14px] font-medium" style={{ fontFamily: "var(--font-heading)", color: "var(--foreground-on-card)" }}>{r.title}</span>
                              <span className="block text-[11px] mt-0.5" style={{ color: "var(--foreground-on-card-muted)" }}>{r.duration}{r.toolsNeeded?.length ? ` · ${r.toolsNeeded.join(", ")}` : ""}</span>
                            </summary>
                            <div className="mt-3"><RitualRecipe ritual={r} /></div>
                          </details>
                        ))}
                      </div>
                    ) : event.ritualHint && (
                      <div className="rounded-xl p-3" style={{ backgroundColor: "rgba(201, 169, 97, 0.1)", border: "0.5px solid rgba(201, 169, 97, 0.2)" }}>
                        <p className="text-[9px] uppercase tracking-[0.2em] font-bold mb-1" style={{ color: "var(--brass)" }}>Ritual</p>
                        <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-on-card)" }}>{event.ritualHint}</p>
                      </div>
                    )}
                  </div>
                </FolderPop>)}
              </div>
            );
          })}
        </div>
        </>)}

        </div>{/* ── end On the Horizon ── */}

        </div>{/* ── end right column ── */}
        </div>{/* ── end two-column feed ── */}
        <div className="h-8" />
      </main>

      {/* Detail sheets removed — all content now expands inline */}

      {/* ─── Moon event takeover ─── */}
      {showMoonEvent && (
        <MoonEventScreen
          onClose={() => setShowMoonEvent(false)}
        />
      )}
      {/* ─── Solstice / Equinox takeover ─── */}
      {showSolarEvent && todaysSolarEvent && (
        <SolarEventScreen
          event={todaysSolarEvent}
          onClose={() => setShowSolarEvent(false)}
        />
      )}
      {PaywallModal}
    </>
  );
}

/* ─── Detail sheet router ───────────────────────────────────────────────── */

// ─── Almanac Tips — icon grid, expandable, customizable ─────────────────────

function AlmanacTipsSection({
  tips,
  gardening,
}: {
  tips: { category: string; icon: string; tip: string }[];
  gardening: string;
}) {
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});
  const [expandedTip, setExpandedTip] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
    setPrefs(loadAlmanacPrefs());
  }, []);

  const togglePref = useCallback((id: string) => {
    setPrefs((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      saveAlmanacPrefs(next);
      return next;
    });
  }, []);

  // Filter tips to enabled categories only
  const enabledTips = tips.filter((t) => prefs[t.category] !== false);

  // Include gardening as a virtual tip so it appears in the grid
  const gardenTip = { category: "Garden & Earth", icon: "🌱", tip: gardening };
  const allVisible = [...enabledTips, gardenTip];

  // ─── Edit mode ─────────────────────────────────────────────────────
  if (editMode) {
    return (
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-muted text-[10px] uppercase tracking-[0.2em] font-bold">
            Customize tips
          </p>
          <button onClick={() => setEditMode(false)} className="text-terracotta text-[12px] font-semibold">
            Done
          </button>
        </div>
        <p className="text-secondary text-[12px] leading-snug mb-3">
          Toggle which life areas show up in your almanac.
        </p>
        <div className="grid grid-cols-4 gap-2">
          {ALL_TIP_CATEGORIES.map((cat) => {
            const on = prefs[cat.id] !== false;
            return (
              <button
                key={cat.id}
                onClick={() => togglePref(cat.id)}
                className={`flex flex-col items-center gap-1 rounded-xl py-2.5 px-1 border transition-all ${
                  on ? "bg-terracotta/12 border-terracotta/30" : "bg-card/30 border-foreground/10 opacity-40"
                }`}
              >
                <span className="text-[20px]">{cat.icon}</span>
                <span className={`text-[9px] font-semibold leading-tight text-center ${on ? "text-terracotta" : "text-muted"}`}>
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ─── "View all" mode — full written layout ────────────────────────
  if (showAll) {
    return (
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-muted text-[10px] uppercase tracking-[0.2em] font-bold">
            Almanac tips
          </p>
          <div className="flex items-center gap-3">
            <button onClick={() => setShowAll(false)} className="text-terracotta text-[11px] font-semibold">
              Show less
            </button>
            <button onClick={() => setEditMode(true)} className="text-muted hover:text-foreground transition-colors" aria-label="Customize">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-2.5">
          {allVisible.map((tip, i) => (
            <div key={i} className="rounded-xl bg-card/40 border border-foreground/12 px-3.5 py-2.5">
              <p className="text-muted text-[10px] uppercase tracking-[0.15em] font-bold mb-1">
                {tip.icon} {tip.category}
              </p>
              <p className="text-foreground text-[13px] leading-snug">{tip.tip}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ─── Default: icon grid — all icons visible, tap to expand one ────
  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-muted text-[10px] uppercase tracking-[0.2em] font-bold">
          Almanac tips
        </p>
        <button onClick={() => setEditMode(true)} className="text-muted hover:text-foreground transition-colors" aria-label="Customize tips">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
          </svg>
        </button>
      </div>

      {/* All icons in a grid — always visible */}
      <div className="grid grid-cols-5 gap-1.5 mb-3">
        {allVisible.map((tip) => {
          const isOpen = expandedTip === tip.category;
          return (
            <button
              key={tip.category}
              onClick={() => setExpandedTip(isOpen ? null : tip.category)}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-2 px-1 border transition-all ${
                isOpen
                  ? "bg-terracotta/12 border-terracotta/30"
                  : "bg-card/40 border-foreground/8 hover:bg-card/60"
              }`}
            >
              <span className="text-[20px]">{tip.icon}</span>
              <span className={`text-[8px] font-semibold leading-tight text-center ${isOpen ? "text-terracotta" : "text-muted"}`}>
                {tip.category.split(" & ")[0].split(" ").slice(0, 1).join("")}
              </span>
            </button>
          );
        })}
      </div>

      {/* Expanded tip */}
      {expandedTip && (() => {
        const tip = allVisible.find((t) => t.category === expandedTip);
        if (!tip) return null;
        return (
          <div className="rounded-2xl bg-card/50 border border-foreground/12 p-4 mb-3">
            <p className="text-muted text-[10px] uppercase tracking-[0.15em] font-bold mb-1.5">
              {tip.icon} {tip.category}
            </p>
            <p className="text-foreground text-[13px] leading-relaxed">{tip.tip}</p>
          </div>
        );
      })()}

      {/* View all button */}
      <button
        onClick={() => setShowAll(true)}
        className="w-full text-center text-terracotta/70 text-[11px] font-semibold hover:text-terracotta transition-colors"
      >
        View all tips
      </button>
    </div>
  );
}

/* ─── Helpers ─── */

interface MetricTileProps {
  label: string;
  value: string;
  hint?: string;
  glyph: string;
  accent: "amber" | "sage" | "cream" | "terracotta";
  onClick?: () => void;
}

function MetricTile({ label, value, hint, glyph, accent, onClick }: MetricTileProps) {
  const accentColor =
    accent === "amber" ? "var(--rust)"
    : accent === "sage" ? "var(--sage)"
    : accent === "terracotta" ? "var(--terracotta)"
    : "var(--foreground-muted)";

  return (
    <button
      type="button"
      onClick={onClick}
      className="scrapbook-card relative px-4 py-3.5
                  flex items-start gap-3 text-left
                  active:scale-[0.98] hover:brightness-[1.02] transition-all"
    >
      <div
        className="wax-seal shrink-0 mt-0.5"
        style={{
          background: `radial-gradient(circle at 35% 35%, ${accentColor}, var(--rust))`,
        }}
      >
        <span className="text-sm leading-none" aria-hidden="true">{glyph}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p
          className="text-[9px] uppercase tracking-[0.18em] font-bold mb-0.5"
          style={{ color: accentColor }}
        >
          {label}
        </p>
        <p className="text-foreground text-[14px] font-semibold leading-tight capitalize" style={{ fontFamily: "var(--font-ui)" }}>
          {value}
        </p>
        {hint && (
          <p className="text-secondary text-[12px] leading-snug mt-1">
            {hint}
          </p>
        )}
      </div>
      <span className="text-muted text-[11px] mt-1 shrink-0">▸</span>
    </button>
  );
}


function MiniFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-card/50 border border-foreground/12 px-3 py-2.5">
      <p className="text-secondary text-[9px] uppercase tracking-[0.18em] font-bold mb-0.5">
        {label}
      </p>
      <p className="text-foreground text-[13px] font-semibold capitalize">{value}</p>
    </div>
  );
}

/** Grab the first sentence (or first ~80 chars) from a longer string */
function shortHint(text: string): string {
  const firstSentence = text.split(/\.\s/)[0];
  if (firstSentence.length <= 80) return firstSentence + (firstSentence.endsWith(".") ? "" : ".");
  return firstSentence.slice(0, 77).replace(/\s+\S*$/, "") + "…";
}

function elementGlyph(element: string): string {
  const e = element.toLowerCase();
  if (e.includes("fire")) return "🔥";
  if (e.includes("water")) return "💧";
  if (e.includes("earth")) return "🌿";
  if (e.includes("air")) return "🌬";
  return "✦︎";
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function monthName(m: number): string {
  return [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ][m - 1] ?? "";
}

function formatMoonDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function daysPhrase(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

const ELEMENT_LORE: Record<
  "fire" | "water" | "earth" | "air",
  { keyword: string; story: string; practice: string }
> = {
  fire: {
    keyword: "Spark · courage · will",
    story:
      "Fire is the element of initiation — the spark that turns an idea into an action. Aries, Leo, and Sagittarius carry it. Fire energy is bright, direct, and hungry to move.",
    practice:
      "Do the thing you've been putting off. Move your body. Speak up. Light a candle with intention and let it mark the beginning of something.",
  },
  water: {
    keyword: "Feeling · intuition · depth",
    story:
      "Water is the element of emotion and memory — everything that flows underneath. Cancer, Scorpio, and Pisces carry it. Water energy is soft, perceptive, and knows without being told.",
    practice:
      "Let yourself feel what you've been avoiding. Take a bath. Cry if you need to. Journal. Trust the dream you remembered this morning.",
  },
  earth: {
    keyword: "Grounding · patience · body",
    story:
      "Earth is the element of the tangible — the slow, steady work of making things real. Taurus, Virgo, and Capricorn carry it. Earth energy is practical, sensual, and respects time.",
    practice:
      "Tend to one small physical thing — a plant, a meal, a drawer. Walk outside and touch the ground. Build something you can see by the end of the day.",
  },
  air: {
    keyword: "Thought · voice · connection",
    story:
      "Air is the element of the mind and the word — ideas, language, and the space between people. Gemini, Libra, and Aquarius carry it. Air energy is curious, social, and plays with possibility.",
    practice:
      "Write something down. Have the conversation. Read a page that has nothing to do with your day. Open a window and let the breeze move through.",
  },
};
