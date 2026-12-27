"use client";

/**
 * Auth verify page — client-side token exchange.
 *
 * Handles email confirmation links by exchanging the token for a session
 * using the browser's Supabase client (which has access to PKCE cookies).
 * Then redirects to the appropriate page.
 */

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Suspense } from "react";
import { authLinkMessage, readAuthLink } from "@/lib/authLink";

function VerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function verify() {
      const tokenHash = searchParams.get("token_hash");
      const type = searchParams.get("type");
      const code = searchParams.get("code");
      const link = readAuthLink(window.location.search, window.location.hash);

      // Password reset and email change finish on the account page, which runs
      // its own verifyOtp. Hand the token straight over without spending it —
      // a token can only be exchanged once, so verifying here would make the
      // account page's exchange fail.
      //
      // /auth/callback does this same routing server-side, but the native
      // build deletes that route (scripts/build-app.mjs), so in the app the
      // link has to land here instead. Doing it client-side works on all four
      // platforms.
      if (type === "recovery" || type === "email_change") {
        const params = new URLSearchParams();
        params.set(type === "recovery" ? "reset" : "emailChanged", "true");
        if (code) params.set("code", code);
        if (tokenHash) params.set("token_hash", tokenHash);
        params.set("type", type);
        if (link !== "ok") params.set("linkError", link);
        router.replace(`/account?${params.toString()}`);
        return;
      }

      if (link !== "ok") {
        setError(authLinkMessage(link, "signup"));
        return;
      }

      if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as "signup" | "recovery" | "email_change" | "email",
        });

        if (error) {
          setError("This link has expired or is invalid. Please try again.");
          return;
        }
      }

      // Check if we're now logged in
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        /**
         * If onboarding handed over a chart, save it now.
         *
         * This used to swallow a failed save and go to /home. The tab layout
         * then bounced the new account to /onboarding, which could land on
         * the birth-data screen with empty fields — the person had made an
         * account, their chart was nowhere, and nothing said why.
         *
         * Now a failed save goes back to onboarding with the chart still kept,
         * so the account step (which shows "Signed in as …") can retry it and
         * show a real error if it fails again.
         */
        const stored = sessionStorage.getItem("chartResult");
        if (stored) {
          try {
            const chartData = JSON.parse(stored);
            const { saveChartIfNone } = await import("@/lib/saveChart");
            // Someone who already has a chart keeps it: this one may be a friend's.
            const saved = await saveChartIfNone(session.user.id, chartData);
            if (saved) sessionStorage.removeItem("chartResult");
            // The name typed in onboarding, not the one Google or Apple sent.
            if (saved && chartData?.name && !session.user.user_metadata?.preferred_name) {
              await supabase.auth.updateUser({ data: { preferred_name: String(chartData.name).trim() } });
            }
          } catch (err) {
            console.error("[auth/verify] chart save failed", err);
            router.replace("/onboarding");
            return;
          }
        }

        // A brand-new account has not finished onboarding; go straight there
        // instead of flashing /home and being bounced.
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", session.user.id)
          .maybeSingle();
        const unfinished = !!profile && profile.onboarding_completed === false;
        // Unfinished onboarding still needs the waiting chart (its account step
        // saves it). Anyone else has their own, so the waiting copy goes.
        if (!unfinished) sessionStorage.removeItem("chartResult");
        router.replace(unfinished ? "/onboarding" : "/home");
      } else {
        router.replace("/welcome?mode=signin");
      }
    }

    verify();
  }, [router, searchParams]);

  if (error) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center px-6">
        <div className="rounded-2xl bg-surface border border-foreground/15 p-6 max-w-sm w-full text-center">
          <p className="text-foreground text-sm mb-4">{error}</p>
          <button
            onClick={() => router.push("/welcome?mode=signin")}
            className="text-terracotta text-sm hover:text-terracotta-light transition-colors"
          >
            Back to sign in
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
        <p className="text-muted text-sm">Verifying...</p>
      </div>
    </main>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={
      <main className="flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    }>
      <VerifyContent />
    </Suspense>
  );
}
