"use client";

/**
 * The weekly outlook email sign-up: an email address and nothing else.
 *
 * Signs are not asked for here. After someone confirms, the newsletter page
 * offers their Sun, Moon and Rising so part of each email can be written for
 * them; until they add them, the email is the general week ahead.
 *
 * `tone` is "dark" for the card at the end of a post and "light" elsewhere.
 * `inline` lays the field and button on one row, for the homepage hero.
 */

import { useState } from "react";
import { apiUrl } from "@/lib/apiBase";
import { firstTouch, trackLead } from "@/lib/tracking";

export const SIGN_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"] as const;

type State = { kind: "idle" } | { kind: "sending" } | { kind: "done" } | { kind: "error"; msg: string };

export default function SubscribeForm({ tone = "dark", source = "blog", heading = true, inline = false, button = "Send me the week ahead" }: {
  tone?: "dark" | "light"; source?: string; heading?: boolean; inline?: boolean; button?: string;
}) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const dark = tone === "dark";

  const c = dark
    ? { bg: "#14110E", ink: "#EDE6D6", muted: "#c4b8a0", field: "#221C16", line: "#3a332b", btn: "#c9a961", btnInk: "#14110E", accent: "#c9a961" }
    : { bg: "var(--background-card)", ink: "var(--foreground)", muted: "var(--foreground-muted)", field: "var(--background)", line: "color-mix(in srgb, var(--foreground) 16%, transparent)", btn: "var(--brass)", btnInk: "var(--on-brass)", accent: "var(--brass)" };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setState({ kind: "error", msg: "That email address doesn't look right." }); return; }
    setState({ kind: "sending" });
    try {
      const res = await fetch(apiUrl("/api/newsletter/subscribe"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, website, touch: firstTouch() }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) setState({ kind: "error", msg: j.error || "Something went wrong. Please try again." });
      else { setState({ kind: "done" }); trackLead(source); }
    } catch {
      setState({ kind: "error", msg: "We couldn't reach Mapped. Check your connection and try again." });
    }
  }

  const fieldStyle = { background: c.field, border: `1px solid ${c.line}`, color: c.ink };
  const wrap = inline ? "" : "rounded-[22px] px-5 py-6";
  const wrapStyle = inline ? { color: c.ink } : { background: c.bg, color: c.ink };

  if (state.kind === "done") {
    return (
      <div className={wrap} style={wrapStyle} role="status">
        <p className="text-[26px] leading-tight" style={{ fontFamily: "var(--font-display)" }}>You&rsquo;re on the list.</p>
        <p className="mt-2 text-[15px]" style={{ color: c.muted }}>
          We&rsquo;ll email {email} a link to confirm before your first Weekly Outlook. Open it, and the week ahead starts arriving.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={wrap} style={wrapStyle} noValidate>
      {heading && (
        <>
          <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: c.accent, fontFamily: "var(--font-editorial)" }}>The Weekly Outlook · every Sunday</p>
          <p className="mt-2 text-[30px] leading-[1.05]" style={{ fontFamily: "var(--font-display)" }}>Get the week ahead in your inbox.</p>
          <p className="mt-2 text-[15px]" style={{ color: c.muted }}>
            Each Sunday morning we send the week&rsquo;s sky in plain words: what is happening, which days it peaks, and what it means for you.
          </p>
        </>
      )}
      {/* Honeypot: hidden from people, tempting to bots. */}
      <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)}
        aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" name="website" />
      <div className={inline ? "flex flex-col sm:flex-row gap-2" : "mt-4"}>
        <label className={inline ? "flex-1 min-w-0" : "block"}>
          <span className="sr-only">Email</span>
          <input type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email address" className="w-full rounded-full px-5 py-3.5 text-[16px] outline-none" style={fieldStyle} />
        </label>
        <button type="submit" disabled={state.kind === "sending"} className={`${inline ? "" : "mt-3 w-full"} rounded-full px-6 py-3.5 text-[16px] font-semibold whitespace-nowrap`}
          style={{ background: c.btn, color: c.btnInk, fontFamily: "var(--font-ui)" }}>
          {state.kind === "sending" ? "Sending…" : button}
        </button>
      </div>
      {state.kind === "error" && <p className="mt-3 text-[14px]" role="alert" style={{ color: dark ? "#f0b4a8" : "#9a3a2a" }}>{state.msg}</p>}
      <p className={`mt-3 text-[12.5px] ${inline ? "" : "text-center"}`} style={{ color: c.muted }}>Free. One email a week. Unsubscribe any time with one click.</p>
    </form>
  );
}
