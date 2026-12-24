/* eslint-disable react-hooks/static-components -- temporary mockups, removed before this merges */
"use client";

// TEMPORARY design options for Taylor to pick from. Same made-up person as the
// other pictures. Nothing here is used by the app.

import { useTheme } from "@/components/ThemeProvider";
import { computeHumanDesign } from "@/lib/humanDesign/engine";
import { TYPE_SHARE_PERCENT } from "@/lib/humanDesign/data";
import { DECIDING_STEP, HD_INTRO, STRATEGY_STEP, TYPE_IN_ONE_LINE } from "@/lib/humanDesign/howToUse";
import { getAuthorityContent, getProfileContent, getTypeContent } from "@/lib/humanDesign/content";
import { greetingNameSize } from "@/lib/greeting";
import LabGraph, { type Palette } from "./LabGraph";

const hd = computeHumanDesign({ birthDate: "1994-04-16", birthTime: "23:40", latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago" })!;
const NAME = "Juniper";
const tc = getTypeContent(hd.type)!;
const ac = getAuthorityContent(hd.authority)!;
const pc = getProfileContent(hd.profile)!;
const graph = { definedCenters: hd.definedCenters, definedChannels: hd.definedChannels, activeGates: hd.activeGates };
const STEPS: [string, string][] = [
  ["When something comes up", STRATEGY_STEP[hd.type]],
  ["When you decide", DECIDING_STEP[hd.authority]],
  ["How you can tell", `A feeling of ${hd.signature.toLowerCase()} means you are on track. When you notice ${hd.notSelf.toLowerCase()}, go back to the first two steps.`],
];
const serif = "'Instrument Serif', Georgia, serif";
const caps = "'Le Jour Serif', Georgia, serif";
const PAGE = "flex-1 flex flex-col pb-8 max-w-lg mx-auto w-full";

function Row({ track, on, onInk, ink, border, bg }: { track: string; on: string; onInk: string; ink: string; border: string; bg: string }) {
  return (
    <div className="sticky z-[30] py-2 my-2 px-5" style={{ top: 69, background: bg }}>
      <div className="flex gap-1 p-1 rounded-[14px]" style={{ background: track, border: `0.5px solid ${border}` }}>
        {["Type", "Centers", "Gates"].map((t, i) => (
          <span key={t} className="flex-1 min-h-[44px] rounded-[11px] text-[14px] font-semibold flex items-center justify-center" style={i === 0 ? { background: on, color: onInk } : { color: ink }}>{t}</span>
        ))}
      </div>
    </div>
  );
}

// ── 1. Like the Home greeting ───────────────────────────────────────────────
export function Option1() {
  const { theme } = useTheme();
  const light = theme === "light";
  const p: Palette = {
    colors: { head: "#c9a961", ajna: "#9AA6C8", throat: "#c9a961", g: "#c9a961", heart: "#b5654a", sacral: "#b5654a", solarPlexus: "#9AA6C8", spleen: "#4A5C8C", root: "#4A5C8C" },
    line: light ? "rgba(60,45,25,0.28)" : "rgba(237,230,214,0.24)", outline: light ? "rgba(60,45,25,0.6)" : "rgba(237,230,214,0.6)",
    open: light ? "#f7f0df" : "#1A1612", on: light ? "#3a2c18" : "#f3ead0", body: light ? "rgba(168,138,64,0.10)" : "rgba(237,230,214,0.06)", glow: light ? "#a88a40" : "#d4a13a",
  };
  const card = { background: "var(--background-card)", border: "0.5px solid var(--border-card)" };
  const Label = ({ children }: { children: React.ReactNode }) => <p className="text-[12px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--brass)" }}>{children}</p>;
  const Title = ({ children }: { children: React.ReactNode }) => <h2 className="mt-2 text-[23px] leading-[1.15]" style={{ fontFamily: caps, fontWeight: 400, color: "var(--foreground)" }}>{children}</h2>;
  const Body = ({ children }: { children: React.ReactNode }) => <p className="text-[14.5px] leading-[1.65] mt-2" style={{ color: "var(--foreground-secondary)" }}>{children}</p>;
  return (
    <main className={PAGE}>
      <div className="px-5 pt-6 text-center">
        <div className="w-[150px] mx-auto"><LabGraph mini p={p} {...graph} /></div>
        <h1 className="flex flex-col items-center mt-4">
          <span className="text-[29px] leading-[1.1] tracking-[0.14em] uppercase" style={{ fontFamily: "var(--font-greeting)", color: "var(--foreground)" }}>Your design.</span>
          <span className="leading-[1.18] mt-1" style={{ fontFamily: "var(--font-script)", color: "var(--brass)", fontSize: greetingNameSize(NAME) }}>{NAME}</span>
        </h1>
        <p className="text-[13px] tracking-[0.08em] mt-2" style={{ fontFamily: "var(--font-greeting-line)", color: "var(--foreground)", opacity: 0.8 }}>april 16, 1994 · 11:40 pm · chicago</p>
      </div>
      <div className="px-5 mt-6 flex flex-col gap-3">
        <section className="rounded-[22px] p-5" style={card}>
          <Label>Your type</Label><Title>{hd.type}</Title><Body>{TYPE_IN_ONE_LINE[hd.type]}</Body>
          <p className="text-[13px] mt-3" style={{ color: "var(--foreground-secondary)" }}>About {TYPE_SHARE_PERCENT[hd.type]} in 100 people share this type.</p>
        </section>
        <section className="rounded-[22px] p-5" style={card}>
          <Label>New here?</Label><Title>How to use it</Title><Body>{HD_INTRO}</Body>
          <div className="flex flex-col gap-2.5 mt-4">
            {STEPS.map(([t, b], i) => (
              <div key={t} className="rounded-[16px] p-3.5 flex gap-3.5 items-start" style={{ background: light ? "rgba(168,138,64,0.10)" : "rgba(237,230,214,0.05)", border: "0.5px solid var(--border-card)" }}>
                <span className="shrink-0 w-9 text-center text-[34px] leading-[1]" style={{ fontFamily: caps, color: "var(--brass)" }}>{i + 1}</span>
                <span><span className="block text-[14.5px] font-semibold" style={{ color: "var(--foreground)" }}>{t}</span><span className="block text-[14px] leading-[1.55] mt-0.5" style={{ color: "var(--foreground-secondary)" }}>{b}</span></span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <Row track="var(--background-card)" on="var(--brass)" onInk="var(--on-brass)" ink="var(--foreground-secondary)" border="var(--border-card)" bg="var(--background)" />
      <div className="px-5 flex flex-col gap-3">
        <section className="rounded-[22px] p-5" style={card}><Label>How you decide</Label><Title>{ac.name}</Title><Body>{ac.description}</Body><Body>{ac.howToDecide}</Body></section>
        <section className="rounded-[22px] p-5" style={card}><Label>Your profile</Label><Title>{hd.profile} {hd.profileName}</Title><Body>{pc.description}</Body></section>
      </div>
    </main>
  );
}

// ── 2. Night sky, like Connections ──────────────────────────────────────────
export function Option2() {
  const p: Palette = {
    colors: { head: "#d4b878", ajna: "#9AA6C8", throat: "#d4b878", g: "#d4b878", heart: "#d99b8a", sacral: "#d99b8a", solarPlexus: "#B4BDD8", spleen: "#7A8AB8", root: "#7A8AB8" },
    line: "rgba(180,189,216,0.32)", outline: "rgba(180,189,216,0.75)", open: "rgba(10,14,30,0.65)", on: "#fff3d6", body: "rgba(154,166,200,0.07)", glow: "#e6c678",
  };
  const sky = { backgroundImage: "url('/night-sky.webp')", backgroundSize: "cover", backgroundPosition: "center top", backgroundColor: "#070a16" };
  const card = { ...sky, backgroundSize: "520px", border: "0.5px solid rgba(180,189,216,0.3)" };
  const ink = "#f2efe6", soft = "#cfd4e4";
  const Label = ({ c, children }: { c: string; children: React.ReactNode }) => <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em]" style={{ color: c }}>{children}</p>;
  const Title = ({ children }: { children: React.ReactNode }) => <h2 className="mt-1.5 text-[27px] leading-[1.1]" style={{ fontFamily: serif, fontWeight: 400, color: ink }}>{children}</h2>;
  const Body = ({ children }: { children: React.ReactNode }) => <p className="text-[14.5px] leading-[1.65] mt-2" style={{ color: soft }}>{children}</p>;
  return (
    <main className={PAGE}>
      <section className="px-5 pt-5 pb-7" style={sky}>
        <h1 className="text-[36px] leading-[1.05]" style={{ fontFamily: serif, fontWeight: 400, color: ink }}>{NAME}&rsquo;s <em style={{ color: "#e6c678" }}>design</em></h1>
        <p className="text-[13px] mt-1.5" style={{ color: soft }}>April 16, 1994 · 11:40 PM · Chicago, Illinois</p>
        <div className="w-[196px] mx-auto mt-5" style={{ filter: "drop-shadow(0 0 16px rgba(230,198,120,0.35))" }}><LabGraph mini p={p} {...graph} /></div>
        <div className="text-center mt-5">
          <h2 className="text-[33px] leading-[1.08]" style={{ fontFamily: serif, fontWeight: 400, color: ink }}>{hd.type}</h2>
          <p className="text-[15px] leading-[1.6] mt-2 px-2" style={{ color: soft }}>{TYPE_IN_ONE_LINE[hd.type]}</p>
        </div>
      </section>
      <div className="px-4 mt-4 flex flex-col gap-3">
        <section className="rounded-[22px] p-5" style={card}>
          <Label c="#e6c678">New to human design?</Label><Body>{HD_INTRO}</Body>
          <div className="mt-2">
            {STEPS.map(([t, b], i) => (
              <div key={t} className="flex gap-3.5 items-start py-3.5" style={{ borderTop: "0.5px solid rgba(180,189,216,0.22)" }}>
                <span className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[15px] font-semibold" style={{ color: ink, border: "1.2px solid #9AA6C8", boxShadow: "0 0 12px rgba(154,166,200,0.55)", background: "#0b1022" }}>{i + 1}</span>
                <span><span className="block text-[15px] font-semibold" style={{ color: ink }}>{t}</span><span className="block text-[14px] leading-[1.55] mt-0.5" style={{ color: soft }}>{b}</span></span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <Row track="#0d1226" on="#d4b878" onInk="#14110E" ink={soft} border="rgba(180,189,216,0.35)" bg="var(--background)" />
      <div className="px-4 flex flex-col gap-3">
        <section className="rounded-[22px] p-5" style={card}><Label c="#e3a99b">How you decide</Label><Title>{ac.name}</Title><Body>{ac.description}</Body><Body>{ac.howToDecide}</Body></section>
        <section className="rounded-[22px] p-5" style={card}><Label c="#B4BDD8">Your profile</Label><Title>{hd.profile} {hd.profileName}</Title><Body>{pc.description}</Body></section>
      </div>
    </main>
  );
}

// ── 3. Color panels, like the website and the free calculator ───────────────
export function Option3() {
  const p: Palette = {
    colors: { head: "#d4b878", ajna: "#9AA6C8", throat: "#d4b878", g: "#d4b878", heart: "#c98a6b", sacral: "#c98a6b", solarPlexus: "#9AA6C8", spleen: "#EDE6D6", root: "#EDE6D6" },
    line: "rgba(237,230,214,0.25)", outline: "rgba(237,230,214,0.65)", open: "#1a2548", on: "#fff3d6", body: "rgba(154,166,200,0.12)", glow: "#d4b878",
  };
  const Panel = ({ bg, ink, line, label, labelInk, title, children }: { bg: string; ink: string; line?: string; label: string; labelInk: string; title: string; children: React.ReactNode }) => (
    <section className="rounded-[22px] p-5" style={{ background: bg, color: ink, border: line ? `1px solid ${line}` : undefined }}>
      <p className="text-[13px] font-semibold" style={{ color: labelInk }}>{label}</p>
      <h2 className="mt-1 text-[29px] leading-[1.08]" style={{ fontFamily: serif, fontWeight: 400 }}>{title}</h2>
      <div className="text-[14.5px] leading-[1.65] mt-2 flex flex-col gap-2.5">{children}</div>
    </section>
  );
  return (
    <main className={PAGE}>
      <div className="px-4 pt-4 flex flex-col gap-3">
        <section className="rounded-[24px] p-5 pb-6" style={{ background: "#1a2548", color: "#f4efe2" }}>
          <p className="text-[13px] font-semibold" style={{ color: "#d4b878" }}>Your human design</p>
          <h1 className="mt-2 text-[40px] leading-[1.02]" style={{ fontFamily: serif, fontWeight: 400 }}>{NAME}, you&rsquo;re a {hd.type}.</h1>
          <div className="flex gap-4 items-center mt-4">
            <div className="flex-1"><p className="text-[19px] leading-[1.3]" style={{ fontFamily: serif, color: "#e0c98f" }}>{TYPE_IN_ONE_LINE[hd.type]}</p>
              <p className="text-[13px] mt-3 leading-[1.5]" style={{ color: "#c3cbe2" }}>About {TYPE_SHARE_PERCENT[hd.type]} in 100 people share this type.</p></div>
            <div className="w-[122px] shrink-0"><LabGraph mini p={p} {...graph} /></div>
          </div>
        </section>
        <section className="rounded-[22px] p-5" style={{ background: "#fdf8ea", color: "#2b2318", border: "1px solid #e6d9b8" }}>
          <h2 className="text-[29px] leading-[1.08]" style={{ fontFamily: serif, fontWeight: 400 }}>New to human design?</h2>
          <p className="text-[14.5px] leading-[1.65] mt-2">{HD_INTRO}</p>
          <div className="flex flex-col gap-3.5 mt-4">
            {STEPS.map(([t, b], i) => (
              <div key={t} className="flex gap-3.5 items-start">
                <span className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-[14px] font-bold" style={{ background: "#34467A", color: "#fff" }}>{i + 1}</span>
                <span><span className="block text-[15px] font-semibold">{t}</span><span className="block text-[14px] leading-[1.55] mt-0.5">{b}</span></span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <Row track="#fdf8ea" on="#34467A" onInk="#fff" ink="#4a3f2f" border="#d9c89c" bg="var(--background)" />
      <div className="px-4 flex flex-col gap-3">
        <Panel bg="#f3dfb4" ink="#2b2318" line="#dcc288" labelInk="#7a4a12" label="How you decide" title={ac.name}><p>{ac.description}</p><p>{ac.howToDecide}</p></Panel>
        <Panel bg="#dfe2ef" ink="#1c2340" line="#b9c1da" labelInk="#34467A" label="Your profile" title={`${hd.profile} ${hd.profileName}`}><p>{pc.description}</p></Panel>
        <Panel bg="#ecd0c1" ink="#33201a" line="#d3a994" labelInk="#7A3028" label="When something feels off" title={hd.notSelf}><p>{tc.notSelfDetail}</p></Panel>
      </div>
    </main>
  );
}
