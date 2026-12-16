"use client";

/**
 * The top of "Your reading", shared by the phone Tarot page and the desktop
 * Tarot screen so both say the same thing.
 */

import { yesNoVerdict } from "@/lib/tarotDraw";

/**
 * Top of "Your Reading": the question the person typed (it used to appear
 * only as an echo above the cards), and for Yes or No, the answer the cards
 * lean toward — which the spread promised and never actually said.
 */
export default function ReadingHeader({ question, spreadId, reversed }: { question: string; spreadId: string; reversed: boolean[] }) {
  const asked = question.trim();
  const verdict = spreadId === "yes-no" && reversed.length > 0 ? yesNoVerdict(reversed) : null;
  if (!asked && !verdict) return null;
  return (
    <div className="mb-4 rounded-xl p-4" style={{ background: "var(--background-card)", border: "0.5px solid var(--border-card)" }}>
      {asked && (
        <>
          <p className="text-muted text-[9px] uppercase tracking-widest mb-1">You asked</p>
          <p style={{ fontFamily: "var(--font-ui)", fontSize: 15, lineHeight: 1.45, color: "var(--brass)" }}>&ldquo;{asked}&rdquo;</p>
        </>
      )}
      {verdict && (
        <div className={asked ? "mt-3" : ""}>
          <p className="text-muted text-[9px] uppercase tracking-widest mb-1">The cards lean</p>
          <p style={{ fontFamily: "var(--font-heading)", fontSize: 26, lineHeight: 1.1, color: "var(--foreground)" }}>{verdict.answer === "yes" ? "Yes" : "No"}</p>
          <p className="text-muted text-[12px] mt-1 leading-relaxed">
            {verdict.upright} of {verdict.total} upright. Upright leans yes and reversed leans no; each card below says why.
          </p>
        </div>
      )}
    </div>
  );
}
