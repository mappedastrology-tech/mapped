"use client";

/* eslint-disable @next/next/no-img-element */

/**
 * WebToday — the signed-in "Today" dashboard (design_handoff_mapped_web "Daily").
 * Greeting + today's-sky banner + a live drag-to-reorder widget grid whose
 * order persists to localStorage['mapped:web-daily'].
 *
 * Every value here is the signed-in person's own: their saved chart, their
 * personal day, their journal history, today's real Moon. This page used to
 * ship the design prototype's sample data ("Sun Cancer · Moon Pisces · Leo
 * rising", "Personal Day 7", "7-day streak") and showed it to real accounts
 * whenever the live value hadn't arrived. While a value is loading the card
 * says so; when it doesn't exist (no chart, no birth date) the card says that
 * and points to where to fix it. Never a sample value.
 */

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import WebShell, { useWebTheme } from "./WebShell";
import { journalPrompt } from "./journalPrompt";
import { useLiveSky } from "./useLiveSky";
import { useSavedChart } from "./useSavedChart";
import { useJournalEntries } from "./useJournalEntries";
import { ALL_CARDS, getCardImagePath, CARD_BACK_IMAGE } from "@/lib/tarot";
import { useTier } from "@/components/TierProvider";
import { getCardSalt, mixDailySeed } from "@/lib/dailyCardSeed";
import { computeNumerology } from "@/lib/numerology";
import { greetingFor } from "@/lib/greeting";
import { useDailyHoroscope } from "@/lib/useDailyHoroscope";
import TrialNote from "@/components/TrialNote";
import BirthdayBanner from "@/components/BirthdayBanner";

type Key = "sky" | "chart" | "tarot" | "ritual" | "journal" | "numbers";
const DEFAULT: Key[] = ["sky", "chart", "tarot", "ritual", "journal", "numbers"];

// U+FE0E forces monochrome text (not color-emoji) rendering of the widget glyphs.
const VS = "︎";

type BodyPart =
  | { kind: "text"; text: string }
  | { kind: "chips"; chips: string[] }
  | { kind: "rows"; rows: [string, string][] }
  | { kind: "card"; src: string; name: string; kw: string }
  | { kind: "quote"; quote: string }
  | { kind: "big"; big: string }
  | { kind: "tag2"; tag2: string };

// The fixed frame of each card. Bodies are built from live data in liveBody().
const W: Record<Key, { glyph: string; tag: string; title: string; href: string; cta: string }> = {
  sky: { glyph: "☽", tag: "Almanac", title: "Today's Sky", href: "/almanac", cta: "Open almanac" },
  chart: { glyph: "☉", tag: "Your Chart", title: "Birth Chart", href: "/you", cta: "View chart" },
  tarot: { glyph: "✧", tag: "Daily Draw", title: "Today's Card", href: "/tarot", cta: "Draw more" },
  ritual: { glyph: "☾", tag: "Ritual", title: "Tonight's Ritual", href: "/learn", cta: "Open rituals" },
  journal: { glyph: "✎", tag: "Journal", title: "Today's Prompt", href: "/journal", cta: "Write entry" },
  numbers: { glyph: "✡", tag: "Numerology", title: "Personal Day", href: "/numerology", cta: "Learn more" },
};


/** A line on each personal-day number (1–9) — the tone of the day, not a forecast. */
const PERSONAL_DAY_NOTE: Record<number, string> = {
  1: "A day for beginnings. Start the thing, take the first step, decide for yourself.",
  2: "A day for patience and partnership. Listen more than you push.",
  3: "A day for expression. Say it, make it, share it with someone.",
  4: "A day for steady work. Small, solid steps on something that lasts.",
  5: "A day for change and movement. Leave room for the unexpected.",
  6: "A day for care — home, family, the people who lean on you, and yourself.",
  7: "A reflective, inward day. Step back before you decide.",
  8: "A day for follow-through. Handle the practical, own your decisions.",
  9: "A day for endings and letting go. Clear something out to make room.",
};

const loadingText = (text: string): BodyPart[] => [{ kind: "text", text }];

