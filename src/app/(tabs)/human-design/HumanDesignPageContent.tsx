"use client";

/**
 * Human Design — a personal reading worked out from the birth date, exact time
 * and place. Written for someone who has never seen one of these charts:
 *
 *   1. their type, in one sentence, with a small picture of their chart
 *   2. what human design is and three things to do with it
 *   3. a pinned row (Type, Centers, Gates) with the full reading under it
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
import { useTheme } from "@/components/ThemeProvider";
import { useBirthTime } from "@/components/BirthTimeProvider";
import InfoSheet from "@/components/InfoSheet";
import HdBodyGraph, { type HdPick } from "@/components/humanDesign/HdBodyGraph";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import { computeHumanDesign, type HumanDesignProfile, type Activation } from "@/lib/humanDesign/engine";
import {
  CENTER_NAMES, CENTER_ORDER, CHANNELS, GATE_TO_CENTER, HD_BODIES, TYPE_SHARE_PERCENT, type CenterId,
} from "@/lib/humanDesign/data";
import { DECIDING_STEP, HD_INTRO, STRATEGY_STEP, TYPE_IN_ONE_LINE } from "@/lib/humanDesign/howToUse";
import {
  getGate,
  getChannel,
  getCenter,
  getTypeContent,
  getAuthorityContent,
  getProfileContent,
  getLineArchetype,
} from "@/lib/humanDesign/content";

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

/** A little color per center so the Centers tab reads at a glance.
 *  These sit on theme-switching cards, so each theme gets its own set —
 *  night uses the design's night accents, day the darkened day equivalents. */
const CENTER_COLOR_DARK: Record<CenterId, string> = {
  head: "#d4a13a", ajna: "#8aa055", throat: "var(--brass)", g: "#d4a13a",
  heart: "#c07a52", sacral: "#c07a52", solarPlexus: "#9d8fd0", spleen: "#8aa055", root: "#8aa055",
};
const CENTER_COLOR_LIGHT: Record<CenterId, string> = {
  head: "#9a7322", ajna: "#5d7d3c", throat: "var(--brass)", g: "#9a7322",
  heart: "#a4502f", sacral: "#a4502f", solarPlexus: "#6a5aa0", spleen: "#5d7d3c", root: "#5d7d3c",
};

const TABS = ["type", "centers", "gates"] as const;
type PageTab = (typeof TABS)[number];

const TAB_LABEL: Record<PageTab, string> = { type: "Type", centers: "Centers", gates: "Gates" };

/** The two moments a chart is made from, named so they mean something. */
const SIDE = {
  personality: { label: "Conscious", when: "The day you were born" },
  design: { label: "Unconscious", when: "About three months before" },
} as const;

