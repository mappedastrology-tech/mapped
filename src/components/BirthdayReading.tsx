"use client";

/**
 * The birthday reading, full screen: a few slides first, then one overview
 * page. The slides play by themselves on someone's birthday; the banner opens
 * the overview directly. See lib/birthdayReading.ts for what each part says.
 */

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "@/components/ThemeProvider";
import { ordinal, PLANET_ART, type BirthdayReading as Reading } from "@/lib/birthdayReading";
import { greetingNameSize } from "@/lib/greeting";

const brass = "#c9a961";
const goldSoft = "#d8c285";
const cream = "#f3ecd8";
const creamSoft = "#cdc1a8";
const night = "radial-gradient(130% 90% at 80% 0%, #24304A 0%, #1A1612 65%)";

function starStyles(seed: number, count: number) {
  let s = seed;
  const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  return Array.from({ length: count }, () => ({
    position: "absolute" as const,
    left: `${(rand() * 100).toFixed(1)}%`,
    top: `${(rand() * 100).toFixed(1)}%`,
    width: rand() > 0.85 ? 2 : 1.4,
    height: rand() > 0.85 ? 2 : 1.4,
    borderRadius: "50%",
    background: cream,
    opacity: 0.6,
    animation: `mp-tw ${(rand() * 3 + 2).toFixed(1)}s ease-in-out infinite`,
  }));
}

function useStars(seed: number, count: number) {
  return useMemo(() => starStyles(seed, count), [seed, count]);
}

function Eyebrow({ children, color = goldSoft }: { children: React.ReactNode; color?: string }) {
  return (
    <p className="text-[10px] tracking-[0.2em] uppercase font-bold" style={{ fontFamily: "var(--font-ui)", color }}>
      {children}
    </p>
  );
}

function CloseX({ onClick, label, color = cream }: { onClick: () => void; label: string; color?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="w-11 h-11 flex items-center justify-center rounded-full active:scale-90 transition-transform">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    </button>
  );
}

function returnLine(r: Reading): string {
  if (!r.returnInstant) return "This is when the Sun gets back to the exact spot it held when you were born. Astrologers call that your solar return, and it starts your new year.";
  const time = r.returnInstant.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const day = r.returnInstant.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  return `Your new year started at ${time} on ${day}, when the Sun got back to the exact spot it held when you were born.`;
}

interface Slide { key: string; render: () => React.ReactNode }

/**
 * The "then and now" pair. Both boxes share one grid and every row has a fixed
 * height (title, moon, moon label, animal, animal label), so the two boxes stay
 * the same width and line up row by row whatever the labels say. `onCard` is
 * for the overview, which sits on the theme's card colour (white in the light
 * theme), so the text takes the card's own colours instead of night cream.
 */
