"use client";

/**
 * Onboarding — seven screens.
 *
 * Screens:
 *  0  Welcome
 *  1  Birth data
 *  2  Big three + sect reveal (immediately after the chart — the payoff)
 *  3  Headline cards, or a Sun and Moon reading when there is no birth time
 *  4  Keep this (account)
 *  5  Meet Dolly
 *  6  Notifications, which finishes onboarding
 *
 * Demographics, the free deck, the moon practice and the orientation screen
 * used to follow the account step. They now appear the first time someone
 * opens the part of the app they belong to; see lib/onboardingSteps.
 */

import { takeStartEmail } from "@/lib/startEmail";
import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { latestAdultBirthDate, signupAgeError } from "@/lib/age";
import { useRouter } from "next/navigation";
import { clearOnSignOut } from "@/lib/accountIsolation";
import { invalidateProfile } from "@/lib/profileCache";
import CitySearch, { LocationResult } from "@/components/CitySearch";
import { takeBirthForSignup } from "@/lib/calculators/handoff";
import SignPlate from "@/components/SignPlate";
import { supabase } from "@/lib/supabase";
import { saveChart } from "@/lib/saveChart";
import { roughTime } from "@/lib/astro/roughTime";
import { moonSignRange, sunSignRange, type MoonRange } from "@/lib/astro/moonRange";
import { SIGN_FULL } from "@/lib/knowledge";
import { getSectLight, getLordOfTheYear } from "@/lib/rulers";
import { TRIAL_DAYS } from "@/lib/tier";
import { getChartRuler } from "@/lib/chartRuler";
import Logo from "@/components/Logo";
import { composeBigThreeReading, composeEitherReading } from "@/lib/bigThreeReading";
import { localDaylightNote } from "@/lib/astro/localDaylightTime";
import LocalDaylightNote from "@/components/LocalDaylightNote";
import { ONBOARDING_STEP_KEY, LEGACY_ONBOARDING_STEP_KEY, STEP, TOTAL_STEPS, readSavedStep } from "@/lib/onboardingSteps";
import { friendlyAuthError } from "@/lib/authErrors";
import { signInWithProvider } from "@/lib/socialSignIn";
import { AppleIcon } from "@/components/SocialIcons";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { apiUrl } from "@/lib/apiBase";
import { firstTouch, trackEvent, trackLead } from "@/lib/tracking";
import { useIsDesktop } from "@/lib/useIsDesktop";
import DeskSignupPanel from "@/components/onboarding/DeskSignupPanel";
import { DAILY_TIMES } from "@/lib/notifications/catalogue";
import PasswordInput from "@/components/PasswordInput";

/**
 * The account ask is its own screen (step 4), after the chart rather than
 * before it. Birth details calculate the chart with no account at all (the
 * chart API needs no auth), the reveal and the headline cards land, and only
 * then does anyone get asked to sign up — for something they can already see.
 *
 * TOTAL_STEPS and the saved-step key live in lib/onboardingSteps, along with
 * the translation for anyone part-way through the old eleven-screen flow.
 */
const LS_KEY = ONBOARDING_STEP_KEY;

/* ── palette ── */
const PAPER = "var(--background)";
const PAPER_DEEP = "var(--background-elevated)";
const INK = "var(--foreground)";
const TERRACOTTA = "var(--terracotta)";
const AMBER = "var(--amber)";
const SAGE = "var(--sage)";
const CREAM = "var(--cream)";

const DRAFT_KEY = "mapped:birthDraft";

function signOrNone(s?: string | null): string | undefined {
  return s ? fullSign(s) : undefined;
}

function fullSign(s?: string | null): string {
  if (!s) return "?";
  return SIGN_FULL[s] || s;
}

/* ── Types for chart data ── */
interface ChartPlanet {
  name: string;
  sign: string;
  house: string | null;
}
interface ChartHouse {
  number: number;
  sign: string;
}
interface ChartData {
  previewMoon?: MoonRange | null;
  previewSun?: MoonRange | null;
  planets: ChartPlanet[];
  houses: ChartHouse[];
  bigThree?: { sun?: string; moon?: string; rising?: string };
  [key: string]: unknown;
}

