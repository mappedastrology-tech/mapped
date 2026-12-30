"use client";

/** The two charts made from a birth chart: the one you two make together, and the one for a person's year. */
import type { ReactNode } from "react";
import { SIGN_FULL, parseHouseNumber } from "@/lib/knowledge";
import { chartLinkAstrology, chartLinkMeaning, chartLinkName, groupChartLinks, isEasyChartLink, withName, type ChartKind } from "@/lib/astro/person/chartLinks";
import { TOGETHER_MOON, TOGETHER_RISING, TOGETHER_SATURN, TOGETHER_SUN, TOGETHER_TITLE } from "@/lib/astro/person/together";
import { YEAR_JUPITER, YEAR_MOON, YEAR_RISING, YEAR_SATURN, YEAR_SUN, YEAR_TITLE } from "@/lib/astro/person/year";
import { yourAdvice, yourYear } from "@/lib/astro/person/forYou";
import { SIGN_KEYS, type SignKey } from "@/lib/astro/person/signs";
import { linkAngle, VERDICT } from "@/lib/astro/person/areas";
import {
  TOGETHER_JUPITER, TOGETHER_MARS, TOGETHER_MOON_HOUSE, TOGETHER_MOON_MORE, TOGETHER_RISING_MORE, TOGETHER_SUN_HOUSE, TOGETHER_SUN_MORE, TOGETHER_VENUS,
  YEAR_MARS, YEAR_MOON_HOUSE, YEAR_MOON_MORE, YEAR_RISING_MORE, YEAR_SUN_MORE, YEAR_VENUS,
} from "@/lib/astro/person/fuller";
import { ORDINAL } from "@/lib/chartWheel/words";
import { TogetherArt, YearArt } from "./art";
import { Arrow, Fact, JumpRow, Lead, LinkRows, Panel, Places, Row, Sub, type Tone } from "./ui";
import type { Asp, Body, MadeChart, Person } from "./types";

/** Charts carry the short code ("Gem"), and older ones the whole name. */
const key = (s?: string | null): SignKey | null => SIGN_KEYS.find((k) => s === k || s === SIGN_FULL[k]) ?? null;
const house = (c: MadeChart, planet: string) => parseHouseNumber(c.planets?.find((x) => x.name === planet)?.house ?? null);

/** `lead` stands large, `rest` follows it, and `more` is a second thing the same planet says. */
interface Part { id: string; label: string; ask: string; body: string; answer: string; intro: string; lead: string; rest: string[]; more?: { name: string; right: string; text: string }[]; links?: Asp[] }

/** Points that only a birth time can place. */
const TIMED = new Set(["Vertex", "Part of Fortune", "Ascendant", "Midheaven", "Descendant", "IC"]);
const degree = (b: Body) => `${SIGN_FULL[b.sign] ?? b.sign} ${Math.floor(((b.absPosition % 30) + 30) % 30)}°`;

