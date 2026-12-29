"use client";

/**
 * Your transits (Taylor's pick, Dec 29 2026): a year on a timeline, one bar per
 * transit, then a panel of color for each planet with everything it is doing.
 */
import { natalPointsLabel } from "@/lib/transitFormat";
import { ORDINAL } from "@/lib/chartWheel/words";
import { SIGN_FULL } from "@/lib/knowledge";
import { SKY_MEANS } from "@/lib/astro/person/fuller";
import { getTransitIntensity } from "@/lib/transitIntensity";
import { isLordOfYearTransit } from "@/lib/rulers";
import { strengthWord } from "@/lib/astro/person/transitSigns";
import { SLOW, type TransitReading } from "@/lib/astro/person/transits";
import { VISITS, yourAstrology, yourHouse, yourTransit, yourWays } from "@/lib/astro/person/forYou";
import { linkAngle, VERDICT } from "@/lib/astro/person/areas";
import { backward, houseAt, localToday, long, span, strongest } from "./TransitsTab";
import { Behind, Fact, JumpRow, Panel } from "./ui";
import type { Body, Cusp, Transit } from "./types";

export type YourRead = { t: Transit; r: TransitReading; score: number; id: string };
export const planetArt = (planet: string) => (planet === "Sun" ? "/images/learn/almanac-sunday-sun.webp" : planet === "Moon" ? "/moons/full-moon.webp" : `/planets/${planet.toLowerCase()}.webp`);
/** The planet that leads the year, from birthday to birthday. */
export interface YearLead { planet: string; house: number; until: string }

/** Every transit with its reading, strongest first. Advice for one part of you is given once. */
export function yourReads(all: Transit[]): YourRead[] {
  const said = new Set<string>();
  return all.map((t) => ({ t, score: getTransitIntensity(t).score })).sort((a, b) => b.score - a.score || a.t.orb - b.t.orb).flatMap(({ t, score }) => {
    const r = yourTransit(t);
    if (!r) return [];
    const idea = said.has(r.idea) ? "" : r.idea;
    said.add(r.idea);
    return [{ t, score, r: { ...r, idea }, id: `pp-t-${t.transitPlanet}-${t.natalPlanet}-${t.aspect}` }];
  });
}
const PERSONAL = new Set(["Sun", "Moon", "Mercury", "Venus", "Mars"]);
/** The one the page and the main tree lead with: the strongest that touches something personal. */
export const leading = (reads: YourRead[]): YourRead | undefined => reads.find((x) => SLOW.has(x.t.transitPlanet) && PERSONAL.has(x.t.natalPlanet)) ?? reads[0];

const near = (date: string) => Math.abs(Date.parse(date) - Date.parse(localToday())) < 4 * 86_400_000;
export function yourTop(reads: YourRead[] | null, date: string) {
  const top = reads && leading(reads), now = near(date);
  return {
    title: now ? "Your next few months" : "The months around that day",
    line: !reads ? undefined : top ? `${top.t.transitPlanet} has the most pull on you ${date === localToday() ? "today" : "that day"}. ${strongest(top.t, date)}`.trim() : "The sky is leaving your chart alone for now.",
  };
}

const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const show = (id: string) => {
  const el = document.getElementById(id);
  el?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
  el?.querySelector<HTMLElement>("h2, h3")?.focus({ preventScroll: true });
};

