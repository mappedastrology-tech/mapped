"use client";

/**
 * Places: where in the world each planet was rising, setting, overhead or
 * underfoot at the minute you were born, on a globe you can turn.
 *
 * It opens on a question ("Where might love come easier?") rather than on 44
 * lines, says what a line may mean for someone's life before it says why, and
 * keeps the whole set one tap away under "Every line". The globe
 * is an old star chart in a brass ring, with coasts made of stars.
 */
import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import { ANGLE_IS, PLACE_LINES, PLACE_QUESTIONS, whyLine, type PlaceAngle } from "@/lib/astro/places/meanings";
import { PLACE_COUNTRIES } from "@/lib/astro/places/cities";
import { citiesFor, colorIndex, firstLine, LINE_COLORS, lineKey, linesNear, litColors, milesFrom, milesWord, nearestCity, PLACE_PLANETS, readLines, strengthOf, type PlaceLine, type RawLine } from "@/lib/astro/places/places";
import { Arrow, Behind, Lead, Panel, Row, Sub, Wait } from "@/app/(tabs)/maps/person/ui";
import StarGlobe from "./StarGlobe";
import type { GlobeLine, GlobePin } from "./globe";
import "@/app/(tabs)/maps/person/person.css";
import "./places.css";

const EVERY = "every";
const listed = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);
const capital = (t: string) => t[0].toUpperCase() + t.slice(1);
const first = (name: string) => name.split(",")[0];
const readingOf = (l: PlaceLine) => PLACE_LINES[l.planet][l.angle];
/** "It runs near Edinburgh, Dublin and London." */
function whereItRuns(l: PlaceLine): string {
  const near = l.near.filter((n) => n.miles <= 350).slice(0, 3).map((n) => n.city.name);
  if (near.length) return `It runs near ${listed(near)}.`;
  return l.near[0] ? `The closest big city on our list is ${l.near[0].city.name}, ${milesWord(l.near[0].miles)} away.` : "It runs far from every city on our list, mostly over open water or empty land.";
}

/** What the lines near one place may mean there. Used for your city and for each place you've lived. */
export function LinesHere({ lat, lng, lines, max = 5 }: { lat: number; lng: number; lines: PlaceLine[]; max?: number }) {
  const near = linesNear(lat, lng, lines).slice(0, max);
  if (!near.length) return <p className="pp-more">None of your lines comes within 700 miles of here. Astrologers would call that a neutral place, where the rest of your chart matters more than the map.</p>;
  return (
    <div className="pp-rows">
      {near.map(({ line, miles }) => {
        const r = readingOf(line);
        return (
          <Row key={line.key} plain name={r.title} small={`${line.planet}, ${milesWord(miles)} away`} right={strengthOf(miles)}>
            <p>{r.feel}</p><p>{PLACE_LINES[line.planet].live}</p>
          </Row>
        );
      })}
    </div>
  );
}

export interface Crossing { planet1: string; angle1: string; planet2: string; angle2: string; lat: number; lng: number }
export interface PlacesViewProps {
  raw: RawLine[] | null; crossings: Crossing[]; busy: boolean; failed: boolean;
  /** False when the birth date, time or place is missing: the lines can't be drawn without all three. */
  ready: boolean;
  theme: "light" | "dark";
  born: { lat: number; lng: number } | null;
  city: { name: string; lat: number; lng: number } | null;
  lived: (lines: PlaceLine[]) => ReactNode; livedPins: GlobePin[];
  onBack: () => void; onCity: () => void; onEdit: () => void; onRetry: () => void;
}

