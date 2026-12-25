"use client";

/**
 * Human Design: a personal reading worked out from the birth date, exact time
 * and place. Written for someone who has never seen one of these charts:
 *
 *   1. a night sky with a small picture of their chart, their name lettered as
 *      on Home, and their type in one sentence
 *   2. what human design is and three things to do with it
 *   3. a pinned row (Type, Centers, Gates) with the full reading under it, each
 *      part on its own colored panel (colors: humanDesign.css)
 *
 * Without a birth time there is no reading at all, only what is missing and
 * where to add it: a guess of noon gets the type, authority or profile wrong
 * for nearly half of people.
 *
 * Reached from the menu at /human-design.
 */

import { chosenNameOf } from "@/lib/chosenName";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { resolveOwnBirthZone } from "@/lib/chartSystemSync";
import { useBirthTime } from "@/components/BirthTimeProvider";
import InfoSheet from "@/components/InfoSheet";
import HdBodyGraph, { CENTERS, type HdPick } from "@/components/humanDesign/HdBodyGraph";
import { greetingNameSize } from "@/lib/greeting";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import { computeHumanDesign, type HumanDesignProfile, type Activation } from "@/lib/humanDesign/engine";
import {
  CENTER_NAMES, CENTER_ORDER, CHANNELS, GATE_TO_CENTER, HD_BODIES, TYPE_SHARE_PERCENT, type CenterId,
} from "@/lib/humanDesign/data";
import { DECIDING_STEP, HD_INTRO, STRATEGY_STEP, TYPE_IN_ONE_LINE } from "@/lib/humanDesign/howToUse";
import { CIRCUIT_GROUPS, circuitOf } from "@/lib/humanDesign/circuits";
import {
  getGate,
  getChannel,
  getCenter,
  getTypeContent,
  getAuthorityContent,
  getProfileContent,
  getLineArchetype,
} from "@/lib/humanDesign/content";
import "@/components/humanDesign/humanDesign.css";

interface ChartRow {
  birthDate: string;
  birthTime: string;
  latitude: number | null;
  longitude: number | null;
  unknownTime: boolean;
  name: string;
  place: string;
  /** The chart's stored birth time zone (see lib/astro/birthTimezone). */
  timezone?: string | null;
}

/** Astronomical glyphs for the Design / Personality activation columns.
 *  U+FE0E forces monochrome text presentation (not color-emoji). */
const PLANET_GLYPH: Record<string, string> = {
  Sun: "\u2609\uFE0E", Earth: "\u2295\uFE0E", "North Node": "\u260A\uFE0E", "South Node": "\u260B\uFE0E", Moon: "\u263D\uFE0E",
  Mercury: "\u263F\uFE0E", Venus: "\u2640\uFE0E", Mars: "\u2642\uFE0E", Jupiter: "\u2643\uFE0E", Saturn: "\u2644\uFE0E",
  Uranus: "\u2645\uFE0E", Neptune: "\u2646\uFE0E", Pluto: "\u2647\uFE0E",
};

/** Symbol font stack for line-art glyphs (matches ChartWheel / the design's --a-glyph). */
const GLYPH_FONT = "'Noto Sans Symbols', 'Noto Sans Symbols 2', 'Segoe UI Symbol', serif";

/** Each center's color in the drawing, so the list and the drawing match. */
const CENTER_COLOR = Object.fromEntries(CENTERS.map((c) => [c.id, c.color])) as Record<CenterId, string>;

/** What each center is about, in a few words. */
const CENTER_ABOUT: Record<CenterId, string> = {
  head: "Questions and inspiration", ajna: "Thinking and opinions", throat: "Speaking and acting", g: "Love and direction",
  heart: "Willpower and self-worth", sacral: "Energy for work and life", solarPlexus: "Feelings and moods", spleen: "Instinct and safety", root: "Pressure and drive",
};

const TABS = ["type", "centers", "gates"] as const;
type PageTab = (typeof TABS)[number];

const TAB_LABEL: Record<PageTab, string> = { type: "Type", centers: "Centers", gates: "Gates" };

/** The two moments a chart is made from, named so they mean something. */
const SIDE = {
  personality: { label: "Conscious", when: "The day you were born" },
  design: { label: "Unconscious", when: "About three months before" },
} as const;

/** A panel's color. The class sets the text, line and accent colors inside it. */
type GoTo = (tab: PageTab, id: string) => void;
type Tone = "paper" | "plum" | "peach" | "lilac" | "clay";
const HEADING = { fontFamily: "var(--font-display)", fontWeight: 400 } as const;
const BODY = "text-[14.5px] leading-[1.65]";

/** "HH:MM:SS" and "HH:MM" both appear in stored charts. */
const hhmm = (t: unknown) => String(t ?? "").slice(0, 5);