const CARD = { background: "var(--background-card)", border: "0.5px solid var(--border-card)" };
const HEADING = { fontFamily: "var(--font-heading)", fontWeight: 400, color: "var(--foreground)" } as const;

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
          setRow({
            birthDate: data.birth_date,
            birthTime: hhmm(data.birth_time),
            latitude: data.latitude,
            longitude: data.longitude,
            unknownTime: !!data.unknown_time || !data.birth_time,
            name: data.name,
            place: (data.city_name as string) || "",
            timezone: data.timezone as string | null,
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
        <PageHeader name={firstName} birthLine={formatBirthLine(row)} />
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
const PAGE = "relative flex-1 flex flex-col px-5 pt-5 lg:pt-8 pb-8 max-w-lg lg:max-w-2xl mx-auto w-full";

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
      <PageHeader name={name} birthLine={birthLine} />

      {estimatedTime && (
        <p className="rounded-[15px] px-4 py-3 mt-4 text-[13px] leading-relaxed" style={{ ...CARD, color: "var(--foreground)" }}>
          Your birth time is an estimate, so parts of this could change once you know the exact time. You can{" "}
          <Link href="/account#birth-time" className="underline" style={{ color: "var(--brass)" }}>update it in your account</Link>.
        </p>
      )}

      {/* Their type, first */}
      <section aria-labelledby="hd-type" className="rounded-[22px] p-5 mt-4 flex gap-4 items-center" style={{ background: "#2C2216", border: "0.5px solid rgba(201,169,97,0.16)" }}>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-semibold" style={{ color: "var(--gold-on-dark)" }}>Your human design type</p>
          <h2 id="hd-type" className="mt-1.5" style={{ fontFamily: "var(--font-heading)", fontWeight: 400, fontSize: 27, lineHeight: 1.12, color: "#f0e6d2" }}>{hd.type}</h2>
          <p className="text-[14.5px] leading-[1.6] mt-2.5" style={{ color: "#e6dcc6" }}>{TYPE_IN_ONE_LINE[hd.type]}</p>
          <p className="text-[12.5px] mt-3" style={{ color: "#c4b8a0" }}>About {TYPE_SHARE_PERCENT[hd.type]} in 100 people share this type.</p>
        </div>
        <button onClick={() => { chooseTab("centers"); panel.current?.scrollIntoView({ block: "start" }); }} className="shrink-0 w-[92px] text-center" aria-label="See your chart drawing">
          <HdBodyGraph mini definedCenters={hd.definedCenters} definedChannels={hd.definedChannels} activeGates={hd.activeGates} />
          <span className="block text-[12px] mt-1.5 underline" style={{ color: "var(--gold-on-dark)" }}>See it big</span>
        </button>
      </section>

      {/* What this is, and what to do with it */}
      <section aria-labelledby="hd-start" className="rounded-[22px] p-5 mt-3" style={CARD}>
        <h2 id="hd-start" style={{ ...HEADING, fontSize: 20, lineHeight: 1.2 }}>New to human design?</h2>
        <p className="text-[14px] leading-[1.65] mt-2" style={{ color: "var(--foreground-secondary)" }}>{HD_INTRO}</p>
        <p className="text-[14px] leading-[1.65] mt-2" style={{ color: "var(--foreground-secondary)" }}>Here is how to use yours. Try it on small decisions first.</p>
        <ol className="mt-3.5 flex flex-col gap-3">
          <Step n={1} title="When something comes up">{STRATEGY_STEP[hd.type]}</Step>
          <Step n={2} title="When you decide">{DECIDING_STEP[hd.authority]}</Step>
          <Step n={3} title="How you can tell">
            A feeling of {hd.signature.toLowerCase()} means you are on track. When you notice {hd.notSelf.toLowerCase()}, go back to the first two steps.
          </Step>
        </ol>
      </section>

      {/* The pinned row */}
      <div ref={tabRow} className="sticky z-[30] py-2 mt-4 mb-3 -mx-5 px-5 bg-[var(--background)] lg:bg-transparent" style={{ top: headerHeight }}>
        <div role="tablist" aria-label="Parts of your human design" onKeyDown={onTabKey} className="flex gap-[5px] p-1 rounded-[13px]" style={CARD}>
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
                className="flex-1 min-h-[44px] rounded-[10px] text-[14px] font-semibold transition-colors"
                style={{ background: active ? "var(--brass)" : "transparent", color: active ? "var(--on-brass)" : "var(--foreground-secondary)" }}
              >
                {TAB_LABEL[t]}
              </button>
            );
          })}
        </div>
      </div>

      <div ref={panel} id="hd-panel" role="tabpanel" aria-labelledby={`hd-tab-${tab}`} style={{ scrollMarginTop: headerHeight + 78 }}>
        {tab === "type" && <TypeTab hd={hd} />}
        {tab === "centers" && <CentersTab hd={hd} onPick={openPick} />}
        {tab === "gates" && <GatesTab hd={hd} onPick={openPick} />}
      </div>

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

