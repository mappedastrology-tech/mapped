/** The part of /zodiac that explains the subject. Server-rendered. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import MoreCharts from "./MoreCharts";
import { BIG_THREE_QUESTIONS, SIGNS, SIGN_COPY } from "@/lib/calculators/bigThreeCopy";
import { signArt } from "./BigThreeResult";

export function BigThreeIntro() {
  return (
    <>
      <p className="mh-eb">Free zodiac sign calculator</p>
      <h1>Find your Sun, Moon and rising signs.</h1>
      <p className="mh-sub">Your star sign is one of three signs people look at first. This calculator finds all three from the moment and place you were born, and tells you what each one says about you.</p>
      <ul className="calc-get">
        <li>Your Sun sign shows who you are.</li>
        <li>Your Moon sign shows how you feel and what calms you down.</li>
        <li>Your rising sign shows how you come across to new people.</li>
      </ul>
    </>
  );
}

export default function BigThreeGuide() {
  return (
    <>
      <section className="calc-panel paper" id="what">
        <p className="mh-eb">Start here if it’s new to you</p>
        <h2>What are the Sun, Moon and rising signs?</h2>
        <p>At the moment you were born, the Sun, the Moon and the eastern horizon were each in one of the twelve zodiac signs. Those three signs are called your big three.</p>
        <p>The sign you read in a horoscope is your Sun sign, and it only needs your birthday. Your Moon sign changes every two and a half days, and your rising sign changes about every two hours, so those two need the time and place you were born.</p>
        <p>You can read more in our glossary under <Link href="/glossary/sun-sign">Sun sign</Link>, <Link href="/glossary/moon-sign">Moon sign</Link>, <Link href="/glossary/rising-sign">rising sign</Link> and <Link href="/glossary/big-three">big three</Link>.</p>
      </section>

      <section className="calc-sec" id="signs">
        <h2>The twelve zodiac signs and their dates</h2>
        <div className="calc-types four signs">
          {SIGNS.map((s) => (
            <article key={s}>
              <img src={signArt(s)} alt="" width={60} height={100} loading="lazy" />
              <div>
                <h3>{s}</h3>
                <p className="calc-share">{SIGN_COPY[s].dates}</p>
                <p>If this is your Sun sign, {SIGN_COPY[s].drive}.</p>
              </div>
            </article>
          ))}
        </div>
        <p className="calc-share">The first and last day of each sign can shift by a day from year to year.</p>
      </section>

      <section className="calc-panel paper" id="questions">
        <h2>Common questions</h2>
        <div className="calc-qs">
          {BIG_THREE_QUESTIONS.map((x) => <div key={x.q}><h3>{x.q}</h3><p>{x.a}</p></div>)}
        </div>
      </section>

      <MoreCharts here="/zodiac" />
    </>
  );
}
