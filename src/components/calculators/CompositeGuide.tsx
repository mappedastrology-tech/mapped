/** The part of /composite-chart that explains the subject. Server-rendered. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { SignKey } from "@/lib/astro/person/signs";
import { TOGETHER_SUN, TOGETHER_TITLE } from "@/lib/astro/person/together";
import { COMPOSITE_ANSWER, COMPOSITE_QUESTIONS } from "@/lib/calculators/compositeCopy";
import { SIGN_FULL } from "@/lib/knowledge";
import { Answer, FreeFold, Intro, Steps, Table, Words } from "./GuideParts";
import { Fold, Questions } from "./Fold";
import MoreCharts from "./MoreCharts";
import { curly } from "./pictures";

export const CompositeIntro = () => (
  <Intro eyebrow="Free composite chart" title="Make one chart for the two of you."
    text="A composite chart blends two birthdays into one, and describes the relationship you make together. Enter both birthdays to see what yours is about."
    get={["You’ll see your composite Sun and what brings you together.", "You’ll read how other people see the two of you.", "It works for couples, friends and family."]} />
);

export default function CompositeGuide() {
  return (
    <>
      <Answer q="What is a composite chart?" a={COMPOSITE_ANSWER}>
        <p>Think of a couple you know who are each quiet on their own and loud together. A composite chart is astrology’s way of describing that third thing.</p>
      </Answer>

      <section className="calc-panel lav" id="halfway">
        <h2>How two birthdays become one chart</h2>
        <p>Say one person has the Sun in the middle of Cancer and the other has it in the middle of Scorpio. The point halfway between them is the middle of Virgo, so the composite Sun is in Virgo.</p>
        <p>Neither of them is a Virgo. Together, though, they may turn into the friends who show up with a meal and fix the shelf, because a Virgo Sun makes a relationship helpful and down to earth.</p>
        <p>There are always two halfway points in a circle, one on each side. Mapped uses the nearer one.</p>
      </section>

      <Fold id="signs" tone="paper" title="What does your composite Sun sign mean?">
        <div className="calc-types four signs">
          {(Object.keys(TOGETHER_SUN) as SignKey[]).map((s) => (
            <article key={s}>
              <img src={`/images/learn/zodiac-${SIGN_FULL[s].toLowerCase()}.webp`} alt="" width={92} height={92} loading="lazy" />
              <div><h3>{SIGN_FULL[s]}</h3><p className="calc-share">{TOGETHER_TITLE[s]}</p><p>{curly(TOGETHER_SUN[s][0])}</p></div>
            </article>
          ))}
        </div>
      </Fold>

      <Fold id="compare" tone="brass" title="How is it different from a synastry chart?">
        <Table stack caption="Synastry and composite charts compared" head={["", "Synastry chart", "Composite chart"]} rows={[
          ["What it is", "Two charts, side by side", "One chart, made from both"],
          ["What it answers", "How do we affect each other?", "What are we like together?"],
          ["Good for", "Someone you’re getting to know", "Someone who’s already part of your life"],
          ["Birth times", "Helpful for each person’s Moon", "Both needed for the rising sign and houses"],
        ]} />
        <p>You can make both here. Our <Link href="/compatibility-chart">compatibility chart</Link> is the synastry one.</p>
      </Fold>

      <Steps title="How do you read a composite chart?" lead="Read it the way you’d read a birth chart, and put “we” where you would say “I.”"
        steps={[
          ["Read the Sun", "Its sign is what brings you together and what the relationship is for. A composite Sun in Gemini lives on conversation."],
          ["Read the Moon", "Its sign is what makes you both feel safe. A composite Moon in Taurus wants a calm evening and the same table at the same restaurant."],
          ["Read the rising sign", "It’s how your friends would describe you as a pair."],
          ["Find Saturn", "The part of life it sits in is where you’ll need to be patient with each other, and where trust gets built."],
          ["Look at the fullest house", "If several planets sit in one part of the chart, that’s where most of your time together goes."],
        ]} />

      <FreeFold here={["Your composite Sun sign, and what brings you together", "Your composite rising sign, and how people see you"]} title="In an account"
        account={["The whole blended chart, drawn as a wheel", "Your composite Moon, and what makes you feel close", "Your synastry, planet by planet", "One other person saved next to your own chart"]}
        note="New accounts start with seven days of Mapped+ for free, and you don’t need a card. The composite chart is listed as part of Mapped+." />

      <Fold id="how" tone="lav" title="How does Mapped blend two charts?">
        <p>Mapped works out both birth charts, then finds the nearer halfway point for the Sun, the Moon and each planet. For the houses, it starts from the halfway point between the highest points of your two charts and builds the rest of the wheel around it, so the twelve houses stay in order.</p>
        <p>A composite chart isn’t a picture of the real sky, because the planets were never all in those places at once. Astrologers have used it since the 1970s as a way to talk about a relationship.</p>
      </Fold>

      <Questions list={COMPOSITE_QUESTIONS} />
      <Words text="Each of these has a short page in our glossary." list={[["composite-chart", "Composite chart"], ["synastry", "Synastry"], ["compatibility", "Compatibility"], ["midheaven", "Midheaven"], ["houses", "Houses"], ["rising-sign", "Rising sign"]]} />
      <MoreCharts here="/composite-chart" />
    </>
  );
}
