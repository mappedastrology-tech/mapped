/** The part of /vedic-birth-chart that explains the subject. Server-rendered. */
import Link from "next/link";
import { GRAHAS, SHIFT, STARS, VEDIC_ANSWER, VEDIC_QUESTIONS } from "@/lib/calculators/vedicCopy";
import { DASHA_ORDER } from "@/lib/astro/vedic/nakshatra";
import { DASHA_YEARS } from "@/lib/astro/vedic/dasha";
import { Answer, FreeFold, Intro, Steps, Table, Words } from "./GuideParts";
import { Fold, Questions } from "./Fold";
import MoreCharts from "./MoreCharts";

export const VedicIntro = () => (
  <Intro eyebrow="Free Vedic birth chart" title="Make your Vedic birth chart."
    text="Indian astrology reads the same sky with a different zodiac, so your signs will probably change. Enter your birthday, time and city to see your birth star, your Vedic Moon sign and your whole chart."
    get={["You’ll see your birth star, called a nakshatra, and what it says about you.", "You’ll see which of your signs change, and why.", "You’ll see your chart drawn in the South Indian style."]} />
);

export default function VedicGuide() {
  return (
    <>
      <Answer q="What is a Vedic birth chart?" a={VEDIC_ANSWER}>
        <p>You may also hear it called a kundli, a janam kundli or a sidereal chart. The tradition itself is called Jyotish.</p>
      </Answer>

      <section className="calc-panel brass" id="change">
        <h2>Will your sign change?</h2>
        <p>Probably. We checked every birthday from 1960 through 2009, and on {SHIFT.percent}% of those {SHIFT.days.toLocaleString("en-US")} days the Sun was in an earlier sign in the Vedic zodiac than in the Western one. The two zodiacs start about {SHIFT.degrees} degrees apart, and a sign is 30 degrees wide.</p>
        <p>If your birthday falls in roughly the last week of your Western sign, you’re likely to keep it.</p>
      </section>

      <Fold id="stars" tone="lav" title="What are the 27 birth stars?">
        <p>The Moon takes about 27 days to go around the sky, and Indian astrology gives each day’s stretch a name. The star your Moon was in is the most personal part of a Vedic chart.</p>
        <Table stack caption="The 27 nakshatras, their symbols, gods and ruling planets" head={["Birth star", "Symbol", "God", "What it’s said to mean"]}
          rows={Object.entries(STARS).map(([n, [symbol, god, , says]]) => [n, symbol[0].toUpperCase() + symbol.slice(1), god[0].toUpperCase() + god.slice(1), says])} />
      </Fold>

      <Fold id="planets" tone="paper" title="What are the nine planets in a Vedic chart?">
        <p>Vedic astrology counts nine bodies and calls them grahas. Two of them, Rahu and Ketu, are points in the sky, and Western astrology calls them the <Link href="/glossary/north-node">North Node</Link> and the <Link href="/glossary/south-node">South Node</Link>.</p>
        <Table caption="The nine grahas, their Indian names and the years each one rules" head={["Planet", "Indian name", "What it stands for", "Years it rules"]} stack
          rows={DASHA_ORDER.map((g) => [g, GRAHAS[g][0], GRAHAS[g][1], `${DASHA_YEARS[g]} years`])} />
        <p>Added together, those years come to 120. Everyone goes through the planets in this order, and your birth star decides which one you start with.</p>
      </Fold>

      <Steps title="How do you read a Vedic chart?" lead="A South Indian chart is a square with twelve boxes around the edge. Here’s where to look first."
        steps={[
          ["Find the rising sign", "The box marked Rising is your first house. In India it’s called the lagna. Count clockwise from it to find the other houses."],
          ["Find the Moon", "Its box is your rashi, the sign you’d give if someone in India asked. Many Vedic horoscopes are written for this sign."],
          ["Look up your birth star", "It narrows your Moon sign down further, because each sign holds two and a quarter birth stars."],
          ["See where the planets gather", "Several planets in one box means that part of life is a busy one for you."],
          ["Check which planet’s years you’re in", "Vedic astrologers use these periods to say what this part of your life is about."],
        ]} />

      <Fold id="compare" tone="brass" title="How is it different from a Western chart?">
        <Table stack caption="Vedic and Western birth charts compared" head={["", "Vedic chart", "Western chart"]} rows={[
          ["The zodiac", "Lined up with the stars", "Lined up with the seasons"],
          ["The sign people ask about", "Your Moon sign", "Your Sun sign"],
          ["The shape", "A square", "A wheel"],
          ["Houses", "One whole sign each", "Usually different sizes"],
          ["Timing", "Planet periods that last for years", "Where the planets are today"],
          ["Uranus, Neptune, Pluto", "Not used", "Used"],
        ]} />
        <p>Our glossary explains <Link href="/glossary/tropical-and-sidereal-zodiac">why there are two zodiacs</Link>.</p>
      </Fold>

      <FreeFold here={["Your birth star and what it’s said to mean", "Your Vedic Moon sign, Sun sign and rising sign", "Your chart, with all nine planets"]}
        account={["Your planet periods, with their dates", "Your navamsa, the second chart used for marriage", "The birth star of every planet", "Your Western chart, with a switch between the two"]} />

      <Fold id="how" tone="lav" title="How does Mapped work out your Vedic chart?">
        <p>Mapped finds where each planet was at your exact moment of birth. Then it subtracts the distance between the two zodiacs on that day, called the ayanamsa. It uses the Lahiri ayanamsa, the one India’s official calendar uses, with one whole sign for each house.</p>
        <p>In a free account you can also choose the Krishnamurti or the Raman ayanamsa.</p>
      </Fold>

      <Questions list={VEDIC_QUESTIONS} />
      <Words text="These pages in our glossary go a little further." list={[["vedic-astrology", "Vedic astrology"], ["tropical-and-sidereal-zodiac", "The two zodiacs"], ["whole-sign-houses", "Whole sign houses"], ["moon-sign", "Moon sign"], ["rising-sign", "Rising sign"], ["north-node", "North Node"]]} />
      <MoreCharts here="/vedic-birth-chart" />
    </>
  );
}
