/** The part of /compatibility-chart that explains the subject. Server-rendered. */
import Link from "next/link";
import { COMPATIBILITY_ANSWER, COMPATIBILITY_QUESTIONS, FIRST_LOOKS, PAIR_CHECK } from "@/lib/calculators/compatibilityCopy";
import { Answer, FreeFold, Intro, Steps, Table, Words } from "./GuideParts";
import { Fold, Questions } from "./Fold";
import MoreCharts from "./MoreCharts";

export const CompatibilityIntro = () => (
  <Intro eyebrow="Free compatibility chart" title="Compare your birth charts."
    text="Enter your birthday and someone else’s to see where the two of you get along easily and where you need patience. It works for a partner, a friend or anyone in your family."
    get={["You’ll see how your two charts get along overall.", "You’ll read what comes easily to you, and what takes patience.", "Their birthday stays on your device, and nobody is told."]} />
);

export default function CompatibilityGuide() {
  return (
    <>
      <Answer q="What is a compatibility chart?" a={COMPATIBILITY_ANSWER}>
        <p>A link between two planets can be easy or hard. Easy links are things you hardly notice, because they go well. Hard links are where you keep having the same small argument, and they’re often what you learn the most from.</p>
      </Answer>

      <section className="calc-panel brass" id="signs">
        <h2>Do your Sun signs have to match?</h2>
        <p>They matter much less than most people think. We compared {PAIR_CHECK.pairs.toLocaleString("en-US")} made-up pairs of birthdays, using the score Mapped gives two charts, which runs from 10 to 98.</p>
        <Table caption="Average compatibility score by Sun sign" head={["Their Sun signs", "Average score"]} rows={[["Share an element, like Aries and Leo", PAIR_CHECK.same], ["Don’t share one, like Aries and Cancer", PAIR_CHECK.other]]} />
        <p>That’s a difference of {PAIR_CHECK.same - PAIR_CHECK.other} points. The average pair had {PAIR_CHECK.links} links between their planets, and the Sun is only one of them.</p>
      </section>

      <Fold id="first" tone="lav" title="What do astrologers look at first?">
        <p>These six pairs come up most. Read each one in both directions, because your Venus on their Mars is a different link from their Venus on your Mars.</p>
        <Table stack caption="The planet pairs that matter most in a compatibility chart" head={["The pair", "What it’s about", "Good to know"]} rows={FIRST_LOOKS.map((x) => [...x])} />
      </Fold>

      <Steps title="How do you read a compatibility chart?" lead="You can do this with the result at the top of the page, or with any two charts."
        steps={[
          ["Start with the overall picture", "See whether more of your links are easy or hard. An even mix is the most common answer, so don’t read it as a bad sign."],
          ["Look at your Moons", "The Moon is what each of you needs to feel okay. If your Moons get along, bad days are easier to share."],
          ["Look at the Sun and the Moon together", "When one person’s Sun lines up with the other’s Moon, one of you tends to feel understood without explaining much."],
          ["Find the hardest link", "It usually describes an argument you’ve already had. Knowing its subject makes it easier to talk about on a calm day."],
          ["Leave the slow planets for last", "Uranus, Neptune and Pluto barely move in a year, so you share those links with everyone their age."],
        ]} />

      <Fold id="angles" tone="paper" title="What do the angles between planets mean?">
        <Table stack caption="The five angles used in a compatibility chart" head={["Angle", "How far apart", "How it feels"]} rows={[
          [<Link key="c" href="/glossary/conjunction">Conjunction</Link>, "In the same spot", "The two planets act as one, so you both notice it."],
          [<Link key="t" href="/glossary/trine">Trine</Link>, "A third of the circle", "It’s the easiest angle, and you may take it for granted."],
          ["Sextile", "A sixth of the circle", "It helps when you both put in a little effort."],
          [<Link key="s" href="/glossary/square">Square</Link>, "A quarter of the circle", "It’s tense, and it asks both of you to adjust."],
          [<Link key="o" href="/glossary/opposition">Opposition</Link>, "Straight across", "It can feel like a tug of war until you find the middle."],
        ]} />
      </Fold>

      <FreeFold here={["How your two charts get along overall", "The link that comes most easily to you", "The link that needs the most patience"]}
        account={["One other person saved next to your own chart", "Every link between your two charts, in full sentences", "Your own birth chart, in the Western or Vedic zodiac"]}
        note="A free account and Mapped+ each hold one other person. The Complete plan holds as many people as you like." />

      <Fold id="how" tone="brass" title="How does Mapped compare two charts?">
        <p>Mapped works out both birth charts first, using the time zone each city had on that day. Then it measures the angle between every planet in your chart and every planet in theirs, and keeps the ones that are close to exact. The closer the angle, the more it counts.</p>
        <p>The words you get for two charts are a judgment that Mapped makes about those angles. Nobody has shown that astrology can predict how a relationship goes, so use this as something to talk about together.</p>
      </Fold>

      <Questions list={COMPATIBILITY_QUESTIONS} />
      <Words text="These are the words you’ll meet when people talk about comparing charts." list={[["compatibility", "Compatibility"], ["synastry", "Synastry"], ["composite-chart", "Composite chart"], ["aspects", "Aspects"], ["venus-sign", "Venus sign"], ["mars-sign", "Mars sign"], ["moon-sign", "Moon sign"]]} />
      <MoreCharts here="/compatibility-chart" />
    </>
  );
}
