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

/**
 * One card of the overview. On a phone the picture sits at the right of the
 * text. On a laptop a `wide` card puts the picture on the left, and a narrow
 * one (two to a row) puts it on top.
 */
function Section({ kicker, title, body, img, wide = false, tall = false, center = false, numeral, children }: { kicker: string; title: string; body: string; img?: string | null; wide?: boolean; tall?: boolean; center?: boolean; numeral?: string; children?: React.ReactNode }) {
  return (
    <section
      className={`rounded-2xl px-5 py-5 mt-3 lg:mt-0 lg:px-6 lg:py-6 flex flex-row-reverse items-start gap-4 ${wide ? "lg:flex-row lg:items-center lg:gap-6" : "lg:flex-col lg:gap-3"}`}
      style={{ backgroundColor: "var(--r-card)", border: "1px solid var(--r-border)" }}
    >
      {numeral && (
        <p aria-hidden="true" className={`shrink-0 leading-none text-[64px] lg:text-[112px] ${center ? "lg:self-center" : ""}`} style={{ fontFamily: "var(--font-serif)", color: "var(--r-accent)", fontWeight: 400 }}>{numeral}</p>
      )}
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" className={`shrink-0 object-contain ${center ? "lg:self-center" : ""} ${tall ? "w-[60px] h-[104px] lg:w-[88px] lg:h-[152px] rounded-md" : `w-[56px] h-[56px] ${wide ? "lg:w-[108px] lg:h-[108px]" : "lg:w-[88px] lg:h-[88px]"}`}`} />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[9.5px] tracking-[0.2em] uppercase font-bold" style={{ fontFamily: "var(--font-ui)", color: "var(--r-muted)" }}>{kicker}</p>
        <h3 className="text-[24px] lg:text-[30px] leading-[1.1] mt-1" style={{ fontFamily: "var(--font-serif)", color: "var(--r-fg)", fontWeight: 400 }}>{title}</h3>
        <p className="text-[14px] lg:text-[14.5px] leading-relaxed mt-2" style={{ color: "var(--r-muted)" }}>{body}</p>
        {children}
      </div>
    </section>
  );
}


