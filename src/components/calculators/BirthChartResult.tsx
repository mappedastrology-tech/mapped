"use client";

/** What someone sees after /birth-chart has drawn their chart. */
import Link from "next/link";
import { BodyArt } from "@/components/chart/ChartSlices";
import { SIGN_NAMES } from "@/components/ChartWheel";
import { HOUSE_TITLE, ORDINAL, planetReading } from "@/lib/chartWheel/words";
import { SIGN_COPY, type Sign } from "@/lib/calculators/bigThreeCopy";
import type { BirthChart } from "@/lib/calculators/birthChart";
import BirthChartWheel from "./BirthChartWheel";

const name = (s: string) => SIGN_NAMES[s] ?? s;
// A non-breaking space, so a line never ends on “a”.
const a = (s: string) => (/^[AEIOU]/.test(s) ? `an\u00a0${s}` : `a\u00a0${s}`);

export default function BirthChartResult({ chart, signedIn, clockNote, onSignup }: { chart: BirthChart; signedIn: boolean; clockNote?: string | null; onSignup?: () => void }) {
  const signs = (planet: string) => chart.either[planet] ?? [chart.planets.find((p) => p.name === planet)!.sign];
  const says = (planet: string) => signs(planet).map(name).join(" or ");
  const rising = chart.rising ? name(chart.rising) : null;

  return (
    <div className="calc-result">
      <section className="calc-panel night calc-big" id="result" tabIndex={-1}>
        <p className="mh-eb">Your birth chart</p>
        <h2>{rising
          ? `You’re ${a(says("Sun"))} Sun, ${a(says("Moon"))} Moon and ${a(rising)} rising.`
          : `You’re ${a(says("Sun"))} Sun and ${a(says("Moon"))} Moon.`}</h2>
        {rising ? (
          <p className="calc-line">New people meet {SIGN_COPY[rising as Sign].meet}. Your chart below shows where every planet was when you were born.</p>
        ) : (
          <p className="calc-unsure">Your rising sign and your houses need a birth time, so we left them out. Your birth certificate may have it, and you can come back and add it.</p>
        )}
        {chart.risingNear && <p className="calc-unsure">You were born within a few minutes of the rising sign changing. If your birth time was rounded, your rising sign could be {name(chart.risingNear)}.</p>}
        {chart.polar && <p className="calc-unsure">You were born so far from the equator that the usual way of drawing houses doesn’t work, so we used one called Porphyry.</p>}
        {clockNote && <p className="calc-unsure">{clockNote}</p>}
      </section>

      <section className="calc-panel calc-wheel" id="wheel">
        <BirthChartWheel chart={chart} />
      </section>

      <section className="calc-panel lav" id="planets-you">
        <h2>Your ten planets</h2>
        <ul className="calc-planets">
          {chart.planets.map((p) => {
            const two = chart.either[p.name];
            return (
              <li key={p.name}>
                <BodyArt name={p.name} size={54} />
                <div>
                  <h3>{p.name} in {says(p.name)}</h3>
                  {p.house && <p className="calc-share">{ORDINAL[p.house]} house, {HOUSE_TITLE[p.house].toLowerCase()}</p>}
                  <p>{two
                    ? `This planet changed signs on the day you were born, so your birth time decides which one is yours.`.replace("This planet", p.name === "Sun" || p.name === "Moon" ? `The ${p.name}` : p.name)
                    : planetReading(p.name, p.sign, name(p.sign), p.house, !!p.retrograde)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="calc-panel join" id="account">
        <div>
          <h2>{signedIn ? "Your full reading is in your account." : "Keep this chart and read the rest for free."}</h2>
          <p>{signedIn
            ? "Your account has the longer reading for each planet, and shows which planets are touching your chart today."
            : "A free Mapped account saves your chart and gives you the longer reading for each planet and your rising sign. It also has your human design, your numbers and a daily almanac."}</p>
        </div>
        <div>
          {signedIn
            ? <Link className="btn" href="/you">Open my chart</Link>
            : <Link className="btn" href="/onboarding?from=birth-chart" onClick={onSignup}>Save my chart</Link>}
          {!signedIn && <p className="calc-private">We’ll fill in the birthday, time and city you just gave, so you only type them once. Accounts are for people 18 and over.</p>}
        </div>
      </section>
    </div>
  );
}