export default function PlacesView({ raw, crossings, busy, failed, ready, theme, born, city, lived, livedPins, ...on }: PlacesViewProps) {
  const header = useHeaderHeight(), sky = useRef<HTMLElement>(null);
  const lines = useMemo(() => readLines(raw ?? []), [raw]);
  const byKey = useMemo(() => new Map(lines.map((l) => [l.key, l])), [lines]);
  const groups = useMemo(() => new Map(PLACE_QUESTIONS.map((q) => [q.id, q.lines.flatMap(([p, a]) => byKey.get(lineKey(p, a)) ?? [])])), [byKey]);

  const [ask, setAsk] = useState(PLACE_QUESTIONS[0].id);
  const [planet, setPlanet] = useState("Venus");
  const [picked, setPicked] = useState<{ lit: string[]; focus: string | null } | null>(null);
  const [several, setSeveral] = useState(false);
  const [goTo, setGoTo] = useState<{ lat: number; lng: number } | null>(null);
  const [country, setCountry] = useState("");
  const [allCities, setAllCities] = useState(false);
  const [said, setSaid] = useState("");

  const every = ask === EVERY, question = PLACE_QUESTIONS.find((q) => q.id === ask);
  const group = useMemo(() => (every ? lines.filter((l) => l.planet === planet) : groups.get(ask) ?? []), [every, lines, planet, groups, ask]);
  // Until something is tapped, the question's own best line is the lit one.
  const start = useMemo(() => firstLine(group), [group]);
  const lit = useMemo(() => picked?.lit ?? (start ? [start.key] : []), [picked, start]);
  const focus = picked ? picked.focus : start?.key ?? null;
  const line = focus ? byKey.get(focus) : undefined;

  const show = (l: PlaceLine | undefined, at?: { lat: number; lng: number }) => {
    if (!l) return;
    const near = at ?? l.near[0]?.city;
    const mid = l.points[Math.floor(l.points.length * 0.62)];
    setGoTo(near ? { lat: near.lat, lng: near.lng } : { lat: mid[0], lng: mid[1] });
    setSaid(`${l.label} is lit. ${readingOf(l).title}`);
  };
  // Before the first tap the globe faces the line it opened on.
  const opening = useMemo(() => { const c = start?.near[0]?.city; return c ? { lat: c.lat, lng: c.lng } : null; }, [start]);

  const light = (key: string, at?: { lat: number; lng: number }) => {
    const l = byKey.get(key);
    if (!l) return;
    if (every) setPlanet(l.planet);
    if (several && lit.includes(key) && focus === key && !at) {
      const rest = lit.filter((k) => k !== key);
      setPicked({ lit: rest, focus: rest[rest.length - 1] ?? null });
      setSaid(`${l.label} is off.`);
      return;
    }
    setPicked({ lit: several ? [...lit.filter((k) => k !== key), key] : [key], focus: key });
    show(l, at);
  };
  const up = () => { if ((sky.current?.getBoundingClientRect().top ?? 0) < header) sky.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); };
  const askFor = (id: string) => {
    setAsk(id); setAllCities(false); up();
    if (id === EVERY) { const l = line ?? lines[0]; if (l) { setPlanet(l.planet); setPicked({ lit: several ? lit : [l.key], focus: l.key }); } return; }
    const l = firstLine(groups.get(id) ?? []);
    if (l) { setPicked({ lit: [l.key], focus: l.key }); show(l); }
  };
  /** The next planet keeps the part of life you were reading about, so you can click through and compare. */
  const askPlanet = (p: string) => {
    const l = byKey.get(lineKey(p, line?.angle ?? "DSC")) ?? lines.find((x) => x.planet === p);
    setPlanet(p);
    if (l) { setPicked({ lit: several ? [...lit.filter((k) => k !== l.key), l.key] : [l.key], focus: l.key }); show(l); }
  };
  const oneOrMore = () => { if (several && focus) setPicked({ lit: [focus], focus }); setSeveral(!several); };

  const dark = theme === "dark" ? 1 : 0;
  // Every line on show gets a color of its own, and keeps it while you click through this question.
  const colors = useMemo(() => litColors([...group, ...lit.flatMap((k) => byKey.get(k) ?? []).filter((l) => !group.includes(l))]), [group, lit, byKey]);
  const colorOf = (l: PlaceLine) => LINE_COLORS[colors.get(l.key) ?? colorIndex(l.planet, l.angle)][dark];
  const globe = useMemo(() => {
    const draw = (l: PlaceLine): GlobeLine => ({ key: l.key, label: l.label, points: l.points, color: LINE_COLORS[colors.get(l.key) ?? colorIndex(l.planet, l.angle)][dark], near: l.near.filter((n) => n.miles <= 350).map((n) => n.city) });
    return { lit: lit.flatMap((k) => byKey.get(k) ?? []).map(draw), others: group.filter((l) => !lit.includes(l.key)).map(draw) };
  }, [lit, group, byKey, colors, dark]);
  const pins = useMemo(() => [
    ...(city ? [{ label: "You", lat: city.lat, lng: city.lng }] : []),
    ...(born ? [{ label: "Born", lat: born.lat, lng: born.lng }] : []),
    ...livedPins,
  ], [city, born, livedPins]);

  const cities = useMemo(() => citiesFor(group, country || null), [group, country]);
  // Only the crossings near somewhere on the list. The rest are out at sea.
  const meets = useMemo(() => {
    const from = city ?? born;
    return crossings.flatMap((x) => {
      const a = byKey.get(lineKey(x.planet1, x.angle1)), b = byKey.get(lineKey(x.planet2, x.angle2)), near = nearestCity(x.lat, x.lng);
      return a && b && near.miles <= 700 ? [{ lat: x.lat, lng: x.lng, a, b, miles: near.miles, city: near.city.name, far: from ? milesFrom(from.lat, from.lng, [[x.lat, x.lng]]) : 0 }] : [];
    }).sort((x, y) => x.far - y.far).slice(0, 8);
  }, [crossings, byKey, city, born]);

  const top = (
    <header className="pl-top">
      <button type="button" className="pl-back" onClick={on.onBack}><Arrow back />Back</button>
      <h1>Places</h1>
    </header>
  );
  const shell = (body: ReactNode) => <main className="pp pl" style={{ "--pp-top": `${header}px` } as CSSProperties}>{top}{body}</main>;
  const note = (text: string, action: string, run: () => void) => shell(<div className="pp-s2"><div className="pp-wait"><p>{text}</p><button type="button" className="pp-btn" onClick={run}>{action}</button></div></div>);
  if (!ready) return note("Places needs your birth date, birth time and birthplace. A few minutes’ difference moves every line, so we don’t guess.", "Add them", on.onEdit);
  if (failed) return note("Your map didn’t load. Check your connection and try again.", "Try again", on.onRetry);
  if (busy || !raw) return shell(<Wait>Finding your lines</Wait>);

  const chip = (l: PlaceLine, name: string) => (
    <button key={l.key} type="button" aria-pressed={lit.includes(l.key)} className={focus === l.key ? "pl-on" : undefined} style={{ "--c": colorOf(l) } as CSSProperties} onClick={() => light(l.key)}><i aria-hidden="true" />{name}</button>
  );
  const r = line && readingOf(line);
  // Two lines of the same planet can answer one question, so each chip says which it is.
  const twice = (l: PlaceLine) => group.filter((g) => g.planet === l.planet).length > 1;

  return shell(
    <>
      <nav className="pl-ask" aria-label="What to look for">
        {PLACE_QUESTIONS.map((q) => <button key={q.id} type="button" aria-pressed={ask === q.id} onClick={() => askFor(q.id)}>{q.label}</button>)}
        <button type="button" aria-pressed={every} onClick={() => askFor(EVERY)}>Every line</button>
      </nav>
      <div className="pl-two">
        <section ref={sky} className="pl-sky" aria-label="Your globe">
          <h2>{every ? "Every line on your map" : question?.ask}</h2>
          <StarGlobe theme={theme} lit={globe.lit} others={globe.others} focus={focus} pins={pins} goTo={goTo ?? opening} onPick={light} />
          {every && <div className="pl-planets" role="group" aria-label="Planets">
            {PLACE_PLANETS.map((p) => <button key={p} type="button" aria-pressed={planet === p} onClick={() => askPlanet(p)}>{p}</button>)}
          </div>}
          <div className="pl-chips" role="group" aria-label="Lines">
            {group.map((l) => chip(l, every ? ANGLE_IS[l.angle].part : twice(l) ? l.label : l.planet))}
          </div>
          <button type="button" className="pl-several" aria-pressed={several} onClick={oneOrMore}>{several ? "Back to one at a time" : "Light up more than one"}</button>
          <p className="sr-only" aria-live="polite" aria-atomic="true">{said}</p>
        </section>

        <div className="pl-read">
          {line && r ? (
            <Panel tone="s1" title={r.title} intro={line.label}>
              <Lead>{r.feel}</Lead>
              <p className="pp-more">{whereItRuns(line)}</p>
              <div className="pp-two">
                <div><em>Good for</em><span>{r.goodFor}</span></div>
                <div><em>Watch for</em><span>{r.watch}</span></div>
              </div>
              <div className="pp-two pl-stay">
                <div><em>On a trip</em><span>{PLACE_LINES[line.planet].trip}</span></div>
                <div><em>If you live there</em><span>{PLACE_LINES[line.planet].live}</span></div>
              </div>
              <Behind name="Why it says this"><p>{whyLine(line.planet, line.angle as PlaceAngle)}</p></Behind>
            </Panel>
          ) : <Panel tone="s1" title="Pick a line"><p className="pp-more">Tap a line on the globe or a name under it to read what that part of the world may bring out in you.</p></Panel>}

          <Panel tone="s2" title={every ? `Cities near your ${planet} lines` : `Cities for ${question?.label.toLowerCase()}`} intro="The strongest are at the top. Tap one to see it on the globe.">
            <label className="pl-where">Show cities in
              <select value={country} onChange={(e) => { setCountry(e.target.value); setAllCities(false); }}>
                <option value="">every country</option>
                {PLACE_COUNTRIES.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </label>
            {cities.length ? (
              <div className="pp-rows">
                {cities.slice(0, allCities ? 15 : 6).map(({ city: c, line: l, miles }) => (
                  <button key={c.name} type="button" className="pp-row" onClick={() => { light(l.key, c); up(); }}>
                    <span className="pl-dot" style={{ background: colorOf(l) }} aria-hidden="true" />
                    <span className="pp-name"><b>{c.name}</b><small>{l.label}, {milesWord(miles)} away</small></span>
                    <i>{strengthOf(miles)}</i>
                  </button>
                ))}
              </div>
            ) : <p className="pp-more">None of these lines comes within 700 miles of a city we list{country ? " there" : ""}.</p>}
            {cities.length > 6 && !allCities && <button type="button" className="pp-btn" onClick={() => setAllCities(true)}>Show more cities</button>}
          </Panel>
        </div>
      </div>

      <Panel tone="s3" title={city ? `Where you live, ${first(city.name)}` : "Where you live"} intro={city ? "The lines that reach you now, closest first." : undefined}>
        {city ? <LinesHere lat={city.lat} lng={city.lng} lines={lines} /> : <p className="pp-more">Add your city to see which of your lines reach it.</p>}
        <button type="button" className="pp-btn" onClick={on.onCity}>{city ? "Change your city" : "Add your city"}</button>
      </Panel>

      <Panel tone="s0" title="Places you’ve lived" intro="Add a place to see which lines were near you there.">{lived(lines)}</Panel>

      {meets.length > 0 && (
        <Panel tone="s1" title="Where two lines cross" intro={`Astrologers read a crossing as both lines at once. These are the closest to ${city ? first(city.name) : "where you were born"}.`}>
          <div className="pp-rows">
            {meets.map((x) => (
              <Row key={`${x.a.key}${x.b.key}`} plain name={`${x.a.planet} and ${x.b.planet}`} small={`${capital(milesWord(x.miles))} from ${x.city}`}>
                {[x.a, x.b].map((l) => <div key={l.key}><h4>{l.label}</h4><p>{readingOf(l).title} {readingOf(l).feel}</p></div>)}
                <button type="button" className="pp-btn" onClick={() => { setSeveral(true); setAsk(EVERY); setPlanet(x.b.planet); setPicked({ lit: [x.a.key, x.b.key], focus: x.b.key }); setGoTo({ lat: x.lat, lng: x.lng }); up(); }}>Show it on the globe</button>
              </Row>
            ))}
          </div>
        </Panel>
      )}

      <Panel tone="s2" title="How this map works">
        <Lead>At the minute you were born, each planet was rising in one part of the world, setting in another, high overhead in a third and under the ground in a fourth.</Lead>
        <p className="pp-more">Join up the places where the same thing was happening and you get a line. A line is Strong within 150 miles and Noticeable within 350. Some astrologers count lines up to 700 miles away, so we call those Faint.</p>
        <Sub>What it can&rsquo;t tell you</Sub>
        <p>A line can&rsquo;t promise love, money or a good year, and no place is off limits because of one. If your birth time is off by 4 minutes, every line moves about 70 miles at the equator and less toward the poles.</p>
      </Panel>
    </>,
  );
}
