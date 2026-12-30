/** What someone sees after /vedic-birth-chart has drawn their chart. */
import { countWord } from "./countWord";
import { formatZodiacDate } from "@/lib/chineseZodiacGuide";
import { SIGN_COPY, type Sign } from "@/lib/calculators/bigThreeCopy";
import type { VedicResult as Chart } from "@/lib/calculators/vedic";
import { GRAHAS, STARS } from "@/lib/calculators/vedicCopy";
import { SIGN_FULL } from "@/lib/knowledge";
import type { Visit } from "./ChartTool";
import { Table } from "./GuideParts";
import { Planet, an } from "./pictures";
import ResultEnd from "./ResultEnd";
import VedicSquare from "./VedicSquare";

const the = (planet: string) => (planet === "Sun" || planet === "Moon" ? `the ${planet}` : planet);

export default function VedicResult({ chart, visit }: { chart: Chart; visit: Visit }) {
  const { stars, moonSigns, bodies, rising, period } = chart, star = STARS[stars[0]];
  const moon = moonSigns.map((s) => SIGN_FULL[s]), sun = bodies.find((b) => b.name === "Sun")!, moved = bodies.filter((b) => b.sign !== b.western).length;
  return (
    <>
      <section className="calc-panel night calc-big" id="result" tabIndex={-1}>
        <p className="mh-eb">Your birth star</p>
        <h2>{stars.join(" or ")}</h2>
        {stars.length === 1 ? <>
          <p className="calc-line">{star[3]}</p>
          <p>The Moon was in {stars[0]} when you were born. Its symbol is {star[0]}, its god is {star[1]}, and its ruling planet is {star[2]}.</p>
        </> : <p className="calc-unsure">The Moon crossed from one birth star into the next on the day you were born, so yours depends on your birth time. You’ll find both in the list further down this page.</p>}
        {visit.clockNote && <p className="calc-unsure">{visit.clockNote}</p>}
      </section>

      <div className="calc-two">
        <section className="calc-panel brass" id="rashi">
          <p className="mh-eb">Your Vedic Moon sign</p>
          <h2>{moon.join(" or ")}</h2>
          {moon.length === 1 ? <p>{SIGN_COPY[moon[0] as Sign].moon}</p> : <p>The Moon changed signs that day, so your birth time decides which one is yours.</p>}
          <p className="calc-term">This is the sign people in India usually mean when they ask for yours. It’s called your rashi.</p>
        </section>
        <section className="calc-panel lav" id="shift">
          <p className="mh-eb">Your Vedic Sun sign</p>
          <h2>{SIGN_FULL[sun.sign]}</h2>
          <p>{sun.sign === sun.western ? `You’re ${an(SIGN_FULL[sun.sign])} in both zodiacs, which happens to about one person in five.` : `In a Western chart you’re ${an(SIGN_FULL[sun.western])}. The Vedic zodiac starts about 24 degrees later, so your Sun lands one sign earlier.`}</p>
          <p className="calc-term">{countWord(moved)} of your nine planets {moved === 1 ? "is" : "are"} in a different sign from the one in your Western chart.</p>
        </section>
      </div>

      <section className="calc-panel paper calc-vedic" id="chart">
        <VedicSquare bodies={bodies} rising={rising} />
        <div>
          <h2>Your whole Vedic chart</h2>
          <p>Each box is a sign, and the signs always stay in the same boxes. {rising ? `The one marked Rising is ${SIGN_FULL[rising]}, the sign that was coming up over the horizon when you were born.` : "Your rising sign needs a birth time, so we left it out."}</p>
          <details className="calc-more-in">
            <summary><h3>See every planet</h3></summary>
            <Table caption="Your nine Vedic planets" head={["Planet", "Vedic sign", "Western sign", "What it stands for"]} stack
              rows={bodies.map((b) => [b.name, b.name === "Moon" ? moon.join(" or ") : SIGN_FULL[b.sign], SIGN_FULL[b.western], GRAHAS[b.name][1]])} />
          </details>
        </div>
      </section>

      <ResultEnd visit={visit} from="vedic-birth-chart"
        member={{ title: "You can switch your chart to Vedic.", text: "Edit your birth details and choose Vedic, and your account shows this chart with its planet periods.", href: "/chart/new", button: "Edit my chart" }}
        title="Your chart also has a timeline." intro="Vedic astrology gives each stretch of your life to one planet. You can see yours in a free account."
        cards={[
          ...(period ? [{ key: "now", art: <Planet name={period.lord} />, from: `Since ${formatZodiacDate(period.start)}`, title: `You’re in your ${period.lord} years`, reads: `This part of your life belongs to ${the(period.lord)}, which stands for ${GRAHAS[period.lord][1][0].toLowerCase()}${GRAHAS[period.lord][1].slice(1)}.`, fades: "The years are split again into nine shorter periods, and the one you’re in right now began" }] : []),
          { key: "next", from: period ? "The planet periods after this one" : "Your planet periods", title: period ? "What comes next" : "Which planet has this part of your life", reads: period ? "Your account lists the next six shorter periods with their dates." : "The dates come from the exact place of your Moon, so they need your birth time." },
          { key: "ninth", art: <Planet name="Venus" />, from: "Your second Vedic chart", title: "The chart for marriage", reads: "Vedic astrologers draw a second chart, called the navamsa, by cutting each sign into nine.", fades: "They read it for marriage and for the later part of your life" },
        ]}
        heading="See your whole Vedic chart for free." button="Open my Vedic chart"
        inside={["Your planet periods, with dates", "Your navamsa chart", "The birth star of every planet", "Your Western chart too, whenever you want to switch"]}
        fine="We’ll fill in the birthday, time and city you just gave. Choose Vedic when it asks which zodiac to use. Accounts are for people 18 and over." />
    </>
  );
}
