"use client";

/**
 * Their birth chart, on the same wheel and in the same panels as your own
 * chart page: tap a slice to zoom in, tap a planet to read about it, with the
 * planets, the patterns and the birth details underneath.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import ChartSlices, { BodyArt, PLANET_ART, type ChartHandle } from "@/components/chart/ChartSlices";
import { Panel, Part } from "@/components/chart/PlacementPanels";
import { signPlateSrc } from "@/components/SignPlate";
import { SIGN_FULL, fetchPlacementKnowledge } from "@/lib/knowledge";
import { degreeInSign } from "@/lib/astro/degrees";
import { HOUSE_TITLE, ORDINAL, PLANET_JOB, aboutThem } from "@/lib/chartWheel/words";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import { aboutPerson } from "@/lib/astro/person/aboutPerson";
import { chartLinkAstrology, chartLinkMeaning, chartLinkName, distinctChartLinks, isEasyChartLink, withName } from "@/lib/astro/person/chartLinks";
import { SELF, type SignKey } from "@/lib/astro/person/signs";
import { VERDICT } from "@/lib/astro/person/areas";
import { LinkRows, Row } from "./ui";
import type { Asp, Body, Cusp, Person } from "./types";

const TILE_TONES = ["peach", "plum", "clay", "lilac", "paper", "lilac", "plum", "paper", "peach", "lilac", "paper", "peach"];
const TABS = [{ key: "planets", label: "Planets" }, { key: "patterns", label: "Patterns" }, { key: "details", label: "Details" }] as const;
const JOB: Record<string, string> = { ...Object.fromEntries(Object.entries(PLANET_JOB).map(([k, v]) => [k, aboutThem(v)])), Rising: "How people first see them", Saturn: "What they take seriously" };
const longDate = (iso: string) => { const d = new Date(`${iso}T12:00:00Z`); return isNaN(+d) ? "" : d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }); };
const clock = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

/** The longer reading for one placement. The library speaks to its reader, so it is turned to be about them. */
function Reading({ body, noTime, n }: { body: Body; noTime: boolean; n: string }) {
  const { name, sign, retrograde } = body, house = noTime ? null : body.house;
  const id = [name, sign, house, retrograde].join("|");
  const [got, setGot] = useState<{ id: string; k: Awaited<ReturnType<typeof fetchPlacementKnowledge>> | null } | null>(null);
  useEffect(() => {
    let gone = false;
    fetchPlacementKnowledge(name, sign, house, retrograde).then((k) => { if (!gone) setGot({ id, k }); }).catch(() => { if (!gone) setGot({ id, k: null }); });
    return () => { gone = true; };
  }, [id, name, sign, house, retrograde]);
  if (got?.id !== id) return <section className="hd-paper hd-panel" role="status" aria-label="Loading the reading">{["100%", "90%", "70%"].map((w) => <div key={w} className="h-3 rounded-full animate-pulse mb-3" style={{ width: w, background: "var(--hd-line)" }} />)}</section>;
  const k = got.k, s = k?.planetInSign, t = (x?: string | null) => (x ? aboutPerson(x) : null);
  const where = [k?.planetInHouse?.summary, k?.signOnHouse?.approach].filter(Boolean).join(" ");
  if (!s && !where) return k ? null : <Panel tone="paper"><Part>The longer reading didn&rsquo;t load. Check your connection and tap the planet again.</Part></Panel>;
  return (
    <>
      {s && <Panel tone="paper" title={`What it means for ${n}`}><Part>{t(s.summary)}</Part></Panel>}
      {s && (s.life_patterns || s.relationships) && <Panel tone="peach" title="How it shows up"><Part label="In everyday life">{t(s.life_patterns)}</Part><Part label="In relationships">{t(s.relationships)}</Part></Panel>}
      {k?.houseNumber && where && <Panel tone="plum" kicker={`${ORDINAL[k.houseNumber]} house`} title="Where it shows up"><Part>{t(where)}</Part></Panel>}
      {k?.retrograde && <Panel tone="lilac" title={`Retrograde when ${n} was born`}><Part>{t(k.retrograde.summary)}</Part></Panel>}
      {s && (s.challenges || s.growth) && <Panel tone="clay" title={`The hard part, and where ${n} grows`}><Part label="The hard part">{t(s.challenges)}</Part><Part label={`Where ${n} grows`}>{t(s.growth)}</Part></Panel>}
    </>
  );
}

