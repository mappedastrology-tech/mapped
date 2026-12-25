"use client";

/**
 * ChartSlices — the birth chart wheel, wherever a chart is shown.
 *
 * It opens as twelve slices, one for each part of life. Tapping a slice zooms
 * in on it, and then the wheel turns under your finger. Tapping a planet opens
 * its reading underneath. On the chart page (`pin`) the wheel stays put while
 * the reading scrolls, and lets go when the reading ends (Taylor, Dec 24 2026).
 *
 * Without a birth time there are no houses and no rising sign, so the slices
 * are the twelve signs instead.
 */

import { useCallback, useEffect, useId, useImperativeHandle, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { SIGN_NAMES, ZODIAC_SVG_FILES } from "@/components/ChartWheel";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import { useIsDesktop } from "@/lib/useIsDesktop";
import {
  SIGN_ORDER, mod360, openMiddle, packSlice, polar, sectorPath, signKeyOf, sliceIndexOf, slicesOf, spanDeg, turnDeg, wordArc,
  type WheelBody, type WheelCusp,
} from "@/lib/chartWheel/geometry";
import { HOUSE_TITLE, HOUSE_WORD, ORDINAL, aboutThem, getsAlong, houseReading, planetReading, signReading } from "@/lib/chartWheel/words";
import "@/components/humanDesign/humanDesign.css";
import "./chartSlices.css";

interface Aspect { p1Name: string; p2Name: string; aspect: string }

export const PLANET_ART: Record<string, { src: string; scale?: number }> = {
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
  Rising: "AC", Descendant: "DC", Midheaven: "MC", IC: "IC",
};
/** The four corners of the chart. They sit exactly on a slice's first line, so they belong to the slice it opens. */
const ANGLES = new Set(["Rising", "Descendant", "Midheaven", "IC"]);
const GLYPH_FONT = "'Noto Sans Symbols', 'Noto Sans Symbols 2', 'Segoe UI Symbol', serif";

const CX = 180;
/** The whole wheel, and the close-up you get by tapping a slice: radius, center and the height of the picture. */
const FAR = { r: 170, cy: 186, h: 372 }, NEAR = { r: 250, cy: 268, h: 196 };
/** Where planets may sit, for a wheel of radius 190. Clear of the slice's word and of the middle. */
const PACK = { outer: 139, inner: 56, max: 36, min: 9 };

const finite = <T extends { absPosition: number }>(l?: T[] | null) => (l || []).filter((p) => p && typeof p.absPosition === "number" && isFinite(p.absPosition));
const degreeOf = (d: number) => `${Math.floor(mod360(d) % 30)}°`;
const signName = (d: number) => SIGN_NAMES[signKeyOf(d)];

/** Whole-sign cusps sit at 0° of each sign, so house 1's cusp isn't the exact rising degree. */
const isWholeSign = (houses: WheelCusp[]) => houses.length === 12 && houses.every((h) => mod360(h.absPosition) % 30 < 0.005);

/** A planet's painting, or a point's symbol, `size` wide. */
export function BodyArt({ name, size, className, style }: { name: string; size: number; className?: string; style?: CSSProperties }) {
  const art = PLANET_ART[name];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className={className} style={{ overflow: "visible", flex: "none", ...style }}>
      <Body name={name} x={50} y={50} size={art ? 92 : 84} />
    </svg>
  );
}

function Body({ name, x, y, size }: { name: string; x: number; y: number; size: number }) {
  const art = PLANET_ART[name];
  if (!art) {
    const g = POINT_GLYPH[name] ?? name[0];
    return (
      <>
        <circle cx={x} cy={y} r={size / 2} fill="#d9cbef" stroke="#5b4a7a" strokeWidth={size * 0.03} />
        <text x={x} y={y + size * 0.04} textAnchor="middle" dominantBaseline="central" fontSize={size * (g.length > 1 ? 0.5 : 0.72)} fill="#1c1533" style={{ fontFamily: GLYPH_FONT }}>
          {g.length > 1 ? g : g + "\uFE0E"}
        </text>
      </>
    );
  }
  const w = size * (art.scale ?? 1);
  return <image href={art.src} x={x - w / 2} y={y - w / 2} width={w} height={w} />;
}

