"use client";

/**
 * Sends people who should not see the marketing homepage to the right place.
 *
 * The homepage is rendered on the server so search engines and AI tools can
 * read it, which means it reaches the browser before anyone knows who is
 * looking. This runs straight after:
 *
 *   signed in                       → /home (or /onboarding if unfinished)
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
    if (isInstalledApp()) { router.replace("/welcome"); return; }
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        try {
          const { data: profile, error } = await supabase.from("profiles").select("onboarding_completed").eq("id", session.user.id).single();
          router.replace(error || profile?.onboarding_completed !== false ? "/home" : "/onboarding");
        } catch { router.replace("/home"); }
      } else if (launched && onAPhone()) {
        router.replace("/welcome");
      }
    }).catch(() => { /* stay on the homepage */ });
  }, [router, launched]);
  return null;
}
