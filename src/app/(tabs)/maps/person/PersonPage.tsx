"use client";

/**
 * Someone's page in Connections. One frame for every tab: the sky on top with
 * a drawing and a headline, then full-width panels, then what you can do with
 * the page. The chart tab is the main chart page's own wheel instead.
 */
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import { toPlatonic } from "@/lib/astro/platonicText";
import type { ConnectionReading, ReadingLink } from "@/lib/astro/connectionReading";
import { buildAreas } from "@/lib/astro/person/areas";
import OverviewTab, { overviewTop } from "./OverviewTab";
import CompatTab, { compatTop } from "./CompatTab";
import ChartTab from "./ChartTab";
import { CompositeTab, SolarTab, togetherTop, yearTop } from "./MadeTabs";
import TransitsTab, { transitsTop } from "./TransitsTab";
import { Arrow, Wait, big } from "./ui";
import type { Asp, Body, Cusp, MadeChart, Person, Transit } from "./types";
import "./person.css";

export type PersonTab = "overview" | "synastry" | "chart" | "composite" | "transits" | "solar";
const TABS: [PersonTab, string][] = [["overview", "Overview"], ["synastry", "Compat"], ["chart", "Chart"], ["composite", "Composite"], ["transits", "Transits"], ["solar", "Solar"]];

interface Top { art: ReactNode; rel?: ReactNode; title: string; line?: ReactNode; score?: number; when?: ReactNode; step?: ReactNode; pair?: string[] }

export interface PersonPageProps {
  person: Person;
  you: { planets: Body[] | null; noTime: boolean; unsure?: string[] };
  tab: PersonTab;
  onTab: (t: PersonTab) => void;
  onBack: () => void;
  onEdit: () => void;
  onRemove: () => void;
  /** Why the last Remove didn't work. */
  removeError?: string | null;
  onChangePartner?: () => void;
  planets: Body[] | null; houses: Cusp[]; points: Body[]; aspects: Asp[];
  reading: ConnectionReading<ReadingLink> | null; compare?: { run: () => void; busy: boolean };
  composite: { data: MadeChart | null; busy: boolean; retry: () => void };
  transits: { data: Transit[] | null; sky: Body[]; busy: boolean; date: string; setDate: (d: string) => void; retry: () => void };
  solar: { data: MadeChart | null; busy: boolean; year: number; when: string | null; setYear: (y: number) => void; retry: () => void };
  /** Share and save buttons for a tab. */
  tools: (tab: PersonTab, title: string) => ReactNode;
}

