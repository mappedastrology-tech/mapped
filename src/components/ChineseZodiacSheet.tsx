"use client";

/**
 * The Chinese zodiac pop-up on the profile: a plain-words rundown of your
 * animal, element and yin/yang, your month and hour animals, and what the
 * current Chinese year means for your sign, all framed as tradition.
 *
 * Look: "Indigo night" (picked Dec 16). An indigo header band with the
 * animal in a round frame over its edge, a row of quick facts, then four
 * tabs (You, This year, Matches, 3 animals) so the reading comes in short,
 * labelled cards instead of one long scroll. The colors are fixed, not
 * theme-driven, so the pop-up looks the same in light and dark mode.
 *
 * Bottom sheet on phones, centered card on desktop.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { ZODIAC_ART, type ChineseZodiac } from "@/lib/chineseZodiac";
import {
  ANIMAL_GUIDE, ELEMENT_GUIDE, POLARITY_GUIDE, BASICS, CAVEAT,
  INNER_ANIMAL_LINE, SECRET_ANIMAL_LINE, SECRET_ANIMAL_NEEDS_TIME,
  currentZodiacYear, relationsToYear, elementToYear, triangleOf, clashOf, secretFriendOf,
  stemBranchName, formatZodiacDate, LICHUN_NOTE, bornBetweenLichunAndNewYear, daysUntil,
} from "@/lib/chineseZodiacGuide";

type Animal = ChineseZodiac["animal"];

/** Indigo night palette. Thin lines and spacing keep the blues apart. */
const C = {
  band: "#1a2548",
  bandInk: "#eef0f8",
  bandAccent: "#d4b878",
  page: "#121833",
  card: "#1d2747",
  ink: "#e8ebf5",
  muted: "#9AA6C8",
  line: "rgba(154,166,200,0.32)",
  brassLine: "rgba(201,169,97,0.55)",
  accent: "#c9a961",
  accentInk: "#121833",
  track: "#0c1126",
  trackInk: "#B4BDD8",
  art: "#34467A",
  chip: "#26335c",
  good: "#9db87a",
  care: "#d08a6a",
  neutral: "rgba(232,235,245,0.4)",
};

/** Pictures redrawn for this dark pop-up: the dragon's white clouds are
 *  toned to the indigo so they don't read as a white backdrop. */
const NIGHT_ART: Partial<Record<Animal, string>> = {
  Dragon: "/zodiac/zodiac.dragon.night.webp",
};

const TABS = ["You", "This year", "Matches", "3 animals"] as const;
type Tab = (typeof TABS)[number];

