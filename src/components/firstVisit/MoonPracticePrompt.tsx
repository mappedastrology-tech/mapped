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
import { readSetting, saveSetting } from "@/lib/syncedSettings";
import { supabase } from "@/lib/supabase";

export const MOON_PRACTICE_PROMPT_KEY = "mapped:moon-practice-prompt-seen";

/**
 * Who it is being shown to, kept while the app is open. Coming back from a
 * ritual rebuilds the page, and a question that turned up a moment later
 * pushed everything down from the spot they had returned to.
 */
let openFor: string | null = null;

const MOON_PRACTICE_SETTING = "moon-practice";

export default function MoonPracticePrompt() {
  const [userId, setUserId] = useState<string | null>(openFor);
  const [show, setShow] = useState(openFor !== null);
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
        if (cancelled) return;
        if (uid !== openFor) { openFor = null; setShow(false); }
        if (!uid) return;
        // Someone who already said yes, on any device, is not asked again. Kept
        // as an account setting: the profile column this used to write doesn't
        // exist in the live database, so a yes was never saved and the question
        // came back on every visit.
        const { known, value } = await readSetting(uid, MOON_PRACTICE_SETTING);
        if (cancelled || !known || value !== null) return;
        openFor = uid;
        setUserId(uid);
        setShow(true);
      } catch { /* offline: just don't ask */ }
    })();
    return () => { cancelled = true; };
  }, []);

  function retire() {
    openFor = null;
    try { localStorage.setItem(MOON_PRACTICE_PROMPT_KEY, "1"); } catch { /* ignore */ }
  }

  async function yes() {
    retire();
    setAnswered(true);
    // Tried again on the next visit if it doesn't get there (lib/syncedSettings).
    if (userId) await saveSetting(userId, MOON_PRACTICE_SETTING, "yes");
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
            Good. The rituals on this page follow the moon, so start with whichever one fits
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
