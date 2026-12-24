"use client";

/**
 * /welcome — the front door for anyone who isn't signed in.
 *
 * The screen a normal app shows when it doesn't know who you are: the name, one
 * line, and two ways in. New people create a chart; people with an account
 * sign in right here, without being walked through a sign-up flow first.
 *
 * WHO LANDS HERE
 *   - everyone who signs out, on any device
 *   - anyone opening the installed app (Home Screen or native) while signed out
 *   - "Log in" from the website
 * The marketing page at "/" is still what a signed-out visitor sees on the
 * website in a browser. It is never what an app shows.
 *
 * Before this existed, signing in meant: website → "Log in" → the onboarding
 * welcome ("Hi. We're Mapped…") → Begin → the birth-data form → scroll to the
 * bottom → "Already have an account? Sign in" → a page titled "Account" with a
 * back arrow. Seven steps, through the sign-up flow, to get back into an
 * account you already had.
 */

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { signInWithProvider } from "@/lib/socialSignIn";
import { safeNext } from "@/lib/returnPath";
import { AppleIcon } from "@/components/SocialIcons";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import MoonPhaseIcon from "@/components/MoonPhaseIcon";
import { getMoonPhase } from "@/lib/celestialCalendar";
import { greetingFor } from "@/lib/greeting";
import { TRIAL_DAYS } from "@/lib/tier";
import { friendlyAuthError } from "@/lib/authErrors";
import { ONBOARDING_STEP_KEY, STEP } from "@/lib/onboardingSteps";
import { signedInBefore } from "@/lib/accountIsolation";
import PasswordInput from "@/components/PasswordInput";

/**
 * Onboarding opens on its own "Hi. We're Mapped" screen. This page already
 * said hello, so "Create my chart" drops the person on the next screen instead
 * of greeting them twice. Onboarding restores its place from this key; any
 * step below 2 is restored without needing chart data.
 *
 * Imported rather than written out: this page used to set
 * "mapped:onboarding-step" while onboarding read "mapped:onboarding-step-v2",
 * so the skip never happened and everyone was greeted twice anyway.
 */

const INPUT = `w-full px-4 py-3.5 rounded-xl bg-surface border border-foreground/18 [font-family:inherit]
               text-foreground placeholder:text-muted text-base
               focus:outline-none focus:border-terracotta/50 focus:ring-1 focus:ring-terracotta/25`;

/*
 * --on-brass, not --terracotta-text: in the light theme brass is a dark gold and
 * the dark-brown text on it measured about 2:1 — "Create my chart" was barely
 * legible. --on-brass flips to cream there (5:1) and stays dark ink on the
 * light gold of the dark theme (8:1).
 */
const PRIMARY = {
  backgroundColor: "var(--brass)",
  color: "var(--on-brass)",
  fontFamily: "var(--font-ui)",
  boxShadow: "0 8px 20px -6px rgba(180, 81, 40, 0.4), 0 3px 8px -3px rgba(180, 81, 40, 0.25)",
};

export default function WelcomePageWrapper() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-background" />}>
      <WelcomePage />
    </Suspense>
  );
}

type View = "choose" | "signin" | "forgot";