interface Extras {
  card: { name: string; meaning: string; img: string | null } | null;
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
    Promise.all([import("@/lib/tarot"), import("@/lib/ritualCatalog"), import("@/lib/journal")])
      .then(([tarot, rituals, journal]) => {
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
          card: c ? { name: c.name, meaning: c.uprightMeaning, img: tarot.getCardImagePath(c.id) } : null,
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

/** The night panel's middle on a laptop: the year's main symbols in one list. */
function YearAtAGlance({ r, card }: { r: Reading; card: string | null }) {
  const rows: { label: string; value: string; art?: string | null; numeral?: string }[] = [];
  if (r.planet) rows.push({ label: "Planet in charge", value: r.planet.name, art: r.planet.art });
  rows.push({ label: "Number for the year", value: r.personalYear.title.replace(/^A year for /, ""), numeral: String(r.personalYear.number) });
  if (card) rows.push({ label: "Tarot card", value: card, art: `/tarot/classic/major-${r.yearCard}.webp` });
  rows.push({ label: "Chinese year", value: `Year of the ${r.animals.birthday}`, art: r.animals.birthdayArt });
  rows.push({ label: "This birthday's moon", value: r.moons.birthday.name[0].toUpperCase() + r.moons.birthday.name.slice(1), art: `/moons/${r.moons.birthday.image}.webp` });
  return (
    <div className="relative hidden lg:block mt-8">
      <Eyebrow>Your year at a glance</Eyebrow>
      <ul className="mt-3">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center gap-3 py-2.5" style={{ borderTop: "1px solid rgba(201,169,97,0.22)" }}>
            <span className="w-9 h-9 shrink-0 flex items-center justify-center">
              {row.art
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={row.art} alt="" width={36} height={36} style={{ width: 36, height: 36, objectFit: "contain", transform: row.art.includes("waning-crescent") ? "scaleX(-1)" : undefined }} />
                : <span className="text-[28px] leading-none" style={{ fontFamily: "var(--font-serif)", color: brass }}>{row.numeral}</span>}
            </span>
            <span className="min-w-0 flex-1 text-[12px] tracking-[0.08em] uppercase font-semibold" style={{ fontFamily: "var(--font-ui)", color: creamSoft }}>{row.label}</span>
            <span className="text-[17px] text-right" style={{ fontFamily: "var(--font-serif)", color: cream }}>{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The closing question, with a button that opens the journal with it as the prompt. */
function Question({ r, night = false }: { r: Reading; night?: boolean }) {
  const href = `/journal?prompt=${encodeURIComponent(r.question)}&context=${encodeURIComponent("birthday reading")}`;
  return (
    <div className={night ? "" : "text-center"}>
      <p className="text-[10px] tracking-[0.2em] uppercase font-bold" style={{ fontFamily: "var(--font-ui)", color: night ? goldSoft : "var(--r-accent)" }}>One question to carry</p>
      <p className={`italic mt-2 leading-[1.2] ${night ? "text-[30px]" : "text-[26px]"}`} style={{ fontFamily: "var(--font-serif)", color: night ? cream : "var(--r-fg)" }}>{r.question}</p>
      <Link
        href={href}
        className="inline-flex items-center gap-2 mt-4 rounded-full px-5 py-2.5 text-[13px] font-semibold active:scale-[0.97] transition-transform"
        style={night
          ? { fontFamily: "var(--font-ui)", color: cream, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(201,169,97,0.45)" }
          : { fontFamily: "var(--font-ui)", color: "var(--r-accent)", border: "1px solid var(--r-accent)" }}
      >
        Write about it in your journal <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

/**
 * The overview. On a phone it is one column. On a laptop it splits: the night
 * panel (greeting, solar return time, this birthday's moon and the question)
 * stays on the left while the cards scroll on the right.
 */
function Overview({ r, onClose }: { r: Reading; onClose: () => void }) {
  const stars = useStars(1112, 44);
  const extras = useExtras(r);
  const animal = r.animalRelations;
  const lookBody = lookBackBody(r, extras.look);
  return (
    <div className="w-full max-w-[640px] lg:max-w-[1240px] mx-auto px-5 lg:px-8 pt-3 pb-16">
      <div className="flex items-center justify-between">
        <span className="w-11" />
        <Eyebrow color="var(--r-accent)">Your birthday reading</Eyebrow>
        <CloseX onClick={onClose} label="Close your birthday reading" color="var(--r-fg)" />
      </div>

      <div className="lg:grid lg:gap-7 lg:items-start lg:mt-2" style={{ gridTemplateColumns: "minmax(340px, 420px) minmax(0, 1fr)" }}>
        <header
          className="mp-night relative overflow-hidden rounded-2xl mt-2 lg:mt-0 px-5 py-6 lg:px-9 lg:py-10 lg:sticky lg:top-4 lg:flex lg:flex-col lg:justify-between lg:h-[calc(100dvh-88px)] lg:min-h-[520px] lg:overflow-y-auto"
          style={{ background: night, border: "1px solid rgba(201,169,97,0.35)" }}
        >
          <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>{stars.map((st, i) => <span key={i} style={st} />)}</div>
          <div className="relative">
            <Eyebrow>✦ Your {ordinal(r.age)} birthday ✦</Eyebrow>
            <h2 className="mt-2 leading-[1.15] text-[36px] lg:text-[48px]" style={{ fontFamily: "var(--font-script)", color: brass, fontWeight: 400 }}>
              {r.firstName ? `Happy birthday, ${r.firstName}.` : "Happy birthday."}
            </h2>
            <p className="text-[13.5px] lg:text-[15.5px] leading-[1.6] mt-3" style={{ color: creamSoft }}>{returnLine(r)}</p>

          </div>
          <YearAtAGlance r={r} card={extras.card?.name ?? null} />
          <div className="relative hidden lg:block mt-8 pt-6" style={{ borderTop: "1px solid rgba(201,169,97,0.35)" }}>
            <Question r={r} night />
          </div>
        </header>

        <div className="lg:flex lg:flex-col lg:gap-4">
          {(r.feel || r.heart) && (
            <div className="lg:grid lg:grid-cols-2 lg:gap-4">
              {r.feel && <Section kicker="The feel of the year" title={r.feel.title} body={r.feel.body} img={r.feel.art} />}
              {r.heart && <Section kicker="What your heart needs" title={r.heart.title} body={r.heart.body} img={r.heart.art} />}
            </div>
          )}
          {r.planet && <Section wide kicker="The planet in charge" title={r.planet.name} body={r.planet.body} img={r.planet.art} />}

          <div className="lg:grid lg:grid-cols-2 lg:gap-4">
            <Section
              center
              numeral={String(r.personalYear.number)}
              kicker="Your number for the year"
              title={`Personal year ${r.personalYear.number}`}
              body={`In numerology, each year of your life gets a number from 1 to 9, worked out from your birthday. This year yours is ${r.personalYear.number}: ${r.personalYear.title.toLowerCase()}. ${r.personalYear.body}`}
            />
            {extras.card && (
              <Section
                kicker="Your tarot card for the year"
                title={extras.card.name}
                body={`A tarot tradition adds your birthday to the year's date to choose one card for the year ahead. ${extras.card.meaning}`}
                img={extras.card.img}
                tall
                center
              />
            )}
          </div>

          <section className="rounded-2xl px-4 py-5 mt-3 lg:mt-0 lg:px-6 lg:py-6" style={{ backgroundColor: "var(--r-card)", border: "1px solid var(--r-border)" }}>
            <p className="text-[9.5px] tracking-[0.2em] uppercase font-bold px-1 lg:px-0" style={{ fontFamily: "var(--font-ui)", color: "var(--r-muted)" }}>Then and now</p>
            <div className="lg:flex lg:items-start lg:gap-7 mt-3">
              <div className="lg:w-[420px] lg:shrink-0"><MoonPair r={r} size={84} onCard /></div>
              <p className="text-[14px] lg:text-[15px] leading-relaxed mt-4 lg:mt-1 px-1 lg:px-0" style={{ color: "var(--r-muted)" }}>{r.moons.line}</p>
            </div>
          </section>

          {animal.length > 0 && (
            <Section
              wide
              kicker="Your animal and this year's"
              title={`${r.animals.born} and ${r.animals.birthday}`}
              body={animal.map((a) => a.text).join(" ")}
              img={r.animals.birthdayArt}
            />
          )}

          {r.comingUp && <Section wide kicker="Coming up" title={r.comingUp.title} body={r.comingUp.body} img={r.comingUp.art} />}

          {lookBody && (
            <Section wide kicker="A look back at last year" title="The year you just finished" body={lookBody} img={r.lastYear.lord ? PLANET_ART[r.lastYear.lord] ?? null : null}>
              {extras.look?.near && (
                <blockquote className="mt-3 pl-3 text-[14px] leading-relaxed italic" style={{ borderLeft: "2px solid var(--r-border)", color: "var(--r-fg)", fontFamily: "var(--font-serif)" }}>
                  <span className="not-italic block text-[10px] tracking-[0.14em] uppercase font-bold mb-1" style={{ fontFamily: "var(--font-ui)", color: "var(--r-muted)" }}>You wrote on {longDate(extras.look.near.date)}</span>
                  {extras.look.near.text}
                </blockquote>
              )}
            </Section>
          )}

          {extras.ritual && (
            <Section
              wide
              kicker="A birthday ritual"
              title={extras.ritual.title}
              body={`Write a letter to yourself a year from now, seal it, and open it on your next birthday.${extras.ritual.duration ? ` It takes about ${extras.ritual.duration.replace(/\bmin\b/, "minutes")}.` : ""}${extras.ritual.tools.length ? ` You need ${extras.ritual.tools.join(", ").toLowerCase()}.` : ""}`}
              img={extras.ritual.art}
            >
              <details className="mt-3">
                <summary className="cursor-pointer text-[13px] font-semibold" style={{ fontFamily: "var(--font-ui)", color: "var(--r-accent)" }}>See the steps</summary>
                <ol className="list-decimal pl-5 mt-2 space-y-1.5 text-[14px] leading-relaxed" style={{ color: "var(--r-muted)" }}>
                  {extras.ritual.steps.map((st) => <li key={st}>{st}</li>)}
                </ol>
              </details>
            </Section>
          )}

          <div className="mt-10 lg:hidden"><Question r={r} /></div>
        </div>
      </div>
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
      style={{ ...(web ? WEB_TOKENS : APP_TOKENS), background: "var(--r-bg)", overflowY: mode === "overview" ? "auto" : "hidden" }}
    >
      {web && (
        <div aria-hidden="true" style={{ position: "fixed", inset: 0, pointerEvents: "none", backgroundImage: "var(--felt)", backgroundSize: "340px", opacity: "var(--felt-op)" as unknown as number, mixBlendMode: "soft-light" }} />
      )}
      {mode === "slides"
        ? <Slides r={reading} onDone={() => setMode("overview")} onClose={onClose} />
        : <div className="relative"><Overview r={reading} onClose={onClose} /></div>}
    </div>,
    document.body,
  );
}