function Parts({ kind, title, parts, rest, n, note, chart, noTime, say = (t) => t }: { say?: (t: string) => string; kind: ChartKind; title: string; parts: Part[]; rest: Asp[]; n: string; note?: ReactNode; chart: MadeChart; noTime: boolean }) {
  const row = (l: Asp) => (
    <Row key={`${l.p1Name}|${l.p2Name}`} plain name={chartLinkName(l)} small={linkAngle(l, noTime)} right={VERDICT[isEasyChartLink(l) ? 0 : 2]}>
      <p>{say(chartLinkMeaning(l, kind, n))}</p>
      <h4>For the curious</h4>
      <p>{chartLinkAstrology(noTime ? { aspect: l.aspect } : l)}</p>
    </Row>
  );
  const tones: Tone[] = ["s0", "s1", "s3", "s4"];
  const at = (b: Body) => { const h = noTime ? null : parseHouseNumber(b.house); return h ? `${ORDINAL[h]} house` : ""; };
  const bodies = [...(chart.planets ?? []), ...(chart.specialPoints ?? []).filter((b) => !noTime || !TIMED.has(b.name))].filter((b) => !noTime || b.name !== "Moon");
  const cusps = noTime ? [] : chart.houses ?? [];
  return (
    <>
      <JumpRow items={[...parts.map((x) => ({ id: x.id, label: x.label })), ...(rest.length ? [{ id: "pp-rest", label: "More" }] : []), ...(bodies.length ? [{ id: "pp-places", label: "Placements" }] : [])]} />
      <Panel tone="s2" title={title}>
        <div className="pp-rows">{parts.map((x) => <Row key={x.id} name={x.ask} small={x.body} right={x.answer} />)}</div>
        {note && <p className="pp-intro" style={{ marginTop: 16 }}>{note}</p>}
      </Panel>
      {parts.map((x, i) => (
        <Panel key={x.id} id={x.id} tone={tones[i % tones.length]} title={x.ask} intro={x.intro}>
          <Lead>{x.lead}</Lead>
          {x.rest.map((t) => <p key={t} className="pp-more">{t}</p>)}
          {!!x.more?.length && <div className="pp-facts">{x.more.map((m) => <Fact key={m.name} name={m.name} right={m.right}><p>{m.text}</p></Fact>)}</div>}
          {!!x.links?.length && <><Sub>The links behind this</Sub><LinkRows items={x.links} render={row} /></>}
        </Panel>
      ))}
      {rest.length > 0 && (
        <Panel id="pp-rest" tone="s2" title="More links" intro={kind === "together" ? "These are the other links in the chart you make together." : "These are the other links in this year's chart."}>
          <LinkRows items={rest} render={row} />
        </Panel>
      )}
      {bodies.length > 0 && (
        <Panel id="pp-places" tone="s1" title="The chart itself" intro={`These are the exact placements, for anyone who reads charts.${bodies.some((b) => b.retrograde && !NEVER_BACK.has(b.name)) ? " Retrograde means a planet looked like it was moving backward that day." : ""}`}>
          <Places rows={bodies.map((b) => ({ name: b.name, sign: degree(b), house: noTime ? undefined : at(b), back: b.retrograde && !NEVER_BACK.has(b.name) }))} />
          {cusps.length === 12 && (
            <><Sub>Where each house begins</Sub><ul className="pp-cusps">{cusps.map((h) => <li key={h.number}><small>{ORDINAL[h.number]} house</small>{SIGN_FULL[h.sign] ?? h.sign} {Math.floor(((h.absPosition % 30) + 30) % 30)}°</li>)}</ul></>
          )}
        </Panel>
      )}
    </>
  );
}
/** The nodes nearly always move backward, so saying it tells a reader nothing. */
const NEVER_BACK = new Set(["Sun", "Moon", "North Node", "South Node", "Vertex", "Part of Fortune"]);
/** "Venus in the 5th house", with its line, when there is one. */
const inHouse = (c: MadeChart, planet: string, name: string, by: Record<number, string>, say = (s: string) => s) => {
  const h = house(c, planet);
  return h && by[h] ? [{ name, right: `${planet}, ${ORDINAL[h]} house`, text: say(by[h]) }] : [];
};

