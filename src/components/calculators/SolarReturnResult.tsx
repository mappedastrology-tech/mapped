/** What someone sees after /solar-return has found their birthday year. */
import type { SignKey } from "@/lib/astro/person/signs";
import { YEAR_JUPITER, YEAR_MOON, YEAR_RISING, YEAR_SATURN, YEAR_SUN, YEAR_TITLE } from "@/lib/astro/person/year";
import { yourAdvice, yourYear } from "@/lib/astro/person/forYou";
import type { YearChart } from "@/lib/calculators/birthdayYear";
import { ORDINAL } from "@/lib/chartWheel/words";
import { SIGN_FULL } from "@/lib/knowledge";
import type { Born, Visit } from "./ChartTool";
import { Planet, curly } from "./pictures";
import ResultEnd from "./ResultEnd";

/** "July 4, 2026 at 2:02 AM", on the clock of the city they were born in. */
const when = (iso: string, timeZone: string, time = true) => {
  const d = new Date(iso), day = d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone });
  return time ? `${day} at ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone })}` : day;
};
/** Zones the browser can't name, like local mean time, are shown in universal time. */
const zoneOf = (tz: string) => { try { new Date().toLocaleString("en-US", { timeZone: tz }); return tz; } catch { return "UTC"; } };

export default function SolarReturnResult({ now, next, born, visit }: { now: YearChart; next: YearChart; born: Born; visit: Visit }) {
  const zone = zoneOf(born.timezone), rising = now.rising as SignKey, moon = now.moon as SignKey, place = zone === "UTC" ? "universal time" : `${born.city} time`;
  return (
    <>
      <section className="calc-panel night calc-big" id="result" tabIndex={-1}>
        <p className="mh-eb">From {when(now.at, zone, false)} to {when(next.at, zone, false)}</p>
        <h2>{YEAR_TITLE[rising]}</h2>
        <p className="calc-line">{curly(yourYear(YEAR_RISING[rising][0]))}</p>
        <p>The Sun came back to its birth spot on {when(now.at, zone)}, {place}. {SIGN_FULL[rising]} was rising at that moment, and the rising sign sets the mood of a birthday year.</p>
        <p className="calc-try"><b>Something to try:</b> {curly(yourAdvice("Rising", rising))}</p>
        {visit.clockNote && <p className="calc-unsure">{visit.clockNote}</p>}
      </section>

      <div className="calc-two">
        <section className="calc-panel brass" id="sun">
          <p className="mh-eb">Where most of your attention goes</p>
          <h2>{YEAR_SUN[now.sunHouse][0]}</h2>
          <p>{curly(yourYear(YEAR_SUN[now.sunHouse][1]))} {curly(yourAdvice("Sun", now.sunHouse))}</p>
          <p className="calc-term">The Sun is in the {ORDINAL[now.sunHouse]} house of this year’s chart, the part of life it lights up until your next birthday.</p>
        </section>
        <section className="calc-panel lav" id="next">
          <p className="mh-eb">Your next birthday year</p>
          <h2>{YEAR_TITLE[next.rising as SignKey]}</h2>
          <p>It starts on {when(next.at, zone)}, {place}, with {SIGN_FULL[next.rising]} rising and most of your attention on {YEAR_SUN[next.sunHouse][0].toLowerCase()}.</p>
        </section>
      </div>

      <ResultEnd visit={visit} from="solar-return"
        member={{ title: "Your birthday year is in your account.", text: "Open your own page in Connections to see the whole chart, and step back to earlier years.", href: "/maps", button: "Open my birthday year" }}
        title="Your year has more to it." intro="These come from the rest of your birthday chart. You can read them in a free account."
        cards={[
          { key: "moon", art: <Planet name="Moon" />, from: `Your year’s Moon is in ${SIGN_FULL[moon]}`, title: "How the year may feel", reads: curly(yourYear(YEAR_MOON[moon][0])), fades: curly(yourAdvice("Moon", moon)) },
          { key: "jupiter", art: <Planet name="Jupiter" />, from: `Jupiter is in the ${ORDINAL[now.jupiterHouse]} house`, title: `What may go well: ${YEAR_JUPITER[now.jupiterHouse][0].toLowerCase()}`, reads: curly(yourYear(YEAR_JUPITER[now.jupiterHouse][1])), fades: curly(yourAdvice("Jupiter", now.jupiterHouse)) },
          { key: "saturn", art: <Planet name="Saturn" />, from: `Saturn is in the ${ORDINAL[now.saturnHouse]} house`, title: `What may take effort: ${YEAR_SATURN[now.saturnHouse][0].toLowerCase()}`, reads: curly(yourYear(YEAR_SATURN[now.saturnHouse][1])), fades: curly(yourAdvice("Saturn", now.saturnHouse)) },
        ]}
        heading="Read your whole year for free." button="Read my whole year"
        inside={["How the year may feel, what may go well and what may take effort", "Any other birthday year, past or future", "Which planets are touching your birth chart today"]} />
    </>
  );
}
