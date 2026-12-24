"use client";

/**
 * ChartSlices — the birth chart wheel, wherever a chart is shown.
 *
 * It opens as twelve slices, one for each part of life. Tapping a slice turns
 * the wheel to it and moves in close, where crowded planets spread out with
 * their names and a line to their exact degree. The panel below says what the
 * slice or the planet means.
 *
 * Without a birth time there are no houses and no rising sign, so the slices
 * are the twelve signs instead.
 */

import { useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { SIGN_NAMES, ZODIAC_SVG_FILES } from "@/components/ChartWheel";
import { useTurn } from "@/components/learn/blocks/SkyWheel";
import {
  SIGN_ORDER, mod360, openMiddle, packSlice, polar, sectorPath, signKeyOf, sliceIndexOf, slicesOf, spanDeg, spreadBodies, turnDeg, wordArc,
  type Slice, type WheelBody, type WheelCusp,
} from "@/lib/chartWheel/geometry";
import { HOUSE_TITLE, HOUSE_WORD, ORDINAL, aboutThem, getsAlong, houseReading, planetReading, signReading } from "@/lib/chartWheel/words";
import "./chartSlices.css";

interface Aspect { p1Name: string; p2Name: string; aspect: string }

const PLANET_ART: Record<string, { src: string; scale?: number }> = {
  Sun: { src: "/images/learn/almanac-sunday-sun.webp", scale: 1.25 },
  Moon: { src: "/moons/full-moon.webp", scale: 1.16 },
  Mercury: { src: "/planets/mercury.webp" }, Venus: { src: "/planets/venus.webp" }, Mars: { src: "/planets/mars.webp" },
  Jupiter: { src: "/planets/jupiter.webp" }, Saturn: { src: "/planets/saturn.webp", scale: 1.36 },
  Uranus: { src: "/planets/uranus.webp" }, Neptune: { src: "/planets/neptune.webp" }, Pluto: { src: "/planets/pluto.webp" },
};
/** The smaller points are symbols; they have no painting. */
const POINT_GLYPH: Record<string, string> = {
  Chiron: "⚷", "North Node": "☊", "South Node": "☋", Lilith: "⚸",
  Ceres: "⚳", Pallas: "⚴", Juno: "⚵", Vesta: "⚶", "Part of Fortune": "⊗", Vertex: "Vx",
};
const SHORT: Record<string, string> = { "Part of Fortune": "Fortune", "North Node": "N. Node", "South Node": "S. Node" };
const GLYPH_FONT = "'Noto Sans Symbols', 'Noto Sans Symbols 2', 'Segoe UI Symbol', serif";

const CX = 195, CY = 196, RIM = 190;
const FAR_CY = 444, FAR_R = 430;
/** Half the width of sky the close-up shows, in degrees. */
const HALF_VIEW = 27;

const finite = <T extends { absPosition: number }>(l?: T[] | null) => (l || []).filter((p) => p && typeof p.absPosition === "number" && isFinite(p.absPosition));
const degreeOf = (d: number) => `${Math.floor(mod360(d) % 30)}°`;
const signName = (d: number) => SIGN_NAMES[signKeyOf(d)];

/** Whole-sign cusps sit at 0° of each sign, so house 1's cusp isn't the exact rising degree. */
const isWholeSign = (houses: WheelCusp[]) => houses.length === 12 && houses.every((h) => mod360(h.absPosition) % 30 < 0.005);

function Body({ body, x, y, size, minor }: { body: WheelBody; x: number; y: number; size: number; minor: boolean }) {
  const art = PLANET_ART[body.name];
  if (minor || !art) {
    const g = POINT_GLYPH[body.name] ?? body.name[0];
    return (
      <>
        <circle cx={x} cy={y} r={size / 2} fill="var(--cs-band)" />
        <text x={x} y={y + size * 0.04} textAnchor="middle" dominantBaseline="central" fontSize={size * (g.length > 1 ? 0.5 : 0.72)} fill="var(--cs-band-ink)" style={{ fontFamily: GLYPH_FONT }}>
          {g.length > 1 ? g : g + "\uFE0E"}
        </text>
      </>
    );
  }
  const w = size * (art.scale ?? 1);
  return <image href={art.src} x={x - w / 2} y={y - w / 2} width={w} height={w} />;
}

/** SVG groups that behave like buttons, for a mouse, a finger or a keyboard. */
const tap = (label: string, go: () => void) => ({
  role: "button", tabIndex: 0, "aria-label": label, className: "cs-tap", onClick: go,
  onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } },
});

