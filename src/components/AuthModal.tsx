"use client";

/**
 * AuthModal — sign up or sign in to save your chart.
 *
 * This appears as a card at the bottom of the results page after
 * the user sees their chart. It's not a popup — it's inline, so it must not
 * act like one: it used to take focus on load, which scrolled the page past
 * the chart to this form, and it kept the Tab key inside itself.
 * Supports email/password + Google + Apple social login.
 */

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { signInWithProvider } from "@/lib/socialSignIn";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import PasswordInput from "@/components/PasswordInput";
import SignupBirthDate from "@/components/SignupBirthDate";
import { signupAgeError } from "@/lib/age";

interface AuthModalProps {
  // Called after successful auth, with the user's ID
  onAuthenticated: (userId: string) => void;
  // The person's name from their chart (pre-fills the name field)
  defaultName?: string;
  // The birth date on that chart. Pre-filled like the name, since it is
  // usually theirs; someone who charted a friend changes both.
  defaultBirthDate?: string;
  // They already made an account on the birth form and have an email to open.
  confirmEmail?: boolean;
}

const CONFIRM_EMAIL = "Check your email to confirm your account, then sign in below.";

function AppleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  );
}

export default function AuthModal({ onAuthenticated, defaultName, defaultBirthDate, confirmEmail = false }: AuthModalProps) {
  const [mode, setMode] = useState<"signup" | "signin">(confirmEmail ? "signin" : "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState(defaultName || "");
  const [ownBirthDate, setOwnBirthDate] = useState(defaultBirthDate || "");
  const ageProblem = mode === "signup" ? signupAgeError(ownBirthDate) : null;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState(confirmEmail ? CONFIRM_EMAIL : "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (ageProblem) { setError(ageProblem); return; }
    setIsLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
          },
        });

        if (signUpError) throw signUpError;

        if (data.user) {
          if (data.session) {
            onAuthenticated(data.user.id);
          } else {
            setSuccessMessage(CONFIRM_EMAIL);
            setMode("signin");
          }
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) throw signInError;

        if (data.user) {
          onAuthenticated(data.user.id);
        }
      }
    } catch (err) {
      if (err instanceof Error) {
        if (err.message.includes("already registered")) {
          setError("This email already has an account. Try signing in instead.");
        } else if (err.message.includes("Invalid login")) {
          setError("Wrong email or password. Give it another try.");
        } else if (err.message.includes("Password should be")) {
          setError("Password needs to be at least 6 characters.");
        } else {
          setError(err.message);
        }
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSocialLogin(provider: "google" | "apple") {
    if (ageProblem) { setError(ageProblem); return; }
    setError("");
    try {
      // Store chart data before redirecting (OAuth will navigate away)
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

  const inputClass = `w-full px-4 py-3 rounded-xl bg-surface border border-foreground/18
                      text-foreground placeholder:text-muted
                      focus:outline-none focus:border-terracotta/50 focus:ring-1 focus:ring-terracotta/25
                      text-sm`;

  return (
    <section aria-labelledby="save-chart-heading" className="rounded-2xl bg-surface border border-foreground/15 p-6">
      {/* Header */}
      <h2
        id="save-chart-heading"
        className="text-xl text-foreground mb-1"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {mode === "signup" ? "Save your chart" : "Welcome back"}
      </h2>
      <p className="text-muted text-sm mb-5">
        {mode === "signup"
          ? "Create an account so your chart is always here."
          : "Sign in to see your saved charts."}
      </p>

      {/* Success message */}
      {/* role="status": this appears at the same moment the form flips from
          signup to signin, and nothing announced either. Colour was text-sage
          on bg-sage/10 — 2.91:1 in dark. */}
      {successMessage && (
        <p role="status" className="text-sm mb-4 p-3 rounded-xl bg-sage/10 border border-sage/20" style={{ color: "var(--sage-strong, var(--foreground))" }}>
          {successMessage}
        </p>
      )}

      {mode === "signup" && (
        <SignupBirthDate value={ownBirthDate} onChange={(v) => { setOwnBirthDate(v); setError(""); }} className={inputClass} />
      )}

      {/* Social login buttons.

          Apple is here because Google is. Guideline 4.8 requires Sign in with
          Apple as an equal option wherever a third-party social login is
          offered, and this modal is where accounts are actually created — the
          one surface that decides whether the app passes. handleSocialLogin
          has always accepted "apple" and AppleIcon has always been defined;
          only the button was missing, so review would have failed over markup
          that was a dozen lines short.

          Apple first, which is the platform convention on iOS, and stacked
          rather than side by side so neither label truncates. */}
      {/* Google draws its own button, so nothing here can check the date when
          it is pressed. Until the date is fine, neither can be pressed. */}
      <div inert={!!ageProblem} className={`flex flex-col gap-2.5 mb-4 transition-opacity ${ageProblem ? "opacity-40" : ""}`}>
        <button
          onClick={() => handleSocialLogin("apple")}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl
                     bg-card border border-foreground/15 text-foreground text-xs font-medium
                     hover:bg-elevated active:scale-[0.98] transition-all duration-200"
          style={{ minHeight: 44 }}
        >
          <AppleIcon />
          Continue with Apple
        </button>
        <GoogleSignInButton
          size="large"
          onError={(err) => setError(err instanceof Error ? err.message : "Something went wrong with social login.")}
          fallbackClassName="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-card border border-foreground/15 text-foreground text-xs font-medium hover:bg-elevated active:scale-[0.98] transition-all duration-200"
        />
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-px bg-foreground/10" />
        <span className="text-muted text-[11px]">or</span>
        <div className="flex-1 h-px bg-foreground/10" />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {/* Name field — only for sign up */}
        {mode === "signup" && (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            maxLength={80}
            aria-label="Your name"
            className={inputClass}
          />
        )}

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          aria-label="Email"
          required
          className={inputClass}
        />

        <PasswordInput
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (6+ characters)"
          aria-label="Password"
          required
          minLength={6}
          className={inputClass}
        />

        {/* Error */}
        {error && (
          <p className="text-terracotta text-xs">{error}</p>
        )}

        {/* Submit button */}
        <button
          type="submit"
          disabled={isLoading}
          /* text-cream on brass is 1.82:1 in dark — pale cream on pale gold,
             on the button that creates the account. --on-brass exists for
             exactly this and both other auth screens already use it; this
             component was never migrated. 8.01:1 dark, 5.16:1 light. */
          style={{ color: "var(--on-brass)" }}
          className="w-full py-3 rounded-full bg-terracotta font-semibold text-sm
                     tracking-wide hover:bg-terracotta-light active:scale-[0.98]
                     transition-all duration-200 disabled:opacity-50 mt-1"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-3.5 h-3.5 border-2 border-cream/30 border-t-cream rounded-full animate-spin" role="status" aria-label="Loading" />
              {mode === "signup" ? "Creating account..." : "Signing in..."}
            </span>
          ) : mode === "signup" ? (
            "Create account & save"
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

      {/* Toggle between sign up and sign in */}
      <p className="text-center text-muted text-xs mt-4">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <button
              onClick={() => { setMode("signin"); setError(""); }}
              className="text-terracotta hover:text-terracotta-light transition-colors"
            >
              Sign in
            </button>
          </>
        ) : (
          <>
            Need an account?{" "}
            <button
              onClick={() => { setMode("signup"); setError(""); }}
              className="text-terracotta hover:text-terracotta-light transition-colors"
            >
              Sign up
            </button>
          </>
        )}
      </p>
    </section>
  );
}