function PageHeader({ name, birthLine }: { name: string; birthLine: string }) {
  return (
    <header className="text-center">
      <h1>
        <span className="block text-[12px] font-semibold" style={{ color: "var(--brass)" }}>
          {name ? "Human design for" : "Human design"}
        </span>
        <span className="block mt-3.5" style={{ fontFamily: "var(--font-script)", fontWeight: 400, fontSize: 50, lineHeight: 1, color: "var(--foreground)" }}>
          {name || "You"}
        </span>
      </h1>
      {birthLine && <p className="text-[13px] mt-2" style={{ color: "var(--foreground-secondary)" }}>{birthLine}</p>}
    </header>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-bold" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>{n}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-[14.5px] font-semibold" style={{ color: "var(--foreground)" }}>{title}</span>
        <span className="block text-[14px] leading-[1.6] mt-0.5" style={{ color: "var(--foreground-secondary)" }}>{children}</span>
      </span>
    </li>
  );
}

// ── Type ────────────────────────────────────────────────────────────────────

function TypeTab({ hd }: { hd: HumanDesignProfile }) {
  const tc = getTypeContent(hd.type);
  const ac = getAuthorityContent(hd.authority);
  const pc = getProfileContent(hd.profile);
  const [conscious, unconscious] = hd.profileLines;
  const line = (n: number, side: string) => {
    const l = getLineArchetype(n);
    return l && { label: `${n}, your ${side} side: ${l.name}`, text: l.description };
  };
  return (
    <div className="flex flex-col gap-3">
      <ReadingCard about="Your type is how your energy meets the world." title={hd.type} body={tc?.description}
        more={[tc && { label: "How to practice it", text: tc.application }]} />
      <ReadingCard about="Your strategy is the best way for your type to begin things." title={hd.strategy} body={withoutLead(hd.strategy, tc?.strategyDetail)} />
      <ReadingCard about="Your authority is the part of you to trust when you decide." title={ac?.name ?? hd.authorityName} body={ac?.description}
        more={[ac && { label: "How to decide", text: ac.howToDecide }]} />
      <ReadingCard about="Your profile is how you learn and how you relate to people." title={`${hd.profile} ${hd.profileName}`} body={pc?.description}
        more={[pc && { label: "How to live it", text: pc.application }, line(conscious, "conscious"), line(unconscious, "unconscious")]} />

      <div className="flex flex-col gap-2.5 mt-1">
        <MechCard about="Your signature is the feeling that says you are on track." title={hd.signature} body={withoutLead(hd.signature, tc?.signatureDetail) ?? ""} />
        <MechCard about="Your not-self theme is the feeling that says something is off." title={hd.notSelf} body={withoutLead(hd.notSelf, tc?.notSelfDetail) ?? ""} />
        <MechCard about="Your definition is how your colored centers connect to each other." title={hd.definitionName} body={definitionBlurb(hd.definition)} />
        <MechCard about="Your incarnation cross is the larger theme of your life." title={`${hd.incarnationCross.angle} Cross`} meta={`Gates ${hd.incarnationCross.gates.join(", ")}`} body={crossBlurb(hd)} />
      </div>
    </div>
  );
}

function ReadingCard({ about, title, body, more = [] }: { about: string; title: string; body?: string; more?: ({ label: string; text: string } | null | undefined | false)[] }) {
  return (
    <section className="rounded-[20px] p-5" style={{ background: "#2C2216", border: "0.5px solid rgba(201,169,97,0.16)" }}>
      <p className="text-[13px] leading-snug" style={{ color: "var(--gold-on-dark)" }}>{about}</p>
      <h2 className="mt-1.5" style={{ fontFamily: "var(--font-heading)", fontWeight: 400, fontSize: 22, lineHeight: 1.2, color: "#f0e6d2" }}>{title}</h2>
      <p className="text-[14px] leading-[1.7] mt-2.5" style={{ color: "#e6dcc6" }}>{body}</p>
      {more.map((m) => m && (
        <div key={m.label} className="mt-4 pt-3.5" style={{ borderTop: "0.5px solid rgba(201,169,97,0.28)" }}>
          <h3 className="text-[13px] font-bold" style={{ color: "var(--gold-on-dark)" }}>{m.label}</h3>
          <p className="text-[14px] leading-[1.7] mt-1" style={{ color: "#e6dcc6" }}>{m.text}</p>
        </div>
      ))}
    </section>
  );
}

