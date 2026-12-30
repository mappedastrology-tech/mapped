/** The part of /chinese-zodiac that explains the subject. Server-rendered. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ZODIAC_ANIMALS, ZODIAC_ART } from "@/lib/chineseZodiac";
import { ANIMAL_GUIDE, ELEMENT_GUIDE, clashOf, formatZodiacDate, secretFriendOf, triangleOf } from "@/lib/chineseZodiacGuide";
import { chineseYears } from "@/lib/calculators/chineseZodiac";
import { CHINESE_ZODIAC_ANSWER, CHINESE_ZODIAC_QUESTIONS, EARLY, ELEMENT_DIGITS } from "@/lib/calculators/chineseZodiacCopy";
import { Answer, FreeFold, Intro, Table, Words } from "./GuideParts";
import { Fold, Questions } from "./Fold";
import MoreCharts from "./MoreCharts";

export const ChineseZodiacIntro = () => (
  <Intro eyebrow="Free Chinese zodiac calculator" title="Find your Chinese zodiac animal."
    text="Enter your birthday to see your animal and your element. This page checks the real date of Chinese New Year in the year you were born, so January and February birthdays come out right."
    get={["You’ll see your animal, your element and what they say about you.", "You’ll read what this Chinese year, or the one just ahead, means for you.", "You’ll see which animals you’re said to get along with."]} />
);

export default function ChineseZodiacGuide() {
  const years = chineseYears(1936, 2031), recent = (animal: string) => years.filter((y) => y.animal === animal && y.year >= 1960).map((y) => y.year).join(", ");
  return (
    <>
      <Answer q="What is the Chinese zodiac?" a={CHINESE_ZODIAC_ANSWER}>
        <p>Each year also has one of five elements: Wood, Fire, Earth, Metal or Water. Animal and element together repeat every sixty years, so a Fire Horse year like 2026 last came in 1966.</p>
      </Answer>

      <section className="calc-sec" id="animals">
        <h2>The twelve animals and their years</h2>
        <div className="calc-types four signs">
          {ZODIAC_ANIMALS.map((x) => (
            <article key={x}>
              <img src={ZODIAC_ART[x]} alt="" width={92} height={92} loading="lazy" />
              <div><h3>{x}</h3><p className="calc-share">{recent(x)}</p><p>{ANIMAL_GUIDE[x].strengths}</p></div>
            </article>
          ))}
        </div>
        <p className="calc-share">Each year here starts at Chinese New Year. If you were born in January or February, check the first day in the table below.</p>
      </section>

      <Fold id="years" tone="brass" title="When did each Chinese year start?">
        <p>These are the first days of every Chinese year from 1936 to 2031. A birthday before the date belongs to the row above it.</p>
        <Table caption="The first day, animal and element of every Chinese year from 1936 to 2031" head={["Year", "First day", "Animal", "Element"]}
          rows={years.map((y) => [y.year, formatZodiacDate(y.start), y.animal, `${y.element}, ${y.polarity.toLowerCase()}`])} />
      </Fold>

      <Fold id="january" tone="lav" title="Why do January and February birthdays get the wrong animal?">
        <p>Many lists match the animal to the calendar year and stop there. The Chinese year starts at a new moon in late January or February, so everyone born earlier in the year still belongs to the animal before.</p>
        <p>We counted every birthday from {EARLY.from} through {EARLY.to}. Of those {EARLY.days.toLocaleString("en-US")} days, {EARLY.before.toLocaleString("en-US")} came before Chinese New Year. That’s about 1 day in {EARLY.percent}, and each of those people gets the wrong animal from a list that starts on January 1.</p>
      </Fold>

      <Fold id="elements" tone="paper" title="What do the five elements mean?">
        <Table caption="The five elements, the years they cover and what they mean" stack head={["Element", "Chinese years ending in", "What it adds"]}
          rows={Object.entries(ELEMENT_GUIDE).map(([e, text]) => [e, ELEMENT_DIGITS[e], text])} />
        <p>Every year is also yin or yang. Even years are yang, which is read as more outgoing, and odd years are yin, which is read as quieter.</p>
      </Fold>

      <Fold id="matches" tone="night" title="Which animals are good together?">
        <p>Chinese almanacs look at how far apart two animals sit in the circle of twelve. Animals four places apart are allies, and animals six places apart clash. Each one also has a secret friend.</p>
        <Table caption="Allies, secret friend and clash for each Chinese zodiac animal" head={["Animal", "Allies", "Secret friend", "Clash"]}
          rows={ZODIAC_ANIMALS.map((x) => [x, triangleOf(x).filter((y) => y !== x).join(" and "), secretFriendOf(x), clashOf(x)])} />
        <p>These pairings compare one animal with another, so they leave out nearly everything about two real people. If you want more to go on, <Link href="/compatibility-chart">compare your two birth charts</Link>.</p>
      </Fold>

      <FreeFold here={["Your animal and your element, from the real date of Chinese New Year", "What the coming year means for your animal", "Your allies, your secret friend and your clash"]}
        account={["Your month animal and your hour animal", "What the current year means for your element", "Your Western or Vedic birth chart", "Your human design and your numerology"]} />

      <Fold id="how" tone="brass" title="How does Mapped work out your animal?">
        <p>Chinese New Year is a new moon, so Mapped calculates it from the positions of the Sun and the Moon, using the clock in China. It follows the same rule as the Chinese calendar, including the leap months that push some New Years later.</p>
        <p>The sign readings come from Chinese folk tradition and modern zodiac books, which word things a little differently. A full Chinese birth chart, called the Four Pillars, also uses your month, day and hour.</p>
      </Fold>

      <Questions list={CHINESE_ZODIAC_QUESTIONS} />
      <Words text="The Chinese zodiac has its own page in our glossary, next to the other systems Mapped reads." list={[["chinese-zodiac", "Chinese zodiac"], ["elements", "Western elements"], ["vedic-astrology", "Vedic astrology"], ["sun-sign", "Sun sign"], ["life-path-number", "Life path number"]]} />
      <MoreCharts here="/chinese-zodiac" />
    </>
  );
}
