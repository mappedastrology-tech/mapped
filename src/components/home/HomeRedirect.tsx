"use client";

/**
 * Sends people who should not see the marketing homepage to the right place.
 *
 * The homepage is rendered on the server so search engines and AI tools can
 * read it, which means it reaches the browser before anyone knows who is
 * looking. This runs straight after:
 *
 *   signed in                       → /home (which sends unfinished set-ups on to /onboarding)
 *   inside the installed app        → /welcome (App Review guideline 4.2)
 *   a phone browser, after launch   → /welcome, where they can start a chart
 *
 * Before launch a phone browser stays on the homepage: there is no app to
 * start yet, and the email sign-up is what the ads send people to.
 */

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { isInstalledApp } from "@/lib/isNativeApp";

function onAPhone(): boolean {
  try { return window.matchMedia("(max-width: 1023px)").matches; } catch { return false; }
}

export default function HomeRedirect({ launched }: { launched: boolean }) {
  const router = useRouter();
  useEffect(() => {
    // Staying here after all: let the marketing page show (see app/page.tsx).
    const unhide = () => document.documentElement.classList.remove("mh-signed-in");
    // The installed app never shows the marketing page, signed in or not;
    // /welcome sends a signed-in person straight on to Today.
    if (isInstalledApp()) { router.replace("/welcome"); return; }
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        // Straight to Today. The tabs layout sends anyone who hasn't finished
        // setting up to /onboarding itself, so asking for the profile here
        // first only added a wait while the marketing page sat on screen.
        router.replace("/home");
      } else if (launched && onAPhone()) {
        router.replace("/welcome");
      } else {
        unhide();
      }
    }).catch(unhide);
  }, [router, launched]);
  return null;
}
