/** What someone sees after /composite-chart has blended two charts. */
/* eslint-disable @next/next/no-img-element */
import type { SignKey } from "@/lib/astro/person/signs";
import { TOGETHER_MOON, TOGETHER_RISING, TOGETHER_SATURN, TOGETHER_SUN, TOGETHER_TITLE } from "@/lib/astro/person/together";
import type { Blend } from "@/lib/calculators/pair";
import { SIGN_FULL } from "@/lib/knowledge";
import type { Visit } from "./ChartTool";
import { Planet, curly } from "./pictures";
import ResultEnd, { FINE_PAIR } from "./ResultEnd";

export default function CompositeResult({ blend, name, visit }: { blend: Blend; name: string; visit: Visit }) {
  const sun = blend.sun as SignKey, moon = blend.moon as SignKey | null, rising = blend.rising as SignKey | null;
  return (
    <>
      <section className="calc-panel night calc-type" id="result" tabIndex={-1}>
        <div className="head">
          <p className="mh-eb">You and {name}, as one chart</p>
          <h2>{TOGETHER_TITLE[sun]}</h2>
          <p className="calc-line">Your composite Sun is in {SIGN_FULL[sun]}.</p>
        </div>
        <figure className="art"><img src={`/images/learn/zodiac-${SIGN_FULL[sun].toLowerCase()}.webp`} alt="" width={260} height={260} /></figure>
        <div className="body">
          <p>{curly(TOGETHER_SUN[sun][0])}</p>
          <p className="calc-try"><b>Something to try:</b> {curly(TOGETHER_SUN[sun][1])}</p>
          <p className="calc-share">The composite Sun is the point halfway between your Sun and {name}’s. It stands for what your relationship is about.</p>
          {visit.clockNote && <p className="calc-unsure">{visit.clockNote}</p>}
        </div>
      </section>

      {rising ? (
        <section className="calc-panel brass" id="seen">
          <p className="mh-eb">How other people see you two</p>
          <h2>{SIGN_FULL[rising]} rising</h2>
          <p>{curly(TOGETHER_RISING[rising][0])} {curly(TOGETHER_RISING[rising][1])}</p>
        </section>
      ) : (
        <section className="calc-panel brass" id="seen">
          <h2>How other people see you two</h2>
          <p>This comes from the rising sign of your blended chart, and it needs both of your birth times. If you find the one that’s missing, come back and add it.</p>
        </section>
      )}

      <ResultEnd visit={visit} from="composite-chart" fine={FINE_PAIR}
        member={{ title: `Add ${name} to your connections.`, text: "Your account keeps the whole blended chart, with every planet and what it says about the two of you.", href: "/maps", button: "Open Connections" }}
        title="There’s more to the two of you." intro="These come from the full chart for you as a pair. You can read the rest in an account."
        cards={[
          ...(moon ? [{ key: "moon", art: <Planet name="Moon" />, from: `Your composite Moon is in ${SIGN_FULL[moon]}`, title: "What makes you feel close", reads: curly(TOGETHER_MOON[moon][0]), fades: curly(TOGETHER_MOON[moon][1]) }] : []),
          ...(blend.saturn ? [{ key: "saturn", art: <Planet name="Saturn" />, from: "From where Saturn sits in your blended chart", title: "What asks for some work", reads: curly(TOGETHER_SATURN[blend.saturn][0]), fades: curly(TOGETHER_SATURN[blend.saturn][1]) }] : []),
          { key: "venus", art: <Planet name="Venus" />, from: `Your composite Venus is in ${SIGN_FULL[blend.venus]}`, title: "What you enjoy together", reads: "Venus is how the two of you show affection, and what makes an evening together feel good." },
        ]}
        heading={`See the whole chart for you and ${name}.`} button="Open our whole chart"
        inside={["Your blended chart, drawn as a wheel", "What makes you feel close, and what asks for some work", "How your two separate charts affect each other"]} />
    </>
  );
}
