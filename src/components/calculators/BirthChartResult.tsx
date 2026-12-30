"use client";

/** What someone sees after /birth-chart has drawn their chart. */
import Link from "next/link";
import { BodyArt } from "@/components/chart/ChartSlices";
import { SIGN_NAMES } from "@/components/ChartWheel";
import { HOUSE_TITLE, ORDINAL, PLANET_JOB, planetTrait } from "@/lib/chartWheel/words";
import { SIGN_COPY, type Sign } from "@/lib/calculators/bigThreeCopy";
import type { BirthChart } from "@/lib/calculators/birthChart";
import { linksFor } from "@/lib/chartWheel/links";
import { READING_PARTS } from "@/lib/calculators/waitingCopy";
import BirthChartWheel from "./BirthChartWheel";
import WaitingInside from "./WaitingInside";
import { planetCards } from "./planetCards";

const name = (s: string) => SIGN_NAMES[s] ?? s;
// A non-breaking space, so a line never ends on “a”.
const a = (s: string) => (/^[AEIOU]/.test(s) ? `an\u00a0${s}` : `a\u00a0${s}`);

const SIGNUP = "/onboarding?from=birth-chart";

export default function BirthChartResult({ chart, signedIn, clockNote, onSignup }: { chart: BirthChart; signedIn: boolean; clockNote?: string | null; onSignup?: () => void }) {
  const signs = (planet: string) => chart.either[planet] ?? [chart.planets.find((p) => p.name === planet)!.sign];
  const says = (planet: string) => signs(planet).map(name).join(" or ");
  const rising = chart.rising ? name(chart.rising) : null;

  /** Under a planet's short reading on the wheel: what the account adds to it. */
  const more = (what: string) => {
    if (!chart.planets.some((p) => p.name === what)) return null;
    const others = linksFor(what, chart.aspects).map((l) => (l.other === "Sun" || l.other === "Moon" ? `the ${l.other}` : l.other));
    return (
    <section className="hd-paper hd-panel calc-lock">
      <h3 className="cs-title">There’s more on your {what}</h3>
      <ul>
        {others.length > 0 && <li>How it gets along with {others.length > 1 ? `${others.slice(0, -1).join(", ")} and ${others[others.length - 1]}` : others[0]}</li>}
        {READING_PARTS.map((x) => <li key={x}>{x}</li>)}
      </ul>
      <Link className="btn" href={SIGNUP} onClick={onSignup}>Read it free</Link>
    </section>
    );
  };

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
        <BirthChartWheel chart={chart} instead={signedIn ? undefined : more} />
      </section>

      <section className="calc-panel lav" id="planets-you">
        <h2>Your ten planets</h2>
        <ul className="calc-planets">
          {chart.planets.map((p) => {
            const two = chart.either[p.name], trait = planetTrait(p.name, p.sign);
            return (
              <li key={p.name}>
                <BodyArt name={p.name} size={54} />
                <div>
                  <h3>{p.name} in {says(p.name)}</h3>
                  <p>{PLANET_JOB[p.name]}{two ? ". It changed signs that day, so your birth time decides which one is yours." : trait ? `: ${trait[0].toLowerCase()}${trait.slice(1)}` : "."}</p>
                  {p.house && <p className="calc-share">{ORDINAL[p.house]} house, {HOUSE_TITLE[p.house].toLowerCase()}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {signedIn ? (
        <section className="calc-panel join" id="account">
          <div>
            <h2>Your full reading is in your account.</h2>
            <p>Your account has the longer reading for each planet, and shows which planets are touching your chart today.</p>
          </div>
          <div><Link className="btn" href="/you">Open my chart</Link></div>
        </section>
      ) : (
        <WaitingInside title="There’s a lot more in your chart." intro="These come from your full reading. You can read the rest in a free account."
          cards={planetCards(Object.fromEntries(chart.planets.filter((p) => !chart.either[p.name]).map((p) => [p.name, name(p.sign)])))}
          heading="Read your whole chart for free." button="Read my full chart" href={SIGNUP} onSignup={onSignup}
          inside={[
            "Five more parts to read for each of your ten planets",
            ...(rising ? ["Your whole rising sign reading, and how people see you"] : []),
            "What it means when two of your planets get along, or pull against each other",
            "Which planets are touching your chart today",
            "Your human design and your numbers, from the same birthday",
          ]}
          fine="We’ll fill in the birthday, time and city you just gave, so you only type them once. Accounts are for people 18 and over." />
      )}
    </div>
  );
}