/** SVG groups that behave like buttons, for a mouse, a finger or a keyboard. */
const tap = (label: string, go: () => void, reachable = true) => ({
  role: "button", tabIndex: reachable ? 0 : -1, "aria-hidden": !reachable || undefined, "aria-label": label, className: "cs-tap", onClick: go,
  onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } },
});

/** How close the wheel is (0 whole, 1 zoomed in) and which degree sits at the left. Moves smoothly between the two. */
function useView(at: number) {
  const [view, setView] = useState({ z: 0, at });
  const now = useRef(view), frame = useRef(0);
  const put = useCallback((v: { z: number; at: number }) => { cancelAnimationFrame(frame.current); now.current = v; setView(v); }, []);
  const glide = useCallback((z: number, to: number) => {
    cancelAnimationFrame(frame.current);
    const from = now.current, turn = turnDeg(from.at, to);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return put({ z, at: to });
    let began: number | null = null;
    frame.current = requestAnimationFrame(function step(t) {
      began ??= t;
      const k = Math.min(1, (t - began) / 520), e = 1 - Math.pow(1 - k, 3);
      now.current = k === 1 ? { z, at: to } : { z: from.z + (z - from.z) * e, at: from.at + turn * e };
      setView(now.current);
      if (k < 1) frame.current = requestAnimationFrame(step);
    });
  }, [put]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { view, now, put, glide };
}

export interface ChartHandle { open: (name: string) => void }

export default function ChartSlices({ ref, planets, houses, ascendant, points, aspects, someoneElse = false, showPoints = false, pin = false, footer, lead, reading, children }: {
  ref?: Ref<ChartHandle>;
  planets: WheelBody[];
  /** Twelve cusps, or empty when the birth time is unknown. */
  houses: WheelCusp[];
  /** Exact rising degree, when known. Needed for whole-sign charts. */
  ascendant?: number | null;
  /** Chiron, the Nodes, the four corners and the other small points. One shows when it is open, or all of them with `showPoints`. */
  points?: WheelBody[];
  aspects?: Aspect[];
  /** A chart in Connections: the words say "their" instead of "your". */
  someoneElse?: boolean;
  showPoints?: boolean;
  /** The chart page: the wheel stays put while the reading under it scrolls. */
  pin?: boolean;
  /** Under the whole wheel, on the sky: the person's name and birth details. */
  footer?: ReactNode;
  /** Under the sky while the whole wheel shows. */
  lead?: ReactNode;
  /** The longer reading for a planet or point, where the page has one. */
  reading?: (name: string) => ReactNode;
  /** The rest of the page, after the wheel lets go. */
  children?: ReactNode;
}) {
  const say = (text: string) => (someoneElse ? aboutThem(text) : text);
  const wordOf = (house: number) => (someoneElse && house === 1 ? "Them" : HOUSE_WORD[house]);
  const uid = useId().replace(/:/g, "");
  const headerHeight = useHeaderHeight();
  // A laptop has room beside the reading, so the close-up keeps going below the middle.
  const tall = useIsDesktop() && pin;
  const [open, setOpen] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const drag = useRef<{ x: number; at: number; lastX: number; lastT: number; speed: number } | null>(null);
  const dragged = useRef(false);

  const cusps = finite(houses);
  const timed = cusps.length === 12;
  const rising = !timed ? null : ascendant != null && isFinite(ascendant) ? ascendant : isWholeSign(cusps) ? null : cusps[0].absPosition;
  const zero = rising ?? (timed ? cusps[0].absPosition : 0);

  const main = finite(planets);
  const minor = finite(points).filter((p) => POINT_GLYPH[p.name]);
  const shown = [...main, ...minor.filter((p) => p.name === picked || (showPoints && !ANGLES.has(p.name)))];

  const slices = slicesOf(cusps);
  const sliceOf = (b: WheelBody) => sliceIndexOf(slices, b.absPosition + (ANGLES.has(b.name) ? 0.01 : 0));
  const inSlice = (i: number, from = shown) => from.filter((b) => sliceOf(b) === i)
    .sort((a, b) => spanDeg(slices[i].start, a.absPosition) - spanDeg(slices[i].start, b.absPosition));
  const middle = (i: number) => slices[i].start + spanDeg(slices[i].start, slices[i].end) / 2;

  const { view, now, put, glide } = useView(zero);
  // A different chart, or a corrected birth time: draw it where it belongs.
  useEffect(() => {
    if (open == null) put({ z: 0, at: zero }); else put({ z: 1, at: middle(open) + 90 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zero]);

  const goTo = (i: number | null, name: string | null = null) => {
    setOpen(i);
    setPicked(name);
    glide(i == null ? 0 : 1, i == null ? zero : middle(i) + 90);
    requestAnimationFrame(() => {
      // Say what opened to a screen reader, without moving the page.
      title.current?.focus({ preventScroll: true });
      // Start the new reading at its beginning.
      const top = root.current?.getBoundingClientRect().top ?? 0;
      if (pin && top < headerHeight - 2) root.current?.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    });
  };
  const openBody = (name: string) => {
    const b = [...main, ...minor].find((p) => p.name === name);
    if (b) goTo(sliceOf(b), name);
  };
  useImperativeHandle(ref, () => ({ open: openBody }));

  const sliceWord = (i: number) => (slices[i].house ? wordOf(slices[i].house as number) : SIGN_NAMES[slices[i].key]);
  const sliceLabel = (i: number) => {
    const s = slices[i], names = inSlice(i).map((b) => b.name);
    const what = s.house ? `${ORDINAL[s.house]} house, ${say(HOUSE_TITLE[s.house])}` : SIGN_NAMES[s.key];
    return `${what}. ${names.length ? names.join(", ") : "No planets"}`;
  };
  const bodyLabel = (b: WheelBody) => `${b.name}, ${degreeOf(b.absPosition)} ${signName(b.absPosition)}${b.retrograde ? ", retrograde" : ""}`;

  const wheel = () => {
    const { z } = view, mix = (a: number, b: number) => a + (b - a) * z;
    const R = mix(FAR.r, NEAR.r), cy = mix(FAR.cy, NEAR.cy), k = R / 190;
    const xy = polar(CX, cy, view.at);
    const closeUp = open != null;
    // Zoomed in, only what you can see takes part.
    const near = (deg: number) => !closeUp || tall || Math.abs(turnDeg(view.at - 90, deg)) < 75;
    return (
      <svg viewBox={`0 0 360 ${mix(FAR.h, tall ? 430 : NEAR.h).toFixed(1)}`} role="group" className="cs-wheel"
        aria-label={closeUp ? `Close-up of ${sliceWord(open)}` : "Birth chart wheel, twelve slices"}>
        {SIGN_ORDER.map((s, i) => (
          <g key={s} aria-hidden="true">
            <path d={sectorPath(xy, i * 30, i * 30 + 30, R, R * 0.9)} fill="#d9cbef" stroke="#14110e" strokeWidth="1.5" />
            <defs><path id={`${uid}s${i}`} d={wordArc(xy, cy, openMiddle(i * 30, i * 30 + 30, rising), R * 0.95, mix(12.4, 15.8))} /></defs>
            <text fontSize={mix(12.4, 15.8)} letterSpacing=".04em" fill="#1c1533" textAnchor="middle"><textPath href={`#${uid}s${i}`} startOffset="50%">{SIGN_NAMES[s]}</textPath></text>
          </g>
        ))}
        {slices.map((s, i) => {
          const own = inSlice(i, main).length, on = i === open, w = spanDeg(s.start, s.end);
          const fill = on ? "#f0b49c" : own ? (i % 2 ? "#51437c" : "#8a4b36") : i % 2 ? "#2b2549" : "#38243a";
          const word = s.house ? wordOf(s.house) : "";
          // Near the poles some houses are only a few degrees wide, and their word stays out.
          const size = Math.min(mix(14.3, 20), ((((w * Math.PI) / 180) * R * 0.785 - 6) / Math.max(1, word.length)) * 2.2);
          return (
            <g key={s.key} {...tap(sliceLabel(i), () => { if (!dragged.current && (i !== open || picked)) goTo(i); }, near(middle(i)))}>
              <path className="cs-fill cs-ring" d={sectorPath(xy, s.start, s.end, R * 0.888, R * 0.25)} fill={fill} stroke="#14110e" strokeWidth="2" />
              {word && size >= 8.5 && (
                <>
                  <defs><path id={`${uid}w${i}`} d={wordArc(xy, cy, middle(i), R * 0.81, size)} /></defs>
                  <text fontSize={size} fill={on ? "#2a120c" : "#f5f0fb"} textAnchor="middle"><textPath href={`#${uid}w${i}`} startOffset="50%">{word}</textPath></text>
                </>
              )}
            </g>
          );
        })}
        {/* The exact degree of everything drawn, on the edge of the signs. */}
        {shown.map((b) => { const [x, y] = xy(b.absPosition, R * 0.888); return <circle key={b.name} data-dot={b.name} cx={x} cy={y} r={b.name === picked ? 4 : 2.6} fill={b.name === picked ? "#f0b49c" : "#f5f0fb"} stroke="#14110e" strokeWidth="1" pointerEvents="none" />; })}
        {rising != null && <path d={`M${xy(rising, R)}L${xy(rising, R * 0.888)}`} stroke="#98472a" strokeWidth="4" pointerEvents="none" data-rising />}
        {slices.map((s, i) => {
          const list = inSlice(i);
          return packSlice(s.start, s.end, list.length, PACK).map((p) => {
            const b = list[p.index], [x, y] = xy(p.at, p.r * k), size = p.size * k, on = b.name === picked;
            const act = closeUp ? tap(bodyLabel(b), () => { if (!dragged.current) goTo(i, b.name); }, near(p.at)) : { pointerEvents: "none" as const };
            return (
              <g key={b.name} data-body={b.name} {...act}>
                <circle className="cs-ring" cx={x} cy={y} r={Math.max(size * 0.62, closeUp ? 15 : 0)} fill={on ? "#fff" : "transparent"} fillOpacity={on ? 0.45 : 0} stroke={on ? "#98472a" : "transparent"} strokeWidth="2.5" />
                <Body name={b.name} x={x} y={y} size={size} />
              </g>
            );
          });
        })}
        <circle cx={CX} cy={cy} r={R * 0.255} fill="#231f3a" />
        <text x={CX} y={cy - (timed ? 7 : 4)} textAnchor="middle" className="cs-ui" fontSize="11" fill="#f5f0fb">{timed ? "Rising" : "Birth time"}</text>
        <text x={CX} y={cy + (timed ? 16 : 12)} textAnchor="middle" className={timed ? undefined : "cs-ui"} fontSize={timed ? (signName(zero).length > 8 ? 19 : 23) : 11} fill={timed ? "#f0b49c" : "#f5f0fb"}>
          {timed ? signName(rising ?? cusps[0].absPosition) : "not known"}
        </text>
      </svg>
    );
  };

  // Zoomed in, the wheel turns under your finger and settles on the nearest slice.
  const scale = (e: PointerEvent<HTMLElement>) => (360 / (e.currentTarget.clientWidth || 360)) * (180 / Math.PI / 200);
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    dragged.current = false;
    if (open != null) drag.current = { x: e.clientX, at: now.current.at, lastX: e.clientX, lastT: e.timeStamp, speed: 0 };
  };
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!dragged.current && Math.abs(dx) > 8) { dragged.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); }
    if (!dragged.current) return;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.speed = d.speed * 0.4 + ((e.clientX - d.lastX) / dt) * 0.6;
    d.lastX = e.clientX; d.lastT = e.timeStamp;
    put({ z: 1, at: d.at + dx * scale(e) });
  };
  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !dragged.current) return;
    // The click that ends a drag comes before this runs, so it is still ignored.
    setTimeout(() => { dragged.current = false; }, 0);
    // A quick flick carries on a little further.
    const rest = now.current.at + (e.type === "pointerup" ? d.speed * 130 * scale(e) : 0) - 90;
    const next = slices.reduce((best, _, i) => (Math.abs(turnDeg(rest, middle(i))) < Math.abs(turnDeg(rest, middle(best))) ? i : best), 0);
    goTo(next, next === open ? picked : null);
  };

  const slice = open == null ? null : slices[open];
  const body = picked ? shown.find((b) => b.name === picked) : undefined;
  const links = body && PLANET_ART[body.name]
    ? (aspects || []).flatMap((a) => {
        const other = a.p1Name === body.name ? a.p2Name : a.p2Name === body.name ? a.p1Name : null;
        const how = other && PLANET_ART[other] ? getsAlong(a.aspect) : null;
        return other && how ? [{ other, ...how }] : [];
      }).slice(0, 3)
    : [];
  const signIcon = (d: number) => <span aria-hidden="true" className="cs-glyph" style={{ "--g": `url(${ZODIAC_SVG_FILES[signKeyOf(d)]})` } as CSSProperties} />;
  const row = (b: WheelBody, text: ReactNode) => (
    <li key={b.name} className="hd-rule">
      <button type="button" className="w-full min-h-[56px] flex items-center gap-3 text-left text-[15.5px]" onClick={() => openBody(b.name)}>
        <BodyArt name={b.name} size={34} /><span className="flex-1">{text}</span><span aria-hidden="true">›</span>
      </button>
    </li>
  );

  return (
    <div ref={root} className={`cs ${pin ? "cs-page" : "cs-alone"}`} style={{ "--cs-top": `${headerHeight}px` } as CSSProperties}>
      <div className="cs-start">
        <div className="cs-sky">
          <div className={open == null ? undefined : "cs-turns"} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
            {wheel()}
          </div>
          {open == null ? (
            <div className="cs-foot">
              {footer}
              <p>{timed ? say("Each slice is a part of your life. Tap one to zoom in.") : "Each slice is a sign. Tap one to zoom in."}</p>
            </div>
          ) : (
            <button type="button" className="cs-all" onClick={() => goTo(null)} aria-label="Back to the whole chart">All</button>
          )}
        </div>
        <div className="cs-read">
          {slice == null ? lead : body ? (
            <>
              <section className={`hd-lilac hd-panel cs-hero${PLANET_ART[body.name] ? "" : " cs-hero-point"}`}>
                <BodyArt name={body.name} size={PLANET_ART[body.name] ? 156 : 72} className={PLANET_ART[body.name] ? "cs-big" : "cs-small"} />
                <div className="cs-hero-words">
                  <p className="hd-label text-[13px] font-semibold">{slice.house ? `${ORDINAL[slice.house]} house · ` : ""}{degreeOf(body.absPosition)} {signIcon(body.absPosition)}</p>
                  <h2 ref={title} tabIndex={-1} className="cs-title mt-1">{body.name === "Rising" ? `${signName(body.absPosition)} rising` : `${body.name} in ${signName(body.absPosition)}`}</h2>
                </div>
                {PLANET_ART[body.name] && <p className="cs-words">{say(planetReading(body.name, signKeyOf(body.absPosition), signName(body.absPosition), slice.house, !!body.retrograde))}</p>}
              </section>
              {reading?.(body.name)}
              {links.length > 0 && (
                <section className="hd-paper hd-panel">
                  <h3 className="cs-title">{say("How it gets along with your other planets")}</h3>
                  <ul className="mt-2">{links.map((l) => { const o = main.find((b) => b.name === l.other); return o && row(o, <>{l.word} <b>{l.other}</b></>); })}</ul>
                </section>
              )}
            </>
          ) : (
            <section className="hd-peach hd-panel">
              <p className="hd-label text-[13px] font-semibold">{slice.house ? `${ORDINAL[slice.house]} house` : say("Your planets")}</p>
              <h2 ref={title} tabIndex={-1} className="cs-title mt-1">{slice.house ? say(HOUSE_TITLE[slice.house]) : SIGN_NAMES[slice.key]}</h2>
              <p className="cs-words">
                {say(slice.house ? houseReading(slice.house, inSlice(open as number, main).length) : signReading(SIGN_NAMES[slice.key], slice.key, inSlice(open as number, main).length))}
              </p>
              {inSlice(open as number).length > 0 && (
                <ul className="mt-3">{inSlice(open as number).map((b) => row(b, <><b>{b.name}</b> in {signName(b.absPosition)}, {degreeOf(b.absPosition)}{b.retrograde ? " R" : ""}</>))}</ul>
              )}
              <p className="mt-3 text-[14px] leading-snug">{inSlice(open as number).length ? "Tap a planet to read about it, or drag the chart to turn it." : "Drag the chart to turn it."}</p>
            </section>
          )}
        </div>
      </div>
      {children && <div className="cs-rest">{children}</div>}
    </div>
  );
}
