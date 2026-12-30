/** What someone sees after /transit-chart has compared today's sky with their chart. */
import { countWord } from "./countWord";
import { yourAstrology, yourTransit } from "@/lib/astro/person/forYou";
import { theBody } from "@/lib/astro/person/transits";
import { formatZodiacDate } from "@/lib/chineseZodiacGuide";
import type { Touch } from "@/lib/calculators/chartToday";
import { opening } from "@/lib/calculators/waitingCopy";
import type { Visit } from "./ChartTool";
import { PlanetPair, curly } from "./pictures";
import ResultEnd from "./ResultEnd";

export default function TransitResult({ list, day, timed, visit }: { list: Touch[]; day: string; timed: boolean; visit: Visit }) {
  const read = list.flatMap((t) => { const r = yourTransit(t); return r ? [{ t, r }] : []; });
  // The strongest one, then the strongest of the other kind, so both sides of the day are on show.
  const first = read[0], second = read.find((x) => first && x !== first && x.r.easy !== first.r.easy) ?? read[1];
  const rest = read.filter((x) => x !== first && x !== second), touches = (t: Touch) => `${theBody(t.transitPlanet)} and your ${t.natalPlanet}`;
  if (!first) return (
    <section className="calc-panel night calc-big" id="result" tabIndex={-1}>
      <p className="mh-eb">{formatZodiacDate(day)}</p>
      <h2>It’s a quiet day for your chart.</h2>
      <p className="calc-line">None of today’s planets are close enough to yours to count. Come back in a few days, because the fast ones move quickly.</p>
    </section>
  );
  const until = (t: Touch) => (t.startDate && t.endDate ? `It began around ${formatZodiacDate(t.startDate)} and lasts until around ${formatZodiacDate(t.endDate)}.` : "");
  return (
    <>
      <section className="calc-panel night calc-big" id="result" tabIndex={-1}>
        <p className="mh-eb">Your chart on {formatZodiacDate(day)}</p>
        <h2>{curly(first.r.title)}</h2>
        <p className="calc-line">{curly(first.r.text)}</p>
        <p>{curly(yourAstrology(first.t))}</p>
        <p className="calc-try"><b>Something to try:</b> {curly(first.r.idea)}</p>
        <p className="calc-share">{until(first.t)}</p>
        {!timed && <p className="calc-unsure">We left your Moon out, because it can’t be placed without a birth time.</p>}
        {visit.clockNote && <p className="calc-unsure">{visit.clockNote}</p>}
      </section>

      {second && <section className="calc-panel brass" id="second">
        <p className="mh-eb">{second.r.easy ? "Something easier" : "Something harder"}, at the same time</p>
        <h2>{curly(second.r.title)}</h2>
        <p>{curly(second.r.text)} {curly(second.r.idea)}</p>
        <p className="calc-term">{touches(second.t)}. {until(second.t)}</p>
      </section>}

      <ResultEnd visit={visit} from="transit-chart"
        member={{ title: "Today’s whole list is in your account.", text: "Open your own page in Connections to see everything that’s touching your chart.", href: "/maps", button: "Open my transits" }}
        title={rest.length ? `${countWord(rest.length)} more ${rest.length === 1 ? "planet is" : "planets are"} touching your chart today.` : "Your list changes every few days."}
        intro="These come from today’s full list. You can read the rest in a free account."
        cards={rest.slice(0, 3).map(({ t, r }) => { const [reads, fades] = opening(`${r.text} ${r.idea}`); return { key: `${t.transitPlanet}${t.natalPlanet}${t.aspect}`, art: <PlanetPair a={t.transitPlanet} b={t.natalPlanet} />, from: touches(t), title: curly(r.title), reads, fades }; })}
        heading="See everything that’s touching your chart." button="See my whole list"
        inside={["Everything touching your chart today, strongest first", "When each one starts, peaks and ends", "Your birth chart, saved, so tomorrow’s list is one tap away"]}
        fine="We’ll fill in the birthday you just gave, so you only type it once. New accounts start with seven free days of Mapped+, with no card. Accounts are for people 18 and over." />
    </>
  );
}
