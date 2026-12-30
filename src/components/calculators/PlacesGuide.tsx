/** The part of /astrocartography that explains the subject. Server-rendered. */
import Link from "next/link";
import { ANGLE_IS, PLACE_LINES, type PlaceAngle } from "@/lib/astro/places/meanings";
import { PLACE_PLANETS } from "@/lib/astro/places/places";
import { PLACES_ANSWER, PLACES_QUESTIONS } from "@/lib/calculators/placesCopy";
import { Answer, FreeFold, Intro, Steps, Table, Words } from "./GuideParts";
import { Fold, Questions } from "./Fold";
import MoreCharts from "./MoreCharts";
import { cap, curly } from "./pictures";

export const PlacesIntro = () => (
  <Intro eyebrow="Astrocartography calculator" title="Find your places on the map."
    text="At the minute you were born, each planet was passing right over some part of the world. Enter your birth details to see where your Sun, Venus and Jupiter lines run, and which cities they pass."
    get={["You’ll see three of your lines on a globe you can turn.", "You’ll read what each one may bring out in you, and near which city.", "You’ll see the line closest to where you were born."]} />
);

const ANGLE_WORDS: Record<PlaceAngle, [name: string, where: string]> = {
  ASC: ["Rising line", "The planet was coming up over the horizon"], DSC: ["Setting line", "The planet was going down"],
  MC: ["Overhead line", "The planet was at its highest point"], IC: ["Underfoot line", "The planet was on the far side of the Earth, right below"],
};
const ABOUT: Record<PlaceAngle, string> = { ASC: "How you feel and how people first see you", DSC: "Partners, friends and anyone you deal with one to one", MC: "Work, and what you’re known for", IC: "Home, family and rest" };

export default function PlacesGuide() {
  return (
    <>
      <Answer q="What is astrocartography?" a={PLACES_ANSWER}>
        <p>It explains nothing about a city itself. It’s about you there, which is why two friends can come back from the same trip with completely different stories.</p>
      </Answer>

      <section className="calc-panel brass" id="four">
        <h2>Each planet has four lines</h2>
        <p>Mapped draws them for ten planets and the North Node, so a whole map has 44 lines. The four kinds touch four parts of your life.</p>
        <Table stack caption="The four kinds of astrocartography line" head={["Line", "Where the planet was", "What it touches"]} rows={(Object.keys(ANGLE_IS) as PlaceAngle[]).map((a) => [`${ANGLE_WORDS[a][0]} (${a})`, ANGLE_WORDS[a][1], ABOUT[a]])} />
      </section>

      <Fold id="planets" tone="lav" title="What does each planet’s line mean?">
        <Table stack caption="What each planet’s astrocartography lines mean" head={["Planet", "What it stands for", "On a trip", "If you live there"]}
          rows={PLACE_PLANETS.map((p) => [p, `${cap(curly(PLACE_LINES[p].is.replace(/^.*? stands for /, "")))}.`, curly(PLACE_LINES[p].trip), curly(PLACE_LINES[p].live)])} />
      </Fold>

      <Steps title="How do you use an astrocartography map?" lead="Start with a question you really have, because 44 lines at once are hard to read."
        steps={[
          ["Decide what you’re looking for", "Love, rest, work and a fresh start each belong to different lines."],
          ["Find the planet for it", "Venus is love and pleasure, the Moon is comfort, the Sun is confidence and Jupiter is luck and growth."],
          ["Look at the four lines", "For love, look where Venus was setting. For a home, look where the Moon was underfoot."],
          ["See which cities are close", "Within 150 miles is strong. Past 700 miles, forget about it."],
          ["Compare it with places you know", "Look up a city you loved and one you couldn’t wait to leave. It’s the best way to tell whether this works for you."],
        ]} />

      <Fold id="time" tone="paper" title="How exact does your birth time have to be?">
        <p>More exact than for almost any other chart. The Earth makes a full turn in a day, so your lines slide west as the minutes pass.</p>
        <Table caption="How far astrocartography lines move when the birth time is off" head={["If your time is off by", "Your lines move about"]} rows={[["1 minute", "17 miles"], ["4 minutes", "69 miles"], ["15 minutes", "260 miles"], ["1 hour", "1,040 miles"]]} />
        <p>Those distances are for the equator, and they get shorter toward the poles. If your time was rounded to the hour, trust the general area more than the exact city. You can also <Link href="/find-birth-time">look for a better birth time</Link>.</p>
      </Fold>

      <FreeFold here={["Your Sun, Venus and Jupiter lines, and the city each one runs closest to", "What each of them may bring out in you", "The line closest to your birthplace"]} title="With Mapped+"
        account={["All 44 lines on the globe", "Cities for love, home, work, purpose, adventure and change", "A reading for any city you type in", "The places you’ve lived, compared with your lines"]}
        note="Every new account starts with seven days of Mapped+ for free, and you don’t need a card. After that Mapped+ is $11.11 a month." />

      <Fold id="how" tone="brass" title="How does Mapped draw your lines?">
        <p>Mapped finds where each planet was at your exact minute of birth, then works out every spot on Earth where it was rising, setting, overhead or underfoot. It joins those spots into lines and measures the distance to the major cities it lists.</p>
        <p>No study has shown that a line changes what happens to you in a place. Read it as a way to think about where you’ve felt most like yourself.</p>
      </Fold>

      <Questions list={PLACES_QUESTIONS} />
      <Words text="A few words from this map have a page in our glossary." list={[["midheaven", "Midheaven"], ["rising-sign", "Rising sign"], ["descendant", "Descendant"], ["venus-sign", "Venus sign"], ["north-node", "North Node"], ["birth-time", "Birth time"]]} />
      <MoreCharts here="/astrocartography" />
    </>
  );
}
