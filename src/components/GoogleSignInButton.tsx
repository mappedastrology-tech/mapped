"use client";

/**
 * GoogleSignInButton — "Continue with Google" that makes Google name Mapped.
 *
 * WHY THIS EXISTS
 * The old button sent people through Supabase's redirect flow. Google's account
 * picker names the site the sign-in returns to, and that was the Supabase
 * project's own address, so people read "to continue to
 * vttwjrzuijgluuttlfwm.supabase.co" — which looks like a phishing page.
 *
 * On the website this renders Google's own button (Google Identity Services).
 * Its popup is opened by mappedastrology.com itself and returns an ID token
 * straight to the page, with no redirect, so Google names mappedastrology.com
 * (or "Mapped", once the brand is verified). The token is handed to
 * supabase.auth.signInWithIdToken, with a fresh nonce per page load.
 *
 * WHAT THE GOOGLE CLOUD CLIENT NEEDS
 * Every origin this runs on must be listed under "Authorized JavaScript
 * origins" on the OAuth client, or Google's popup refuses with an origin error:
 * https://mappedastrology.com, https://www.mappedastrology.com, and any preview
 * origin used for testing.
 *
 * WHERE THE OLD FLOW STILL RUNS
 * - On any origin not in GIS_ORIGINS below (localhost, CI, other previews).
 * - Inside the native app (Capacitor): Google's button can't run in the
 *   webview, so the app keeps the in-app browser flow in lib/socialSignIn.
 * - If Google's script doesn't load (blocked, offline) within a few seconds,
 *   or NEXT_PUBLIC_GOOGLE_GIS is "off": the styled button below, old flow.
 */

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { isNativeApp } from "@/lib/isNativeApp";
import { signInWithProvider } from "@/lib/socialSignIn";
import { GoogleIcon } from "@/components/SocialIcons";

/** The web OAuth client Supabase's Google provider already uses. Public by design. */
const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "246151173641-rheud7hm29krbl32mjc8k7iaf851ufim.apps.googleusercontent.com";

const GIS_SRC = "https://accounts.google.com/gsi/client";
const GIS_DISABLED = process.env.NEXT_PUBLIC_GOOGLE_GIS === "off";

/**
 * Origins listed on the Google OAuth client. Anywhere else (localhost, CI,
 * other deploy previews) Google's button refuses and logs an origin error, so
 * those keep the old flow. Add more with NEXT_PUBLIC_GOOGLE_GIS_ORIGINS
 * (comma-separated), or open a page once with ?gis=1 to try Google's button on
 * an origin that has just been added to the client.
 */
const GIS_ORIGINS = [
  "https://mappedastrology.com",
  "https://www.mappedastrology.com",
  ...(process.env.NEXT_PUBLIC_GOOGLE_GIS_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean),
];

function gisAllowedHere(): boolean {
  try {
    const flag = new URLSearchParams(window.location.search).get("gis");
    if (flag === "1") sessionStorage.setItem("mapped:gis", "1");
    if (flag === "0") sessionStorage.removeItem("mapped:gis");
    if (sessionStorage.getItem("mapped:gis") === "1") return true;
  } catch { /* storage blocked: fall through to the list */ }
  return GIS_ORIGINS.includes(window.location.origin);
}

interface GoogleCredentialResponse { credential?: string }
interface GoogleId {
  initialize(config: Record<string, unknown>): void;
  renderButton(el: HTMLElement, options: Record<string, unknown>): void;
}
type GoogleGlobal = { accounts?: { id?: GoogleId } };

let gisPromise: Promise<GoogleId | null> | null = null;

/** Loads Google's script once per page. Resolves null if it can't. */
function loadGis(timeoutMs = 5000): Promise<GoogleId | null> {
  if (gisPromise) return gisPromise;
  gisPromise = new Promise((resolve) => {
    const ready = () => (window as unknown as { google?: GoogleGlobal }).google?.accounts?.id ?? null;
    if (ready()) return resolve(ready());
    const timer = window.setTimeout(() => resolve(ready()), timeoutMs);
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => { window.clearTimeout(timer); resolve(ready()); };
    script.onerror = () => { window.clearTimeout(timer); gisPromise = null; resolve(null); };
    document.head.appendChild(script);
  });
  return gisPromise;
}

function randomNonce(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

interface Props {
  /** Runs right before sign-in starts, e.g. to keep onboarding's chart for /auth/verify. */
  onBeforeSignIn?: () => void;
  /** Shown when sign-in fails. */
  onError: (err: unknown) => void;
  /** Classes for the fallback button, to match the Apple button beside it. */
  fallbackClassName: string;
  /** Google's button text size: "large" (44px) on full screens, "medium" in the modal. */
  size?: "large" | "medium";
}

export default function GoogleSignInButton({ onBeforeSignIn, onError, fallbackClassName, size = "large" }: Props) {
  const router = useRouter();
  const slotRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"loading" | "google" | "fallback">(GIS_DISABLED ? "fallback" : "loading");
  const callbacks = useRef({ onBeforeSignIn, onError });
  callbacks.current = { onBeforeSignIn, onError };

  useEffect(() => {
    if (GIS_DISABLED || isNativeApp() || !gisAllowedHere()) { setMode("fallback"); return; }
    let cancelled = false;

    (async () => {
      const gis = await loadGis();
      const slot = slotRef.current;
      if (cancelled) return;
      if (!gis || !slot || !window.crypto?.subtle) { setMode("fallback"); return; }

      const nonce = randomNonce();
      const hashedNonce = await sha256Hex(nonce);
      if (cancelled) return;

      gis.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce: hashedNonce,
        ux_mode: "popup",
        context: "signin",
        auto_select: false,
        itp_support: true,
        use_fedcm_for_button: true,
        callback: async (response: GoogleCredentialResponse) => {
          try {
            if (!response.credential) throw new Error("Google didn't finish signing you in. Please try again.");
            callbacks.current.onBeforeSignIn?.();
            const { error } = await supabase.auth.signInWithIdToken({
              provider: "google",
              token: response.credential,
              nonce,
            });
            if (error) throw error;
            // Same landing as the redirect flow: saves any pending chart, then routes on.
            router.replace("/auth/verify");
          } catch (err) {
            callbacks.current.onError(err);
          }
        },
      });

      const width = Math.min(400, Math.max(200, Math.round(slot.getBoundingClientRect().width)));
      gis.renderButton(slot, {
        type: "standard",
        theme: "outline",
        size,
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "center",
        width,
      });
      setMode("google");
    })();

    return () => { cancelled = true; };
  }, [router, size]);

  async function fallback() {
    try {
      callbacks.current.onBeforeSignIn?.();
      const { error } = await signInWithProvider("google");
      if (error) throw error;
    } catch (err) {
      callbacks.current.onError(err);
    }
  }

  return (
    <>
      {/* Google draws its own button into this slot. Kept in the layout while it loads so the page doesn't jump. */}
      <div
        ref={slotRef}
        className="w-full flex justify-center"
        style={{ minHeight: mode === "fallback" ? 0 : 44, display: mode === "fallback" ? "none" : "flex", colorScheme: "light" }}
      />
      {mode === "fallback" && (
        <button type="button" onClick={fallback} className={fallbackClassName} style={{ minHeight: 44 }}>
          <GoogleIcon />
          Continue with Google
        </button>
      )}
    </>
  );
}
