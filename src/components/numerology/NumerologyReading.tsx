"use client";

/**
 * The numerology reading: a birthday and a name in, the whole page out. It
 * holds no account data, so it can be drawn for anyone.
 *
 *   Core    the wheel of nine with their numbers colored in; a tapped slice
 *           opens its reading in the panel beside it (below it on a phone)
 *   Cycles  the same wheel for their nine-year cycle, then the four chapters
 *   Name    the letters, the working, and a married or chosen name
 *
 * The name numbers need the full birth name. Until someone has saved it, the
 * page asks for it and shows only the two numbers that come from the birthday:
 * a first name on its own gives three wrong ones.
 */

import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { computeNumerology, nameParts, type NumerologySystem } from "@/lib/numerology";
import { getArchetype, getMeaning, KARMIC_DEBT } from "@/lib/numerologyMeanings";
import { getApplication } from "@/lib/numerologyApplications";
import {
  CHAPTER_LESSON, CHAPTER_TITLE, CORE_INFO, LIFE_PATH_LINE, NUMBER_WORD, YEAR_WORD,
  addingDown, andList, canReadName, corePositions, coreSlices, cycleYears, heavyNumbers, nameWorking, numberArt, numberWord, sliceOf,
  type CoreId, type CorePosition,
} from "@/lib/numerologyWheel";
import { greetingNameSize } from "@/lib/greeting";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import NmWheel, { NmCloseUp, type NmSlice } from "./NmWheel";
import "@/components/humanDesign/humanDesign.css";
import "./numerology.css";

const TABS = ["core", "cycles", "name"] as const;
type PageTab = (typeof TABS)[number];
const TAB_LABEL: Record<PageTab, string> = { core: "Core", cycles: "Cycles", name: "Name" };

type Tone = "paper" | "plum" | "peach" | "lilac" | "clay";
const HEADING = { fontFamily: "var(--font-display)", fontWeight: 400 } as const;
const BODY = "text-[14.5px] leading-[1.65]";
const SPLIT = "lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-7 lg:items-start";

