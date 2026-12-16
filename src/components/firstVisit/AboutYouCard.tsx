"use client";

/**
 * AboutYouCard — the optional "about you" questions, on Profile.
 *
 * These were onboarding's fifth screen. Taylor moved them out of signup, so a
 * new person meets Dolly two screens after making an account instead of six.
 * They live here now, where they can also be changed or cleared later — the
 * old screen promised "you can change or clear any of it in Settings", and no
 * screen anywhere let you.
 *
 * Same columns as before (profiles.pronouns, life_stage, family_situation,
 * professional_status), so anything already saved shows up here.
 *
 * No claim about Dolly. The old screen said "Dolly reads this when she
 * answers", but nothing outside onboarding reads these columns, so the copy
 * only says what is true: it is kept on the profile.
 */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const PRONOUNS = ["she/her", "he/him", "they/them", "other/prefer not to say"];
const LIFE_STAGE = [
  "Single", "Dating", "In a partnership", "Married",
  "Going through a breakup or divorce", "Recently widowed", "It's complicated",
  "Prefer not to say",
];
const FAMILY = [
  "No kids", "Pregnant or expecting", "Parent of young kids",
  "Parent of older kids / adult kids", "Caretaker for a parent or family member",
  "Prefer not to say",
];
const PROFESSIONAL = [
  "Student", "Corporate", "Creative/arts", "Self-employed",
  "Between jobs", "Stay-at-home parent", "Retired", "Other",
];

interface Answers {
  pronouns: string;
  lifeStage: string[];
  family: string[];
  professional: string;
}

const EMPTY: Answers = { pronouns: "", lifeStage: [], family: [], professional: "" };