const YEAR_ANIMAL_LINE = "Your year animal comes from the year you were born, and it is the one people usually mean by your sign.";
const FULL_CHART_LINE = "Practitioners say a full chart matters far more than two year animals.";
const NO_YEAR_LINE = "The current Chinese year couldn't be worked out right now.";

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
  const [tab, setTab] = useState<Tab>("You");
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
  const allies = triangleOf(zodiac.animal).filter((a) => a !== zodiac.animal) as Animal[];
  const friend = secretFriendOf(zodiac.animal) as Animal;
  const clash = clashOf(zodiac.animal) as Animal;
  const nearLichun = birthDate ? bornBetweenLichunAndNewYear(birthDate) : false;
  // Within ~3 months of the next Chinese New Year, say what that year brings too.
  const nextSoon = year && daysUntil(year.next.start, now ?? new Date()) <= 90;
  const nextAnimal = year?.next.yearName.split(" ").pop() as Animal | undefined;
  const nextRelations = nextSoon && nextAnimal ? relationsToYear(zodiac.animal, nextAnimal) : [];
  const hourValue = unknownTime ? "Needs a birth time" : zodiac.secretAnimal;

  const facts: [string, string][] = [
    ["Element", zodiac.element],
    ["Polarity", zodiac.polarity],
    ["Month", zodiac.innerAnimal],
    ["Hour", unknownTime ? "Unknown" : zodiac.secretAnimal],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center" role="dialog" aria-modal="true"
      aria-label={`Your Chinese zodiac: ${zodiac.yearName}`}>
      <button aria-label="Close" onClick={onClose} className="absolute inset-0"
        style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(2px)" }} />
      <div ref={panelRef} tabIndex={-1}
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto outline-none rounded-t-[24px] lg:rounded-[24px]"
        style={{ background: C.page, color: C.ink, border: `1px solid ${C.line}` }}>

        {/* ── Header band ── */}
        <div className="relative text-center" style={{ background: C.band, padding: "26px 24px 74px", borderBottom: `1px solid ${C.brassLine}` }}>
          <span aria-hidden className="absolute left-1/2 -translate-x-1/2 top-2 lg:hidden"
            style={{ width: 42, height: 4, borderRadius: 99, background: "rgba(238,240,248,0.3)" }} />
          <p className="text-[10px] font-bold uppercase" style={{ letterSpacing: "0.16em", color: C.bandAccent }}>Your Chinese zodiac</p>
          <h3 className="mt-1.5" style={{ fontFamily: "var(--font-heading)", fontSize: 36, fontWeight: 400, lineHeight: 1.04, color: C.bandInk }}>
            {zodiac.yearName}
          </h3>
          <p className="mt-1" style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontSize: 18, color: C.bandAccent }}>
            {`Born in the Year of the ${zodiac.animal} (${stemBranchName(zodiac.zodiacYear)})`}
          </p>
        </div>
        <div className="mx-auto grid place-items-center relative" style={{ width: 164, height: 164, marginTop: -64, borderRadius: "50%",
          background: C.art, border: `4px solid ${C.page}`, boxShadow: `0 0 0 1px ${C.brassLine}, 0 10px 24px rgba(0,0,0,0.35)` }}>
          <Art animal={zodiac.animal} size={136} />
        </div>

        <div style={{ padding: "0 20px 28px" }}>
          {/* ── Quick facts ── */}
          <div className="flex mt-4 overflow-hidden" style={{ borderRadius: 14, border: `1px solid ${C.line}`, background: C.card }}>
            {facts.map(([k, v], i) => (
              <div key={k} className="flex-1 text-center" style={{ padding: "9px 4px", borderLeft: i ? `1px solid ${C.line}` : "none" }}>
                <p className="text-[9px] font-bold uppercase" style={{ letterSpacing: "0.1em", color: C.accent }}>{k}</p>
                <p className="mt-0.5" style={{ fontFamily: "var(--font-display)", fontSize: 19, lineHeight: 1.15 }}>{v}</p>
              </div>
            ))}
          </div>

          {/* ── Tabs ── */}
          <div role="tablist" aria-label="Sections" className="flex gap-1 mt-5 p-1" style={{ background: C.track, borderRadius: 99, border: `1px solid ${C.line}` }}>
            {TABS.map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
                className="flex-1 rounded-full text-[12.5px] font-bold" style={{ padding: "9px 2px",
                  background: tab === t ? C.accent : "transparent", color: tab === t ? C.accentInk : C.trackInk }}>
                {t}
              </button>
            ))}
          </div>

          <div role="tabpanel" aria-label={tab} className="mt-4 flex flex-col gap-3.5">
            {tab === "You" && (
              <>
                <p style={{ fontFamily: "var(--font-display)", fontSize: 22, lineHeight: 1.28, padding: "2px 2px 4px" }}>{guide.summary}</p>
                <Card label={`What the ${zodiac.animal} stands for`}><Para>{guide.symbol}</Para></Card>
                <div className="grid grid-cols-2 gap-3.5">
                  <Card label="Strengths"><Para>{guide.strengths}</Para></Card>
                  <Card label="Watch for"><Para>{guide.watchOuts}</Para></Card>
                </div>
                <Card label={`Your element: ${zodiac.element}`}>
                  <Para>{ELEMENT_GUIDE[zodiac.element]}</Para>
                  <Small>{nativeElementLine(zodiac.animal, guide.nativeElement, zodiac.element)}</Small>
                </Card>
                <Card label={`Your polarity: ${zodiac.polarity}`}><Para>{POLARITY_GUIDE[zodiac.polarity]}</Para></Card>
                <Card label="How the Chinese zodiac works">
                  <Para>{BASICS}</Para>
                  <Small>{`Your zodiac year began on ${formatZodiacDate(zodiac.newYear)}.`}</Small>
                  {nearLichun && <Small>{LICHUN_NOTE}</Small>}
                </Card>
              </>
            )}

            {tab === "This year" && (year ? (
              <>
                <div className="flex items-center gap-3" style={{ background: C.band, borderRadius: 16, padding: "12px 14px", border: `1px solid ${C.brassLine}` }}>
                  <span className="grid place-items-center flex-shrink-0" style={{ width: 76, height: 76, borderRadius: "50%", background: C.art }}>
                    <Art animal={year.animal} size={64} />
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase" style={{ letterSpacing: "0.16em", color: C.bandAccent }}>This year</p>
                    <p style={{ fontFamily: "var(--font-display)", fontSize: 23, lineHeight: 1.12, margin: "2px 0" }}>
                      {`The Year of the ${year.element} ${year.animal}`}
                    </p>
                    <p className="text-[12.5px]" style={{ color: C.muted }}>
                      {`${year.yearName} (${year.chineseName}), ${formatZodiacDate(year.start)} to ${formatZodiacDate(year.end)}`}
                    </p>
                  </div>
                </div>
                <Card label={`What a ${year.animal} year is like`}><Para>{ANIMAL_GUIDE[year.animal].yearTheme}</Para></Card>
                <Card label={`What it means for a ${zodiac.animal}`}>
                  <ul className="flex flex-col gap-2">
                    {relations.map((r) => (
                      <li key={r.kind} className="flex gap-2.5"><Dot tone={r.tone} /><Para>{r.text}</Para></li>
                    ))}
                  </ul>
                </Card>
                <Card label={`Your ${zodiac.element} and the year's ${year.element}`}>
                  <Para>{elementToYear(zodiac.element, year.element)}</Para>
                </Card>
                {year.next.yearName && (
                  <div className="flex items-center gap-3" style={{ padding: "2px 4px" }}>
                    {nextAnimal && ZODIAC_ART[nextAnimal] && (
                      <span className="grid place-items-center flex-shrink-0" style={{ width: 44, height: 44, borderRadius: "50%", background: C.chip }}>
                        <Art animal={nextAnimal} size={38} />
                      </span>
                    )}
                    <p className="text-[13px]" style={{ lineHeight: 1.55, color: C.muted }}>
                      {`The next year, the ${year.next.yearName}, begins on ${formatZodiacDate(year.next.start)}.`}
                    </p>
                  </div>
                )}
                {nextRelations.length > 0 && (
                  <Card label={`Coming up for a ${zodiac.animal}`}>
                    <ul className="flex flex-col gap-2">
                      {nextRelations.map((r) => (
                        <li key={r.kind} className="flex gap-2.5"><Dot tone={r.tone} /><Para>{r.text}</Para></li>
                      ))}
                    </ul>
                  </Card>
                )}
              </>
            ) : (
              <Card label="This year"><Para>{NO_YEAR_LINE}</Para></Card>
            ))}

            {tab === "Matches" && (
              <>
                {/* Sentences are built as plain strings: JSX text next to
                    {expressions} and HTML entities can lose its spaces when
                    compiled ("Dragonis"). */}
                <Card label="Your closest allies">
                  <MatchRow animals={allies} text={alliesLine(allies)} />
                </Card>
                <Card label="Your secret friend">
                  <MatchRow animals={[friend]} text={friendLine(friend)} />
                </Card>
                <Card label="Your clash">
                  <MatchRow animals={[clash]} text={clashLine(clash)} />
                </Card>
                <Small>{FULL_CHART_LINE}</Small>
              </>
            )}

            {tab === "3 animals" && (
              <>
                <AnimalRow animal={zodiac.animal} label="Year animal" name={zodiac.animal} text={YEAR_ANIMAL_LINE} />
                <AnimalRow animal={zodiac.innerAnimal} label="Month animal, your inner self" name={zodiac.innerAnimal} text={INNER_ANIMAL_LINE} />
                <AnimalRow animal={unknownTime ? undefined : zodiac.secretAnimal} label="Hour animal, your secret self" name={hourValue}
                  text={unknownTime ? SECRET_ANIMAL_NEEDS_TIME : SECRET_ANIMAL_LINE} />
              </>
            )}
          </div>

          <p className="text-[11.5px] mt-5" style={{ lineHeight: 1.6, color: C.muted }}>{CAVEAT}</p>

          <button onClick={onClose} className="w-full mt-5 py-3 rounded-full text-[14px] font-bold"
            style={{ backgroundColor: C.accent, color: C.accentInk }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function nativeElementLine(animal: string, native: string, yearElement: string): string {
  return native === yearElement
    ? `The ${animal} also has a fixed element of its own, ${native}, the same as your birth year's, so tradition reads ${native} as especially strong in your sign.`
    : `The ${animal} also has a fixed element of its own, ${native}, which never changes. Your ${yearElement} comes from your birth year, and it is the one in your sign's name.`;
}

export function alliesLine(allies: string[]): string {
  return `You, the ${allies[0]} and the ${allies[1]} share a friendly triangle on the zodiac wheel, so tradition calls them your closest allies.`;
}

export function friendLine(friend: string): string {
  return `The ${friend} is your secret friend, another pairing that tradition treats as a good fit.`;
}

export function clashLine(clash: string): string {
  return `The ${clash} sits directly opposite you on the wheel, which tradition calls a clash. It is read as friction, not a ban.`;
}

function Art({ animal, size }: { animal: Animal; size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={NIGHT_ART[animal] ?? ZODIAC_ART[animal]} alt="" aria-hidden style={{ width: size, height: size, objectFit: "contain" }}
      onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
  );
}

function Card({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2" style={{ borderRadius: 16, padding: "14px 15px", background: C.card, border: `1px solid ${C.line}` }}>
      <p className="text-[10px] font-bold uppercase" style={{ letterSpacing: "0.15em", color: C.accent }}>{label}</p>
      {children}
    </section>
  );
}

function Para({ children }: { children: React.ReactNode }) {
  return <p className="text-[14px]" style={{ lineHeight: 1.62, color: C.ink }}>{children}</p>;
}

function Small({ children }: { children: React.ReactNode }) {
  return <p className="text-[12.5px]" style={{ lineHeight: 1.58, color: C.muted }}>{children}</p>;
}

function Dot({ tone }: { tone: string }) {
  return (
    <span aria-hidden className="flex-shrink-0 mt-[8px]" style={{ width: 6, height: 6, borderRadius: 99,
      background: tone === "good" ? C.good : tone === "care" ? C.care : C.neutral }} />
  );
}

function MatchRow({ animals, text }: { animals: Animal[]; text: string }) {
  return (
    <div className="flex items-center gap-3.5">
      <div className="flex flex-col gap-2 flex-shrink-0">
        {animals.map((a) => (
          <div key={a} className="text-center" style={{ width: 108, background: C.chip, borderRadius: 14, padding: "6px 4px 8px", border: `1px solid ${C.line}` }}>
            <span className="flex justify-center"><Art animal={a} size={92} /></span>
            <p style={{ fontFamily: "var(--font-display)", fontSize: 19, lineHeight: 1.1 }}>{a}</p>
          </div>
        ))}
      </div>
      <Para>{text}</Para>
    </div>
  );
}

function AnimalRow({ animal, label, name, text }: { animal?: Animal; label: string; name: string; text: string }) {
  return (
    <div className="flex gap-3 items-start" style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: "12px 14px" }}>
      <span className="grid place-items-center flex-shrink-0" style={{ width: 70, height: 70, borderRadius: "50%", background: C.chip }}>
        {animal ? <Art animal={animal} size={60} /> : <span aria-hidden style={{ fontFamily: "var(--font-display)", fontSize: 26, color: C.muted }}>?</span>}
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-[10px] font-bold uppercase" style={{ letterSpacing: "0.15em", color: C.accent }}>{label}</p>
        <p style={{ fontFamily: "var(--font-display)", fontSize: 21, lineHeight: 1.1 }}>{name}</p>
        <p className="text-[13.5px]" style={{ lineHeight: 1.58, color: C.ink }}>{text}</p>
      </div>
    </div>
  );
}