export function togetherTop(p: Person, c: MadeChart) {
  const sun = key(c.bigThree?.sun);
  return {
    art: <TogetherArt />, rel: `You and ${p.first} as one chart`, title: sun ? TOGETHER_TITLE[sun] : `You and ${p.first}`,
    line: "This chart blends both of yours into one, so it describes the relationship itself.",
  };
}
export function CompositeTab({ p, c }: { p: Person; c: MadeChart }) {
  const n = p.first, sun = key(c.bigThree?.sun), moon = key(c.bigThree?.moon), rise = c.missingTime ? null : key(c.bigThree?.rising);
  const saturn = c.missingTime ? null : house(c, "Saturn"), saturnSign = key(c.planets?.find((x) => x.name === "Saturn")?.sign);
  const timed = (planet: string, name: string, by: Record<number, string>) => (c.missingTime ? [] : inHouse(c, planet, name, by));
  const { groups, rest } = groupChartLinks(c.aspects ?? [], [["fit", ["Sun"]], ["home", ["Moon"]], ["tested", ["Saturn"]], ["daily", ["Venus", "Mars", "Jupiter"]]]);
  const parts: Part[] = [];
  if (sun) parts.push({ id: "pp-fit", label: "Fit", ask: "Why you fit", body: "Sun", answer: SIGN_FULL[sun], intro: "The Sun shows what keeps the two of you together.", lead: TOGETHER_SUN[sun][0], rest: [TOGETHER_SUN_MORE[sun], TOGETHER_SUN[sun][1]], more: timed("Sun", "What you're here for", TOGETHER_SUN_HOUSE), links: groups.fit });
  if (moon) parts.push({ id: "pp-home", label: "Home", ask: "What feels like home", body: "Moon", answer: SIGN_FULL[moon], intro: "The Moon shows what settles the two of you.", lead: TOGETHER_MOON[moon][0], rest: [TOGETHER_MOON_MORE[moon], TOGETHER_MOON[moon][1]], more: timed("Moon", "Where you settle down", TOGETHER_MOON_HOUSE), links: groups.home });
  if (rise) parts.push({ id: "pp-outside", label: "Outside", ask: "How others see you", body: "Rising", answer: SIGN_FULL[rise], intro: "The Rising sign is the first impression you give as a pair.", lead: TOGETHER_RISING[rise][0], rest: [TOGETHER_RISING_MORE[rise], TOGETHER_RISING[rise][1]] });
  // Three more planets, by the part of life they land in.
  const daily = [...timed("Venus", "How you show care", TOGETHER_VENUS), ...timed("Mars", "How you argue and act", TOGETHER_MARS), ...timed("Jupiter", "What goes well", TOGETHER_JUPITER)];
  if (daily.length) parts.push({ id: "pp-daily", label: "Day to day", ask: "Day to day", body: "Venus, Mars and Jupiter", answer: "", intro: "Venus shows how you care for each other, Mars shows how you act and argue, and Jupiter shows what goes well.", lead: daily[0].text, rest: [], more: daily.slice(1), links: groups.daily });
  if (saturn && TOGETHER_SATURN[saturn]) parts.push({ id: "pp-tested", label: "Tested", ask: "Where you are tested", body: "Saturn", answer: saturnSign ? SIGN_FULL[saturnSign] : "", intro: "Saturn shows where the relationship asks for patience.", lead: TOGETHER_SATURN[saturn][0], rest: [TOGETHER_SATURN[saturn][1]], links: groups.tested });
  // A link whose own panel isn't there still has to be somewhere.
  const left = [...(moon ? [] : groups.home), ...(saturn ? [] : groups.tested), ...(daily.length ? [] : groups.daily), ...rest];
  return (
    <Parts kind="together" title="What you are together" parts={parts} rest={left} n={n}
      chart={c} noTime={!!c.missingTime} note={c.missingTime ? `One of your birth times isn't saved, so how others see you${moon ? "" : ", what feels like home"} and where you are tested can't be worked out yet.` : undefined} />
  );
}

