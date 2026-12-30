/** The part of /birth-moon-phase that explains the subject. Server-rendered. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { MOON_PHASE_ANSWER, MOON_PHASE_QUESTIONS, PHASE_CHECK, PHASE_COPY } from "@/lib/calculators/moonPhaseCopy";
import { Answer, FreeFold, Intro, Table, Words } from "./GuideParts";
import { Fold, Questions } from "./Fold";
import MoreCharts from "./MoreCharts";

export const MoonPhaseIntro = () => (
  <Intro eyebrow="Free birth Moon phase calculator" title="What Moon were you born under?"
    text="Enter your birthday, time and city to see the Moon as it looked at the moment you were born, how much of it was lit, and what astrologers say about people born under it."
    get={["You’ll see your birth Moon and what it says about you.", "You’ll see the next night the Moon has the same shape.", "You’ll find your Moon sign, too."]} />
);

const name = (p: string) => (p === "Balsamic" ? "Balsamic Moon" : p);

export default function MoonPhaseGuide() {
  return (
    <>
      <Answer q="What is a birth Moon phase?" a={MOON_PHASE_ANSWER}>
        <p>The Moon goes from new to full and back in about 29 and a half days. It makes no light of its own, so its shape depends on how much of the side facing us the Sun is shining on.</p>
      </Answer>

      <section className="calc-sec" id="phases">
        <h2>The eight Moon phases and what they say about you</h2>
        <div className="calc-types four calc-phases">
          {Object.entries(PHASE_COPY).map(([p, c]) => (
            <article key={p}>
              <img src={`/moons/${c.art}.webp`} alt="" width={84} height={84} loading="lazy" />
              <div><h3>{name(p)}</h3><p className="calc-share">{c.looks}</p><p>{c.line}</p><details><summary>Read more</summary><p>{c.says} {c.watch}</p></details></div>
            </article>
          ))}
        </div>
      </section>

      <Fold id="time" tone="lav" title="Does your birth time change your Moon phase?">
        <p>Sometimes. We checked all {PHASE_CHECK.days.toLocaleString("en-US")} birthdays from 1960 through 2009. On {PHASE_CHECK.changes}% of them, the Moon moved from one phase into the next between midnight and midnight in Chicago. If yours is one of those days, this page shows you both.</p>
        <p>If nobody wrote your time down, you can <Link href="/find-birth-time">try to find your birth time</Link>.</p>
      </Fold>

      <Fold id="calendar" tone="brass" title="Why does my calendar say something different?">
        <p>A calendar uses “full Moon” for one single day. Astrologers cut the Moon’s month into eight equal parts, and each part lasts about three and a half days. Their full Moon phase starts at the exact full Moon and runs until the Moon has clearly begun to shrink.</p>
        <Table caption="How a calendar and an astrologer name the Moon" stack head={["The Moon", "On a calendar", "In a birth chart"]} rows={[
          ["The day before the exact full Moon", "Waxing gibbous", "Waxing gibbous"],
          ["The day of the exact full Moon", "Full Moon", "Full Moon, from that minute on"],
          ["Two days after it", "Waning gibbous", "Still a full Moon"],
          ["The last thin crescent", "Waning crescent", "Balsamic Moon"],
        ]} />
      </Fold>

      <FreeFold here={["Your birth Moon phase, and how much of it was lit", "The next date your Moon comes back", "Your Moon sign, with a short reading"]}
        account={["The longer reading for your Moon", "The Moon’s phase and sign for every day", "Your whole birth chart"]} />

      <Fold id="how" tone="paper" title="How does Mapped work out your Moon?">
        <p>Mapped turns your birth time into the exact moment, using the time zone your city had that day. Then it measures how far the Moon had traveled past the Sun. At zero degrees the Moon is new, and at 180 it’s full.</p>
        <p>The eight phases and their meanings come from Dane Rudhyar, an astrologer who wrote about the Moon’s cycle in the twentieth century. The pictures show the Moon as people see it north of the equator.</p>
      </Fold>

      <Questions list={MOON_PHASE_QUESTIONS} />
      <Words text="Our glossary has a page on each of these." list={[["full-moon", "Full Moon"], ["new-moon", "New Moon"], ["moon-sign", "Moon sign"], ["eclipse", "Eclipse"], ["void-of-course-moon", "Void of course Moon"], ["birth-time", "Birth time"]]} />
      <MoreCharts here="/birth-moon-phase" />
    </>
  );
}
