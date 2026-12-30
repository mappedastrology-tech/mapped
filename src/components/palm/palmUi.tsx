"use client";

import { Icon } from "@/components/dolly/icons";
import { SERIF, UI, toneStyle } from "@/components/learn/learnUi";

/** The pieces the palm pages share. Colors come from the .dl and .ln tokens. */

export function PalmBar({ title, onBack, backLabel = "Back", onPeople }: { title: string; onBack?: () => void; backLabel?: string; onPeople?: () => void }) {
  return (
    <div className="flex items-center justify-between" style={{ minHeight: 52, padding: "0 6px" }}>
      {onBack ? (
        <button type="button" onClick={onBack} aria-label={backLabel} className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ color: "var(--dl-ink)" }}><Icon name="back" /></button>
      ) : <span className="w-11 shrink-0" />}
      <h1 className="text-center min-w-0 truncate" style={{ fontFamily: "var(--font-heading)", fontWeight: 400, fontSize: 21, lineHeight: 1.25, letterSpacing: "0.07em", color: "var(--dl-ink)", margin: 0 }}>{title}</h1>
      {onPeople ? (
        <button type="button" onClick={onPeople} aria-label="Everyone’s palms" className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ color: "var(--dl-ink)" }}>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="9" cy="8" r="3.2" /><path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 5.3a3.2 3.2 0 0 1 0 5.9M17.5 20a5.5 5.5 0 0 0-3-4.9" />
          </svg>
        </button>
      ) : <span className="w-11 shrink-0" />}
    </div>
  );
}

export function MainButton({ children, onClick, disabled, arrow = false }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; arrow?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="w-full flex items-center justify-center text-center transition-transform active:scale-[0.98] disabled:opacity-60"
      style={{ minHeight: 48, borderRadius: 24, gap: 10, padding: "10px 18px", background: "var(--dl-cta)", color: "var(--dl-cta-ink)", fontFamily: UI, fontSize: 15, fontWeight: 600 }}>
      {children}
      {arrow && <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>}
    </button>
  );
}

export function QuietButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-full transition-transform active:scale-[0.98]"
      style={{ minHeight: 48, borderRadius: 24, padding: "10px 16px", background: "var(--dl-card)", color: "var(--dl-ink)", boxShadow: "0 0 0 1px var(--dl-edge)", fontFamily: UI, fontSize: 14.5, fontWeight: 600 }}>
      {children}
    </button>
  );
}

export function TextButton({ children, onClick, soft = false }: { children: React.ReactNode; onClick: () => void; soft?: boolean }) {
  return (
    <button type="button" onClick={onClick} className="w-full" style={{ minHeight: 44, fontFamily: UI, fontSize: 13.5, fontWeight: soft ? 500 : 600, color: soft ? "var(--dl-soft)" : "inherit" }}>{children}</button>
  );
}

/** A page of the scan: one panel that says what to do next. */
export function StepPanel({ title, children, kicker, art }: { title: string; children?: React.ReactNode; kicker?: string | null; art?: React.ReactNode }) {
  return (
    <section className="text-center" style={{ ...toneStyle("lav"), borderRadius: 26, padding: "18px 20px 20px" }}>
      {art}
      {kicker && <p style={{ fontFamily: UI, fontSize: 13, fontWeight: 500, opacity: 0.85, margin: 0 }}>{kicker}</p>}
      <h2 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 25, lineHeight: 1.12, margin: "4px 0 6px" }}>{title}</h2>
      <div style={{ fontFamily: UI, fontSize: 14, lineHeight: 1.45 }}>{children}</div>
    </section>
  );
}

export function Alert({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="text-center" style={{ fontFamily: UI, fontSize: 13.5, lineHeight: 1.45, color: "var(--dl-acc)", margin: 0 }}>{children}</p>;
}

/** `drawn`: this page shows a reading, so say that the lines on the painting aren’t copied from the photo. */
export function PalmSmallPrint({ drawn = false }: { drawn?: boolean }) {
  return (
    <p className="text-center" style={{ fontFamily: UI, fontSize: 12.5, lineHeight: 1.5, color: "var(--dl-soft)", margin: "16px 14px 0" }}>
      {drawn && "The painted hand shows where each line sits, not the exact shape of yours. "}Your photo is never saved, only the reading. Palm reading is a tradition, shared for reflection and fun. It isn’t fact, prediction or professional advice.
    </p>
  );
}
