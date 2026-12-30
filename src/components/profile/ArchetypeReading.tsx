"use client";

/**
 * The archetype page (Taylor's pick, Dec 29 2026): the name in the biggest
 * letters on the page with its art, and the four matches branching down from
 * it. A tap on a match opens its reading right under the picture. It holds no
 * account data, so it can be drawn for anyone.
 *
 *   Me       who you are, the four matches, what it means, the one behind it
 *   In life  what trips you up, what you are learning, love, work, this year
 *   Matches  each match read in full, with where it comes from
 *   Why      what each system said and how much it counted
 */

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import type { ResonanceResult } from "@/lib/resonance/engine";
import { FACET_LABEL } from "@/lib/resonance/traits";
import { FACET_ABOUT, behindText, shortText, sidesInOrder, strongestTraits } from "@/lib/resonance/shortText";
import { YEAR_INFO } from "@/lib/numerologyPage";
import { greetingNameSize } from "@/lib/greeting";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import "@/components/humanDesign/humanDesign.css";
import "@/components/numerology/numerology.css";
import "./archetype.css";

/** A label, its value, and what the label means when it is a term. */
export type Fact = [label: string, value: string, hint?: string];

export interface Match {
  key: string;
  /** One word, for under the picture. */
  kind: string;
  fullKind?: string;
  img: string;
  name: string;
  tagline: string;
  essence?: string;
  shadow?: string;
  why: string;
  meta: Fact[];
  sources: string[];
  note: string | null;
  /** A reading that opens somewhere else. */
  onOpen?: () => void;
}
export interface System {
  key: string;
  label: string;
  /** How much it counted toward the archetype. Null when it doesn't count. */
  pct: number | null;
  about: string;
  facts: Fact[];
  link: string;
  href?: string;
  onOpen?: () => void;
}
export interface Standout { mark: string; title: string; text: string }

interface Props {
  firstName: string;
  /** Their round photo, which opens the picker. */
  photo?: ReactNode;
  resonance: ResonanceResult;
  matches: Match[];
  systems: System[];
  standouts: Standout[];
  now: { year: number; month: number; day: number } | null;
  birthLine: string;
  unknownTime: boolean;
  children?: ReactNode;
}

const TABS = ["me", "life", "matches", "why"] as const;
type PageTab = (typeof TABS)[number];
const TAB_LABEL: Record<PageTab, string> = { me: "Me", life: "In life", matches: "Matches", why: "Why" };
const LIFE_TONE = ["peach", "lilac", "paper", "paper"] as const;
const COLUMNS = "grid gap-4 lg:grid-cols-2 lg:gap-5 items-start";
/** Panels of very different lengths, so a laptop fills each column top to bottom. */
const STACKS = "flex flex-col gap-4 lg:block lg:columns-2 lg:gap-5 lg:[&>*]:break-inside-avoid lg:[&>*]:mb-5";
const DISPLAY = { fontFamily: "var(--font-display)", fontWeight: 400 } as const;
const archetypeArt = (id: string) => `/archetypes/${id}.webp`;