export function yearTop(p: Pick<Person, "sun" | "first"> & { self?: boolean }, c: MadeChart | null, year: number, when: string | null, step: (y: number) => void) {
  const rise = c && !c.unknownTime ? key(c.bigThree?.rising) : null;
  const from = c?.returnUtc ? Date.parse(c.returnUtc) : c?.returnDate ? Date.parse(`${c.returnDate}T12:00:00Z`) : NaN;
  return {
    art: <YearArt sign={p.sun} through={isFinite(from) ? (Date.now() - from) / (365.24 * 86_400_000) : 0} />,
    step: (
      <div className="pp-step">
        <button type="button" aria-label="The year before" onClick={() => step(year - 1)}><Arrow back /></button>
        <span>Birthday {year} to birthday {year + 1}</span>
        <button type="button" aria-label="The year after" onClick={() => step(year + 1)}><Arrow /></button>
      </div>
    ),
    title: rise ? YEAR_TITLE[rise] : p.self ? "Your birthday year" : `${p.first}'s birthday year`,
    line: `This chart is drawn for ${p.self ? "your" : `${p.first}'s`} birthday, and it describes the year that follows.`,
    when: when ? `It starts ${when}.` : undefined,
  };
}
/** A person's year, or with `self` the reader's own: the same reading, said to them, with advice of its own. */
export function SolarTab({ p, c, onEdit, self = false }: { p: Pick<Person, "first">; c: MadeChart; onEdit: () => void; self?: boolean }) {
  const n = self ? "{n}" : p.first, whose = self ? "your" : `${n}'s`, they = self ? "you" : n, timed = !c.unknownTime;
  const say = (s: string) => (self ? yourYear(s) : withName(s, n));
  const tip = (body: "Rising" | "Moon" | "Sun" | "Jupiter" | "Saturn", at: string | number, theirs: string) => (self ? yourAdvice(body, at) : say(theirs));
  const rise = timed ? key(c.bigThree?.rising) : null;
  const moonAt = c.planets?.find((x) => x.name === "Moon");
  // Without a birth time the start is known only to within a day, and the Moon moves up to eight degrees either way.
  const moon = moonAt && (timed || (moonAt.absPosition % 30 > 8 && moonAt.absPosition % 30 < 22)) ? key(moonAt.sign) : null;
  const [sun, jup, sat] = timed ? ["Sun", "Jupiter", "Saturn"].map((x) => house(c, x)) : [null, null, null];
  const usable = (c.aspects ?? []).filter((a) => timed || (a.p1Name !== "Moon" && a.p2Name !== "Moon"));
  const { groups, rest } = groupChartLinks(usable, [["feel", ["Moon"]], ["focus", ["Sun"]], ["grow", ["Jupiter"]], ["work", ["Saturn"]], ["daily", ["Venus", "Mars"]]]);
  const parts: Part[] = [];
  if (rise) parts.push({ id: "pp-mood", label: "Mood", ask: "The mood of the year", body: "Rising", answer: SIGN_FULL[rise], intro: "The Rising sign sets the tone.", lead: say(YEAR_RISING[rise][0]), rest: [say(YEAR_RISING_MORE[rise]), tip("Rising", rise, YEAR_RISING[rise][1])] });
  if (sun && YEAR_SUN[sun]) parts.push({ id: "pp-focus", label: "Focus", ask: "Where the focus goes", body: "Sun", answer: YEAR_SUN[sun][0], intro: "The Sun shows what the year is about.", lead: say(YEAR_SUN[sun][1]), rest: [say(YEAR_SUN_MORE[sun]), tip("Sun", sun, YEAR_SUN[sun][2])], links: groups.focus });
  if (jup && YEAR_JUPITER[jup]) parts.push({ id: "pp-grow", label: "Growth", ask: "Where things grow", body: "Jupiter", answer: YEAR_JUPITER[jup][0], intro: "Jupiter shows where doors open.", lead: say(YEAR_JUPITER[jup][1]), rest: [tip("Jupiter", jup, YEAR_JUPITER[jup][2])], links: groups.grow });
  if (sat && YEAR_SATURN[sat]) parts.push({ id: "pp-work", label: "Lesson", ask: "What takes work", body: "Saturn", answer: YEAR_SATURN[sat][0], intro: "Saturn shows where patience pays off.", lead: say(YEAR_SATURN[sat][1]), rest: [tip("Saturn", sat, YEAR_SATURN[sat][2])], links: groups.work });
  if (moon) parts.push({ id: "pp-feel", label: "Feelings", ask: `How ${they} may feel`, body: "Moon", answer: SIGN_FULL[moon], intro: "The Moon shows the feelings underneath the year.", lead: say(YEAR_MOON[moon][0]), rest: [say(YEAR_MOON_MORE[moon]), tip("Moon", moon, YEAR_MOON[moon][1])], more: timed ? inHouse(c, "Moon", "Where it shows", YEAR_MOON_HOUSE, say) : [], links: groups.feel });
  const daily = timed ? [...inHouse(c, "Venus", `What ${they} may enjoy`, YEAR_VENUS, say), ...inHouse(c, "Mars", `Where ${whose} energy goes`, YEAR_MARS, say)] : [];
  if (daily.length) parts.push({ id: "pp-daily", label: "Enjoyment", ask: "Enjoyment and energy", body: "Venus and Mars", answer: "", intro: "Venus shows what may bring pleasure this year, and Mars shows what gets the effort.", lead: daily[0].text, rest: [], more: daily.slice(1), links: groups.daily });
  const left = [...(sun ? [] : groups.focus), ...(daily.length ? [] : groups.daily), ...(jup ? [] : groups.grow), ...(sat ? [] : groups.work), ...(moon ? [] : groups.feel), ...rest];
  return (
    <Parts kind="year" title={self ? "Your year" : `${n}'s year`} say={self ? yourYear : undefined} parts={parts} rest={left} n={n}
      chart={c} noTime={!timed} note={timed ? undefined : <>{`The mood, the focus and the lesson of the year need ${whose} birth time. `}<button type="button" className="pp-link" onClick={onEdit}>Add the time</button></>} />
  );
}