export default function HumanDesignPageContent() {
  const { precision } = useBirthTime();
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [row, setRow] = useState<ChartRow | null>(null);
  const [name, setName] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stale = false;
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      let metaName = "";
      if (session?.user) {
        metaName = chosenNameOf(session.user) || "";
        const { data, error } = await supabase
          .from("charts")
          .select("name, birth_date, birth_time, latitude, longitude, unknown_time, city_name, timezone")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (stale) return;
        // A dropped connection is not the same as having no chart. Saying
        // "add your birth details" to someone who already did is wrong.
        if (error) {
          setStatus("failed");
          return;
        }
        if (data) {
          // A chart saved before zones were stored gets its real one first:
          // an hour's error can change the type.
          const timezone = await resolveOwnBirthZone(session.user.id, data);
          if (stale) return;
          setRow({
            birthDate: data.birth_date,
            birthTime: hhmm(data.birth_time),
            latitude: data.latitude,
            longitude: data.longitude,
            unknownTime: !!data.unknown_time || !data.birth_time,
            name: data.name,
            place: (data.city_name as string) || "",
            timezone,
          });
          setName(metaName || data.name || "");
          setStatus("ready");
          return;
        }
      }
      try {
        const stored = sessionStorage.getItem("chartResult");
        if (stored) {
          const p = JSON.parse(stored);
          setRow({
            birthDate: p.birthDate,
            birthTime: hhmm(p.birthTime),
            latitude: p.latitude,
            longitude: p.longitude,
            unknownTime: !!p.unknownTime || !p.birthTime,
            name: p.name,
            place: p.cityName || p.city_name || p.place || "",
            timezone: p.timezone,
          });
          setName(metaName || p.name || "");
        }
      } catch {
        /* ignore */
      }
      setStatus("ready");
    }
    load().catch(() => { if (!stale) setStatus("failed"); });
    return () => { stale = true; };
  }, [attempt]);

  const hd: HumanDesignProfile | null = useMemo(() => {
    if (!row || row.unknownTime || row.latitude == null || row.longitude == null) return null;
    return computeHumanDesign({
      birthDate: row.birthDate,
      birthTime: row.birthTime,
      latitude: row.latitude,
      longitude: row.longitude,
      timezone: row.timezone,
    });
  }, [row]);

  if (status === "loading") {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div
          className="w-6 h-6 border-2 rounded-full animate-spin"
          style={{ borderColor: "rgba(201,169,97,0.3)", borderTopColor: "var(--brass)" }}
          role="status"
          aria-label="Loading"
        />
      </main>
    );
  }

  if (status === "failed") {
    return (
      <Notice title="Your chart did not load" button="Try again" onClick={() => { setStatus("loading"); setAttempt((n) => n + 1); }}>
        <p>Your birth details are safe. Check your connection and try again.</p>
      </Notice>
    );
  }

  const firstName = (name || row?.name || "").trim().split(" ")[0];

  if (row?.unknownTime) {
    return (
      <main className={PAGE}>
        <Hero name={firstName} birthLine={formatBirthLine(row)} />
        <NeedsBirthTime />
      </main>
    );
  }

  if (!hd || !row) {
    return (
      <Notice title="Human design" button="Add my birth details" href="/chart/new">
        <p>{HD_INTRO}</p>
        <p>To make your chart, Mapped needs the date, the exact time and the place you were born.</p>
      </Notice>
    );
  }

  return (
    <Reading
      hd={hd}
      name={firstName}
      birthLine={formatBirthLine(row)}
      estimatedTime={precision === "approximate" || precision === "rectified"}
    />
  );
}

/** Some readings open by repeating their own title. The title is already above. */
function withoutLead(title: string, body?: string): string | undefined {
  return body?.startsWith(`${title}. `) ? body.slice(title.length + 2) : body;
}

// `relative` keeps the screen-reader-only labels inside the page's scroller.
const PAGE = "hd relative flex-1 flex flex-col px-4 lg:pt-6 pb-8 max-w-lg lg:max-w-[920px] mx-auto w-full";

// ── The reading ─────────────────────────────────────────────────────────────