function MoonPair({ r, size, onCard = false }: { r: Reading; size: number; onCard?: boolean }) {
  const head = onCard ? "var(--r-muted)" : creamSoft;
  const label = onCard ? "var(--r-fg)" : cream;
  const animal = Math.round(size * 0.85);
  const labelBox = "w-full flex items-start justify-center text-[12.5px] leading-[1.3] px-1";
  return (
    <div className="grid gap-3 w-full" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)" }}>
      {[
        { head: "When you were born", moon: r.moons.born, animal: r.animals.born, art: r.animals.bornArt },
        { head: "This birthday", moon: r.moons.birthday, animal: r.animals.birthday, art: r.animals.birthdayArt },
      ].map((c) => (
        <div
          key={c.head}
          className="min-w-0 flex flex-col items-center text-center rounded-2xl px-2 pt-3 pb-2"
          style={{
            background: onCard ? "var(--r-inset)" : "rgba(255,255,255,0.04)",
            border: onCard ? "1px solid var(--r-border)" : "1px solid rgba(201,169,97,0.22)",
          }}
        >
          <p className="w-full flex items-end justify-center text-[9.5px] leading-[1.35] tracking-[0.16em] uppercase font-bold px-1" style={{ fontFamily: "var(--font-ui)", color: head, height: "2.7em" }}>{c.head}</p>
          <div className="flex items-center justify-center" style={{ height: size, marginTop: 10 }}>
            {c.moon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/moons/${c.moon.image}.webp`}
                alt=""
                width={size}
                height={size}
                // The waning-crescent painting is lit on the right, the same side as
                // the waxing one; a waning crescent is lit on the left. Mirror it
                // here so "then" and "now" don't look like the same moon.
                style={{ width: size, height: size, objectFit: "contain", transform: c.moon.image === "waning-crescent" ? "scaleX(-1)" : undefined }}
              />
            ) : (
              <p className="text-[12px] leading-[1.35] px-2" style={{ color: head }}>Add a birth time to see this moon.</p>
            )}
          </div>
          <p className={`${labelBox} mt-1.5`} style={{ fontFamily: "var(--font-greeting-line)", color: label, height: "2.6em" }}>
            {c.moon ? c.moon.name[0].toUpperCase() + c.moon.name.slice(1) : ""}
          </p>
          <div className="flex items-center justify-center" style={{ height: animal, marginTop: 4 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.art} alt="" width={animal} height={animal} style={{ width: animal, height: animal, objectFit: "contain" }} />
          </div>
          <p className={`${labelBox} mt-1.5 whitespace-nowrap`} style={{ fontFamily: "var(--font-greeting-line)", color: label, height: "1.4em" }}>Year of the {c.animal}</p>
        </div>
      ))}
    </div>
  );
}


interface Extras {
  card: { name: string; meaning: string; advice: string; img: string | null } | null;
  ritual: { title: string; duration: string; tools: string[]; steps: string[]; art: string } | null;
  look: { count: number; near: { date: string; text: string } | null } | null;
}

const LOOK_BACK_RITUAL = "tier0-letter-to-future";

/** "November 13, 2025" */
function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

/**
 * The overview's heavier extras, loaded only once the overview opens: the
 * tarot year card's meaning, the birthday ritual and last year's journal
 * entries (which live on the device, see lib/journal).
 */
function useExtras(r: Reading): Extras {
  const [extras, setExtras] = useState<Extras>({ card: null, ritual: null, look: null });
  useEffect(() => {
    let alive = true;
    Promise.all([import("@/lib/tarot"), import("@/lib/ritualCatalog"), import("@/lib/journal"), import("@/lib/tarotMeanings")])
      .then(([tarot, rituals, journal, meanings]) => {
        if (!alive) return;
        const c = tarot.getCardById(`major-${r.yearCard}`);
        const rit = rituals.ALL_RITUALS.find((x) => x.id === LOOK_BACK_RITUAL);
        let look: Extras["look"] = null;
        try {
          const { from, to } = r.lastYear;
          const year = journal.getLocalEntries().filter((e) => !e.is_burn && e.date >= from && e.date < to);
          const t0 = new Date(from).getTime();
          const near = year
            .map((e) => ({ e, gap: Math.abs(new Date(e.date).getTime() - t0) }))
            .filter((x) => x.gap <= 14 * 86400000 && (x.e.text || x.e.content || "").trim())
            .sort((a, b) => a.gap - b.gap)[0]?.e;
          let text = near ? (near.text || near.content || "").trim().replace(/\s+/g, " ") : "";
          if (text.length > 220) text = text.slice(0, 220).replace(/\s+\S*$/, "") + "…";
          look = { count: year.length, near: near ? { date: near.date, text } : null };
        } catch { look = null; }
        setExtras({
          card: c ? { name: c.name, meaning: c.uprightMeaning, advice: meanings.tarotMeanings[c.id]?.advice ?? "", img: tarot.getCardImagePath(c.id) } : null,
          ritual: rit ? { title: rit.title, duration: rit.duration ?? "", tools: rit.toolsNeeded ?? [], steps: rit.steps ?? [], art: `/rituals/${rit.id}.webp` } : null,
          look,
        });
      })
      .catch(() => { /* the extras are optional */ });
    return () => { alive = false; };
  }, [r]);
  return extras;
}

function lookBackBody(r: Reading, look: Extras["look"]): string {
  const parts: string[] = [];
  if (r.lastYear.lord) parts.push(`Last year your planet in charge was ${r.lastYear.lord}.`);
  if (look) {
    parts.push(look.count > 0
      ? `You wrote ${look.count} journal ${look.count === 1 ? "entry" : "entries"} between your birthday on ${longDate(r.lastYear.from)} and this one.`
      : `Your journal has no entries from between your birthday on ${longDate(r.lastYear.from)} and this one.`);
  }
  return parts.join(" ");
}

/** The closing question, with a button that opens the journal with it as the prompt. */
function Question({ r, night = false, compact = false }: { r: Reading; night?: boolean; compact?: boolean }) {
  const href = `/journal?prompt=${encodeURIComponent(r.question)}&context=${encodeURIComponent("birthday reading")}`;
  return (
    <div className={night ? "" : "text-center"}>
      {night
        ? <p className="text-[10px] tracking-[0.2em] uppercase font-bold" style={{ fontFamily: "var(--font-ui)", color: goldSoft }}>One question to carry</p>
        : <p className="text-[12px] lg:text-[13px] tracking-[0.06em]" style={{ fontFamily: "var(--font-greeting-line)", color: "var(--r-fg)", opacity: 0.72 }}>one question to carry</p>}
      <p className={`italic mt-2 leading-[1.2] ${compact ? "text-[20px] lg:text-[24px]" : night ? "text-[30px]" : "text-[26px] lg:text-[34px]"}`} style={{ fontFamily: "var(--font-serif)", color: night ? cream : "var(--r-fg)" }}>{r.question}</p>
      <Link
        href={href}
        aria-label="Write about this question in your journal"
        className="inline-flex items-center gap-2 mt-4 rounded-full px-5 py-2.5 text-[13px] font-semibold active:scale-[0.97] transition-transform"
        style={night
          ? { fontFamily: "var(--font-ui)", color: cream, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(201,169,97,0.45)" }
          : { fontFamily: "var(--font-ui)", color: "var(--r-accent)", border: "1px solid var(--r-accent)" }}
      >
        {compact ? "Write about it" : "Write about it in your journal"} <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

/** The new year's start, in one line for the overview's banner. */
function shortReturnLine(r: Reading): string {
  if (!r.returnInstant) return "Today the Sun is back where it was when you were born.";
  const time = r.returnInstant.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const day = r.returnInstant.toLocaleDateString("en-US", { month: "long", day: "numeric" });
  return `Your new year started at ${time} on ${day}.`;
}

/** One picture card of the overview, and what its tap opens. */
interface Tile {
  key: string;
  kicker: string;
  title: string;
  line: string;
  body: string;
  art?: string | null;
  numeral?: string;
  tall?: boolean;
  flip?: boolean;
  more?: React.ReactNode;
}

function TileArt({ t, big = false }: { t: Tile; big?: boolean }) {
  if (t.numeral) {
    return <span className={`leading-none ${big ? "text-[120px]" : "text-[76px] lg:text-[112px]"}`} style={{ fontFamily: "var(--font-serif)", color: "var(--r-accent)" }}>{t.numeral}</span>;
  }
  if (!t.art) return null;
  const size = big
    ? (t.tall ? "w-[96px] h-[166px]" : "w-[150px] h-[150px]")
    : (t.tall ? "w-[50px] h-[86px] lg:w-[76px] lg:h-[130px]" : "w-[84px] h-[84px] lg:w-[128px] lg:h-[128px]");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={t.art} alt="" className={`${size} object-contain ${t.tall ? "rounded-md" : ""}`} style={{ transform: t.flip ? "scaleX(-1)" : undefined }} />
  );
}

/**
 * One part of the reading, set like the Home greeting: the painting on the
 * page itself, a small Georgia label, the name in the greeting's spaced
 * capitals and one short line. Tapping it opens the longer words.
 */
function OpenItem({ t, onOpen }: { t: Tile; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group w-full flex flex-col items-center text-center px-2 active:scale-[0.98] transition-transform">
      <span className="flex items-center justify-center h-[92px] lg:h-[132px]"><TileArt t={t} /></span>
      <span className="block mt-3.5 text-[11.5px] lg:text-[13px] tracking-[0.06em]" style={{ fontFamily: "var(--font-greeting-line)", color: "var(--r-fg)", opacity: 0.72 }}>{t.kicker.toLowerCase()}</span>
      <span className="block mt-1.5 text-[15px] lg:text-[19px] leading-[1.2] tracking-[0.12em] uppercase" style={{ fontFamily: "var(--font-greeting)", color: "var(--r-fg)" }}>{t.title}.</span>
      <span className="block mt-2 text-[13px] lg:text-[14.5px] leading-snug max-w-[30ch]" style={{ color: "var(--r-fg)", opacity: 0.72 }}>{t.line}</span>
      <span className="block mt-2.5 text-[11.5px] lg:text-[13px] tracking-[0.06em]" style={{ fontFamily: "var(--font-greeting-line)", color: "var(--r-accent)" }}>read more ›</span>
    </button>
  );
}

/** Then and now, open on the page: the two moons over the two animals. */
function ThenNowOpen({ r, onOpen }: { r: Reading; onOpen: () => void }) {
  const cols = [
    { head: "When you were born", moon: r.moons.born, animal: r.animals.born, art: r.animals.bornArt },
    { head: "This birthday", moon: r.moons.birthday, animal: r.animals.birthday, art: r.animals.birthdayArt },
  ];
  const line = { fontFamily: "var(--font-greeting-line)", color: "var(--r-fg)", opacity: 0.72 } as React.CSSProperties;
  return (
    <button type="button" onClick={onOpen} className="col-span-2 flex flex-col items-center text-center active:scale-[0.99] transition-transform">
      <span className="text-[11.5px] lg:text-[13px] tracking-[0.06em]" style={line}>then and now</span>
      <span className="grid w-full mt-3" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)" }}>
        {cols.map((c) => (
          <span key={c.head} className="flex flex-col items-center min-w-0">
            <span className="text-[12px] lg:text-[15px] tracking-[0.1em] uppercase" style={{ fontFamily: "var(--font-greeting)", color: "var(--r-fg)" }}>{c.head}</span>
            <span className="flex items-center justify-center h-[74px] lg:h-[96px] mt-3">
              {c.moon
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={`/moons/${c.moon.image}.webp`} alt="" className="w-[74px] h-[74px] lg:w-[96px] lg:h-[96px] object-contain" style={{ transform: c.moon.image === "waning-crescent" ? "scaleX(-1)" : undefined }} />
                : <span className="text-[12px] px-2" style={line}>add a birth time to see this moon</span>}
            </span>
            <span className="mt-1.5 text-[12px] lg:text-[13px]" style={line}>{c.moon ? c.moon.name : ""}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.art} alt="" className="mt-3 w-[60px] h-[60px] lg:w-[76px] lg:h-[76px] object-contain" />
            <span className="mt-1.5 text-[12px] lg:text-[13px] whitespace-nowrap" style={line}>year of the {c.animal.toLowerCase()}</span>
          </span>
        ))}
      </span>
      <span className="block mt-3 text-[13px] lg:text-[14.5px] leading-snug max-w-[44ch]" style={{ color: "var(--r-fg)", opacity: 0.72 }}>{r.moons.short}</span>
    </button>
  );
}

/** The longer words for one card, over the overview. */
function TileDetail({ t, onClose }: { t: Tile; onClose: () => void }) {
  useEffect(() => {
    // Escape closes this card first, not the whole reading.
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[5] flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-label={t.title}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0" style={{ background: "rgba(10,8,6,0.55)" }} />
      <div
        className="relative w-full sm:max-w-[520px] max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl px-6 pt-4 pb-8 sm:px-8"
        style={{ backgroundColor: "var(--r-card)", border: "1px solid var(--r-border)" }}
      >
        <div className="flex justify-end -mr-3"><CloseX onClick={onClose} label="Close" color="var(--r-fg)" /></div>
        <div className="flex flex-col items-center text-center">
          <TileArt t={t} big />
          <p className="mt-4 text-[10px] tracking-[0.2em] uppercase font-bold" style={{ fontFamily: "var(--font-ui)", color: "var(--r-muted)" }}>{t.kicker}</p>
          <h3 className="mt-1 text-[32px] leading-[1.1]" style={{ fontFamily: "var(--font-serif)", color: "var(--r-fg)", fontWeight: 400 }}>{t.title}</h3>
        </div>
        <p className="mt-4 text-[15px] leading-relaxed" style={{ color: "var(--r-muted)" }}>{t.body}</p>
        {t.more}
      </div>
    </div>
  );
}

/**
 * The overview: a banner with the greeting, then picture cards. Each card
 * shows one short line; tapping it opens the longer words. Four cards to a
 * row on a laptop, two on a phone.
 */
function Overview({ r, onClose }: { r: Reading; onClose: () => void }) {
  const extras = useExtras(r);
  const [open, setOpen] = useState<string | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const lookBody = lookBackBody(r, extras.look);

  const tiles: Tile[] = [];
  if (r.feel) tiles.push({ key: "feel", kicker: "The feel of the year", title: r.feel.title, line: r.feel.line, body: r.feel.body, art: r.feel.art });
  if (r.heart) tiles.push({ key: "heart", kicker: "What your heart needs", title: r.heart.title, line: r.heart.line, body: r.heart.body, art: r.heart.art });
  if (r.planet) tiles.push({ key: "planet", kicker: "Your planet this year", title: r.planet.name, line: r.planet.line, body: r.planet.body, art: r.planet.art });
  tiles.push({
    key: "number",
    kicker: "Your number this year",
    title: `Personal year ${r.personalYear.number}`,
    line: r.personalYear.line,
    numeral: String(r.personalYear.number),
    body: `In numerology, each year of your life gets a number from 1 to 9, worked out from your birthday. This year yours is ${r.personalYear.number}: ${r.personalYear.title.toLowerCase()}. ${r.personalYear.body}`,
  });
  if (extras.card) tiles.push({
    key: "tarot", kicker: "Your tarot card", title: extras.card.name, line: extras.card.advice, art: extras.card.img, tall: true,
    body: `A tarot tradition adds your birthday to the year's date to choose one card for the year ahead. ${extras.card.meaning}`,
  });
  const after: Tile[] = [];
  if (r.animalRelations.length > 0) after.push({
    key: "animal", kicker: "Your animal and this year's", title: `${r.animals.born} and ${r.animals.birthday}`, line: r.animalLine,
    body: r.animalRelations.map((a) => a.text).join(" "), art: r.animals.birthdayArt,
  });
  if (r.comingUp) after.push({ key: "coming", kicker: "Coming up", title: r.comingUp.title, line: r.comingUp.line, body: r.comingUp.body, art: r.comingUp.art });
  if (lookBody) after.push({
    key: "look",
    kicker: "Looking back",
    title: "Last year",
    line: extras.look && extras.look.count > 0
      ? `You wrote ${extras.look.count} journal ${extras.look.count === 1 ? "entry" : "entries"}.`
      : r.lastYear.lord ? `Your planet was ${r.lastYear.lord === "Sun" || r.lastYear.lord === "Moon" ? `the ${r.lastYear.lord}` : r.lastYear.lord}.` : lookBody,
    body: lookBody,
    art: r.lastYear.lord ? PLANET_ART[r.lastYear.lord] ?? null : null,
    more: extras.look?.near ? (
      <blockquote className="mt-4 pl-3 text-[15px] leading-relaxed italic" style={{ borderLeft: "2px solid var(--r-border)", color: "var(--r-fg)", fontFamily: "var(--font-serif)" }}>
        <span className="not-italic block text-[10px] tracking-[0.14em] uppercase font-bold mb-1" style={{ fontFamily: "var(--font-ui)", color: "var(--r-muted)" }}>You wrote on {longDate(extras.look.near.date)}</span>
        {extras.look.near.text}
      </blockquote>
    ) : undefined,
  });
  if (extras.ritual) after.push({
    key: "ritual",
    kicker: "A birthday ritual",
    title: extras.ritual.title,
    line: "Seal it and open it on your next birthday.",
    art: extras.ritual.art,
    body: `Write a letter to yourself a year from now, seal it, and open it on your next birthday.${extras.ritual.duration ? ` It takes about ${extras.ritual.duration.replace(/\bmin\b/, "minutes")}.` : ""}${extras.ritual.tools.length ? ` You need ${extras.ritual.tools.join(", ").toLowerCase()}.` : ""}`,
    more: extras.ritual.steps.length ? (
      <ol className="list-decimal pl-5 mt-4 space-y-1.5 text-[15px] leading-relaxed" style={{ color: "var(--r-muted)" }}>
        {extras.ritual.steps.map((st) => <li key={st}>{st}</li>)}
      </ol>
    ) : undefined,
  });
  const moonsTile: Tile = {
    key: "moons", kicker: "Your birthday moon", title: "Then and now", line: r.moons.short, body: r.moons.line,
    art: `/moons/${r.moons.birthday.image}.webp`, flip: r.moons.birthday.image === "waning-crescent",
  };
  const all = [...tiles, moonsTile, ...after];
  const shown = all.find((t) => t.key === open) ?? null;

  const tail = after.filter((t) => t.key !== "animal");
  const animalTile = after.find((t) => t.key === "animal");
  const hair = <div aria-hidden="true" className="mx-auto w-[120px] lg:w-[160px] h-px" style={{ background: "var(--r-accent)", opacity: 0.35 }} />;

  return (
    <div className="w-full max-w-[560px] lg:max-w-[1120px] mx-auto px-5 lg:px-8 pt-2 pb-20">
      <div className="flex justify-end -mr-2"><CloseX onClick={onClose} label="Close your birthday reading" color="var(--r-fg)" /></div>

      {/* The Home greeting, for a birthday: the moon, spaced capitals, the name in gold script. */}
      <header className="flex flex-col items-center text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/moons/${r.moons.birthday.image}.webp`}
          alt=""
          className="w-[240px] h-[240px] lg:w-[300px] lg:h-[300px] object-contain -mb-3"
          style={{ transform: r.moons.birthday.image === "waning-crescent" ? "scaleX(-1)" : undefined }}
        />
        <h2 className="flex flex-col items-center">
          <span className="text-[29px] lg:text-[36px] leading-[1.1] tracking-[0.14em] uppercase" style={{ fontFamily: "var(--font-greeting)", fontWeight: 400, color: "var(--r-fg)" }}>Happy birthday.</span>
          {r.firstName && (
            <span className="leading-[1.18] mt-1 max-w-full px-4" style={{ fontFamily: "var(--font-script)", fontWeight: 400, color: "var(--r-accent)", fontSize: greetingNameSize(r.firstName) * 1.2, overflowWrap: "anywhere" }}>{r.firstName}</span>
          )}
        </h2>
        <p className="mt-4 text-[12px] lg:text-[14px] tracking-[0.08em]" style={{ fontFamily: "var(--font-greeting-line)", color: "var(--r-fg)", opacity: 0.72 }}>
          your {ordinal(r.age)} birthday · {shortReturnLine(r).replace(/^Your new year started/, "your new year began").replace(/\.$/, "").toLowerCase()}
        </p>
      </header>

      <div className="mt-9 mb-9 lg:mt-11 lg:mb-12">{hair}</div>

      <div className="grid grid-cols-2 lg:grid-cols-4 grid-flow-row-dense gap-x-2 lg:gap-x-6 gap-y-10 lg:gap-y-14">
        {tiles.map((t) => <OpenItem key={t.key} t={t} onOpen={() => setOpen(t.key)} />)}
        {animalTile && <OpenItem t={animalTile} onOpen={() => setOpen(animalTile.key)} />}
        <ThenNowOpen r={r} onOpen={() => setOpen("moons")} />
      </div>

      {tail.length > 0 && (
        <div className={`grid grid-cols-2 ${tail.length >= 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"} gap-x-2 lg:gap-x-6 gap-y-10 lg:gap-y-14 mt-10 lg:mt-14`}>
          {tail.map((t, i) => (
            <div key={t.key} className={tail.length % 2 === 1 && i === tail.length - 1 ? "col-span-2 lg:col-span-1" : ""}>
              <OpenItem t={t} onOpen={() => setOpen(t.key)} />
            </div>
          ))}
        </div>
      )}

      <div className="mt-12 mb-8 lg:mt-14">{hair}</div>
      <Question r={r} />

      {shown && <TileDetail t={shown} onClose={close} />}
    </div>
  );
}

/** One idea per slide: a label, a big word, and a sentence or two. */
function bigSlide(kicker: string, title: string, body: string, img?: string | null) {
  return (
    <>
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" width={132} height={132} className="mb-5" style={{ width: 132, height: 132, objectFit: "contain" }} />
      )}
      <Eyebrow>{kicker}</Eyebrow>
      <h2 className="mt-3 leading-[1.1]" style={{ fontFamily: "var(--font-serif)", color: cream, fontSize: 36, fontWeight: 400 }}>{title}</h2>
      <p className="text-[15px] leading-[1.6] mt-4 max-w-[30ch]" style={{ color: creamSoft }}>{body}</p>
    </>
  );
}