const titleOf = (n: number) => getArchetype(n)?.title ?? `The ${numberWord(n)}`;
/** "The Nurturer" inside a sentence or after a comma. */
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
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
  const [tab, setTab] = useState<PageTab>("core");
  /** The core number whose reading is open: one position, or every position in a slice. */
  const [open, setOpen] = useState<Open>(null);
  const [year, setYear] = useState<number | null>(null);
  const headerHeight = useHeaderHeight();
  const tabRow = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const reading = useRef<HTMLDivElement>(null);

  const hasName = !!fullName.trim() && canReadName(fullName);
  const profile = useMemo(() => computeNumerology(hasName ? fullName : "", birthDate, { system, now }), [hasName, fullName, birthDate, system, now]);
  if (!profile) return null;

  const positions = corePositions(profile, hasName);

  function chooseTab(next: PageTab, focus = false) {
    // Pressing the tab you are on goes back to its whole wheel.
    if (next === tab) { setOpen(null); setYear(null); }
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
    const next = e.key === "ArrowRight" ? TABS[(i + 1) % 3]
      : e.key === "ArrowLeft" ? TABS[(i + 2) % 3]
      : e.key === "Home" ? TABS[0]
      : e.key === "End" ? TABS[2] : null;
    if (!next) return;
    e.preventDefault();
    chooseTab(next, true);
  }

  /**
   * After a tap, start the reading from its top (it may have opened, or turned
   * to another number, while they were further down) and say its title to a
   * screen reader.
   */
  function showReading() {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const under = tabRow.current?.getBoundingClientRect().bottom ?? 0;
      if (panel.current && panel.current.getBoundingClientRect().top < under - 1) panel.current.scrollIntoView({ block: "start" });
      reading.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    }));
  }

  function openSlice(digit: number) { setOpen({ digit }); showReading(); }
  function openPosition(id: CoreId) {
    const at = positions.find((c) => c.id === id);
    if (!at) return;
    setTab("core");
    setOpen({ digit: sliceOf(at.value), only: id });
    showReading();
  }
  function backToAll() {
    setOpen(null);
    requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "start" }));
  }
  function openThisYear() { setYear(null); chooseTab("cycles"); }
  function wholeCycle() { setYear(null); requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "start" })); }

  const jump = { scrollMarginTop: headerHeight + 66 };
  /** The pinned row is 70px tall, so the close-up sits just under it. */
  const pinned = { top: headerHeight + 66 };

  return (
    <main className="nm-page hd relative flex-1 flex flex-col px-4 pt-4 lg:pt-6 pb-8 max-w-lg lg:max-w-[920px] mx-auto w-full">
      <header className="text-center pb-1">
        <h1 className="flex flex-col items-center">
          <span className="text-[24px] lg:text-[28px] leading-[1.1] tracking-[0.14em] uppercase" style={{ fontFamily: "var(--font-greeting)", fontWeight: 400 }}>Your numbers.</span>
          {firstName && (
            <span className="leading-[1.18] mt-1 max-w-full break-words" style={{ fontFamily: "var(--font-script)", fontWeight: 400, color: "var(--nm-name)", fontSize: greetingNameSize(firstName) - 8 }}>{firstName}</span>
          )}
        </h1>
      </header>

      {/* The pinned row */}
      <div ref={tabRow} className="sticky z-[30] py-2" style={{ top: headerHeight }}>
        <div role="tablist" aria-label="Parts of your numbers" onKeyDown={onTabKey} className="hd-tabs flex gap-1 p-1 rounded-[15px]" style={{ background: "var(--hd-row)", border: "1px solid rgba(240,180,156,0.55)", boxShadow: "0 6px 18px rgba(8,10,22,0.35)" }}>
          {TABS.map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                id={`nm-tab-${t}`}
                role="tab"
                aria-selected={active}
                aria-controls="nm-panel"
                tabIndex={active ? 0 : -1}
                onClick={() => chooseTab(t)}
                className="flex-1 min-h-[44px] rounded-[11px] text-[14.5px] font-semibold transition-colors"
                style={{ background: active ? "var(--hd-lead)" : "transparent", color: active ? "#14110E" : "#efe9f6" }}
              >
                {TAB_LABEL[t]}
              </button>
            );
          })}
        </div>
      </div>

      <div ref={panel} id="nm-panel" role="tabpanel" aria-labelledby={`nm-tab-${tab}`} className="pt-1" style={jump}>
        {tab === "core" && (
          <div className="flex flex-col gap-3">
            <div className={SPLIT}>
              <WheelColumn
                slices={coreWheelSlices(positions, profile.personalYear, hasName)}
                middle={coreMiddle(positions, open)}
                picked={open?.digit ?? null}
                label="Your numbers on a wheel of nine"
                hint="Tap a colored slice to read that number."
                top={pinned}
                onPick={openSlice}
                onBack={backToAll}
              />
              <div ref={reading} className="flex flex-col gap-3">
                {!hasName && !open && <AskName start={suggestedName} onSave={(name) => { onSaveName(name); backToAll(); }} />}
                {open
                  ? <SliceReading open={open} complete={hasName} positions={positions} personalYear={profile.personalYear} onBack={backToAll} onYear={openThisYear} />
                  : <AllNumbers positions={positions} personalYear={profile.personalYear} onOpen={openPosition} onYear={openThisYear} />}
              </div>
            </div>
            <Heavy positions={positions} />
            <Panel tone="paper" title="New to numerology?">
              <p>Numerology gives every number from one to nine a meaning, and works out yours from your birthday and your name.</p>
              <p>It is not proven by science. Treat it as something to try, and keep the parts that fit you.</p>
            </Panel>
          </div>
        )}

        {tab === "cycles" && (
          <div className="flex flex-col gap-3">
            <div className={SPLIT}>
              <WheelColumn
                slices={yearWheelSlices(profile.personalYear, now.getFullYear())}
                middle={{ label: year ? String(now.getFullYear() + year - profile.personalYear) : "This year", number: year ?? profile.personalYear }}
                picked={year}
                label="Your nine-year cycle"
                hint="Your years run from one to nine, then start again. Tap a year to read it."
                top={pinned}
                onPick={(n) => { setYear(n); showReading(); }}
                onBack={wholeCycle}
              />
              <div ref={reading}>
                <YearReading closeUp={year != null} number={year ?? profile.personalYear} personalYear={profile.personalYear} thisYear={now.getFullYear()} />
              </div>
            </div>
            <Chapters profile={profile} />
          </div>
        )}

        {tab === "name" && (
          <div className="flex flex-col gap-3">
            {hasName
              ? <Letters fullName={fullName} system={system} positions={positions} onSave={onSaveName} onOpen={openPosition} />
              : <AskName start={suggestedName} onSave={onSaveName} />}
            {hasName && <OtherName fullName={fullName} marriedName={marriedName} birthDate={birthDate} system={system} now={now} onSave={onSaveMarriedName} />}
          </div>
        )}
      </div>
    </main>
  );
}

// ── Building blocks ─────────────────────────────────────────────────────────

