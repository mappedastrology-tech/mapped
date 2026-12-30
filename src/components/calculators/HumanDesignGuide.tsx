/** The part of /humandesign that explains the subject. Server-rendered. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import MoreCharts from "./MoreCharts";
import { HD_QUESTIONS, HD_TYPES, TYPE_COPY } from "@/lib/calculators/humanDesignCopy";
import { TYPE_ART } from "./HumanDesignResult";

export function HumanDesignIntro() {
  return (
    <>
      <p className="mh-eb">Free human design calculator</p>
      <h1>Find your human design type.</h1>
      <p className="mh-sub">Human design sorts people into five types, using the moment and place they were born. Your type describes how your energy works and how you make good decisions.</p>
      <ul className="calc-get">
        <li>You’ll see which of the five types you are.</li>
        <li>You’ll read what it means for your work, your rest and your relationships.</li>
        <li>You’ll get one thing to try this week.</li>
      </ul>
    </>
  );
}

export default function HumanDesignGuide() {
  return (
    <>
      <section className="calc-panel paper" id="what">
        <p className="mh-eb">Start here if it’s new to you</p>
        <h2>What is human design?</h2>
        <p>Human design is a system for understanding yourself. It takes the positions of the Sun, the Moon and the planets at your birth, and again about 88 days before it, and places them on a drawing of the body.</p>
        <p>That drawing has nine shapes called centers. Your type depends on which centers are colored in and how they connect to each other. Each type comes with advice on using your energy and making choices.</p>
        <p>Ra Uru Hu introduced human design in 1987. It borrows from astrology, the I Ching, the Kabbalah and the chakras. You can read the short version in our glossary under <Link href="/glossary/human-design">human design</Link>, or look up <Link href="/glossary/birth-chart">birth chart</Link> and <Link href="/glossary/birth-time">birth time</Link>.</p>
      </section>

      <section className="calc-sec" id="types">
        <h2>The five human design types</h2>
        <div className="calc-types">
          {HD_TYPES.map((t) => (
            <article key={t}>
              <img src={TYPE_ART[t]} alt="" width={96} height={96} loading="lazy" />
              <div>
                <h3>{t}</h3>
                <p>{TYPE_COPY[t].line}</p>
                <p className="calc-share">{TYPE_COPY[t].share}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="calc-panel paper" id="questions">
        <h2>Common questions</h2>
        <div className="calc-qs">
          {HD_QUESTIONS.map((x) => <div key={x.q}><h3>{x.q}</h3><p>{x.a}</p></div>)}
        </div>
      </section>

      <MoreCharts here="/humandesign" />
    </>
  );
}
