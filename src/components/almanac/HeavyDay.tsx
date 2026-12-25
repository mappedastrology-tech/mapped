"use client";

/**
 * "If today feels heavy" — the Almanac's answer for a hard day.
 *
 * Three small practices that need nothing but the person (no candles), a way
 * to write it out, a way to talk it through, and, one tap away, real crisis
 * support. The crisis lines come from lib/crisis so they say the same thing as
 * every other place in the app that has to handle this.
 *
 * The lines used to sit open on every visit, which read as an alarm on an
 * ordinary day (Taylor, Dec 24 2026). They now open from one line that is
 * always there. It is a native <details>, so it opens by tap, Enter, Space or
 * a screen reader even if the page's own script hasn't loaded or has failed.
 */

import { useState } from "react";
import Link from "next/link";
import RitualRecipe from "@/components/rituals/RitualRecipe";
import { findRitual, type CatalogRitual } from "@/lib/ritualCatalog";
import { CRISIS_RESOURCES } from "@/lib/crisis";

// Practices with no tools at all. While the Moon is losing light the set
// leans toward letting go; while it grows, toward steadying.
const LETTING_GO = ["tier0-walking-release", "tier0-burn-list", "tier0-hand-on-heart"];
const STEADYING = ["tier0-478-reset", "tier0-five-senses", "tier0-hand-on-heart"];

export function heavyDayRituals(waning: boolean): CatalogRitual[] {
  return (waning ? LETTING_GO : STEADYING)
    .map((id) => findRitual(id))
    .filter((r): r is CatalogRitual => !!r);
}

export default function HeavyDay({ waning, phase }: { waning: boolean; phase?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const rituals = heavyDayRituals(phase === "full" ? true : phase === "new" ? false : waning);

  return (
    <section
      data-panel="heavy"
      aria-labelledby="heavy-day-heading"
      style={{ borderRadius: 18, background: "var(--background-card)", border: "0.5px solid var(--border-card)", padding: "18px 18px 16px" }}
    >
      <h3 id="heavy-day-heading" style={{ fontFamily: "var(--font-heading)", fontSize: 21, fontWeight: 400, letterSpacing: "0.06em", margin: 0, color: "var(--foreground-on-card)" }}>
        If today feels heavy
      </h3>
      <p className="text-[13px]" style={{ lineHeight: 1.5, color: "var(--foreground-on-card-muted)", margin: "4px 0 8px" }}>
        {phase === "full"
          ? "The Moon is full tonight, which tradition treats as a time when feelings come to the surface and some of them can be set down. None of these needs a candle or anything you'd have to buy."
          : phase === "new"
          ? "The Moon is new tonight, which tradition treats as a quiet time to rest and begin again gently. None of these needs a candle or anything you'd have to buy."
          : waning
          ? "The Moon is losing light this week, which tradition treats as a time to put things down. None of these needs a candle or anything you'd have to buy."
          : "The Moon is gathering light this week, which tradition treats as a time to steady yourself and build. None of these needs a candle or anything you'd have to buy."}
      </p>

      <div>
        {rituals.map((r) => {
          const isOpen = open === r.id;
          return (
            <div key={r.id} style={{ borderBottom: "0.5px solid var(--border-card)" }}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : r.id)}
                aria-expanded={isOpen}
                className="flex items-center gap-[13px] w-full text-left px-1 py-[12px]"
                style={{ background: "transparent", border: "none" }}
              >
                <span className="flex-1 min-w-0">
                  <span className="block text-[16px]" style={{ color: "var(--foreground-on-card)" }}>{r.title}</span>
                  <span className="block text-[12.5px] mt-[2px]" style={{ color: "var(--foreground-on-card-muted)" }}>{r.toolsNeeded?.length ? `${r.duration}, with ${r.toolsNeeded.join(" and ").toLowerCase()}` : `${r.duration}, nothing to gather`}</span>
                </span>
                <span className="text-[13px] shrink-0" style={{ color: "var(--foreground-on-card-muted)" }} aria-hidden="true">{isOpen ? "−" : "+"}</span>
              </button>
              {isOpen && <div className="pb-4 px-1"><RitualRecipe ritual={r} /></div>}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 mt-4">
        <Link href="/journal" className="rounded-full px-4 py-2.5 text-center text-[13px] font-semibold" style={{ border: "1px solid var(--border-card)", color: "var(--foreground-on-card)" }}>
          Write it out
        </Link>
        <Link href="/dolly" className="rounded-full px-4 py-2.5 text-center text-[13px] font-semibold" style={{ background: "var(--plum)", color: "var(--plum-on, #f3ecd8)" }}>
          Talk it through with Dolly
        </Link>
      </div>

      <SupportLines />
    </section>
  );
}

/**
 * Help from a person: one quiet row at the foot of the panel, closed until
 * it's wanted.
 */
function SupportLines() {
  return (
    <details className="almanac-support">
      <summary>
        <span className="almanac-support-row">
          <span>Need to talk to someone now?</span>
          <span className="almanac-support-sign" aria-hidden="true" />
        </span>
      </summary>
      <div
        role="note"
        aria-label="Support resources"
        data-panel-inner="crisis"
        className="mt-2"
        style={{ borderRadius: 12, padding: "12px 14px", background: "var(--background-elevated)" }}
      >
        <p className="text-[13px] m-0" style={{ lineHeight: 1.55, color: "var(--foreground)" }}>
          If you&apos;re thinking about hurting yourself or you don&apos;t feel safe, please reach a person now. If you&apos;re in immediate danger, call your local emergency number.
        </p>
        <ul className="mt-2" style={{ listStyle: "none", margin: "8px 0 0", padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
          {[
            // The Lifeline takes texts too, and its own site says to send any
            // message to 988, so give that a link of its own.
            ...CRISIS_RESOURCES.filter((r) => r.href).slice(0, 1),
            { label: "Text 988", detail: "US — send any message to 988, any time of day.", href: "sms:988" },
            ...CRISIS_RESOURCES.filter((r) => r.href).slice(1),
          ].map((r) => (
            <li key={r.label}>
              <a
                href={r.href}
                {...(r.href!.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="text-[13px]"
                style={{ color: "var(--foreground)", textDecoration: "underline", textUnderlineOffset: 3, display: "inline-block", minHeight: 32, paddingTop: 6 }}
              >
                <span className="font-semibold">{r.label}</span>
                <span style={{ color: "var(--foreground-secondary)", textDecoration: "none" }}>{`: ${r.detail}`}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