/** Twelve months, from three before the day to nine after it. */
function Timeline({ reads, date }: { reads: YourRead[]; date: string }) {
  const [y, m] = date.split("-").map(Number), from = Date.UTC(y, m - 4, 1), to = Date.UTC(y, m + 8, 1);
  const at = (iso: string) => ((Date.parse(`${iso}T12:00:00Z`) - from) / (to - from)) * 100;
  const clip = (n: number) => Math.min(100, Math.max(0, n)), here = at(date);
  const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, m - 4 + i, 1)).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }));
  const row = ({ t, r, id }: YourRead) => {
    const [a, b] = [at(t.startDate ?? date), at(t.endDate ?? date)], e = t.exactDate ? at(t.exactDate) : -1;
    const width = Math.max(7, clip(b) - clip(a)), left = Math.min(clip(a), 100 - width);
    return (
      <li key={id}>
        <button type="button" className="pp-tl" onClick={() => show(id)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={planetArt(t.transitPlanet)} alt="" width={34} height={34} />
          <span>
            <b>{r.title}</b>
            <span className="sr-only">{` ${t.transitPlanet}, ${VERDICT[r.easy ? 0 : 2]}${t.startDate && t.endDate ? `, ${span(t.startDate, t.endDate, date, t)}` : ""}`}</span>
            <span className="pp-trk" aria-hidden="true">
              <i className={`${r.easy ? "pp-easy" : ""}${a < 0 ? " pp-from" : ""}${b > 100 ? " pp-on" : ""}`} style={{ left: `${left}%`, width: `${width}%` }} />
              {e >= 0 && e <= 100 && <u style={{ left: `${Math.min(98, Math.max(2, e))}%` }} />}
              <s style={{ left: `${here}%` }} />
            </span>
          </span>
        </button>
      </li>
    );
  };
  const slow = reads.filter((x) => SLOW.has(x.t.transitPlanet)), fast = reads.filter((x) => !SLOW.has(x.t.transitPlanet));
  return (
    <section className="pp-time" aria-label="Timeline">
      <div className="pp-ax" aria-hidden="true"><span /><div>{months.map((x, i) => <em key={i}>{i % 2 ? "" : x}</em>)}<q style={{ left: `${here}%` }}>{date === localToday() ? "Today" : "That day"}</q></div></div>
      {slow.length > 0 && <><h3 className="pp-sub">These last for months or years</h3><ul>{slow.map(row)}</ul></>}
      {fast.length > 0 && <><h3 className="pp-sub">These last for days or weeks</h3><ul>{fast.map(row)}</ul></>}
      <p className="pp-key" aria-hidden="true"><span><i />Takes care</span><span><i className="pp-easy" />Easy</span><span><u />Strongest</span></p>
      <p className="pp-intro">Easy ones tend to help you along, and the ones that take care ask for some patience. Each reading also says how strong it is out of 100. Tap any line to read about it.</p>
    </section>
  );
}

/** Everything one planet is doing, on a panel of its own color. */
function PlanetPanel({ planet, reads, date, noTime, lead, firstLed, shown }: { firstLed?: string; planet: string; reads: YourRead[]; date: string; noTime: boolean; lead: YearLead | null; shown: Set<string> }) {
  return (
    <section id={`pp-${planet}`} className={`pp-z pp-z-${planet.toLowerCase()}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={planetArt(planet)} alt="" loading="lazy" width={204} height={204} />
      <p className="pp-zk">{VISITS[planet]}</p>
      {reads.map(({ t, r, score, id }, i) => {
        const house = noTime ? 0 : t.transitHouse, H = i ? "h3" : "h2";
        const ways = yourWays({ ...t, transitHouse: house }, r.easy, shown);
        return (
          <article key={id} id={id}>
            <H tabIndex={-1}>{r.title}</H>
            {t.startDate && t.endDate && <p className="pp-zd">{span(t.startDate, t.endDate, date, t)}</p>}
            <p className="pp-zs">{strengthWord(score)}, {score} out of 100<br />{[VERDICT[r.easy ? 0 : 2], t.transitRetrograde && "Retrograde", lead && isLordOfYearTransit(t, lead.planet) && `Part of your ${lead.planet} year`].filter(Boolean).join(" · ")}</p>
            <p>{[r.text, r.idea].filter(Boolean).join(" ")}</p>
            <p>{[i === 0 && ORDINAL[house] && `It's likely to show in ${yourHouse(house)}, which is your ${ORDINAL[house]} house.`, strongest(t, date)].filter(Boolean).join(" ")}</p>
            {i === 0 && t.transitRetrograde && <p>{backward(planet)}</p>}
            {id === firstLed && lead && <p>{`${lead.planet === "Sun" || lead.planet === "Moon" ? "The " : ""}${lead.planet} leads your year until your next birthday, so anything it takes part in counts for a little more.`}</p>}
            {ways.length > 0 && <><h4>Ways it might show up</h4><ul className="pp-ways">{ways.map((w) => <li key={w}>{w}</li>)}</ul></>}
            <Behind name={`${planet} and your ${natalPointsLabel(t)}. ${linkAngle(t)}`}>
              <p>{yourAstrology(t)}</p>
            </Behind>
          </article>
        );
      })}
    </section>
  );
}