function Reading({ hd, name, birthLine, estimatedTime }: { hd: HumanDesignProfile; name: string; birthLine: string; estimatedTime: boolean }) {
  const [tab, setTab] = useState<PageTab>("type");
  const [pick, setPick] = useState<HdPick | null>(null);
  const headerHeight = useHeaderHeight();
  const tabRow = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const openPick = useCallback((p: HdPick) => {
    opener.current = document.activeElement as HTMLElement | null;
    setPick(p);
  }, []);
  const closePick = useCallback(() => {
    setPick(null);
    opener.current?.focus?.({ preventScroll: true });
  }, []);

  function chooseTab(next: PageTab, focus = false) {
    setTab(next);
    if (focus) document.getElementById(`hd-tab-${next}`)?.focus({ preventScroll: true });
    // Deep in one tab, a switch would land in the middle of the next one.
    // Start it from its top, just under the pinned row.
    requestAnimationFrame(() => {
      const top = panel.current?.getBoundingClientRect().top;
      const rowBottom = tabRow.current?.getBoundingClientRect().bottom;
      if (top != null && rowBottom != null && top < rowBottom) panel.current!.scrollIntoView({ block: "start" });
    });
  }

  /** From "How it all fits together" to the part it names. */
  function goTo(next: PageTab, id: string) {
    setTab(next);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.getElementById(id);
      el?.scrollIntoView({ block: "start" });
      el?.focus({ preventScroll: true });
    }));
  }

  function onTabKey(e: React.KeyboardEvent) {
    const i = TABS.indexOf(tab);
    const next = e.key === "ArrowRight" ? TABS[(i + 1) % 3]
      : e.key === "ArrowLeft" ? TABS[(i + 2) % 3]
      : e.key === "Home" ? TABS[0]
      : e.key === "End" ? TABS[2] : null;
    if (!next) return;
    e.preventDefault();
    chooseTab(next, true);
  }

  return (
    <main className={PAGE}>
      <Hero name={name} birthLine={birthLine} hd={hd} onChart={() => { chooseTab("centers"); panel.current?.scrollIntoView({ block: "start" }); }} />

      {estimatedTime && (
        <p className="hd-paper hd-panel mt-3.5 text-[13.5px] leading-relaxed">
          Your birth time is an estimate, so parts of this could change once you know the exact time. You can{" "}
          <Link href="/account#birth-time" className="hd-label underline font-semibold">update it in your account</Link>.
        </p>
      )}

      {/* What this is, and what to do with it */}
      <div className="mt-3.5">
        <Panel tone="paper" title="New to human design?">
          <p>{HD_INTRO}</p>
          <p>Here is how to use yours. Try it on small decisions first.</p>
          <ol className="mt-1.5 flex flex-col lg:grid lg:grid-cols-3 gap-3.5 lg:gap-6">
            <Step n={1} title="When something comes up">{STRATEGY_STEP[hd.type]}</Step>
            <Step n={2} title="When you decide">{DECIDING_STEP[hd.authority]}</Step>
            <Step n={3} title="How you can tell">
              A feeling of {hd.signature.toLowerCase()} means you are on track. When you notice {hd.notSelf.toLowerCase()}, go back to the first two steps.
            </Step>
          </ol>
          <p className="hd-rule pt-3 mt-1 text-[13.5px]">Human design is not proven by science. Treat it as something to try, and keep the parts that fit you.</p>
        </Panel>
      </div>

      {/* The pinned row */}
      <div ref={tabRow} className="sticky z-[30] py-2 mt-1.5 mb-1" style={{ top: headerHeight }}>
        <div role="tablist" aria-label="Parts of your human design" onKeyDown={onTabKey} className="hd-tabs flex gap-1 p-1 rounded-[15px]" style={{ background: "var(--hd-row)", border: "1px solid rgba(240,180,156,0.55)", boxShadow: "0 6px 18px rgba(8,10,22,0.35)" }}>
          {TABS.map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                id={`hd-tab-${t}`}
                role="tab"
                aria-selected={active}
                aria-controls="hd-panel"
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

      <div ref={panel} id="hd-panel" role="tabpanel" aria-labelledby={`hd-tab-${tab}`} style={{ scrollMarginTop: headerHeight + 78, "--hd-jump": `${headerHeight + 78}px` } as React.CSSProperties}>
        {tab === "type" && <TypeTab hd={hd} goTo={goTo} />}
        {tab === "centers" && <CentersTab hd={hd} onPick={openPick} />}
        {tab === "gates" && <GatesTab hd={hd} onPick={openPick} />}
      </div>

      <AskDolly hd={hd} />

      <InfoSheet
        isOpen={!!pick}
        onClose={closePick}
        eyebrow={pick?.kind === "center" ? `${hd.definedCenters.includes(pick.id) ? "Colored" : "Open"} center` : pick ? `Gate ${pick.gate}` : undefined}
        title={pick?.kind === "center" ? CENTER_NAMES[pick.id] : pick ? gateName(pick.gate) : ""}
      >
        {pick?.kind === "center" && <CenterDetail id={pick.id} defined={hd.definedCenters.includes(pick.id)} />}
        {pick?.kind === "gate" && <GateDetail gate={pick.gate} hd={hd} />}
      </InfoSheet>
    </main>
  );
}

