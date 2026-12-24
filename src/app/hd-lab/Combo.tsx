"use client";

// TEMPORARY: the three looks combined into one page, for Taylor to see before
// anything is built. The night sky holds the chart and the name in the Home
// greeting's lettering, and every section under it has its own color panel.

import { useTheme } from "@/components/ThemeProvider";
import { computeHumanDesign } from "@/lib/humanDesign/engine";
import { CENTER_NAMES, CENTER_ORDER, HD_BODIES, TYPE_SHARE_PERCENT, type CenterId } from "@/lib/humanDesign/data";
import { DECIDING_STEP, HD_INTRO, STRATEGY_STEP, TYPE_IN_ONE_LINE } from "@/lib/humanDesign/howToUse";
import { getAuthorityContent, getChannel, getGate, getProfileContent, getTypeContent } from "@/lib/humanDesign/content";
import { greetingNameSize } from "@/lib/greeting";
import LabGraph, { type Palette } from "./LabGraph";

const hd = computeHumanDesign({ birthDate: "1994-04-16", birthTime: "23:40", latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago" })!;
const NAME = "Juniper";
const tc = getTypeContent(hd.type)!;
const ac = getAuthorityContent(hd.authority)!;
const pc = getProfileContent(hd.profile)!;
const graph = { definedCenters: hd.definedCenters, definedChannels: hd.definedChannels, activeGates: hd.activeGates };
const serif = "'Instrument Serif', Georgia, serif";
const GLYPH_FONT = "'Noto Sans Symbols', 'Noto Sans Symbols 2', 'Segoe UI Symbol', serif";
const GLYPH: Record<string, string> = { Sun: "☉", Earth: "⊕", "North Node": "☊", "South Node": "☋", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄", Uranus: "♅", Neptune: "♆", Pluto: "♇" };

interface Tone { bg: string; ink: string; line: string; accent: string; on: string }
type Tones = Record<"cream" | "gold" | "lavender" | "clay" | "navy", Tone>;
interface Version { day: Tones; night: Tones; centers: Record<CenterId, string>; lead: string; row: string; tint: string; soft: string }
const t = (bg: string, ink: string, line: string, accent: string, on: string): Tone => ({ bg, ink, line, accent, on });
const centers = (a: string, b: string, c: string): Record<CenterId, string> => ({ head: a, ajna: b, throat: a, g: a, heart: c, sacral: c, solarPlexus: b, spleen: b, root: b });

// The tone names say which section a panel belongs to: cream = intro, navy =
// type, gold = how you decide, lavender = profile, clay = when something feels off.
const VERSIONS: Version[] = [
  { // 0: the first combined picture
    day: { cream: t("#fdf8ea", "#2b2318", "#e2d3ad", "#34467A", "#fff"), gold: t("#f3dfb4", "#2b2318", "#dcc288", "#7a4a12", "#fff"), lavender: t("#dfe2ef", "#1c2340", "#b9c1da", "#34467A", "#fff"), clay: t("#ecd0c1", "#33201a", "#d3a994", "#7A3028", "#fff"), navy: t("#1a2548", "#f4efe2", "#34406d", "#e6c678", "#14110E") },
    night: { cream: t("#2C2216", "#f2e9d3", "#4f3f28", "#e0c98f", "#1d1508"), gold: t("#4a3413", "#f8eed4", "#775826", "#efcb78", "#1d1508"), lavender: t("#2a3155", "#eceef8", "#4a5688", "#c0c8e2", "#14182b"), clay: t("#4b251d", "#f8e6dd", "#75402f", "#efb09c", "#2a120c"), navy: t("#1a2548", "#f4efe2", "#34406d", "#e6c678", "#14110E") },
    centers: centers("#d4b878", "#9AA6C8", "#d99b8a"), lead: "#e6c678", row: "#101831", tint: "transparent", soft: "#c3cbe2",
  },
  { // 1: navy and brass, as on the holiday and chart-lesson posts
    day: { cream: t("#fdf8ec", "#1a2548", "#dcc48a", "#1a2548", "#f4e3b4"), navy: t("#1a2548", "#f4efe2", "#3b4a7c", "#e2c785", "#14110E"), gold: t("#e6cd92", "#1a2040", "#c0a056", "#1a2548", "#fff"), lavender: t("#fdf8ec", "#1a2548", "#dcc48a", "#7c5d17", "#fff"), clay: t("#2E3B5E", "#f4efe2", "#55659a", "#e2c785", "#14110E") },
    night: { cream: t("#10172e", "#f0ead9", "#8a713c", "#e2c785", "#14110E"), navy: t("#1e2c58", "#f4efe2", "#46568c", "#e2c785", "#14110E"), gold: t("#d9bd7a", "#141a33", "#b2944d", "#141d3c", "#fff"), lavender: t("#10172e", "#f0ead9", "#8a713c", "#e2c785", "#14110E"), clay: t("#34467A", "#f6f2e6", "#5f74b0", "#f0d796", "#14110E") },
    centers: centers("#e2c785", "#c9a961", "#f0e2b8"), lead: "#e6c678", row: "#101831", tint: "transparent", soft: "#cfd6ea",
  },
  { // 2: clay and lavender, as on the weekly outlook and blog pages
    day: { cream: t("#fbf7f3", "#2b2440", "#d8cbdc", "#5b4a7a", "#fff"), navy: t("#5b4a7a", "#f9f5fc", "#8673a8", "#f3c3ae", "#2a120c"), gold: t("#f3c9b3", "#3a1c10", "#dba287", "#8a3a1f", "#fff"), lavender: t("#ddd0ea", "#2f2450", "#bba9d1", "#5b4a7a", "#fff"), clay: t("#98472a", "#fff5ee", "#bf7355", "#ffd9c4", "#3a1c10") },
    night: { cream: t("#231f3a", "#efe8f6", "#4b4273", "#e09478", "#1f0f08"), navy: t("#4a3d6e", "#f5f0fb", "#7565a3", "#f0b49c", "#2a120c"), gold: t("#d98f72", "#24100a", "#b56c50", "#3d190c", "#fff"), lavender: t("#322b57", "#efe8f8", "#5c5088", "#cdbcf0", "#1c1533"), clay: t("#8a4128", "#fff3ec", "#b56849", "#ffd2bb", "#3a1c10") },
    centers: centers("#e8a88c", "#b7a5dc", "#d97f5e"), lead: "#f0b49c", row: "#2a2348", tint: "rgba(74,61,110,0.42)", soft: "#e2d8ef",
  },
  { // 3: sage and rose, from the journal's prompt and tarot colors
    day: { cream: t("#fdf9ee", "#26331f", "#d3d9bd", "#3f6646", "#fff"), navy: t("#3f6646", "#f7f8ec", "#6b9270", "#f6cdd6", "#33121e"), gold: t("#f4d3d9", "#40182a", "#dfa8b5", "#8c3f58", "#fff"), lavender: t("#d5e2cb", "#20331f", "#a9c19d", "#365a3d", "#fff"), clay: t("#95485f", "#fff6f6", "#c07c90", "#ffdfe5", "#40182a") },
    night: { cream: t("#1b2a20", "#eef0df", "#3d5a44", "#a9cfad", "#10200f"), navy: t("#365a3d", "#f5f8ea", "#5f8a67", "#f3c0cc", "#33121e"), gold: t("#d99bb0", "#2f0f1c", "#b77489", "#4d1a2d", "#fff"), lavender: t("#253a2b", "#eaf1e0", "#4b6e53", "#a9cfad", "#10200f"), clay: t("#874660", "#fff2f4", "#b0708a", "#ffd3de", "#33121e") },
    centers: centers("#e3a9bd", "#8fb894", "#c9748d"), lead: "#f0bccb", row: "#1c3022", tint: "rgba(28,62,42,0.40)", soft: "#dbe8d8",
  },
];
const V = VERSIONS[typeof window === "undefined" ? 0 : Number(new URLSearchParams(window.location.search).get("c") ?? 0)] ?? VERSIONS[0];
const COLORS = V.centers;
const SKY: Palette = { colors: COLORS, line: "rgba(200,205,220,0.32)", outline: "rgba(200,205,220,0.75)", open: "#0b1020", on: "#fff3d6", body: "rgba(180,185,205,0.07)", glow: V.lead };
const sky = { backgroundImage: `linear-gradient(${V.tint}, ${V.tint}), url('/night-sky.webp')`, backgroundColor: "#070a16" };

const body = "text-[14.5px] leading-[1.65]";

function Panel({ tone, label, title, children }: { tone: Tone; label?: string; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[22px] p-5" style={{ background: tone.bg, color: tone.ink, border: `1px solid ${tone.line}` }}>
      {label && <p className="text-[13px] font-semibold mb-1" style={{ color: tone.accent }}>{label}</p>}
      <h2 className="text-[29px] leading-[1.08]" style={{ fontFamily: serif, fontWeight: 400 }}>{title}</h2>
      <div className={`${body} mt-2 flex flex-col gap-2.5`}>{children}</div>
    </section>
  );
}

function Sub({ tone, label, children }: { tone: Tone; label: string; children: React.ReactNode }) {
  return <div className="pt-3" style={{ borderTop: `1px solid ${tone.line}` }}><h3 className="text-[14px] font-semibold" style={{ color: tone.accent }}>{label}</h3><p>{children}</p></div>;
}

function Row({ tab }: { tab: string }) {
  return (
    <div className="sticky z-[30] py-2 px-4" style={{ top: 69 }}>
      <div className="flex gap-1 p-1 rounded-[15px]" style={{ background: V.row, border: `1px solid ${V.lead}8c`, boxShadow: "0 6px 18px rgba(8,10,22,0.35)" }}>
        {["Type", "Centers", "Gates"].map((t) => {
          const on = t.toLowerCase() === tab;
          return <span key={t} className="flex-1 min-h-[44px] rounded-[11px] text-[14.5px] font-semibold flex items-center justify-center" style={on ? { background: V.lead, color: "#14110E" } : { color: "#dfe3f0" }}>{t}</span>;
        })}
      </div>
    </div>
  );
}

const ABOUT: Record<CenterId, string> = {
  head: "Questions and inspiration", ajna: "Thinking and opinions", throat: "Speaking and acting", g: "Love and direction",
  heart: "Willpower and self-worth", sacral: "Energy for work and life", solarPlexus: "Feelings and moods", spleen: "Instinct and safety", root: "Pressure and drive",
};

const lead = (title: string, text: string) => (text.startsWith(`${title}. `) ? text.slice(title.length + 2) : text);
const gate = (n: number) => getGate(n)!.name.replace(/^Gate \d+ — /, "").replace("/", " / ");

export default function Combo() {
  const { theme } = useTheme();
  const T = theme === "light" ? V.day : V.night;
  const params = new URLSearchParams(window.location.search);
  const tab = params.get("tab") ?? "type";
  const jump = params.get("bare") && tab !== "type";
  const cross = [...new Set<number>(hd.incarnationCross.gates)];
  const rest = hd.activeGates.filter((g) => !cross.includes(g));
  const steps: [string, string][] = [
    ["When something comes up", STRATEGY_STEP[hd.type]],
    ["When you decide", DECIDING_STEP[hd.authority]],
    ["How you can tell", `A feeling of ${hd.signature.toLowerCase()} means you are on track. When you notice ${hd.notSelf.toLowerCase()}, go back to the first two steps.`],
  ];

  const centerRows = (ids: CenterId[], tone: Tone, on: boolean) => ids.map((id) => (
    <div key={id} className="flex items-center gap-3 py-2.5" style={{ borderTop: `1px solid ${tone.line}` }}>
      <span className="shrink-0 w-[32px] h-[32px] rounded-[9px]" style={on ? { background: COLORS[id], border: "1.5px solid #fff3d6" } : { border: `1.8px solid ${tone.accent}` }} />
      <span className="flex-1"><span className="block text-[20px] leading-[1.15]" style={{ fontFamily: serif }}>{CENTER_NAMES[id]}</span><span className="block text-[13px] leading-[1.4] mt-0.5">{ABOUT[id]}</span></span>
      <span className="text-[22px] leading-none" style={{ color: tone.accent }}>›</span>
    </div>
  ));

  return (
    <main className="flex-1 flex flex-col pb-8 max-w-lg mx-auto w-full">
      {!jump && (
        <>
          <section className="px-5 pt-5 pb-7 text-center" style={{ ...sky, backgroundSize: "cover", backgroundPosition: "center top" }}>
            <div className="w-[158px] mx-auto" style={{ filter: `drop-shadow(0 0 16px ${V.lead}59)` }}><LabGraph mini p={SKY} {...graph} /></div>
            <h1 className="flex flex-col items-center mt-4">
              <span className="text-[27px] leading-[1.1] tracking-[0.14em] uppercase" style={{ fontFamily: "var(--font-greeting)", color: "#f2efe6" }}>Your design.</span>
              <span className="leading-[1.18] mt-1" style={{ fontFamily: "var(--font-script)", color: V.lead, fontSize: greetingNameSize(NAME) }}>{NAME}</span>
            </h1>
            <p className="text-[27px] leading-[1.12] mt-2" style={{ fontFamily: serif, color: "#f2efe6" }}>You&rsquo;re a {hd.type}.</p>
            <p className="text-[14.5px] leading-[1.55] mt-2 px-1" style={{ color: "#d6daea" }}>{TYPE_IN_ONE_LINE[hd.type]}</p>
          </section>
          <div className="px-4 mt-3.5 mb-1.5">
            <Panel tone={T.cream} title="New to human design?">
              <p>{HD_INTRO}</p>
              <div className="flex flex-col gap-3.5 mt-1.5">
                {steps.map(([st, b], i) => (
                  <div key={st} className="flex gap-3.5 items-start">
                    <span className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-[14px] font-bold" style={{ background: T.cream.accent, color: T.cream.on }}>{i + 1}</span>
                    <span><span className="block text-[15px] font-semibold">{st}</span><span className="block text-[14px] leading-[1.55] mt-0.5">{b}</span></span>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </>
      )}

      <Row tab={tab} />

      <div className="px-4 mt-1.5 flex flex-col gap-3">
        {tab === "type" && (
          <>
            <Panel tone={T.navy} label="Your type" title={hd.type}>
              <p>{tc.description}</p>
              <Sub tone={T.navy} label="How to practice it">{tc.application}</Sub>
              <p className="text-[13px]" style={{ color: V.soft }}>About {TYPE_SHARE_PERCENT[hd.type]} in 100 people share this type.</p>
            </Panel>
            <Panel tone={T.gold} label="How you decide" title={ac.name}><p>{ac.description}</p><Sub tone={T.gold} label="Try this">{ac.howToDecide}</Sub></Panel>
            <Panel tone={T.lavender} label="Your profile" title={`${hd.profile} ${hd.profileName}`}><p>{pc.description}</p><Sub tone={T.lavender} label="How to live it">{pc.application}</Sub></Panel>
            <Panel tone={T.clay} label="When something feels off" title={hd.notSelf}><p>{lead(hd.notSelf, tc.notSelfDetail)}</p></Panel>
          </>
        )}

        {tab === "centers" && (
          <>
            <section className="rounded-[22px] p-5 pb-6" style={{ ...sky, backgroundSize: "cover", backgroundPosition: "center top", border: "1px solid rgba(180,189,216,0.3)", color: "#f2efe6" }}>
              <h2 className="text-[29px] leading-[1.08]" style={{ fontFamily: serif, fontWeight: 400 }}>Your chart</h2>
              <p className={`${body} mt-1.5 mb-4`} style={{ color: "#d6daea" }}>The nine shapes are your centers and the gold numbers are your gates. Tap any of them to see what it means for you.</p>
              <LabGraph plain p={SKY} {...graph} />
            </section>
            <Panel tone={T.gold} label="Your colored centers" title="These are always on">
              <p>A colored center is a steady part of you that you can count on.</p>
              <div>{centerRows(CENTER_ORDER.filter((c) => hd.definedCenters.includes(c)), T.gold, true)}</div>
            </Panel>
            <Panel tone={T.lavender} label="Your open centers" title="These pick up on other people">
              <p>An open center is where you take in the people around you, and where you can grow wise over time.</p>
              <div>{centerRows(CENTER_ORDER.filter((c) => !hd.definedCenters.includes(c)), T.lavender, false)}</div>
            </Panel>
          </>
        )}

        {tab === "gates" && (
          <>
            <Panel tone={T.gold} label="Your strongest gates" title="The four that lead your chart">
              <p>These come from the Sun and the Earth, which count for the most.</p>
              <div>
                {cross.map((n) => (
                  <div key={n} className="flex items-center gap-3 py-2.5" style={{ borderTop: `1px solid ${T.gold.line}` }}>
                    <span className="shrink-0 w-[40px] h-[40px] rounded-full flex items-center justify-center text-[15px] font-bold" style={{ background: T.gold.accent, color: T.gold.on }}>{n}</span>
                    <span className="flex-1"><span className="block text-[20px] leading-[1.15]" style={{ fontFamily: serif }}>{gate(n)}</span><span className="block text-[13px] leading-[1.4] mt-0.5">{getGate(n)!.keynote}</span></span>
                    <span className="text-[22px] leading-none" style={{ color: T.gold.accent }}>›</span>
                  </div>
                ))}
              </div>
            </Panel>
            <Panel tone={T.clay} label="Your channels" title="Where two gates connect">
              <p>A channel joins two of your centers, and it is a talent that stays with you.</p>
              {hd.definedChannels.map((ch) => {
                const c = getChannel(ch.gates[0], ch.gates[1])!;
                return (
                  <div key={ch.gates.join("-")} className="pt-3" style={{ borderTop: `1px solid ${T.clay.line}` }}>
                    <h3 className="text-[20px] leading-[1.15]" style={{ fontFamily: serif, fontWeight: 400 }}>{c.name}</h3>
                    <p className="text-[13.5px] leading-[1.5] mt-0.5">Gates {ch.gates[0]} and {ch.gates[1]} join your {CENTER_NAMES[ch.centers[0]]} and {CENTER_NAMES[ch.centers[1]]} centers.</p>
                  </div>
                );
              })}
            </Panel>
            <Panel tone={T.cream} label="Your other gates" title="More traits switched on in you">
              <div className="grid grid-cols-2 gap-2 mt-1">
                {rest.map((n) => (
                  <div key={n} className="flex items-center gap-2 rounded-[13px] p-2 min-h-[52px]" style={{ border: `1px solid ${T.cream.line}` }}>
                    <span className="shrink-0 w-[32px] h-[32px] rounded-full flex items-center justify-center text-[13px] font-bold" style={{ background: T.cream.accent, color: T.cream.on }}>{n}</span>
                    <span className="text-[13px] leading-[1.25] font-medium">{gate(n)}</span>
                  </div>
                ))}
              </div>
            </Panel>
            <Panel tone={T.navy} label="Where your gates come from" title="Two moments make your chart">
              <p>The day you were born gives your conscious side. About three months earlier gives your unconscious side, which other people often see first.</p>
              <table className="w-full text-[14.5px]">
                <thead><tr className="text-[13px]" style={{ color: V.soft }}><th className="text-left font-semibold pb-1.5">Planet</th><th className="font-semibold pb-1.5">Conscious</th><th className="font-semibold pb-1.5">Unconscious</th></tr></thead>
                <tbody>
                  {HD_BODIES.map((b) => {
                    const cell = (side: "personality" | "design") => { const a = hd[side].find((x) => x.body === b)!; return `${a.gate}.${a.line}`; };
                    return (
                      <tr key={b} style={{ borderTop: `1px solid ${T.navy.line}` }}>
                        <th className="text-left font-medium py-[7px]"><span className="inline-block w-[24px]" style={{ fontFamily: GLYPH_FONT, color: T.navy.accent, fontSize: b === "Earth" ? 11 : undefined }}>{GLYPH[b]}{"\uFE0E"}</span>{b}</th>
                        <td className="text-center font-semibold tabular-nums">{cell("personality")}</td>
                        <td className="text-center font-semibold tabular-nums">{cell("design")}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Panel>
          </>
        )}
      </div>
    </main>
  );
}
