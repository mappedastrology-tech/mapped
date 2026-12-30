/** What someone sees after /numerology-chart has added up their name. */
/* eslint-disable @next/next/no-img-element */
import { countWord } from "./countWord";
import type { NameChart } from "@/lib/calculators/nameNumbers";
import { EXPRESSION_LINE, PERSONALITY_OPENING, SOUL_OPENING } from "@/lib/calculators/nameNumbersCopy";
import { BIRTHDAY_COPY, LIFE_PATH_COPY } from "@/lib/calculators/numerologyCopy";
import { LIFE_PATH_LINE } from "@/lib/numerologyPage";
import type { Visit } from "./ChartTool";
import { numberArt } from "./LifePathResult";
import { curly } from "./pictures";
import ResultEnd from "./ResultEnd";

const Num = ({ n }: { n: number }) => <img src={numberArt(n)} alt="" width={54} height={54} loading="lazy" />;

export default function NumerologyChartResult({ name, chart, visit }: { name: string; chart: NameChart; visit: Visit }) {
  const { numbers: n, working } = chart;
  return (
    <div className="calc-result">
      <section className="calc-panel night calc-type" id="result" tabIndex={-1}>
        <div className="head">
          <p className="mh-eb">The number in your whole name</p>
          <h2>Your expression number is {n.expression}.</h2>
          <p className="calc-line">{EXPRESSION_LINE[n.expression]}</p>
        </div>
        <figure className="art"><img src={numberArt(n.expression)} alt="" width={260} height={260} /></figure>
        <div className="body">
          <p>This number comes from every letter in <b>{name}</b>. Numerologists read it as your natural talents.</p>
          <p className="calc-try"><b>How we added it:</b> {working.expression}</p>
        </div>
      </section>

      <div className="calc-two">
        <section className="calc-panel brass" id="path">
          <p className="mh-eb">Your life path number</p>
          <h2>{n.lifePath}, {LIFE_PATH_COPY[n.lifePath].name}</h2>
          <p>{curly(LIFE_PATH_LINE[n.lifePath])}</p>
          <p className="calc-term">This one comes from your birthday, and it’s about the direction of your whole life.</p>
        </section>
        <section className="calc-panel lav" id="birthday">
          <p className="mh-eb">Your birthday number</p>
          <h2>{n.birthday}</h2>
          <p>{BIRTHDAY_COPY[n.birthday]}</p>
          <p className="calc-term">This one comes from the day of the month you were born.</p>
        </section>
      </div>

      <ResultEnd visit={visit} from="numerology-chart"
        member={{ title: "Your full numerology is in your account.", text: "Your account has all of your name’s numbers, the ones for this month and today, and the chapters of your life.", href: "/numerology", button: "Open my numerology" }}
        title="Your name holds two more main numbers." intro="These come from the vowels and the consonants in your name. You can read the rest in a free account."
        cards={[
          ...(n.soulUrge ? [{ key: "soul", art: <Num n={n.soulUrge} />, from: `Your soul urge number is ${n.soulUrge}`, title: "What you want most", reads: SOUL_OPENING[n.soulUrge][0], fades: SOUL_OPENING[n.soulUrge][1] }] : []),
          ...(n.personality ? [{ key: "personality", art: <Num n={n.personality} />, from: `Your personality number is ${n.personality}`, title: "How people see you", reads: PERSONALITY_OPENING[n.personality][0], fades: PERSONALITY_OPENING[n.personality][1] }] : []),
          { key: "deeper", from: "From the same letters", title: "What your name is missing", reads: "Each letter carries a number from 1 to 9. The ones your name doesn’t have are read as the lessons that come up again and again." },
        ]}
        heading="Read every number in your name for free." button="Read all my numbers"
        inside={["Your soul urge and personality numbers", `${countWord(chart.more)} deeper numbers from your name`, "Your numbers for this month and today", "Your birth chart and your human design, from the same birthday"]}
        fine="We’ll fill in the birthday you just gave. We never saw your name, so you’ll type it again inside. Accounts are for people 18 and over." />
    </div>
  );
}