/** The night sky at the top: the chart, their name as on Home, and their type. */
function Hero({ name, birthLine, hd, onChart }: { name: string; birthLine: string; hd?: HumanDesignProfile; onChart?: () => void }) {
  const line = birthLine && <p className="text-[13px] mt-3" style={{ color: "#d3cce6" }}>{birthLine}</p>;
  return (
    <header className="hd-sky -mx-4 lg:mx-0 lg:rounded-[22px] px-5 pt-5 pb-7 lg:py-9 text-center lg:flex lg:items-center lg:justify-center lg:gap-14">
      {hd && (
        <button onClick={onChart} aria-label="See your chart drawing" className="block w-[158px] lg:w-[190px] mx-auto lg:mx-0 shrink-0 rounded-[18px]" style={{ filter: "drop-shadow(0 0 16px rgba(240,180,156,0.35))" }}>
          <HdBodyGraph mini definedCenters={hd.definedCenters} definedChannels={hd.definedChannels} activeGates={hd.activeGates} />
        </button>
      )}
      <div className="lg:max-w-[440px]">
        <h1 className={`flex flex-col items-center ${hd ? "mt-4 lg:mt-0" : "mt-3"}`}>
          <span className="text-[27px] leading-[1.1] tracking-[0.14em] uppercase" style={{ fontFamily: "var(--font-greeting)", fontWeight: 400 }}>
            {name ? "Your design." : "Human design."}
          </span>
          {name && (
            <span className="leading-[1.18] mt-1 max-w-full break-words" style={{ fontFamily: "var(--font-script)", fontWeight: 400, color: "var(--hd-lead)", fontSize: greetingNameSize(name) }}>{name}</span>
          )}
        </h1>
        {hd && (
          <>
            <p className="text-[27px] lg:text-[32px] leading-[1.12] mt-2" style={HEADING}>You&rsquo;re a {hd.type}.</p>
            <p className="text-[14.5px] lg:text-[15.5px] leading-[1.55] mt-2 px-1" style={{ color: "#e2d8ef" }}>{TYPE_IN_ONE_LINE[hd.type]}</p>
          </>
        )}
        {line}
      </div>
    </header>
  );
}

function Panel({ tone, label, title, id, className = "", children }: { tone: Tone; label?: string; title: string; id?: string; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} className={`hd-${tone} hd-panel ${className}`}>
      {label && <p className="hd-label text-[13px] font-semibold mb-1">{label}</p>}
      <h2 className="text-[29px] leading-[1.08]" style={HEADING}>{title}</h2>
      <div className={`${BODY} mt-2 flex flex-col gap-2.5`}>{children}</div>
    </section>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3.5 items-start">
      <span aria-hidden="true" className="hd-badge shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-[14px] font-bold">{n}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="block text-[14px] leading-[1.55] mt-0.5">{children}</span>
      </span>
    </li>
  );
}

/** A part of a panel under a hairline, with its own small heading. */
function Sub({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="hd-rule pt-3">
      <h3 className="hd-label text-[14px] font-semibold">{label}</h3>
      <p>{children}</p>
    </div>
  );
}

