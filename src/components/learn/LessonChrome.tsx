"use client";

/**
 * The chrome every lesson and exercise screen shares.
 *
 * The handoff specifies this once and then says "same chrome" for eight
 * frames, so it lives here rather than being retyped in each. That also means
 * the disabled CTA, the info panel and the feedback colours can only be got
 * right or wrong in one place.
 *
 * Lesson screens sit on bare felt with no plum hero — the plum panels belong
 * to the Library home and the course path, and the point of these screens is
 * that the content is the hero.
 *
 * Colours come from tokens, not the spec's dark-theme literals, so these work
 * on the cream page too.
 */

import Link from "next/link";
import type { ReactNode } from "react";

/* ── Progress header ────────────────────────────────────────────────────── */

/**
 * Close button, progress track, step label.
 *
 * The close goes to the logical parent (the course), not browser-back, so
 * stepping out of a lesson lands on the course rather than the previous
 * lesson — the same rule LibraryHeader follows elsewhere in the library.
 */
export function LessonProgressHeader({
  progress,
  label,
  onClose,
  closeLabel = "Close lesson",
}: {
  /** 0–1. */
  progress: number;
  /** e.g. "5 / 9", "Concept 2 / 5", "Explore". */
  label: string;
  onClose: () => void;
  closeLabel?: string;
}) {
  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    // Capped to the reading column. On a wide screen the track used to run the
    // full 1440px while the lesson text was ~520px, leaving the close button
    // stranded in the far corner.
    <div className="flex items-center w-full max-w-lg mx-auto" style={{ padding: "18px 22px 0", gap: 14 }}>
      <button
        onClick={onClose}
        aria-label={closeLabel}
        className="lib-press flex items-center justify-center shrink-0"
        style={{
          width: 30, height: 30, borderRadius: "50%",
          background: "var(--lib-track)", color: "var(--lib-body)",
          // 30px is the design's disc; the tap target is padded out to 44.
          margin: -7, padding: 7, boxSizing: "content-box",
        }}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <div
        role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={label}
        className="flex-1 overflow-hidden" style={{ height: 6, borderRadius: 999, background: "var(--lib-track)" }}
      >
        <div
          style={{
            height: "100%", width: `${pct}%`, borderRadius: 999,
            background: "linear-gradient(90deg,#a88a40,#d4b878)",
            transition: "width .45s cubic-bezier(.34,1.56,.64,1)",
          }}
        />
      </div>

      <span
        className="uppercase shrink-0"
        style={{
          fontFamily: "var(--font-body)", fontSize: 11, fontWeight: 600,
          letterSpacing: "0.1em", color: "var(--lib-muted)",
        }}
      >
        {label}
      </span>
    </div>
  );
}

/**
 * The same three things on a lesson's night sky, where they stay on screen
 * while the lesson scrolls. The review session keeps the header above.
 */
export function LessonBar({ progress, label, onClose }: { progress: number; label: string; onClose: () => void }) {
  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <div className="lt-bar" data-lesson-bar>
      <div className="lt-in">
        <button type="button" onClick={onClose} aria-label="Close lesson">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M3 3l14 14M17 3L3 17" /></svg>
        </button>
        <div role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={label}>
          <div style={{ width: `${pct}%` }} />
        </div>
        <span>{label}</span>
      </div>
    </div>
  );
}

/* ── Title block ────────────────────────────────────────────────────────── */

/**
 * Centred eyebrow + screen title.
 *
 * The title is set in --font-display (Instrument Serif). Mixed-case serif text
 * on these screens uses --font-serif-lib.
 */
