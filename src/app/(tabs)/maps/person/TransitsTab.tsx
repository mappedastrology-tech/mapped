"use client";

/** Today's sky and their chart: the fast planets for the week, the slow ones for the year. */
import { natalPointsLabel } from "@/lib/transitFormat";
import { ORDINAL } from "@/lib/chartWheel/words";
import { SIGN_FULL } from "@/lib/knowledge";
import { HOUSE_SHOWS, SKY_MEANS } from "@/lib/astro/person/fuller";
import { withName } from "@/lib/astro/person/chartLinks";
import { getTransitIntensity } from "@/lib/transitIntensity";
import { strengthWord, waysItShows } from "@/lib/astro/person/transitSigns";
import { SLOW, transitAstrology, transitMeans, transitReading, type TransitReading } from "@/lib/astro/person/transits";
import { linkAngle, VERDICT } from "@/lib/astro/person/areas";
import { OrbitArt } from "./art";
import { Arrow, Behind, Fact, JumpRow, Panel, type Tone } from "./ui";
import type { Body, Cusp, Person, Transit } from "./types";

const day = (iso: string, add = 0) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + add); return d.toISOString().slice(0, 10); };
export const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export const long = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC", ...(iso.slice(0, 4) !== localToday().slice(0, 4) ? { year: "numeric" } : {}) });

type Read = { t: Transit; r: TransitReading };
const PERSONAL: Record<string, number> = { Sun: 5, Moon: 5, Venus: 4, Mercury: 3, Mars: 3, Saturn: 1.5, Jupiter: 1.5 };
const strength = (t: Transit) => getTransitIntensity(t).score;
/** Strongest first, and advice for one planet of theirs is given once per list. */
function read(all: Transit[], n: string, slow: boolean): Read[] {
  const said = new Set<string>();
  return all.filter((t) => SLOW.has(t.transitPlanet) === slow).sort((a, b) => strength(b) - strength(a) || a.orb - b.orb).flatMap((t) => {
    const r = transitReading(t, n);
    if (!r) return [];
    const idea = said.has(r.idea) ? "" : r.idea;
    said.add(r.idea);
    return [{ t, r: { ...r, idea } }];
  });
}

/** A day back, a day on, or any date. */
export const DateStep = ({ date, setDate }: { date: string; setDate: (d: string) => void }) => (
  <>
    <div className="pp-step">
      <button type="button" aria-label="The day before" onClick={() => setDate(day(date, -1))}><Arrow back /></button>
      <label className="pp-pick">{long(date)}
        <input type="date" value={date} aria-label="Pick a date" onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* the browser opens its own */ } }} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </label>
      <button type="button" aria-label="The day after" onClick={() => setDate(day(date, 1))}><Arrow /></button>
    </div>
    {date !== localToday() && <button type="button" className="pp-today" onClick={() => setDate(localToday())}>Back to today</button>}
  </>
);
/** Without a birth time the Moon could be several degrees away, so the sky can't be said to touch it. */
export const withoutMoon = (all: Transit[]): Transit[] => all.flatMap((t) => {
  const met = [t.natalPlanet, ...(t.alsoNatal ?? [])].filter((x) => x !== "Moon");
  return met.length ? [{ ...t, natalPlanet: met[0], alsoNatal: met.slice(1) }] : [];
});

export function transitsTop(p: Person, all: Transit[] | null, date: string, setDate: (d: string) => void) {
  const slow = all ? read(all, p.first, true) : [], fast = all ? read(all, p.first, false) : [];
  const top = slow.find((x) => PERSONAL[x.t.natalPlanet] >= 3) ?? fast[0] ?? slow[0];
  return {
    art: <OrbitArt sign={p.sun} />,
    step: <DateStep date={date} setDate={setDate} />,
    title: !all ? `${p.first}'s sky` : top ? top.r.title : `A quiet stretch for ${p.first}`,
    line: `This page shows how ${date === localToday() ? "today's" : "that day's"} sky lines up with ${p.first}'s chart.`,
  };
}

/** What the word on a reading means, said where the word is. */
export const backward = (planet: string) => `${planet} is retrograde, which means it looks like it's moving backward from here, so this can take longer or come around twice.`;

/** Which house of a chart a spot in the sky falls in. */
export function houseAt(at: number, cusps: Cusp[]): number | null {
  if (cusps.length !== 12) return null;
  const by = [...cusps].sort((a, b) => a.number - b.number), mod = (x: number) => ((x % 360) + 360) % 360;
  return by.find((c, i) => mod(at - c.absPosition) < mod(by[(i + 1) % 12].absPosition - c.absPosition))?.number ?? null;
}

