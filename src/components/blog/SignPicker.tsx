"use client";

/** Tap a sign to read that sign's week. Remembers the last pick on this device. */
import { useEffect, useState } from "react";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const KEY = "mapped:blog-sign";

export default function SignPicker({ signs }: { signs: Record<string, string> }) {
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    // localStorage exists only after mount; reading it in render would make the
    // server HTML and the first client paint disagree. A sign tile on the
    // blog's front page links here with ?sign=Leo, which wins and is remembered.
    const fromLink = new URLSearchParams(window.location.search).get("sign");
    let s: string | null = null;
    try {
      if (fromLink && SIGNS.includes(fromLink)) { s = fromLink; localStorage.setItem(KEY, fromLink); }
      else s = localStorage.getItem(KEY);
    } catch { s = fromLink; /* private mode */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (s && SIGNS.includes(s)) setPick(s);
  }, []);
  const choose = (s: string) => {
    setPick(s);
    try { localStorage.setItem(KEY, s); } catch { /* fine */ }
  };
  // Light up the week's event cards that name this sign under "Who feels it most".
  useEffect(() => {
    const box = document.querySelector(".mw-events");
    if (!box) return;
    box.classList.toggle("picked", !!pick);
    box.querySelectorAll<HTMLElement>(".mw-ev").forEach((ev) => {
      const names = (ev.dataset.signs || "").split(",");
      ev.classList.toggle("match", !!pick && names.includes(pick));
    });
  }, [pick]);
  return (
    <div className="rounded-2xl p-4" style={{ background: "var(--background-card)", border: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
      <p className="text-[14px] font-semibold text-foreground">Pick your Rising sign, or your Sun sign if you don&rsquo;t know your Rising</p>
      <div className="mt-3 grid grid-cols-4 sm:grid-cols-6 gap-1.5">
        {SIGNS.map((s) => (
          <button key={s} onClick={() => choose(s)} aria-pressed={pick === s}
            className="rounded-xl py-1.5 text-[11px] text-center"
            style={{ background: pick === s ? "color-mix(in srgb, var(--brass) 18%, transparent)" : "transparent", color: "var(--foreground-secondary)", outline: pick === s ? "1px solid var(--brass)" : "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/signs/sign.${s.toLowerCase()}.webp`} alt="" width={44} height={44} className="mx-auto w-11 h-11 object-contain" loading="lazy" />
            {s}
          </button>
        ))}
      </div>
      {pick && signs[pick] && (
        <p className="mt-4 text-[15.5px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>
          <strong className="text-foreground">{pick}: </strong>{signs[pick]}
        </p>
      )}
    </div>
  );
}