export function LessonTitle({
  eyebrow,
  title,
  size = 21,
  as: Heading = "h2",
}: {
  eyebrow?: string;
  title: string;
  size?: number;
  /** "h1" on a screen that has no other page heading. */
  as?: "h1" | "h2";
}) {
  return (
    <div className="text-center" style={{ padding: "20px 26px 0" }}>
      {eyebrow && (
        <p
          className="uppercase"
          style={{
            fontFamily: "var(--font-body)", fontSize: 11, fontWeight: 700,
            letterSpacing: "0.16em", color: "var(--brass)",
          }}
        >
          {eyebrow}
        </p>
      )}
      <Heading
        className="uppercase"
        style={{
          fontFamily: "var(--font-display)", fontSize: size, fontWeight: 500,
          letterSpacing: "0.07em", lineHeight: 1.15, color: "var(--lib-ink)",
          marginTop: eyebrow ? 9 : 0,
        }}
      >
        {title}
      </Heading>
    </div>
  );
}

/* ── Primary call to action ─────────────────────────────────────────────── */

/**
 * The gold pill.
 *
 * Disabled is a real visual state rather than a dimmed button, because these
 * screens gate progress ("see every pin first", "answer before continuing")
 * and the reader needs to see that the way on exists but is not open yet.
 */
export function PrimaryPill({
  children,
  onClick,
  href,
  disabled = false,
  full = false,
  arrow = true,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  full?: boolean;
  arrow?: boolean;
}) {
  const style: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
    padding: full ? "14px 22px" : "11px 23px",
    borderRadius: 999,
    // Theme tokens, not a fixed cream: on the light page the disabled label was
    // cream on cream (1.02:1), so "Check" looked like an empty bar.
    background: disabled ? "var(--lib-track)" : "var(--lib-gold-cta)",
    color: disabled ? "color-mix(in srgb, var(--lib-muted) 60%, var(--lib-body))" : "var(--lib-cta-ink, #1a1815)",
    boxShadow: disabled ? "inset 0 0 0 1px var(--lib-card-border)" : undefined,
    fontFamily: "var(--font-body)", fontSize: 11, fontWeight: 700,
    letterSpacing: "0.18em", textTransform: "uppercase",
    width: full ? "100%" : undefined,
    cursor: disabled ? "not-allowed" : "pointer",
    // 11px text in an 11px pad is a 33px target; padded out to the 44px minimum.
    minHeight: 44,
  };

  const inner = (
    <>
      <span>{children}</span>
      {arrow && <span aria-hidden="true" style={{ letterSpacing: 0 }}>→</span>}
    </>
  );

  if (href && !disabled) {
    return (
      <Link href={href} className="lib-press lib-cta" style={style}>{inner}</Link>
    );
  }
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-disabled={disabled}
      className={disabled ? "lib-cta" : "lib-press lib-cta"}
      style={style}
    >
      {inner}
    </button>
  );
}

/* ── Info panel ─────────────────────────────────────────────────────────── */

/**
 * The reveal / caption / detail panel.
 *
 * Dark plum in BOTH themes. --lib-plum turns lavender in light mode, which is
 * why this uses --lib-plum-island: the design keeps these panels dark so the
 * accent eyebrow and cream body stay legible wherever they appear.
 */
/** An accent lightened until it reads on the dark plum: every topic colour
 *  comes out at 4.8:1 or better, where some were 2.7:1 as they are. */
export function onPlum(accent: string): string {
  return `color-mix(in srgb, ${accent} 70%, #f5efe0)`;
}

export function InfoPanel({
  eyebrow,
  accent = "var(--brass)",
  children,
  style,
}: {
  eyebrow?: string;
  accent?: string;
  children: ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={{
        background: "var(--lib-plum-island)",
        borderRadius: 16,
        boxShadow: `inset 0 0 0 0.5px color-mix(in srgb, ${accent} 40%, transparent)`,
        padding: "14px 16px",
        ...style,
      }}
    >
      {eyebrow && (
        <p
          className="uppercase"
          style={{
            fontFamily: "var(--font-body)", fontSize: 11, fontWeight: 700,
            letterSpacing: "0.16em", color: onPlum(accent), marginBottom: 7,
          }}
        >
          {eyebrow}
        </p>
      )}
      <div style={{ color: "var(--lib-on-plum)", fontFamily: "var(--font-body)", fontSize: 14, lineHeight: 1.55 }}>
        {children}
      </div>
    </div>
  );
}