function WelcomePage() {
  const router = useRouter();
  const params = useSearchParams();
  const [checking, setChecking] = useState(true);
  const [view, setView] = useState<View>(params.get("mode") === "signin" ? "signin" : "choose");
  // Someone who has signed in on this device before gets "Welcome back", not
  // the first-time screen. Read after mount: the static export has no storage.
  useEffect(() => {
    if (!params.get("mode") && signedInBefore()) setView("signin");
  }, [params]);
  // Where they were headed before being asked to sign in (lib/returnPath).
  const next = safeNext(params.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resetSent, setResetSent] = useState(false);
  // Tonight's moon and the time-of-day greeting, read after mount so the static
  // export never bakes in the moment it was built.
  const [sky, setSky] = useState<{ phase: string; greeting: string } | null>(null);
  useEffect(() => {
    const now = new Date();
    setSky({ phase: getMoonPhase(now).label, greeting: greetingFor(now) });
  }, []);

  // Already signed in? Then this isn't the right screen.
  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        if (session?.user) router.replace(next);
        else setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [router, next]);

  function createChart() {
    try { localStorage.setItem(ONBOARDING_STEP_KEY, String(STEP.birth)); } catch { /* starts at the greeting instead */ }
    router.push("/onboarding");
  }

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (err) throw err;
      if (data.user) {
        // The tab layout sends anyone who never finished onboarding back into
        // it, so /home (or the page they were headed to) is right for everyone.
        router.replace(next);
        return;
      }
    } catch (err) {
      // One mapper, not a local ternary that duplicates three of its cases
      // and words them less kindly — "Can't reach the server" tells someone
      // nothing about whether the thing they just typed survived.
      setError(friendlyAuthError(err));
    }
    setBusy(false);
  }

  /**
   * Google or Apple, through the same path.
   *
   * Apple is not optional: Guideline 4.8 requires Sign in with Apple wherever
   * another social login is offered, and this screen is the app's front door
   * inside the native shell.
   */
  async function social(provider: "google" | "apple") {
    setError("");
    const { error: err } = await signInWithProvider(provider);
    if (err) setError(friendlyAuthError(err));
  }

  async function sendReset(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/verify?type=recovery`,
    });
    setBusy(false);
    if (err) setError(friendlyAuthError(err));
    else setResetSent(true);
  }

  if (checking) {
    return (
      <main className="min-h-dvh flex items-center justify-center bg-background">
        <div className="w-6 h-6 border-2 border-brass/30 border-t-brass rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    );
  }

  return (
    <main
      // No background of its own: the body's art shows through, the parchment in
      // day mode and the felt in night mode, as on the home screen.
      className="min-h-dvh flex flex-col px-6"
      style={{
        // Interface, not reading: buttons, fields and links in the UI sans.
        // The wordmark, tagline and headings set their own faces below.
        fontFamily: "var(--font-ui)",
        paddingTop: "max(env(safe-area-inset-top), 1.5rem)",
        paddingBottom: "max(env(safe-area-inset-bottom), 1.5rem)",
      }}
    >
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-sm mx-auto">
        {/*
          The front door opens the way the app's home screen does: tonight's
          painted moon and a quiet greeting above the name. Chosen on the art
          swipe page (Dec 9). Only on the first view, so the sign-in form keeps
          its room on a small phone.
        */}
        {view === "choose" && (
          <div className="flex flex-col items-center mb-5" aria-hidden="true" style={{ minHeight: 172 }}>
            {sky && <MoonPhaseIcon phase={sky.phase} size={132} />}
            {sky && (
              <p
                className="mt-3 text-[15px] uppercase tracking-[0.32em] text-secondary"
                style={{ fontFamily: "var(--font-greeting)", fontWeight: 400 }}
              >
                {sky.greeting}.
              </p>
            )}
          </div>
        )}
        <h1 className="text-[52px] leading-none tracking-tight text-foreground" aria-label="Mapped">
          <span style={{ fontFamily: "'Bodoni Moda', serif", fontStyle: "italic", fontWeight: 400 }}>mapp</span>
          <span style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, letterSpacing: "-0.02em" }}>ed.</span>
        </h1>

        {view === "choose" && (
          <>
            <p className="mt-6 text-center text-secondary text-base leading-relaxed" style={{ fontFamily: "var(--font-body)" }}>
              Astrology for your actual life.
            </p>
            {/*
              The trial, on the front door.
              Every new account gets TRIAL_DAYS of Mapped+ — and until now that
              was mentioned in exactly three files, none of which a stranger
              ever sees. It is both the best thing we can say to someone
              deciding, and the thing they will feel misled about on day eight
              if nobody told them. Account settings already had the principle
              written down: what people resent is not the trial ending, it is
              not having been told it would.
            */}
            <p className="mt-3 text-center text-muted text-sm leading-relaxed">
              Your first {TRIAL_DAYS} days include Mapped+ with Dolly. No card needed. You’ll move to Free unless you subscribe.
            </p>
            <div className="mt-12 w-full flex flex-col gap-3">
              <button
                onClick={createChart}
                className="w-full py-3.5 rounded-full font-bold text-sm tracking-wide active:scale-[0.98] transition-all"
                style={PRIMARY}
              >
                Create my chart
              </button>
              <button
                onClick={() => { setView("signin"); setError(""); }}
                className="w-full py-3.5 rounded-full border border-foreground/20 text-foreground font-semibold text-sm active:scale-[0.98] transition-all"
                style={{ fontFamily: "var(--font-ui)" }}
              >
                I already have an account
              </button>
            </div>
          </>
        )}

        {view === "signin" && (
          <div className="mt-10 w-full">
            <h2 className="text-xl text-foreground text-center" style={{ fontFamily: "var(--font-display)" }}>Welcome back</h2>

            {/* Apple first — the platform convention on iOS. */}
            <button
              onClick={() => social("apple")}
              className="mt-6 w-full flex items-center justify-center gap-3 py-3 rounded-xl bg-card border border-foreground/15 text-foreground text-sm font-medium active:scale-[0.98] transition-all"
              style={{ minHeight: 44 }}
            >
              <AppleIcon />
              Continue with Apple
            </button>

            <div className="mt-2.5 w-full">
              <GoogleSignInButton
                onError={(err) => setError(friendlyAuthError(err))}
                fallbackClassName="w-full flex items-center justify-center gap-3 py-3 rounded-xl bg-card border border-foreground/15 text-foreground text-sm font-medium active:scale-[0.98] transition-all"
              />
            </div>

            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-foreground/10" />
              <span className="text-muted text-xs">or</span>
              <div className="flex-1 h-px bg-foreground/10" />
            </div>

            <form onSubmit={signIn} className="flex flex-col gap-3">
              <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" className={INPUT} />
              <PasswordInput autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" aria-label="Password" className={INPUT} />
              <button type="button" onClick={() => { setView("forgot"); setError(""); setResetSent(false); }} className="text-xs text-terracotta/80 self-end -mt-1">
                Forgot password?
              </button>
              {error && <p className="text-terracotta text-xs" role="alert">{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-full font-bold text-sm tracking-wide active:scale-[0.98] transition-all disabled:opacity-50"
                style={PRIMARY}
              >
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>

            <p className="mt-6 text-center text-muted text-xs">
              New here?{" "}
              <button onClick={createChart} className="text-terracotta underline underline-offset-2">Create your chart</button>
            </p>
          </div>
        )}

        {view === "forgot" && (
          <div className="mt-10 w-full">
            <h2 className="text-xl text-foreground text-center" style={{ fontFamily: "var(--font-display)" }}>Reset your password</h2>
            {resetSent ? (
              <p className="mt-6 text-center text-secondary text-sm leading-relaxed">
                If there&rsquo;s an account for {email.trim() || "that email"}, a reset link is on its way. Open it on this device.
              </p>
            ) : (
              <form onSubmit={sendReset} className="mt-6 flex flex-col gap-3">
                <p className="text-muted text-sm text-center">We&rsquo;ll email you a link to set a new one.</p>
                <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" className={INPUT} />
                {error && <p className="text-terracotta text-xs" role="alert">{error}</p>}
                <button type="submit" disabled={busy} className="w-full py-3.5 rounded-full font-bold text-sm tracking-wide disabled:opacity-50" style={PRIMARY}>
                  {busy ? "Sending…" : "Send reset link"}
                </button>
              </form>
            )}
            <p className="mt-6 text-center text-xs">
              <button onClick={() => { setView("signin"); setError(""); }} className="text-terracotta">Back to sign in</button>
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-4 text-[11px]">
        <Link href="/privacy" className="text-muted/70">Privacy</Link>
        <span className="text-muted/40">&middot;</span>
        <Link href="/terms" className="text-muted/70">Terms</Link>
      </div>
    </main>
  );
}