/** Every part of the chart as a question with their answer, in reading order. */
function WholePicture({ hd, goTo }: { hd: HumanDesignProfile; goTo: GoTo }) {
  const names = (ids: CenterId[]) => ids.map((id) => CENTER_NAMES[id].split(" / ")[0]);
  const channels = hd.definedChannels.map(({ gates: [a, b] }) => (getChannel(a, b)?.name ?? "").replace(/^The Channel of (the )?/, ""));
  const rows: [question: string, answer: string, tab: PageTab, id: string][] = [
    ["What kind of energy do I have?", hd.type, "type", "hd-type"],
    ["How should I begin things?", hd.strategy, "type", "hd-strategy"],
    ["How do I decide?", hd.authorityName.replace(" — ", ", "), "type", "hd-authority"],
    ["How do I learn and meet people?", `${hd.profile} ${hd.profileName}`, "type", "hd-profile"],
    ["What is steady in me?", listOf(names(hd.definedCenters), "and"), "centers", "hd-colored"],
    ["Where do other people reach me?", listOf(names(hd.openCenters), "and"), "centers", "hd-open"],
    ["Which talents stay with me?", listOf(channels, "and"), "gates", "hd-channels"],
    ["What is my life about?", hd.incarnationCross.name, "type", "hd-cross"],
  ];
  return (
    <Panel tone="paper" label="Your whole design" title="How it all fits together" className="lg:col-span-2">
      <p>Your gates make your channels, your channels color in your centers, and your centers decide your type. Read it in this order, and use the first three every day.</p>
      <ol className="lg:grid lg:grid-cols-2 lg:gap-x-8">
        {rows.filter(([, answer]) => answer).map(([question, answer, tab, id], i) => (
          <li key={id} className="hd-rule">
            <button onClick={() => goTo(tab, id)} className="w-full min-h-[56px] py-2.5 flex items-center gap-3 text-left">
              <span aria-hidden="true" className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-bold ${i < 3 ? "hd-badge" : "hd-label"}`} style={i < 3 ? undefined : { border: "1.5px solid var(--hd-accent)" }}>{i + 1}</span>
              <span className="flex-1 min-w-0">
                <span className="hd-label block text-[13px] leading-[1.35]">{question}</span>
                <span className="block text-[15px] leading-[1.35] font-semibold break-words">{answer}</span>
              </span>
              <span aria-hidden="true" className="hd-label shrink-0 text-[18px]">›</span>
            </button>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

// ── Type ────────────────────────────────────────────────────────────────────

function TypeTab({ hd, goTo }: { hd: HumanDesignProfile; goTo: GoTo }) {
  const tc = getTypeContent(hd.type);
  const ac = getAuthorityContent(hd.authority);
  const pc = getProfileContent(hd.profile);
  const lines = [["conscious", hd.profileLines[0]], ["unconscious", hd.profileLines[1]]] as const;
  return (
    <div className="grid lg:grid-cols-2 gap-3">
      <WholePicture hd={hd} goTo={goTo} />
      <Panel tone="plum" id="hd-type" label="Your type" title={hd.type} className="lg:col-span-2">
        <p>{tc?.description}</p>
        {tc && <Sub label="How to practice it">{tc.application}</Sub>}
        <p className="text-[13px]">About {TYPE_SHARE_PERCENT[hd.type]} in 100 people share this type.</p>
      </Panel>
      <Panel tone="paper" id="hd-strategy" label="How you begin things" title={hd.strategy}>
        <p>This is your strategy, the best way for your type to start something.</p>
        <p>{withoutLead(hd.strategy, tc?.strategyDetail)}</p>
      </Panel>
      <Panel tone="peach" id="hd-authority" label="How you decide" title={ac?.name ?? hd.authorityName}>
        <p>This is your authority, the part of you to trust when you decide.</p>
        <p>{ac?.description}</p>
        {ac && <Sub label="Try this">{ac.howToDecide}</Sub>}
      </Panel>
      <Panel tone="lilac" id="hd-profile" label="Your profile" title={`${hd.profile} ${hd.profileName}`} className="lg:col-span-2">
        <p>This is how you learn and how you relate to people.</p>
        <p>{pc?.description}</p>
        {pc && <Sub label="How to live it">{pc.application}</Sub>}
        {lines.map(([side, n]) => {
          const l = getLineArchetype(n);
          return l && <Sub key={side} label={`${n}, your ${side} side: ${l.name}`}>{l.description}</Sub>;
        })}
      </Panel>
      <Panel tone="paper" label="When you are on track" title={hd.signature}>
        <p>This feeling is called your signature.</p>
        <p>{withoutLead(hd.signature, tc?.signatureDetail)}</p>
      </Panel>
      <Panel tone="clay" label="When something feels off" title={hd.notSelf}>
        <p>This feeling is called your not-self theme.</p>
        <p>{withoutLead(hd.notSelf, tc?.notSelfDetail)}</p>
      </Panel>
      <Panel tone="peach" label="How your centers connect" title={hd.definitionName}>
        <p>This is called your definition.</p>
        <p>{definitionBlurb(hd.definition)}</p>
      </Panel>
      <Panel tone="plum" id="hd-cross" label="The theme of your life" title={hd.incarnationCross.name}>
        <p>This is called your incarnation cross. Its full name is the {hd.incarnationCross.angle} {hd.incarnationCross.name}.</p>
        <p>{crossBlurb(hd)}</p>
      </Panel>
    </div>
  );
}

// ── Centers ─────────────────────────────────────────────────────────────────

function CentersTab({ hd, onPick }: { hd: HumanDesignProfile; onPick: (p: HdPick) => void }) {
  const [openCenter, setOpenCenter] = useState<CenterId | null>(null);
  const rows = (defined: boolean) => CENTER_ORDER.filter((id) => hd.definedCenters.includes(id) === defined).map((id) => (
    <ExpandRow
      key={id}
      id={`center-${id}`}
      open={openCenter === id}
      onToggle={() => setOpenCenter(openCenter === id ? null : id)}
      badge={<span aria-hidden="true" className="shrink-0 w-[32px] h-[32px] rounded-[9px]" style={defined ? { background: CENTER_COLOR[id], border: "1.5px solid #fff3d6" } : { border: "1.8px solid var(--hd-accent)" }} />}
      title={CENTER_NAMES[id]}
      meta={CENTER_ABOUT[id]}
    >
      <CenterDetail id={id} defined={defined} />
    </ExpandRow>
  ));
  const colored = rows(true);
  const open = rows(false);
  return (
    <div className="grid lg:grid-cols-2 gap-3 items-start">
      <section aria-labelledby="hd-drawing" className="hd-sky rounded-[22px] p-5 pb-6" style={{ border: "1px solid rgba(180,189,216,0.3)" }}>
        <h2 id="hd-drawing" className="text-[29px] leading-[1.08]" style={HEADING}>Your chart</h2>
        <p className={`${BODY} mt-1.5 mb-4`} style={{ color: "#e2d8ef" }}>
          The nine shapes are your centers and the bright numbers are your gates. Tap any of them to see what it means for you.
        </p>
        <HdBodyGraph definedCenters={hd.definedCenters} definedChannels={hd.definedChannels} activeGates={hd.activeGates} onPick={onPick} />
      </section>
      <div className="flex flex-col gap-3 min-w-0">
        {colored.length > 0 && (
          <Panel tone="peach" id="hd-colored" label="Your colored centers" title="These are always on">
            <p>A colored center is a steady part of you that you can count on.</p>
            <div>{colored}</div>
          </Panel>
        )}
        {open.length > 0 && (
          <Panel tone="lilac" id="hd-open" label="Your open centers" title="These pick up on other people">
            <p>An open center is where you take in the people around you, and where you can grow wise over time.</p>
            <div>{open}</div>
          </Panel>
        )}
      </div>
    </div>
  );
}

function CenterDetail({ id, defined }: { id: CenterId; defined: boolean }) {
  const cc = getCenter(id);
  if (!cc) return null;
  return (
    <>
      <p>{cc.role}</p>
      <p>{defined ? cc.defined : cc.open}</p>
      <Detail label={defined ? "Living it well" : "The gift"}>{defined ? cc.whenDefinedApp : cc.whenOpenApp}</Detail>
      {!defined && <Detail label="A question to ask yourself">{cc.openQuestion}</Detail>}
    </>
  );
}

// ── Gates ───────────────────────────────────────────────────────────────────

function GatesTab({ hd, onPick }: { hd: HumanDesignProfile; onPick: (p: HdPick) => void }) {
  const [openGate, setOpenGate] = useState<number | null>(null);
  const cross = [...new Set<number>(hd.incarnationCross.gates)];
  const rest = hd.activeGates.filter((g) => !cross.includes(g));
  return (
    <div className="flex flex-col gap-3">
      <Panel tone="peach" label="Your strongest gates" title="The ones that lead your chart">
        <p>A gate is one trait that is switched on in you. These come from the Sun and the Earth, which count for the most.</p>
        <div className="lg:grid lg:grid-cols-2 lg:gap-x-8 lg:items-start">
          {cross.map((num) => (
            <ExpandRow
              key={num}
              id={`gate-${num}`}
              open={openGate === num}
              onToggle={() => setOpenGate(openGate === num ? null : num)}
              badge={<NumberBadge num={num} size={40} />}
              title={gateName(num)}
              meta={getGate(num)?.keynote ?? ""}
            >
              <GateDetail gate={num} hd={hd} />
            </ExpandRow>
          ))}
        </div>
      </Panel>

      <Panel tone="clay" id="hd-channels" label="Your channels" title="Where two gates connect">
        <p>A channel joins two of your centers, and it is a talent that stays with you.</p>
        {hd.definedChannels.length === 0 && (
          <p>You have no complete channels, which is what makes you a Reflector. You take in the people around you and reflect them back.</p>
        )}
        <div className={`grid gap-2.5 lg:gap-x-8 ${hd.definedChannels.length > 2 ? "lg:grid-cols-3" : hd.definedChannels.length === 2 ? "lg:grid-cols-2" : ""}`}>
        {hd.definedChannels.map((ch) => {
          const cc = getChannel(ch.gates[0], ch.gates[1]);
          return (
            <div key={ch.gates.join("-")} className="hd-rule pt-3">
              <h3 className="text-[20px] leading-[1.15]" style={HEADING}>{cc?.name ?? `Channel ${ch.gates.join("-")}`}</h3>
              <p className="text-[13.5px] leading-[1.5] mt-0.5">
                Gates {ch.gates[0]} and {ch.gates[1]} join your {CENTER_NAMES[ch.centers[0]]} and {CENTER_NAMES[ch.centers[1]]} centers.
              </p>
              {cc && <p className="mt-1.5">{cc.description}</p>}
              <p className="mt-1.5 text-[13.5px] leading-[1.5]">It belongs to the {circuitOf(...ch.gates).group} family, which is about {CIRCUIT_GROUPS[circuitOf(...ch.gates).group].about}.</p>
            </div>
          );
        })}
        </div>
      </Panel>

      <Panel tone="paper" label="Your other gates" title="More traits switched on in you">
        <p>Tap one to read it.</p>
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {rest.map((num) => (
            <li key={num} className="min-w-0">
              <button onClick={() => onPick({ kind: "gate", gate: num })} className="w-full h-full flex items-center gap-2 rounded-[13px] p-2 min-h-[52px] text-left" style={{ border: "1px solid var(--hd-line)" }}>
                <NumberBadge num={num} size={32} />
                <span className="flex-1 min-w-0 text-[13px] leading-[1.25] font-medium break-words">{gateName(num).replace("/", " / ")}</span>
              </button>
            </li>
          ))}
        </ul>
      </Panel>

      <PlanetTable hd={hd} onPick={onPick} />
    </div>
  );
}

function NumberBadge({ num, size }: { num: number; size: 32 | 40 }) {
  return (
    <span className="hd-badge shrink-0 rounded-full flex items-center justify-center font-bold" style={{ width: size, height: size, fontSize: size === 40 ? 15 : 13 }}>
      <span className="sr-only">Gate </span>{num}
    </span>
  );
}

function GateDetail({ gate, hd }: { gate: number; hd: HumanDesignProfile }) {
  const g = getGate(gate);
  if (!g) return null;
  const sources = (["personality", "design"] as const).flatMap((side) =>
    hd[side].filter((a) => a.gate === gate).map((a) => ({ side, a })));
  const on = sources.length > 0;
  const lines = [...new Set(sources.map(({ a }) => a.line))].sort();
  const partners = CHANNELS.filter((ch) => ch.gates.includes(gate)).map((ch) => (ch.gates[0] === gate ? ch.gates[1] : ch.gates[0]));
  const complete = partners.filter((p) => on && hd.activeGates.includes(p));
  return (
    <>
      <p>{g.description}</p>
      {!on && <p>This gate is not switched on in your chart, so you mostly meet this trait through other people.</p>}
      {on && (
        <Detail label="Where yours comes from">
          {sources.map(({ side, a }) => `${planetLabel(a.body)}, on your ${SIDE[side].label.toLowerCase()} side`).join(". ")}.
        </Detail>
      )}
      {lines.map((l) => <Detail key={l} label={`Your version of it (line ${l})`}>{g.lines[l]}</Detail>)}
      <Detail label="What it connects to">
        {`It sits in your ${CENTER_NAMES[GATE_TO_CENTER[gate]]} center and pairs with gate ${listOf(partners, "or")}. `}
        {complete.length > 0
          ? `You also have gate ${listOf(complete, "and")}, so ${complete.map((p) => getChannel(gate, p)?.name.replace(/^The /, "the ")).filter(Boolean).join(" and ")} is complete in you.`
          : on ? "You don't have the other end, so you may feel drawn to people who do." : ""}
      </Detail>
    </>
  );
}

function PlanetTable({ hd, onPick }: { hd: HumanDesignProfile; onPick: (p: HdPick) => void }) {
  const cell = (a: Activation | undefined, side: string) => a && (
    <button
      onClick={() => onPick({ kind: "gate", gate: a.gate })}
      aria-label={`${side}: gate ${a.gate}, line ${a.line}`}
      className="w-full min-h-[44px] text-[15px] font-semibold tabular-nums"
    >
      {a.gate}.{a.line}
    </button>
  );
  return (
    <Panel tone="plum" label="Where your gates come from" title="Two moments make your chart">
      <p>
        The day you were born gives your conscious side, which you know about. About three months earlier gives your unconscious side, which other people often see first. Tap a number to read its gate.
      </p>
      <table className="w-full">
        <thead>
          <tr className="text-[13px]">
            <th scope="col" className="text-left font-semibold pb-1.5">Planet</th>
            {(["personality", "design"] as const).map((s) => (
              <th key={s} scope="col" className="font-semibold w-[31%] pb-1.5">{SIDE[s].label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {HD_BODIES.map((body) => (
            <tr key={body} className="hd-rule">
              <th scope="row" className="text-left font-medium text-[14.5px]">
                <span aria-hidden="true" className="hd-label inline-block w-[24px]" style={{ fontFamily: GLYPH_FONT, fontSize: body === "Earth" ? 11 : undefined }}>{PLANET_GLYPH[body]}</span>
                {body}
              </th>
              <td>{cell(hd.personality.find((a) => a.body === body), SIDE.personality.label)}</td>
              <td>{cell(hd.design.find((a) => a.body === body), SIDE.design.label)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[13px]">In 34.2, the 34 is the gate and the 2 is the line, which is your version of that gate.</p>
    </Panel>
  );
}

// ── Shared pieces ───────────────────────────────────────────────────────────

function ExpandRow({ id, open, onToggle, badge, title, meta, children }: {
  id: string; open: boolean; onToggle: () => void; badge: React.ReactNode; title: string; meta: string; children: React.ReactNode;
}) {
  return (
    <div className="hd-rule">
      <h3>
        <button onClick={onToggle} aria-expanded={open} aria-controls={`hd-${id}`} className="w-full flex items-center gap-3 py-2.5 text-left">
          {badge}
          <span className="flex-1 min-w-0">
            <span className="block text-[20px] leading-[1.15]" style={HEADING}>{title}</span>
            <span className="block text-[13px] leading-[1.4] mt-0.5">{meta}</span>
          </span>
          <span aria-hidden="true" className="hd-label shrink-0 text-[22px] leading-none transition-transform" style={{ transform: open ? "rotate(90deg)" : "none" }}>›</span>
        </button>
      </h3>
      <div id={`hd-${id}`} hidden={!open} className="pb-4 pt-1 flex flex-col gap-3" style={{ display: open ? undefined : "none" }}>
        {open && children}
      </div>
    </div>
  );
}

/** Used in the panels and in the pop-up sheet, which has the app's own colors. */
function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-[13px] font-bold" style={{ color: "var(--hd-accent, var(--brass))" }}>{label}</h4>
      <p>{children}</p>
    </div>
  );
}

/** Opens Dolly, who answers this question about their chart straight away. */
function AskDolly({ hd }: { hd: HumanDesignProfile }) {
  const router = useRouter();
  return (
    <button
      onClick={() => {
        try {
          sessionStorage.setItem("dolly-context", `I'm a ${hd.type} with a ${hd.profile} profile in human design. Help me see how the parts of my design fit together, and give me one small thing to try this week.`);
        } catch { /* Dolly still opens, only without the question */ }
        router.push("/dolly");
      }}
      className="hd-sky mt-3 rounded-[22px] p-5 text-left w-full"
      style={{ border: "1px solid rgba(180,189,216,0.3)" }}
    >
      <span className="block text-[25px] leading-[1.1]" style={HEADING}>Ask Dolly about your design</span>
      <span className={`${BODY} block mt-1.5`} style={{ color: "#e2d8ef" }}>She can see your whole chart, and she can help you use it in something you are deciding now.</span>
    </button>
  );
}

