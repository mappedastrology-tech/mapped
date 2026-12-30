/** The part of /lifepath that explains the subject. Server-rendered. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import MoreCharts from "./MoreCharts";
import { LIFE_PATHS, LIFE_PATH_COPY, LIFE_PATH_QUESTIONS } from "@/lib/calculators/numerologyCopy";
import { numberArt } from "./LifePathResult";

export function LifePathIntro() {
  return (
    <>
      <p className="mh-eb">Free numerology calculator</p>
      <h1>Find your life path number.</h1>
      <p className="mh-sub">Numerology turns your birthday into one number that describes what you’re good at and what kind of life suits you. All you need is the date you were born.</p>
      <ul className="calc-get">
        <li>You’ll see your life path number and what it says about you.</li>
        <li>You’ll read what this year is good for.</li>
        <li>You’ll see how the adding works, one step at a time.</li>
      </ul>
    </>
  );
}

export default function LifePathGuide() {
  return (
    <>
      <section className="calc-panel paper" id="what">
        <p className="mh-eb">Start here if it’s new to you</p>
        <h2>What is numerology?</h2>
        <p>Numerology is the practice of reading meaning in numbers. It takes your birth date and your name, adds the digits together until one number is left, and reads that number as a description of you.</p>
        <p>Your life path number comes from your birth date, so it never changes. It’s the first number most people look up, because it covers the most ground.</p>
        <p>You can read the short version in our glossary under <Link href="/glossary/life-path-number">life path number</Link> and <Link href="/glossary/personal-year-number">personal year number</Link>.</p>
      </section>

      <section className="calc-sec" id="numbers">
        <h2>The life path numbers and what they mean</h2>
        <div className="calc-types four">
          {LIFE_PATHS.map((n) => (
            <article key={n}>
              <img src={numberArt(n)} alt="" width={96} height={96} loading="lazy" />
              <div>
                <h3>{n}, {LIFE_PATH_COPY[n].name}</h3>
                <p>{LIFE_PATH_COPY[n].line}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="calc-panel paper" id="questions">
        <h2>Common questions</h2>
        <div className="calc-qs">
          {LIFE_PATH_QUESTIONS.map((x) => <div key={x.q}><h3>{x.q}</h3><p>{x.a}</p></div>)}
        </div>
      </section>

      <MoreCharts here="/lifepath" />
    </>
  );
}
