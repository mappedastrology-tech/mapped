"use client";

/** Your own page in Connections: your transits, your birthday year, and the sky over you and someone else. */
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import { SolarTab, yearTop } from "./MadeTabs";
import { DateStep, withoutMoon } from "./TransitsTab";
import YourTransits, { yourReads, yourTop, type YearLead } from "./YourTransits";
import BetweenTab from "./BetweenTab";
import { PairArt, TogetherArt } from "./art";
import { Arrow, Wait, big } from "./ui";
import type { Body, Cusp, MadeChart, Transit } from "./types";
import "./person.css";

export type YouTab = "transits" | "solar" | "synastry";
const TABS: [YouTab, string][] = [["transits", "Your transits"], ["solar", "Your year"], ["synastry", "Between us"]];

export interface YouPageProps {
  tab: YouTab; onTab: (t: YouTab) => void; onBack: () => void; onEdit: () => void;
  sun: string | null; hasChart: boolean; noTime: boolean; houses: Cusp[];
  transits: { data: Transit[] | null; sky: Body[]; busy: boolean; date: string; setDate: (d: string) => void; retry: () => void };
  lead: YearLead | null;
  solar: { data: MadeChart | null; busy: boolean; year: number; when: string | null; setYear: (y: number) => void; retry: () => void; tools: ReactNode };
  between: { people: { id: string; name: string; first: string; relation: string; sun: string | null; noTime: boolean }[]; id: string | null; pick: (id: string | null) => void; yours: Transit[] | null; theirs: Transit[] | null; busy: boolean; retry: () => void };
}

export default function YouPage({ tab, transits, solar, between, ...props }: YouPageProps) {
  const header = useHeaderHeight(), root = useRef<HTMLElement>(null), seen = useRef(tab);
  useEffect(() => {
    if (seen.current === tab) return;
    seen.current = tab;
    if ((root.current?.getBoundingClientRect().top ?? 0) < header) root.current?.scrollIntoView({ block: "start" });
  }, [tab, header]);

  const reads = useMemo(() => (transits.data ? yourReads(props.noTime ? withoutMoon(transits.data) : transits.data) : null), [transits.data, props.noTime]);
  const note = (text: string, action: string, run: () => void) => <div className="pp-s2"><div className="pp-wait"><p>{text}</p><button type="button" className="pp-btn" style={{ marginTop: 0 }} onClick={run}>{action}</button></div></div>;
  const again = (run: () => void) => note("This didn't load. Check your connection and try again.", "Try again", run);
  const noChart = () => note("This needs your birth date and birthplace.", "Add them", props.onEdit);

  let top: { art?: ReactNode; step?: ReactNode; title: string; line?: string; when?: string }, body: ReactNode;
  if (tab === "transits") {
    top = { ...yourTop(transits.busy ? null : reads, transits.date), step: props.hasChart && <DateStep date={transits.date} setDate={transits.setDate} /> };
    body = !props.hasChart ? noChart() : transits.busy ? <Wait>Reading the sky</Wait> : reads
      ? <YourTransits reads={reads} sky={transits.sky} houses={props.houses} date={transits.date} noTime={props.noTime} lead={props.lead} /> : again(transits.retry);
  } else if (tab === "solar") {
    top = yearTop({ first: "", sun: props.sun, self: true }, solar.busy ? null : solar.data, solar.year, solar.busy ? null : solar.when, solar.setYear);
    body = !props.hasChart ? noChart() : solar.busy ? <Wait>Drawing your year</Wait> : solar.data
      ? <><SolarTab self p={{ first: "" }} c={solar.data} onEdit={props.onEdit} /><footer className="pp-foot">{solar.tools}</footer></> : again(solar.retry);
  } else {
    const who = between.people.find((x) => x.id === between.id);
    top = who
      ? { art: <PairArt you={props.sun} them={who.sun} score={50} />, title: `You and ${who.first} right now`, line: "This page shows what today's sky is doing to each of you." }
      : { art: <TogetherArt />, title: "Between us", line: "Pick someone to see what today's sky is doing to both of you." };
    top.step = between.people.length > 0 && (
      <div className="pp-step"><label className="pp-pick">{who ? who.name : "Pick a person"}
        <select value={between.id ?? ""} aria-label="Pick a person" onChange={(e) => between.pick(e.target.value || null)}>
          <option value="">Pick a person</option>
          {between.people.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.relation})</option>)}
        </select>
      </label></div>
    );
    const clean = (t: Transit[], noTime: boolean) => (noTime ? withoutMoon(t) : t);
    body = !props.hasChart ? noChart()
      : !between.people.length ? <div className="pp-s2"><div className="pp-wait"><p>Add someone with a birth date and a birthplace, and they will show up here.</p></div></div>
      : !who ? <div className="pp-s2"><div className="pp-rows">{between.people.map((x) => <button key={x.id} type="button" className="pp-row" onClick={() => between.pick(x.id)}><span className="pp-name"><b>{x.name}</b><small>{x.relation}</small></span></button>)}</div></div>
      : between.busy ? <Wait>Reading the sky between you</Wait>
      : between.yours && between.theirs ? <BetweenTab key={who.id} yours={clean(between.yours, props.noTime)} theirs={clean(between.theirs, who.noTime)} first={who.first} />
      : again(between.retry);
  }

  return (
    <main ref={root} className="pp" style={{ "--pp-top": `${header}px`, scrollMarginTop: header } as CSSProperties}>
      <header className="pp-hero">
        <button type="button" className="pp-back" onClick={props.onBack}><Arrow back />Back to your map</button>
        <div className="pp-tabs pp-three" role="tablist" aria-label="Your page">
          {TABS.map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => props.onTab(k)}>{label}</button>)}
        </div>
        {top.art}
        {top.step}
        <h1 className={big(top.title)}>{top.title}</h1>
        {top.when && <p className="pp-when">{top.when}</p>}
        {top.line && <p className="pp-line">{top.line}</p>}
      </header>
      {body}
    </main>
  );
}