function NeedsBirthTime() {
  return (
    <div className="mt-3.5">
      <Panel tone="paper" id="hd-time" title="Your birth time comes first">
        <p>{HD_INTRO}</p>
        <p>
          The chart changes through the day you were born, so a guess would often be wrong. Without your birth time, Mapped can&apos;t tell you your type, how you make your best decisions, your profile or your centers.
        </p>
        <p>You can often find the time on your birth certificate, in a baby book or by asking a parent.</p>
        <Link href="/account#birth-time" className="hd-badge mt-2.5 flex items-center justify-center min-h-[48px] rounded-full font-semibold text-[15px]">
          Add my birth time
        </Link>
      </Panel>
    </div>
  );
}

function Notice({ title, button, onClick, href, children }: { title: string; button: string; onClick?: () => void; href?: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <main className="hd-paper flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
      <h1 style={{ ...HEADING, fontSize: 29, lineHeight: 1.1, color: "var(--foreground)" }}>{title}</h1>
      <div className="flex flex-col gap-3 mt-3 mb-6 max-w-md text-[15px] leading-relaxed" style={{ color: "var(--foreground)" }}>{children}</div>
      <button
        onClick={onClick ?? (() => router.push(href!))}
        className="hd-badge px-8 min-h-[48px] rounded-full font-semibold text-[15px] active:scale-[0.98] transition-all"
      >
        {button}
      </button>
    </main>
  );
}