export default function PersonPage(props: PersonPageProps) {
  const { person: p, tab, planets, reading, composite, transits, solar } = props;
  const n = p.first, header = useHeaderHeight(), root = useRef<HTMLDivElement>(null);

  // A new tab starts at its top, unless the page is already there.
  const seen = useRef(tab);
  useEffect(() => {
    if (seen.current === tab) return;
    seen.current = tab;
    if ((root.current?.getBoundingClientRect().top ?? 0) < header) root.current?.scrollIntoView({ block: "start" });
    // The wheel moves the page to whatever was tapped, so leave focus on the tab.
  }, [tab, header]);

  // Without a birth time their Moon could be several degrees away, so the sky can't be said to touch it.
  const skies = useMemo(() => (transits.data && p.noTime
    ? transits.data.flatMap((t) => {
        const met = [t.natalPlanet, ...(t.alsoNatal ?? [])].filter((x) => x !== "Moon");
        return met.length ? [{ ...t, natalPlanet: met[0], alsoNatal: met.slice(1) }] : [];
      })
    : transits.data), [transits.data, p.noTime]);

  const signs = (list: Body[] | null, moon: string | null, unsure: string[] = []) => Object.fromEntries((list ?? []).map((b) => [b.name, b.name === "Moon" ? moon : unsure.includes(b.name) ? null : b.sign])) as Record<string, string | null>;
  const yours = useMemo(() => signs(props.you.planets, props.you.noTime ? null : props.you.planets?.find((b) => b.name === "Moon")?.sign ?? null, props.you.unsure), [props.you.planets, props.you.noTime, props.you.unsure]);
  const theirs = useMemo(() => signs(planets, p.moon, p.unsure), [planets, p.moon, p.unsure]);
  const built = useMemo(() => {
    if (!reading) return null;
    const b = buildAreas(reading.all, n, p.category, yours, theirs);
    // Backstop: nothing about romance on a relative's or a friend's page.
    return p.category === "partner" ? b : { ...b, areas: b.areas.map((a) => ({ ...a, lead: toPlatonic(a.lead), more: toPlatonic(a.more) })) };
  }, [reading, n, p.category, yours, theirs]);

  const empty = (text: string, action?: { label: string; run: () => void }) => (
    <div className="pp-s2"><div className="pp-wait"><p>{text}</p>{action && <button type="button" className="pp-btn" style={{ marginTop: 0 }} onClick={action.run}>{action.label}</button>}</div></div>
  );
  const noChart = () => empty(`This needs ${n}'s birth date and birthplace.`, { label: "Add them", run: props.onEdit });
  const again = (run: () => void) => empty("This didn't load. Check your connection and try again.", { label: "Try again", run });

  let top: Top = overviewTop(p), body: ReactNode = null;
  if (tab === "overview") body = <OverviewTab p={p} onEdit={props.onEdit} />;
  else if (tab === "synastry") {
    if (reading && built) {
      top = compatTop(p, yours.Sun ?? null, reading, built);
      body = reading.all.length ? <CompatTab p={p} reading={reading} built={built} yours={yours} theirs={theirs} onEdit={props.onEdit} youNoTime={props.you.noTime} /> : noChart();
    } else {
      top = { art: top.art, title: `You and ${n}` };
      body = props.compare ? (props.compare.busy ? <Wait>Comparing your charts</Wait> : empty(`Your chart and ${n}'s haven't been compared yet.`, { label: "Compare them", run: props.compare.run })) : noChart();
    }
  } else if (tab === "composite") {
    const c = composite.data;
    top = togetherTop(p, c ?? {});
    body = composite.busy ? <Wait>Blending your charts</Wait> : !planets || !props.you.planets ? empty("Both of your charts need a birth date and a birthplace first.") : c ? <CompositeTab p={p} c={c} /> : again(composite.retry);
  } else if (tab === "transits") {
    top = transitsTop(p, transits.busy ? null : skies, transits.date, transits.setDate);
    body = transits.busy ? <Wait>Reading the sky</Wait> : !planets ? noChart() : skies ? <TransitsTab p={p} all={skies} sky={transits.sky} houses={props.houses} date={transits.date} /> : again(transits.retry);
  } else if (tab === "solar") {
    top = yearTop(p, solar.busy ? null : solar.data, solar.year, solar.busy ? null : solar.when, solar.setYear);
    body = solar.busy ? <Wait>{`Drawing ${n}'s year`}</Wait> : !planets ? noChart() : solar.data ? <SolarTab p={p} c={solar.data} onEdit={props.onEdit} /> : again(solar.retry);
  } else body = planets?.length
    ? <ChartTab p={p} planets={planets} houses={props.houses} points={props.points} aspects={props.aspects} wholeSign={props.houses.length === 12 && props.houses.every((h) => h.absPosition % 30 < 0.005)} tools={props.tools("chart", "")} onEdit={props.onEdit} />
    : noChart();

  const chart = tab === "chart" && !!planets?.length;
  return (
    <main ref={root} className={`pp${chart ? " pp-wide" : ""}`} style={{ "--pp-top": `${header}px`, scrollMarginTop: header } as CSSProperties}>
      <header className="pp-hero" style={chart ? { paddingBottom: 0 } : undefined}>
        <button type="button" className="pp-back" onClick={props.onBack}><Arrow back />Back to your map</button>
        <div className="pp-tabs" role="tablist" aria-label={`${p.name}'s page`}>
          {TABS.map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => props.onTab(k)}>{label}</button>)}
        </div>
        {!chart && (
          <>
            {top.art}
            {top.pair && <div className="pp-pair">{top.pair.map((x) => <span key={x}>{x}</span>)}</div>}
            {top.rel && <p className="pp-rel">{top.rel}</p>}
            {top.step}
            {/* The score leads and the words sit under it. The heading says both, so a screen reader that lands on it hears the number too. */}
            {top.score !== undefined && <p className="pp-score" aria-hidden="true">{top.score}</p>}
            <h1 className={top.score !== undefined ? "pp-said" : big(top.title)} style={top.score !== undefined || top.rel || top.step ? undefined : { marginTop: 18 }}>
              {top.score !== undefined && <span className="sr-only">{`Score ${top.score}. `}</span>}{top.title}
            </h1>
            {top.when && <p className="pp-when">{top.when}</p>}
            {top.line && <p className="pp-line">{top.line}</p>}
          </>
        )}
      </header>
      {body}
      <footer className="pp-foot">
        <button type="button" onClick={props.onEdit}>Edit details</button>
        {!chart && props.tools(tab, top.title)}
        {props.onChangePartner && <button type="button" onClick={props.onChangePartner}>Change partner</button>}
        <button type="button" onClick={props.onRemove}>Remove</button>
        {props.removeError && <p role="alert" className="pp-foot-error">{props.removeError}</p>}
      </footer>
    </main>
  );
}
