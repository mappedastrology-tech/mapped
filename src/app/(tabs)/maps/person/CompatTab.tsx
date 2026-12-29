"use client";

/**
 * How two charts get along, one panel for each part of life. The strongest
 * links in each part are written out, the rest open, and every link is
 * explained in one place only. The points astrologers connect with growth and
 * old hurts have a panel of their own.
 */
import { SIGN_FULL } from "@/lib/knowledge";
import { fillNames, linkTopic, pairKey } from "@/lib/astro/connectionCopy";
import type { ConnectionReading, ReadingLink } from "@/lib/astro/connectionReading";
import { isPoint, toneOf } from "@/lib/astro/linkRules";
import { toPlatonic } from "@/lib/astro/platonicText";
import { inTwoLines, linkAngle, linkCounts, linkSky, linkText, themeStrength, themeText, VERDICT, type buildAreas } from "@/lib/astro/person/areas";
import { TRAIT, type SignKey } from "@/lib/astro/person/signs";
import { PairArt } from "./art";
import { Behind, Fact, JumpRow, Lead, LinkRows, Panel, Row, Sub, type Tone } from "./ui";
import type { Person } from "./types";

type Built = ReturnType<typeof buildAreas<ReadingLink>>;
export function compatTop(p: Person, yourSun: string | null, reading: ConnectionReading<ReadingLink>, built: Built) {
  return {
    art: <PairArt you={yourSun} them={p.sun} score={reading.score} />, pair: ["You", p.first],
    title: reading.label, score: reading.all.length ? reading.score : undefined,
    line: reading.all.length ? inTwoLines(built.areas, p.category) : reading.overview[0],
  };
}

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** The first few pairs of planets are written out, and the rest are rows. The same pair the other way around is always a row. */
function split(links: ReadingLink[], count: number): [full: ReadingLink[], rows: ReadingLink[]] {
  const full: ReadingLink[] = [];
  for (const l of links) if (full.length < count && !full.some((x) => pairKey(x) === pairKey(l))) full.push(l);
  return [full, links.filter((l) => !full.includes(l))];
}