// ── Helpers ─────────────────────────────────────────────────────────────────

const gateName = (n: number) => getGate(n)?.name.replace(/^Gate \d+ — /, "") ?? `Gate ${n}`;

const planetLabel = (body: string) => (["Sun", "Earth", "Moon", "North Node", "South Node"].includes(body) ? `The ${body}` : body);

function listOf(items: (number | string)[], word: "and" | "or"): string {
  return items.length < 2 ? String(items[0] ?? "") : `${items.slice(0, -1).join(", ")} ${word} ${items[items.length - 1]}`;
}

function formatBirthLine(row: ChartRow | null): string {
  if (!row) return "";
  const parts: string[] = [];
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(row.birthDate || "");
  if (dm) {
    const d = new Date(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]));
    parts.push(d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }));
  }
  if (row.birthTime && !row.unknownTime) {
    const tm = /^(\d{1,2}):(\d{2})$/.exec(row.birthTime);
    if (tm) {
      let h = Number(tm[1]);
      const m = tm[2];
      const ampm = h >= 12 ? "PM" : "AM";
      h = h % 12 || 12;
      parts.push(`${h}:${m} ${ampm}`);
    }
  }
  if (row.place) parts.push(row.place);
  return parts.join(" · ");
}

function definitionBlurb(n: number): string {
  switch (n) {
    case 0:
      return "None of your centers are colored, so you take in the people and places around you and show how they are doing.";
    case 1:
      return "All of your colored centers are joined together, so your energy tends to feel consistent and self-contained.";
    case 2:
      return "Your colored centers form two separate groups. You may feel a small gap between them, and the right people can help you bridge it.";
    case 3:
      return "Your colored centers form three separate groups. A lot goes on inside you, and being around different people helps it come together.";
    default:
      return "Your colored centers form four separate groups, which is rare. It can take you longer to feel sure about something, and that is how you are built.";
  }
}

function crossBlurb(hd: HumanDesignProfile): string {
  const [pS, pE, dS, dE] = hd.incarnationCross.gates;
  const theme = hd.incarnationCross.angle === "Right Angle" ? "a personal journey, centered on your own growth"
    : hd.incarnationCross.angle === "Left Angle" ? "a journey you share with other people"
    : "one fixed path that is all your own";
  return `Your cross comes from four gates. On your conscious side they are gate ${pS} (${gateName(pS)}) and gate ${pE} (${gateName(pE)}). On your unconscious side they are gate ${dS} (${gateName(dS)}) and gate ${dE} (${gateName(dE)}). This kind of cross points to ${theme}.`;
}