function MechCard({ about, title, meta, body }: { about: string; title: string; meta?: string; body: string }) {
  return (
    <section className="rounded-[15px] px-[17px] py-[15px]" style={CARD}>
      <p className="text-[13px] leading-snug" style={{ color: "var(--foreground-secondary)" }}>{about}</p>
      <h2 className="mt-1.5" style={{ ...HEADING, fontSize: 18, lineHeight: 1.2 }}>{title}</h2>
      {meta && <p className="text-[13px] mt-1" style={{ color: "var(--foreground-secondary)" }}>{meta}</p>}
      <p className="text-[14px] leading-[1.65] mt-1.5" style={{ color: "var(--foreground)" }}>{body}</p>
    </section>
  );
}

// ── Centers ─────────────────────────────────────────────────────────────────

function Drawing({ hd, onPick }: { hd: HumanDesignProfile; onPick: (p: HdPick) => void }) {
  return (
    <section aria-labelledby="hd-drawing" className="mb-6">
      <h2 id="hd-drawing" className="mb-1" style={{ ...HEADING, fontSize: 22 }}>Your chart</h2>
      <p className="text-[14px] leading-relaxed mb-3" style={{ color: "var(--foreground-secondary)" }}>
        The nine shapes are your centers and the gold numbers are your gates. Tap any of them to see what it means for you.
      </p>
      <HdBodyGraph definedCenters={hd.definedCenters} definedChannels={hd.definedChannels} activeGates={hd.activeGates} onPick={onPick} />
    </section>
  );
}

function CentersTab({ hd, onPick }: { hd: HumanDesignProfile; onPick: (p: HdPick) => void }) {
  const { theme } = useTheme();
  const centerColor = theme === "light" ? CENTER_COLOR_LIGHT : CENTER_COLOR_DARK;
  const [openCenter, setOpenCenter] = useState<CenterId | null>(null);
  return (
    <>
      <Drawing hd={hd} onPick={onPick} />
      <h2 className="mb-1" style={{ ...HEADING, fontSize: 22 }}>Your nine centers</h2>
      <p className="text-[14px] leading-relaxed mb-4" style={{ color: "var(--foreground-secondary)" }}>
        A colored center is a steady part of you that you can count on. An open center is where you pick up on other people, and where you can grow wise over time.
      </p>
      <div className="flex flex-col gap-2">
        {CENTER_ORDER.map((id) => {
          const defined = hd.definedCenters.includes(id);
          return (
            <ExpandRow
              key={id}
              id={`center-${id}`}
              open={openCenter === id}
              onToggle={() => setOpenCenter(openCenter === id ? null : id)}
              badge={<span aria-hidden="true" className="shrink-0 w-[34px] h-[34px] rounded-[9px]" style={defined ? { background: centerColor[id] } : { border: "1.5px solid var(--foreground-muted)" }} />}
              title={CENTER_NAMES[id]}
              meta={defined ? "Colored" : "Open"}
            >
              <CenterDetail id={id} defined={defined} />
            </ExpandRow>
          );
        })}
      </div>
    </>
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
    </>
  );
}

// ── Gates ───────────────────────────────────────────────────────────────────