function pill(active: boolean) {
  return `px-3 py-2 min-h-[36px] rounded-full text-xs font-semibold border transition-all ${
    active
      ? "border-terracotta text-terracotta bg-terracotta/10"
      : "border-foreground/15 text-secondary bg-card/40"
  }`;
}

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export default function AboutYouCard() {
  const [userId, setUserId] = useState<string | null>(null);
  const [saved, setSaved] = useState<Answers>(EMPTY);
  const [draft, setDraft] = useState<Answers>(EMPTY);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const uid = session?.user?.id;
        if (!uid || cancelled) return;
        const { data, error } = await supabase
          .from("profiles")
          .select("pronouns, life_stage, family_situation, professional_status")
          .eq("id", uid)
          .single();
        // The card only appears once the answers can be read. If the read
        // fails there is nowhere to keep them (as of Dec 2026 the live
        // database has no columns for these four answers, so this is every
        // account), and a form that cannot save is worse than no form.
        if (error || !data || cancelled) return;
        setUserId(uid);
        const loaded: Answers = {
          pronouns: data.pronouns ?? "",
          lifeStage: Array.isArray(data.life_stage) ? data.life_stage : [],
          family: Array.isArray(data.family_situation) ? data.family_situation : [],
          professional: data.professional_status ?? "",
        };
        setSaved(loaded);
        setDraft(loaded);
      } catch { /* offline or signed out: the card simply stays empty */ }
    })();
    return () => { cancelled = true; };
  }, []);

  // Signed out there is nowhere to save it, so there is nothing to offer.
  if (!userId) return null;

  const filled = [saved.pronouns, saved.professional, ...saved.lifeStage, ...saved.family].filter(Boolean);

  async function save() {
    if (!userId || saving) return;
    setSaving(true);
    setStatus("");
    const { error } = await supabase.from("profiles").update({
      pronouns: draft.pronouns || null,
      life_stage: draft.lifeStage.length ? draft.lifeStage : null,
      family_situation: draft.family.length ? draft.family : null,
      professional_status: draft.professional || null,
    }).eq("id", userId);
    setSaving(false);
    if (error) {
      setStatus("That didn’t save. Check your connection and try again.");
      return;
    }
    setSaved(draft);
    setOpen(false);
    setStatus("Saved.");
  }

  return (
    <section
      aria-labelledby="about-you-heading"
      style={{ borderRadius: 18, background: "var(--background-card)", border: "0.5px solid var(--border-card)", padding: "18px 18px 16px" }}
    >
      <h2 id="about-you-heading" className="text-[10.5px] font-bold uppercase mb-2" style={{ letterSpacing: "0.18em", color: "var(--foreground-muted)" }}>
        About you
      </h2>

      {!open && (
        <>
          <p className="text-[13px] leading-relaxed mb-3" style={{ color: "var(--foreground-secondary)" }}>
            {filled.length
              ? filled.join(" · ")
              : "If you like, tell us a little about where you are in life. Every question is optional, and you can change or clear your answers here at any time."}
          </p>
          <button
            type="button"
            onClick={() => { setDraft(saved); setOpen(true); setStatus(""); }}
            className="text-[13px] font-semibold min-h-[44px] px-4 rounded-full"
            style={{ border: "1px solid var(--brass)", color: "var(--brass)" }}
          >
            {filled.length ? "Edit" : "Add about you"}
          </button>
        </>
      )}

      {open && (
        <div className="flex flex-col gap-4">
          <p className="text-[12px] leading-relaxed" style={{ color: "var(--foreground-muted)" }}>
            Every one of these can stay blank. Your answers are kept on your profile, and you can
            change or clear them here.
          </p>

          <fieldset className="flex flex-col gap-1.5 border-0 p-0 m-0">
            <legend className="text-[10px] uppercase tracking-widest text-secondary font-semibold mb-1.5">Pronouns</legend>
            <div className="flex flex-wrap gap-2">
              {PRONOUNS.map((p) => (
                <button key={p} type="button" aria-pressed={draft.pronouns === p}
                  onClick={() => setDraft({ ...draft, pronouns: draft.pronouns === p ? "" : p })}
                  className={pill(draft.pronouns === p)}>{p}</button>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-1.5 border-0 p-0 m-0">
            <legend className="text-[10px] uppercase tracking-widest text-secondary font-semibold mb-1.5">Where you are in life</legend>
            <div className="flex flex-wrap gap-2">
              {LIFE_STAGE.map((o) => (
                <button key={o} type="button" aria-pressed={draft.lifeStage.includes(o)}
                  onClick={() => setDraft({ ...draft, lifeStage: toggle(draft.lifeStage, o) })}
                  className={pill(draft.lifeStage.includes(o))}>{o}</button>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-1.5 border-0 p-0 m-0">
            <legend className="text-[10px] uppercase tracking-widest text-secondary font-semibold mb-1.5">Family situation</legend>
            <div className="flex flex-wrap gap-2">
              {FAMILY.map((o) => (
                <button key={o} type="button" aria-pressed={draft.family.includes(o)}
                  onClick={() => setDraft({ ...draft, family: toggle(draft.family, o) })}
                  className={pill(draft.family.includes(o))}>{o}</button>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-1.5 border-0 p-0 m-0">
            <legend className="text-[10px] uppercase tracking-widest text-secondary font-semibold mb-1.5">Professional</legend>
            <div className="flex flex-wrap gap-2">
              {PROFESSIONAL.map((o) => (
                <button key={o} type="button" aria-pressed={draft.professional === o}
                  onClick={() => setDraft({ ...draft, professional: draft.professional === o ? "" : o })}
                  className={pill(draft.professional === o)}>{o}</button>
              ))}
            </div>
          </fieldset>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={save}
              aria-disabled={saving}
              className="text-[13px] font-bold min-h-[44px] px-5 rounded-full"
              style={{ background: "var(--brass)", color: "var(--on-brass)" }}
            >
              {saving ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => { setDraft(saved); setOpen(false); }}
              className="text-[13px] min-h-[44px] px-3"
              style={{ color: "var(--foreground-muted)" }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <p role="status" aria-live="polite" className="text-[12px] mt-2 empty:hidden" style={{ color: "var(--foreground-muted)" }}>
        {status}
      </p>
    </section>
  );
}
