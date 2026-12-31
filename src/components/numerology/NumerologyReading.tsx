"use client";

/**
 * The numerology reading: a birthday and a name in, the whole page out. It
 * holds no account data, so it can be drawn for anyone.
 *
 * Laid out like the Almanac, with the two circles from Connections on top
 * (Taylor's pick, Dec 24 2026). The main reading is open on the page and every
 * other number sits under it by name (Taylor's pick, Dec 25 2026). A tap on any
 * number slides its reading up.
 *
 *   Me       the life path beside the expression, the life path's reading,
 *            the numbers for right now, every other number, and any master
 *            numbers
 *   My life  the four life periods on one line with the one they are in open
 *            under it, then their karma (Taylor's pick, Dec 29 2026)
 *   Past life  the map of their birthday with the karmic tail lit, then love
 *            and money and the three purposes (Taylor's pick, Dec 31 2026)
 *   My year  this year beside next year, and the nine-year cycle
 *   My name  the letters, the working, and a married or chosen name
 *
 * The name numbers need the full birth name. Until someone has saved it, the
 * page asks for it and shows only the numbers that come from the birthday: a
 * first name on its own gives wrong ones.
 */

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { computeNumerology, nameParts, type NumerologySystem } from "@/lib/numerology";
import { getArchetype, getMeaning, KARMIC_DEBT } from "@/lib/numerologyMeanings";
import { getApplication } from "@/lib/numerologyApplications";
import {
  CHAPTER_FROM, CHAPTER_LESSON, CHAPTER_LINE, CHAPTER_TITLE, CORE_INFO, DEBT_INFO, DEEP_INFO, KARMIC_LESSON_INFO, LIFE_PATH_LINE, YEAR_INFO,
  addingDown, bridgePairs, canReadName, chapterWhen, corePositions, cycleYears, deepPositions, deepWorking, karmicDebts, listed, masterNumbers, nameWorking, nowInfo, numberWord,
  type CoreId, type CorePosition, type DeepId, type DeepPosition,
} from "@/lib/numerologyPage";
import { greetingNameSize } from "@/lib/greeting";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import NmPair from "./NmPair";
import NmSheet, { Numbers, SheetPart } from "./NmSheet";
import PastLife from "./PastLife";
import "@/components/humanDesign/humanDesign.css";
import "./numerology.css";

const TABS = ["me", "life", "past", "year", "name"] as const;
type PageTab = (typeof TABS)[number];
const TAB_LABEL: Record<PageTab, string> = { me: "Me", life: "My life", past: "Past life", year: "My year", name: "My name" };
const TAB_TITLE: Record<PageTab, string> = { me: "Your numbers", life: "Your life", past: "Your past life", year: "Your year", name: "Your name" };

type Tone = "paper" | "plum" | "peach" | "lilac" | "clay";
type Profile = NonNullable<ReturnType<typeof computeNumerology>>;
/** What the sheet is showing. */
type Open = { kind: "core"; id: CoreId } | { kind: "deep"; id: DeepId } | { kind: "now"; unit: "month" | "day" } | { kind: "year"; number: number } | { kind: "chapter"; index: number } | { kind: "debt"; number: number } | { kind: "lesson"; number: number } | null;

const HEADING = { fontFamily: "var(--font-display)", fontWeight: 400 } as const;
const BODY = "text-[15px] leading-[1.6]";
const COLUMNS = "grid gap-4 lg:grid-cols-2 lg:gap-5 items-start";

const titleOf = (n: number) => getArchetype(n)?.title ?? `The ${numberWord(n)}`;
/** "the Nurturer" inside a sentence or after a comma. */
const theTitle = (n: number) => titleOf(n).replace(/^The /, "the ");

export interface NumerologyReadingProps {
  birthDate: string;
  /** Whose page it is, from the account. */
  firstName: string;
  /** What to start the full-name box with. */
  suggestedName: string;
  /** The full birth name they saved, or empty when they haven't yet. */
  fullName: string;
  marriedName: string;
  system: NumerologySystem;
  now: Date;
  onSaveName: (name: string) => void;
  /** An empty string removes it. */
  onSaveMarriedName: (name: string) => void;
}

