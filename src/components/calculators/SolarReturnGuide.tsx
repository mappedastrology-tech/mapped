/** The part of /solar-return that explains the subject. Server-rendered. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { SignKey } from "@/lib/astro/person/signs";
import { YEAR_RISING, YEAR_TITLE } from "@/lib/astro/person/year";
import { yourYear } from "@/lib/astro/person/forYou";
import { ORDINAL } from "@/lib/chartWheel/words";
import { RETURN_DAY, SOLAR_RETURN_ANSWER, SOLAR_RETURN_QUESTIONS, YEAR_HOUSES } from "@/lib/calculators/solarReturnCopy";
import { SIGN_FULL } from "@/lib/knowledge";
import { Answer, FreeFold, Intro, Steps, Table, Words } from "./GuideParts";
import { Fold, Questions } from "./Fold";
import MoreCharts from "./MoreCharts";
import { curly } from "./pictures";

export const SolarReturnIntro = () => (
  <Intro eyebrow="Free solar return calculator" title="See what this birthday year is about."
    text="Every year around your birthday, the Sun comes back to the spot it was in when you were born. The chart for that minute is said to describe your next twelve months. Enter your birth details to read yours."
    get={["You’ll see the exact minute your birthday year began.", "You’ll read the mood of the year and where your attention goes.", "You’ll see when your next one starts, and what it looks like."]} />
);

export default function SolarReturnGuide() {
  return (
    <>
      <Answer q="What is a solar return chart?" a={SOLAR_RETURN_ANSWER}>
        <p>Your <Link href="/birth-chart">birth chart</Link> stays the same for life. A solar return chart lasts one year, and then you get a new one.</p>
      </Answer>

      <section className="calc-panel brass" id="day">
        <h2>Your real birthday may be the day before</h2>
        <p>A year is about six hours longer than the calendar says, so the Sun’s return drifts later each year until a leap day pulls it back.</p>
        <Table caption="When the Sun really returns, for made-up birthdays" head={["The Sun comes back", "Out of 100 birthdays"]} rows={[["On the birthday itself", RETURN_DAY.onDay], ["The day before", RETURN_DAY.before], ["The day after", RETURN_DAY.after]]} />
        <p className="calc-share">We worked these out for {RETURN_DAY.checked.toLocaleString("en-US")} made-up birthdays in the years 2020 through 2029.</p>
      </section>

      <Fold id="rising" tone="lav" title="What does the rising sign say about your year?">
        <div className="calc-types four signs">
          {(Object.keys(YEAR_TITLE) as SignKey[]).map((s) => (
            <article key={s}>
              <img src={`/images/learn/zodiac-${SIGN_FULL[s].toLowerCase()}.webp`} alt="" width={92} height={92} loading="lazy" />
              <div><h3>{SIGN_FULL[s]} rising</h3><p className="calc-share">{YEAR_TITLE[s]}</p><p>{curly(yourYear(YEAR_RISING[s][0]))}</p></div>
            </article>
          ))}
        </div>
      </Fold>

      <Fold id="houses" tone="paper" title="What does the Sun’s house say about your year?">
        <div className="calc-types four calc-houses">
          {YEAR_HOUSES.map(([t, x], i) => <article key={t}><h3><span>{ORDINAL[i + 1]} house</span> {t}</h3><p>{x}</p></article>)}
        </div>
      </Fold>

      <Steps title="How do you read a solar return chart?" lead="It looks like a birth chart, and you read it for a year instead of a lifetime."
        steps={[
          ["Check the dates", "The chart starts at your solar return, near your birthday, and ends at the next one."],
          ["Read the rising sign", "It’s the mood of the year. Libra rising makes a year about close relationships, whatever your own rising sign is."],
          ["Find the Sun", "Its house is the part of life that gets most of your attention."],
          ["Find the Moon", "Its sign says what you may need to feel okay this year."],
          ["Compare Jupiter and Saturn", "Jupiter’s house is where things may come more easily. Saturn’s house is where they may take patience."],
        ]} />

      <FreeFold here={["The exact minute of your solar return", "The mood of your year, from the rising sign", "Where most of your attention goes, from the Sun", "A first look at next year"]}
        account={["Your year’s Moon, Jupiter and Saturn, with something to try for each", "The whole chart, drawn as a wheel", "Every other birthday year, past and future"]} />

      <Fold id="how" tone="brass" title="How does Mapped work out your solar return?">
        <p>Mapped finds the Sun’s position at your birth to a tiny fraction of a degree, then searches the days around your birthday for the minute it returns there. It draws the chart for your birthplace with Placidus houses, the same settings as your birth chart.</p>
        <p>The readings describe subjects to notice. They never tell you what will happen, because a chart can’t know that.</p>
      </Fold>

      <Questions list={SOLAR_RETURN_QUESTIONS} />
      <Words text="These short pages explain the parts of a yearly chart." list={[["solar-return", "Solar return"], ["saturn-return", "Saturn return"], ["rising-sign", "Rising sign"], ["houses", "Houses"], ["transits", "Transits"], ["personal-year-number", "Personal year number"]]} />
      <MoreCharts here="/solar-return" />
    </>
  );
}
