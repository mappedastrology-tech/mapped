"use client";

/**
 * The week-ahead email sign-up: an email and the reader's top three signs.
 *
 * Only the Sun is required. "Not sure" is a real choice for the Moon and
 * Rising, because most people don't know theirs, and the email then writes for
 * what they gave. The link under the pickers sends them to build a chart,
 * which is also the best thing that can happen for Mapped.
 *
 * `tone` is "dark" for the card at the end of a post and "light" elsewhere.
 */

import { useState } from "react";
import Link from "next/link";
import { apiUrl } from "@/lib/apiBase";
import { firstTouch, trackLead } from "@/lib/tracking";

export const SIGN_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"] as const;

type State = { kind: "idle" } | { kind: "sending" } | { kind: "done" } | { kind: "error"; msg: string };

export default function SubscribeForm({ tone = "dark", source = "blog", heading = true }: { tone?: "dark" | "light"; source?: string; heading?: boolean }) {
  const [email, setEmail] = useState("");
  const [sun, setSun] = useState("");
  const [moon, setMoon] = useState("");
  const [rising, setRising] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const dark = tone === "dark";

  const c = dark
    ? { bg: "#14110E", ink: "#EDE6D6", muted: "#c4b8a0", field: "#221C16", line: "#3a332b", btn: "#c9a961", btnInk: "#14110E", accent: "#c9a961" }
    : { bg: "var(--background-card)", ink: "var(--foreground)", muted: "var(--foreground-muted)", field: "var(--background)", line: "color-mix(in srgb, var(--foreground) 16%, transparent)", btn: "var(--brass)", btnInk: "var(--on-brass)", accent: "var(--brass)" };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!sun) { setState({ kind: "error", msg: "Pick your Sun sign so we know whose week to write." }); return; }
    setState({ kind: "sending" });
    try {
      const res = await fetch(apiUrl("/api/newsletter/subscribe"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, sun, moon: moon || null, rising: rising || null, source, website, touch: firstTouch() }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) setState({ kind: "error", msg: j.error || "Something went wrong. Please try again." });
      else { setState({ kind: "done" }); trackLead(source); }
    } catch {
      setState({ kind: "error", msg: "We couldn't reach Mapped. Check your connection and try again." });
    }
  }

  const fieldStyle = { background: c.field, border: `1px solid ${c.line}`, color: c.ink };
  const label = "block text-[11px] uppercase tracking-[0.08em] mb-1";

  if (state.kind === "done") {
    return (
      <div className="rounded-[22px] px-5 py-6" style={{ background: c.bg, color: c.ink }}>
        <p className="text-[26px] leading-tight" style={{ fontFamily: "var(--font-display)" }}>Check your email.</p>
        <p className="mt-2 text-[15px]" style={{ color: c.muted }}>
          We sent a link to {email}. Tap it and your first week ahead arrives on Sunday morning.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-[22px] px-5 py-6" style={{ background: c.bg, color: c.ink }} noValidate>
      {heading && (
        <>
          <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: c.accent, fontFamily: "var(--font-editorial)" }}>Every Sunday</p>
          <p className="mt-2 text-[30px] leading-[1.05]" style={{ fontFamily: "var(--font-display)" }}>Get the week ahead, written for your three signs.</p>
          <p className="mt-2 text-[15px]" style={{ color: c.muted }}>
            We&rsquo;ll email this post every Sunday morning with a part written just for your Sun, Moon and Rising.
          </p>
        </>
      )}
      <label className="block mt-4">
        <span className={label} style={{ color: c.muted }}>Email</span>
        <input type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com" className="w-full rounded-xl px-3.5 py-3 text-[16px] outline-none" style={fieldStyle} />
      </label>
      {/* Honeypot: hidden from people, tempting to bots. */}
      <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)}
        aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" name="website" />
      <div className="mt-4 grid grid-cols-3 gap-2">
        {([["Sun", sun, setSun, true], ["Moon", moon, setMoon, false], ["Rising", rising, setRising, false]] as const).map(([name, val, setVal, req]) => (
          <label key={name} className="block min-w-0">
            <span className={label} style={{ color: c.muted }}>{name}</span>
            <select value={val} onChange={(e) => setVal(e.target.value)} required={req}
              className="w-full rounded-xl px-2.5 py-3 text-[15px] outline-none appearance-none" style={fieldStyle} aria-label={`Your ${name} sign`}>
              <option value="">{req ? "Pick one" : "Not sure"}</option>
              {SIGN_NAMES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        ))}
      </div>
      <p className="mt-3 text-[13px]" style={{ color: c.muted }}>
        Not sure of your Moon or Rising? <Link href="/onboarding" className="underline underline-offset-2" style={{ color: c.accent }}>Find them in two minutes</Link>, or leave them on &ldquo;Not sure&rdquo; and we&rsquo;ll write for your Sun.
      </p>
      {state.kind === "error" && <p className="mt-3 text-[14px]" role="alert" style={{ color: dark ? "#f0b4a8" : "#9a3a2a" }}>{state.msg}</p>}
      <button type="submit" disabled={state.kind === "sending"} className="mt-4 w-full rounded-full py-3.5 text-[16px] font-semibold"
        style={{ background: c.btn, color: c.btnInk, fontFamily: "var(--font-ui)" }}>
        {state.kind === "sending" ? "Sending…" : "Send me my week"}
      </button>
      <p className="mt-3 text-center text-[12px]" style={{ color: c.muted }}>One email a week. Unsubscribe any time with one click.</p>
    </form>
  );
}
