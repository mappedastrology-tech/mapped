"use client";

/** Today's sky over two people at once: the planets working on both of you, then the ones each of you has alone. */
import { natalPointsLabel } from "@/lib/transitFormat";
import { getTransitIntensity } from "@/lib/transitIntensity";
import { SLOW, transitReading, type TransitReading } from "@/lib/astro/person/transits";
import { SKY_MEANS } from "@/lib/astro/person/fuller";
import { VERDICT } from "@/lib/astro/person/areas";
import { localToday, span } from "./TransitsTab";
import { planetArt, yourReads } from "./YourTransits";
import { Fact, JumpRow, Panel } from "./ui";
import type { Transit } from "./types";

type Read = { t: Transit; r: TransitReading; score: number };
/** The strongest thing each planet is doing to someone. */
const byPlanet = (list: Read[]) => list.reduce((m, x) => (m.has(x.t.transitPlanet) ? m : m.set(x.t.transitPlanet, x)), new Map<string, Read>());

export default function BetweenTab({ yours, theirs, first }: { yours: Transit[]; theirs: Transit[]; first: string }) {
  const mine = byPlanet(yourReads(yours));
  const other = byPlanet(theirs.map((t) => ({ t, score: getTransitIntensity(t).score })).sort((a, b) => b.score - a.score).flatMap(({ t, score }) => { const r = transitReading(t, first); return r ? [{ t, r, score }] : []; }));
  const both = [...mine.keys()].filter((x) => other.has(x)).sort((a, b) => mine.get(b)!.score + other.get(b)!.score - mine.get(a)!.score - other.get(a)!.score);
  const alone = (from: Map<string, Read>, not: Map<string, Read>) => [...from.values()].filter((x) => SLOW.has(x.t.transitPlanet) && !not.has(x.t.transitPlanet));
  const [me, them] = [alone(mine, other), alone(other, mine)], today = localToday();
  const fact = (x: Read, name: string, points: string) => (
    <Fact key={`${name}|${x.t.transitPlanet}`} name={x.r.title} right={VERDICT[x.r.easy ? 0 : 2]} small={points}>
      {x.t.startDate && x.t.endDate && <p className="pp-meta"><span>{span(x.t.startDate, x.t.endDate, today, x.t)}</span></p>}
      <p>{[x.r.text, x.r.idea].filter(Boolean).join(" ")}</p>
    </Fact>
  );
  const mineFact = (x: Read) => fact(x, "you", `${x.t.transitPlanet} and your ${natalPointsLabel(x.t)}`);
  const theirFact = (x: Read) => fact(x, "them", `${x.t.transitPlanet} and ${first}'s ${natalPointsLabel(x.t)}`);
  const only = (id: string, title: string, list: Read[], render: typeof mineFact, intro: string) => list.length > 0 && <Panel id={id} tone="s1" title={title} intro={intro}><div className="pp-facts">{list.map(render)}</div></Panel>;
  return (
    <>
      <JumpRow items={[...both.map((x) => ({ id: `pp-${x}`, label: x })), ...(me.length ? [{ id: "pp-only-you", label: "Only you" }] : []), ...(them.length ? [{ id: "pp-only-them", label: `Only ${first}` }] : [])]} />
      {!both.length && <Panel tone="s2" title="A quiet sky between you" intro={`No planet is working on you and ${first} at the same time right now.`} />}
      {both.map((x) => {
        const [a, b] = [mine.get(x)!, other.get(x)!];
        return (
          <section key={x} id={`pp-${x}`} className={`pp-z pp-pz pp-z-${x.toLowerCase()}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={planetArt(x)} alt="" loading="lazy" width={204} height={204} />
            <h2 tabIndex={-1}>{x}</h2>
            <p className="pp-zi">{SKY_MEANS[x]}</p>
            <h4>You</h4>{mineFact(a)}
            <h4>{first}</h4>{theirFact(b)}
          </section>
        );
      })}
      {only("pp-only-you", "Only you right now", me, mineFact, `These slow planets are working on you, and ${first} may not feel them.`)}
      {only("pp-only-them", `Only ${first} right now`, them, theirFact, `These slow planets are working on ${first}, and you may not feel them.`)}
    </>
  );
}
