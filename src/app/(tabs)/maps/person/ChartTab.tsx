"use client";

/**
 * Their birth chart, on the same wheel and in the same panels as your own
 * chart page: tap a slice to zoom in, tap a planet to read about it, and switch
 * to a list of every planet, the insights and the birth details.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import ChartSlices, { PLANET_ART, type ChartHandle } from "@/components/chart/ChartSlices";
import { Panel, Part } from "@/components/chart/PlacementPanels";
import { Art, HouseRing, Tiles } from "@/components/chart/ReadingTiles";
import ChartList, { PointsSwitch, type ListItem } from "@/components/chart/ChartList";
import { SIGN_FULL, fetchPlacementKnowledge } from "@/lib/knowledge";
import { houseToNum } from "@/lib/chartAnalysis";
import { HOUSE_TITLE, HOUSE_WORD, ORDINAL, aboutThem } from "@/lib/chartWheel/words";
import { BODY_MEANS } from "@/lib/astro/connectionCopy";
import { toPlatonic } from "@/lib/astro/platonicText";
import { ELEMENT_LEAD, ELEMENT_NONE, HOUSE_SHOWS, MODE_LEAD } from "@/lib/astro/person/fuller";
import { aboutPerson, helpsThem } from "@/lib/astro/person/aboutPerson";
import { chartLinkAstrology, chartLinkMeaning, chartLinkName, distinctChartLinks, isEasyChartLink, withName } from "@/lib/astro/person/chartLinks";
import { SELF, type SignKey } from "@/lib/astro/person/signs";
import { linkAngle, VERDICT } from "@/lib/astro/person/areas";
import { LinkRows, Row } from "./ui";
import type { Asp, Body, Cusp, Person } from "./types";
import "@/components/chart/insights.css";

const TABS = [{ key: "chart", label: "Chart" }, { key: "list", label: "List" }, { key: "insights", label: "Insights" }, { key: "details", label: "Details" }] as const;
const longDate = (iso: string) => { const d = new Date(`${iso}T12:00:00Z`); return isNaN(+d) ? "" : d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }); };
const clock = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

/** The longer reading for one placement. The library speaks to its reader, so it is turned to be about them. */
function Reading({ body, noTime, n, partner }: { body: Body; noTime: boolean; n: string; partner: boolean }) {
  const { name, sign, retrograde } = body, house = noTime ? null : body.house;
  const id = [name, sign, house, retrograde].join("|");
  const [got, setGot] = useState<{ id: string; k: Awaited<ReturnType<typeof fetchPlacementKnowledge>> | null } | null>(null);
  useEffect(() => {
    let gone = false;
    fetchPlacementKnowledge(name, sign, house, retrograde).then((k) => { if (!gone) setGot({ id, k }); }).catch(() => { if (!gone) setGot({ id, k: null }); });
    return () => { gone = true; };
  }, [id, name, sign, house, retrograde]);
  if (got?.id !== id) return <section className="hd-paper hd-panel" role="status" aria-label="Loading the reading">{["100%", "90%", "70%"].map((w) => <div key={w} className="h-3 rounded-full animate-pulse mb-3" style={{ width: w, background: "var(--hd-line)" }} />)}</section>;
  const k = got.k, s = k?.planetInSign, t = (x?: string | null) => (x ? partner ? aboutPerson(x) : toPlatonic(aboutPerson(x)) : null);
  const where = [k?.planetInHouse?.summary, k?.signOnHouse?.approach].filter(Boolean).join(" ");
  if (!k) return <Panel tone="paper"><Part>The longer reading didn&rsquo;t load. Check your connection and tap the planet again.</Part></Panel>;
  return (
    <>
      {!s && <Point body={body} house={where ? null : house} n={n} />}
      {s && <Panel tone="paper" title={`What it means for ${n}`}><Part>{t(s.summary)}</Part>{k?.dignity && <Part>{t(k.dignity.what_it_means)}</Part>}</Panel>}
      {s && <Tiles items={[
        { tone: "peach", art: <Art name="career" />, title: "In everyday life", text: t(s.life_patterns) },
        { tone: "peach", art: <Art name="heart" />, title: partner ? "In love" : "With other people", text: t(s.relationships) },
      ]} />}
      {s && <Tiles items={[
        { tone: "clay", art: <Art name="rock" />, title: "The hard part", text: t(s.challenges) },
        { tone: "lilac", art: <Art name="growth" />, title: `Where ${n} grows`, text: t(s.growth) },
      ]} />}
      {k?.houseNumber && where && <Panel tone="plum" art={<HouseRing lit={[k.houseNumber]} />} kicker={`${ORDINAL[k.houseNumber]} house`} title="Where it shows up"><Part>{t(where)}</Part></Panel>}
      {k?.retrograde && <Panel tone="paper" art={<Art name="spirit" />} title={`Retrograde when ${n} was born`}><Part>{t(k.retrograde.summary)}</Part><Part label="How it shows up">{t(k.retrograde.life_patterns)}</Part><Part label="What helps">{helpsThem(k.retrograde.growth)}</Part></Panel>}
      {k && k.lifeMarkers.length > 0 && <Panel tone="paper" title={`Special in ${n}'s chart`}>{k.lifeMarkers.map((m, i) => <Part key={i} label={m.label}>{t(m.summary)}</Part>)}</Panel>}
    </>
  );
}

