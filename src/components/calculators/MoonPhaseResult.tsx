/** What someone sees after /birth-moon-phase has found their Moon. */
/* eslint-disable @next/next/no-img-element */
import type { BornMoon } from "@/lib/calculators/moonBirth";
import { PHASE_COPY } from "@/lib/calculators/moonPhaseCopy";
import { WAITING, WAITING_TITLE } from "@/lib/calculators/waitingCopy";
import { SIGN_COPY, type Sign } from "@/lib/calculators/bigThreeCopy";
import { SIGN_FULL } from "@/lib/knowledge";
import type { Visit } from "./ChartTool";
import { Planet, andList } from "./pictures";
import ResultEnd from "./ResultEnd";

export const phaseName = (p: string) => (/Moon$/.test(p) ? p.toLowerCase().replace("moon", "Moon") : `${p.toLowerCase()} Moon`);
/** Straight after you're told which one, "a" or "an" never changes: no phase starts with a vowel. */
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

export default function MoonPhaseResult({ moon, timed, visit }: { moon: BornMoon; timed: boolean; visit: Visit }) {
  const one = moon.phases.length === 1, c = PHASE_COPY[moon.phases[0]], signs = moon.signs.map((s) => SIGN_FULL[s] as Sign);
  return (
    <>
      <section className="calc-panel night calc-type" id="result" tabIndex={-1}>
        <div className="head">
          <p className="mh-eb">The Moon when you were born</p>
          <h2>{one ? `You were born under a ${phaseName(moon.phases[0])}.` : `You were born under a ${phaseName(moon.phases[0])} or a ${phaseName(moon.phases[1])}.`}</h2>
          {one && <p className="calc-line">{c.line}</p>}
        </div>
        <figure className="calc-moon"><img src={`/moons/${c.art}.webp`} alt={`The Moon, ${moon.lit}% lit`} width={300} height={300} />
          <figcaption>{timed ? `${moon.lit}% of the Moon was lit, and it was ${moon.growing ? "growing" : "shrinking"}.` : `About ${moon.lit}% of the Moon was lit that day.`}</figcaption></figure>
        <div className="body">
          {one ? <><p>{c.says}</p><p className="calc-try">{c.watch}</p></>
            : <p className="calc-unsure">The phase changed on the day you were born, so your birth time decides which one is yours. You can read both further down this page.</p>}
          {visit.clockNote && <p className="calc-unsure">{visit.clockNote}</p>}
        </div>
      </section>

      <div className="calc-two">
        <section className="calc-panel brass" id="again">
          <p className="mh-eb">Your Moon comes back</p>
          <h2>{day(moon.again)}</h2>
          <p>That’s the next time the Moon will have {timed ? "exactly" : "about"} the shape it had when you were born. It happens about every 29 and a half days, so step outside that week and have a look at it.</p>
        </section>
        <section className="calc-panel lav" id="sign">
          <p className="mh-eb">Your Moon sign</p>
          <h2>{signs.join(" or ")}</h2>
          <p>{signs.length === 1 ? SIGN_COPY[signs[0]].moon : "The Moon changed signs that day, so your birth time decides which one is yours."}</p>
        </section>
      </div>

      <ResultEnd visit={visit} from="birth-moon-phase"
        member={{ title: "Your birth Moon is on your chart.", text: "Your chart has your Moon’s longer reading, and the Almanac shows tonight’s Moon.", href: "/you", button: "Open my chart" }}
        title="Your Moon has more to say." intro="These come from the longer readings. You can read the rest in a free account."
        cards={[
          ...(signs.length === 1 ? [{ key: "moon", art: <Planet name="Moon" />, from: `Your Moon is in ${signs[0]}`, title: WAITING_TITLE.Moon, reads: WAITING.Moon[signs[0]][0], fades: WAITING.Moon[signs[0]][1] }] : []),
          { key: "house", from: "The house your Moon is in", title: "Where you look for comfort", reads: timed ? "Your Moon sits in one of twelve parts of your chart, and that part of life is where you go to feel safe." : "This one needs your birth time, because the houses change about every two hours." },
          { key: "tonight", from: "Tonight’s Moon", title: "What the sky is doing now", reads: "The Almanac in your account shows the Moon’s phase and sign for every day, with the next new and full Moon." },
        ]}
        heading="Read your whole Moon for free." button="Read my whole Moon"
        inside={["Your Moon sign’s longer reading, in five parts", "The Moon’s phase and sign for every day", `The rest of your chart, with ${andList(["your Sun", "your rising sign", "every planet"])}`]} />
    </>
  );
}
