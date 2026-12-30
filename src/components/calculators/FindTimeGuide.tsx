/** The part of /find-birth-time that explains the subject. Server-rendered. */
import Link from "next/link";
import { FIND_TIME_ANSWER, FIND_TIME_QUESTIONS, RISING_MINUTES, WHERE } from "@/lib/calculators/findTimeCopy";
import { SIGN_COPY, type Sign } from "@/lib/calculators/bigThreeCopy";
import { lengthWord } from "@/lib/calculators/birthTime";
import { Answer, FreeFold, Intro, Table, Words } from "./GuideParts";
import { Fold, Questions } from "./Fold";
import MoreCharts from "./MoreCharts";
import { cap } from "./pictures";

export const FindTimeIntro = () => (
  <Intro eyebrow="Free birth time finder" title="Find your birth time."
    text="If nobody wrote down when you were born, you can still get close. Enter your birthday and city to see which sign was rising at each hour of that day, and which hours sound like you."
    get={["You’ll see every possible rising sign, with the hours it was up.", "You’ll read how people tend to meet each one.", "You’ll get a list of places where the real time may be written down."]} />
);

export default function FindTimeGuide() {
  return (
    <>
      <Answer q="How do you find your birth time?" a={FIND_TIME_ANSWER} />

      <section className="calc-panel brass" id="where">
        <h2>Where to look for the real time first</h2>
        <ul className="calc-planets calc-plain">{WHERE.map(([t, x]) => <li key={t}><div><h3>{t}</h3><p>{x}</p></div></li>)}</ul>
      </section>

      <Fold id="signs" tone="lav" title="How long does each rising sign last?">
        <p>All twelve signs come up every day, and they don’t get equal turns. In Chicago, Leo takes more than twice as long to rise as Aries, so more people there have Leo rising. South of the equator it’s the other way around.</p>
        <Table stack caption="How long each sign rises in Chicago, and how people meet it" head={["Rising sign", "Time it takes", "How people meet you"]}
          rows={Object.entries(RISING_MINUTES).map(([s, m]) => [s, `About ${lengthWord(m / 60)}`, `${cap(SIGN_COPY[s as Sign].meet)}.`])} />
      </Fold>

      <Fold id="rectify" tone="night" title="What is birth time rectification?">
        <p>Rectification means working backward. An astrologer takes what’s certain, which is the sky on the day you were born, and compares it with what you know about yourself.</p>
        <p>It can narrow a whole day down to an hour or two. It can’t find the minute, and anyone who promises you one is guessing. If you ever come across the real time, use that instead.</p>
      </Fold>

      <Fold id="without" tone="paper" title="What can you read without a birth time?">
        <Table stack caption="What works in a birth chart without a birth time" head={["Part of your chart", "Without a time", "Why"]} rows={[
          ["Sun sign", "Yes, except on about one day a month", "The Sun changes signs once a month"],
          ["Moon sign", "Yes, on a little more than half of days", "The Moon changes signs every two and a half days"],
          ["Other planets", "Yes, nearly always", "They take weeks or years to change signs"],
          ["Rising sign and houses", "No", "They change about every two hours"],
          [<Link key="p" href="/astrocartography">Places map</Link>, "No", "The lines move 17 miles a minute"],
        ]} />
        <p>Our <Link href="/birth-chart">free birth chart</Link> works without a time. It shows you both signs for any planet that changed that day.</p>
      </Fold>

      <FreeFold here={["Every rising sign of your birth day, with its hours", "How people tend to meet each one", "Only the hours you remember, if you know roughly when"]} title="With Mapped+"
        account={["The next questions, which narrow the hours down", "A warning when your answers don’t fit the sky", "Your chart redrawn around the time you accept"]}
        note="Every new account starts with seven days of Mapped+ for free, and you don’t need a card." />

      <Fold id="how" tone="brass" title="How does Mapped work out the hours?">
        <p>Mapped goes through the day you were born one minute at a time. For each minute it works out which sign was on the eastern horizon in your birth city, using the clock that city kept that day, daylight saving included.</p>
        <p>That part is plain geometry, and any astronomy program would agree with it. Deciding which sign sounds like you is a matter of judgment, and it’s yours to make.</p>
      </Fold>

      <Questions list={FIND_TIME_QUESTIONS} />
      <Words text="These pages explain what a birth time gives you." list={[["birth-time", "Birth time"], ["rising-sign", "Rising sign"], ["houses", "Houses"], ["midheaven", "Midheaven"], ["born-on-the-cusp", "Born on the cusp"], ["ruling-planet", "Ruling planet"]]} />
      <MoreCharts here="/find-birth-time" />
    </>
  );
}