function GatesTab({ hd, onPick }: { hd: HumanDesignProfile; onPick: (p: HdPick) => void }) {
  const [openGate, setOpenGate] = useState<number | null>(null);
  const cross = [...new Set<number>(hd.incarnationCross.gates)];
  const rest = hd.activeGates.filter((g) => !cross.includes(g));
  const rows = (gates: number[]) => (
    <div className="flex flex-col gap-2">
      {gates.map((num) => (
        <ExpandRow
          key={num}
          id={`gate-${num}`}
          open={openGate === num}
          onToggle={() => setOpenGate(openGate === num ? null : num)}
          badge={<NumberBadge num={num} />}
          title={gateName(num)}
          meta={getGate(num)?.keynote ?? ""}
        >
          <GateDetail gate={num} hd={hd} />
        </ExpandRow>
      ))}
    </div>
  );
  return (
    <>
      <Drawing hd={hd} onPick={onPick} />

      <h2 className="mb-1" style={{ ...HEADING, fontSize: 22 }}>Your channels</h2>
      <p className="text-[14px] leading-relaxed mb-4" style={{ color: "var(--foreground-secondary)" }}>
        A channel forms when you have the gates at both of its ends. It joins two centers, and it is a talent or theme that stays with you.
      </p>
      <div className="flex flex-col gap-3 mb-7">
        {hd.definedChannels.length === 0 && (
          <p className="rounded-[15px] px-4 py-3.5 text-[14px] leading-relaxed" style={{ ...CARD, color: "var(--foreground)" }}>
            You have no complete channels, which is what makes you a Reflector. You take in the people around you and reflect them back.
          </p>
        )}
        {hd.definedChannels.map((ch) => {
          const cc = getChannel(ch.gates[0], ch.gates[1]);
          return (
            <section key={ch.gates.join("-")} className="rounded-[15px] px-4 py-3.5" style={CARD}>
              <h3 style={{ ...HEADING, fontSize: 17, lineHeight: 1.25 }}>{cc?.name ?? `Channel ${ch.gates.join("-")}`}</h3>
              <p className="text-[13px] mt-1" style={{ color: "var(--foreground-secondary)" }}>
                Gates {ch.gates[0]} and {ch.gates[1]} join your {CENTER_NAMES[ch.centers[0]]} and {CENTER_NAMES[ch.centers[1]]} centers.
              </p>
              {cc && <p className="text-[14px] leading-relaxed mt-2" style={{ color: "var(--foreground)" }}>{cc.description}</p>}
            </section>
          );
        })}
      </div>

      <h2 className="mb-1" style={{ ...HEADING, fontSize: 22 }}>Your strongest gates</h2>
      <p className="text-[14px] leading-relaxed mb-3.5" style={{ color: "var(--foreground-secondary)" }}>
        These come from the Sun and the Earth, which count for the most in your chart. Tap one to read it.
      </p>
      {rows(cross)}

      <h2 className="mb-1 mt-7" style={{ ...HEADING, fontSize: 22 }}>Your other gates</h2>
      <p className="text-[14px] leading-relaxed mb-3.5" style={{ color: "var(--foreground-secondary)" }}>
        Each gate is one trait that is switched on in you.
      </p>
      {rows(rest)}

      <PlanetTable hd={hd} onPick={onPick} />
    </>
  );
}

