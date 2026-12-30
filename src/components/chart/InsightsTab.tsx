"use client";

/**
 * The Insights tab: a big panel for each kind of finding, with a pinned row of
 * buttons to jump between them, and every finding listed with its planets and
 * its answer. Tap one and it opens in place (a mix of two looks, chosen, Dec 26
 * 2026). The words come from ChartInsightsPanel.
 */
import { planetsInShort } from "@/lib/chartWheel/themes";
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from "react";
import InfoTip from "@/components/InfoTip";
import {
  balanceFindings, chartFindings, houseFindings, linkFindings, skyFindings, strengthFindings, tensionFindings, toParagraphs, type Finding,
} from "@/components/ChartInsightsPanel";
import type { ChartAnalysis, Planet } from "@/lib/chartAnalysis";
import type { Contradiction, Stellium } from "@/lib/contradictions";
import PaintedMoon from "@/components/almanac/PaintedMoon";
import { BodyArt } from "./ChartSlices";
import { Art, HouseRing } from "./ReadingTiles";
import type { Tone } from "./PlacementPanels";
import "./insights.css";

export interface AspectRow { p1Name: string; p2Name: string; strength: "strong" | "medium" | "mild"; /** Null when the birth time decides it. */ degrees: string | null; symbol: string; label: string; meaning: string; about: string; governs: string[] }
interface Tip { term: string; explanation: string }

const STRENGTH: { key: AspectRow["strength"]; label: string; text: string }[] = [
  { key: "strong", label: "Strong", text: "The dominant forces in your chart: close links between personal planets that shape your core personality. You feel these every day." },
  { key: "medium", label: "Medium", text: "Clear but less intense influences. They color your personality and show up in recurring patterns, especially under stress or growth." },
  { key: "mild", label: "Mild", text: "Subtle influences you might only notice in specific situations or over long periods. They add texture but don't dominate." },
];

/** One planet, or two or three overlapping, in a box of one size so the titles line up. */
function Bodies({ names }: { names: string[] }) {
  const spots = names.length === 1 ? [[7, 2, 46]] : names.length === 2 ? [[0, 2, 36], [29, 14, 32]] : [[0, 18, 27], [18, 2, 25], [36, 16, 25]];
  return (
    <span className="ci-bodies" aria-hidden="true">
      {names.slice(0, 3).map((n, i) => <BodyArt key={n} name={n} size={spots[i][2]} style={{ position: "absolute", left: spots[i][0], top: spots[i][1] }} />).reverse()}
    </span>
  );
}

/** A finding you can open: its picture, its name and its answer, with the full text under it. */
function Row({ art, title, line, about, children }: { art?: ReactNode; title: string; line?: string; /** What the planets or houses in it stand for. Always in view. */ about?: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <li className="ci-row">
      <h4>
        <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
          {art}
          <span className="ci-what"><b>{title}</b>{line && <small>{line}</small>}</span>
          <span aria-hidden="true" className="cs-l-turn">›</span>
        </button>
      </h4>
      {about && <div className="ci-about">{about.split("\n").map((t) => <p key={t}>{t}</p>)}</div>}
      {open && <div id={id} className="ci-open">{children}</div>}
    </li>
  );
}
const Words = ({ parts }: { parts: Finding["parts"] }) => (
  <>
    {parts.map((p, i) => (
      <Fragment key={i}>
        {p.label && <h5>{p.label}</h5>}
        {toParagraphs(p.text).map((t, n) => <p key={n}>{t}</p>)}
      </Fragment>
    ))}
  </>
);
const Rows = ({ list, children }: { list: Finding[]; children?: ReactNode }) => (
  <ul className="ci-rows">
    {list.map((f) => <Row key={f.key} art={f.bodies ? <Bodies names={f.bodies} /> : undefined} title={f.title} line={f.line} about={f.about}><Words parts={f.parts} /></Row>)}
    {children}
  </ul>
);

/** What a section leads with, in full. */
const Lead = ({ text }: { text: string }) => <div className="ci-lead">{toParagraphs(text).map((t, i) => <p key={i}>{t}</p>)}</div>;
/** Two planets, large, with a line between them. */
const Pair = ({ names }: { names: string[] }) => (
  <div className="ci-pair" aria-hidden="true"><BodyArt name={names[0]} size={84} /><span /><BodyArt name={names[1]} size={84} /></div>
);
const Head = ({ kicker, title, tip }: { kicker: string; title: string; tip?: Tip }) => (
  <div className="ci-head">
    <p className="ci-kicker">{kicker}{tip && <span className="cs-tip"><InfoTip {...tip} /></span>}</p>
    <h3 className="cs-title">{title}</h3>
  </div>
);
const Bar = ({ label, count, most, art, is }: { label: string; count: number; most: number; art?: ReactNode; /** What it stands for. */ is?: string }) => (
  <li className={is ? "ci-is" : undefined}>{art}<span className="ci-bar-name">{label}</span><span className="ci-bar" aria-hidden="true"><i style={{ width: `${(count / (most + 1)) * 100}%` }} /></span><b>{count}</b>{is && <small>{is[0].toUpperCase() + is.slice(1)}</small>}</li>
);