export default function ArchetypeReading({ firstName, photo, resonance, matches, systems, standouts, now, birthLine, unknownTime, children }: Props) {
  const [tab, setTab] = useState<PageTab>("me");
  const [picked, setPicked] = useState<string | null>(null);
  const headerHeight = useHeaderHeight();
  const tabRow = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const aboveTabs = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLDivElement>(null);
  const reading = useRef<HTMLElement>(null);
  /** The pinned row only needs something behind it once the page slides under it. */
  const [pinned, setPinned] = useState(false);
  const below = headerHeight + 66;

  useEffect(() => {
    const mark = aboveTabs.current;
    if (!mark) return;
    const watch = new IntersectionObserver(([e]) => setPinned(!e.isIntersecting && e.boundingClientRect.top <= headerHeight + 1), { rootMargin: `-${Math.ceil(headerHeight) + 1}px 0px 0px 0px` });
    watch.observe(mark);
    return () => watch.disconnect();
  }, [headerHeight]);

  const { primary, secondary } = resonance;
  const text = shortText(primary.id), behind = secondary && behindText(secondary.id, primary.id);
  const match = matches.find((m) => m.key === picked) ?? null;

  function chooseTab(next: PageTab, focus = false) {
    setTab(next);
    if (focus) document.getElementById(`ar-tab-${next}`)?.focus({ preventScroll: true });
    // Deep in one tab, a switch would land in the middle of the next one.
    requestAnimationFrame(() => {
      const top = panel.current?.getBoundingClientRect().top;
      const rowBottom = tabRow.current?.getBoundingClientRect().bottom;
      if (top != null && rowBottom != null && top < rowBottom) panel.current!.scrollIntoView({ block: "start" });
    });
  }

  function onTabKey(e: KeyboardEvent) {
    const i = TABS.indexOf(tab);
    const next = e.key === "ArrowRight" ? TABS[(i + 1) % TABS.length]
      : e.key === "ArrowLeft" ? TABS[(i + TABS.length - 1) % TABS.length]
      : e.key === "Home" ? TABS[0]
      : e.key === "End" ? TABS[TABS.length - 1] : null;
    if (!next) return;
    e.preventDefault();
    chooseTab(next, true);
  }

  /** Opens a match under the picture. The name stays on screen above it. */
  function pick(key: string) {
    const next = key === picked ? null : key;
    setPicked(next);
    if (!next) return;
    requestAnimationFrame(() => {
      const box = reading.current?.getBoundingClientRect();
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (box && box.bottom > window.innerHeight - 80) name.current?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    });
  }

  function readInFull(m: Match) {
    if (m.onOpen) { m.onOpen(); return; }
    setTab("matches");
    requestAnimationFrame(() => {
      const el = document.getElementById(`ar-match-${m.key}`);
      el?.scrollIntoView({ block: "start" });
      el?.focus({ preventScroll: true });
    });
  }

  return (
    <main className="nm-page ar-page hd relative flex-1 flex flex-col px-[18px] pt-5 lg:pt-6 pb-8 max-w-lg lg:max-w-[920px] mx-auto w-full">
      <header className="relative">
        <h1 className="flex flex-col">
          <span className="flex items-end min-h-[46px] pr-[68px] leading-[1.2]" style={{ fontFamily: "var(--font-script)", fontWeight: 400, color: "var(--nm-lead)", fontSize: Math.min(34, greetingNameSize(firstName || "You")) }}>
            {firstName && <span className="min-w-0 break-words">{firstName}</span>}
          </span>
          <span className="uppercase" style={{ fontFamily: "var(--font-heading)", fontWeight: 400, fontSize: "min(32px, 8.2vw)", letterSpacing: "0.03em", lineHeight: 1.1 }}>Your archetype</span>
        </h1>
        {photo && <div className="absolute right-0 -top-1">{photo}</div>}
      </header>

      <div ref={aboveTabs} aria-hidden="true" className="h-px" />
      <div ref={tabRow} data-pinned={pinned || undefined} className="nm-pin sticky z-[30] -mx-[18px] px-[18px] py-2.5" style={{ top: headerHeight }}>
        <div role="tablist" aria-label="Parts of your archetype" onKeyDown={onTabKey} className="nm-tabs flex">
          {TABS.map((t) => (
            <button key={t} id={`ar-tab-${t}`} role="tab" aria-selected={tab === t} aria-controls="ar-panel" tabIndex={tab === t ? 0 : -1} onClick={() => chooseTab(t)} className="flex-1 min-h-[44px] text-[14.5px] font-semibold">
              {TAB_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      <div ref={panel} id="ar-panel" role="tabpanel" aria-labelledby={`ar-tab-${tab}`} className="pt-1.5" style={{ scrollMarginTop: below }}>
        {tab === "me" && (
          <div className={COLUMNS}>
            <section className="hd-lilac hd-panel" style={{ padding: "14px 16px 15px" }}>
              <Art src={archetypeArt(primary.id)} size={150} className="mx-auto mb-2" />
              <div ref={name} style={{ scrollMarginTop: below + 12 }}>
                <BigName name={primary.name} />
              </div>
              {text && <p className="text-center text-[20px] leading-[1.2] mt-2" style={{ ...DISPLAY, textWrap: "balance" }}>{text.line}</p>}
              <svg viewBox="0 0 400 56" preserveAspectRatio="none" aria-hidden="true" className="ar-branches">
                {matches.map((m, i) => { const x = (400 / matches.length) * (i + 0.5); return <path key={m.key} d={`M200 0 C200 36 ${x} 18 ${x} 56`} vectorEffect="non-scaling-stroke" />; })}
              </svg>
              <div role="group" aria-label="Your matches" className="flex -mx-2">
                {matches.map((m) => (
                  <button key={m.key} onClick={() => pick(m.key)} aria-pressed={m.key === picked} aria-controls="ar-reading" aria-label={`${m.name}, ${m.fullKind ?? m.kind}. Read why it matched.`} className="ar-match flex-1 min-w-0 flex flex-col items-center text-center px-0.5">
                    <span className="ar-dot"><Art src={m.img} size={54} /></span>
                    <span className="block leading-[1.08] mt-1.5" style={{ ...DISPLAY, fontSize: matchNameSize(m.name) }}>{m.name}</span>
                    <span className="block text-[12.5px] leading-[1.25] mt-0.5">{m.kind}</span>
                  </button>
                ))}
              </div>
            </section>

            <div className="flex flex-col gap-4">
              <section ref={reading} id="ar-reading" aria-live="polite" className={match ? "hd-peach hd-panel" : "sr-only"}>
                {match && (
                  <>
                    <MatchHead match={match} size={84} />
                    <p className="text-[15px] leading-[1.6] mt-2.5">{match.tagline}</p>
                    <div className="hd-rule mt-3 pt-3">
                      <h3 className="nm-lead font-bold text-[14.5px]">Why this one matched</h3>
                      <p className="text-[14.5px] leading-[1.55]">{match.why}</p>
                    </div>
                    <button onClick={() => readInFull(match)} className="nm-link hd-label text-[15px] -mb-2">Read all of it</button>
                  </>
                )}
              </section>
              {text && (
                <section className="hd-paper hd-panel">
                  <Heading>What it means</Heading>
                  <p className="text-[15px] leading-[1.6] mt-1.5">{text.means}</p>
                  <p className="hd-rule mt-3 pt-3 text-[13.5px] leading-[1.5]">An archetype is a kind of character that old stories keep coming back to. Mapped has 96 of them, and this one is the closest to you.</p>
                </section>
              )}
              {secondary && behind && (
                <section className="hd-lilac hd-panel">
                  <div className="flex items-center gap-4">
                    <Art src={archetypeArt(secondary.id)} size={76} className="shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold">Your second archetype</p>
                      <h2 className="text-[27px] leading-[1.1]" style={DISPLAY}>{secondary.name}</h2>
                    </div>
                  </div>
                  <p className="text-[15px] leading-[1.6] mt-2.5">{behind} People see this side once they know you well.</p>
                </section>
              )}
              <section className="hd-peach hd-panel" style={{ paddingBottom: 8 }}>
                <Heading>Words that fit you</Heading>
                <ul className="nm-list mt-1.5">
                  {strongestTraits(resonance.traits).map((t) => <li key={t} className="py-2.5 text-[15px] leading-[1.45]">{t}</li>)}
                </ul>
              </section>
              {children}
            </div>
          </div>
        )}

        {tab === "life" && (
          <div className={COLUMNS}>
            {text?.life.map((l, i) => (
              <section key={l.id} className={`hd-${LIFE_TONE[i]} hd-panel`}>
                <p className="text-[13.5px] font-semibold">{l.label}</p>
                <h2 className="text-[25px] leading-[1.12] mt-0.5" style={DISPLAY}>{l.title}</h2>
                <p className="text-[15px] leading-[1.6] mt-2">{l.text}</p>
              </section>
            ))}
            {now && (
              <section className="hd-lilac hd-panel">
                <div className="flex items-center gap-4">
                  <span aria-hidden="true" className="nm-lead shrink-0 min-w-[46px] text-[76px] leading-[0.8] pb-1" style={DISPLAY}>{now.year}</span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold">Where you are this year<span className="sr-only">, number {now.year}</span></p>
                    <h2 className="text-[25px] leading-[1.12]" style={DISPLAY}>{YEAR_INFO[now.year].title}</h2>
                  </div>
                </div>
                <p className="text-[15px] leading-[1.6] mt-2.5">{YEAR_INFO[now.year].line} This month is a {now.month} for you, and today is {/^8/.test(String(now.day)) ? "an" : "a"} {now.day}.</p>
                <Link href="/numerology" className="nm-link hd-label text-[15px] inline-flex items-center -mb-2">Open your numbers</Link>
              </section>
            )}
          </div>
        )}

        {tab === "matches" && (
          <div className={STACKS}>
            {matches.map((m, i) => (
              <section key={m.key} id={`ar-match-${m.key}`} tabIndex={-1} className={`${["hd-peach", "hd-lilac", "hd-paper", "hd-peach"][i]} hd-panel`} style={{ scrollMarginTop: below }}>
                <MatchHead match={m} size={104} />
                <p className="text-[19px] leading-[1.28] mt-3" style={DISPLAY}>{m.tagline}</p>
                {m.essence && <p className="text-[15px] leading-[1.6] mt-2">{m.essence}</p>}
                {m.shadow && (
                  <div className="hd-rule mt-3 pt-3">
                    <h3 className="nm-lead font-bold text-[14.5px]">The harder side of it</h3>
                    <p className="text-[14.5px] leading-[1.55]">{m.shadow}</p>
                  </div>
                )}
                <div className="hd-rule mt-3 pt-3">
                  <h3 className="nm-lead font-bold text-[14.5px]">Why this one matched</h3>
                  <p className="text-[14.5px] leading-[1.55]">{m.why}</p>
                </div>
                <Facts facts={m.meta} />
                {(m.sources.length > 0 || m.note) && <p className="text-[13px] leading-[1.5] mt-3">{m.sources.length > 0 && `${m.sources.join("; ").replace(/\.$/, "")}. `}{m.note}</p>}
                {m.onOpen && <button onClick={m.onOpen} className="nm-link hd-label text-[15px] -mb-2">Read about your animals</button>}
              </section>
            ))}
          </div>
        )}

        {tab === "why" && (
          <div className={STACKS}>
            <section className="hd-lilac hd-panel">
              <Heading>Why you got {primary.name}</Heading>
              <p className="text-[15px] leading-[1.6] mt-1.5">Mapped reads your birth details in different ways and looks for what they agree on. This is how much each one counted.</p>
              <Weights systems={systems} />
              <p className="text-[13.5px] leading-[1.5] mt-3">Born {birthLine}. {unknownTime ? "Your rising sign and Human Design need a birth time, so they are left out. Add one and this gets more exact." : "It is worked out again when your birth details or your name change."}</p>
            </section>
            {systems.map((s, i) => (
              <section key={s.key} className={`${["hd-paper", "hd-peach", "hd-paper", "hd-lilac"][i % 4]} hd-panel`}>
                <h2 className="text-[25px] leading-[1.12]" style={DISPLAY}>{s.label}</h2>
                <p className="text-[15px] leading-[1.6] mt-1.5">{s.about}</p>
                <Facts facts={s.facts} />
                {s.href
                  ? <Link href={s.href} className="nm-link hd-label text-[15px] inline-flex items-center -mb-2 mt-1">{s.link}</Link>
                  : <button onClick={s.onOpen} className="nm-link hd-label text-[15px] -mb-2 mt-1">{s.link}</button>}
              </section>
            ))}
            <section className="hd-peach hd-panel" style={{ paddingBottom: 8 }}>
              <Heading>Your six sides</Heading>
              <p className="text-[14.5px] leading-[1.55] mt-1">Each one is scored out of 100, and 50 is about average.</p>
              <div className="nm-list mt-1.5">
                {sidesInOrder(resonance.facets).map((f) => (
                  <div key={f} className="py-3">
                    <div className="flex items-baseline justify-between">
                      <h3 className="text-[21px] leading-[1.15]" style={DISPLAY}>{FACET_LABEL[f]}</h3>
                      <span className="text-[14.5px] font-bold">{resonance.facets[f]}</span>
                    </div>
                    <div aria-hidden="true" className="ar-bar"><i style={{ width: `${resonance.facets[f]}%` }} /></div>
                    <p className="text-[14px] leading-[1.45]">{FACET_ABOUT[f]}</p>
                  </div>
                ))}
              </div>
            </section>
            {standouts.length > 0 && (
              <section className="hd-paper hd-panel" style={{ paddingBottom: 8 }}>
                <Heading>What stands out</Heading>
                <div className="nm-list mt-1.5">
                  {standouts.map((s) => (
                    <div key={s.title} className="py-3 flex items-start gap-3">
                      <span aria-hidden="true" className="nm-lead shrink-0 w-[54px] text-[38px] leading-[1]" style={DISPLAY}>{s.mark}</span>
                      <div className="min-w-0">
                        <h3 className="text-[20px] leading-[1.15]" style={DISPLAY}>{s.title}</h3>
                        <p className="text-[14px] leading-[1.5] mt-0.5">{s.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

/** How wide each capital of the heading letters is, next to its height. */
const LETTER: Record<string, number> = { A: 0.73, C: 0.69, E: 0.6, F: 0.6, G: 0.75, H: 0.68, I: 0.23, J: 0.34, L: 0.6, M: 0.78, N: 0.61, O: 0.81, Q: 0.81, U: 0.68, V: 0.73, W: 1.05, Y: 0.77, Z: 0.56, " ": 0.4 };
const widthOf = (line: string) => [...line.toUpperCase()].reduce((sum, c) => sum + (LETTER[c] ?? 0.65) + 0.02, 0);

/**
 * "You are THE SPIRAL". A long name goes on two lines, and the letters are as
 * big as the panel has room for.
 */
function BigName({ name }: { name: string }) {
  const lines = widthOf(name) > 7.7 ? [name.slice(0, name.indexOf(" ")), name.slice(name.indexOf(" ") + 1)] : [name];
  return (
    <h2 className="ar-name text-center" style={{ "--ar-width": Math.max(...lines.map(widthOf)).toFixed(2) } as CSSProperties}>
      <span className="block text-[22px] leading-[1.1]" style={DISPLAY}>You are </span>
      <span className="ar-big nm-lead">{lines.map((l, i) => <span key={l} className="block">{l}{i < lines.length - 1 && " "}</span>)}</span>
    </h2>
  );
}

/** Smaller letters for a name with one very long word, like Avalokiteshvara. */
function matchNameSize(name: string) {
  const longest = Math.max(...name.split(/[ -]/).map((w) => w.length));
  return longest > 12 ? 12.5 : longest > 9 ? 14 : 17;
}

function MatchHead({ match, size }: { match: Match; size: number }) {
  return (
    <div className="flex items-center gap-4">
      <Art src={match.img} size={size} className="shrink-0" />
      <div className="min-w-0">
        <p className="text-[13.5px] font-semibold">{match.fullKind ?? match.kind}</p>
        <h2 className="text-[30px] leading-[1.08] break-words" style={DISPLAY}>{match.name}</h2>
      </div>
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <h2 className="text-[21px] leading-[1.2]" style={{ fontFamily: "var(--font-heading)", fontWeight: 400, letterSpacing: "0.06em" }}>{children}</h2>;
}

function Facts({ facts }: { facts: Fact[] }) {
  return (
    <dl className="hd-rule mt-3 pt-2.5 flex flex-col gap-1.5 text-[14.5px] leading-[1.4]">
      {facts.map(([label, value, hint]) => (
        <div key={label} className="flex items-baseline justify-between gap-4">
          <dt className={hint ? "min-w-[52%]" : "shrink-0"}>{label}{hint && <span className="block text-[13px] leading-[1.35]">{hint}</span>}</dt>
          <dd className="font-semibold text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Weights({ systems }: { systems: System[] }) {
  const counted = systems.filter((s) => s.pct != null);
  return (
    <>
      <div aria-hidden="true" className="ar-weights">{counted.map((s) => <i key={s.key} data-system={s.key} style={{ flex: s.pct ?? 0 }} />)}</div>
      <ul className="flex flex-col gap-1.5 text-[14.5px]">
        {counted.map((s) => (
          <li key={s.key} className="flex items-center gap-2.5">
            <i aria-hidden="true" className="ar-key" data-system={s.key} />
            <span className="flex-1">{s.label}</span>
            <span className="font-bold">{s.pct}%</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Mapped's own cut-out art. A picture that is missing leaves its space empty. */
function Art({ src, size, className = "" }: { src: string; size: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={size} height={size} className={`block object-contain ${className}`} style={{ width: size, height: size }} onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />;
}