function NumberBadge({ num }: { num: number }) {
  return (
    <span className="shrink-0 w-[36px] h-[36px] rounded-full flex items-center justify-center text-[14px] font-bold" style={{ color: "var(--on-brass)", background: "var(--brass)" }}>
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
      className="w-full min-h-[40px] rounded-[10px] text-[15px] font-semibold tabular-nums"
      style={{ background: "var(--tag-bg)", color: "var(--foreground)" }}
    >
      {a.gate}.{a.line}
    </button>
  );
  return (
    <section aria-labelledby="hd-planets" className="mt-7">
      <h2 id="hd-planets" className="mb-1" style={{ ...HEADING, fontSize: 22 }}>Where your gates come from</h2>
      <p className="text-[14px] leading-relaxed mb-3.5" style={{ color: "var(--foreground-secondary)" }}>
        Your chart uses two moments. The day you were born gives your conscious side, which you know about. About three months earlier gives your unconscious side, which other people often see first.
      </p>
      <table className="w-full rounded-[15px] border-separate p-2.5" style={{ ...CARD, borderSpacing: "6px 5px" }}>
        <thead>
          <tr className="text-[13px] align-bottom" style={{ color: "var(--foreground-secondary)" }}>
            <th scope="col" className="text-left font-semibold pl-1.5">Planet</th>
            {(["personality", "design"] as const).map((s) => (
              <th key={s} scope="col" className="font-semibold w-[33%] pb-1">{SIDE[s].label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {HD_BODIES.map((body) => (
            <tr key={body}>
              <th scope="row" className="text-left font-medium text-[14px] pl-1.5" style={{ color: "var(--foreground)" }}>
                <span aria-hidden="true" className="inline-block w-[22px]" style={{ fontFamily: GLYPH_FONT, color: "var(--brass)" }}>{PLANET_GLYPH[body]}</span>
                {body}
              </th>
              <td>{cell(hd.personality.find((a) => a.body === body), SIDE.personality.label)}</td>
              <td>{cell(hd.design.find((a) => a.body === body), SIDE.design.label)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[13px] leading-relaxed mt-2.5" style={{ color: "var(--foreground-secondary)" }}>
        In 34.2, the 34 is the gate and the 2 is the line, which is your version of that gate.
      </p>
    </section>
  );
}

// ── Shared pieces ───────────────────────────────────────────────────────────

function ExpandRow({ id, open, onToggle, badge, title, meta, children }: {
  id: string; open: boolean; onToggle: () => void; badge: React.ReactNode; title: string; meta: string; children: React.ReactNode;
}) {
  return (
    <div className="rounded-[15px] overflow-hidden" style={CARD}>
      <h3>
        <button onClick={onToggle} aria-expanded={open} aria-controls={`hd-${id}`} className="w-full flex items-center gap-[13px] px-4 py-3 text-left">
          {badge}
          <span className="flex-1 min-w-0">
            <span className="block" style={{ ...HEADING, fontSize: 17, lineHeight: 1.2 }}>{title}</span>
            <span className="block text-[13px] mt-0.5" style={{ color: "var(--foreground-secondary)" }}>{meta}</span>
          </span>
          <span aria-hidden="true" className="shrink-0 text-[20px] leading-none transition-transform" style={{ color: "var(--brass)", transform: open ? "rotate(90deg)" : "none" }}>›</span>
        </button>
      </h3>
      <div id={`hd-${id}`} hidden={!open} className="px-4 pb-[18px] pt-1 flex flex-col gap-3 text-[14.5px] leading-[1.65]" style={{ color: "var(--foreground)", display: open ? undefined : "none" }}>
        {open && children}
      </div>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-[13px] font-bold" style={{ color: "var(--brass)" }}>{label}</h4>
      <p>{children}</p>
    </div>
  );
}

function NeedsBirthTime() {
  return (
    <section aria-labelledby="hd-time" className="rounded-[22px] p-5 mt-5" style={CARD}>
      <h2 id="hd-time" style={{ ...HEADING, fontSize: 22, lineHeight: 1.2 }}>Your birth time comes first</h2>
      <div className="flex flex-col gap-3 mt-2.5 text-[15px] leading-[1.65]" style={{ color: "var(--foreground)" }}>
        <p>{HD_INTRO}</p>
        <p>
          The chart changes through the day you were born, so a guess would often be wrong. Without your birth time, Mapped can&apos;t tell you your type, how you make your best decisions, your profile or your centers.
        </p>
        <p>You can often find the time on your birth certificate, in a baby book or by asking a parent.</p>
      </div>
      <Link href="/account#birth-time" className="mt-5 flex items-center justify-center min-h-[48px] rounded-full font-semibold text-[15px]" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>
        Add my birth time
      </Link>
    </section>
  );
}

function Notice({ title, button, onClick, href, children }: { title: string; button: string; onClick?: () => void; href?: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
      <h1 style={{ ...HEADING, fontSize: 26, lineHeight: 1.2 }}>{title}</h1>
      <div className="flex flex-col gap-3 mt-3 mb-6 max-w-md text-[15px] leading-relaxed" style={{ color: "var(--foreground)" }}>{children}</div>
      <button
        onClick={onClick ?? (() => router.push(href!))}
        className="px-8 min-h-[48px] rounded-full font-semibold text-[15px] active:scale-[0.98] transition-all"
        style={{ background: "var(--brass)", color: "var(--on-brass)" }}
      >
        {button}
      </button>
    </main>
  );
}

// ── Helpers ─────────────────────────────────────────────────────────────────

const gateName = (n: number) => getGate(n)?.name.replace(/^Gate \d+ — /, "") ?? `Gate ${n}`;

const planetLabel = (body: string) => (["Sun", "Earth", "Moon", "North Node", "South Node"].includes(body) ? `The ${body}` : body);

function listOf(items: number[], word: "and" | "or"): string {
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
