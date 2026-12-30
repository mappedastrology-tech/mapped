"use client";

/** What someone sees after /astrocartography has drawn three of their lines, on the app's own globe. */
import { useMemo, useState } from "react";
import StarGlobe from "@/components/places/StarGlobe";
import "@/components/places/places.css";
import { useTheme } from "@/components/ThemeProvider";
import { ANGLE_IS, PLACE_LINES, whyLine } from "@/lib/astro/places/meanings";
import { LINE_COLORS, litColors, milesWord, strengthOf, type PlaceLine } from "@/lib/astro/places/places";
import type { PlacePick, PlacesResult as Places } from "@/lib/calculators/places";
import type { Born, Visit } from "./ChartTool";
import { Planet, curly } from "./pictures";
import ResultEnd from "./ResultEnd";

const reading = (l: PlaceLine) => PLACE_LINES[l.planet][l.angle];
/** "You stand out here." read about a named city. */
const inCity = (title: string, city: string) => curly(title).replace(/ here\.$/, ` in ${city}.`).replace(/^The people here /, `The people in ${city} `);

export default function PlacesResult({ places, born, visit }: { places: Places; born: Born; visit: Visit }) {
  const { theme } = useTheme(), { picks, more, home, total } = places;
  const [at, setAt] = useState(0), [goTo, setGoTo] = useState<{ lat: number; lng: number } | null>(picks[0] ? { lat: picks[0].city.lat, lng: picks[0].city.lng } : null);
  const colors = useMemo(() => litColors(picks.map((p) => p.line)), [picks]);
  const colorOf = (l: PlaceLine) => LINE_COLORS[colors.get(l.key) ?? 0][theme === "light" ? 0 : 1];
  const lit = useMemo(() => picks.map((p) => ({ key: p.line.key, label: p.line.label, points: p.line.points, color: LINE_COLORS[colors.get(p.line.key) ?? 0][theme === "light" ? 0 : 1], near: p.line.near.slice(0, 3).map((n) => n.city) })), [picks, colors, theme]);
  const pins = useMemo(() => [{ label: "You were born here", lat: born.latitude, lng: born.longitude }], [born]);
  const show = (i: number) => { if (i < 0) return; setAt(i); setGoTo({ lat: picks[i].city.lat, lng: picks[i].city.lng }); };
  const pick = picks[at], r = pick && reading(pick.line);
  const card = (p: PlacePick) => ({ key: p.line.key, art: <Planet name={p.line.planet} />, from: `Your ${p.line.planet} line runs ${milesWord(p.miles)} from ${p.city.name}`, title: inCity(reading(p.line).title, p.city.name).replace(/\.$/, ""), reads: curly(reading(p.line).feel.split(/(?<=\.) /)[0]), fades: curly(reading(p.line).feel.split(/(?<=\.) /)[1] ?? `Good for: ${reading(p.line).goodFor}`) });

  return (
    <>
      <section className="calc-panel calc-places pl" id="result" tabIndex={-1}>
        <div className="calc-sky">
          <StarGlobe theme={theme} lit={lit} focus={pick?.line.key ?? null} others={[]} pins={pins} goTo={goTo} onPick={(k) => show(picks.findIndex((p) => p.line.key === k))} />
          <div className="pl-chips" role="group" aria-label="Your three lines">
            {picks.map((p, i) => <button key={p.line.key} type="button" aria-pressed={i === at} style={{ "--c": colorOf(p.line) } as React.CSSProperties} onClick={() => show(i)}><i />{p.line.planet}</button>)}
          </div>
        </div>
        {pick && r && <div className="calc-place" aria-live="polite">
          <p className="mh-eb">Your {pick.line.planet} line, {pick.city.name}</p>
          <h2>{inCity(r.title, pick.city.name)}</h2>
          <p>{curly(r.feel)}</p>
          <p className="calc-try"><b>Good for:</b> {curly(r.goodFor)}</p>
          <p>{curly(r.watch)}</p>
          <p className="calc-term">{curly(whyLine(pick.line.planet, pick.line.angle))} The line runs {milesWord(pick.miles)} from {pick.city.name}, which Mapped counts as {strengthOf(pick.miles)!.toLowerCase()}.</p>
          {visit.clockNote && <p className="calc-unsure">{visit.clockNote}</p>}
        </div>}
      </section>

      {home && <section className="calc-panel brass" id="home">
        <p className="mh-eb">Where you were born</p>
        <h2>Your closest line to {born.city} is {home.line.planet === "Sun" || home.line.planet === "Moon" || home.line.planet === "North Node" ? "the " : ""}{home.line.planet}.</h2>
        <p>It runs {milesWord(home.miles)} away and touches {ANGLE_IS[home.line.angle].part.toLowerCase()}. {curly(PLACE_LINES[home.line.planet].is)}.</p>
      </section>}

      <ResultEnd visit={visit} from="astrocartography"
        member={{ title: "Your whole map is in the app.", text: "Open Places in Connections to see all of your lines, and to check any city.", href: "/maps", button: "Open my places" }}
        title={`Your map has ${total - picks.length} more lines.`} intro={`This page shows three of your ${total}. The whole map is part of Mapped+, and every new account gets seven days of it free, with no card.`}
        cards={more.slice(0, 3).map(card)}
        heading="Open your whole map free for seven days." button="Open my whole map"
        inside={[`All ${total} of your lines, on a globe you can turn`, "Your best cities for love, home, work and a fresh start", "What any city in the world may bring out in you", "Your birth chart, which stays free after the seven days"]}
        fine="We’ll fill in the birthday, time and city you just gave. After seven days your account becomes a free one, and nothing is charged. Accounts are for people 18 and over." />
    </>
  );
}
