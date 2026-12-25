"use client";

/** The two charts made from a birth chart: the one you two make together, and the one for a person's year. */
import type { ReactNode } from "react";
import { SIGN_FULL, parseHouseNumber } from "@/lib/knowledge";
import { chartLinkAstrology, chartLinkMeaning, chartLinkName, groupChartLinks, isEasyChartLink, withName, type ChartKind } from "@/lib/astro/person/chartLinks";
import { TOGETHER_MOON, TOGETHER_RISING, TOGETHER_SATURN, TOGETHER_SUN, TOGETHER_TITLE } from "@/lib/astro/person/together";
import { YEAR_JUPITER, YEAR_MOON, YEAR_RISING, YEAR_SATURN, YEAR_SUN, YEAR_TITLE } from "@/lib/astro/person/year";
import { SIGN_KEYS, type SignKey } from "@/lib/astro/person/signs";
import { VERDICT } from "@/lib/astro/person/areas";
import { TogetherArt, YearArt } from "./art";
import { Arrow, JumpRow, Lead, LinkRows, Panel, Row, Sub, type Tone } from "./ui";
import type { Asp, MadeChart, Person } from "./types";

/** Charts carry the short code ("Gem"), and older ones the whole name. */
const key = (s?: string | null): SignKey | null => SIGN_KEYS.find((k) => s === k || s === SIGN_FULL[k]) ?? null;
const house = (c: MadeChart, planet: string) => parseHouseNumber(c.planets?.find((x) => x.name === planet)?.house ?? null);

interface Part { id: string; label: string; ask: string; body: string; small?: string; answer: string; intro: string; lead: string; more: string; links?: Asp[] }

function Parts({ kind, title, parts, rest, n, note }: { kind: ChartKind; title: string; parts: Part[]; rest: Asp[]; n: string; note?: ReactNode }) {
  const row = (l: Asp) => {
    const v = isEasyChartLink(l) ? 0 : 2;
    return (
      <Row key={`${l.p1Name}|${l.p2Name}`} plain name={chartLinkName(l)} right={VERDICT[v]}>
        <p>{chartLinkMeaning(l, kind, n)}</p>
        <h4>For the curious</h4>
        <p>{chartLinkAstrology(l)}</p>
      </Row>
    );
  };
  const tones: Tone[] = ["s0", "s1", "s3", "s4", "s0"];
  return (
    <>
      <JumpRow items={[...parts.map((x) => ({ id: x.id, label: x.label })), ...(rest.length ? [{ id: "pp-rest", label: "More" }] : [])]} />
      <Panel tone="s2" title={title}>
        <div className="pp-rows">{parts.map((x) => <Row key={x.id} name={x.ask} small={x.body} right={x.answer} />)}</div>
        {note && <p className="pp-intro" style={{ marginTop: 16 }}>{note}</p>}
      </Panel>
      {parts.map((x, i) => (
        <Panel key={x.id} id={x.id} tone={tones[i]} title={x.ask} intro={x.intro}>
          <Lead>{x.lead}</Lead>
          <p className="pp-more">{x.more}</p>
          {!!x.links?.length && <><Sub>The links behind this</Sub><LinkRows items={x.links} render={row} /></>}
        </Panel>
      ))}
      {rest.length > 0 && (
        <Panel id="pp-rest" tone="s2" title="More links" intro={kind === "together" ? "These are the other links in the chart you make together." : "These are the other links in this year's chart."}>
          <LinkRows items={rest} render={row} />
        </Panel>
      )}
    </>
  );
}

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
  const { groups, rest } = groupChartLinks(c.aspects ?? [], [["fit", ["Sun"]], ["home", ["Moon"]], ["tested", ["Saturn"]]]);
  const parts: Part[] = [];
  if (sun) parts.push({ id: "pp-fit", label: "Fit", ask: "Why you fit", body: "Sun", answer: SIGN_FULL[sun], intro: "The Sun shows what keeps the two of you together.", lead: TOGETHER_SUN[sun][0], more: TOGETHER_SUN[sun][1], links: groups.fit });
  if (moon) parts.push({ id: "pp-home", label: "Home", ask: "What feels like home", body: "Moon", answer: SIGN_FULL[moon], intro: "The Moon shows what settles the two of you.", lead: TOGETHER_MOON[moon][0], more: TOGETHER_MOON[moon][1], links: groups.home });
  if (rise) parts.push({ id: "pp-outside", label: "Outside", ask: "How others see you", body: "Rising", answer: SIGN_FULL[rise], intro: "The Rising sign is the first impression you give as a pair.", lead: TOGETHER_RISING[rise][0], more: TOGETHER_RISING[rise][1] });
  if (saturn && TOGETHER_SATURN[saturn]) parts.push({ id: "pp-tested", label: "Tested", ask: "Where you are tested", body: "Saturn", answer: saturnSign ? SIGN_FULL[saturnSign] : "", intro: "Saturn shows where the relationship asks for patience.", lead: TOGETHER_SATURN[saturn][0], more: TOGETHER_SATURN[saturn][1], links: groups.tested });
  // A link whose own panel isn't there still has to be somewhere.
  const left = [...(moon ? [] : groups.home), ...(saturn ? [] : groups.tested), ...rest];
  return (
    <Parts kind="together" title="What you are together" parts={parts} rest={left} n={n}
      note={c.missingTime ? `One of your birth times isn't saved, so how others see you${moon ? "" : ", what feels like home"} and where you are tested can't be worked out yet.` : undefined} />
  );
}

