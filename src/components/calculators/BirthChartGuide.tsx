/** The part of /birth-chart that explains the subject. Server-rendered. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { BIRTH_CHART_ANSWER, BIRTH_CHART_QUESTIONS, DAY_CHECK, EXAMPLE_SAYS, HOUSES, PLANETS } from "@/lib/calculators/birthChartCopy";
import { EXAMPLE_BIRTH, birthChartFor } from "@/lib/calculators/birthChart";
import { HOUSE_TITLE, ORDINAL } from "@/lib/chartWheel/words";
// Not ChartWheel’s SIGN_NAMES: that file is for the browser only, and comes out empty here.
import { SIGN_FULL } from "@/lib/knowledge";
import BirthChartWheel from "./BirthChartWheel";
import MoreCharts from "./MoreCharts";

const PLANET_PICTURE: Record<string, string> = { Sun: "/images/learn/almanac-sunday-sun.webp", Moon: "/moons/full-moon.webp" };
const picture = (planet: string) => PLANET_PICTURE[planet] ?? `/planets/${planet.toLowerCase()}.webp`;

export function BirthChartIntro() {
  return (
    <>
      <p className="mh-eb">Free birth chart calculator</p>
      <h1>Make your free birth chart.</h1>
      <p className="mh-sub">Your birth chart shows where the Sun, the Moon and every planet were when you were born. Enter your birthday, time and city to see yours, with what each planet says about you.</p>
      <ul className="calc-get">
        <li>You’ll see your whole chart, drawn for your exact birthplace.</li>
        <li>You’ll read what all ten planets say about you.</li>
        <li>You don’t need an account, and nothing is saved.</li>
      </ul>
    </>
  );
}

export default function BirthChartGuide() {
  const example = birthChartFor(EXAMPLE_BIRTH)!;
  return (
    <>
      <section className="calc-panel paper" id="what">
        <p className="mh-eb">Start here if it’s new to you</p>
        <h2>What is a birth chart?</h2>
        <p className="calc-answer">{BIRTH_CHART_ANSWER}</p>
        <p>You probably know your Sun sign, which is the one in horoscopes. It’s one of about a dozen things in your chart. A birth chart is drawn as a circle with twelve slices, and everything in it comes from three parts: planets, signs and houses.</p>
      </section>

      <div className="calc-three calc-parts">
        <section className="calc-panel brass">
          <img src="/planets/venus.webp" alt="" width={72} height={72} loading="lazy" />
          <h3>Planets tell you what</h3>
          <p>Each planet stands for one part of you. Venus is how you love, and Mars is how you go after what you want. Astrology counts the Sun and the Moon as planets too.</p>
        </section>
        <section className="calc-panel lav">
          <img src="/images/learn/zodiac-pisces.webp" alt="" width={72} height={72} loading="lazy" className="disc" />
          <h3>Signs tell you how</h3>
          <p>The sign a planet is in describes how it behaves. Venus in Pisces loves gently and gives a lot. Venus in Capricorn takes its time and shows love by doing things for you.</p>
        </section>
        <section className="calc-panel paper">
          <img src="/images/learn/chart-wheel-diagram.svg" alt="" width={72} height={72} loading="lazy" />
          <h3>Houses tell you where</h3>
          <p>The twelve slices are called houses, and each one is a part of life, like money, home or work. The house a planet is in tells you where you’ll notice it most.</p>
        </section>
      </div>

      <section className="calc-panel calc-example" id="example">
        <div className="calc-example-top">
          <div>
          <p className="mh-eb">An example birth chart</p>
          <h2>What does a birth chart look like?</h2>
          <p>This is the chart for someone born on March 14, 1994, at 6:20 PM in San Antonio, Texas. We made the birthday up, and the planets are where they really were at that moment.</p>
          <p>This person has the Sun in Pisces, the Moon in Aries and Virgo rising. You can tap a slice of the wheel to zoom in on it, and then tap a planet to read about it.</p>
        </div>
        <BirthChartWheel chart={example} someoneElse />
        </div>
        <div className="calc-table stack">
          <table>
            <caption>Every planet in the example chart</caption>
            <thead><tr><th scope="col">Planet</th><th scope="col">Sign</th><th scope="col">House</th><th scope="col">What it says about them</th></tr></thead>
            <tbody>
              {example.planets.map((p) => (
                <tr key={p.name}>
                  <th scope="row">{p.name}</th>
                  <td>{SIGN_FULL[p.sign]}</td>
                  <td>{ORDINAL[p.house!]}, {HOUSE_TITLE[p.house!].toLowerCase()}</td>
                  <td>{EXAMPLE_SAYS[p.name]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="calc-panel night calc-read" id="read">
        <h2>How do you read a birth chart?</h2>
        <p>Go through it in this order the first time. The example chart above is the one described here, so you can follow along before you try your own.</p>
        <ol>
          <li><div><h3>Find your rising sign on the left edge</h3><p>Look for the tab outside the wheel with a sign’s name on it. That sign was coming up over the horizon when you were born, and it’s how new people see you. The example says Virgo rising, so this person comes across as careful and practical.</p></div></li>
          <li><div><h3>Find the Sun</h3><p>It’s the gold sun with pointed rays. Its sign is who you are at heart. In the example it’s in Pisces, in the slice marked Love, so this person is gentle and feels most like themselves with a partner.</p></div></li>
          <li><div><h3>Find the Moon</h3><p>Its sign is how you feel things and what calms you down. The example has it in Aries, so feelings come fast and need to be said out loud.</p></div></li>
          <li><div><h3>Look for the fullest slice</h3><p>Several planets in one house means a lot of your life happens there. Mercury, Mars and Saturn are together in the example’s Routine slice, so work and daily habits take up plenty of this person’s attention.</p></div></li>
          <li><div><h3>Read the lines in the middle</h3><p>A solid line joins two planets that get along. A dashed line joins two that pull against each other. The example has a dashed line from the Moon to Uranus, so this person wants closeness and also wants room to do things their own way.</p></div></li>
        </ol>
      </section>

      <section className="calc-panel brass" id="planets">
        <h2>What does each planet in a birth chart mean?</h2>
        <p>The planets near the top of this list move quickly, so they’re personal to you. The three at the bottom move so slowly that most people your age have them in the same sign.</p>
        <div className="calc-table">
          <table>
            <thead><tr><th scope="col">Planet</th><th scope="col">What it stands for</th><th scope="col">Time in each sign</th></tr></thead>
            <tbody>
              {PLANETS.map((p) => (
                <tr key={p.name}>
                  <th scope="row"><span><img src={picture(p.name)} alt="" width={34} height={34} loading="lazy" />{p.name}</span></th>
                  <td>{p.about}</td>
                  <td>{p.stay}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="calc-share">These are the usual lengths. Mercury, Venus and Mars stay longer when they <Link href="/glossary/retrograde">go retrograde</Link>, which means they look like they’re moving backward.</p>
      </section>

      <section className="calc-sec" id="houses">
        <h2>What do the twelve houses mean?</h2>
        <div className="calc-types four calc-houses">
          {HOUSES.map((h) => (
            <article key={h.n}>
              <h3><span>{ORDINAL[h.n]} house</span> {h.title}</h3>
              <p>{h.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="calc-panel lav" id="time">
        <h2>What if you don’t know your birth time?</h2>
        <p>You can still make a chart. You’ll get the sign of every planet, and you’ll be missing your rising sign and your houses, because those change about every two hours.</p>
        <p>The Moon is the one to watch. We checked all {DAY_CHECK.days.toLocaleString("en-US")} birthdays from {DAY_CHECK.from} through {DAY_CHECK.to}, using the clock in Chicago. The Moon changed signs during the day on {DAY_CHECK.moon}% of them, and the Sun changed signs on {DAY_CHECK.sun}%. If yours is one of those days, this page shows you both signs.</p>
        <p>Our glossary has more on <Link href="/glossary/birth-time">why astrology needs your birth time</Link>.</p>
      </section>

      <section className="calc-panel paper" id="free">
        <h2>What’s free on Mapped?</h2>
        <div className="calc-two calc-free">
          <div>
            <h3>On this page, with no account</h3>
            <ul>
              <li>Your birth chart, drawn as a wheel you can tap</li>
              <li>The sign and house of all ten planets</li>
              <li>A short reading for each planet</li>
            </ul>
          </div>
          <div>
            <h3>In a free account</h3>
            <ul>
              <li>Your chart saved, in the Western or Vedic zodiac</li>
              <li>The longer reading for each planet and your rising sign</li>
              <li>The planets touching your chart today</li>
              <li>Your human design and your numerology</li>
              <li>One other person’s chart, compared with yours</li>
            </ul>
          </div>
        </div>
        <p className="calc-share">Dolly, Mapped’s AI guide, is part of the paid plan. Every new account can try her free for seven days.</p>
      </section>

      <section className="calc-panel brass" id="how">
        <h2>How does Mapped work out your chart?</h2>
        <p>Mapped finds your birthplace’s time zone on the day you were born, including old daylight saving rules, and turns your birth time into the exact moment. Then it calculates where each planet was. We test those positions against Swiss Ephemeris, a set of planet tables that many astrology programs use.</p>
        <p>This page uses the zodiac most Western astrologers use, called tropical, and a way of drawing houses called Placidus. In a free account you can switch to the <Link href="/glossary/tropical-and-sidereal-zodiac">Vedic zodiac</Link> or to <Link href="/glossary/whole-sign-houses">whole sign houses</Link>.</p>
      </section>

      <section className="calc-panel paper" id="questions">
        <h2>Common questions</h2>
        <div className="calc-qs">
          {BIRTH_CHART_QUESTIONS.map((x) => <div key={x.q}><h3>{x.q}</h3><p>{x.a}</p></div>)}
        </div>
      </section>

      <section className="calc-panel lav" id="learn">
        <h2>Learn one part at a time</h2>
        <p>Each of these is a short page in our glossary.</p>
        <div className="calc-chips">
          {[["sun-sign", "Sun sign"], ["moon-sign", "Moon sign"], ["rising-sign", "Rising sign"], ["mercury-sign", "Mercury sign"], ["venus-sign", "Venus sign"], ["mars-sign", "Mars sign"], ["houses", "Houses"], ["aspects", "Aspects"], ["elements", "Elements"], ["midheaven", "Midheaven"], ["stellium", "Stellium"], ["ruling-planet", "Ruling planet"]].map(([slug, label]) => <Link key={slug} href={`/glossary/${slug}`}>{label}</Link>)}
        </div>
        <p>When you know the basics, our lesson on <Link href="/astrology/marriage-in-your-birth-chart">what in your birth chart shows marriage</Link> takes you through a real question step by step.</p>
      </section>

      <MoreCharts here="/birth-chart" />
    </>
  );
}