/* ── Feedback ───────────────────────────────────────────────────────────── */

/**
 * The panel shown after answering. Right is --correct, wrong is --lib-wrong.
 *
 * It doesn't announce itself: a live region has to be on the page before its
 * words arrive to be read out reliably, so whoever shows this puts it inside
 * one that is always there (see Quiz).
 */
export function FeedbackPanel({ correct, title, children }: { correct: boolean; title?: string; children?: ReactNode }) {
  return (
    <div
      style={{
        marginTop: 17,
        padding: "14px 16px",
        borderRadius: 14,
        background: correct ? "var(--lib-right-bg)" : "var(--lib-wrong-bg)",
        border: `0.5px solid ${correct ? "var(--correct)" : "var(--lib-wrong)"}`,
      }}
    >
      <p
        style={{
          fontFamily: "var(--font-body)", fontSize: 13, fontWeight: 700,
          color: correct ? "var(--correct)" : "var(--lib-wrong)",
        }}
      >
        <span aria-hidden="true">{correct ? "✓ " : "✕ "}</span>{title ?? (correct ? "Correct" : "Not quite")}
      </p>
      {children && (
        <div style={{ fontFamily: "var(--font-body)", fontSize: 14, lineHeight: 1.55, color: "var(--lib-ink)", marginTop: 6 }}>
          {children}
        </div>
      )}
    </div>
  );
}

/* ── Quiz option row ────────────────────────────────────────────────────── */

export type OptionState = "idle" | "correct" | "wrong" | "dimmed";

/** One answer row, in the mixed-case reading serif (--font-serif-lib). */
export function OptionRow({
  state, selected, onClick, children, disabled,
}: {
  state: OptionState;
  selected: boolean;
  onClick?: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  const bg =
    state === "correct" ? "var(--lib-right-bg)"
    : state === "wrong" ? "var(--lib-wrong-bg)"
    : "var(--lib-card)";
  const border =
    state === "correct" ? "1.5px solid var(--correct)"
    : state === "wrong" ? "1.5px solid var(--lib-wrong)"
    : "1.5px solid color-mix(in srgb, var(--brass) 12%, transparent)";
  const color = state === "idle" ? "var(--lib-body)" : "var(--lib-ink)";
  const mark = state === "correct" ? "✓" : state === "wrong" ? "✕" : null;

  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      // Not the disabled attribute: that throws keyboard focus back to the top
      // of the page the moment an answer is picked.
      aria-disabled={disabled || undefined}
      className={disabled ? "relative flex items-center w-full text-left" : "lib-press relative flex items-center w-full text-left"}
      style={{
        gap: 13, padding: "15px 16px", borderRadius: 14, minHeight: 44,
        background: bg, border, color,
        cursor: disabled ? "default" : undefined,
        opacity: state === "dimmed" ? 0.6 : 1,
        transition: "all .2s ease",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 21, height: 21, borderRadius: "50%", flexShrink: 0,
          // Right and wrong differ by a mark, not only by green and red.
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: "var(--font-body)", fontSize: 12, fontWeight: 800, lineHeight: 1,
          color: state === "correct" ? "var(--correct)" : "var(--lib-wrong)",
          border: `2px solid ${
            state === "correct" ? "var(--correct)"
            : state === "wrong" ? "var(--lib-wrong)"
            : selected ? "var(--brass)"
            : "color-mix(in srgb, var(--brass) 30%, transparent)"
          }`,
          background: selected && state === "idle" ? "var(--brass)" : "transparent",
        }}
      >
        {mark}
      </span>
      <span style={{ fontFamily: "var(--font-serif-lib)", fontSize: 16, lineHeight: 1.3 }}>{children}</span>
      {mark && <span className="sr-only">{state === "correct" ? " (right answer)" : " (not the answer)"}</span>}
    </button>
  );
}
