/** What someone sees after /find-birth-time has worked out which signs were rising. */
/* eslint-disable @next/next/no-img-element */
import type { TimeWindow } from "@/lib/birth-time";
import { SIGN_COPY, type Sign } from "@/lib/calculators/bigThreeCopy";
import { clockWord, lengthWord, type RisingSpan } from "@/lib/calculators/birthTime";
import { SIGN_FULL } from "@/lib/knowledge";
import type { Visit } from "./ChartTool";
import { Table } from "./GuideParts";
import { andList } from "./pictures";
import ResultEnd from "./ResultEnd";

const full = (s: string) => SIGN_FULL[s] as Sign;
const end = (h: number) => (h > 23.97 ? "midnight" : clockWord(h));
const BORN: Record<TimeWindow, string> = {
  early_morning: "Born early in the morning", morning: "Born in the morning", midday: "Born around midday", afternoon: "Born in the afternoon",
  early_evening: "Born early in the evening", evening: "Born in the evening", late_night: "Born in the last hour before midnight", overnight: "Born after midnight",
};
const signsOf = (x: RisingSpan[]) => [...new Set(x.map((s) => full(s.sign)))];

export default function FindTimeResult({ all, spans, window, city, visit }: { all: RisingSpan[]; spans: RisingSpan[]; window: TimeWindow | null; city: string; visit: Visit }) {
  const signs = signsOf(spans), w = !!window;
  return (
    <>
      <section className="calc-panel night calc-big" id="result" tabIndex={-1}>
        <p className="mh-eb">{window ? BORN[window] : "Your whole birth day"}, in {city}</p>
        <h2>{!w ? "All twelve signs took a turn rising that day." : signs.length === 1 ? `Your rising sign is most likely ${signs[0]}.` : `Your rising sign is ${andList(signs).replace(" and ", " or ")}.`}</h2>
        <p className="calc-line">{!w ? "Find the one that sounds like you, and you’ve found the part of the day you were probably born in." : signs.length === 1 ? "It was the only one coming up over the horizon in those hours." : "Read how people meet each one, and see which sounds most like you."}</p>
      </section>

      <section className="calc-panel paper" id="spans">
        <h2>{w ? "What was rising in those hours" : "What was rising, hour by hour"}</h2>
        <ul className="calc-planets">
          {spans.filter((s) => w || s.to - s.from > 0.25).map((s) => (
            <li key={`${s.sign}${s.from}`}>
              <img src={`/images/learn/zodiac-${full(s.sign).toLowerCase()}.webp`} alt="" width={54} height={54} loading="lazy" className="calc-animal" />
              <div><h3>{full(s.sign)}</h3><p className="calc-share">{clockWord(s.from)} to {end(s.to)}, about {lengthWord(s.to - s.from)}</p><p>{SIGN_COPY[full(s.sign)].rising}</p></div>
            </li>
          ))}
        </ul>
        {w && <details className="calc-more-in"><summary><h3>See the rest of that day</h3></summary>
          <Table caption="Every rising sign on your birth day" head={["Rising sign", "From", "To"]} rows={all.map((s) => [full(s.sign), clockWord(s.from), end(s.to)])} />
        </details>}
      </section>

      <ResultEnd visit={visit} from="find-birth-time"
        member={{ title: "You can narrow it down in your account.", text: "A few questions about you bring this down to a likely stretch of time, and your chart is redrawn around it. It’s part of Mapped+.", href: "/rectification", button: "Find my birth time" }}
        title="You can narrow it down further." intro="Mapped has a tool that goes on from here. It’s part of Mapped+, and every new account gets seven days of it free, with no card."
        cards={[
          { key: "first", from: "The next question", title: "How do people see you when they first meet you?", reads: "Your rising sign is the first thing people notice, so this answer matters more than any other." },
          { key: "both", from: "Then we compare", title: "Do your answers agree?", reads: "Mapped checks your answer against the real sky on your birth day, and tells you if the two don’t fit together." },
          { key: "save", from: "Then your chart changes", title: "See your houses for the first time", reads: "When you accept a time, your whole chart is redrawn around it, with a rising sign and twelve houses." },
        ]}
        heading="Narrow down your birth time free for seven days." button="Find my birth time"
        inside={["A likely stretch of time, with how wide it is", "Your chart redrawn with a rising sign and houses", "Your birth chart, which stays free after the seven days"]}
        fine="We’ll fill in the birthday and city you just gave. After seven days your account becomes a free one, and nothing is charged. Accounts are for people 18 and over." />
    </>
  );
}