function BodyNode({ parts }: { parts: BodyPart[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {parts.map((p, i) => {
        switch (p.kind) {
          case "text":
            return <p key={i} style={{ fontSize: 14, lineHeight: 1.6, color: "var(--fg2)", margin: 0 }}>{p.text}</p>;
          case "chips":
            return (
              <div key={i} style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {p.chips.map((c, j) => <span key={j} style={{ fontFamily: "var(--font-ui)", fontSize: 12, fontWeight: 600, padding: "5px 10px", borderRadius: 8, background: "var(--soft)", border: "1px solid var(--hair)", color: "var(--muted)" }}>{c}</span>)}
              </div>
            );
          case "rows":
            return (
              <div key={i} style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {p.rows.map((r, j) => (
                  <div key={j} style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--font-ui)", fontSize: 13.5, borderBottom: "0.5px solid var(--line)", paddingBottom: 6 }}>
                    <span style={{ color: "var(--muted)" }}>{r[0]}</span><span style={{ color: "var(--fg)", fontWeight: 600 }}>{r[1]}</span>
                  </div>
                ))}
              </div>
            );
          case "card":
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <img src={p.src} alt={p.name} style={{ height: 92, borderRadius: 7, border: "1px solid rgba(201,169,97,0.3)", boxShadow: "0 8px 20px rgba(0,0,0,0.45)" }} />
                <div>
                  <p style={{ fontFamily: "var(--deco)", fontSize: 20, fontWeight: 600, color: "var(--fg)", margin: "0 0 3px" }}>{p.name}</p>
                  <p style={{ fontFamily: "var(--font-ui)", fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--brass)", margin: 0 }}>{p.kw}</p>
                </div>
              </div>
            );
          case "quote":
            return <p key={i} style={{ fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 16, lineHeight: 1.45, color: "var(--fg)", margin: 0 }}>“{p.quote}”</p>;
          case "big":
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 2 }}>
                <span style={{ fontFamily: "var(--deco)", fontSize: 40, fontWeight: 600, color: "var(--brass)", lineHeight: 1 }}>{p.big}</span>
                <span style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--muted)" }}>of a 9-day cycle</span>
              </div>
            );
          case "tag2":
            return <span key={i} style={{ alignSelf: "flex-start", fontFamily: "var(--font-ui)", fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", padding: "5px 11px", borderRadius: 999, background: "color-mix(in srgb, var(--go) 14%, transparent)", color: "var(--go)" }}>{p.tag2}</span>;
        }
      })}
    </div>
  );
}

function bannerStars(seed: number, n = 18): React.CSSProperties[] {
  let s = seed;
  const rand = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return Array.from({ length: n }, () => ({
    position: "absolute", left: `${(rand() * 100).toFixed(1)}%`, top: `${(rand() * 100).toFixed(1)}%`,
    width: `${(rand() * 1.5 + 0.5).toFixed(1)}px`, height: `${(rand() * 1.5 + 0.5).toFixed(1)}px`,
    borderRadius: "50%", background: "#e8dfc4", opacity: Number((rand() * 0.5 + 0.2).toFixed(2)),
    animation: `mp-tw ${(rand() * 3 + 2).toFixed(1)}s ease-in-out infinite`,
  }));
}

