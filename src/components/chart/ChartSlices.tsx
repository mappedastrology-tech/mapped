"use client";

/**
 * ChartSlices — the birth chart wheel, wherever a chart is shown.
 *
 * Fine lines on the page's own background, twelve slices, one for each part of
 * life. Tapping a slice zooms in on it, and then the wheel turns under your
 * finger. Tapping a planet slides its reading up over the chart, with the next
 * and previous planet one tap away. On the chart page (`pin`) the close-up
 * stays put while the reading scrolls, and a pinned row of tabs switches
 * between the chart, a list of every planet, and the rest (Taylor's pick,
 * Dec 25 2026).
 *
 * Without a birth time there are no houses and no rising sign, so the slices
 * are the twelve signs instead.
 */

import { Fragment, useCallback, useEffect, useId, useImperativeHandle, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { SIGN_NAMES, ZODIAC_SVG_FILES } from "@/components/ChartWheel";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import { useIsDesktop } from "@/lib/useIsDesktop";
import {
  SIGN_ORDER, mod360, openMiddle, packSlice, polar, sectorPath, signKeyOf, sliceIndexOf, slicesOf, spanDeg, turnDeg, wordArc,
  type WheelBody, type WheelCusp,
} from "@/lib/chartWheel/geometry";
import { DIGNITY_MEANS, DIGNITY_NAME, HOUSE_TITLE, HOUSE_WORD, ORDINAL, aboutThem, getsAlong, houseReading, planetReading, planetTrait, signReading } from "@/lib/chartWheel/words";
import { essentialDignity } from "@/lib/chartAnalysis";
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
const ASTEROIDS = new Set(["Ceres", "Pallas", "Juno", "Vesta"]);
/** The Nodes and Lilith always move backward, so saying it would mean nothing. */
export const isBackward = (b: { name: string; retrograde?: boolean }) => !!b.retrograde && (!!PLANET_ART[b.name] || ASTEROIDS.has(b.name));
const GLYPH_FONT = "'Noto Sans Symbols', 'Noto Sans Symbols 2', 'Segoe UI Symbol', serif";

const CX = 180;
/** The whole wheel, and the close-up you get by tapping a slice: radius, center and the height of the picture. */
const FAR = { r: 173, cy: 181, h: 362 }, NEAR = { r: 250, cy: 280, h: 212 };
/** Where planets may sit, for a wheel of radius 190. Clear of the slice's word and of the middle. */
const PACK = { outer: 141, inner: 60, max: 36, min: 9 };
/** Radius of the circle in the middle, where the lines between planets are drawn. */
const HUB = 0.3;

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

/** The element that scrolls the page: a div inside the app's frame, or the window. */
function scrollerOf(el: HTMLElement | null): Element | null {
  for (let p = el?.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p;
  return typeof document === "undefined" ? null : document.scrollingElement;
}

/** "In fall", "At home" and so on, for the seven planets that have one in this sign. */
export function dignityOf(name: string, absPosition: number): string | null {
  const d = PLANET_ART[name] ? essentialDignity(name, signKeyOf(absPosition)) : "peregrine";
  return DIGNITY_NAME[d] ? d : null;
}

export default function ChartSlices({ ref, planets, houses, ascendant, points, aspects, either = {}, someoneElse = false, showPoints = false, pin = false, tabs, tab = "chart", onTab, header, footer, lead, reading, children }: {
  ref?: Ref<ChartHandle>;
  planets: WheelBody[];
  /** Twelve cusps, or empty when the birth time is unknown. */
  houses: WheelCusp[];
  /** Exact rising degree, when known. Needed for whole-sign charts. */
  ascendant?: number | null;
  /** Chiron, the Nodes, the four corners and the other small points. One shows when it is open, or all of them with `showPoints`. */
  points?: WheelBody[];
  aspects?: Aspect[];
  /** With no birth time, each body that changed sign that day, with both signs. */
  either?: Record<string, [string, string]>;
  /** A chart in Connections: the words say "their" instead of "your". */
  someoneElse?: boolean;
  showPoints?: boolean;
  /** The chart page: the close-up stays put while the reading under it scrolls. */
  pin?: boolean;
  /** The pinned row over the chart. The one called "chart" shows the wheel; on a phone the others take its place. */
  tabs?: readonly { key: string; label: string }[];
  tab?: string;
  onTab?: (key: string) => void;
  /** Over the whole wheel: the person's name and birth details. */
  header?: ReactNode;
  /** Under the whole wheel: the buttons. */
  footer?: ReactNode;
  /** Under the wheel on the chart tab, first. */
  lead?: ReactNode;
  /** The longer reading for a planet or point, where the page has one. */
  reading?: (name: string) => ReactNode;
  /** What the open tab holds. */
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
  /** Where the page was before a reading opened, to go back to. */
  const before = useRef<number | null>(null);

  const cusps = finite(houses);
  const timed = cusps.length === 12;
  const rising = !timed ? null : ascendant != null && isFinite(ascendant) ? ascendant : isWholeSign(cusps) ? null : cusps[0].absPosition;
  const zero = rising ?? (timed ? cusps[0].absPosition : 0);

  const main = finite(planets);
  const minor = finite(points).filter((p) => POINT_GLYPH[p.name]);
  const shown = [...main, ...minor.filter((p) => p.name === picked || (showPoints && !ANGLES.has(p.name)))];

  /** "Leo", or "Leo or Virgo" when only the birth time could say which. */
  const signOf = (b: WheelBody) => either[b.name]?.map((s) => SIGN_NAMES[s] ?? s).join(" or ") ?? signName(b.absPosition);
  /** The degree, unless it depends on a birth time nobody knows. The Moon moves 13 degrees a day. */
  const degree = (b: WheelBody) => (either[b.name] || (!timed && b.name === "Moon") ? "" : degreeOf(b.absPosition));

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
    const page = scrollerOf(root.current), was = open;
    if (pin && was == null && i != null) before.current = page?.scrollTop ?? null;
    setOpen(i);
    setPicked(name);
    glide(i == null ? 0 : 1, i == null ? zero : middle(i) + 90);
    requestAnimationFrame(() => {
      // Say what opened to a screen reader, without moving the page.
      title.current?.focus({ preventScroll: true });
      if (!pin) return;
      if (i == null) { if (page && before.current != null) page.scrollTop = before.current; return; }
      // Start the new reading at its beginning. The first one replaces the page, so it starts there at once.
      const top = root.current?.getBoundingClientRect().top ?? 0;
      const still = was == null || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (top < headerHeight - 2) root.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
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
  const bodyLabel = (b: WheelBody) => `${b.name}, ${[degree(b), signOf(b)].filter(Boolean).join(" ")}${b.retrograde ? ", retrograde" : ""}`;

  const body = picked ? shown.find((b) => b.name === picked) : undefined;
  const web = (aspects || []).flatMap((x) => {
    const how = getsAlong(x.aspect), a = main.find((m) => m.name === x.p1Name), b = main.find((m) => m.name === x.p2Name);
    // Planets side by side would be a line with no length.
    return how && how.easy !== null && a && b && a !== b ? [{ a, b, easy: how.easy }] : [];
  });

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
            <path className="cs-line" d={sectorPath(xy, i * 30, i * 30 + 30, R, R * 0.888)} strokeWidth="1" />
            <defs><path id={`${uid}s${i}`} d={wordArc(xy, cy, openMiddle(i * 30, i * 30 + 30, rising), R * 0.944, mix(9.8, 13))} /></defs>
            <text className="cs-sign" fontSize={mix(9.8, 13)}><textPath href={`#${uid}s${i}`} startOffset="50%">{SIGN_NAMES[s].toUpperCase()}</textPath></text>
          </g>
        ))}
        {slices.map((s, i) => {
          const on = i === open, w = spanDeg(s.start, s.end);
          const word = s.house ? wordOf(s.house) : "";
          // Near the poles some houses are only a few degrees wide, and their word stays out.
          const size = Math.min(mix(14.6, 20.5), ((((w * Math.PI) / 180) * R * 0.785 - 6) / Math.max(1, word.length)) * 2.2);
          return (
            <g key={s.key} {...tap(sliceLabel(i), () => { if (!dragged.current && (i !== open || picked)) goTo(i); }, near(middle(i)))}>
              <path className={`cs-fill cs-ring cs-line${on ? " cs-on" : ""}`} d={sectorPath(xy, s.start, s.end, R * 0.876, R * HUB)} strokeWidth="1" />
              {word && size >= 8.5 && (
                <>
                  <defs><path id={`${uid}w${i}`} d={wordArc(xy, cy, middle(i), R * 0.81, size)} /></defs>
                  <text className={`cs-word${on ? " cs-on" : ""}`} fontSize={size}><textPath href={`#${uid}w${i}`} startOffset="50%">{word}</textPath></text>
                </>
              )}
            </g>
          );
        })}
        {/* The lines between planets: solid where they get along, dashed where they pull. */}
        <circle className="cs-line cs-hub" cx={CX} cy={cy} r={R * HUB} strokeWidth="1" pointerEvents="none" />
        <g aria-hidden="true" pointerEvents="none">
          {web.map(({ a, b, easy }) => {
            const mine = picked === a.name || picked === b.name;
            return <path key={`${a.name}${b.name}`} data-link className={easy ? "cs-easy" : "cs-hard"} d={`M${xy(a.absPosition, R * HUB)}L${xy(b.absPosition, R * HUB)}`} strokeWidth={mine ? 2.2 : 1.1} opacity={body && !mine ? 0.3 : 0.9} />;
          })}
        </g>
        {/* The exact degree of everything drawn, on the edge of the signs. */}
        {shown.map((b) => { const [x, y] = xy(b.absPosition, R * 0.888); return <circle key={b.name} data-dot={b.name} cx={x} cy={y} r={b.name === picked ? 4 : 2.3} className="cs-dot" pointerEvents="none" />; })}
        {rising != null && <path className="cs-rising" d={`M${xy(rising, R + 6)}L${xy(rising, R - 1)}`} strokeWidth="5" pointerEvents="none" data-rising />}
        {slices.map((s, i) => {
          const list = inSlice(i);
          return packSlice(s.start, s.end, list.length, PACK).map((p) => {
            const b = list[p.index], [x, y] = xy(p.at, p.r * k), size = p.size * k, on = b.name === picked;
            const act = closeUp ? tap(bodyLabel(b), () => { if (!dragged.current) goTo(i, b.name); }, near(p.at)) : { pointerEvents: "none" as const };
            return (
              <g key={b.name} data-body={b.name} {...act}>
                <circle className={`cs-ring cs-halo${on ? " cs-on" : ""}`} cx={x} cy={y} r={Math.max(size * 0.66, closeUp ? 15 : 0)} strokeWidth="2.5" />
                <Body name={b.name} x={x} y={y} size={size} />
              </g>
            );
          });
        })}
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
  const links = body && PLANET_ART[body.name]
    ? (aspects || []).flatMap((a) => {
        const other = a.p1Name === body.name ? a.p2Name : a.p2Name === body.name ? a.p1Name : null;
        const how = other && PLANET_ART[other] ? getsAlong(a.aspect) : null;
        return other && how ? [{ other, ...how }] : [];
      })
    : [];
  const signIcon = (d: number) => <span aria-hidden="true" className="cs-glyph" style={{ "--g": `url(${ZODIAC_SVG_FILES[signKeyOf(d)]})` } as CSSProperties} />;
  const row = (b: WheelBody, text: ReactNode) => (
    <li key={b.name} className="hd-rule">
      <button type="button" className="w-full min-h-[56px] flex items-center gap-3 text-left text-[15.5px]" onClick={() => openBody(b.name)}>
        <BodyArt name={b.name} size={34} /><span className="flex-1">{text}</span><span aria-hidden="true">›</span>
      </button>
    </li>
  );

  // The next and previous planet, in the order of the list; or the next slice, with none open.
  const order = [...main, ...minor];
  const step = (by: number) => {
    if (body) { const b = order[(order.findIndex((o) => o.name === body.name) + by + order.length) % order.length]; return { label: b.name, art: b.name, go: () => openBody(b.name) }; }
    const i = ((open ?? 0) + by + 12) % 12;
    return { label: sliceWord(i), art: null, go: () => goTo(i) };
  };
  const stepButton = (by: -1 | 1) => {
    const s = step(by);
    return (
      <button type="button" onClick={s.go} aria-label={`${by < 0 ? "Previous" : "Next"}: ${s.label}`}>
        {by < 0 && <span aria-hidden="true">‹</span>}{s.art && <BodyArt name={s.art} size={26} />}<span>{s.label}</span>{by > 0 && <span aria-hidden="true">›</span>}
      </button>
    );
  };
  const twoSigns = body ? either[body.name] : undefined;
  const dignity = body && !twoSigns ? dignityOf(body.name, body.absPosition) : null;
  const trait = body && !twoSigns ? planetTrait(body.name, signKeyOf(body.absPosition)) : null;
  const art = body && !!PLANET_ART[body.name];

  return (
    <div ref={root} className={`cs ${pin ? "cs-page" : "cs-alone"}`} data-open={open != null || undefined} data-tab={tab} style={{ "--cs-top": `${headerHeight}px` } as CSSProperties}>
      {tabs && (
        <div className="cs-tabs" role="tablist" aria-label={someoneElse ? "Their chart" : "Your chart"}>
          {tabs.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => {
              if (open != null) goTo(null);
              onTab?.(t.key);
              requestAnimationFrame(() => { const top = root.current?.getBoundingClientRect().top ?? 0; if (top < headerHeight - 2) root.current?.scrollIntoView({ block: "start" }); });
            }}>{t.label}</button>
          ))}
        </div>
      )}
      <div className="cs-sky">
        {open == null && header && <div className="cs-head">{header}</div>}
        <div className={open == null ? undefined : "cs-turns"} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          {wheel()}
        </div>
        {open == null ? (
          <div className="cs-foot">
            <p>{timed ? say("Each slice is a part of your life. Tap one to zoom in.") : "Each slice is a sign. Tap one to zoom in."}</p>
            {footer}
          </div>
        ) : (
          <button type="button" className="cs-all" onClick={() => goTo(null)} aria-label={tab === "chart" ? "Back to the whole chart" : "Close the reading and go back"}>{tab === "chart" ? "All" : "Back"}</button>
        )}
      </div>
      {slice == null ? (
        <div className="cs-rest">{tab === "chart" && lead}{children}</div>
      ) : (
        <div className="cs-sheet" data-reading={body?.name ?? sliceWord(open as number)}>
          <button type="button" className="cs-lip" onClick={() => goTo(null)} aria-label="Close the reading"><span aria-hidden="true" /></button>
          <div className="cs-read">
            {body ? (
              <>
                <section className="cs-hero">
                  <BodyArt name={body.name} size={art ? 92 : 64} />
                  <p className="cs-kick">{slice.house ? `${ORDINAL[slice.house]} house · ` : ""}{degree(body)} {twoSigns ? twoSigns.map((s) => <Fragment key={s}>{signIcon(SIGN_ORDER.indexOf(s as (typeof SIGN_ORDER)[number]) * 30)}</Fragment>) : signIcon(body.absPosition)}</p>
                  <h2 ref={title} tabIndex={-1} className="cs-title">{body.name === "Rising" ? `${signName(body.absPosition)} rising` : `${body.name} in ${signOf(body)}`}</h2>
                  {trait && <p className="cs-trait">{trait}</p>}
                  {(dignity || isBackward(body)) && (
                    <p className="cs-tags">
                      {dignity && <span>{DIGNITY_NAME[dignity]}: {DIGNITY_MEANS[dignity]}</span>}
                      {isBackward(body) && <span>Retrograde</span>}
                    </p>
                  )}
                  {twoSigns && <p className="cs-words">{say(`${body.name === "Sun" || body.name === "Moon" ? "The " : ""}${body.name} changed signs on the day you were born, so your birth time decides which one is yours.`)}</p>}
                  {art && !twoSigns && <p className="cs-words">{say(planetReading(body.name, signKeyOf(body.absPosition), signName(body.absPosition), slice.house, !!body.retrograde, !trait))}</p>}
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
              <section className="cs-hero">
                <p className="cs-kick">{slice.house ? `${ORDINAL[slice.house]} house` : say("Your planets")}</p>
                <h2 ref={title} tabIndex={-1} className="cs-title">{slice.house ? say(HOUSE_TITLE[slice.house]) : SIGN_NAMES[slice.key]}</h2>
                <p className="cs-words">
                  {say(slice.house ? houseReading(slice.house, inSlice(open as number, main).length) : signReading(SIGN_NAMES[slice.key], slice.key, inSlice(open as number, main).length))}
                </p>
                {inSlice(open as number).length > 0 && (
                  <ul className="mt-4">{inSlice(open as number).map((b) => {
                    const d = either[b.name] ? null : dignityOf(b.name, b.absPosition);
                    return row(b, <><b>{b.name}</b> in {[signOf(b), degree(b)].filter(Boolean).join(", ")}{(d || isBackward(b)) && <small>{[d && DIGNITY_NAME[d], isBackward(b) && "Retrograde"].filter(Boolean).join(" · ")}</small>}</>);
                  })}</ul>
                )}
                <p className="mt-4 text-[14px] leading-snug">{inSlice(open as number).length ? "Tap a planet to read about it, or drag the chart to turn it." : "Drag the chart to turn it."}</p>
              </section>
            )}
          </div>
          <div className="cs-step">{stepButton(-1)}{stepButton(1)}</div>
        </div>
      )}
    </div>
  );
}