function Panel({ tone, label, title, art, artOnPhone = true, children }: { tone: Tone; label?: string; title: string; art?: number; artOnPhone?: boolean; children: ReactNode }) {
  return (
    <section className={`hd-${tone} hd-panel relative`}>
      {art != null && <Art n={art} size={76} className={`float-right ml-3 -mt-1 -mr-1 ${artOnPhone ? "" : "hidden lg:block"}`} />}
      {label && <p className="hd-label text-[13px] font-semibold mb-1">{label}</p>}
      <h2 tabIndex={-1} className="text-[28px] leading-[1.1] outline-none" style={HEADING}>{title}</h2>
      <div className={`${BODY} mt-2 flex flex-col gap-2.5`} style={{ clear: art != null ? "right" : undefined }}>{children}</div>
    </section>
  );
}

function Art({ n, size, className = "" }: { n: number; size: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={numberArt(n)} alt="" width={size} height={size} className={`shrink-0 object-contain ${className}`} style={{ width: size, height: size }} />;
}

/**
 * The wheel beside its reading. On a phone, a tapped slice moves in close and
 * stays under the pinned row while its reading scrolls; once the reading ends
 * the close-up scrolls away with it. On a laptop the whole wheel stays put.
 */
function WheelColumn({ slices, middle, picked, label, hint, top, onPick, onBack }: { slices: NmSlice[]; middle: { label: string; number: number }; picked: number | null; label: string; hint: string; top: CSSProperties; onPick: (digit: number) => void; onBack: () => void }) {
  return (
    <>
      {picked != null && (
        <div className="lg:hidden sticky z-[20] mb-3" style={top}>
          <NmCloseUp slices={slices} picked={picked} onPick={onPick} onBack={onBack} />
        </div>
      )}
      <div className={`${picked != null ? "hidden lg:block" : ""} lg:sticky`} style={top}>
        <NmWheel slices={slices} middle={middle} picked={picked} onPick={onPick} label={label} />
        <p className="text-center text-[14px] leading-[1.45] pt-2.5 pb-3 px-3">{hint}</p>
      </div>
    </>
  );
}

/** A part of a panel under a hairline, with its own small heading. */
function Sub({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="hd-rule pt-3">
      <h3 className="hd-label text-[14px] font-semibold">{label}</h3>
      <p>{children}</p>
    </div>
  );
}

function NumberRow({ n, small, main, note, onClick }: { n: number; small: string; main: string; note?: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="hd-rule w-full min-h-[60px] py-2 flex items-center gap-3 text-left">
      <Art n={n} size={44} />
      <span className="flex-1 min-w-0">
        <span className="hd-label block text-[13px] leading-[1.35]">{small}</span>
        <span className="block text-[15px] leading-[1.35] font-semibold">{main}</span>
        {note && <span className="block text-[13.5px] leading-[1.4]">{note}</span>}
      </span>
      <span aria-hidden="true" className="text-[25px] leading-none" style={HEADING}>{n}</span>
      <span aria-hidden="true" className="hd-label text-[18px]">›</span>
    </button>
  );
}

// ── Core ────────────────────────────────────────────────────────────────────

type Open = { digit: number; only?: CoreId } | null;

function coreWheelSlices(positions: CorePosition[], personalYear: number, complete: boolean): NmSlice[] {
  return coreSlices(positions).map(({ digit, positions: mine, numbers }) => {
    const isYear = digit === personalYear;
    const names = mine.map((c) => CORE_INFO[c.id].name);
    const spoken = [
      ...mine.map((c) => `your ${CORE_INFO[c.id].name.toLowerCase()} number is ${c.value}`),
      ...(isYear ? ["it is your number for this year"] : []),
    ];
    return {
      digit,
      art: numbers[0],
      number: numbers.join(" · "),
      word: NUMBER_WORD[numbers[0]],
      ring: !mine.length ? (isYear ? "This year" : "") : names.length === 1 ? names[0] : `${names[0]} + ${names.length - 1}`,
      strong: mine.length > 0,
      tone: mine.length ? CORE_INFO[mine[0].id].tone : undefined,
      label: `${numberWord(digit)}, ${NUMBER_WORD[numbers[0]].toLowerCase()}. ${spoken.length ? upperFirst(`${andList(spoken)}.`) : complete ? "Not one of your main numbers." : "Not one of your numbers so far."}`,
    };
  });
}

function coreMiddle(positions: CorePosition[], open: Open): { label: string; number: number } {
  const picked = open ? positions.find((c) => (open.only ? c.id === open.only : sliceOf(c.value) === open.digit)) : positions[0];
  return picked ? { label: CORE_INFO[picked.id].name, number: picked.value } : { label: "Number", number: open!.digit };
}

/** What shows before anything is tapped: the life path in a sentence, and every number as a question. */
function AllNumbers({ positions, personalYear, onOpen, onYear }: { positions: CorePosition[]; personalYear: number; onOpen: (id: CoreId) => void; onYear: () => void }) {
  const [life, ...rest] = positions;
  return (
    <Panel tone="peach" label="Life path · your main number" title={`${numberWord(life.value)}, ${theTitle(life.value)}`}>
      <p>{LIFE_PATH_LINE[life.value]}</p>
      <button onClick={() => onOpen("lifePath")} className="nm-link hd-label self-start -mt-1.5 -mb-1">Read more about your {numberWord(life.value).toLowerCase()}</button>
      <div>
        {rest.map((c) => (
          <NumberRow key={c.id} n={c.value} small={CORE_INFO[c.id].question} main={`${CORE_INFO[c.id].name}, ${theTitle(c.value)}`} onClick={() => onOpen(c.id)} />
        ))}
        <NumberRow n={personalYear} small="What is this year for?" main={`Personal year, ${theTitle(personalYear)}`} onClick={onYear} />
      </div>
    </Panel>
  );
}

function SliceReading({ open, complete, positions, personalYear, onBack, onYear }: { open: NonNullable<Open>; complete: boolean; positions: CorePosition[]; personalYear: number; onBack: () => void; onYear: () => void }) {
  const mine = positions.filter((c) => (open.only ? c.id === open.only : sliceOf(c.value) === open.digit));
  const yearToo = !open.only && open.digit === personalYear;
  return (
    <>
      {mine.map((c) => {
        const info = CORE_INFO[c.id], a = getArchetype(c.value);
        return (
          <Panel key={c.id} tone={info.tone} label={`${info.name} · ${info.from}`} title={`${numberWord(c.value)}, ${theTitle(c.value)}`} art={c.value} artOnPhone={false}>
            <p className="font-semibold">{info.about}</p>
            <p>{getMeaning(c.id, c.value)}</p>
            {a && (
              <div className="hd-rule pt-3 grid grid-cols-2 gap-4">
                <div><h3 className="hd-label text-[14px] font-semibold">At its best</h3><p>{a.strengths}</p></div>
                <div><h3 className="hd-label text-[14px] font-semibold">Growth edge</h3><p>{a.shadow}</p></div>
              </div>
            )}
            <Sub label="Try this">{getApplication(c.id, c.value)}</Sub>
          </Panel>
        );
      })}
      {!mine.length && (
        <Panel tone="paper" label={complete ? "Not one of your main numbers" : "Not one of your numbers so far"} title={`${numberWord(open.digit)}, ${theTitle(open.digit)}`} art={open.digit} artOnPhone={false}>
          <p>{getArchetype(open.digit)?.essence}</p>
        </Panel>
      )}
      {yearToo && (
        <button onClick={onYear} className="hd-paper hd-panel text-left w-full flex items-center gap-3" style={{ padding: "14px 18px" }}>
          <span className={`${BODY} flex-1`}>{numberWord(personalYear)} is also your number for this year. <span className="hd-label font-semibold underline">Read your year</span></span>
        </button>
      )}
      <button onClick={onBack} className="nm-link self-center px-4">Back to all your numbers</button>
    </>
  );
}

/** Master numbers and karmic debts, each explained once. */
function Heavy({ positions }: { positions: CorePosition[] }) {
  const heavy = heavyNumbers(positions);
  if (!heavy.length) return null;
  const kinds = { master: heavy.some((h) => h.kind === "master"), karmic: heavy.some((h) => h.kind === "karmic") };
  const text = (h: (typeof heavy)[number]) => (h.kind === "master" ? getArchetype(h.number)?.essence : KARMIC_DEBT[h.number]?.text);
  const one = heavy.length === 1;
  return (
    <Panel
      tone="plum"
      label={kinds.master && kinds.karmic ? "Master numbers and karmic debts" : kinds.master ? (one ? "Master number" : "Master numbers") : one ? "Karmic debt" : "Karmic debts"}
      title={one ? `${numberWord(heavy[0].number)}, in your ${heavy[0].where}` : "Numbers that ask more of you"}
    >
      {kinds.master && <p>Eleven, twenty-two and thirty-three are called master numbers. They are not added down to one digit, and they ask more of you than the others do.</p>}
      {kinds.karmic && <p>Thirteen, fourteen, sixteen and nineteen are called karmic debts. One shows up while a number is being added down, and it points at something to work on.</p>}
      {one ? <p>{text(heavy[0])}</p> : heavy.map((h) => <Sub key={`${h.kind}${h.number}`} label={`${numberWord(h.number)}, in your ${h.where}`}>{text(h)}</Sub>)}
    </Panel>
  );
}

// ── Cycles ──────────────────────────────────────────────────────────────────

function yearWheelSlices(personalYear: number, thisYear: number): NmSlice[] {
  return cycleYears(personalYear, thisYear).map((y, i) => {
    const n = i + 1, now = y === thisYear;
    return {
      digit: n, art: n, number: String(n), word: YEAR_WORD[n].word, ring: String(y), strong: now,
      tone: now ? "clay" : y === thisYear + 1 ? "peach" : undefined,
      label: `${y}${now ? ", this year" : ""}. Number ${n}, ${YEAR_WORD[n].title}.`,
    };
  });
}

function YearReading({ number, personalYear, thisYear, closeUp }: { closeUp: boolean; number: number; personalYear: number; thisYear: number }) {
  const y = thisYear + number - personalYear;
  const now = y === thisYear;
  const next = personalYear === 9 ? 1 : personalYear + 1;
  return (
    <Panel tone="peach" label={now ? `This year · ${y}` : y === thisYear + 1 ? `Next year · ${y}` : String(y)} title={`${numberWord(number)}, ${YEAR_WORD[number].title}`} art={number} artOnPhone={!closeUp}>
      <p>{getMeaning("personalYear", number)}</p>
      <Sub label={y < thisYear ? "What that year asked for" : "Try this"}>{getApplication("personalYear", number)}</Sub>
      {now && <Sub label="Next year, from January 1">Your number for {thisYear + 1} is {numberWord(next).toLowerCase()}, {YEAR_WORD[next].title}.</Sub>}
    </Panel>
  );
}

function Chapters({ profile }: { profile: NonNullable<ReturnType<typeof computeNumerology>> }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Panel tone="lilac" label="Your whole life" title="Four long chapters">
      <p>Your life divides into four chapters. Each one has an opportunity, which is the big number, and a lesson that keeps coming up. Tap one to read it.</p>
      <div>
        {profile.pinnacles.map((p, i) => {
          const lesson = profile.challenges[i].value;
          const age = p.endAge === null ? `${p.startAge} and on` : p.startAge === 0 ? `Birth to ${p.endAge}` : `${p.startAge} to ${p.endAge}`;
          const isOpen = open === p.index;
          return (
            <div key={p.index}>
              <button onClick={() => setOpen(isOpen ? null : p.index)} aria-expanded={isOpen} aria-controls={`nm-chapter-${p.index}`} className="hd-rule w-full min-h-[64px] py-2.5 flex items-center gap-3 text-left">
                <Art n={p.value} size={44} />
                <span className="flex-1 min-w-0">
                  <span className="hd-label block text-[13px] leading-[1.35] font-semibold">{age}{p.active ? " · you are here" : ""}</span>
                  <span className="block text-[15px] leading-[1.35] font-semibold">{CHAPTER_TITLE[p.value]}</span>
                  <span className="block text-[13.5px] leading-[1.4]">Your lesson is to {CHAPTER_LESSON[lesson]}</span>
                </span>
                <span aria-hidden="true" className="text-[25px] leading-none" style={HEADING}>{p.value}</span>
                <span aria-hidden="true" className="hd-label text-[18px] transition-transform" style={{ transform: isOpen ? "rotate(90deg)" : "none" }}>›</span>
              </button>
              <div id={`nm-chapter-${p.index}`} hidden={!isOpen} className="pb-4">
                <div className="flex flex-col gap-2.5">
                  <p>{getMeaning("pinnacle", p.value)}</p>
                  <Sub label={`The lesson · ${lesson}`}>{getMeaning("challenge", lesson)}</Sub>
                  <Sub label="Try this">{getApplication("pinnacle", p.value)}</Sub>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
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
    <Panel tone="lilac" label="Three numbers are waiting" title="What is your full birth name?">
      <p>Your expression, soul urge and personality come from every letter of the name you were given at birth. Write your first, middle and last name the way they are on your birth certificate.</p>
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
    <div className="grid lg:grid-cols-2 gap-3 items-start">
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
        <div>
          {results.map((c) => (
            <NumberRow key={c.id} n={c.value} small={nameWorking(fullName, c.id, system)} main={`${CORE_INFO[c.id].name}, ${theTitle(c.value)}`} onClick={() => onOpen(c.id)} />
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
    <Panel tone="plum" label="Married or chosen name" title={other ? marriedName : "See what a new name changes"}>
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
                  <Art n={b} size={44} />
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