export default function WebToday() {
  const { loading: planLoading, hasAccess } = useTier();
  const fullDraws = !planLoading && hasAccess("unlimited_pulls");
  const { theme, toggle } = useWebTheme();

  const [order, setOrder] = useState<Key[]>(DEFAULT);
  const [dragKey, setDragKey] = useState<Key | null>(null);
  const [overKey, setOverKey] = useState<Key | null>(null);
  const [dateLabel, setDateLabel] = useState("");
  const [greeting, setGreeting] = useState("hello");

  useEffect(() => {
    try {
      const o = JSON.parse(localStorage.getItem("mapped:web-daily") || "null");
      if (Array.isArray(o) && o.length === 6) setOrder(o);
    } catch { /* ignore */ }
    const now = new Date();
    setDateLabel(now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }));
    setGreeting(greetingFor(now).toLowerCase());
  }, []);

  const save = (o: Key[]) => { try { localStorage.setItem("mapped:web-daily", JSON.stringify(o)); } catch { /* ignore */ } };
  // Keyboard and single-click way to rearrange, beside dragging: the ⠿ handle
  // is a button. Arrow keys move a card one place; a click moves it one place
  // later (from the last place it wraps to the first).
  const moveBy = (key: Key, delta: number, wrap = false) => {
    setOrder((prev) => {
      const from = prev.indexOf(key);
      let to = from + delta;
      if (wrap) to = (to + prev.length) % prev.length;
      if (from === -1 || to < 0 || to >= prev.length || to === from) return prev;
      const next = prev.slice();
      next.splice(to, 0, next.splice(from, 1)[0]);
      save(next);
      return next;
    });
  };
  const reorderTo = (target: Key) => {
    setOrder((prev) => {
      if (!dragKey || dragKey === target) return prev;
      const next = prev.slice();
      const from = next.indexOf(dragKey), to = next.indexOf(target);
      if (from === -1 || to === -1 || from === to) return prev;
      next.splice(to, 0, next.splice(from, 1)[0]);
      return next;
    });
    setOverKey(target);
  };
  const resetDash = () => { setOrder(DEFAULT.slice()); setDragKey(null); setOverKey(null); save(DEFAULT.slice()); };
  const stars = useMemo(() => bannerStars(48221), []);

  // Live sky, the saved chart, and the journal — each with its own loading state.
  const sky = useLiveSky();
  const dailyPrompt = journalPrompt(sky);
  const chart = useSavedChart();
  const journal = useJournalEntries();

  // Same name rule and same horoscope as mobile Home: the account's chosen
  // name (else the chart's), first name only, and the shared daily reading.
  const firstName = chart.status === "loading" ? null : chart.firstName;
  const { horoscope, status: horoscopeStatus, upgrading: horoscopeUpgrading } = useDailyHoroscope({
    enabled: chart.status === "ready",
    userId: chart.status === "loading" ? null : chart.userId,
    userName: firstName,
  });

  // Personal day from the saved chart's birth date (same calculation as the
  // Numerology page). null while loading or when there is no birth date.
  const personalDay = useMemo(() => {
    if (chart.status !== "ready" || !chart.birthDate) return null;
    try {
      return computeNumerology(chart.chartName, chart.birthDate)?.personalDay ?? null;
    } catch {
      return null;
    }
  }, [chart]);

  // Real daily tarot card — per (account, day) via the salted seed, replacing
  // the hardcoded sample ("The Star" for everyone).
  const [dailyCard, setDailyCard] = useState<{ src: string; name: string; kw: string } | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const salt = await getCardSalt().catch(() => 0);
      if (cancelled) return;
      const card = ALL_CARDS[mixDailySeed(new Date(), salt) % ALL_CARDS.length];
      setDailyCard({
        src: getCardImagePath(card.id) || CARD_BACK_IMAGE,
        name: card.name,
        kw: card.uprightKeywords.slice(0, 2).join(" · ").toLowerCase(),
      });
    })();
    return () => { cancelled = true; };
  }, []);
  const bannerEyebrow = sky ? `${sky.moonLabel} · ${sky.illumination}% · Moon in ${sky.moonSign}` : "Today's sky";
  const bannerTitle = sky ? `The Moon in ${sky.moonSign}` : "Reading the sky…";
  const bannerBody = sky
    ? `${sky.moonSignTheme}${sky.vocStart ? ` Void of course after ${sky.vocStart} — let new plans settle until tomorrow.` : ""}`
    : "";
  const bannerMoon = sky?.moonImg ?? null;

  // Card bodies, built from live data only.
  const liveBody = (key: Key): BodyPart[] => {
    switch (key) {
      case "sky":
        if (!sky) return loadingText("Reading today's sky…");
        return [
          { kind: "text", text: `${sky.moonLabel} in ${sky.moonSign}, ${sky.illumination}% lit. ${sky.moonSignTheme}` },
          { kind: "chips", chips: [`Sunrise ${sky.sunrise}`, `Sunset ${sky.sunset}`, ...(sky.vocStart ? [`V/C ${sky.vocStart}`] : [])] },
        ];
      case "chart": {
        if (chart.status === "loading") return loadingText("Loading your chart…");
        if (chart.status === "none") return loadingText("No birth chart saved yet. Add your birth details to see your placements here.");
        const bt = chart.bigThree;
        if (!bt) return loadingText("Your chart is saved — open it to see your placements.");
        return [
          { kind: "text", text: bt.rising ? "Your core placements" : "Add a birth time to see your rising sign." },
          { kind: "rows", rows: [["Sun", bt.sun], ["Moon", bt.moon], ["Rising", bt.rising || "Time needed"]] },
        ];
      }
      case "tarot":
        if (!fullDraws) return loadingText("Choose a deck to draw your daily card or revisit today’s reading.");
        if (!dailyCard) return loadingText("Drawing today's card…");
        return [{ kind: "card", src: dailyCard.src, name: dailyCard.name, kw: dailyCard.kw }];
      case "ritual":
        return [
          { kind: "text", text: sky
            ? `A few quiet minutes for tonight's Moon in ${sky.moonSign}. Set one thing down before the day ends.`
            : "A few quiet minutes before the day ends. Set one thing down." },
          { kind: "tag2", tag2: "a few minutes" },
        ];
      case "journal":
        return [
          { kind: "quote", quote: dailyPrompt },
          ...(journal.daysThisMonth > 0 ? [{ kind: "tag2" as const, tag2: `${journal.daysThisMonth} ${journal.daysThisMonth === 1 ? "day" : "days"} written this month` }] : []),
        ];
      case "numbers":
        if (chart.status === "loading") return loadingText("Working out today's number…");
        if (personalDay == null) return loadingText("Add your birth date to see your personal day number.");
        return [
          { kind: "text", text: PERSONAL_DAY_NOTE[personalDay] ?? "" },
          { kind: "big", big: String(personalDay) },
        ];
    }
  };
  const cardTitle = (key: Key) => (key === "numbers" && personalDay != null ? `Personal Day ${personalDay}` : W[key].title);
  // No chart yet: the chart card's link goes where one gets made.
  const cardLink = (key: Key) => (key === "chart" && chart.status === "none"
    ? { href: "/chart/new", cta: "Create your chart" }
    : { href: W[key].href, cta: key === "tarot" && !fullDraws ? "Open daily card" : W[key].cta });

  return (
    <WebShell current="today" theme={theme} onToggleTheme={toggle} footerTagline="Your day, arranged the way you read it.">
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "44px 32px 20px" }}>
        {/* greeting */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 20, flexWrap: "wrap", marginBottom: 26 }}>
          <div>
            {/* Le Jour Script is for a person's name only, so the greeting is the
                headline serif and just the name is in script. */}
            <p style={{ fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 25, color: "var(--brass)", margin: "0 0 2px" }}>{greeting}{chart.status !== "loading" && chart.firstName ? <>, <span style={{ fontFamily: "var(--script)", fontStyle: "normal", fontSize: 32 }}>{chart.firstName}</span></> : ""}</p>
            <h1 style={{ fontFamily: "var(--deco)", fontWeight: 400, fontSize: 44, lineHeight: 1, margin: 0, color: "var(--fg)" }}>{dateLabel || " "}</h1>
            {/* Trial days left, or the plain end-of-trial state. */}
            <TrialNote className="mt-2" />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontFamily: "var(--font-ui)", fontSize: 13.5, color: "var(--muted)", display: "flex", alignItems: "center", gap: 8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01" /></svg>
              drag any card to rearrange your view
            </span>
            <button onClick={resetDash} style={{ fontFamily: "var(--wbody)", fontSize: 13.5, fontWeight: 600, padding: "9px 17px", borderRadius: 999, cursor: "pointer", background: "var(--soft)", border: "1px solid var(--hair)", color: "var(--fg)" }}>Reset layout</button>
          </div>
        </div>

        {/* happy birthday (only on their birthday, closable) */}
        <BirthdayBanner web />

        {/* today's sky banner */}
        <div className="mp-night" style={{ position: "relative", overflow: "hidden", borderRadius: 22, border: "1px solid var(--hair)", background: "radial-gradient(120% 100% at 82% 0%, #24304A 0%, #1A1612 62%)", boxShadow: "0 12px 40px var(--shadow)", padding: "26px 30px", display: "flex", alignItems: "center", gap: 24, marginBottom: 22 }}>
          <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>{stars.map((st, i) => <span key={i} style={st} />)}</div>
          <div style={{ position: "relative", width: 92, height: 92, flex: "0 0 auto" }}>
            <div style={{ position: "absolute", inset: -10, borderRadius: "50%", background: "radial-gradient(circle, rgba(232,223,196,0.28), transparent 66%)" }} />
            {/* No image until the real phase is known — not a guessed one. */}
            {bannerMoon && <img src={bannerMoon} alt={sky?.moonLabel ?? "Moon"} style={{ position: "relative", width: 92, height: 92, objectFit: "contain", filter: "drop-shadow(0 8px 20px rgba(0,0,0,0.5))", animation: "mp-floaty 8s ease-in-out infinite" }} />}
          </div>
          <div style={{ position: "relative", flex: 1, minWidth: 0 }}>
            <p style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, letterSpacing: "0.18em", textTransform: "uppercase", fontWeight: 700, color: "#d8c285", margin: "0 0 5px" }}>{bannerEyebrow}</p>
            <p style={{ fontFamily: "var(--deco)", fontSize: 22, fontWeight: 500, color: "#f3ecd8", margin: "0 0 4px" }}>{bannerTitle}</p>
            <p style={{ fontSize: 14.5, lineHeight: 1.55, color: "#cdc1a8", margin: 0, maxWidth: 640 }}>{bannerBody}</p>
          </div>
          <Link href="/almanac" style={{ position: "relative", flex: "0 0 auto", fontSize: 14, fontWeight: 700, padding: "11px 20px", borderRadius: 999, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)", color: "#f3ecd8" }}>Full almanac →</Link>
        </div>

        {/* your horoscope — the same reading mobile Home shows */}
        {chart.status === "ready" && (
          <section aria-label="Your horoscope" style={{ borderRadius: 22, border: "1px solid var(--hair)", background: "var(--card)", padding: "24px 30px", marginBottom: 22 }}>
            <p style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, letterSpacing: "0.18em", textTransform: "uppercase", fontWeight: 700, color: "var(--brass)", margin: "0 0 8px" }}>Your horoscope today</p>
            {horoscope && horoscopeStatus === "done" ? (
              <>
                <p style={{ fontFamily: "var(--deco)", fontSize: 22, fontWeight: 500, color: "var(--fg)", margin: "0 0 8px" }}>{horoscope.headline}</p>
                <p style={{ fontSize: 14.5, lineHeight: 1.65, color: "var(--fg2)", margin: 0, maxWidth: 820 }}>{horoscope.horoscope}</p>
                {horoscope.vibes?.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
                    {horoscope.vibes.map((v, i) => <span key={i} style={{ fontFamily: "var(--font-ui)", fontSize: 12, fontWeight: 600, padding: "5px 10px", borderRadius: 8, background: "var(--soft)", border: "1px solid var(--hair)", color: "var(--muted)" }}>{v}</span>)}
                  </div>
                )}
                {horoscopeUpgrading && <p style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, color: "var(--faint)", margin: "10px 0 0" }}>Personalizing your reading…</p>}
              </>
            ) : (
              <p style={{ fontSize: 14.5, color: "var(--muted)", margin: 0 }}>Reading today&apos;s sky for you…</p>
            )}
          </section>
        )}

        {/* widget grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 18, paddingBottom: 10 }}>
          {order.map((key) => {
            const w = W[key];
            const cls = `mp-widget${dragKey === key ? " dragging" : ""}${overKey === key && dragKey !== key ? " over" : ""}`;
            return (
              <div
                key={key}
                draggable
                onDragStart={(e) => { try { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", key); } catch { /* */ } setDragKey(key); }}
                onDragEnter={(e) => { e.preventDefault(); if (dragKey && dragKey !== key) reorderTo(key); }}
                onDragOver={(e) => { e.preventDefault(); try { e.dataTransfer.dropEffect = "move"; } catch { /* */ } setOverKey(key); }}
                onDrop={(e) => { e.preventDefault(); reorderTo(key); setDragKey(null); setOverKey(null); setOrder((o) => { save(o); return o; }); }}
                onDragEnd={() => { setDragKey(null); setOverKey(null); setOrder((o) => { save(o); return o; }); }}
                className={cls}
                style={{ borderRadius: 18, padding: "22px 22px 20px", background: "var(--card)", border: "1px solid var(--hair)", boxShadow: "0 5px 18px var(--shadow)", userSelect: "none", display: "flex", flexDirection: "column", minHeight: 210, cursor: "grab" }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 14 }}>
                  <span style={{ width: 40, height: 40, flex: "0 0 auto", borderRadius: 11, background: "color-mix(in srgb, var(--brass) 15%, transparent)", border: "1px solid var(--hair)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--brass)", fontSize: 19 }}>{w.glyph + VS}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700, color: "var(--brass)", margin: "0 0 2px" }}>{w.tag}</p>
                    <p style={{ fontFamily: "var(--deco)", fontSize: 19, fontWeight: 600, color: "var(--fg)", margin: 0, lineHeight: 1.1 }}>{cardTitle(key)}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Move ${cardTitle(key)}. Arrow keys move it; a click moves it one place later.`}
                    onClick={() => moveBy(key, 1, true)}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); moveBy(key, -1); }
                      else if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); moveBy(key, 1); }
                    }}
                    style={{ color: "var(--faint)", fontSize: 17, lineHeight: 1, background: "none", border: "none", padding: 4, margin: -4, cursor: "pointer", fontFamily: "inherit" }}
                  >⠿</button>
                </div>
                <BodyNode parts={liveBody(key)} />
                <Link href={cardLink(key).href} style={{ marginTop: "auto", paddingTop: 14, fontFamily: "var(--font-ui)", fontSize: 13.5, fontWeight: 700, color: "var(--brass)" }}>{cardLink(key).cta} →</Link>
              </div>
            );
          })}
        </div>
      </div>
    </WebShell>
  );
}