export default function CompatTab({ p, reading, built, yours, theirs, onEdit, youNoTime }: {
  p: Person; reading: ConnectionReading<ReadingLink>; built: Built; yours: Record<string, string | null>; theirs: Record<string, string | null>; onEdit: () => void; youNoTime: boolean;
}) {
  const n = p.first, noTime = p.noTime || youNoTime, partner = p.category === "partner";
  const say = (s: string) => (partner ? s : toPlatonic(s));
  const who = (l: ReadingLink) => `Your ${l.p1Name} and ${n}'s ${l.p2Name}`;
  const behind = (l: ReadingLink, planet?: string) => <Behind name={`${who(l)}. ${linkAngle(l, noTime)}`}><p>{linkSky(l, planet, noTime)}</p></Behind>;
  const full = (l: ReadingLink, before: ReadingLink[], planet?: string) => (
    <Fact key={`${l.p1Name}|${l.p2Name}`} name={upper(say(linkTopic(l, partner)))} right={VERDICT[toneOf(l)]}>
      <p>{say(linkText(l, before, n, p.category))}</p>
      {behind(l, planet)}
    </Fact>
  );
  const row = (l: ReadingLink, before: ReadingLink[], planet?: string) => (
    <Row key={`${l.p1Name}|${l.p2Name}`} plain name={who(l)} small={linkAngle(l, noTime)} right={VERDICT[toneOf(l)]}>
      <p>{say(linkText(l, before, n, p.category))}</p>
      <h4>For the curious</h4>
      <p>{linkSky(l, planet, noTime)}</p>
    </Row>
  );
  const side = (whose: string, planet: string, sign: string | null, reader: boolean) => (
    <div>
      <em>{whose}</em>
      <b>{sign ? SIGN_FULL[sign] ?? sign : "Not certain"}</b>
      <span>{sign && TRAIT[planet as "Sun"]?.[sign as SignKey] ? fillNames(TRAIT[planet as "Sun"][sign as SignKey], n, reader) : `This needs ${reader ? "your" : `${n}'s`} birth time.`}</span>
    </div>
  );

  const themes = reading.themes.flatMap((t) => {
    const about = themeText(t.title), home = built.areas.find((a) => a.id === about?.under);
    if (!about) return [];
    return [{ title: say(t.title), text: say(about.text), right: t.score ? `${themeStrength(t.score)}, ${Math.round(t.score)}` : "", small: home ? `The link behind it is under ${home.title}` : undefined }];
  });
  const pointed = built.rest.filter((l) => isPoint(l.p1Name) || isPoint(l.p2Name)), shared = built.rest.filter((l) => !pointed.includes(l));
  const [deep, deepRows] = split(pointed, 4);

  return (
    <>
      <JumpRow items={[...built.areas.map((a) => ({ id: `pp-${a.id}`, label: a.short })), ...(themes.length ? [{ id: "pp-themes", label: "Themes" }] : []), ...(built.rest.length ? [{ id: "pp-rest", label: "Growth" }] : [])]} />
      <Panel tone="s2" title="How you match">
        {reading.overview.map((s) => <p key={s} className="pp-more">{say(s)}</p>)}
        <p className="pp-more">{linkCounts(reading.all)}</p>
        <div className="pp-rows">{built.areas.map((a) => <Row key={a.id} mark={a.verdict} name={a.title} right={VERDICT[a.verdict]} />)}</div>
        {noTime && (
          <p className="pp-intro" style={{ marginTop: 16 }}>
            {p.noTime ? `${n}'s birth time isn't saved, so links to ${n}'s Moon are left out. ` : "Your birth time isn't saved, so links to your Moon are left out."}
            {p.noTime && <button type="button" className="pp-link" onClick={onEdit}>Add the time</button>}
          </p>
        )}
      </Panel>
      {built.areas.map((a, i) => {
        // The first link is the lead. Without one, the two signs are.
        const [first, others] = a.ledByLink ? [a.links[0], a.links.slice(1)] : [null, a.links];
        const [more, rows] = split(others.filter((l) => !first || pairKey(l) !== pairKey(first)), 2);
        const left = others.filter((l) => rows.includes(l) || (first && pairKey(l) === pairKey(first)));
        return (
          <Panel key={a.id} id={`pp-${a.id}`} tone={`s${i}` as Tone} title={a.title} intro={a.about} mark={a.verdict}>
            <div className="pp-two">{side("You", a.planet, yours[a.planet], true)}{side(n, a.planet, theirs[a.planet], false)}</div>
            <Lead>{a.lead}</Lead>
            {a.more && <p className="pp-more">{a.more}</p>}
            {first && behind(first, a.planet)}
            {more.length > 0 && <div className="pp-facts">{more.map((l, j) => full(l, more.slice(0, j), a.planet))}</div>}
            {left.length > 0 && <><Sub>More links about this</Sub><LinkRows items={left} render={(l, j) => row(l, [...(first ? [first] : []), ...more, ...left.slice(0, j)], a.planet)} /></>}
          </Panel>
        );
      })}
      {themes.length > 0 && (
        <Panel id="pp-themes" tone="s2" title="Your themes" intro="These subjects run through the two of you. A theme is stronger when its planets line up more exactly.">
          <div className="pp-facts">{themes.map((t) => <Fact key={t.title} name={t.title} small={t.small} right={t.right}><p>{t.text}</p></Fact>)}</div>
        </Panel>
      )}
      {built.rest.length > 0 && (
        <Panel id="pp-rest" tone="s1" title="Meaningful contacts" intro="These links touch the points astrologers connect with growth, old hurts and turning points.">
          {deep.length > 0 && <div className="pp-facts">{deep.map((l, i) => full(l, deep.slice(0, i)))}</div>}
          {deepRows.length > 0 && <><Sub>More of these</Sub><LinkRows items={deepRows} render={(l, i) => row(l, [...deep, ...deepRows.slice(0, i)])} /></>}
          {shared.length > 0 && <><Sub>The times you were born into</Sub><LinkRows items={shared} render={(l, i) => row(l, shared.slice(0, i))} /></>}
        </Panel>
      )}
    </>
  );
}