export default function ChartTab({ p, planets, houses, points, aspects, wholeSign, tools, onEdit }: {
  p: Person; planets: Body[]; houses: Cusp[]; points: Body[]; aspects: Asp[]; wholeSign: boolean; tools: ReactNode; onEdit: () => void;
}) {
  const n = p.first, chart = useRef<ChartHandle>(null), rest = useRef<HTMLDivElement>(null), header = useHeaderHeight();
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("planets");
  const cusps = p.noTime ? [] : houses;
  const first = cusps.find((h) => h.number === 1);
  // A whole-sign cusp is the start of the sign and not the rising degree, so the corner is left off the wheel there.
  const rising: Body | null = first && !wholeSign ? { name: "Rising", sign: first.sign, position: first.absPosition % 30, absPosition: first.absPosition, house: 1, retrograde: false } : null;
  const small = points.filter((x) => (p.noTime ? !["Vertex", "Part of Fortune", "Ascendant", "Midheaven"].includes(x.name) : true));
  const bodies = [...planets, ...(rising ? [rising] : []), ...small];
  const links = distinctChartLinks(aspects.filter((a) => !p.noTime || (a.p1Name !== "Moon" && a.p2Name !== "Moon")));
  const easy = links.filter(isEasyChartLink), hard = links.filter((l) => !isEasyChartLink(l));

  const link = (l: Asp) => {
    const v = isEasyChartLink(l) ? 0 : 2;
    return <Row key={`${l.p1Name}|${l.p2Name}`} plain name={chartLinkName(l)} right={VERDICT[v]}><p>{chartLinkMeaning(l, "self", n)}</p><h4>For the curious</h4><p>{chartLinkAstrology(l)}</p></Row>;
  };
  const reading = (name: string) => {
    const b = bodies.find((x) => x.name === name), own = links.filter((l) => l.p1Name === name || l.p2Name === name);
    if (!b) return null;
    return (
      <>
        {name === "Rising"
          ? SELF.Rising[b.sign as SignKey] && <Panel tone="paper" title={`What it means for ${n}`}><Part>{withName(SELF.Rising[b.sign as SignKey], n)}</Part></Panel>
          : <Reading body={b} noTime={p.noTime} n={n} />}
        {own.length > 0 && <div className="pp-hd"><Panel tone="paper" title={`How it gets along with the rest of ${n}'s chart`}><LinkRows items={own} render={link} /></Panel></div>}
      </>
    );
  };
  const open = (name: string) => {
    chart.current?.open(name);
    // The tiles sit below the wheel, so come back up to what opened.
    requestAnimationFrame(() => document.querySelector(".pp-chart .cs-page")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const place = (b: Body) => p.noTime && b.name === "Moon" ? p.moonLabel : `${SIGN_FULL[b.sign] ?? b.sign}${Number.isFinite(b.position) ? ` ${degreeInSign(b.position)}°` : ""}${b.retrograde && PLANET_ART[b.name] ? " R" : ""}`;

  return (
    <div className="pp-chart">
      <ChartSlices ref={chart} pin someoneElse planets={planets} houses={cusps} points={bodies.filter((b) => !PLANET_ART[b.name])}
        ascendant={null} reading={reading}
        footer={(
          <>
            <h1 className="cs-name">{n}</h1>
            <p>{[longDate(p.birthDate), p.noTime ? "Time unknown" : p.birthTime && clock(p.birthTime), p.city].filter(Boolean).join(" · ")}</p>
            <div className="cs-pills"><button type="button" onClick={onEdit}>Edit details</button></div>
          </>
        )}
        lead={p.noTime && (
          <Panel tone="paper" title={`${n}'s birth time is unknown`}>
            <Part>{`The rising sign and the houses can't be worked out without it, so the slices are the twelve signs instead. The Moon moves quickly, so it could be a few degrees away from where it's drawn.${p.moonLabel.includes(" or ") ? ` It's in ${p.moonLabel}.` : ""}`}</Part>
            <button type="button" className="cs-button" onClick={onEdit}>Add the birth time</button>
          </Panel>
        )}
      >
        <div ref={rest} style={{ scrollMarginTop: header }} />
        <div className="cs-tabs" role="tablist" aria-label={`${n}'s chart`}>
          {TABS.map((t) => <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => { setTab(t.key); rest.current?.scrollIntoView({ block: "start" }); }}>{t.label}</button>)}
        </div>
        <div className="cs-panels pp-hd">
          {tab === "planets" && (
            <>
              <div className="cs-tiles">
                {[...planets, ...(rising ? [rising] : [])].map((b, i) => (
                  <button key={b.name} type="button" className={`cs-tile hd-${TILE_TONES[i % TILE_TONES.length]}`} onClick={() => open(b.name)}>
                    <span>{JOB[b.name]}</span><b>{b.name === "Rising" ? "Rising sign" : b.name}</b><span>{place(b)}</span>
                    {b.name === "Rising"
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={signPlateSrc(b.sign) ?? undefined} alt="" loading="lazy" />
                      : <BodyArt name={b.name} size={94} />}
                  </button>
                ))}
              </div>
              {small.length > 0 && (
                <Panel tone="paper" title="Smaller points">
                  <ul className="mt-2">{small.map((b) => (
                    <li key={b.name} className="hd-rule"><button type="button" className="w-full min-h-[56px] flex items-center gap-3 text-left text-[15.5px]" onClick={() => open(b.name)}><BodyArt name={b.name} size={30} /><span className="flex-1"><b>{b.name}</b> in {place(b)}</span><span aria-hidden="true">›</span></button></li>
                  ))}</ul>
                </Panel>
              )}
            </>
          )}
          {tab === "patterns" && (
            <>
              {easy.length > 0 && <Panel tone="paper" title={`What comes easily to ${n}`}><LinkRows items={easy} render={link} /></Panel>}
              {hard.length > 0 && <Panel tone="lilac" title={`What takes ${n} some work`}><LinkRows items={hard} render={link} /></Panel>}
              {!links.length && <Panel tone="paper"><Part>{`There are no close links between the planets in ${n}'s chart.`}</Part></Panel>}
            </>
          )}
          {tab === "details" && (
            <>
              {cusps.length === 12 && (
                <Panel tone="paper" title="The twelve houses">
                  <ul className="mt-2">{cusps.map((h) => <li key={h.number} className="hd-rule flex items-center gap-3 py-3 text-[15.5px]"><span className="flex-1">{ORDINAL[h.number]}, {h.number === 1 ? "how they come across" : lowerFirst(aboutThem(HOUSE_TITLE[h.number]))}</span><b>{SIGN_FULL[h.sign] ?? h.sign}</b></li>)}</ul>
                </Panel>
              )}
              <Panel tone="lilac" title="Share or save this chart"><div className="cs-pills" style={{ justifyContent: "flex-start" }}>{tools}</div></Panel>
            </>
          )}
        </div>
      </ChartSlices>
    </div>
  );
}
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
