"use client";

/**
 * The birthday reading, full screen: a few slides first, then one overview
 * page. The slides play by themselves on someone's birthday; the banner opens
 * the overview directly. See lib/birthdayReading.ts for what each part says.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { ordinal, type BirthdayReading as Reading } from "@/lib/birthdayReading";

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
  const head = onCard ? "var(--foreground-on-card-muted)" : creamSoft;
  const label = onCard ? "var(--foreground-on-card)" : cream;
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
            background: onCard ? "var(--background-card-hover)" : "rgba(255,255,255,0.04)",
            border: onCard ? "1px solid var(--border-card)" : "1px solid rgba(201,169,97,0.22)",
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

function Section({ kicker, title, body, img }: { kicker: string; title: string; body: string; img?: string }) {
  return (
    <section className="rounded-2xl px-5 py-5 mt-3" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)" }}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[9px] tracking-[0.2em] uppercase font-bold" style={{ fontFamily: "var(--font-ui)", color: "var(--foreground-on-card-muted)" }}>{kicker}</p>
          <h3 className="text-[18px] mt-1 uppercase" style={{ fontFamily: "var(--font-heading)", color: "var(--foreground-on-card)", fontWeight: 400 }}>{title}</h3>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && <img src={img} alt="" width={48} height={48} style={{ width: 48, height: 48, objectFit: "contain" }} />}
      </div>
      <p className="text-[13.5px] leading-relaxed mt-2" style={{ color: "var(--foreground-on-card-muted)" }}>{body}</p>
    </section>
  );
}

function Overview({ r, onClose }: { r: Reading; onClose: () => void }) {
  const stars = useStars(1112, 30);
  return (
    <div className="w-full max-w-[640px] mx-auto px-5 pt-3 pb-16">
      <div className="flex items-center justify-between">
        <span className="w-11" />
        <Eyebrow color="var(--brass)">Your birthday reading</Eyebrow>
        <CloseX onClick={onClose} label="Close your birthday reading" color="var(--foreground)" />
      </div>

      <header className="mp-night relative overflow-hidden rounded-2xl mt-2" style={{ background: night, border: "1px solid rgba(201,169,97,0.35)", padding: "22px 20px" }}>
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>{stars.map((st, i) => <span key={i} style={st} />)}</div>
        <div className="relative">
          <Eyebrow>✦ Your {ordinal(r.age)} birthday ✦</Eyebrow>
          <h2 className="mt-1.5 leading-[1.15]" style={{ fontFamily: "var(--font-script)", color: brass, fontSize: 36, fontWeight: 400 }}>
            {r.firstName ? `Happy birthday, ${r.firstName}.` : "Happy birthday."}
          </h2>
          <p className="text-[13.5px] leading-[1.55] mt-2" style={{ color: creamSoft }}>{returnLine(r)}</p>
        </div>
      </header>

      {r.feel && <Section kicker="The feel of the year" title={r.feel.title} body={r.feel.body} />}
      {r.heart && <Section kicker="What your heart needs" title={r.heart.title} body={r.heart.body} />}
      {r.planet && <Section kicker="The planet in charge" title={r.planet.name} body={r.planet.body} />}

      <section className="rounded-2xl px-4 py-5 mt-3" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)" }}>
        <p className="text-[9px] tracking-[0.2em] uppercase font-bold px-1" style={{ fontFamily: "var(--font-ui)", color: "var(--foreground-on-card-muted)" }}>Then and now</p>
        <div className="mt-3"><MoonPair r={r} size={84} onCard /></div>
        <p className="text-[13.5px] leading-relaxed mt-4 px-1" style={{ color: "var(--foreground-on-card-muted)" }}>{r.moons.line}</p>
      </section>

      {r.comingUp && <Section kicker="Coming up" title={r.comingUp.title} body={r.comingUp.body} />}

      <div className="text-center mt-8">
        <p className="text-[9px] tracking-[0.2em] uppercase font-bold" style={{ fontFamily: "var(--font-ui)", color: "var(--brass)" }}>One question to carry</p>
        <p className="text-[17px] italic mt-2" style={{ fontFamily: "var(--font-greeting-line)", color: "var(--foreground)" }}>{r.question}</p>
      </div>
    </div>
  );
}

/** One idea per slide: a label, a big word, and a sentence or two. */
function bigSlide(kicker: string, title: string, body: string) {
  return (
    <>
      <Eyebrow>{kicker}</Eyebrow>
      <h2 className="mt-4 uppercase" style={{ fontFamily: "var(--font-heading)", color: cream, fontSize: 30, fontWeight: 400 }}>{title}</h2>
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
          <Eyebrow>Your {ordinal(r.age)} birthday</Eyebrow>
          <h2 className="mt-3 leading-[1.15]" style={{ fontFamily: "var(--font-script)", color: brass, fontSize: 46, fontWeight: 400 }}>
            {r.firstName ? `Happy birthday, ${r.firstName}.` : "Happy birthday."}
          </h2>
          <p className="text-[14px] leading-[1.6] mt-5 max-w-[30ch]" style={{ color: creamSoft }}>{returnLine(r)}</p>
        </>
      ),
    }];
    const { feel, heart, planet } = r;
    if (feel) out.push({ key: "feel", render: () => bigSlide("The feel of the year", feel.title, feel.body) });
    if (heart) out.push({ key: "heart", render: () => bigSlide("What your heart needs", heart.title, heart.body) });
    if (planet) out.push({ key: "planet", render: () => bigSlide("The planet in charge", planet.name, planet.body) });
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
          <Eyebrow>One question to carry</Eyebrow>
          <p className="mt-5 italic max-w-[22ch]" style={{ fontFamily: "var(--font-greeting-line)", color: cream, fontSize: 26, lineHeight: 1.3 }}>{r.question}</p>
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

export default function BirthdayReading({ reading, start, onClose }: { reading: Reading; start: "slides" | "overview"; onClose: () => void }) {
  const [mode, setMode] = useState(start);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Your birthday reading"
      className="fixed inset-0 z-[100]"
      style={{ background: "var(--background, #14110E)", overflowY: mode === "overview" ? "auto" : "hidden" }}
    >
      {mode === "slides"
        ? <Slides r={reading} onDone={() => setMode("overview")} onClose={onClose} />
        : <Overview r={reading} onClose={onClose} />}
    </div>
  );
}