export default function NumerologyReading({ birthDate, firstName, suggestedName, fullName, marriedName, system, now, onSaveName, onSaveMarriedName }: NumerologyReadingProps) {
  const [tab, setTab] = useState<PageTab>("me");
  const [open, setOpen] = useState<Open>(null);
  const headerHeight = useHeaderHeight();
  const tabRow = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const aboveTabs = useRef<HTMLDivElement>(null);
  /** The pinned row only needs something behind it once the page slides under it. */
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const mark = aboveTabs.current;
    if (!mark) return;
    const watch = new IntersectionObserver(([e]) => setPinned(!e.isIntersecting && e.boundingClientRect.top <= headerHeight + 1), { rootMargin: `-${Math.ceil(headerHeight) + 1}px 0px 0px 0px` });
    watch.observe(mark);
    return () => watch.disconnect();
  }, [headerHeight]);

  const hasName = !!fullName.trim() && canReadName(fullName);
  const profile = useMemo(() => computeNumerology(hasName ? fullName : "", birthDate, { system, now }), [hasName, fullName, birthDate, system, now]);
  if (!profile) return null;

  const positions = corePositions(profile, hasName);
  const thisYear = now.getFullYear();

  function chooseTab(next: PageTab, focus = false) {
    setTab(next);
    if (focus) document.getElementById(`nm-tab-${next}`)?.focus({ preventScroll: true });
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

  /** The name box closes, so go back up to the circle the new number lands in. */
  function saveNameOnMe(name: string) {
    onSaveName(name);
    requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "start" }));
  }

  const openCore = (id: CoreId) => setOpen({ kind: "core", id });

  return (
    <main className="nm-page hd relative flex-1 flex flex-col px-[18px] pt-5 lg:pt-6 pb-8 max-w-lg lg:max-w-[920px] mx-auto w-full">
      <header>
        <h1 className="flex flex-col">
          {firstName && (
            <span className="leading-[1.2] max-w-full break-words" style={{ fontFamily: "var(--font-script)", fontWeight: 400, color: "var(--nm-lead)", fontSize: Math.min(34, greetingNameSize(firstName)) }}>{firstName}</span>
          )}
          <span className="uppercase" style={{ fontFamily: "var(--font-heading)", fontWeight: 400, fontSize: 36, letterSpacing: "0.04em", lineHeight: 1.05 }}>{TAB_TITLE[tab]}</span>
        </h1>
      </header>

      {/* The pinned row, the same control as Day, Week and Month on the Almanac */}
      <div ref={aboveTabs} aria-hidden="true" className="h-px" />
      <div ref={tabRow} data-pinned={pinned || undefined} className="nm-pin sticky z-[30] -mx-[18px] px-[18px] py-2.5" style={{ top: headerHeight }}>
        <div role="tablist" aria-label="Parts of your numbers" onKeyDown={onTabKey} className="nm-tabs flex">
          {TABS.map((t) => (
            <button
              key={t}
              id={`nm-tab-${t}`}
              role="tab"
              aria-selected={tab === t}
              aria-controls="nm-panel"
              tabIndex={tab === t ? 0 : -1}
              onClick={() => chooseTab(t)}
              className="flex-1 min-h-[44px] text-[13.5px] font-semibold whitespace-nowrap"
            >
              {TAB_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      <div ref={panel} id="nm-panel" role="tabpanel" aria-labelledby={`nm-tab-${tab}`} className="pt-1.5" style={{ scrollMarginTop: headerHeight + 66 }}>
        {tab === "me" && <Me profile={profile} positions={positions} hasName={hasName} suggestedName={suggestedName} onSaveName={saveNameOnMe} onOpen={setOpen} onLife={() => chooseTab("life", true)} />}
        {tab === "life" && <Life profile={profile} birthDate={birthDate} hasName={hasName} suggestedName={suggestedName} onSaveName={onSaveName} onOpen={setOpen} />}
        {tab === "past" && (
          <PastLife
            birthDate={birthDate}
            karma={karmicDebts(profile, hasName).length > 0 && (
              <section className="hd-paper hd-panel" style={{ paddingTop: 6, paddingBottom: 6 }}>
                <div className="nm-list">
                  {karmicDebts(profile, hasName).map((k) => (
                    <NumberRow key={k.value} n={k.value} main={DEBT_INFO[k.value].title} note={`Your karmic debt, in your ${listed(k.places)}. It is on My life.`} onClick={() => chooseTab("life", true)} />
                  ))}
                </div>
              </section>
            )}
          />
        )}
        {tab === "year" && <Year profile={profile} thisYear={thisYear} onOpen={setOpen} />}
        {tab === "name" && (
          <div className="flex flex-col gap-4">
            {hasName
              ? <Letters fullName={fullName} system={system} positions={positions} onSave={onSaveName} onOpen={openCore} />
              : <AskName start={suggestedName} onSave={onSaveName} />}
            {hasName && <OtherName fullName={fullName} marriedName={marriedName} birthDate={birthDate} system={system} now={now} onSave={onSaveMarriedName} />}
          </div>
        )}
      </div>

      {open && <Reading open={open} positions={positions} profile={profile} birthDate={birthDate} thisYear={thisYear} now={now} fullName={hasName ? fullName : ""} system={system} onClose={() => setOpen(null)} />}
    </main>
  );
}

// ── Building blocks ─────────────────────────────────────────────────────────

function Panel({ tone, label, title, children }: { tone: Tone; label?: string; title: string; children: ReactNode }) {
  return (
    <section className={`hd-${tone} hd-panel`}>
      {label && <p className="hd-label text-[13.5px] font-semibold mb-1">{label}</p>}
      <h2 className="text-[28px] leading-[1.1] break-words" style={HEADING}>{title}</h2>
      <div className={`${BODY} mt-2 flex flex-col gap-2.5`}>{children}</div>
    </section>
  );
}

/** A panel that holds a list, headed the way the Almanac heads "Good for today". */
function ListPanel({ tone, title, children }: { tone: Tone; title: string; children: ReactNode }) {
  return (
    <section className={`hd-${tone} hd-panel`} style={{ paddingBottom: 6 }}>
      <h2 className="text-[21px] leading-[1.2] mb-1.5" style={{ fontFamily: "var(--font-heading)", fontWeight: 400, letterSpacing: "0.06em" }}>{title}</h2>
      <div className="nm-list">{children}</div>
    </section>
  );
}

function NumberRow({ n, main, note, onClick }: { n: number; main: string; note: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full min-h-[68px] py-2.5 flex items-center gap-3 text-left">
      <span aria-hidden="true" className="nm-lead shrink-0 w-[60px] text-[54px] leading-[0.86]" style={{ ...HEADING, letterSpacing: "-0.02em" }}>{n}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-[21.5px] leading-[1.15]" style={HEADING}>{main}</span>
        <span className="block text-[14px] leading-[1.4]">{note}<span className="sr-only">, number {n}</span></span>
      </span>
      <span aria-hidden="true" className="text-[15px]">→</span>
    </button>
  );
}

/** A number with its name beside it, at the top of a panel. */
function NumberHead({ n, label, title }: { n: number; label: string; title: string }) {
  return (
    <div className="flex items-center gap-4">
      <span aria-hidden="true" className="nm-lead shrink-0 min-w-[56px] text-[84px] leading-[0.8] pb-1" style={{ ...HEADING, letterSpacing: "-0.03em" }}>{n}</span>
      <div className="min-w-0">
        <p className="text-[14px] font-semibold">{label}</p>
        <h2 className="text-[28px] leading-[1.1]" style={HEADING}><span className="sr-only">{n}, </span>{title}</h2>
      </div>
    </div>
  );
}

/** What suits a number beside what trips it up. */
function BestAndWatch({ n }: { n: number }) {
  const a = getArchetype(n);
  if (!a) return null;
  return (
    <div className="hd-rule pt-3 grid grid-cols-2 gap-4 text-[14.5px] leading-[1.5]">
      {([["At your best", a.strengths], ["What to watch for", a.shadow]] as const).map(([title, text]) => (
        <div key={title}>
          <h3 className="nm-lead font-bold">{title}</h3>
          <p>{text}</p>
        </div>
      ))}
    </div>
  );
}

function Tile({ values, name, label, onClick }: { values: number[]; name: string; label: string; onClick: () => void }) {
  const size = [42, 42, 42, 40, 30, 25, 21][values.length] ?? 17;
  return (
    <button onClick={onClick} aria-label={label} className="nm-year min-h-[92px] px-1 pt-3 pb-2.5 flex flex-col items-center text-center">
      <span className="nm-lead flex items-center justify-center h-[42px]" style={{ ...HEADING, fontSize: size, lineHeight: 1 }}><Numbers values={values.length ? values : [0]} /></span>
      <span className="block text-[13.5px] leading-[1.25] mt-1">{name}</span>
    </button>
  );
}

// ── Me ──────────────────────────────────────────────────────────────────────

function Me({ profile, positions, hasName, suggestedName, onSaveName, onOpen, onLife }: { profile: Profile; positions: CorePosition[]; hasName: boolean; suggestedName: string; onSaveName: (name: string) => void; onOpen: (open: Open) => void; onLife: () => void }) {
  const life = positions[0].value;
  const expression = positions.find((c) => c.id === "expression");
  const rest = positions.filter((c) => c.id !== "lifePath" && c.id !== "expression");
  const openCore = (id: CoreId) => onOpen({ kind: "core", id });
  return (
    <div className={COLUMNS}>
      <div className="flex flex-col gap-4">
        <NmPair
          line={LIFE_PATH_LINE[life]}
          sides={[
            { number: life, title: CORE_INFO.lifePath.name, note: titleOf(life), label: `Your life path is ${life}, ${theTitle(life)}. Read it.`, onOpen: () => openCore("lifePath") },
            expression
              ? { number: expression.value, title: CORE_INFO.expression.name, note: titleOf(expression.value), label: `Your expression number is ${expression.value}, ${theTitle(expression.value)}. Read it.`, onOpen: () => openCore("expression") }
              : { number: null, title: CORE_INFO.expression.name, note: "Add your name", label: "Add your full birth name to see this number.", onOpen: () => document.querySelector<HTMLElement>("#nm-panel .nm-field")?.focus() },
          ]}
        />
        {!hasName && <AskName start={suggestedName} onSave={onSaveName} />}
        <section className="hd-paper hd-panel">
          <NumberHead n={life} label="Life path, from your birthday" title={titleOf(life)} />
          <div className={`${BODY} mt-3 flex flex-col gap-3`}>
            <p>{getMeaning("lifePath", life)}</p>
            <BestAndWatch n={life} />
            <button onClick={() => openCore("lifePath")} className="nm-link hd-label self-start -mt-2 -mb-2">See what to try</button>
          </div>
        </section>
      </div>
      <div className="flex flex-col gap-4">
        <RightNow profile={profile} onOpen={onOpen} />
        {hasName ? (
          <ListPanel tone="lilac" title="All your numbers">
            <div className="grid grid-cols-3 gap-2 pb-3.5 pt-1">
              {rest.map((c) => (
                <Tile key={c.id} values={[c.value]} name={CORE_INFO[c.id].name} label={`${CORE_INFO[c.id].name}, number ${c.value}, ${theTitle(c.value)}. ${CORE_INFO[c.id].row}.`} onClick={() => openCore(c.id)} />
              ))}
              {deepPositions(profile).map((d) => (
                <Tile key={d.id} values={d.values} name={DEEP_INFO[d.id].name} label={`${DEEP_INFO[d.id].name}, ${d.values.length ? `number ${listed(d.values.map(String))}` : "none"}. ${DEEP_INFO[d.id].row}.`} onClick={() => onOpen({ kind: "deep", id: d.id })} />
              ))}
            </div>
          </ListPanel>
        ) : (
          <ListPanel tone="lilac" title="Also yours">
            {rest.map((c) => (
              <NumberRow key={c.id} n={c.value} main={CORE_INFO[c.id].row} note={`${CORE_INFO[c.id].name}, ${theTitle(c.value)}`} onClick={() => openCore(c.id)} />
            ))}
          </ListPanel>
        )}
        {masterNumbers(profile, hasName).map((m) => (
          <section key={m.value} className="hd-clay hd-panel">
            <NumberHead n={m.value} label="Your master number" title={`In your ${listed(m.places)}`} />
            <div className={`${BODY} mt-3 flex flex-col gap-2.5`}>
              <p>{numberWord(m.value)} is not added down to one digit the way other numbers are, and it asks more of you than they do.</p>
              <p>{getArchetype(m.value)?.essence}</p>
            </div>
          </section>
        ))}
        <ListPanel tone="peach" title="Your life and karma">
          {profile.pinnacles.filter((p) => p.active).map((p) => (
            <NumberRow key="now" n={p.value} main={CHAPTER_TITLE[p.value]} note={`The life period you are in, ${ages(p, true)}`} onClick={onLife} />
          ))}
          {karmicDebts(profile, hasName).map((k) => (
            <NumberRow key={k.value} n={k.value} main={DEBT_INFO[k.value].title} note={`Your karmic debt, in your ${listed(k.places)}`} onClick={onLife} />
          ))}
        </ListPanel>
        <Panel tone="paper" title="New to numerology?">
          <p>Numerology gives every number from one to nine a meaning, and works out yours from your birthday and your name.</p>
          <p>It is not proven by science. Treat it as something to try, and keep the parts that fit you.</p>
        </Panel>
      </div>
    </div>
  );
}

function RightNow({ profile, onOpen }: { profile: Profile; onOpen: (open: Open) => void }) {
  const items: { name: string; n: number; open: Open }[] = [
    { name: "Personal year", n: profile.personalYear, open: { kind: "year", number: profile.personalYear } },
    { name: "Personal month", n: profile.personalMonth, open: { kind: "now", unit: "month" } },
    { name: "Personal day", n: profile.personalDay, open: { kind: "now", unit: "day" } },
  ];
  return (
    <ListPanel tone="peach" title="Right now">
      <div className="nm-now grid grid-cols-3 -mx-2 pb-3">
        {items.map((x) => (
          <button key={x.name} onClick={() => onOpen(x.open)} aria-label={`${x.name}, number ${x.n}. Read it.`} className="min-h-[92px] px-1 flex flex-col items-center justify-center text-center">
            <span className="nm-lead block text-[50px] leading-[0.95]" style={HEADING}>{x.n}</span>
            <span className="block text-[13.5px] leading-[1.25] mt-1">{x.name}</span>
          </button>
        ))}
      </div>
    </ListPanel>
  );
}

// ── My year ─────────────────────────────────────────────────────────────────

const nextNumber = (n: number) => (n === 9 ? 1 : n + 1);
function Year({ profile, thisYear, onOpen }: { profile: Profile; thisYear: number; onOpen: (open: Open) => void }) {
  const mine = profile.personalYear, next = nextNumber(mine);
  const side = (number: number, year: number) => ({
    number, title: String(year), note: YEAR_INFO[number].title,
    label: `Your number for ${year} is ${number}. ${YEAR_INFO[number].title}. Read it.`,
    onOpen: () => onOpen({ kind: "year", number }),
  });
  return (
    <div className={COLUMNS}>
      <NmPair line={YEAR_INFO[mine].line} sides={[side(mine, thisYear), { ...side(next, thisYear + 1), onOpen: () => onOpen({ kind: "year", number: next === 1 ? 10 : next }) }]} />
      <ListPanel tone="peach" title="Your nine years">
        <div className="grid grid-cols-3 gap-2 pb-3.5 pt-1">
          {cycleYears(mine, thisYear).map((y, i) => (
            <button key={y} onClick={() => onOpen({ kind: "year", number: i + 1 })} aria-label={`${y}, number ${i + 1}, ${YEAR_INFO[i + 1].title}`} aria-current={y === thisYear ? "date" : undefined} className="nm-year min-h-[72px]">
              <span className="block text-[36px] leading-[1]" style={HEADING}>{i + 1}</span>
              <span className="block text-[13.5px] mt-0.5">{y}</span>
            </button>
          ))}
        </div>
      </ListPanel>
    </div>
  );
}

// ── My life ─────────────────────────────────────────────────────────────────

type Period = Profile["pinnacles"][number];
/** "Birth to 35", "36 to 44", "54 and on". Inside a sentence the first one is not capital. */
const ages = (p: Period, inside = false) => (p.endAge === null ? `${p.startAge} and on` : p.startAge === 0 ? `${inside ? "birth" : "Birth"} to ${p.endAge}` : `${p.startAge} to ${p.endAge}`);

function Life({ profile, birthDate, hasName, suggestedName, onSaveName, onOpen }: { profile: Profile; birthDate: string; hasName: boolean; suggestedName: string; onSaveName: (name: string) => void; onOpen: (open: Open) => void }) {
  const periods = profile.pinnacles;
  const now = Math.max(0, periods.findIndex((p) => p.active));
  const [picked, setPicked] = useState<number | null>(null);
  const line = useRef<HTMLElement>(null);
  const at = picked ?? now, p = periods[at], after = periods[at + 1];

  /** From the row under the reading, go back up to where the new one starts. */
  function goTo(i: number) {
    setPicked(i);
    document.getElementById(`nm-period-${i}`)?.focus({ preventScroll: true });
    line.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div className={COLUMNS}>
      <div className="flex flex-col gap-4">
        <section ref={line} className="hd-lilac hd-panel" style={{ scrollMarginTop: 140 }}>
          <LifeHeading>Your life in four parts</LifeHeading>
          <p className="text-[14.5px] leading-[1.55] mt-1">Numerology splits a life into four long periods. Your birthday sets the numbers and the ages. Tap one to read it.</p>
          <div role="group" aria-label="Your four life periods" className="nm-line grid grid-cols-4 mt-4 -mx-2">
            {periods.map((x, i) => (
              <button
                key={x.index}
                id={`nm-period-${i}`}
                aria-pressed={i === at}
                aria-controls="nm-period"
                aria-label={`Number ${x.value}, ${CHAPTER_TITLE[x.value]}, ${ages(x, true)}${x.active ? ", you are here" : ""}`}
                onClick={() => setPicked(i)}
                className="nm-stop relative flex flex-col items-center text-center pb-1"
              >
                <span className="h-[72px] flex items-center"><span className="nm-dot" style={HEADING}>{x.value}</span></span>
                <span className="block text-[13px] leading-[1.25] mt-1.5">{ages(x)}</span>
                {x.active && <span className="block text-[13px] leading-[1.25] font-bold">Now</span>}
              </button>
            ))}
          </div>
        </section>

        <section id="nm-period" aria-live="polite" className="hd-paper hd-panel">
          <NumberHead n={p.value} label={chapterWhen(periods, at, birthDate)} title={CHAPTER_TITLE[p.value]} />
          <div className={`${BODY} mt-3 flex flex-col gap-3`}>
            <p>{CHAPTER_LINE[p.value]}</p>
            <div className="hd-rule pt-3">
              <h3 className="nm-lead font-bold">The lesson that comes with it</h3>
              <p>{CHAPTER_LESSON[profile.challenges[at].value].replace(/^./, (c) => c.toUpperCase())}</p>
            </div>
            <button onClick={() => onOpen({ kind: "chapter", index: p.index })} className="nm-link hd-label self-start -mt-2 -mb-2">Read more about this period</button>
          </div>
        </section>

        {after && (
          <section className="hd-peach hd-panel" style={{ paddingTop: 6, paddingBottom: 6 }}>
            <NumberRow n={after.value} main={CHAPTER_TITLE[after.value]} note={chapterWhen(periods, at + 1, birthDate)} onClick={() => goTo(at + 1)} />
          </section>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <Karma profile={profile} hasName={hasName} onOpen={onOpen} />
        {!hasName && <AskName start={suggestedName} onSave={onSaveName} />}
      </div>
    </div>
  );
}

function LifeHeading({ children }: { children: ReactNode }) {
  return <h2 className="text-[21px] leading-[1.2]" style={{ fontFamily: "var(--font-heading)", fontWeight: 400, letterSpacing: "0.06em" }}>{children}</h2>;
}

function Karma({ profile, hasName, onOpen }: { profile: Profile; hasName: boolean; onOpen: (open: Open) => void }) {
  const debts = karmicDebts(profile, hasName), lessons = hasName ? profile.karmicLessons : [];
  return (
    <section className="hd-lilac hd-panel">
      <LifeHeading>Your karma</LifeHeading>
      <p className="text-[14.5px] leading-[1.55] mt-1">Karma here means what you came to work on. A karmic debt is something left to finish. A karmic lesson is a number that no letter in your name carries.</p>
      <div className="nm-list mt-1.5">
        {debts.map((k) => (
          <KarmaRow key={`d${k.value}`} n={k.value} label={`Karmic debt, in your ${listed(k.places)}`} title={DEBT_INFO[k.value].title} line={DEBT_INFO[k.value].line} onClick={() => onOpen({ kind: "debt", number: k.value })} />
        ))}
        {lessons.map((n) => (
          <KarmaRow key={`l${n}`} n={n} label="Karmic lesson, from your name" title={KARMIC_LESSON_INFO[n].title} line={KARMIC_LESSON_INFO[n].line} onClick={() => onOpen({ kind: "lesson", number: n })} />
        ))}
        {!debts.length && <p className="text-[14.5px] leading-[1.55] py-3.5">{hasName ? "You have no karmic debt. It would show up as a 13, 14, 16 or 19 behind one of your main numbers." : "Your birthday carries no karmic debt."}</p>}
        {hasName && !lessons.length && <p className="text-[14.5px] leading-[1.55] py-3.5">You have no karmic lessons, because every number from one to nine is somewhere in your name.</p>}
        {!hasName && <p className="text-[14.5px] leading-[1.55] py-3.5">Add your full birth name to see your karmic lessons, and any debt your name carries.</p>}
      </div>
    </section>
  );
}

function KarmaRow({ n, label, title, line, onClick }: { n: number; label: string; title: string; line: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full py-3.5 flex items-start gap-3 text-left">
      <span aria-hidden="true" className="nm-lead shrink-0 w-[62px] text-[58px] leading-[0.86] pt-1" style={{ ...HEADING, letterSpacing: "-0.02em" }}>{n}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-[13.5px] font-semibold leading-[1.35]">{label}<span className="sr-only">, number {n}</span></span>
        <span className="block text-[22px] leading-[1.15]" style={HEADING}>{title}</span>
        <span className="block text-[14.5px] leading-[1.55] mt-1">{line}</span>
      </span>
      <span aria-hidden="true" className="text-[15px] self-center">→</span>
    </button>
  );
}

// ── The reading that slides up ──────────────────────────────────────────────

function Reading({ open, positions, profile, birthDate, thisYear, now, fullName, system, onClose }: { open: NonNullable<Open>; birthDate: string; positions: CorePosition[]; profile: Profile; thisYear: number; now: Date; fullName: string; system: NumerologySystem; onClose: () => void }) {
  if (open.kind === "year") {
    // Ten stands for the year after a nine, which starts the count again.
    const n = open.number === 10 ? 1 : open.number, y = thisYear + open.number - profile.personalYear;
    return (
      <NmSheet number={n} label={y === thisYear ? `This year, ${y}` : y === thisYear + 1 ? `Next year, ${y}` : String(y)} title={YEAR_INFO[n].title} onClose={onClose}>
        <p>{getMeaning("personalYear", n)}</p>
        <SheetPart title={y < thisYear ? "What that year asked for" : "Try this"}>{getApplication("personalYear", n)}</SheetPart>
        <SheetPart title="Where it comes from">Your birth month and day are added to the year. Your years run from one to nine, and then they start again.</SheetPart>
      </NmSheet>
    );
  }
  if (open.kind === "chapter") {
    const i = profile.pinnacles.findIndex((p) => p.index === open.index);
    const p = profile.pinnacles[i], lesson = profile.challenges[i].value;
    return (
      <NmSheet number={p.value} label={chapterWhen(profile.pinnacles, i, birthDate)} title={CHAPTER_TITLE[p.value]} onClose={onClose}>
        <p>{getMeaning("pinnacle", p.value)}</p>
        <SheetPart title={`Your lesson is to ${CHAPTER_LESSON[lesson]}`}>{getMeaning("challenge", lesson)}</SheetPart>
        <SheetPart title="Try this">{getApplication("pinnacle", p.value)}</SheetPart>
        <SheetPart title="Where it comes from">Numerology calls a life period a pinnacle, and the lesson in it a challenge. {CHAPTER_FROM[i]}</SheetPart>
      </NmSheet>
    );
  }
  if (open.kind === "debt") {
    const k = karmicDebts(profile, !!fullName).find((x) => x.value === open.number);
    if (!k) return null;
    return (
      <NmSheet number={k.value} label={`Karmic debt, in your ${listed(k.places)}`} title={DEBT_INFO[k.value].title} onClose={onClose}>
        <p className="font-semibold mb-2">{DEBT_INFO[k.value].line}</p>
        <p>{KARMIC_DEBT[k.value].text}</p>
        <SheetPart title="Try this">{getApplication("karmicDebt", k.value)}</SheetPart>
        <SheetPart title="Where it comes from">{numberWord(k.value)} turns up on the way when your {listed(k.places)} {k.places.length > 1 ? "numbers are" : "number is"} added down. Numerology reads 13, 14, 16 and 19 as karmic debts.</SheetPart>
      </NmSheet>
    );
  }
  if (open.kind === "lesson") {
    const n = open.number;
    return (
      <NmSheet number={n} label="Karmic lesson, from your name" title={KARMIC_LESSON_INFO[n].title} onClose={onClose}>
        <p className="font-semibold mb-2">{KARMIC_LESSON_INFO[n].line}</p>
        <p>{getMeaning("karmicLesson", n)}</p>
        <SheetPart title="Try this">{getApplication("karmicLesson", n)}</SheetPart>
        <SheetPart title="Where it comes from">Every letter in your name stands for a number from one to nine, and no letter in yours stands for {numberWord(n).toLowerCase()}.</SheetPart>
      </NmSheet>
    );
  }
  if (open.kind === "now") {
    const t = nowInfo(profile, open.unit, now);
    return (
      <NmSheet number={t.value} label={t.when} title={t.title} onClose={onClose}>
        <p className="font-semibold mb-2">{t.about}</p>
        <p>{getApplication(open.unit === "month" ? "personalMonth" : "personalDay", t.value)}</p>
        <SheetPart title="Where it comes from">{t.from}</SheetPart>
      </NmSheet>
    );
  }
  if (open.kind === "deep") {
    const d = deepPositions(profile).find((x) => x.id === open.id);
    return d ? <DeepReading position={d} profile={profile} fullName={fullName} onClose={onClose} /> : null;
  }
  const c = positions.find((x) => x.id === open.id);
  if (!c) return null;
  const info = CORE_INFO[c.id], a = getArchetype(c.value);
  return (
    <NmSheet number={c.value} label={info.name} title={titleOf(c.value)} onClose={onClose}>
      <p className="font-semibold mb-2">{info.about}</p>
      <p>{getMeaning(c.id, c.value)}</p>
      {a && <SheetPart title="At your best">{a.strengths}</SheetPart>}
      {a && <SheetPart title="What to watch for">{a.shadow}</SheetPart>}
      <SheetPart title="Try this">{getApplication(c.id, c.value)}</SheetPart>
      {c.isMaster && <SheetPart title={`${numberWord(c.value)} is a master number`}>Eleven, twenty-two and thirty-three are not added down to one digit, and they ask more of you than the others do.</SheetPart>}
      {c.karmicDebt && <SheetPart title={`${numberWord(c.karmicDebt)} is a karmic debt`}>It shows up while this number is being added down, and it points at something to work on. {KARMIC_DEBT[c.karmicDebt]?.text}</SheetPart>}
      <SheetPart title="Where it comes from">{info.from}{c.id === "expression" || c.id === "soulUrge" || c.id === "personality" ? ` ${nameWorking(fullName, c.id, system)}` : ""}</SheetPart>
    </NmSheet>
  );
}

/** One of the deeper numbers. Some of them are more than one number, and then each gets its own part. */
function DeepReading({ position: { id, values }, profile, fullName, onClose }: { position: DeepPosition; profile: Profile; fullName: string; onClose: () => void }) {
  const info = DEEP_INFO[id], pairs = bridgePairs(profile);
  const heading = (n: number, i: number) => (id === "bridge" ? `${n}, from your ${CORE_INFO[pairs[i].from].name.toLowerCase()} to your ${CORE_INFO[pairs[i].to].name.toLowerCase()}` : `${numberWord(n)}, ${theTitle(n)}`);
  return (
    <NmSheet number={values.length ? values : 0} label={info.row} title={info.name} onClose={onClose}>
      <p className="font-semibold mb-2">{info.about}</p>
      {values.length === 0 && <p>Every number from one to nine is somewhere in your name, so you have no karmic lessons.</p>}
      {values.length === 1 && id !== "bridge" ? (
        <>
          <p>{getMeaning(id, values[0])}</p>
          <SheetPart title="Try this">{getApplication(id, values[0])}</SheetPart>
        </>
      ) : values.map((n, i) => (
        <SheetPart key={i} title={heading(n, i)}>{getMeaning(id, n)} <span className="block mt-2.5"><b>Try this.</b> {getApplication(id, n)}</span></SheetPart>
      ))}
      {id === "maturity" && profile.maturity.isMaster && <SheetPart title={`${numberWord(values[0])} is a master number`}>It is not added down to one digit, and it asks more of you than the others do.</SheetPart>}
      <SheetPart title="Where it comes from">{info.from} {deepWorking(profile, id, fullName)}</SheetPart>
    </NmSheet>
  );
}

// ── Name ────────────────────────────────────────────────────────────────────

/** A box for a whole name. It won't take a name it can't read, and says what to do instead. */
function NameForm({ start, button, label, onSave, onCancel }: { start: string; button: string; label: string; onSave: (name: string) => void; onCancel?: () => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  /** A one-word name they have already been asked about. */
  const [asked, setAsked] = useState("");
  const value = typed ?? start;
  return (
    <form
      noValidate
      className="flex flex-col gap-2.5 mt-1"
      onSubmit={(e) => {
        e.preventDefault();
        const cleaned = value.trim().replace(/\s+/g, " ");
        if (!cleaned) { setProblem("Write your name first."); return; }
        if (!canReadName(cleaned)) { setProblem("Mapped can only read the letters A to Z here. Write your name the way it sounds in English letters."); return; }
        if (!cleaned.includes(" ") && asked !== cleaned) {
          setAsked(cleaned);
          setProblem(`Add your middle and last name too. If ${cleaned} is your whole birth name, press the button again.`);
          return;
        }
        setProblem("");
        onSave(cleaned);
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-[13.5px] font-semibold">{label}</span>
        <input className="nm-field text-base" value={value} onChange={(e) => { setTyped(e.target.value); setProblem(""); }} placeholder="First, middle and last name" autoComplete="off" autoCapitalize="words" spellCheck={false} maxLength={120} aria-invalid={!!problem} />
      </label>
      {problem && <p role="alert" className="text-[14px] font-semibold">{problem}</p>}
      <button type="submit" className="nm-button">{button}</button>
      {onCancel && <button type="button" onClick={onCancel} className="nm-link self-center px-4">Cancel</button>}
    </form>
  );
}

function AskName({ start, onSave }: { start: string; onSave: (name: string) => void }) {
  return (
    <Panel tone="lilac" label="The rest of your numbers are waiting" title="What is your full birth name?">
      <p>Your expression, your soul urge and several more numbers come from the letters of the name you were given at birth. Write your first, middle and last name the way they are on your birth certificate.</p>
      <NameForm start={start} button="See my numbers" label="Full birth name" onSave={onSave} />
      <p className="text-[13.5px] leading-[1.5]">If your name uses another alphabet, write it the way it sounds in English letters.</p>
    </Panel>
  );
}

const capital = (word: string) => word[0] + word.slice(1).toLowerCase();

function Letters({ fullName, system, positions, onSave, onOpen }: { fullName: string; system: NumerologySystem; positions: CorePosition[]; onSave: (name: string) => void; onOpen: (id: CoreId) => void }) {
  const [editing, setEditing] = useState(false);
  const words = nameParts(fullName, system);
  const results = positions.filter((c): c is CorePosition & { id: "expression" | "soulUrge" | "personality" } => c.id !== "lifePath" && c.id !== "birthday");
  return (
    <div className="grid lg:grid-cols-2 gap-4 items-start">
      <Panel tone="lilac" label="Your full birth name" title={fullName}>
        {editing ? (
          <NameForm start={fullName} button="Save" label="Full birth name" onSave={(n) => { setEditing(false); onSave(n); }} onCancel={() => setEditing(false)} />
        ) : (
          <>
            <button onClick={() => setEditing(true)} className="nm-link hd-label self-start -mt-2.5 -mb-1.5">Change your name</button>
            <p>Each letter carries a number from one to nine. The filled letters are vowels.</p>
            <div className="flex flex-col gap-3 mt-1">
              {words.map((w, i) => {
                const sum = w.letters.reduce((s, l) => s + l.value, 0);
                const down = addingDown(sum);
                return (
                  <div key={i}>
                    <div className="flex flex-wrap justify-center gap-[5px]" aria-hidden="true">
                      {w.letters.map((l, j) => (
                        <span key={j} className={`nm-letter ${l.isVowel ? "nm-vowel" : ""}`}>
                          <span className="block text-[22px] leading-[1.1]" style={HEADING}>{l.char}</span>
                          <span className="block text-[13px] font-bold leading-[1.2]">{l.value}</span>
                        </span>
                      ))}
                    </div>
                    <p className="text-center text-[13.5px] mt-1.5">{capital(w.word)} makes {sum}{down ? `, and ${down}` : ""}.</p>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Panel>
      <Panel tone="peach" title="What the letters make">
        <p>Each name is added down on its own first, and then the names are added together.</p>
        <div className="nm-list">
          {results.map((c) => (
            <NumberRow key={c.id} n={c.value} main={`${CORE_INFO[c.id].name}, ${theTitle(c.value)}`} note={nameWorking(fullName, c.id, system)} onClick={() => onOpen(c.id)} />
          ))}
        </div>
      </Panel>
    </div>
  );
}

function OtherName({ fullName, marriedName, birthDate, system, now, onSave }: { fullName: string; marriedName: string; birthDate: string; system: NumerologySystem; now: Date; onSave: (name: string) => void }) {
  const [editing, setEditing] = useState(false);
  const mine = computeNumerology(fullName, birthDate, { system, now });
  const other = marriedName.trim() && canReadName(marriedName) ? computeNumerology(marriedName, birthDate, { system, now }) : null;
  return (
    <Panel tone="clay" label="Married or chosen name" title={other ? marriedName : "See what a new name changes"}>
      {!other && <p>Your birth name is where you start. A name you take on later adds something new to it. Your life path never changes, but the numbers from your name can.</p>}
      {editing ? (
        <NameForm start={marriedName} button="Compare" label="The whole new name" onSave={(n) => { setEditing(false); onSave(n); }} onCancel={() => setEditing(false)} />
      ) : !other || !mine ? (
        <button onClick={() => setEditing(true)} className="nm-button hd-badge mt-1" style={{ background: "var(--hd-accent)", color: "var(--hd-on)" }}>Add a name to compare</button>
      ) : (
        <>
          <div className="flex gap-5 -mt-2 -mb-1">
            <button onClick={() => setEditing(true)} className="nm-link hd-label">Change it</button>
            <button onClick={() => onSave("")} className="nm-link hd-label">Remove it</button>
          </div>
          <div className="lg:grid lg:grid-cols-3 lg:gap-6">
            {(["expression", "soulUrge", "personality"] as const).filter((id) => mine[id].value > 0 && other[id].value > 0).map((id) => {
              const a = mine[id].value, b = other[id].value;
              return (
                <div key={id} className="hd-rule py-3 flex gap-3 items-start">
                  <span aria-hidden="true" className="nm-lead shrink-0 w-[52px] text-[50px] leading-[0.9]" style={HEADING}>{b}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[15px]">{CORE_INFO[id].name}: {a === b ? `still ${numberWord(a).toLowerCase()}` : `${numberWord(a).toLowerCase()} becomes ${numberWord(b).toLowerCase()}`}</p>
                    <p>{a === b ? "This number stays the same with your new name." : `You were ${theTitle(a)}, and this name adds ${theTitle(b)}. ${getArchetype(b)?.essence ?? ""}`}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </Panel>
  );
}
