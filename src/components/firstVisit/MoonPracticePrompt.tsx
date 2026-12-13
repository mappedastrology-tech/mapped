"use client";

/**
 * MoonPracticePrompt — the moon practice question, the first time someone
 * opens Rituals.
 *
 * This was onboarding screen 9, asked before anyone had seen a ritual. It now
 * appears on the Rituals page, where moon work lives. It writes the same
 * column the old screen did (profiles.wants_moon_practice), and only on yes.
 *
 * The copy does not promise a separate check-in message. New and full moon
 * notifications are their own switches in Settings, so this says where they
 * are rather than claiming that saying yes here turns something on.
 */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export const MOON_PRACTICE_PROMPT_KEY = "mapped:moon-practice-prompt-seen";

export default function MoonPracticePrompt() {
  const [userId, setUserId] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    let cancelled = false;
    try {
      if (localStorage.getItem(MOON_PRACTICE_PROMPT_KEY) === "1") return;
    } catch { return; }
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const uid = session?.user?.id;
        if (!uid || cancelled) return;
        const { data } = await supabase.from("profiles").select("wants_moon_practice").eq("id", uid).single();
        // Someone who already said yes in the old onboarding is not asked again.
        if (cancelled || data?.wants_moon_practice === true) return;
        setUserId(uid);
        setShow(true);
      } catch { /* offline: just don't ask */ }
    })();
    return () => { cancelled = true; };
  }, []);

  function retire() {
    try { localStorage.setItem(MOON_PRACTICE_PROMPT_KEY, "1"); } catch { /* ignore */ }
  }

  async function yes() {
    retire();
    setAnswered(true);
    if (userId) {
      await supabase.from("profiles").update({ wants_moon_practice: true }).eq("id", userId);
    }
  }

  if (!show) return null;

  return (
    <section
      aria-labelledby="moon-practice-heading"
      className="rounded-2xl p-4 mb-5"
      style={{ background: "var(--background-card)", border: "0.5px solid var(--border-card)" }}
    >
      {answered ? (
        <>
          <p role="status" className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>
            Saved. The rituals on this page follow the moon, so start with whichever one fits
            tonight. Reminders for each new and full moon are in Settings, under notifications.
          </p>
          <button type="button" onClick={() => setShow(false)} className="text-[12px] font-semibold min-h-[44px]" style={{ color: "var(--brass)" }}>
            Close
          </button>
        </>
      ) : (
        <>
          <h2 id="moon-practice-heading" className="text-[18px] mb-1" style={{ fontFamily: "var(--font-display)", color: "var(--foreground)" }}>
            Start a moon practice?
          </h2>
          <p className="text-[12.5px] leading-relaxed mb-3" style={{ color: "var(--foreground-secondary)" }}>
            A moon practice is a short check-in with yourself at each new and full moon. It takes
            about two minutes, and over a few months it shows you your own patterns.
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={yes}
              className="text-[13px] font-bold min-h-[44px] px-5 rounded-full"
              style={{ background: "var(--brass)", color: "var(--on-brass)" }}
            >
              Yes, I&rsquo;d like that
            </button>
            <button
              type="button"
              onClick={() => { retire(); setShow(false); }}
              className="text-[13px] min-h-[44px] px-2"
              style={{ color: "var(--foreground-muted)" }}
            >
              Maybe later
            </button>
          </div>
        </>
      )}
    </section>
  );
}
