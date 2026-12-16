"use client";

/**
 * The Chinese zodiac pop-up on the profile: a plain-words rundown of your
 * animal, element and yin/yang, your month and hour animals, and what the
 * current Chinese year means for your sign, all framed as tradition.
 *
 * Bottom sheet on phones, centered card on desktop. Same surfaces and type
 * as the profile's other read sheets.
 */

import { useEffect, useMemo, useRef } from "react";
import { ZODIAC_ART, type ChineseZodiac } from "@/lib/chineseZodiac";
import {
  ANIMAL_GUIDE, ELEMENT_GUIDE, POLARITY_GUIDE, BASICS, CAVEAT,
  INNER_ANIMAL_LINE, SECRET_ANIMAL_LINE, SECRET_ANIMAL_NEEDS_TIME,
  currentZodiacYear, relationsToYear, elementToYear, triangleOf, clashOf, secretFriendOf,
  stemBranchName, formatZodiacDate, LICHUN_NOTE, bornBetweenLichunAndNewYear, daysUntil,
} from "@/lib/chineseZodiacGuide";

export default function ChineseZodiacSheet({ zodiac, unknownTime, onClose, now, birthDate }: {
  zodiac: ChineseZodiac;
  /** "YYYY-MM-DD", to spot births between Lichun and Chinese New Year. */
  birthDate?: string;
  /** Birth time unknown: the hour animal is a placeholder and must not show. */
  unknownTime: boolean;
  onClose: () => void;
  /** For tests and previews; defaults to the real current time. */
  now?: Date;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const guide = ANIMAL_GUIDE[zodiac.animal];
  const year = useMemo(() => currentZodiacYear(now ?? new Date()), [now]);
  const relations = year ? relationsToYear(zodiac.animal, year.animal) : [];
  const allies = triangleOf(zodiac.animal).filter((a) => a !== zodiac.animal);
  const friend = secretFriendOf(zodiac.animal);
  const clash = clashOf(zodiac.animal);
  const nearLichun = birthDate ? bornBetweenLichunAndNewYear(birthDate) : false;
  // Within ~3 months of the next Chinese New Year, say what that year brings too.
  const nextSoon = year && daysUntil(year.next.start, now ?? new Date()) <= 90;
  const nextAnimal = year?.next.yearName.split(" ").pop() as ChineseZodiac["animal"] | undefined;
  const nextRelations = nextSoon && nextAnimal ? relationsToYear(zodiac.animal, nextAnimal) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center" role="dialog" aria-modal="true"
      aria-label={`Your Chinese zodiac: ${zodiac.yearName}`}>
      <button aria-label="Close" onClick={onClose} className="absolute inset-0"
        style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(2px)" }} />
      <div ref={panelRef} tabIndex={-1}
        className="relative w-full max-w-lg max-h-[88vh] overflow-y-auto outline-none rounded-t-[24px] lg:rounded-[24px]"
        style={{ background: "var(--background-elevated)", border: "0.5px solid var(--border-card)", padding: "10px 22px 30px" }}>
        <div className="sticky top-0 flex justify-center pb-3 pt-1 lg:hidden" style={{ background: "var(--background-elevated)" }}>
          <span style={{ width: 42, height: 4, borderRadius: 99, background: "var(--border-card)" }} />
        </div>

        {/* ── Header ── */}
        <div className="flex justify-center mb-1 lg:mt-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ZODIAC_ART[zodiac.animal]} alt="" aria-hidden style={{ width: 140, height: 140, objectFit: "contain" }}
            onError={(e) => { const w = e.currentTarget.parentElement; if (w) w.style.display = "none"; }} />
        </div>
        <p className="text-[9px] font-bold uppercase" style={{ letterSpacing: "0.2em", color: "var(--brass)" }}>Your Chinese zodiac</p>
        <h3 className="mt-1" style={{ fontFamily: "var(--font-heading)", fontSize: 30, fontWeight: 500, lineHeight: 1.1, color: "var(--foreground)" }}>
          {zodiac.yearName}
        </h3>
        <p className="text-[13px] italic mt-1.5" style={{ color: "var(--brass)" }}>
          {`Born in the Year of the ${zodiac.animal} (${stemBranchName(zodiac.zodiacYear)})`}
        </p>
        <p className="text-[13.5px] mt-4" style={{ lineHeight: 1.75, color: "var(--foreground-secondary)" }}>{BASICS}</p>
        <p className="text-[12.5px] mt-2" style={{ lineHeight: 1.6, color: "var(--foreground-muted)" }}>
          {`Your zodiac year began on ${formatZodiacDate(zodiac.newYear)}.`}
        </p>
        {nearLichun && (
          <p className="text-[12.5px] mt-2" style={{ lineHeight: 1.6, color: "var(--foreground-muted)" }}>{LICHUN_NOTE}</p>
        )}

        {/* ── Your animal ── */}
        <Block label={`Your animal: the ${zodiac.animal}`}>
          <Para>{guide.summary}</Para>
          <Para>{guide.symbol}</Para>
          <Para>{guide.strengths}</Para>
          <Para>{guide.watchOuts}</Para>
        </Block>

        {/* ── Element + yin/yang ── */}
        <Block label={`Your element: ${zodiac.element}`}>
          <Para>{ELEMENT_GUIDE[zodiac.element]}</Para>
          <Para>{nativeElementLine(zodiac.animal, guide.nativeElement, zodiac.element)}</Para>
        </Block>
        <Block label={`Your polarity: ${zodiac.polarity}`}>
          <Para>{POLARITY_GUIDE[zodiac.polarity]}</Para>
        </Block>

        {/* ── This year ── */}
        {year && (
          <section className="mt-4" style={{ borderRadius: 16, padding: "15px 16px", background: "var(--plum)", border: "0.5px solid var(--border-card)" }}>
            <p className="text-[9px] font-bold uppercase" style={{ letterSpacing: "0.18em", color: "#c9a961" }}>This year</p>
            <p className="mt-1" style={{ fontFamily: "var(--font-display)", fontWeight: 500, fontSize: 20, lineHeight: 1.2, color: "#f0e6d2" }}>
              {`The Year of the ${year.element} ${year.animal}`}
            </p>
            <p className="text-[12px] mt-1" style={{ color: "rgba(240,230,210,0.6)" }}>
              {`${year.yearName} (${year.chineseName}), ${formatZodiacDate(year.start)} to ${formatZodiacDate(year.end)}`}
            </p>
            <p className="text-[13px] mt-3" style={{ lineHeight: 1.7, color: "rgba(240,230,210,0.8)" }}>{ANIMAL_GUIDE[year.animal].yearTheme}</p>
            <p className="text-[9px] font-bold uppercase mt-4" style={{ letterSpacing: "0.16em", color: "#c9a961" }}>
              {`What it means for a ${zodiac.animal}`}
            </p>
            <ul className="flex flex-col gap-2 mt-2">
              {relations.map((r) => (
                <li key={r.kind} className="flex gap-2.5 text-[13px]" style={{ lineHeight: 1.65, color: "rgba(240,230,210,0.8)" }}>
                  <span aria-hidden className="flex-shrink-0 mt-[7px]" style={{ width: 6, height: 6, borderRadius: 99,
                    background: r.tone === "good" ? "#9db87a" : r.tone === "care" ? "#d08a6a" : "rgba(240,230,210,0.4)" }} />
                  <span>{r.text}</span>
                </li>
              ))}
              <li className="flex gap-2.5 text-[13px]" style={{ lineHeight: 1.65, color: "rgba(240,230,210,0.8)" }}>
                <span aria-hidden className="flex-shrink-0 mt-[7px]" style={{ width: 6, height: 6, borderRadius: 99, background: "rgba(240,230,210,0.4)" }} />
                <span>{elementToYear(zodiac.element, year.element)}</span>
              </li>
            </ul>
            {year.next.yearName && (
              <p className="text-[11.5px] mt-3" style={{ lineHeight: 1.6, color: "rgba(240,230,210,0.55)" }}>
                {`The next year, the ${year.next.yearName}, begins on ${formatZodiacDate(year.next.start)}.`}
              </p>
            )}
            {nextRelations.length > 0 && (
              <>
                <p className="text-[9px] font-bold uppercase mt-4" style={{ letterSpacing: "0.16em", color: "#c9a961" }}>
                  {`Coming up for a ${zodiac.animal}`}
                </p>
                <ul className="flex flex-col gap-2 mt-2">
                  {nextRelations.map((r) => (
                    <li key={r.kind} className="text-[12.5px]" style={{ lineHeight: 1.65, color: "rgba(240,230,210,0.7)" }}>{r.text}</li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}

        {/* ── Matches ── */}
        <Block label="Who you get along with">
          {/* Built as plain strings: JSX text next to {expressions} and HTML
              entities can lose its spaces when compiled ("Dragonis"). */}
          <Para>{matchesLine(allies, friend)}</Para>
          <Para>{clashLine(clash)}</Para>
        </Block>

        {/* ── Inner + secret animals ── */}
        <Block label="Your other two animals">
          <Row label="Inner (month)" value={zodiac.innerAnimal} />
          <Para>{INNER_ANIMAL_LINE}</Para>
          <Row label="Secret (hour)" value={unknownTime ? "Needs a birth time" : zodiac.secretAnimal} />
          <Para>{unknownTime ? SECRET_ANIMAL_NEEDS_TIME : SECRET_ANIMAL_LINE}</Para>
        </Block>

        <p className="text-[11px] mt-4" style={{ lineHeight: 1.6, color: "var(--foreground-faint)" }}>{CAVEAT}</p>

        <button onClick={onClose} className="w-full mt-5 py-3 rounded-full text-[14px] font-bold"
          style={{ backgroundColor: "var(--brass)", color: "var(--btn-ink)" }}>
          Close
        </button>
      </div>
    </div>
  );
}

export function nativeElementLine(animal: string, native: string, yearElement: string): string {
  return native === yearElement
    ? `The ${animal} also has a fixed element of its own, ${native}, the same as your birth year's, so tradition reads ${native} as especially strong in your sign.`
    : `The ${animal} also has a fixed element of its own, ${native}, which never changes. Your ${yearElement} comes from your birth year, and it is the one in your sign's name.`;
}

export function matchesLine(allies: string[], friend: string): string {
  return `In tradition your closest allies are the ${allies[0]} and the ${allies[1]}, because the three of you share a friendly triangle on the zodiac wheel. The ${friend} is your \u201Csecret friend\u201D, another pairing tradition treats as a good fit.`;
}

export function clashLine(clash: string): string {
  return `The ${clash} sits directly opposite you on the wheel, which tradition calls a clash. That is read as friction, not a ban, and practitioners say a full chart matters far more than two year animals.`;
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="mt-4 flex flex-col gap-2" style={{ borderRadius: 16, padding: "14px 16px", background: "var(--background-card)", border: "0.5px solid var(--border-card)" }}>
      <p className="text-[9px] font-bold uppercase" style={{ letterSpacing: "0.16em", color: "var(--brass)" }}>{label}</p>
      {children}
    </section>
  );
}

function Para({ children }: { children: React.ReactNode }) {
  return <p className="text-[13px]" style={{ lineHeight: 1.7, color: "var(--foreground-secondary)" }}>{children}</p>;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 pt-1">
      <span className="text-[9px] uppercase" style={{ letterSpacing: "0.12em", color: "var(--foreground-faint)" }}>{label}</span>
      <span className="text-[13px] font-semibold" style={{ color: "var(--foreground)" }}>{value}</span>
    </div>
  );
}