export default function OnboardingPage() {
  const router = useRouter();

  /* ── navigation state ── */
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"left" | "right">("left");
  const [animating, setAnimating] = useState(false);

  /* ── birth data form ── */
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  /**
   * Empty, not "12:00".
   *
   * The field was pre-filled with noon AND the "Exact" tab was pre-selected,
   * and birthValid only checked that birthTime was truthy. So someone who did
   * not know their time — or simply did not notice the field — could submit
   * noon, asserted as exact, and be given a rising sign, houses and a sect
   * reading built on it. Unlike the "Don't know" path nothing downstream
   * knows to hedge, because unknownTime is false: calculateChart emits the
   * Ascendant and all twelve houses as real. That is precisely the fabricated
   * precision the astro library goes out of its way to refuse, manufactured
   * by a default value.
   */
  const [birthTime, setBirthTime] = useState("");
  const [unknownTime, setUnknownTime] = useState(false);
  /** null until they choose. Pre-selecting "Exact" asserted a precision
   *  nobody had claimed — see birthTime above. */
  const [timePrecision, setTimePrecision] = useState<"exact" | "approximate" | "unknown" | null>(null);
  const [timeWindow, setTimeWindow] = useState<string | null>(null);
  const [dayNightKnown, setDayNightKnown] = useState(false);
  const [isDaytime, setIsDaytime] = useState<boolean | null>(null);
  const [cityQuery, setCityQuery] = useState("");
  const [location, setLocation] = useState<LocationResult | null>(null);
  const [zodiacSystem, setZodiacSystem] = useState<"tropical" | "sidereal">("tropical");
  const [ayanamsa, setAyanamsa] = useState<"lahiri" | "krishnamurti" | "raman">("lahiri");

  /**
   * What they typed, kept for this tab.
   *
   * A refresh emptied every field, and after the chart was built it also lost
   * how sure they were of their birth time, so the account was saved with
   * nothing there and the app could no longer hedge a rough time.
   */
  const draftRead = useRef(false);
  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "null");
      if (d) {
        if (d.name) setName(d.name);
        if (d.birthDate) setBirthDate(d.birthDate);
        if (d.birthTime) setBirthTime(d.birthTime);
        if (d.timePrecision) { setTimePrecision(d.timePrecision); setUnknownTime(d.timePrecision === "unknown"); }
        if (d.timeWindow) setTimeWindow(d.timeWindow);
        setDayNightKnown(!!d.dayNightKnown);
        setIsDaytime(d.isDaytime ?? null);
        if (d.location) { setLocation(d.location); setCityQuery(d.location.display_name); }
        if (d.zodiacSystem) setZodiacSystem(d.zodiacSystem);
        if (d.ayanamsa) setAyanamsa(d.ayanamsa);
      }
    } catch { /* a broken draft is no draft */ }
    draftRead.current = true;
  }, []);
  useEffect(() => {
    if (!draftRead.current || (!name && !birthDate && !location && !timePrecision)) return;
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
        name, birthDate, birthTime, timePrecision, timeWindow, dayNightKnown, isDaytime, location, zodiacSystem, ayanamsa,
      }));
    } catch { /* full or blocked: typing still works */ }
  }, [name, birthDate, birthTime, timePrecision, timeWindow, dayNightKnown, isDaytime, location, zodiacSystem, ayanamsa]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  /* ── account fields ── */
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [hasAccount, setHasAccount] = useState(false);
  const [existingUserId, setExistingUserId] = useState<string | null>(null);
  // Who is signed in, for "Signed in as … Not you?" on the birth data screen.
  const [existingEmail, setExistingEmail] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [existingUserName, setExistingUserName] = useState<string | null>(null);
  /** The Sunday email, asked for here now that the homepage sends people straight to their chart. Off until they tick it. */
  const [wantsSundayEmail, setWantsSundayEmail] = useState(false);

  /* The homepage's "Make your free chart" box passes the address along, so they don't type it twice. */
  useEffect(() => {
    try {
      const fromHome = takeStartEmail();
      if (fromHome) setEmail((cur) => cur || fromHome);
    } catch { /* no address to carry over */ }
  }, []);

  const [isSubmitting, setIsSubmitting] = useState(false);
  /**
   * Set to the address we just sent a confirmation link to. While this holds
   * a value the flow stops and shows the "check your inbox" screen rather
   * than advancing into a signed-out dead end.
   */
  const [awaitingConfirm, setAwaitingConfirm] = useState<string | null>(null);
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const [error, setError] = useState("");
  const [birthDataDone, setBirthDataDone] = useState(false);

  /* ── chart results (for screens 3-4) ── */
  const [chartData, setChartData] = useState<ChartData | null>(null);

  /* ── notifications (richer model) ── */
  const [notifPref, setNotifPref] = useState<"all" | "important" | "none" | null>(null);
  const [notifSubStep, setNotifSubStep] = useState<0 | 1 | 2>(0); // 0=philosophy, 1=preferences, 2=time
  const [notifToggles, setNotifToggles] = useState<Record<string, boolean>>({
    daily_content: false,
    full_moon: true,
    new_moon: true,
    quarter_moon: false,
    major_transits: true,
    retrograde_stations: true,
    birthday_week: true,
    solar_return: true,
    eclipses: true,
    mercury_retrograde: true,
    major_ingresses: true,
    practice_reminders: false,
    re_engagement: false,
  });
  const [notifHour, setNotifHour] = useState(19); // 7 PM default
  const [notifMinute, setNotifMinute] = useState(0);
  // The daily horoscope is asked for here, with its time, rather than
  // switched on for everyone: a daily push has to be something you chose.
  const [dailyOn, setDailyOn] = useState(false);

  /* ── headline cards swipe index ── */
  const [cardIndex, setCardIndex] = useState(0);

  /* ── swipe handling ── */
  const touchStartX = useRef(0);
  const touchDeltaX = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  /**
   * On a laptop the phone app's welcome screen is skipped. The page itself
   * explains Mapped in the panel beside the form (DeskSignupPanel), so a
   * laptop visitor goes straight to their birth details.
   */
  const isDesktop = useIsDesktop();

  /* ── Restore step from localStorage ──
     restoreTarget holds the step we are on our way back to. It exists because
     the persist effect below runs in the same commit as this one, while `step`
     is still 0 — so it used to write 0 over the saved step immediately. On the
     next mount the restore then read that 0 and put the user back at the
     welcome screen, losing their place in a ten-screen signup. Traced writes:
       read step => 6   (restore)
       write   => 0     (persist, same commit, step not updated yet)
       read step => 0   (restore, next mount — the value is gone) */
  const restoreTarget = useRef<number | null>(null);

  useEffect(() => {
    // readSavedStep also translates a step saved by the old eleven-screen
    // flow (see lib/onboardingSteps), so someone mid-way through it lands on
    // the screen that now stands where theirs was.
    const parsed = readSavedStep(localStorage);
    if (parsed !== null) {
      // The reveal and headline screens draw the chart, so they need it.
      // Past the account step nothing does: Meet Dolly and notifications
      // restore without it, which matters for someone coming back in a new
      // tab, where sessionStorage starts empty.
      const storedChart = sessionStorage.getItem("mapped:chartData");
      if (parsed >= STEP.reveal && storedChart) {
        setChartData(JSON.parse(storedChart));
        setBirthDataDone(true);
        restoreTarget.current = parsed;
        setStep(parsed);
      } else if (parsed < STEP.reveal || parsed >= STEP.dolly) {
        restoreTarget.current = parsed;
        setStep(parsed);
      }
    }
  }, []);

  /* The free chart pages (/birth-chart, /lifepath and the rest) pass along the
     birthday someone just typed, so they don't type it twice. Runs after the
     restore: a half-finished chart from an earlier visit gives way to it. */
  useEffect(() => {
    const b = takeBirthForSignup();
    if (!b) return;
    setBirthDate(b.birthDate);
    if (b.birthTime) {
      setBirthTime(b.birthTime);
      setTimePrecision("exact");
    } else if (b.from !== "numerology" && b.from !== "chinese-zodiac") {
      // They ticked "I don't know my birth time". Those two never ask.
      setBirthTime("12:00");
      setTimePrecision("unknown");
      setUnknownTime(true);
    }
    if (b.place) {
      setLocation(b.place);
      setCityQuery(b.place.display_name);
    }
    const saved = restoreTarget.current;
    if (saved !== null && saved > STEP.birth && saved <= STEP.account) {
      restoreTarget.current = STEP.birth;
      setStep(STEP.birth);
    }
  }, []);

  // Declared after the restore above on purpose: when both run in the same
  // commit (the laptop view known from the first frame, as on a move here
  // from the homepage), a restored "welcome" must not undo the skip.
  useEffect(() => {
    if (!isDesktop || step !== STEP.welcome || awaitingConfirm) return;
    // On the way back to a later saved screen: leave it to the restore.
    if (restoreTarget.current !== null && restoreTarget.current !== STEP.welcome) return;
    // A restored "welcome" would otherwise hold the step from being saved.
    if (restoreTarget.current === STEP.welcome) restoreTarget.current = null;
    setStep(STEP.birth);
  }, [isDesktop, step, awaitingConfirm]);

  /**
   * Nothing is drawn until this browser has said where the person is.
   *
   * The server, and the first frame in the browser, can only draw screen 0
   * (the phone's "Hi. We're Mapped" welcome) in the phone layout: the saved
   * step lives in localStorage and the laptop check needs the window. So
   * refreshing the birthday screen on a laptop flashed the phone welcome
   * before jumping back (Taylor, Dec 17 2026). `restored` turns true in the
   * render after the restore above and useIsDesktop have both run, and on a
   * laptop the welcome screen is never drawn at all, since it is skipped.
   * Declared after the restore on purpose, so it runs after it.
   */
  const [restored, setRestored] = useState(false);
  useEffect(() => { setRestored(true); }, []);
  const holdFirstPaint = !restored || (isDesktop && step === STEP.welcome && !awaitingConfirm);

  /* ── Persist step changes ── */
  useEffect(() => {
    // Hold off until the restored step has actually rendered; writing before
    // then is what destroyed it.
    if (restoreTarget.current !== null && step !== restoreTarget.current) return;
    restoreTarget.current = null;
    localStorage.setItem(LS_KEY, String(step));
  }, [step]);

  /* ── leave an account that isn't theirs, same as Account > Sign out ── */
  async function signOutHere() {
    setSigningOut(true);
    try {
      const { unsubscribeFromPush } = await import("@/lib/notifications");
      await unsubscribeFromPush();
    } catch { /* the sign-out matters more than the tidy-up */ }
    try { await supabase.auth.signOut(); } catch { /* clear local state anyway */ }
    clearOnSignOut();
    invalidateProfile();
    try { localStorage.removeItem(ONBOARDING_STEP_KEY); } catch { /* fine */ }
    router.replace("/welcome?mode=signin");
  }

  /* ── check if user is already signed in ── */
  useEffect(() => {
    async function checkSession() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setExistingUserId(session.user.id);
          setExistingEmail(session.user.email ?? null);
          const userName = session.user.user_metadata?.name ||
                           session.user.user_metadata?.full_name || "";
          setExistingUserName(userName);
          if (userName) setName((typed) => typed || userName);
        }
      } catch { /* not blocking */ }
    }
    checkSession();
  }, []);

  /* ── navigation helpers ── */
  // Screen 6 (pick your free deck) used to be skipped: it offered decks that
  // were not in the catalog and saved to profiles.free_deck, a column that does
  // not exist, so the write silently failed and nobody got anything. It now
  // grants a real deck through /api/decks/claim-free and is shown again.
  const SKIP_SCREENS = new Set<number>([]);

  const goTo = useCallback(
    (next: number, dir: "left" | "right") => {
      if (animating) return;
      if (next < 0 || next >= TOTAL_STEPS) return;
      // Auto-skip disabled screens
      let target = next;
      while (SKIP_SCREENS.has(target) && target >= 0 && target < TOTAL_STEPS) {
        target += dir === "left" ? 1 : -1;
      }
      if (target < 0 || target >= TOTAL_STEPS) return;
      setDirection(dir);
      setAnimating(true);
      setTimeout(() => {
        setStep(target);
        setAnimating(false);
        /**
         * Put focus on the new screen's heading.
         *
         * Every goNext() swapped the entire screen and left focus on <body>,
         * announcing nothing. A screen-reader user pressed a button and heard
         * silence, then had to re-read from the top to work out whether
         * anything had happened — ten times in a row. The live region below
         * says which step it is; this puts them at the start of it.
         */
        requestAnimationFrame(() => {
          const heading = containerRef.current?.querySelector<HTMLElement>("h1, h2");
          heading?.focus();
        });
      }, 280);
    },
    [animating],
  );

  const goNext = useCallback(() => goTo(step + 1, "left"), [goTo, step]);
  const goPrev = useCallback(() => goTo(step - 1, "right"), [goTo, step]);

  const touchStartY = useRef(0);

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    touchDeltaX.current = 0;
  }
  function onTouchMove(e: React.TouchEvent) {
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  }
  function onTouchEnd(e: React.TouchEvent) {
    const deltaY = Math.abs(e.changedTouches[0].clientY - touchStartY.current);
    // Only navigate if swipe was mostly horizontal (not a scroll gesture)
    if (Math.abs(touchDeltaX.current) > 50 && Math.abs(touchDeltaX.current) > deltaY * 1.5) {
      // Swiping on skips a screen, so it can't be the way past the two that
      // collect something: birth data, and the account that keeps the chart.
      if (touchDeltaX.current < 0 && step < TOTAL_STEPS - 1 && step !== STEP.birth && step !== STEP.account) goNext();
      else if (touchDeltaX.current > 0 && step > 0) goPrev();
    }
  }

  /* ── finish onboarding ── */
  const [finishing, setFinishing] = useState(false);
  async function finishOnboarding() {
    if (finishing) return;
    setFinishing(true);
    setError("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const { error: err } = await supabase
          .from("profiles")
          .update({ onboarding_completed: true })
          .eq("id", session.user.id);
        if (err) throw err;
      }
    } catch {
      // Going on to Home regardless sent them straight back to the first
      // screen, with their place lost and nothing said: Home asks the account
      // whether this is finished, and it was not.
      setError("We couldn\u2019t save that just now. Your chart is safe. Check your connection and try again.");
      setFinishing(false);
      return;
    }
    sessionStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem(LS_KEY);
    localStorage.removeItem(LEGACY_ONBOARDING_STEP_KEY);
    // Home, not the chart: the old last screen was a map of where everything
    // lives, and that is now the "Start with these" card on Home. Landing
    // there keeps it at the same point in someone's first visit.
    router.replace("/home");
  }

  /* ── birth data submit ── */
  const birthValid = name.trim() && birthDate && location && timePrecision !== null && (
    timePrecision === "unknown" || birthTime
  ) && (
    timePrecision !== "approximate" || timeWindow
  );
  const accountValid = existingUserId ? true : (email.trim() && password.length >= 6);

  /**
   * Send another confirmation link.
   *
   * There was no way to do this anywhere in the app, so anyone whose email was
   * delayed, filtered or lost was stuck for good: signing in told them to
   * confirm first, and nothing could issue a new link.
   */
  async function resendConfirmation() {
    if (!awaitingConfirm) return;
    setResendState("sending");
    try {
      const { error: err } = await supabase.auth.resend({ type: "signup", email: awaitingConfirm });
      setResendState(err ? "failed" : "sent");
    } catch {
      setResendState("failed");
    }
  }

  async function handleBirthSubmit() {
    if (isSubmitting) return;

    /**
     * Say what is missing, rather than doing nothing.
     *
     * The button used to be `disabled`, so this early return was unreachable
     * and silence was the whole experience: nothing happened, nothing was
     * announced, and nothing named the field at fault. The city is the one
     * that actually traps people, because it is only set by choosing a
     * suggestion and there was no way to do that without a mouse.
     */
    if (!birthValid) {
      const missing =
        !name.trim() ? { msg: "Please add your name.", id: "signup-name" }
        : !birthDate ? { msg: "Please add your birth date.", id: "signup-birthdate" }
        : timePrecision === null ? { msg: "Please say how sure you are of your birth time \u2014 exact, a rough idea, or you don\u2019t know.", id: "signup-birthtime-precision" }
        : timePrecision !== "unknown" && !birthTime ? { msg: "Please add your birth time, or choose \u201cDon\u2019t know\u201d.", id: "signup-birthtime" }
        : { msg: "Please choose your birth city from the list of suggestions.", id: "signup-city" };
      setError(missing.msg);
      // Focus the field at fault, so the message is not just read out but
      // acted on — otherwise they hear it and are still nowhere near it.
      requestAnimationFrame(() => {
        document.getElementById(missing.id)?.focus();
      });
      return;
    }

    // Mapped is 18+. Say so at the door, kindly, rather than letting someone
    // build a chart and an account the terms then say they can't have.
    const ageProblem = signupAgeError(birthDate);
    if (ageProblem) {
      setError(ageProblem);
      requestAnimationFrame(() => { document.getElementById("signup-birthdate")?.focus(); });
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      // Kept so the reveal's "My town was on standard time" switch can ask
      // for the same chart again with one thing changed (see switchBirthZone).
      const chartRequest = {
        name: name.trim(),
        birthDate,
        birthTime: timePrecision === "unknown" ? null : birthTime,
        unknownTime: timePrecision === "unknown",
        birthTimePrecision: timePrecision,
        birthTimeWindow: timeWindow,
        dayNightKnown,
        isDaytime,
        latitude: parseFloat(location!.lat),
        longitude: parseFloat(location!.lon),
        cityName: location!.display_name,
        zodiacSystem,
        ...(zodiacSystem === "sidereal" ? { ayanamsa } : {}),
      };
      sessionStorage.setItem("mapped:chartRequest", JSON.stringify(chartRequest));
      const res = await fetch("/api/chart/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(chartRequest),
      });
      if (!res.ok) throw new Error("Chart calculation failed. Try again.");
      // The name rides along with the chart so the result screen and the
      // Big 3 reading have it (the reading request is refused without one).
      const result = { ...(await res.json()), name: name.trim() };

      if (timePrecision === "unknown") {
        result.unknownTime = true;
        try {
          result.previewMoon = moonSignRange({
            birthDate, latitude: Number(location!.lat), longitude: Number(location!.lon),
            zodiacSystem, ayanamsa, timezone: result.timezone,
          });
          result.previewSun = sunSignRange({
            birthDate, latitude: Number(location!.lat), longitude: Number(location!.lon),
            zodiacSystem, ayanamsa, timezone: result.timezone,
          });
        } catch { result.previewMoon ??= null; result.previewSun ??= null; }
      }
      setChartData(result as ChartData);
      sessionStorage.setItem("mapped:chartData", JSON.stringify(result));
      // Kept so the account step can save it once there is someone to save
      // it for, and so a confirmation-email round trip does not lose it.
      sessionStorage.setItem("chartResult", JSON.stringify(result));

      goNext();
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  /**
   * Step 4, with Apple or Google instead of email. Keeps the chart where
   * /auth/verify looks for it, then hands off to the provider (an in-app
   * browser sheet inside the native app — see lib/socialSignIn).
   */
  function keepChartForVerify() {
    try {
      const result = sessionStorage.getItem("chartResult") || (chartData ? JSON.stringify(chartData) : null);
      if (result) sessionStorage.setItem("chartResult", result);
    } catch { /* the step restore still has mapped:chartData */ }
  }

  async function social(provider: "google" | "apple") {
    setError("");
    keepChartForVerify();
    const { error: err } = await signInWithProvider(provider);
    if (err) setError(friendlyAuthError(err));
  }

  /**
   * Step 4: make the account, now that they have seen what it is for.
   *
   * Everything below used to run inside handleBirthSubmit, before the chart
   * had been shown to anybody.
   */
  /** Adds them to the Sunday email list. Never blocks or fails the account step. */
  async function joinSundayEmail(addr: string) {
    try {
      if (!addr) {
        const { data: { session } } = await supabase.auth.getSession();
        addr = session?.user?.email || "";
      }
      if (!addr) return;
      await fetch(apiUrl("/api/newsletter/subscribe"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: addr, source: "signup", website: "", touch: firstTouch(),
          first_name: name.trim() || undefined,
          // The list keeps whole names; the chart says "Gem". Sent short, every
          // sign was refused and the weekly email could never be about theirs.
          sun: signOrNone(chartData?.bigThree?.sun), moon: signOrNone(chartData?.bigThree?.moon), rising: oneRising ? signOrNone(chartData?.bigThree?.rising) : null,
        }),
      });
    } catch { /* the account matters more than the email list */ }
  }

  async function handleAccountSubmit() {
    if (isSubmitting) return;
    if (!accountValid) {
      const missing = !email.trim()
        ? { msg: "Please add your email address.", id: "signup-email" }
        : { msg: "Please add a password of at least 6 characters.", id: "signup-password" };
      setError(missing.msg);
      requestAnimationFrame(() => { document.getElementById(missing.id)?.focus(); });
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const stored = sessionStorage.getItem("chartResult");
      const result = stored ? JSON.parse(stored) : chartData;
      if (!result) throw new Error("We lost your chart — please go back a step and rebuild it.");

      let userId: string | null = existingUserId;
      let isReturningUser = false;
      if (existingUserId) {
        // Already signed in (e.g. via Google)
        isReturningUser = true;
      } else if (hasAccount) {
        const { data, error: e } = await supabase.auth.signInWithPassword({ email, password });
        if (e) throw new Error(e.message.includes("Invalid login") ? "Wrong email or password." : e.message);
        userId = data.user?.id || null;
        isReturningUser = true;
      } else {
        const { data, error: e } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name: name.trim(), preferred_name: name.trim() } },
        });
        if (e) {
          if (
            e.message.includes("already registered") ||
            e.message.toLowerCase().includes("user already")
          ) {
            const { data: signInData, error: signInErr } =
              await supabase.auth.signInWithPassword({ email, password });
            if (signInErr) {
              if (signInErr.message.includes("Invalid login")) {
                setHasAccount(true);
                throw new Error(
                  "Looks like you already have an account! Check the \"I already have an account\" box and enter your password to sign in.",
                );
              }
              // Raw Supabase text used to reach the screen from here.
            throw new Error(signInErr.message);
            }
            userId = signInData.user?.id || null;
            isReturningUser = true;
          } else {
            throw new Error(e.message);
          }
        } else if (data.user && data.session) {
          userId = data.user.id;
        } else if (data.user && !data.session) {
          /**
           * Supabase made the account but wants the email confirmed first, so
           * there is no session yet.
           *
           * This used to call goNext() and say nothing. The person then walked
           * the next six screens signed out, and every write on the way
           * silently did nothing — demographics, notification preferences,
           * moon practice and the free deck are all wrapped in a session
           * check. At the end, onboarding_completed was never set, so the tab
           * layout bounced them back to /welcome. Ten screens of work, thrown
           * away, with no explanation at any point.
           *
           * Stop here instead and tell them. The chart is already calculated
           * and kept, so confirming the link resumes rather than restarts.
           */
          sessionStorage.setItem("chartResult", JSON.stringify(result));
          sessionStorage.setItem("pendingSave", "true");
          trackLead("onboarding", "signup");
          trackEvent("chart_created", { where: "onboarding" });
          if (wantsSundayEmail) void joinSundayEmail(email.trim());
          setAwaitingConfirm(email.trim());
          setIsSubmitting(false);
          return;
        }
      }

      if (!isReturningUser) { trackLead("onboarding", "signup"); trackEvent("chart_created", { where: "onboarding" }); }
      if (wantsSundayEmail && !hasAccount) void joinSundayEmail(existingUserId ? "" : email.trim());

      // If returning user already completed onboarding, skip straight to the app
      if (isReturningUser && userId) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", userId)
          .single();
        if (profile?.onboarding_completed === true) {
          router.replace("/home");
          return;
        }
      }

      if (userId) {
        // After Google or Apple, /auth/verify has usually saved this chart
        // already. Saving again gave the new account two copies of it.
        const { data: already } = await supabase
          .from("charts")
          .select("id")
          .eq("user_id", userId)
          .eq("name", result.name)
          .eq("birth_date", result.birthDate)
          .limit(1);
        if (!already?.length) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await saveChart(userId, result as any);
        }
        sessionStorage.removeItem("chartResult");
        // Remember the name they typed, so every screen uses it rather than
        // the name Google or Apple sent (see lib/chosenName).
        const typed = (name.trim() || result.name || "").trim();
        if (typed) await supabase.auth.updateUser({ data: { preferred_name: typed } });
        // Save birth time precision data
        await supabase.from("profiles").update({
          birth_time_precision: timePrecision,
          birth_time_window: timeWindow,
          day_night_known: dayNightKnown,
          is_daytime: isDaytime,
        }).eq("id", userId);
      }

      setBirthDataDone(true);
      goNext();
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  /* ── notification pref save (granular) ── */
  async function saveNotifPref() {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await supabase.from("profiles").update({
        notification_preferences: {
          ...notifToggles,
          preferred_hour: notifHour,
          paused_until: null,
          email_marketing: false,
        },
      }).eq("id", session.user.id);
    }
    goNext();
  }

  /* ── computed chart insights ── */
  // Only a rough time: the rising sign can be any of two or three, and what
  // comes from it waits for an exact time.
  const rough = useMemo(() => {
    if (!chartData || timePrecision !== "approximate") return null;
    try {
      return roughTime(timeWindow, {
        name: "", birthDate, latitude: Number(chartData.latitude), longitude: Number(chartData.longitude), cityName: "",
        timezone: (chartData.timezone as string | null | undefined) ?? null, zodiacSystem, ayanamsa,
      });
    } catch { return null; }
  }, [chartData, timePrecision, timeWindow, birthDate, zodiacSystem, ayanamsa]);
  const oneRising = !rough || rough.risings.length < 2;
  const sectInfo = chartData && rough?.day !== null
    ? getSectLight(chartData.planets, chartData.houses, (chartData.ascendant as { absPosition?: number } | null | undefined)?.absPosition)
    : null;
  const chartRulerInfo = chartData && oneRising
    ? getChartRuler(chartData.planets, chartData.houses, chartData.bigThree?.rising)
    : null;
  const lordInfo = chartData && birthDate && oneRising
    ? getLordOfTheYear(birthDate, chartData.planets, chartData.houses)
    : null;

  /**
   * With no birth time, the Moon sign is only certain when the Moon stayed in
   * one sign all day. It moves about 13° a day, so on roughly two dates in
   * five it changes sign. previewMoon is worked out once, when the chart is
   * built, with the same check the You tab uses.
   */
  const range = chartData?.previewMoon ?? null;
  // The Sun changes sign on about 12 days a year. Null on every other day.
  const sunRange = chartData?.unknownTime && chartData.previewSun?.changesSign ? chartData.previewSun : null;

  /**
   * Births before 1970 that were read on daylight time only because the time
   * zone's reference city used it (lib/astro/localDaylightTime). Null for
   * everyone else, including every untimed birth.
   */
  const daylightNote = chartData && !chartData.unknownTime
    ? localDaylightNote({
        timezone: (chartData.timezone as string | null | undefined) ?? null,
        latitude: Number(chartData.latitude),
        longitude: Number(chartData.longitude),
        birthDate: String(chartData.birthDate ?? ""),
        birthTime: (chartData.birthTime as string | null | undefined) ?? null,
      })
    : null;

  /**
   * Recalculate the chart on standard time (zone = "UTC-06:00" and the like),
   * or undo that (zone = null, which looks the birthplace's zone up again).
   * Nothing is saved yet at this point in onboarding; the account step saves
   * whatever chart is in sessionStorage, so this replaces it there too.
   */
  async function switchBirthZone(zone: string | null) {
    if (!chartData) return;
    const saved = sessionStorage.getItem("mapped:chartRequest");
    const request = saved ? JSON.parse(saved) : {
      name: chartData.name, birthDate: chartData.birthDate, birthTime: chartData.birthTime,
      unknownTime: false, latitude: chartData.latitude, longitude: chartData.longitude,
      cityName: chartData.cityName, zodiacSystem: chartData.zodiacSystem,
    };
    const res = await fetch("/api/chart/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...request, timezone: zone }),
    });
    if (!res.ok) throw new Error("We couldn\u2019t update your chart. Try again.");
    const result = { ...(await res.json()), name: chartData.name };
    setChartData(result as ChartData);
    sessionStorage.setItem("mapped:chartData", JSON.stringify(result));
    sessionStorage.setItem("chartResult", JSON.stringify(result));
  }
  const moonLabel = range?.changesSign
    ? `${fullSign(range.start)} or ${fullSign(range.end)}`
    : chartData?.bigThree?.moon
    ? fullSign(chartData.bigThree.moon)
    : null;

  /**
   * The no-time reading for screen 3, built from the library's own text (no
   * AI, no network). When the Moon changed sign that day, the first sign gets
   * the full Moon reading and the second gets its themes line, so both
   * possibilities are there without repeating what the Moon is.
   */
  const noTimeReading = useMemo(() => {
    const sun = chartData?.bigThree?.sun;
    const moon = range?.start ?? chartData?.bigThree?.moon;
    if (!chartData?.unknownTime || !sun || !moon) return null;
    const first = composeBigThreeReading({ sun: sunRange?.start ?? sun, moon });
    const alsoSun = sunRange ? composeEitherReading("sun", [sunRange.start, sunRange.end])[1] : null;
    let alsoMoon: string | null = null;
    if (range?.changesSign) {
      const second = composeBigThreeReading({ sun, moon: range.end }).moon;
      const at = second.indexOf("With your Moon in");
      alsoMoon = at >= 0 ? second.slice(at) : second;
    }
    return { sun: first.sun, alsoSun, moon: first.moon, alsoMoon };
  }, [chartData, range, sunRange]);

  /* ── progress dots (skip disabled screens) ── */
  const dots = Array.from({ length: TOTAL_STEPS }, (_, i) => i).filter((i) => !SKIP_SCREENS.has(i));

  /* ── shared styles ── */
  const inputClass = `w-full px-4 py-2.5 rounded-xl
                      bg-card/50 border border-foreground/15
                      text-foreground placeholder:text-muted
                      focus:outline-none focus:border-terracotta focus:ring-2 focus:ring-terracotta/20
                      text-sm`;
  const labelClass = "text-[10px] uppercase tracking-widest text-secondary font-semibold";

  const slideClass = animating
    ? direction === "left"
      ? "translate-x-[-100%] opacity-0"
      : "translate-x-[100%] opacity-0"
    : "translate-x-0 opacity-100";

  const ctaBtn = (enabled: boolean) =>
    `w-full py-3.5 rounded-full font-bold text-sm tracking-wide transition-all ${
      enabled
        ? "bg-terracotta hover:opacity-90 active:scale-[0.98]"
        : "bg-foreground/15 text-muted cursor-not-allowed"
    }`;
  // --on-brass: dark ink on the dark theme's light gold, cream on the light
  // theme's dark gold. The old dark brown was ~2:1 on light-theme brass.
  const ctaTextColor = { color: "var(--on-brass)" };

  const ctaShadow = {
    boxShadow: "0 8px 20px -6px rgba(180, 81, 40, 0.4), 0 3px 8px -3px rgba(180, 81, 40, 0.25)",
  };

  /* ── headline cards data ──
     Written for someone who has never opened a birth chart. The first
     version led with "Your sect light", "Lord of the year" and
     "house 5", which are the first words a new person read after building
     a chart. Each card now names the idea in plain words, says what it is,
     then what it means for them. The full technical summaries are still on
     the chart page for people who want them. */
  const HOUSE_PLAIN: Record<string, string> = {
    "1": "how you come across", "2": "money and what you value", "3": "everyday conversations, siblings and neighbors",
    "4": "home and family", "5": "romance, fun and making things", "6": "daily routines, work and health habits",
    "7": "partners and close one-on-one relationships", "8": "shared money, intimacy and big changes",
    "9": "travel, learning and what you believe", "10": "career and reputation", "11": "friends, groups and hopes",
    "12": "rest, solitude and what you keep to yourself",
  };
  const PLANET_PLAIN: Record<string, string> = {
    Sun: "your sense of who you are", Moon: "your feelings and what you need to feel safe", Mercury: "how you think and talk",
    Venus: "love, taste and what you find beautiful", Mars: "your drive, and how you fight", Jupiter: "growth, generosity and luck",
    Saturn: "discipline, limits and what you build slowly", Uranus: "change and independence", Neptune: "dreams and intuition", Pluto: "power and transformation",
  };
  const houseNum = (h: string | null | undefined) => (h ? String(parseInt(String(h), 10)) : "");
  const where = (h: string | null | undefined) => { const n = houseNum(h); return HOUSE_PLAIN[n] ? `the part of your chart about ${HOUSE_PLAIN[n]}` : ""; };
  const uncertainMoon = (chartData?.unknownTime || timePrecision === "unknown")
    ? range ? range.changesSign ? `${fullSign(range.start)} or ${fullSign(range.end)}` : null : "Time needed to confirm"
    : null;
  const headlineCards = [
    chartRulerInfo
      ? {
          title: "The planet steering your chart",
          planet: chartRulerInfo.planet,
          sign: fullSign(chartRulerInfo.rulerSign),
          house: where(chartRulerInfo.rulerHouse),
          summary: `Every chart has one planet in charge of the whole thing, set by your rising sign. Yours is ${chartRulerInfo.planet}, the planet of ${PLANET_PLAIN[chartRulerInfo.planet] || "how you move through life"}. When ${chartRulerInfo.planet} shows up in your daily horoscope, it is talking about you directly.`,
        }
      : null,
    sectInfo
      ? {
          title: "Your guiding light",
          planet: sectInfo.sectLight,
          sign: fullSign(sectInfo.sectLightSign),
          house: where(sectInfo.sectLightHouse),
          summary: sectInfo.sect === "day"
            ? "You were born during the day, so the Sun leads your chart. You tend to work things out by doing them, out in the open, and you feel most like yourself when you're moving toward something."
            : "You were born at night, so the Moon leads your chart. You tend to work things out by feeling them first, on your own time, and you feel most like yourself when your inner life is looked after.",
        }
      : null,
    lordInfo
      ? {
          title: "This year's planet",
          planet: lordInfo.lordPlanet,
          sign: fullSign(lordInfo.lordSign),
          house: where(lordInfo.lordHouse),
          summary: `Each birthday, a different planet takes a turn shaping your year. Until your next birthday it's ${lordInfo.lordPlanet}, the planet of ${PLANET_PLAIN[lordInfo.lordPlanet] || "this year's theme"}. When ${lordInfo.lordPlanet} comes up in your horoscope this year, pay attention, because that's when this year's story moves.`,
        }
      : null,
  ].filter(Boolean) as Array<{
    title: string;
    planet: string;
    sign: string;
    house: string;
    summary: string;
  }>;

  if (holdFirstPaint) {
    return (
      <main
        data-theme="light"
        aria-busy="true"
        className="fixed inset-0"
        style={{ background: `radial-gradient(ellipse at top, ${PAPER} 0%, ${PAPER_DEEP} 100%)` }}
      />
    );
  }

  return (
    <main
      // The onboarding is a fixed light/paper experience (INK = var(--foreground),
      // text-foreground on cream). Pin the light theme so it stays legible even when
      // the app's saved theme is dark — otherwise --foreground flips to cream and the
      // copy disappears against the parchment. The step-2 sect reveal sets its own
      // explicit colors, so pinning light doesn't affect it.
      data-theme="light"
      className="fixed inset-0 flex flex-col lg:flex-row overflow-hidden"
      style={{
        background:
          step === 2 && sectInfo
            ? sectInfo.sect === "day"
              ? "linear-gradient(180deg, #d4a853 0%, #c49234 100%)"
              : "linear-gradient(180deg, #1a2744 0%, #0f1a30 100%)"
            : step === 0
            ? `var(--cream)`
            : `radial-gradient(ellipse at top, ${PAPER} 0%, ${PAPER_DEEP} 100%)`,
        color: step === 2 && sectInfo?.sect === "night" ? "#e8e0d4" : step === 0 ? "#3d3328" : INK,
      }}
    >
      {/* Paper grain (hidden on sect reveal) */}
      {step !== 2 && (
        <div
          className="absolute inset-0 opacity-[0.05] pointer-events-none mix-blend-multiply"
          style={{
            backgroundImage: `radial-gradient(${INK} 0.5px, transparent 0.5px)`,
            backgroundSize: "3px 3px",
          }}
        />
      )}

      {/* Laptop only: what Mapped is, beside the form. */}
      <DeskSignupPanel email={email} />

      {/* ── Mobile-width column ── */}
      <div
        ref={containerRef}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        className="relative z-10 w-full max-w-[440px] mx-auto flex-1 flex flex-col overflow-hidden"
      >
        {/*
          Back.
          A horizontal swipe was the ONLY way to return, which is a path-based
          gesture and needs a single-pointer alternative (WCAG 2.5.1) — and on
          desktop there was no way back at all. Someone who mistyped their
          birth date on step 1 and moved on could not return to fix it.

          Not on step 1: there is nothing before it, and not on the sect
          reveal, which paints its own colours.
        */}
        {step > 1 && !awaitingConfirm && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Go back a step"
            className="absolute top-8 left-3 z-30 w-11 h-11 rounded-full flex items-center justify-center"
            style={{ color: step === 2 && sectInfo?.sect === "night" ? "#e8e0d4" : INK }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        )}

        {/* Announced on every step change; see goTo. */}
        <p role="status" aria-live="polite" className="sr-only">
          {step > 0 ? `Step ${step} of ${dots.length - 1}` : ""}
        </p>

        {/* ── Progress bar ── */}
        {step > 0 && (
          <div
            className="absolute top-0 left-0 right-0 z-20 flex gap-1 px-4 pt-4"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={dots.length - 1}
            aria-valuenow={step}
            aria-valuetext={`Step ${step} of ${dots.length - 1}`}
            aria-label="Setup progress"
          >
            {dots.map((i) => (
              <div
                key={i}
                className="flex-1 h-0.5 rounded-full transition-all duration-300"
                style={{
                  backgroundColor:
                    i < step
                      ? TERRACOTTA
                      : i === step
                      ? step === 2 && sectInfo?.sect === "night"
                        ? "#e8e0d4"
                        : INK
                      // 0.15 was 1.34:1 — the remaining segments were
                      // invisible, so there was no track to read progress
                      // against. 0.45 measures 3.06:1.
                      : "rgba(42,31,24,0.45)",
                }}
              />
            ))}
          </div>
        )}

        {/* ── Card area ── */}
        <div className={`flex-1 min-h-0 flex flex-col transition-all duration-280 ease-out ${slideClass}`}>

          {/* ══════════ Screen 0: Welcome ══════════ */}
          {!awaitingConfirm && step === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
              <div className="mb-10">
                <h2 tabIndex={-1} className="text-[52px] leading-none tracking-tight" aria-label="Mapped">
                  <span style={{ fontFamily: "'Bodoni Moda', serif", fontStyle: "italic", fontWeight: 400 }}>mapp</span>
                  <span style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, letterSpacing: "-0.02em" }}>ed.</span>
                </h2>
              </div>
              <p
                className="text-foreground text-base leading-relaxed max-w-xs mb-10"
              >
                Hi. We&apos;re Mapped. We build your whole birth chart, and Dolly, our AI guide, answers
                your questions about it, with lessons and rituals to help you learn as you go.
              </p>
              <button
                onClick={goNext}
                className="px-12 py-3.5 rounded-full font-bold text-sm tracking-wide active:scale-[0.98] transition-all"
                style={{ ...ctaShadow, ...ctaTextColor, backgroundColor: "var(--brass)" }}
              >
                Begin
              </button>
            </div>
          )}

          {/*
            ══════════ Check your inbox ══════════
            Takes over the whole flow. Supabase made the account but there is
            no session until the link is clicked, and advancing past this is
            what used to throw away everything the person did next.
          */}
          {awaitingConfirm && (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
              <h1 tabIndex={-1} className="text-[28px] text-foreground mb-3 tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
                Check your inbox
              </h1>
              <p className="text-secondary text-sm leading-relaxed max-w-xs mb-2">
                We sent a confirmation link to <strong>{awaitingConfirm}</strong>.
              </p>
              <p className="text-secondary text-sm leading-relaxed max-w-xs mb-8">
                Open it on this device and we&rsquo;ll pick up where you left off &mdash; your chart is
                already built and waiting.
              </p>

              <button
                onClick={resendConfirmation}
                disabled={resendState === "sending" || resendState === "sent"}
                className="px-8 min-h-[44px] rounded-full bg-terracotta text-cream font-bold text-sm tracking-wide active:scale-[0.98] transition-all disabled:opacity-50"
                style={{ ...ctaShadow, ...ctaTextColor }}
              >
                {resendState === "sending" ? "Sending…" : resendState === "sent" ? "Link sent" : "Resend the link"}
              </button>

              {/* Announced, not just drawn. */}
              <p role="status" aria-live="polite" className="text-muted text-xs mt-3 min-h-[1rem]">
                {resendState === "sent"
                  ? "On its way. It can take a minute — check spam too."
                  : resendState === "failed"
                  ? "That didn't send. Give it a moment and try again."
                  : ""}
              </p>

              <button
                onClick={() => { setAwaitingConfirm(null); setResendState("idle"); }}
                className="mt-6 text-muted text-xs underline underline-offset-2 min-h-[44px]"
              >
                Use a different email
              </button>
            </div>
          )}

          {/* ══════════ Screen 1: Birth Data ══════════ */}
          {!awaitingConfirm && step === 1 && (
            <div className="flex-1 flex flex-col px-5 pt-12 pb-5 overflow-y-auto">
              <h1 tabIndex={-1}
                className="text-[28px] text-foreground mb-1 tracking-tight leading-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Your birth data
              </h1>
              <p className="text-secondary text-xs mb-1">
                We&apos;ll map your whole chart — Sun, Moon, Rising, and more — not just your sun sign. The more precise your details, the more precise your chart.
              </p>
              {/*
                "Never shared" was an absolute the app cannot defend, sitting
                two fields above a link to a privacy page that says the
                opposite in detail: a small town can be looked up with
                OpenStreetMap, and the chart goes to Anthropic whenever Dolly answers. An
                absolute is the one shape of this sentence that gets quoted
                back at you. This keeps the reassurance and drops the claim.
              */}
              <p className="text-muted text-[11px] mb-4">
                Your birth details are used to build your chart and answer your questions &mdash; nothing
                else. We don&rsquo;t sell them or advertise against them.{" "}
                <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">What we do with your data</a>
              </p>

              <div className="flex flex-col gap-3">
                {/* Name */}
                <div className="flex flex-col gap-1">
                  <label className={labelClass}>Full name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Taylor"
                    id="signup-name"
                    autoComplete="name"
                    maxLength={80}
                    aria-label="Full name"
                    className={inputClass}
                  />
                </div>

                {/* Birth date */}
                <div className="flex flex-col gap-1">
                  <label className={labelClass}>Birth date</label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    id="signup-birthdate"
                    max={latestAdultBirthDate()}
                    autoComplete="bday"
                    aria-label="Birth date"
                    className={inputClass}
                  />
                </div>

                {/* Birth time — 3-option system */}
                {/* A real group. These were three unrelated buttons to a
                    screen reader — no group name, no "1 of 3", and selection
                    conveyed only by a colour swap. */}
                <fieldset className="flex flex-col gap-2 border-0 p-0 m-0">
                  <legend className={labelClass}>Birth time</legend>
                  {/* Shown beside the choice, not after it: the reassurance
                      used to appear only once someone had already picked
                      "Don't know", which is after the moment of hesitation. */}
                  <p className="text-muted text-[11px] -mt-1">
                    Plenty of people don&rsquo;t know theirs. Your Moon sign may depend on your birth hour.
                  </p>

                  {/* Precision selector */}
                  <div role="radiogroup" aria-label="How sure are you of your birth time?" className="flex rounded-xl overflow-hidden border border-foreground/18">
                    {([
                      { key: "exact", label: "Exact" },
                      { key: "approximate", label: "Rough idea" },
                      { key: "unknown", label: "Don’t know" },
                    ] as const).map(({ key, label }) => (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={timePrecision === key}
                        id={key === "exact" ? "signup-birthtime-precision" : undefined}
                        onClick={() => {
                          setTimePrecision(key);
                          setUnknownTime(key === "unknown");
                          // Noon only when they have SAID they don't know, so
                          // unknownTime travels with it and everything
                          // downstream hedges. It is never an assumed default.
                          if (key === "unknown") { setBirthTime("12:00"); setTimeWindow(null); }
                          if (key === "exact") { setBirthTime(""); setTimeWindow(null); }
                        }}
                        className={`flex-1 py-2.5 min-h-[44px] text-[11px] font-medium transition-colors ${
                          timePrecision === key
                            ? "bg-ink text-cream"
                            : "bg-foreground/5 text-muted"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Exact: time picker */}
                  {timePrecision === "exact" && (
                    <input
                      type="time"
                      value={birthTime}
                      onChange={(e) => setBirthTime(e.target.value)}
                      id="signup-birthtime"
                      aria-label="Birth time"
                      className={inputClass}
                    />
                  )}

                  {/* Approximate: time window grid */}
                  {timePrecision === "approximate" && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {([
                        { key: "early_morning", label: "Early morning", desc: "5–8 AM" },
                        { key: "morning", label: "Morning", desc: "8–11 AM" },
                        { key: "midday", label: "Midday", desc: "11 AM–2 PM" },
                        { key: "afternoon", label: "Afternoon", desc: "2–5 PM" },
                        { key: "early_evening", label: "Early evening", desc: "5–8 PM" },
                        { key: "evening", label: "Evening", desc: "8–11 PM" },
                        { key: "late_night", label: "Late night", desc: "11 PM–midnight" },
                        { key: "overnight", label: "Overnight", desc: "Midnight–5 AM" },
                      ] as const).map(({ key, label, desc }) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setTimeWindow(key);
                            // Set midpoint for calculation
                            const midpoints: Record<string, string> = {
                              early_morning: "06:30", morning: "09:30", midday: "12:30",
                              afternoon: "15:30", early_evening: "18:30", evening: "21:30",
                              late_night: "23:30", overnight: "02:30",
                            };
                            setBirthTime(midpoints[key] || "12:00");
                          }}
                          className={`p-2 rounded-lg text-left border transition-all ${
                            timeWindow === key
                              ? "border-terracotta bg-terracotta/10"
                              : "border-foreground/12 bg-foreground/3"
                          }`}
                        >
                          <span className={`text-[11px] font-medium block ${timeWindow === key ? "text-terracotta" : "text-secondary"}`}>
                            {label}
                          </span>
                          <span className="text-[10px] text-muted">{desc}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Unknown: day/night checkbox */}
                  {timePrecision === "unknown" && (
                    <div className="rounded-xl border border-foreground/12 bg-foreground/3 p-3">
                      <p className="text-[11px] text-secondary mb-2">
                        Don&apos;t know your birth time? We&apos;ll build everything that doesn&apos;t depend on it — which is more than you&apos;d think.
                      </p>
                      {/* Same as the other one: a styled <button> that never
                          said whether it was checked. */}
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={dayNightKnown}
                        onClick={() => setDayNightKnown(!dayNightKnown)}
                        className="flex items-center gap-2 py-2 min-h-[44px]"
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                            dayNightKnown ? "border-sage bg-sage" : "border-foreground/55"
                          }`}
                        >
                          {dayNightKnown && (
                            <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                              <path d="M1 4L3.5 6.5L9 1" stroke={PAPER} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </span>
                        <span className="text-[11px] text-secondary">I know if it was day or night</span>
                      </button>
                      {dayNightKnown && (
                        <div className="flex gap-2 mt-2 ml-6">
                          <button
                            type="button"
                            onClick={() => setIsDaytime(true)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-all inline-flex items-center gap-1.5 ${
                              isDaytime === true ? "border-amber bg-amber/10 text-amber" : "border-foreground/15 text-muted"
                            }`}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <circle cx="12" cy="12" r="4" /><line x1="12" y1="2" x2="12" y2="4" /><line x1="12" y1="20" x2="12" y2="22" /><line x1="4.93" y1="4.93" x2="6.34" y2="6.34" /><line x1="17.66" y1="17.66" x2="19.07" y2="19.07" /><line x1="2" y1="12" x2="4" y2="12" /><line x1="20" y1="12" x2="22" y2="12" /><line x1="4.93" y1="19.07" x2="6.34" y2="17.66" /><line x1="17.66" y1="6.34" x2="19.07" y2="4.93" />
                            </svg>
                            Daytime
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsDaytime(false)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-all inline-flex items-center gap-1.5 ${
                              isDaytime === false ? "border-sage bg-sage/10 text-sage" : "border-foreground/15 text-muted"
                            }`}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                            </svg>
                            Nighttime
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </fieldset>

                {/* City */}
                <div className="flex flex-col gap-1">
                  <label className={labelClass}>Birth city</label>
                  <CitySearch
                    value={cityQuery}
                    onChange={(val) => {
                      setCityQuery(val);
                      if (location && val !== location.display_name) setLocation(null);
                    }}
                    onSelect={(loc) => setLocation(loc)}
                  />
                  {location && <p className="text-[11px]" style={{ color: SAGE }}>&#10003; {location.display_name}</p>}
                </div>

                {/* Advanced — zodiac system. Hidden by default; nearly everyone wants
                    Western (tropical), so we don't make newcomers face the choice. */}
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="text-[11px] text-muted self-start hover:text-secondary transition-colors py-1"
                >
                  {showAdvanced ? "− Hide advanced options" : "+ Advanced options"}
                </button>
                {showAdvanced && (
                  <div className="flex flex-col gap-1.5 -mt-1">
                    <label className={labelClass}>Zodiac system</label>
                    <div className="flex gap-2">
                      {(["tropical", "sidereal"] as const).map((sys) => (
                        <button
                          key={sys}
                          type="button"
                          onClick={() => setZodiacSystem(sys)}
                          className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all border ${
                            zodiacSystem === sys
                              ? "border-terracotta text-terracotta bg-terracotta/10"
                              : "border-foreground/15 text-muted bg-card/40"
                          }`}
                        >
                          {sys === "tropical" ? "Western" : "Vedic"}
                          <span className="block text-[9px] mt-0.5 opacity-60 capitalize font-normal">{sys}</span>
                        </button>
                      ))}
                    </div>
                    {zodiacSystem === "sidereal" && (
                      <div className="flex gap-2 mt-1">
                        {([{ v: "lahiri", l: "Lahiri" }, { v: "krishnamurti", l: "KP" }, { v: "raman", l: "Raman" }] as const).map((o) => (
                          <button
                            key={o.v}
                            type="button"
                            onClick={() => setAyanamsa(o.v as "lahiri" | "krishnamurti" | "raman")}
                            className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold transition-all border ${
                              ayanamsa === o.v
                                ? "border-terracotta/60 text-terracotta bg-terracotta/10"
                                : "border-foreground/15 text-muted bg-card/40"
                            }`}
                          >
                            {o.l}
                          </button>
                        ))}
                      </div>
                    )}
                    <p className="text-[10px] text-muted leading-relaxed">
                      Most people use Western (tropical). Choose Vedic only if you specifically follow sidereal astrology.
                    </p>
                  </div>
                )}

                {/*
                  role="alert", and coloured as an error rather than as the
                  brand gold — which is the same colour as the Terms and
                  Privacy links beside it. Nothing announced this before, so a
                  blind user pressed the button, heard the spinner come and
                  go, and never learned why no account was made.
                */}
                {error && (
                  <p
                    id="signup-error"
                    role="alert"
                    className="text-xs text-center font-semibold"
                    style={{ color: "var(--danger-text)" }}
                  >
                    {error}
                  </p>
                )}

                {/*
                  Submit.
                  NOT `disabled` any more. A disabled button leaves the tab
                  order, so someone who could not select a city — which was
                  everybody using a keyboard, see CitySearch — tabbed past the
                  password straight out of the page. The control that creates
                  the account simply did not exist for them, with no error and
                  nothing to explain it. It stays reachable now and says what
                  is missing when pressed.
                */}
                <button
                  onClick={handleBirthSubmit}
                  aria-disabled={!birthValid || isSubmitting}
                  aria-describedby={error ? "signup-error" : undefined}
                  className={ctaBtn(!!birthValid && !isSubmitting)}
                  style={birthValid && !isSubmitting ? { ...ctaShadow, ...ctaTextColor } : undefined}
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 rounded-full animate-spin" role="status" aria-label="Loading" style={{ borderColor: "rgba(61,36,21,0.3)", borderTopColor: "#3d2415" }} />
                      Calculating your chart...
                    </span>
                  ) : (
                    "Build my chart"
                  )}
                </button>

                {existingUserId && (
                  // Someone signed in to the wrong account (say, a Google
                  // account that isn't the one their Mapped account uses) got
                  // a new, unfinished account. Every page sends an unfinished
                  // account back here, and the sign-in link below is hidden
                  // for signed-in people, so without this there was no way out.
                  <p className="text-muted text-xs self-center pb-2 text-center">
                    {existingEmail ? <>Signed in as {existingEmail}. </> : null}
                    <button
                      type="button"
                      disabled={signingOut}
                      onClick={signOutHere}
                      className="text-terracotta hover:opacity-80 transition-colors"
                    >
                      Not you? <span className="underline underline-offset-2">{signingOut ? "Signing out…" : "Sign out"}</span>
                    </button>
                  </p>
                )}

                {!existingUserId && (
                  <button
                    // Goes to the sign-in screen. This used to set hasAccount
                    // and focus #signup-email "in place", but the email and
                    // password fields moved to the account step (step 4) when
                    // the chart started coming before the account. On this
                    // screen there was nothing to focus, so the link looked
                    // dead, and signing in from step 4 still needed a whole
                    // chart built first. Someone who already has an account
                    // has their chart saved, so nothing typed here is lost.
                    type="button"
                    onClick={() => router.push("/welcome?mode=signin")}
                    className="text-terracotta text-xs hover:opacity-80 transition-colors self-center pb-2"
                  >
                    Already have an account?{" "}
                    <span className="underline underline-offset-2">Sign in</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ══════════ Screen 4: Keep this (account) ══════════
              The account ask, after the chart rather than before it. */}
          {!awaitingConfirm && step === 4 && (
            <div className="flex-1 overflow-y-auto px-5 pt-16 pb-8">
              <h1 tabIndex={-1} className="text-[26px] text-foreground mb-2 tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
                {hasAccount ? "Welcome back" : "Keep this"}
              </h1>
              <p className="text-secondary text-xs mb-1">
                {existingUserId ? "Your chart is ready." : hasAccount ? "Sign in to continue with your account." : "Your chart’s built. Make an account to keep it."}
              </p>
              {!hasAccount && !existingUserId && (<p className="text-muted text-[11px] mb-5 leading-relaxed">
                {/* One string, so the number and "days" can never run together. */}
                {`Your first ${TRIAL_DAYS} days include Mapped+ with Dolly. No card needed. You’ll move to Free unless you subscribe.`}
              </p>)}

              <div className="flex flex-col gap-3">
                {/* Account */}
                {existingUserId ? (
                  <div className="flex items-center gap-2 py-2 px-3 rounded-xl bg-sage/10 border border-sage/25">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={SAGE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    <span className="text-[12px] text-secondary">
                      Signed in{existingUserName ? ` as ${existingUserName}` : ""}
                    </span>
                  </div>
                ) : (
                  <>
                    {/*
                      Apple and Google, the same as the sign-in screen. Through
                      signInWithProvider, so the native app keeps its in-app
                      browser sheet. The chart is already in sessionStorage;
                      /auth/verify saves it on the way back, and the step
                      restore brings them back here signed in.
                      Apple first — the iOS convention, and Guideline 4.8.
                    */}
                    <button
                      type="button"
                      onClick={() => social("apple")}
                      className="w-full flex items-center justify-center gap-3 py-3 rounded-xl bg-card border border-foreground/15 text-foreground text-sm font-medium active:scale-[0.98] transition-all"
                      style={{ minHeight: 44 }}
                    >
                      <AppleIcon />
                      Continue with Apple
                    </button>
                    <GoogleSignInButton
                      onBeforeSignIn={keepChartForVerify}
                      onError={(err) => setError(friendlyAuthError(err))}
                      fallbackClassName="w-full flex items-center justify-center gap-3 py-3 rounded-xl bg-card border border-foreground/15 text-foreground text-sm font-medium active:scale-[0.98] transition-all"
                    />
                    <div className="flex items-center gap-3 my-1">
                      <div className="flex-1 h-px bg-foreground/12" />
                      <span className="text-muted text-xs">or with email</span>
                      <div className="flex-1 h-px bg-foreground/12" />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className={labelClass}>{hasAccount ? "Sign in" : "Create your account"}</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email"
                        id="signup-email"
                        autoComplete="email"
                        inputMode="email"
                        aria-label="Email"
                        className={inputClass}
                      />
                      <PasswordInput
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={hasAccount ? "Password" : "Password (6+ characters)"}
                        id="signup-password"
                        autoComplete={hasAccount ? "current-password" : "new-password"}
                        minLength={6}
                        aria-label="Password"
                        aria-describedby={!hasAccount && password.length < 6 ? "password-hint" : undefined}
                        className={inputClass}
                      />
                      {/*
                        Rendered whenever the field is empty OR short, not
                        only while short. The input declares
                        aria-describedby="password-hint" permanently, so on an
                        empty field it pointed at nothing — and an empty field
                        is exactly when someone needs to hear the rule.
                      */}
                      {!hasAccount && password.length < 6 && (
                        <p id="password-hint" className="text-terracotta text-[11px] -mt-1" role="status">
                          {password.length === 0
                            ? "At least 6 characters. A few unrelated words beat one clever one."
                            : `Passwords need at least 6 characters — ${6 - password.length} more to go.`}
                        </p>
                      )}
                      {/*
                        A real checkbox, semantically.
                        This was a <button> styled as one, with no role and no
                        aria-checked, so a screen reader said "I already have
                        an account, button" and never whether it was on. It
                        decides whether the flow calls signUp or
                        signInWithPassword, so a returning user who cannot
                        perceive its state gets "already registered" errors
                        they have no way to explain. py-2 takes the row past
                        the 24px minimum target, which its 17px height failed.
                      */}
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={hasAccount}
                        onClick={() => { setHasAccount(!hasAccount); setError(""); }}
                        className="flex items-center gap-2 self-start py-2 min-h-[44px]"
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                            hasAccount ? "border-terracotta" : "border-foreground/55"
                          }`}
                          style={{ backgroundColor: hasAccount ? TERRACOTTA : "transparent" }}
                        >
                          {hasAccount && (
                            <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                              <path d="M1 4L3.5 6.5L9 1" stroke={PAPER} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </span>
                        <span className="text-[11px] text-secondary">I already have an account</span>
                      </button>
                      {!hasAccount && (
                        <p className="text-[11px] text-muted/80 leading-relaxed">
                          By creating an account, you agree to our{" "}
                          <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-terracotta hover:text-terracotta-light transition-colors">Terms</a>{" "}
                          and{" "}
                          <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-terracotta hover:text-terracotta-light transition-colors">Privacy Policy</a>.
                        </p>
                      )}
                    </div>
                  </>
                )}


                {!hasAccount && (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={wantsSundayEmail}
                    onClick={() => setWantsSundayEmail(!wantsSundayEmail)}
                    className="flex items-start gap-2 self-start py-2 min-h-[44px] text-left"
                  >
                    <span
                      className={`mt-[1px] w-4 h-4 shrink-0 rounded border flex items-center justify-center transition-all ${
                        wantsSundayEmail ? "border-terracotta" : "border-foreground/55"
                      }`}
                      style={{ backgroundColor: wantsSundayEmail ? TERRACOTTA : "transparent" }}
                    >
                      {wantsSundayEmail && (
                        <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                          <path d="M1 4L3.5 6.5L9 1" stroke={PAPER} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                    <span className="text-[12px] text-secondary leading-snug">Email me Mapped Weekly when it starts.</span>
                  </button>
                )}

                {error && (
                  <p id="account-error" role="alert" className="text-xs text-center font-semibold" style={{ color: "var(--danger-text)" }}>
                    {error}
                  </p>
                )}

                <button
                  onClick={handleAccountSubmit}
                  aria-disabled={!accountValid || isSubmitting}
                  aria-describedby={error ? "account-error" : undefined}
                  className={ctaBtn(!!accountValid && !isSubmitting)}
                  style={accountValid && !isSubmitting ? { ...ctaShadow, ...ctaTextColor } : undefined}
                >
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" role="status" aria-label="Saving your chart" />
                      Saving your chart…
                    </span>
                  ) : existingUserId ? "Save my chart" : hasAccount ? "Sign in" : "Create my account"}
                </button>
              </div>
            </div>
          )}

          {/* ══════════ Screen 2: Sect Reveal (immediately after chart) ══════════ */}
          {!awaitingConfirm && step === 2 && (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
              <h1 tabIndex={-1}
                className="text-[38px] mb-1 tracking-tight leading-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {name ? name.split(" ")[0] : "You"}
              </h1>
              <p className="text-xs uppercase tracking-widest opacity-60 mb-5">Here&apos;s your chart</p>

              {/* Big three — the recognizable Sun / Moon / Rising reveal */}
              <div className="flex flex-col gap-2 mb-6 w-full max-w-[280px]">
                {([
                  { label: "Sun", sign: chartData?.bigThree?.sun, glyph: "☉" },
                  { label: "Moon", sign: chartData?.bigThree?.moon, glyph: "☾" },
                  { label: "Rising", sign: chartData?.bigThree?.rising, glyph: "↑" },
                ] as const).map((b) => (
                  <div
                    key={b.label}
                    className="flex items-center justify-between px-4 py-3 rounded-2xl"
                    style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.18)" }}
                  >
                    <span className="text-[11px] uppercase tracking-widest opacity-70 flex items-center gap-2">
                      <span aria-hidden="true" className="text-[14px] opacity-90">{b.glyph}</span>{b.label}
                    </span>
                    <span className="flex items-center gap-2.5">
                      {(b.label === "Moon" && uncertainMoon) || (b.label === "Sun" && sunRange) || (b.label === "Rising" && !oneRising) ? null : <SignPlate sign={b.sign} size={42} tile />}
                      <span className="text-[18px] font-semibold" style={{ fontFamily: "var(--font-display)" }}>
                        {b.label === "Sun" && sunRange ? <span className="block max-w-[145px] text-right text-sm">{fullSign(sunRange.start)} or {fullSign(sunRange.end)}</span> : b.label === "Moon" && uncertainMoon ? <span className="block max-w-[145px] text-right text-sm">{uncertainMoon}</span> : b.label === "Rising" && !oneRising ? <span className="block max-w-[145px] text-right text-sm">{rough?.risings.map(fullSign).join(", ").replace(/, ([^,]+)$/, " or $1")}</span> : b.sign ? fullSign(b.sign) : "needs a birth time"}
                      </span>
                    </span>
                  </div>
                ))}
                {!oneRising && (
                  <p className="text-[12px] leading-relaxed opacity-80 mt-1">
                    The rising sign changes about every two hours, so a rough time leaves more than one.
                    You can add the exact time later.
                  </p>
                )}
                {sunRange && (
                  <p className="text-[12px] leading-relaxed opacity-80 mt-1">
                    The Sun changed sign on the day you were born, so yours depends on the hour.
                    Earlier in the day it was {fullSign(sunRange.start)}, and later it was {fullSign(sunRange.end)}.
                  </p>
                )}
                {range?.changesSign && (
                  <p className="text-[12px] leading-relaxed opacity-80 mt-1">
                    The Moon changed sign on the day you were born, so yours depends on the hour.
                    Earlier in the day it was {fullSign(range.start)}, and later it was {fullSign(range.end)}.
                  </p>
                )}
              </div>

              {daylightNote && (
                <LocalDaylightNote note={daylightNote} onSwitch={switchBirthZone} tone="dark" className="w-full max-w-[300px] mb-6" />
              )}

              {/*
                Three states, not two.
                This used to be a bare day/night ternary, so a reader with no
                birth time — for whom sect is unknowable, because it is
                entirely a question of whether the Sun was above the horizon —
                fell into the "night" branch and was told as plain fact that
                they were born at night and their Moon was in charge. It was
                the first thing they saw after handing over their details, and
                for about half of them it was false. getSectLight now returns
                null rather than guessing; this says so out loud.
              */}
              {!sectInfo ? (
                <>
                  <p className="text-base leading-relaxed max-w-xs mb-3 opacity-90">
                    Whether you&rsquo;re a day chart or a night chart, we can&rsquo;t say yet.
                  </p>
                  <p className="text-sm leading-relaxed max-w-xs opacity-75 mb-10">
                    Your birth time tells us where the Sun was in relation to the horizon. It also gives us your rising sign and houses.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-base leading-relaxed max-w-xs mb-3 opacity-90">
                    {sectInfo.sect === "day"
                      ? "You were born during the day."
                      : "You were born at night."}
                  </p>
                  <p className="text-sm leading-relaxed max-w-xs opacity-75 mb-10">
                    {sectInfo.sect === "day"
                      ? "Your Sun is in charge. Day charts run outward — visible, driven, oriented toward action."
                      : "Your Moon is in charge. Night charts run inward — reflective, intuitive, led by feeling."}
                  </p>
                </>
              )}
              <button
                onClick={goNext}
                className="px-10 py-3.5 rounded-full font-bold text-sm tracking-wide active:scale-[0.98] transition-all"
                // With no birth time there is no sect, so this screen keeps the
                // paper background, and the night button (cream text on 15%
                // white) all but disappeared on it. It gets the normal brass
                // button instead.
                style={!sectInfo
                  ? { ...ctaShadow, ...ctaTextColor, backgroundColor: "var(--brass)" }
                  : {
                      backgroundColor: sectInfo.sect === "day" ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.15)",
                      color: sectInfo.sect === "day" ? "#2a1f18" : "#e8e0d4",
                    }}
              >
                Tell me more
              </button>
            </div>
          )}

          {/* ══════════ Screen 3: Headline Cards ══════════ */}
          {!awaitingConfirm && step === 3 && (
            <div className={`flex-1 flex flex-col items-center px-5 pt-14 pb-8 ${headlineCards.length === 0 ? "overflow-y-auto" : "justify-center"}`}>
              {/*
                Counted from what is actually there.
                This said "Three things to know" unconditionally. Chart ruler
                and lord of the year both need houses, and sect needs a birth
                hour, so a reader without a time saw a heading promising three
                things above an empty space and a Continue button — a heading
                that counts what is not there is the worst kind of empty state.
              */}
              <h1 tabIndex={-1}
                className="text-[24px] text-foreground mb-5 tracking-tight text-center"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {headlineCards.length === 0
                  ? "What we can read without a time"
                  : headlineCards.length === 1
                  ? "One thing to know"
                  : headlineCards.length === 2
                  ? "Two things to know"
                  : "Three things to know"}
              </h1>

              {/*
                No birth time: an actual Sun and Moon reading, not a paragraph
                about what is missing. It used to say the Sun and Moon "barely
                move in a day", which is false for the Moon (about 13° a day),
                and then offer only Continue.
              */}
              {headlineCards.length === 0 && (
                <div className="w-full max-w-sm flex flex-col gap-3 mb-2">
                  {noTimeReading && (
                    <>
                      <div className="rounded-2xl border border-foreground/12 bg-card/60 p-5">
                        <p className="text-terracotta text-[10px] font-bold uppercase tracking-widest mb-2">Your Sun</p>
                        <p className="text-foreground text-lg font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>
                          {sunRange ? `${fullSign(sunRange.start)} or ${fullSign(sunRange.end)}` : fullSign(chartData?.bigThree?.sun)}
                        </p>
                        {sunRange && (
                          <p className="text-secondary text-[12px] leading-relaxed mb-2">
                            The Sun changed sign on your birthday, so here are both. If you were born
                            earlier in the day, read {fullSign(sunRange.start)}. If later, read {fullSign(sunRange.end)}.
                          </p>
                        )}
                        <p className="text-secondary text-[13px] leading-relaxed">{noTimeReading.sun}</p>
                        {noTimeReading.alsoSun && (
                          <p className="text-secondary text-[13px] leading-relaxed mt-2">{noTimeReading.alsoSun}</p>
                        )}
                      </div>
                      <div className="rounded-2xl border border-foreground/12 bg-card/60 p-5">
                        <p className="text-terracotta text-[10px] font-bold uppercase tracking-widest mb-2">Your Moon</p>
                        <p className="text-foreground text-lg font-bold mb-2" style={{ fontFamily: "var(--font-display)" }}>
                          {moonLabel}
                        </p>
                        {range?.changesSign && (
                          <p className="text-secondary text-[12px] leading-relaxed mb-2">
                            The Moon changed sign on your birthday, so here are both. If you were born
                            earlier in the day, read {fullSign(range.start)}. If later, read {fullSign(range.end)}.
                          </p>
                        )}
                        <p className="text-secondary text-[13px] leading-relaxed">{noTimeReading.moon}</p>
                        {noTimeReading.alsoMoon && (
                          <p className="text-secondary text-[13px] leading-relaxed mt-2">{noTimeReading.alsoMoon}</p>
                        )}
                      </div>
                    </>
                  )}
                  {/* The cards above already say what the Moon did that day, so
                      the Moon sentence only shows when there is no reading. */}
                  <p className="text-muted text-[12px] leading-relaxed text-center px-2">
                    {noTimeReading
                      ? ""
                      : range?.changesSign
                      ? `The Moon moved from ${fullSign(range.start)} to ${fullSign(range.end)} that day. Your birth time tells us which sign is yours. `
                      : range ? `The Moon stayed in ${fullSign(range.start)} all day. ` : "The Moon can change signs during the day. "}
                    Add your birth time in your chart to see your rising sign and houses.
                  </p>
                </div>
              )}

              {headlineCards.length > 0 && (
                <>
                  <div className="w-full max-w-sm overflow-hidden">
                    <div
                      className="flex transition-transform duration-300 ease-out"
                      style={{ transform: `translateX(-${cardIndex * 100}%)` }}
                    >
                      {headlineCards.map((card, idx) => (
                        <div key={idx} className="w-full flex-shrink-0 px-1">
                          <div className="rounded-2xl border border-foreground/12 bg-card/60 p-5">
                            <p className="text-terracotta text-[10px] font-bold uppercase tracking-widest mb-2">
                              {card.title}
                            </p>
                            <p className="text-foreground text-lg font-bold mb-1" style={{ fontFamily: "var(--font-display)" }}>
                              {card.planet}
                            </p>
                            <p className="text-secondary text-xs mb-3">
                              in {card.sign}{card.house ? <> &middot; {card.house}</> : null}
                            </p>
                            <p className="text-secondary text-[13px] leading-relaxed">
                              {card.summary}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dots */}
                  <div className="flex gap-2 mt-4">
                    {headlineCards.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setCardIndex(idx)}
                        className={`w-2 h-2 rounded-full transition-all ${
                          idx === cardIndex ? "bg-terracotta" : "bg-foreground/20"
                        }`}
                      />
                    ))}
                  </div>

                  {/* Nav arrows for cards */}
                  <div className="flex gap-4 mt-4">
                    <button
                      onClick={() => setCardIndex(Math.max(0, cardIndex - 1))}
                      disabled={cardIndex === 0}
                      className="w-8 h-8 min-w-[44px] min-h-[44px] rounded-full border border-foreground/20 flex items-center justify-center text-muted disabled:opacity-30"
                      aria-label="Previous card"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                        <polyline points="15 18 9 12 15 6" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setCardIndex(Math.min(headlineCards.length - 1, cardIndex + 1))}
                      disabled={cardIndex === headlineCards.length - 1}
                      className="w-8 h-8 min-w-[44px] min-h-[44px] rounded-full border border-foreground/20 flex items-center justify-center text-muted disabled:opacity-30"
                      aria-label="Next card"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </button>
                  </div>
                </>
              )}

              <button
                onClick={goNext}
                className={`mt-6 ${ctaBtn(true)}`}
                style={{ ...ctaShadow, ...ctaTextColor }}
              >
                Continue
              </button>
            </div>
          )}

          {/* ══════════ Screen 5: Meet Dolly ══════════ */}
          {!awaitingConfirm && step === STEP.dolly && (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
              <div className="mb-4">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={TERRACOTTA} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
              </div>
              <h1 tabIndex={-1}
                className="text-[30px] text-foreground mb-3 tracking-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Meet Dolly
              </h1>
              {/*
                Three paragraphs to two, and two claims removed.
                "Ask her anything" is the absolute lib/ai/dailyLimits exists to
                retire — there is a real daily cap, and the plan copy was
                rewritten to stop implying otherwise. This was the last screen
                still making the promise. "Tells you the truth" is not
                something anyone can say about a language model, and it is the
                sentence that gets quoted back after her first confident
                mistake. The screen also never said she was the paid tier, so
                someone met her as an ordinary part of the app and lost her on
                day eight.
              */}
              <p className="text-secondary text-sm leading-relaxed max-w-xs mb-3">
                Dolly is your AI guide. She reads your chart against the current sky &mdash; your transits,
                your timing, the people you add &mdash; and answers without the jargon. Less
                fortune-telling, more a sharp second opinion on what&apos;s actually in front of you.
              </p>
              <p className="text-secondary text-xs leading-relaxed max-w-xs mb-8">
                She&apos;s an AI, so she gets things wrong sometimes &mdash; Skeptic Mode will show you the
                tradition behind any answer. She&apos;s on us for your first {TRIAL_DAYS}{" "}
                days, then she lives in Mapped+. Your birth chart and the rest of the free plan stay free either way.
              </p>
              <button
                onClick={goNext}
                className="px-12 py-3.5 rounded-full bg-terracotta text-cream font-bold text-sm tracking-wide active:scale-[0.98] transition-all"
                style={{ ...ctaShadow, ...ctaTextColor }}
              >
                Got it
              </button>
            </div>
          )}

          {/* ══════════ Screen 6: Notifications (the last screen) ══════════ */}
          {!awaitingConfirm && step === STEP.notifications && (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
              <div className="mb-5">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={TERRACOTTA} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </div>
              <h1 tabIndex={-1}
                className="text-[26px] text-foreground mb-3 tracking-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Stay in the loop
              </h1>
              <p className="text-secondary text-sm mb-2 max-w-xs leading-relaxed">
                New and full moons, eclipses, and the transits that actually hit your chart.
              </p>
              <p className="text-muted text-xs mb-6 max-w-xs leading-relaxed">
                A few a week, as they happen. Nothing chasing you to come back. Change any of it
                in Settings.
              </p>

              <div className="w-full max-w-sm mb-8 rounded-2xl border border-foreground/15 px-4 py-3 text-left">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span>
                    <span className="block text-foreground text-sm font-medium">Daily horoscope</span>
                    <span className="block text-muted text-xs mt-0.5">A short horoscope from your own chart, every day.</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={dailyOn}
                    onChange={(e) => setDailyOn(e.target.checked)}
                    className="h-5 w-5 shrink-0"
                    style={{ accentColor: TERRACOTTA }}
                    aria-label="Send me a daily horoscope"
                  />
                </label>
                {dailyOn && (
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-foreground/10">
                    <span className="text-muted text-xs">Send it at</span>
                    <select
                      aria-label="Send your daily horoscope at"
                      value={`${notifHour}:${notifMinute}`}
                      onChange={(e) => {
                        const [h, m] = e.target.value.split(":").map(Number);
                        setNotifHour(h);
                        setNotifMinute(m);
                      }}
                      className="text-[13px] bg-transparent border border-foreground/20 rounded-lg px-2 py-1.5 text-foreground"
                    >
                      {DAILY_TIMES.map((t) => (
                        <option key={`${t.hour}:${t.minute}`} value={`${t.hour}:${t.minute}`}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {error && (
                <p role="alert" className="text-xs font-semibold mb-3 max-w-sm" style={{ color: "var(--danger-text)" }}>{error}</p>
              )}
              <div className="flex flex-col gap-3 w-full max-w-sm">
                <button
                  disabled={finishing}
                  onClick={async () => {
                    try {
                      const { requestPermission, registerServiceWorker, subscribeToPush } = await import("@/lib/notifications");
                      const result = await requestPermission();
                      if (result === "granted") {
                        await registerServiceWorker();
                        await subscribeToPush();
                      }
                      // Save default preferences
                      const { data: { session } } = await supabase.auth.getSession();
                      if (session?.user) {
                        await supabase.from("profiles").update({
                          notification_preferences: {
                            full_moon: true, new_moon: true, quarter_moon: false,
                            major_transits: true, retrograde_stations: true,
                            birthday_week: true, solar_return: true,
                            eclipses: true, mercury_retrograde: true, major_ingresses: true,
                            // practice_reminders and re_engagement default OFF.
                            // The button above promises "a few a week" and
                            // "moments that matter"; a re-engagement nudge is
                            // a retention ping, not a moment that matters, and
                            // switching it on under that sentence is the
                            // sentence not being true. Both are still
                            // available in Settings for anyone who wants them.
                            daily_content: dailyOn, practice_reminders: false, re_engagement: false,
                            preferred_hour: notifHour, preferred_minute: notifMinute,
                            paused_until: null, email_marketing: false,
                          },
                        }).eq("id", session.user.id);
                      }
                    } catch (err) {
                      console.error("Notification setup failed:", err);
                    }
                    await finishOnboarding();
                  }}
                  className={ctaBtn(true)}
                  style={{ ...ctaShadow, ...ctaTextColor }}
                >
                  Allow notifications
                </button>
                <button
                  disabled={finishing}
                  onClick={() => { void finishOnboarding(); }}
                  className="text-secondary text-xs font-semibold py-2 hover:text-foreground transition-colors"
                >
                  Not now
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </main>
  );
}
