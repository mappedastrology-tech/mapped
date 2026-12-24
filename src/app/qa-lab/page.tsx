"use client";

// TEMPORARY, preview only: shows the support card, the password eye, Home's
// Tonight banner and Learn's loading line with made-up data, so no one has to
// sign in or send Dolly a crisis message. Remove before merging PR #153.

import { useState } from "react";
import CrisisCard from "@/components/CrisisCard";
import PasswordInput from "@/components/PasswordInput";
import { MOON_LORE } from "@/lib/celestialCalendar";

export default function QaLab() {
  const [dark, setDark] = useState(false);
  const flip = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.setAttribute("data-theme", next ? "dark" : "light");
  };
  const lore = MOON_LORE["Cold Moon"];
  return (
    <main className="min-h-screen px-5 py-6" style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <button type="button" onClick={flip} style={{ marginBottom: 14, fontSize: 13, textDecoration: "underline" }}>
        Switch to {dark ? "light" : "dark"}
      </button>

      <section id="banner" className="relative rounded-2xl px-5 py-5 mb-6 overflow-hidden"
        style={{ background: "linear-gradient(135deg, #2a1f0e 0%, #181F30 100%)", border: "1px solid rgba(255,255,255,0.08)" }}>
        <div className="flex items-center gap-3 mb-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/moons/full-moon.webp" alt="" aria-hidden="true" width={36} height={36}
            style={{ width: 36, height: 36, borderRadius: "50%", flexShrink: 0 }} />
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] mb-0.5" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "var(--font-ui)" }}>Tonight</p>
            <p className="text-[18px] font-medium" style={{ color: "#f0e6d2", fontFamily: "var(--font-heading)" }}>Cold Moon</p>
          </div>
        </div>
        <p className="text-[13px] leading-[1.6] mb-4" style={{ color: "rgba(240,230,210,0.75)", fontFamily: "var(--font-body)" }}>{lore?.energy}</p>
        <span className="text-[12px] tracking-[0.06em] px-4 py-2 rounded-full"
          style={{ background: "rgba(196,106,69,0.2)", color: "#c46a45", border: "1px solid rgba(196,106,69,0.25)", fontFamily: "var(--font-display)" }}>
          Explore this moon →
        </span>
      </section>

      <section id="learn" className="mp-night" style={{ padding: "26px 22px 22px", borderRadius: 26, background: "var(--plum)", border: "1px solid rgba(201,169,97,0.4)", marginBottom: 24 }}>
        <p className="text-center" role="status" style={{ fontFamily: "var(--font-body)", fontSize: 12.5, fontWeight: 500, color: "rgba(245,239,224,0.72)", lineHeight: 1.5, margin: 0 }}>
          Loading your progress…
        </p>
      </section>

      <div id="card"><CrisisCard /></div>

      <div id="eye" style={{ marginTop: 24 }}>
        <PasswordInput aria-label="Password" placeholder="Password" autoComplete="off"
          className="w-full px-4 py-3.5 rounded-xl bg-surface border border-foreground/18 text-foreground text-base placeholder:text-muted" />
      </div>
    </main>
  );
}
