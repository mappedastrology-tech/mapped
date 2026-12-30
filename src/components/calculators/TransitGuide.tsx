/** The part of /transit-chart that explains the subject. Server-rendered. */
import Link from "next/link";
import { HOW_LONG, TOUCH_CHECK, TRANSIT_ANSWER, TRANSIT_QUESTIONS } from "@/lib/calculators/transitCopy";
import { Answer, FreeFold, Intro, Steps, Table, Words } from "./GuideParts";
import { Fold, Questions } from "./Fold";
import MoreCharts from "./MoreCharts";

export const TransitIntro = () => (
  <Intro eyebrow="Free transit chart" title="See your chart today."
    text="The planets keep moving after you’re born, and every day some of them line up with your birth chart. Enter your birth details to see what’s touching yours today, and how long it lasts."
    get={["You’ll see the strongest thing happening in your chart right now.", "You’ll read what it may feel like, with one thing to try.", "You’ll see when it began and when it ends."]} />
);

export default function TransitGuide() {
  return (
    <>
      <Answer q="What is a transit chart?" a={TRANSIT_ANSWER}>
        <p>Say Saturn is in the same part of the sky today as the Sun was when you were born. That’s a Saturn transit to your Sun, and it may be a stretch when you feel you have a lot to carry.</p>
      </Answer>

      <section className="calc-panel lav" id="many">
        <h2>How many transits do you have at once?</h2>
        <p>More than you’d guess. For made-up birthdays on random days in 2026, Mapped found about {TOUCH_CHECK.average} on an average day, and around {TOUCH_CHECK.slow} of those came from slow planets that stay for months.</p>
        <p>That’s why this page puts the strongest one first. If you read all of them with equal weight, every day sounds important.</p>
      </section>

      <Fold id="long" tone="brass" title="How long does each transit last?">
        <Table stack caption="How long each planet’s transits last and what they’re about" head={["Planet", "Usually lasts", "What it’s about"]} rows={HOW_LONG.map((x) => [...x])} />
        <p>When a planet <Link href="/glossary/retrograde">goes retrograde</Link>, it looks like it’s moving backward. It can cross the same spot in your chart three times, so that transit lasts much longer.</p>
      </Fold>

      <Steps title="How do you read your transits?" lead="Every transit has three parts: a planet in the sky, a planet in your chart and the angle between them."
        steps={[
          ["Look at the planet in the sky", "It says what kind of thing is going on. Mars brings energy, and Saturn asks for effort."],
          ["Look at the planet in your chart", "It says which part of you is being touched. Your Moon is your feelings, and your Mercury is how you talk."],
          ["Look at the angle", "A trine or a sextile tends to feel easy. A square or an opposition asks you to adjust."],
          ["Check the dates", "If it ends on Friday, wait it out. If it lasts until next year, think about what it’s asking for."],
          ["Compare it with your real life", "Keep what fits and leave the rest. A transit is a prompt to notice something."],
        ]} />

      <Fold id="big" tone="paper" title="Which transits does everyone get?">
        <p>A few come at about the same age for everybody, because each planet takes a fixed time to go around the Sun.</p>
        <Table stack caption="Transits that come at set ages" head={["Age", "What happens", "What people say about it"]} rows={[
          ["Every 12 years", "Jupiter returns", "A hopeful year with new plans"],
          ["About 29", <Link key="s" href="/glossary/saturn-return">Saturn returns</Link>, "You find out what being an adult means to you"],
          ["About 40", "Uranus reaches the far side of your chart", "You want more freedom, and you may change course"],
          ["About 50", <Link key="c" href="/glossary/chiron">Chiron returns</Link>, "You make peace with something old"],
          ["About 58", "Saturn returns again", "You decide what the next part of life is for"],
        ]} />
      </Fold>

      <FreeFold here={["The strongest transit in your chart today", "One more, from the easier or the harder side", "When each one began and when it ends"]} title="In an account"
        account={["Today’s list for your chart, every time you open it", "Your transits compared with your birth chart", "The Moon’s phase and sign each day", "A daily horoscope written from your own chart, with Mapped+"]}
        note="New accounts start with seven days of Mapped+ for free, and you don’t need a card. After that, the full list of transits is listed as part of Mapped+." />

      <Fold id="how" tone="lav" title="How does Mapped choose what to show?">
        <p>Mapped works out where each planet is today and measures its angle to every planet in your birth chart. It leaves out angles that are too wide to count, and it leaves out the Moon in the sky, because it touches everything in your chart every month.</p>
        <p>Then it puts the rest in order. Slow planets, close angles and touches to your Sun and Moon go near the top.</p>
      </Fold>

      <Questions list={TRANSIT_QUESTIONS} />
      <Words text="These are the words you’ll see most when you read about transits." list={[["transits", "Transits"], ["retrograde", "Retrograde"], ["mercury-retrograde", "Mercury retrograde"], ["saturn-return", "Saturn return"], ["aspects", "Aspects"], ["eclipse", "Eclipse"], ["void-of-course-moon", "Void of course Moon"]]} />
      <MoreCharts here="/transit-chart" />
    </>
  );
}