/** The smaller points have no longer reading in the library, so say what each one is and where it lands. */
const POINT_IS: Record<string, string> = { ...BODY_MEANS, "Part of Fortune": "where a person feels lucky and at ease", Midheaven: "a person's work and reputation", Ascendant: "how a person comes across" };
const SIGN_HOW: Record<string, string> = {
  Ari: "directly and quickly", Tau: "slowly and steadily", Gem: "through talk and curiosity", Can: "through care and family", Leo: "warmly and in the open", Vir: "through practical help and detail",
  Lib: "through fairness and other people", Sco: "privately and intensely", Sag: "through travel, humor and belief", Cap: "through work and patience", Aqu: "through friends and new ideas", Pis: "gently, through imagination",
};
function Point({ body, house, n }: { body: Body; house: Body["house"]; n: string }) {
  const is = POINT_IS[body.name], h = houseToNum(house);
  if (!is) return null;
  const the = /^(North Node|South Node|Vertex|Part of Fortune|Midheaven|Ascendant)$/.test(body.name) ? `The ${body.name}` : body.name;
  return (
    <Panel tone="paper" title={`What it means for ${n}`}>
      <Part>{`${the} stands for ${is}. In ${SIGN_FULL[body.sign] ?? body.sign}, it tends to come out ${SIGN_HOW[body.sign] ?? "in its own way"}.`}</Part>
      {h && <Part label={`${ORDINAL[h]} house`}>{`It's likely to show in ${withName(HOUSE_SHOWS[h], n)}.`}</Part>}
    </Panel>
  );
}

/** How many planets are in each element, and in signs that start, hold or adapt. */
const ELEMENT_OF = ["fire", "earth", "air", "water"] as const, MODE_OF = ["Cardinal", "Fixed", "Mutable"] as const;
const MODE_DOES = { Cardinal: "Starters", Fixed: "Sustainers", Mutable: "Adapters" } as const;
function Balance({ planets, unsure, n }: { planets: Body[]; unsure: string[]; n: string }) {
  const sure = planets.filter((b) => PLANET_ART[b.name] && !unsure.includes(b.name)).map((b) => Math.floor((((b.absPosition % 360) + 360) % 360) / 30));
  const el = ELEMENT_OF.map((name, i) => ({ name, count: sure.filter((s) => s % 4 === i).length })), mo = MODE_OF.map((name, i) => ({ name, count: sure.filter((s) => s % 3 === i).length }));
  const most = Math.max(...el.map((e) => e.count)), top = el.filter((e) => e.count === most), many = Math.max(...mo.map((m) => m.count)), way = mo.filter((m) => m.count === many);
  const bar = (label: string, count: number, max: number) => <li key={label}><span className="ci-bar-name" style={{ width: 88 }}>{label}</span><span className="ci-bar" aria-hidden="true"><i style={{ width: `${(count / (max + 1)) * 100}%` }} /></span><b>{count}</b></li>;
  return (
    <Panel tone="peach" title={`The balance of ${n}'s chart`}>
      <ul className="ci-bars">{el.map((e) => bar(e.name, e.count, most))}</ul>
      {top.length === 1 ? <Part>{withName(ELEMENT_LEAD[top[0].name], n)}</Part> : <Part>{`No single element leads, so ${n} has more than one way of doing things.`}</Part>}
      {el.filter((e) => !e.count && !unsure.length).map((e) => <Part key={e.name}>{withName(ELEMENT_NONE[e.name], n)}</Part>)}
      <ul className="ci-bars">{mo.map((m) => bar(MODE_DOES[m.name], m.count, many))}</ul>
      {way.length === 1 && <Part>{withName(MODE_LEAD[way[0].name], n).replace(/^Most of the planets/, many > sure.length / 2 ? "Most of the planets" : "More of the planets")}</Part>}
      {unsure.length > 0 && <Part>{`${unsure.map((b) => (b === "Moon" || b === "Sun" ? `The ${b}` : b)).join(" and ").replace(/ and The /g, " and the ")} changed signs on the day ${n} was born, so ${unsure.length > 1 ? "they're" : "it's"} left out of the count.`}</Part>}
    </Panel>
  );
}