export default function YourTransits({ reads, sky, houses, date, noTime, lead }: { reads: YourRead[]; sky: Body[]; houses: Cusp[]; date: string; noTime: boolean; lead: YearLead | null }) {
  const now = near(date), shown = new Set<string>();
  const planets = [...new Set(reads.map((x) => x.t.transitPlanet))];
  // The Moon changes signs every two or three days, and its time of day isn't known here.
  const bodies = sky.filter((b) => b.name !== "Moon");
  // The first reading down the page that carries the tag says what it means.
  const firstLed = lead ? planets.flatMap((x) => reads.filter((r) => r.t.transitPlanet === x)).find((x) => isLordOfYearTransit(x.t, lead.planet))?.id : undefined;
  const the = lead && (lead.planet === "Sun" || lead.planet === "Moon") ? "The " : "";
  const led = lead ? reads.filter((x) => isLordOfYearTransit(x.t, lead.planet)) : [];
  return (
    <>
      {reads.length > 0 && <Timeline reads={reads} date={date} />}
      <JumpRow items={[...planets.map((x) => ({ id: `pp-${x}`, label: x })), ...(lead ? [{ id: "pp-lead", label: "Your year" }] : []), ...(bodies.length ? [{ id: "pp-sky", label: "The planets" }] : [])]} />
      {planets.map((x) => <PlanetPanel key={x} planet={x} reads={reads.filter((r) => r.t.transitPlanet === x)} date={date} noTime={noTime} lead={lead} firstLed={firstLed} shown={shown} />)}
      {lead && (
        <Panel id="pp-lead" tone="s2" title={`${the}${lead.planet} leads your year`} intro={`From one birthday to the next, astrologers let one planet lead. Yours is ${the.toLowerCase()}${lead.planet} until ${long(lead.until).replace(/^\w+, /, "")}, so the readings it takes part in count for a little more.`}>
          <p className="pp-more">{`This is a ${ORDINAL[lead.house]} house year, which puts extra attention on ${yourHouse(lead.house)}.`}</p>
          {led.length > 0 && <div className="pp-rows">{led.map((x) => <button key={x.id} type="button" className="pp-row pp-small" onClick={() => show(x.id)}><span className="pp-name"><b>{x.r.title}</b><small>{x.t.transitPlanet} and your {natalPointsLabel(x.t)}</small></span></button>)}</div>}
        </Panel>
      )}
      {bodies.length > 0 && (
        <Panel id="pp-sky" tone="s0" title={now ? "Where the planets are now" : "Where the planets were"} intro={noTime ? "A birth time would show which part of your life each one is passing through, and what the sky is doing to your Moon." : `This is the sky for ${long(date)}, and the part of your chart each planet is passing through.`}>
          <div className="pp-facts">
            {bodies.map((b) => {
              const h = noTime ? null : houseAt(b.absPosition, houses);
              return (
                <Fact key={b.name} name={b.name} small={h ? `${ORDINAL[h]} house: ${yourHouse(h)}` : undefined} right={SIGN_FULL[b.sign] ?? b.sign}>
                  <p>{SKY_MEANS[b.name]}{b.retrograde && " It's retrograde, so it looks like it's moving backward."}</p>
                </Fact>
              );
            })}
          </div>
        </Panel>
      )}
    </>
  );
}