export default function ChartSlices({ planets, houses, ascendant, points, aspects, onReadMore, someoneElse = false }: {
  planets: WheelBody[];
  /** Twelve cusps, or empty when the birth time is unknown. */
  houses: WheelCusp[];
  /** Exact rising degree, when known. Needed for whole-sign charts. */
  ascendant?: number | null;
  /** Chiron, the Nodes and the other small points. Hidden until asked for. */
  points?: WheelBody[];
  aspects?: Aspect[];
  /** Opens the longer reading for a planet, where the page has one. */
  onReadMore?: (planet: string) => void;
  /** A chart in Connections: the words say "their" instead of "your". */
  someoneElse?: boolean;
}) {
  const say = (text: string) => (someoneElse ? aboutThem(text) : text);
  const wordOf = (house: number) => (someoneElse && house === 1 ? "Them" : HOUSE_WORD[house]);
  const uid = useId().replace(/:/g, "");
  const [open, setOpen] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [showPoints, setShowPoints] = useState(false);
  const [touched, setTouched] = useState(false);
  const [drag, setDrag] = useState(0);
  const dragFrom = useRef<number | null>(null);
  const dragged = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);

  const cusps = finite(houses);
  const timed = cusps.length === 12;
  const rising = !timed ? null : ascendant != null && isFinite(ascendant) ? ascendant : isWholeSign(cusps) ? null : cusps[0].absPosition;
  /** Whole-sign charts: the rising degree falls inside house 1, so its line stays clear of the planets there. */
  const onCusp = rising != null && Math.abs(turnDeg(cusps[0].absPosition, rising)) < 0.05;
  const zero = rising ?? (timed ? cusps[0].absPosition : 0);

  const main = finite(planets);
  const minor = finite(points).filter((p) => POINT_GLYPH[p.name]);
  const shown = showPoints ? [...main, ...minor] : main;
  const isMinor = (name: string) => !PLANET_ART[name];

  const slices = slicesOf(cusps);
  const inSlice = (i: number, from = shown) => from.filter((b) => sliceIndexOf(slices, b.absPosition) === i)
    .sort((a, b) => spanDeg(slices[i].start, a.absPosition) - spanDeg(slices[i].start, b.absPosition));
  const busiest = slices.reduce((best, _, i) => (inSlice(i, main).length > inSlice(best, main).length ? i : best), 0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const spread = useMemo(() => spreadBodies(shown, 11), [planets, points, showPoints]);
  const spreadAt = (name: string) => spread.find((b) => b.name === name)?.at;

  const focusOf = (i: number, name: string | null): number => {
    const own = name ? spreadAt(name) : undefined;
    if (own != null) return mod360(own);
    const s = slices[i], mid = s.start + spanDeg(s.start, s.end) / 2;
    const at = inSlice(i).map((b) => spreadAt(b.name) as number);
    return mod360(at.length ? mid + at.reduce((sum, d) => sum + turnDeg(mid, d), 0) / at.length : mid);
  };
  const turned = useTurn(open == null ? focusOf(busiest, null) : focusOf(open, picked));

  const goTo = (i: number | null, name: string | null = null) => {
    setTouched(true);
    setOpen(i);
    setPicked(name);
    // Say what opened to a screen reader, without moving the page.
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
  };
  const step = (by: number) => { if (open != null) goTo((open + by + 12) % 12); };

  const sliceWord = (s: Slice) => (s.house ? wordOf(s.house) : SIGN_NAMES[s.key]);
  const sliceLabel = (i: number) => {
    const s = slices[i], names = inSlice(i).map((b) => b.name);
    const what = s.house ? `${ORDINAL[s.house]} house, ${say(HOUSE_TITLE[s.house])}` : SIGN_NAMES[s.key];
    return `${what}. ${names.length ? names.join(", ") : "No planets"}`;
  };

  const whole = () => {
    const xy = polar(CX, CY, zero);
    return (
      <svg viewBox="0 0 390 392" role="group" aria-label="Birth chart wheel, twelve slices" className={touched ? "cs-back" : undefined}>
        {SIGN_ORDER.map((s, i) => {
          const at = openMiddle(i * 30, i * 30 + 30, rising);
          return (
            <g key={s}>
              <path d={sectorPath(xy, i * 30, i * 30 + 30, RIM, 166)} fill="var(--cs-band)" stroke="var(--cs-gap)" strokeWidth="1.5" />
              <defs><path id={`${uid}s${i}`} d={wordArc(xy, CY, at, 177.5, 10)} /></defs>
              <text fontSize="10" fontWeight="700" letterSpacing=".09em" fill="var(--cs-band-ink)" textAnchor="middle">
                <textPath href={`#${uid}s${i}`} startOffset="50%">{SIGN_NAMES[s].toUpperCase()}</textPath>
              </text>
            </g>
          );
        })}
        {slices.map((s, i) => {
          const list = inSlice(i), own = list.filter((b) => !isMinor(b.name)).length;
          const on = i === busiest && own > 0;
          const w = spanDeg(s.start, s.end), mid = s.start + w / 2;
          const fill = on ? "--cs-on" : own ? (i % 2 ? "--cs-b" : "--cs-a") : i % 2 ? "--cs-b0" : "--cs-a0";
          const ink = on ? "var(--cs-on-ink)" : "var(--cs-ink)";
          const word = s.house ? wordOf(s.house) : "";
          const room = ((w * Math.PI) / 180) * 150 - 6;
          const size = Math.min(12.5, (room / Math.max(1, word.length)) * 1.75);
          const packed = packSlice(s.start, s.end, list.length, s.house ? undefined : { outer: 158, inner: 60, max: 32, min: 9 });
          // Near the poles some houses are only a few degrees wide; their number sits further out, where it fits.
          const [nx, ny] = xy(mid, Math.min(142, Math.max(57.5, 13 / ((w * Math.PI) / 180))));
          return (
            <g key={s.key} {...tap(sliceLabel(i), () => goTo(i))}>
              <path className="cs-fill cs-ring" d={sectorPath(xy, s.start, s.end, 163, 48)} fill={`var(${fill})`} stroke="var(--cs-gap)" strokeWidth="2.5" />
              {word && size >= 8.5 && (
                <>
                  <defs><path id={`${uid}w${i}`} d={wordArc(xy, CY, openMiddle(s.start, s.end, rising), 152, size)} /></defs>
                  <text fontSize={size} fontWeight="700" fill={ink} textAnchor="middle"><textPath href={`#${uid}w${i}`} startOffset="50%">{word}</textPath></text>
                </>
              )}
              {s.house && <text x={nx} y={ny} fontSize="11.5" fontWeight="700" fill={ink} textAnchor="middle" dominantBaseline="central">{s.house}</text>}
              {packed.map((p) => { const [x, y] = xy(p.at, p.r); const b = list[p.index]; return <g key={b.name} data-body={b.name}><Body body={b} x={x} y={y} size={p.size} minor={isMinor(b.name)} /></g>; })}
            </g>
          );
        })}
        {shown.map((b) => { const [x, y] = xy(b.absPosition, 166); return <circle key={b.name} data-dot={b.name} cx={x} cy={y} r={isMinor(b.name) ? 2 : 3} fill="var(--cs-ink)" stroke="var(--cs-gap)" strokeWidth="1.2" pointerEvents="none" />; })}
        {rising != null && <path d={`M${xy(rising, RIM)}L${xy(rising, onCusp ? 48 : 142)}`} stroke="var(--cs-on)" strokeWidth="3.4" pointerEvents="none" data-rising />}
        <circle cx={CX} cy={CY} r="46" fill="var(--cs-mid)" />
        <text x={CX} y={timed ? 186 : 190} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--cs-ink)">{timed ? "Rising sign" : "Birth time"}</text>
        <text x={CX} y={timed ? 209 : 206} textAnchor="middle" fontSize={timed ? (signName(zero).length > 8 ? 18 : 23) : 10.5} fontWeight={timed ? 400 : 600} fill={timed ? "var(--cs-lead)" : "var(--cs-ink)"} style={timed ? { fontFamily: "var(--font-display)" } : undefined}>
          {timed ? signName(rising ?? cusps[0].absPosition) : "not known"}
        </text>
      </svg>
    );
  };

  const close = (i: number) => {
    const focus = turned + drag;
    const xy = polar(CX, FAR_CY, focus, 90), small = polar(CX, 318, zero);
    const near = (d: number, by: number) => Math.abs(turnDeg(focus, d)) < by;
    // Neighbors are quieter, and everything fades out at the edges instead of being cut in half.
    const visible = spread.filter((b) => near(b.at, 35));
    const fade = (b: { at: number; absPosition: number }) => Math.min(1, Math.max(0, (35 - Math.abs(turnDeg(focus, b.at))) / 5)) * (sliceIndexOf(slices, b.absPosition) === i ? 1 : 0.68);
    const degPerPx = 180 / Math.PI / 411;
    return (
      <svg viewBox="0 0 390 392" role="group" aria-label={`Close-up of ${sliceWord(slices[i])}`} className="cs-in">
        {SIGN_ORDER.map((s, k) => {
          const from = turnDeg(focus, k * 30), a = Math.max(from, -HALF_VIEW), b = Math.min(from + 30, HALF_VIEW);
          if (Math.abs(turnDeg(focus, k * 30 + 15)) > 50) return null;
          const name = SIGN_NAMES[s].toUpperCase(), room = (b - a) / degPerPx;
          const size = [15, 11.5].find((f) => name.length * f * 0.86 < room - 8);
          const [gx, gy] = xy(focus + (a + b) / 2, 411);
          return (
            <g key={s}>
              <path d={sectorPath(xy, k * 30, k * 30 + 30, FAR_R, 392)} fill="var(--cs-band)" stroke="var(--cs-close)" strokeWidth="2" />
              <path d={sectorPath(xy, k * 30, k * 30 + 30, 392, 375)} fill={k % 2 ? "var(--cs-ruler)" : "transparent"} />
              {size ? (
                <>
                  <defs><path id={`${uid}c${k}`} d={wordArc(xy, FAR_CY, focus + (a + b) / 2, 411, size)} /></defs>
                  <text fontSize={size} fontWeight="700" letterSpacing=".14em" fill="var(--cs-band-ink)" textAnchor="middle"><textPath href={`#${uid}c${k}`} startOffset="50%">{name}</textPath></text>
                </>
              ) : room > 26 && (
                <>
                  <mask id={`${uid}m${k}`} style={{ maskType: "alpha" }}><image href={ZODIAC_SVG_FILES[s]} x={gx - 10} y={gy - 10} width="20" height="20" /></mask>
                  <rect x={gx - 10} y={gy - 10} width="20" height="20" fill="var(--cs-band-ink)" mask={`url(#${uid}m${k})`} />
                </>
              )}
            </g>
          );
        })}
        {Array.from({ length: 73 }, (_, k) => Math.round(focus) - 36 + k).map((d) => (
          <path key={d} d={`M${xy(d, 392)}L${xy(d, 392 - (d % 10 === 0 ? 13 : d % 5 === 0 ? 9 : 5))}`} stroke="var(--cs-ink)" strokeOpacity=".6" />
        ))}
        {slices.map((s, k) => {
          const w = spanDeg(s.start, s.end), from = turnDeg(focus, s.start), to = from + w;
          if (from > 80 || to < -80) return null;
          // Centre the word on the part of the band you can see.
          const a = Math.max(from, -50), b = Math.min(to, 50), word = sliceWord(s), room = ((b - a) * Math.PI * 227) / 180;
          return (
            <g key={s.key} onClick={() => { if (k !== i && !dragged.current) goTo(k); }} style={k !== i ? { cursor: "pointer" } : undefined}>
              <path d={sectorPath(xy, s.start, s.end, 240, 214)} fill={k === i ? "var(--cs-on)" : "var(--cs-ruler)"} stroke="var(--cs-close)" strokeWidth="2.5" />
              {word.length * 7.6 < room && (
                <>
                  <defs><path id={`${uid}h${k}`} d={wordArc(xy, FAR_CY, focus + (a + b) / 2, 227, 13.5)} /></defs>
                  <text fontSize="13.5" fontWeight="700" fill={k === i ? "var(--cs-on-ink)" : "var(--cs-ink)"} textAnchor="middle"><textPath href={`#${uid}h${k}`} startOffset="50%">{word}</textPath></text>
                </>
              )}
            </g>
          );
        })}
        {rising != null && near(rising, 40) && (
          <path d={`M${xy(rising, FAR_R)}L${xy(rising, 375)}M${xy(rising, 240)}L${xy(rising, 214)}`} stroke="var(--cs-on)" strokeWidth="4" />
        )}
        {visible.map((b) => {
          const on = b.name === picked, tip = xy(b.absPosition, 392), stroke = on ? "var(--cs-on)" : "var(--cs-ink)";
          return (
            <g key={b.name} opacity={fade(b)}>
              <path d={`M${tip}L${xy(b.absPosition, 372)}L${xy(b.at, on ? 353 : 346)}`} fill="none" stroke={stroke} strokeWidth={on ? 2.6 : 1.5} />
              <circle data-dot={b.name} cx={tip[0]} cy={tip[1]} r={on ? 4.5 : 3.4} fill={stroke} />
            </g>
          );
        })}
        {visible.map((b) => {
          const on = b.name === picked, k = sliceIndexOf(slices, b.absPosition), [x, y] = xy(b.at, 322), ly = y + (on ? 48 : 36);
          const label = `${b.name}, ${degreeOf(b.absPosition)} ${signName(b.absPosition)}${b.retrograde ? ", retrograde" : ""}`;
          return (
            <g key={b.name} opacity={fade(b)} {...tap(label, () => { if (!dragged.current) goTo(k, b.name); })}>
              <circle className="cs-ring" cx={x} cy={y} r={on ? 31 : 27} fill={on ? "var(--cs-on)" : "transparent"} fillOpacity={on ? 0.2 : 0} stroke={on ? "var(--cs-on)" : "transparent"} strokeWidth="2.4" />
              <Body body={b} x={x} y={y} size={isMinor(b.name) ? 30 : on ? 44 : 38} minor={isMinor(b.name)} />
              <text x={x} y={ly} textAnchor="middle" fontSize={on ? 14.5 : 13} fontWeight="700" fill={on ? "var(--cs-lead)" : "var(--cs-ink)"}>{SHORT[b.name] ?? b.name}</text>
              <text x={x} y={ly + 16} textAnchor="middle" fontSize="12.5" fontWeight="500" fill="var(--cs-ink)">{degreeOf(b.absPosition)}{b.retrograde ? " R" : ""}</text>
            </g>
          );
        })}
        {!inSlice(i).length && !visible.some((b) => Math.abs(turnDeg(focus, b.at)) < 16) && (
          <text x={CX} y="140" textAnchor="middle" fontSize="15" fill="var(--cs-ink)">No planets here</text>
        )}
        <g {...tap("Back to the whole chart", () => { if (!dragged.current) goTo(null); })}>
          <circle className="cs-ring" cx={CX} cy="318" r="60" fill="var(--cs-mid)" stroke="var(--cs-ink)" strokeWidth="1.2" />
          <path d={sectorPath(small, focus - HALF_VIEW, focus + HALF_VIEW, 59, 0.1)} fill="var(--cs-win)" />
          {SIGN_ORDER.map((s, k) => <path key={s} d={`M${small(k * 30, 60)}L${small(k * 30, 52)}`} stroke="var(--cs-ink)" />)}
          {rising != null && <path d={`M${small(rising, 60)}L${small(rising, 0)}`} stroke="var(--cs-on)" strokeWidth="2" />}
          {main.map((b) => { const [x, y] = small(b.absPosition, 43); const on = b.name === picked; return <circle key={b.name} cx={x} cy={y} r={on ? 5 : 3.4} fill={on ? "var(--cs-on)" : "var(--cs-ink)"} />; })}
          <text x="276" y="315" fontSize="12.5" fontWeight="700" fill="var(--cs-ink)">Whole chart</text>
          <text x="276" y="331" fontSize="12.5" fontWeight="500" fill="var(--cs-ink)">Tap to go back</text>
        </g>
      </svg>
    );
  };

  const at = open ?? busiest;
  const slice = slices[at];
  const body = picked ? shown.find((b) => b.name === picked) : undefined;
  const list = inSlice(at);
  const links = body && !isMinor(body.name)
    ? (aspects || []).flatMap((a) => {
        const other = a.p1Name === body.name ? a.p2Name : a.p2Name === body.name ? a.p1Name : null;
        const how = other && PLANET_ART[other] ? getsAlong(a.aspect) : null;
        return other && how ? [{ other, ...how }] : [];
      }).slice(0, 3)
    : [];

  const onPointerDown = (e: PointerEvent) => { dragFrom.current = e.clientX; dragged.current = false; };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragFrom.current == null) return;
    const dx = e.clientX - dragFrom.current;
    if (Math.abs(dx) > 8) dragged.current = true;
    if (dragged.current) setDrag((dx / (e.currentTarget.clientWidth || 390)) * 390 * (180 / Math.PI / 322));
  };
  const onPointerUp = (e: PointerEvent) => {
    if (dragFrom.current == null) return;
    const dx = e.clientX - dragFrom.current;
    dragFrom.current = null;
    setDrag(0);
    if (e.type === "pointerup" && Math.abs(dx) > 44) step(dx > 0 ? 1 : -1);
  };

  const signIcon = (d: number) => <span aria-hidden="true" className="cs-glyph" style={{ "--g": `url(${ZODIAC_SVG_FILES[signKeyOf(d)]})` } as CSSProperties} />;

  return (
    <div className="cs mx-auto w-full max-w-[460px]">
      {open == null ? whole() : (
        <div className="cs-close" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerLeave={onPointerUp}>
          <div className="flex items-center justify-between px-3 pt-3">
            {[{ by: 1, mark: "‹" }, { by: -1, mark: "›" }].map(({ by, mark }) => {
              const word = sliceWord(slices[(open + by + 12) % 12]);
              return (
                <button key={by} type="button" onClick={() => step(by)} aria-label={`Turn to ${word}`} className="min-h-[44px] px-3 rounded-full text-[14px] font-semibold inline-flex items-center gap-2">
                  {by > 0 && <span aria-hidden="true" className="text-[20px] leading-none">{mark}</span>}{word}{by < 0 && <span aria-hidden="true" className="text-[20px] leading-none">{mark}</span>}
                </button>
              );
            })}
          </div>
          {close(open)}
          <div className="h-3" />
        </div>
      )}

      {open == null && (
        <p className="text-center text-[14px] leading-snug mt-3" style={{ color: "var(--foreground-secondary)" }}>
          {timed ? say("Each slice is a part of your life. Tap one to look closer.") : "Each slice is a sign. Tap one to look closer."}
        </p>
      )}

      <section className="cs-panel mt-3 text-left">
        {body ? (
          <>
            <p className="cs-lead text-[13px] font-bold">{slice.house ? `${ORDINAL[slice.house]} house · ` : ""}{degreeOf(body.absPosition)} {signName(body.absPosition)} {signIcon(body.absPosition)}</p>
            <h3 ref={title} tabIndex={-1} className="cs-title mt-1 mb-1.5">{body.name} in {signName(body.absPosition)}</h3>
            <p className="text-[15px] leading-[1.45]">{say(planetReading(body.name, signKeyOf(body.absPosition), signName(body.absPosition), slice.house, !!body.retrograde))}</p>
            {links.length > 0 && (
              <ul className="mt-3">
                {links.map((l) => (
                  <li key={l.other + l.word} className="cs-row">
                    <button type="button" className="w-full min-h-[44px] flex items-center gap-3 text-left text-[15px]" onClick={() => { const o = shown.find((b) => b.name === l.other); if (o) goTo(sliceIndexOf(slices, o.absPosition), o.name); }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={PLANET_ART[l.other].src} alt="" width={26} height={26} className="shrink-0" />
                      <span className="flex-1">{l.word} <b>{l.other}</b></span><span aria-hidden="true">›</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {onReadMore && PLANET_ART[body.name] && (
              <button type="button" onClick={() => onReadMore(body.name)} className="mt-3 min-h-[44px] w-full rounded-full text-[14.5px] font-semibold" style={{ background: "var(--cs-panel-lead)", color: "#fff" }}>
                Read more about your {body.name}
              </button>
            )}
          </>
        ) : (
          <>
            <p className="cs-lead text-[13px] font-bold">{slice.house ? `${ORDINAL[slice.house]} house` : say("Your planets")}{open == null ? say(" · your busiest slice") : ""}</p>
            <h3 ref={title} tabIndex={-1} className="cs-title mt-1 mb-1.5">{slice.house ? say(HOUSE_TITLE[slice.house]) : SIGN_NAMES[slice.key]}</h3>
            <p className="text-[15px] leading-[1.45]">
              {say(slice.house ? houseReading(slice.house, inSlice(at, main).length) : signReading(SIGN_NAMES[slice.key], slice.key, inSlice(at, main).length))}
            </p>
            {list.length > 0 && (
              <ul className="mt-3">
                {list.map((b) => (
                  <li key={b.name} className="cs-row">
                    <button type="button" className="w-full min-h-[48px] flex items-center gap-3 text-left text-[15px]" onClick={() => goTo(at, b.name)}>
                      {PLANET_ART[b.name]
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={PLANET_ART[b.name].src} alt="" width={30} height={30} className="shrink-0" />
                        : <span aria-hidden="true" className="w-[30px] shrink-0 text-center text-[18px]" style={{ fontFamily: GLYPH_FONT }}>{POINT_GLYPH[b.name]}</span>}
                      <span className="flex-1"><b>{b.name}</b> · {degreeOf(b.absPosition)} {signName(b.absPosition)}{b.retrograde ? " R" : ""}</span><span aria-hidden="true">›</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      {minor.length > 0 && (
        <button type="button" role="switch" aria-checked={showPoints} onClick={() => { setShowPoints(!showPoints); if (picked && isMinor(picked)) setPicked(null); }}
          className="mt-2 w-full min-h-[44px] flex items-center justify-between gap-3 px-2 text-[14px] text-left" style={{ color: "var(--foreground-secondary)" }}>
          Show Chiron and the smaller points
          <span aria-hidden="true" className="relative shrink-0 rounded-full transition-colors" style={{ width: 44, height: 26, background: showPoints ? "var(--cs-on)" : "var(--foreground-faint)" }}>
            <span className="absolute top-[3px] rounded-full transition-all" style={{ width: 20, height: 20, left: showPoints ? 21 : 3, background: showPoints ? "var(--cs-on-ink)" : "#fff" }} />
          </span>
        </button>
      )}
    </div>
  );
}
