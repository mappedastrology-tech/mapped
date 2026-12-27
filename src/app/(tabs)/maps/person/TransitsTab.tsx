"use client";

/** Today's sky and their chart: the fast planets for the week, the slow ones for the year. */
import { natalPointsLabel } from "@/lib/transitFormat";
import { HOUSE_TITLE, ORDINAL, aboutThem } from "@/lib/chartWheel/words";
import { SLOW, theBody, transitAstrology, transitReading, type TransitReading } from "@/lib/astro/person/transits";
import { VERDICT } from "@/lib/astro/person/areas";
import { OrbitArt } from "./art";
import { Arrow, JumpRow, LinkRows, Panel, Row, type Tone } from "./ui";
import type { Person, Transit } from "./types";

const day = (iso: string, add = 0) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + add); return d.toISOString().slice(0, 10); };
export const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const long = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC", ...(iso.slice(0, 4) !== localToday().slice(0, 4) ? { year: "numeric" } : {}) });

type Read = { t: Transit; r: TransitReading };
const PERSONAL: Record<string, number> = { Sun: 5, Moon: 5, Venus: 4, Mercury: 3, Mars: 3, Saturn: 1.5, Jupiter: 1.5 };
const weight = (t: Transit) => (PERSONAL[t.natalPlanet] ?? 0.5) * Math.max(0.1, 1 - t.orb / 8);
/** Strongest first, and advice for one planet of theirs is given once per list. */
function read(all: Transit[], n: string, slow: boolean): Read[] {
  const said = new Set<string>();
  return all.filter((t) => SLOW.has(t.transitPlanet) === slow).sort((a, b) => weight(b) - weight(a)).flatMap((t) => {
    const r = transitReading(t, n);
    if (!r) return [];
    const idea = said.has(r.idea) ? "" : r.idea;
    said.add(r.idea);
    return [{ t, r: { ...r, idea } }];
  });
}

export function transitsTop(p: Person, all: Transit[] | null, date: string, setDate: (d: string) => void) {
  const slow = all ? read(all, p.first, true) : [], fast = all ? read(all, p.first, false) : [];
  const top = slow.find((x) => PERSONAL[x.t.natalPlanet] >= 3) ?? fast[0] ?? slow[0];
  return {
    art: <OrbitArt sign={p.sun} />,
    step: (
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
    ),
    title: !all ? `${p.first}'s sky` : top ? top.r.title : `A quiet stretch for ${p.first}`,
    line: `This page shows how ${date === localToday() ? "today's" : "that day's"} sky lines up with ${p.first}'s chart.`,
  };
}

export default function TransitsTab({ p, all, date }: { p: Person; all: Transit[]; date: string }) {
  const n = p.first, now = Math.abs(Date.parse(date) - Date.parse(localToday())) < 4 * 86_400_000;
  const row = ({ t, r }: Read) => (
    <Row key={`${t.transitPlanet}|${t.natalPlanet}|${t.aspect}`} name={r.title} right={VERDICT[r.easy ? 0 : 2]}
      small={`${t.transitPlanet} and ${n}'s ${natalPointsLabel(t)}${until(t.endDate, date)}`}>
      <p>{r.text}</p>
      {r.idea && <><h4>{r.easy ? "A nice thing to do" : "How you can help"}</h4><p>{r.idea}</p></>}
      <h4>For the curious</h4>
      <p>
        {transitAstrology(t, n)}
        {!p.noTime && HOUSE_TITLE[t.transitHouse] && ` ${theBody(t.transitPlanet)} is passing through the ${ORDINAL[t.transitHouse]} house of ${n}'s chart, which is about ${lower(aboutThem(t.transitHouse === 5 && p.category !== "partner" ? "Fun and play" : HOUSE_TITLE[t.transitHouse]))}.`}
        {t.transitRetrograde && ` ${t.transitPlanet} looks like it's moving backward right now, which is called retrograde, so this can take longer or come around twice.`}
      </p>
    </Row>
  );
  const list = (id: string, tone: Tone, title: string, intro: string, items: Read[], none: string) => (
    <Panel id={id} tone={tone} title={title} intro={items.length ? intro : none}><LinkRows items={items} render={row} /></Panel>
  );
  return (
    <>
      <JumpRow items={[{ id: "pp-week", label: now ? "This week" : "Around that day" }, { id: "pp-year", label: now ? "This year" : "Around that year" }]} />
      {list("pp-week", "s2", now ? "This week" : "Around that day", "The fast planets set the mood for a few days at a time.", read(all, n, false), "The fast planets are quiet for now.")}
      {list("pp-year", "s1", now ? "This year" : "Around that year", "The slow planets work over months, so these matter more.", read(all, n, true), "The slow planets are leaving this chart alone for now.")}
    </>
  );
}
const lower = (s: string) => (s.startsWith("They ") ? s.replace("They ", "they ") : s.charAt(0).toLowerCase() + s.slice(1));
/** ", until Jan 1", or only the month or the year when the end is far off. */
function until(end: string | undefined, from: string): string {
  if (!end) return "";
  const days = (Date.parse(end) - Date.parse(from)) / 86_400_000;
  if (!(days >= 0)) return "";
  if (days < 1) return ", ending today";
  if (days > 1000) return `, until ${end.slice(0, 4)}`;
  return `, until ${new Date(`${end}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", ...(days > 120 ? { year: "numeric" } : { day: "numeric" }) })}`;
}