/** Every link between planets, sorted by how strong it is. */
function AllLinks({ aspects }: { aspects: AspectRow[] }) {
  const [tab, setTab] = useState<AspectRow["strength"]>("strong");
  const [open, setOpen] = useState<string | null>(null);
  const active = STRENGTH.find((s) => s.key === tab) ?? STRENGTH[0], shown = aspects.filter((a) => a.strength === tab);
  return (
    <>
      <div className="cs-seg">
        {STRENGTH.map((s) => <button key={s.key} type="button" aria-pressed={tab === s.key} onClick={() => { setTab(s.key); setOpen(null); }}>{s.label} {aspects.filter((a) => a.strength === s.key).length}</button>)}
      </div>
      <p className="ci-note">{active.text}</p>
      {!shown.length && <p>{`There are no ${tab} links in your chart.`}</p>}
      <ul>
        {shown.map((a, i) => {
          const key = `${tab}${i}`, on = open === key;
          return (
            <li key={key} className="hd-rule">
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : key)} className="ci-aspect">
                <span aria-hidden="true" className="hd-label">{a.symbol}</span>
                <span><b>{a.p1Name}</b> {a.label.toLowerCase()} <b>{a.p2Name}</b></span>
                {a.degrees && <small>{a.degrees}°</small>}
                <span aria-hidden="true" className="cs-l-turn">›</span>
              </button>
              {on && (
                <div className="ci-open">
                  <h5>What this means for you</h5><p>{a.meaning}</p>
                  {a.about && <><h5>{`What's a ${a.label.toLowerCase()}?`}</h5><p>{a.about}</p></>}
                  {a.governs.map((g) => <p key={g}>{g}</p>)}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function InsightsTab({ analysis, planets, houses, tensions, stelliums, aspects, birthPhases, noTime, leftOut, tips }: {
  analysis: ChartAnalysis; planets: Planet[];
  /** House cusps. Empty without a birth time. */
  houses: { number: number; sign: string }[];
  tensions: Contradiction[]; stelliums: Stellium[]; aspects: AspectRow[];
  /** With no birth time, the one or two phases the Moon had that day. */
  birthPhases?: { name: string; description: string; image: string }[] | null;
  noTime: boolean;
  /** With no birth time, what was left out because it depends on the time. */
  leftOut?: string | null;
  tips: { tensions: Tip; aspects: Tip };
}) {
  const root = useRef<HTMLDivElement>(null);
  const pulls = tensionFindings(tensions), links = linkFindings(analysis), more = chartFindings(analysis, planets, stelliums);
  const strengths = strengthFindings(analysis, planets), mix = balanceFindings(analysis), home = houseFindings(analysis, planets, houses), sky = skyFindings(analysis, birthPhases);
  const count = (s: AspectRow["strength"]) => aspects.filter((a) => a.strength === s).length;
  const strongest = links[0];

  const sections: { id: string; label: string; tone: Tone; body: ReactNode }[] = [];
  if (pulls.length) sections.push({ id: "stands-out", label: "Stands out", tone: "clay", body: (
    <>
      <Pair names={pulls[0].bodies as string[]} />
      <Head kicker={pulls.length > 1 ? "Your tensions" : "Your tension"} title={pulls[0].title} tip={tips.tensions} />
      <Lead text={`${planetsInShort(pulls[0].bodies ?? [])}\n\n${pulls[0].parts[0].text}`} />
      {pulls.length > 1 && <Rows list={pulls.slice(1)} />}
    </>
  ) });
  if (strongest || more.length || aspects.length) sections.push({ id: "links", label: "Links", tone: "paper", body: (
    <>
      {strongest && <Pair names={strongest.bodies as string[]} />}
      <Head kicker={strongest ? "Your strongest link" : "Your links"} title={strongest ? strongest.together : "How your planets get along"} tip={tips.aspects} />
      {strongest && <Lead text={`${strongest.about}\n\n${strongest.parts[0].text}`} />}
      <Rows list={[...links.slice(1), ...more]}>
        {aspects.length > 0 && (
          <Row title={`All ${aspects.length} links`} line={`${count("strong")} strong, ${count("medium")} medium, ${count("mild")} mild${noTime ? ". These held all day" : ""}`}>
            <AllLinks aspects={aspects} />
          </Row>
        )}
      </Rows>
    </>
  ) });
  if (strengths.rows.length) sections.push({ id: "strengths", label: "Strengths", tone: "peach", body: (
    <><Head kicker="Planet strengths" title={strengths.headline} /><p className="ci-note">Some signs suit a planet, and some make it work harder.</p><Rows list={strengths.rows} /></>
  ) });
  sections.push({ id: "balance", label: "Balance", tone: "lilac", body: (
    <>
      <Head kicker="Your chart balance" title={mix.headline} />
      <ul className="ci-bars">{mix.elements.map((e) => <Bar key={e.name} label={e.name} is={mix.elementIs[e.name]} count={e.count} most={Math.max(...mix.elements.map((x) => x.count))} art={<Art name={e.name} size={42} />} />)}</ul>
      <ul className="ci-rows">
        <Row art={<span className="ci-bodies"><Art name={mix.lead ? (mix.lead as "fire") : "spirit"} size={52} /></span>} title={mix.mix.title} line={mix.mix.line} about={mix.mix.about}><Words parts={mix.mix.parts} /></Row>
        <Row art={<span className="ci-bodies"><Art name="growth" size={50} /></span>} title={mix.mode.title} line={mix.mode.line} about={mix.mode.about}>
          <ul className="ci-bars">{mix.modes.map(([label, n]) => <Bar key={label} label={label} count={n} most={Math.max(...mix.modes.map((x) => x[1]))} />)}</ul>
          <Words parts={mix.mode.parts} />
        </Row>
      </ul>
    </>
  ) });
  if (home.rows.length) sections.push({ id: "houses", label: "Houses", tone: "plum", body: (
    <>
      <div className="ci-side"><HouseRing lit={home.lit} size={112} /><Head kicker="Your houses" title={home.headline} /></div>
      <ul className="ci-rows">
        {home.rows.map((f) => (
          <Row key={f.key} title={f.title} line={f.line} about={f.about} art={f.bodies ? <Bodies names={f.bodies} /> : <span className="ci-bodies"><HouseRing lit={home.lit} size={48} /></span>}><Words parts={f.parts} /></Row>
        ))}
      </ul>
    </>
  ) });
  sections.push({ id: "sky", label: "Sky", tone: "paper", body: (
    <>
      <div className="ci-side">
        {sky.moon.light
          ? <PaintedMoon illum={sky.moon.light.illum} waning={sky.moon.light.waning} size={96} />
          // eslint-disable-next-line @next/next/no-img-element
          : <img src={`/moons/${birthPhases?.[0]?.image ?? "full-moon"}.webp`} alt="" width={96} height={96} className="cs-art" style={{ width: 96, height: 96 }} />}
        <Head kicker="Your birth moon" title={sky.moon.title} />
      </div>
      {sky.moon.unsure && <p className="ci-note">The Moon changed phase on the day you were born, so your birth time decides which of these is yours.</p>}
      {sky.moon.parts.map((p) => <div key={p.label ?? "moon"} className="ci-moon">{p.label && <h4 className="hd-label">{p.label}</h4>}<Lead text={p.text} /></div>)}
      <Rows list={sky.rows} />
    </>
  ) });

  // Which section is under the pinned row now.
  const [now, setNow] = useState(sections[0].id);
  const ids = sections.map((s) => s.id).join(" ");
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // The app scrolls a box inside the page, not the window.
    let box: HTMLElement = document.documentElement;
    for (let n = el.parentElement; n; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflowY)) { box = n; break; }
    const look = () => {
      const line = (el.querySelector(".ci-jump")?.getBoundingClientRect().bottom ?? 0) + 40;
      const all = [...el.querySelectorAll<HTMLElement>("[data-part]")];
      const passed = all.filter((s) => s.getBoundingClientRect().top <= line);
      // The last section can be too short to reach the top of the page.
      const end = box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 4;
      setNow(((end ? all.at(-1) : passed.at(-1)) ?? all[0])?.dataset.part ?? "");
    };
    look();
    document.addEventListener("scroll", look, { passive: true, capture: true });
    return () => document.removeEventListener("scroll", look, { capture: true });
  }, [ids]);
  useEffect(() => {
    const row = root.current?.querySelector<HTMLElement>(".ci-jump"), on = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && on) row.scrollTo({ left: on.offsetLeft - 60, behavior: "smooth" });
  }, [now]);
  const jump = (id: string) => {
    const part = root.current?.querySelector<HTMLElement>(`[data-part="${id}"]`);
    part?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    part?.focus({ preventScroll: true });
  };

  return (
    <div className="ci" ref={root}>
      <nav className="ci-jump" aria-label="Insights">
        {sections.map((s) => <button key={s.id} type="button" aria-current={now === s.id || undefined} onClick={() => jump(s.id)}>{s.label}</button>)}
      </nav>
      <div className="cs-panels">
        {leftOut && <p className="ci-left">{leftOut}</p>}
        {sections.map((s) => <section key={s.id} data-part={s.id} tabIndex={-1} aria-label={s.label} className={`hd-${s.tone} hd-panel`}>{s.body}</section>)}
      </div>
    </div>
  );
}