export default function TransitsTab({ p, all, sky, houses, date }: { p: Person; all: Transit[]; sky: Body[]; houses: Cusp[]; date: string }) {
  const n = p.first, now = Math.abs(Date.parse(date) - Date.parse(localToday())) < 4 * 86_400_000;
  const said = new Set<string>(), shown = new Set<string>();
  const fact = ({ t, r }: Read) => {
    // Where a planet is passing through is said once, by its strongest line.
    const house = p.noTime ? 0 : t.transitHouse, first = !said.has(t.transitPlanet), shows = first && HOUSE_SHOWS[house];
    said.add(t.transitPlanet);
    const ways = waysItShows({ ...t, transitHouse: house }, r.easy, n, shown), score = strength(t);
    return (
      <Fact key={`${t.transitPlanet}|${t.natalPlanet}|${t.aspect}`} name={r.title} right={VERDICT[r.easy ? 0 : 2]} small={`${t.transitPlanet} and ${n}'s ${natalPointsLabel(t)}`}>
        <p className="pp-meta">
          {t.startDate && t.endDate && <span>{span(t.startDate, t.endDate, date, t)}</span>}
          <span>{strengthWord(score)}, {score} out of 100</span>
          {ORDINAL[house] && <span>{ORDINAL[house]} house</span>}
          {t.transitRetrograde && <span>Retrograde</span>}
        </p>
        <p>{[r.text, r.idea].filter(Boolean).join(" ")}</p>
        {(shows || strongest(t, date)) && <p>{[shows && `It's likely to show in ${withName(shows, n)}.`, strongest(t, date)].filter(Boolean).join(" ")}</p>}
        {first && t.transitRetrograde && <p>{backward(t.transitPlanet)}</p>}
        {ways.length > 0 && <><h4>Ways it might show up</h4><ul className="pp-ways">{ways.map((w) => <li key={w}>{w}</li>)}</ul></>}
        <Behind name={linkAngle(t)}>
          <p>
            {[transitAstrology(t, n), transitMeans(t, n)].filter(Boolean).join(" ")}
          </p>
        </Behind>
      </Fact>
    );
  };
  const list = (id: string, tone: Tone, title: string, intro: string, items: Read[], none: string) => (
    <Panel id={id} tone={tone} title={title} intro={items.length ? intro : none}>{items.length > 0 && <div className="pp-facts">{items.map(fact)}</div>}</Panel>
  );
  // The Moon changes signs every two or three days, and its time of day isn't known here.
  const planets = sky.filter((b) => b.name !== "Moon");
  return (
    <>
      <JumpRow items={[{ id: "pp-week", label: now ? "This week" : "Around that day" }, { id: "pp-year", label: now ? "This year" : "Around that year" }, ...(planets.length ? [{ id: "pp-sky", label: "The planets" }] : [])]} />
      {list("pp-week", "s2", now ? "This week" : "Around that day", "The fast planets set the mood for days or weeks. Each number is how strong a transit is out of 100, and these score lower because they pass quickly.", read(all, n, false), "The fast planets are quiet for now.")}
      {list("pp-year", "s1", now ? "This year" : "Around that year", "The slow planets work over months or years, so these matter more. The strongest ones come first.", read(all, n, true), "The slow planets are leaving this chart alone for now.")}
      {planets.length > 0 && (
        <Panel id="pp-sky" tone="s0" title={now ? "Where the planets are now" : "Where the planets were"} intro={p.noTime ? `A birth time would show which part of ${n}'s life each one is passing through, and what the sky is doing to ${n}'s Moon.` : `This is the sky for ${long(date)}, and the part of ${n}'s chart each planet is passing through.`}>
          <div className="pp-facts">
            {planets.map((b) => {
              const h = p.noTime ? null : houseAt(b.absPosition, houses);
              return (
                <Fact key={b.name} name={b.name} small={h ? `${ORDINAL[h]} house: ${withName(HOUSE_SHOWS[h], n)}` : undefined} right={SIGN_FULL[b.sign] ?? b.sign}>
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
/** A day, or only the month or the year when the visit is a long one. */
function when(iso: string, from: string, t: Transit): string {
  const wide = t.startDate && t.endDate ? (Date.parse(t.endDate) - Date.parse(t.startDate)) / 86_400_000 : 0;
  if (wide > 1000) return iso.slice(0, 4);
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", ...(wide > 120 ? { year: "numeric" } : { day: "numeric", ...(iso.slice(0, 4) !== from.slice(0, 4) ? { year: "numeric" } : {}) }) });
}
/** "It's strongest around January 3." */
export function strongest(t: Transit, date: string): string {
  if (!t.exactDate) return "";
  const days = (Date.parse(t.exactDate) - Date.parse(date)) / 86_400_000;
  if (Math.abs(days) < 1) return "It's at its strongest today.";
  const at = when(t.exactDate, date, t);
  return at === date.slice(0, 4) ? "This is one of its strongest years." : `It${days > 0 ? "'s" : " was"} strongest around ${at}.`;
}
/** "December 26 to January 1", or only months or years for a long visit. */
export function span(start: string, end: string, date: string, t: Transit): string {
  const [a, b] = [when(start, date, t), when(end, date, t)];
  return a === b ? a : `${a} to ${b}`;
}