export default function ChartTab({ p, planets, houses, points, aspects, wholeSign, tools, onEdit }: {
  p: Person; planets: Body[]; houses: Cusp[]; points: Body[]; aspects: Asp[]; wholeSign: boolean; tools: ReactNode; onEdit: () => void;
}) {
  const n = p.first, chart = useRef<ChartHandle>(null), [showPoints, setShowPoints] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("chart");
  const cusps = p.noTime ? [] : houses;
  const first = cusps.find((h) => h.number === 1);
  // A whole-sign cusp is the start of the rising sign and not the rising degree, so only the sign is said there.
  const rising: Body | null = first ? { name: "Rising", sign: first.sign, position: first.absPosition % 30, absPosition: first.absPosition, house: 1, retrograde: false } : null;
  const either = rising && wholeSign ? { ...p.either, Rising: [rising.sign] } : p.either;
  const small = points.filter((x) => (p.noTime ? !["Vertex", "Part of Fortune", "Ascendant", "Midheaven"].includes(x.name) : true));
  const bodies = [...planets, ...(rising ? [rising] : []), ...small];
  const links = distinctChartLinks(aspects.filter((a) => !p.noTime || (a.p1Name !== "Moon" && a.p2Name !== "Moon")));
  const easy = links.filter(isEasyChartLink), hard = links.filter((l) => !isEasyChartLink(l));

  const signOf = (name: string) => p.either?.[name]?.map((s) => SIGN_FULL[s] ?? s).join(" or ") ?? SIGN_FULL[planets.find((b) => b.name === name)?.sign ?? ""];
  const bigThree = [signOf("Sun") && `${signOf("Sun")} Sun`, signOf("Moon") && `${signOf("Moon")} Moon`, rising && `${SIGN_FULL[rising.sign] ?? rising.sign} rising`].filter(Boolean);

  const link = (l: Asp) => {
    const v = isEasyChartLink(l) ? 0 : 2;
    return <Row key={`${l.p1Name}|${l.p2Name}`} plain name={chartLinkName(l)} small={linkAngle(l, p.noTime)} right={VERDICT[v]}><p>{chartLinkMeaning(l, "self", n)}</p><h4>For the curious</h4><p>{chartLinkAstrology(p.noTime ? { aspect: l.aspect } : l)}</p></Row>;
  };
  const reading = (name: string) => {
    const b = bodies.find((x) => x.name === name), own = links.filter((l) => l.p1Name === name || l.p2Name === name);
    if (!b) return null;
    return (
      <>
        {name === "Rising"
          ? SELF.Rising[b.sign as SignKey] && <Panel tone="paper" title={`What it means for ${n}`}><Part>{withName(SELF.Rising[b.sign as SignKey], n)}</Part></Panel>
          : p.either?.[name]
            ? <Panel tone="paper" title="It could be in either of two signs"><Part>{`${name === "Moon" || name === "Sun" ? `The ${name}` : name} changed signs on the day ${n} was born, so ${n}'s birth time decides between ${p.either[name].map((s) => SIGN_FULL[s] ?? s).join(" and ")}.`}</Part></Panel>
          : <Reading body={b} noTime={p.noTime} n={n} partner={p.category === "partner"} />}
        {own.length > 0 && <div className="pp-hd"><Panel tone="paper" title={`How it gets along with the rest of ${n}'s chart`}><LinkRows items={own} render={link} /></Panel></div>}
      </>
    );
  };
  const item = (b: Body): ListItem => ({ name: b.name, absPosition: b.absPosition, house: p.noTime ? null : houseToNum(b.house), retrograde: b.retrograde, noDegree: b.name === "Rising" && wholeSign, signs: p.either?.[b.name]?.map((s) => SIGN_FULL[s] ?? s).join(" or ") });

  return (
    <div className="pp-chart">
      <ChartSlices ref={chart} pin someoneElse either={either} planets={planets} houses={cusps} points={bodies.filter((b) => !PLANET_ART[b.name])}
        ascendant={null} reading={reading} showPoints={showPoints}
        tabs={TABS} tab={tab} onTab={(k) => setTab(k as typeof tab)}
        header={(
          <>
            <h1 className="cs-name">{n}</h1>
            <p>{[longDate(p.birthDate), p.noTime ? "Time unknown" : p.birthTime && clock(p.birthTime), p.city].filter(Boolean).join(" · ")}</p>
            <p className="cs-big3">{bigThree.map((s, i) => <span key={i}>{s}</span>)}</p>
          </>
        )}
        footer={<div className="cs-pills"><button type="button" onClick={onEdit}>Edit details</button></div>}
        lead={p.noTime && (
          <div className="cs-panels"><Panel tone="paper" title={`${n}'s birth time is unknown`}>
            <Part>{`The rising sign and the houses can't be worked out without it, so the slices are the twelve signs instead. The Moon moves quickly, so it could be a few degrees away from where it's drawn.${p.moonLabel.includes(" or ") ? ` It's in ${p.moonLabel}.` : ""}`}</Part>
            <button type="button" className="cs-button" onClick={onEdit}>Add the birth time</button>
          </Panel></div>
        )}
      >
        {tab === "list" && (
          <ChartList title={`${n}\u2019s planets`} kicker={rising ? `${SIGN_FULL[rising.sign] ?? rising.sign} rising` : null} onOpen={(name) => chart.current?.open(name)}
            wordOf={(h) => (h === 1 ? "Them" : HOUSE_WORD[h])}
            groups={[{ title: "The planets", items: [...planets.slice(0, 2), ...(rising ? [rising] : []), ...planets.slice(2)].map(item) }, { title: "Smaller points", items: small.map(item) }]} />
        )}
        {tab !== "list" && <div className="cs-panels pp-hd">
          {tab === "chart" && small.length > 0 && (
            <section className="hd-paper hd-panel">
              <PointsSwitch on={showPoints} set={setShowPoints} />
            </section>
          )}
          {tab === "insights" && (
            <>
              <Balance planets={planets} unsure={Object.keys(p.either ?? {})} n={n} />
              {easy.length > 0 && <Panel tone="paper" title={`What comes easily to ${n}`}><LinkRows items={easy} render={link} /></Panel>}
              {hard.length > 0 && <Panel tone="lilac" title={`What takes ${n} some work`}><LinkRows items={hard} render={link} /></Panel>}
              {!links.length && <Panel tone="paper"><Part>{`There are no close links between the planets in ${n}'s chart.`}</Part></Panel>}
            </>
          )}
          {tab === "details" && (
            <>
              {cusps.length === 12 && (
                <Panel tone="paper" title="The twelve houses">
                  <ul className="mt-2">{cusps.map((h) => <li key={h.number} className="hd-rule flex items-center gap-3 py-3 text-[15.5px]"><span className="flex-1">{ORDINAL[h.number]}, {h.number === 1 ? "how they come across" : lowerFirst(aboutThem(HOUSE_TITLE[h.number]))}</span><b>{SIGN_FULL[h.sign] ?? h.sign}{!wholeSign && ` ${Math.floor(((h.absPosition % 30) + 30) % 30)}°`}</b></li>)}</ul>
                </Panel>
              )}
              <Panel tone="lilac" title="Share or save this chart"><div className="cs-pills" style={{ justifyContent: "flex-start" }}>{tools}</div></Panel>
            </>
          )}
        </div>}
      </ChartSlices>
    </div>
  );
}
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