function Slides({ r, onDone, onClose }: { r: Reading; onDone: () => void; onClose: () => void }) {
  const stars = useStars(2026, 46);
  const slides: Slide[] = useMemo(() => {
    const out: Slide[] = [{
      key: "open",
      render: () => (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/moons/${r.moons.birthday.image}.webp`}
            alt=""
            width={120}
            height={120}
            className="mb-5"
            style={{ width: 120, height: 120, objectFit: "contain", transform: r.moons.birthday.image === "waning-crescent" ? "scaleX(-1)" : undefined }}
          />
          <Eyebrow>Your {ordinal(r.age)} birthday</Eyebrow>
          <h2 className="mt-3 leading-[1.15]" style={{ fontFamily: "var(--font-script)", color: brass, fontSize: 46, fontWeight: 400 }}>
            {r.firstName ? `Happy birthday, ${r.firstName}.` : "Happy birthday."}
          </h2>
          <p className="text-[14px] leading-[1.6] mt-5 max-w-[30ch]" style={{ color: creamSoft }}>{returnLine(r)}</p>
        </>
      ),
    }];
    const { feel, heart, planet } = r;
    if (feel) out.push({ key: "feel", render: () => bigSlide("The feel of the year", feel.title, feel.body, feel.art) });
    if (heart) out.push({ key: "heart", render: () => bigSlide("What your heart needs", heart.title, heart.body, heart.art) });
    if (planet) out.push({ key: "planet", render: () => bigSlide("The planet in charge", planet.name, planet.body, planet.art) });
    out.push({
      key: "moons",
      render: () => (
        <>
          <Eyebrow>Then and now</Eyebrow>
          <div className="mt-5 w-full max-w-[340px]"><MoonPair r={r} size={76} /></div>
          <p className="text-[14px] leading-[1.6] mt-5 max-w-[32ch]" style={{ color: creamSoft }}>{r.moons.line}</p>
        </>
      ),
    });
    out.push({
      key: "question",
      render: () => (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rituals/tier0-letter-to-future.webp" alt="" width={120} height={120} className="mb-5" style={{ width: 120, height: 120, objectFit: "contain" }} />
          <Eyebrow>One question to carry</Eyebrow>
          <p className="mt-4 italic max-w-[22ch]" style={{ fontFamily: "var(--font-serif)", color: cream, fontSize: 32, lineHeight: 1.2 }}>{r.question}</p>
        </>
      ),
    });
    return out;
  }, [r]);

  const [i, setI] = useState(0);
  const last = i === slides.length - 1;
  const next = useCallback(() => { if (last) onDone(); else setI((n) => n + 1); }, [last, onDone]);
  const back = useCallback(() => setI((n) => Math.max(0, n - 1)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back]);

  return (
    <div className="relative w-full h-full max-w-[460px] mx-auto overflow-hidden sm:rounded-[22px] sm:my-6 sm:h-[calc(100%-48px)]" style={{ background: night, border: "1px solid rgba(201,169,97,0.3)" }}>
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>{stars.map((st, k) => <span key={k} style={st} />)}</div>

      {/* progress + close */}
      <div className="relative z-10 flex items-center gap-1.5 px-4 pt-4">
        {slides.map((s, k) => (
          <span key={s.key} className="h-[3px] flex-1 rounded" style={{ background: k <= i ? brass : "rgba(243,236,216,0.2)" }} />
        ))}
      </div>
      <div className="relative z-10 flex items-center justify-between px-2 pt-1">
        <button type="button" onClick={onDone} className="text-[12px] px-3 min-h-[44px]" style={{ fontFamily: "var(--font-ui)", color: creamSoft }}>Skip to overview</button>
        <CloseX onClick={onClose} label="Close your birthday reading" />
      </div>

      {/* tap zones: left third goes back, the rest goes forward */}
      <button type="button" aria-label="Previous" onClick={back} className="absolute left-0 top-24 bottom-28 w-1/3 z-[5]" />
      <button type="button" aria-label="Next" onClick={next} className="absolute right-0 top-24 bottom-28 w-2/3 z-[5]" />

      <div className="relative z-0 flex flex-col items-center justify-center text-center px-7 h-[calc(100%-180px)]" aria-live="polite">
        {slides[i].render()}
      </div>

      <div className="absolute bottom-8 left-0 right-0 z-10 flex justify-center">
        <button
          type="button"
          onClick={next}
          className="text-[13px] font-semibold px-6 min-h-[44px] rounded-full active:scale-95 transition-transform"
          style={{ fontFamily: "var(--font-ui)", color: cream, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(243,236,216,0.25)" }}
        >
          {last ? "See your whole reading" : "Next"}
        </button>
      </div>
    </div>
  );
}

/**
 * The page colours: the same as the screen the reading opens from. On the
 * phone app that's the app's own tokens; on the desktop site it's the web
 * shell's (the .mp-web day/night palette and its paper or felt texture).
 */
const APP_TOKENS = {
  "--r-bg": "var(--background, #14110E)",
  "--r-card": "var(--background-card)",
  "--r-inset": "var(--background-card-hover)",
  "--r-border": "var(--border-card)",
  "--r-fg": "var(--foreground-on-card)",
  "--r-muted": "var(--foreground-on-card-muted)",
  "--r-accent": "var(--brass)",
} as React.CSSProperties;
const WEB_TOKENS = {
  "--r-bg": "var(--bg)",
  "--r-card": "var(--card)",
  "--r-inset": "var(--card2)",
  "--r-border": "var(--hair)",
  "--r-fg": "var(--fg)",
  "--r-muted": "var(--muted)",
  "--r-accent": "var(--brass)",
} as React.CSSProperties;

export default function BirthdayReading({ reading, start, onClose, web = false }: { reading: Reading; start: "slides" | "overview"; onClose: () => void; web?: boolean }) {
  const [mode, setMode] = useState(start);
  const { theme } = useTheme();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  // Portal to <body>: on desktop the page's <main> is its own stacking layer
  // below the sticky top bar, so a fixed overlay inside it slid under the bar
  // and the top of the reading looked cut off.
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Your birthday reading"
      className={`fixed inset-0 z-[100] ${web ? "mp-web" : ""}`}
      data-theme={web ? (theme === "light" ? "day" : "night") : undefined}
      style={{
        ...(web ? WEB_TOKENS : APP_TOKENS),
        // The phone app's own page: cream parchment in light, the dark felt starfield in dark, as behind the Home greeting.
        background: web
          ? "var(--r-bg)"
          : theme === "light"
            ? "var(--r-bg) url('/backgrounds/parchment-bg.webp') center top / cover no-repeat"
            : "var(--r-bg) url('/backgrounds/dark-felt.webp') 0 0 / 512px repeat",
        overflowY: mode === "overview" ? "auto" : "hidden",
      }}
    >
      {/* The paper or felt texture sits behind the cards, so the paintings keep their own colours. */}
      {web && (
        <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", backgroundImage: "var(--felt)", backgroundSize: "340px", opacity: "var(--felt-op)" as unknown as number, mixBlendMode: "soft-light" }} />
      )}
      {mode === "slides"
        ? <Slides r={reading} onDone={() => setMode("overview")} onClose={onClose} />
        : <div className="relative z-[1]"><Overview r={reading} onClose={onClose} /></div>}
    </div>,
    document.body,
  );
}
