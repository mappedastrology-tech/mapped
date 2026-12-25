"use client";

/** How two charts get along, one panel for each part of life, with every link between them inside the panel it belongs to. */
import { SIGN_FULL } from "@/lib/knowledge";
import { fillNames } from "@/lib/astro/connectionCopy";
import type { ConnectionReading, ReadingLink } from "@/lib/astro/connectionReading";
import { toneOf } from "@/lib/astro/linkRules";
import { inTwoLines, linkSky, linkText, VERDICT, type buildAreas } from "@/lib/astro/person/areas";
import { TRAIT, type SignKey } from "@/lib/astro/person/signs";
import { PairArt } from "./art";
import { JumpRow, Lead, LinkRows, Panel, Row, Sub, type Tone } from "./ui";
import type { Person } from "./types";

type Built = ReturnType<typeof buildAreas<ReadingLink>>;
export function compatTop(p: Person, yourSun: string | null, reading: ConnectionReading<ReadingLink>, built: Built) {
  return {
    art: <PairArt you={yourSun} them={p.sun} score={reading.score} />, pair: ["You", p.first],
    title: reading.label, score: reading.all.length ? `Score ${reading.score}` : undefined,
    line: reading.all.length ? inTwoLines(built.areas, p.category) : reading.overview[0],
  };
}

export default function CompatTab({ p, built, yours, theirs, onEdit, youNoTime }: {
  p: Person; built: Built; yours: Record<string, string | null>; theirs: Record<string, string | null>; onEdit: () => void; youNoTime: boolean;
}) {
  const n = p.first;
  const row = (l: ReadingLink, before: ReadingLink[], said = false, planet?: string) => (
    <Row key={`${l.p1Name}|${l.p2Name}`} plain name={`Your ${l.p1Name} and ${n}'s ${l.p2Name}`} right={VERDICT[toneOf(l)]}>
      {said ? <p>The lines above come from this link.</p> : <p>{linkText(l, before, n, p.category)}</p>}
      <h4>For the curious</h4>
      <p>{linkSky(l, planet, p.noTime || youNoTime)}</p>
    </Row>
  );
  const side = (who: string, planet: string, sign: string | null, reader: boolean) => (
    <div>
      <em>{who}</em>
      <b>{sign ? SIGN_FULL[sign] ?? sign : "Not certain"}</b>
      <span>{sign && TRAIT[planet as "Sun"]?.[sign as SignKey] ? fillNames(TRAIT[planet as "Sun"][sign as SignKey], n, reader) : `This needs ${reader ? "your" : `${n}'s`} birth time.`}</span>
    </div>
  );
  return (
    <>
      <JumpRow items={[...built.areas.map((a) => ({ id: `pp-${a.id}`, label: a.short })), ...(built.rest.length ? [{ id: "pp-rest", label: "Growth" }] : [])]} />
      <Panel tone="s2" title="How you match">
        <div className="pp-rows">{built.areas.map((a) => <Row key={a.id} mark={a.verdict} name={a.title} right={VERDICT[a.verdict]} />)}</div>
        {(p.noTime || youNoTime) && (
          <p className="pp-intro" style={{ marginTop: 16 }}>
            {p.noTime ? `${n}'s birth time isn't saved, so links to ${n}'s Moon are left out. ` : "Your birth time isn't saved, so links to your Moon are left out."}
            {p.noTime && <button type="button" className="pp-link" onClick={onEdit}>Add the time</button>}
          </p>
        )}
      </Panel>
      {built.areas.map((a, i) => (
        <Panel key={a.id} id={`pp-${a.id}`} tone={`s${i}` as Tone} title={a.title} intro={a.about} mark={a.verdict}>
          <div className="pp-two">{side("You", a.planet, yours[a.planet], true)}{side(n, a.planet, theirs[a.planet], false)}</div>
          <Lead>{a.lead}</Lead>
          {a.more && <p className="pp-more">{a.more}</p>}
          {a.links.length > 0 && <><Sub>The links behind this</Sub><LinkRows items={a.links} render={(l, j) => row(l, a.links.slice(0, j), a.ledByLink && j === 0, a.planet)} /></>}
        </Panel>
      ))}
      {built.rest.length > 0 && (
        <Panel id="pp-rest" tone="s2" title="Growing together" intro="These links are about how you change each other over the years, and about the times you were born into.">
          <LinkRows items={built.rest} render={(l, j) => row(l, built.rest.slice(0, j))} />
        </Panel>
      )}
    </>
  );
}
