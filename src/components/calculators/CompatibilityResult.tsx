/** What someone sees after /compatibility-chart has compared two charts. */
import { linkAstrology, linkMeaning, linkTopic } from "@/lib/astro/connectionCopy";
import type { ReadingLink } from "@/lib/astro/connectionReading";
import type { connectionFor } from "@/lib/calculators/pair";
import { opening } from "@/lib/calculators/waitingCopy";
import type { Visit } from "./ChartTool";
import type { Relation } from "./PairTool";
import { PlanetPair, cap, curly } from "./pictures";
import ResultEnd, { FINE_PAIR } from "./ResultEnd";

export default function CompatibilityResult({ reading, name, relation, visit }: { reading: ReturnType<typeof connectionFor>; name: string; relation: Relation; visit: Visit }) {
  const partner = relation === "partner", { strengths, growth, deeper, missing } = reading;
  const topic = (l: ReadingLink) => cap(curly(linkTopic(l, partner)));
  const card = (l: ReadingLink | undefined, key: string, from: string) => {
    if (!l) return [];
    const [reads, fades] = opening(linkMeaning(l, name, partner));
    return [{ key, art: <PlanetPair a={l.p1Name} b={l.p2Name} />, from, title: topic(l), reads, fades }];
  };
  const rest = reading.all.length - 2;
  const noMoon = missing.you && missing.them ? "both Moons" : missing.you ? "your Moon" : missing.them ? `${name}’s Moon` : null;

  return (
    <>
      <section className="calc-panel night calc-big" id="result" tabIndex={-1}>
        <p className="mh-eb">You and {name}</p>
        <h2>{reading.label}</h2>
        <p className="calc-line">{curly(reading.overview[0])}</p>
        {strengths[0] && growth[0] && <p>Here are the link that comes most easily to you both and the one that may need the most patience.</p>}
        {noMoon && <p className="calc-unsure">We left {noMoon} out, because the Moon moves too far in a day to place without a birth time. Add the time if you find it, and the reading gets fuller.</p>}
        {visit.clockNote && <p className="calc-unsure">{visit.clockNote}</p>}
      </section>

      <div className="calc-two">
        {strengths[0] && <section className="calc-panel brass" id="easy">
          <p className="mh-eb">What comes easily</p>
          <h2>{topic(strengths[0])}</h2>
          <p>{curly(linkMeaning(strengths[0], name, partner))}</p>
          <p className="calc-term">{curly(linkAstrology(strengths[0], name))}</p>
        </section>}
        {growth[0] && <section className="calc-panel lav" id="patience">
          <p className="mh-eb">What needs patience</p>
          <h2>{topic(growth[0])}</h2>
          <p>{curly(linkMeaning(growth[0], name, partner))}</p>
          <p className="calc-term">{curly(linkAstrology(growth[0], name))}</p>
        </section>}
      </div>

      <ResultEnd visit={visit} from="compatibility-chart" fine={FINE_PAIR}
        member={{ title: `Add ${name} to your connections.`, text: "Your account keeps the whole comparison, with every link between your charts.", href: "/maps", button: "Open Connections" }}
        title={`There are ${rest} more links between your charts.`} intro="These come from your full reading together. You can read the rest in a free account."
        cards={[...card(strengths[1], "easy", "Another easy one"), ...card(growth[1], "hard", "Another one that takes patience"), ...card(deeper[0], "deep", "Something that may change you")]}
        heading={`Read everything about you and ${name}.`} button="Read our full comparison"
        inside={[`All ${reading.all.length} links between your charts, in full sentences`, `${name}’s chart kept next to yours`, "Your own birth chart, with a longer reading for each planet"]} />
    </>
  );
}