export function yearTop(p: Person, c: MadeChart | null, year: number, when: string | null, step: (y: number) => void) {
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
    title: rise ? YEAR_TITLE[rise] : `${p.first}'s birthday year`,
    line: `This chart is drawn for ${p.first}'s birthday, and it describes the year that follows.`,
    score: when ? `It starts ${when}.` : undefined,
  };
}
export function SolarTab({ p, c, onEdit }: { p: Person; c: MadeChart; onEdit: () => void }) {
  const n = p.first, timed = !c.unknownTime, say = (s: string) => withName(s, n);
  const rise = timed ? key(c.bigThree?.rising) : null;
  const moonAt = c.planets?.find((x) => x.name === "Moon");
  // Without a birth time the start is known only to within a day, and the Moon moves up to eight degrees either way.
  const moon = moonAt && (timed || (moonAt.absPosition % 30 > 8 && moonAt.absPosition % 30 < 22)) ? key(moonAt.sign) : null;
  const [sun, jup, sat] = timed ? ["Sun", "Jupiter", "Saturn"].map((x) => house(c, x)) : [null, null, null];
  const usable = (c.aspects ?? []).filter((a) => timed || (a.p1Name !== "Moon" && a.p2Name !== "Moon"));
  const { groups, rest } = groupChartLinks(usable, [["feel", ["Moon"]], ["focus", ["Sun"]], ["grow", ["Jupiter"]], ["work", ["Saturn"]]]);
  const parts: Part[] = [];
  if (rise) parts.push({ id: "pp-mood", label: "Mood", ask: "The mood of the year", body: "Rising", answer: SIGN_FULL[rise], intro: "The Rising sign sets the tone.", lead: say(YEAR_RISING[rise][0]), more: say(YEAR_RISING[rise][1]) });
  if (sun && YEAR_SUN[sun]) parts.push({ id: "pp-focus", label: "Focus", ask: "Where the focus goes", body: "Sun", answer: YEAR_SUN[sun][0], intro: "The Sun shows what the year is about.", lead: say(YEAR_SUN[sun][1]), more: say(YEAR_SUN[sun][2]), links: groups.focus });
  if (jup && YEAR_JUPITER[jup]) parts.push({ id: "pp-grow", label: "Growth", ask: "Where things grow", body: "Jupiter", answer: YEAR_JUPITER[jup][0], intro: "Jupiter shows where doors open.", lead: say(YEAR_JUPITER[jup][1]), more: say(YEAR_JUPITER[jup][2]), links: groups.grow });
  if (sat && YEAR_SATURN[sat]) parts.push({ id: "pp-work", label: "Lesson", ask: "What takes work", body: "Saturn", answer: YEAR_SATURN[sat][0], intro: "Saturn shows where patience pays off.", lead: say(YEAR_SATURN[sat][1]), more: say(YEAR_SATURN[sat][2]), links: groups.work });
  if (moon) parts.push({ id: "pp-feel", label: "Feelings", ask: `How ${n} may feel`, body: "Moon", answer: SIGN_FULL[moon], intro: "The Moon shows the feelings underneath the year.", lead: say(YEAR_MOON[moon][0]), more: say(YEAR_MOON[moon][1]), links: groups.feel });
  const left = [...(sun ? [] : groups.focus), ...(jup ? [] : groups.grow), ...(sat ? [] : groups.work), ...(moon ? [] : groups.feel), ...rest];
  return (
    <Parts kind="year" title={`${n}'s year`} parts={parts} rest={left} n={n}
      note={timed ? undefined : <>{`The mood, the focus and the lesson of the year need ${n}'s birth time. `}<button type="button" className="pp-link" onClick={onEdit}>Add the time</button></>} />
  );
}
