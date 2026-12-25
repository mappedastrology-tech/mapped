"use client";

/**
 * NmWheel — nine slices, one for each number from one to nine, clockwise from
 * the top. The Numerology page uses it twice: for their own numbers (Core) and
 * for the nine-year cycle (Cycles). It only draws what it is given and says
 * which slice was tapped, so its look can change without touching the page.
 *
 * NmCloseUp is the same wheel moved in on one slice. It is short enough to
 * stay on a phone's screen while the reading scrolls under it, and it turns
 * with a swipe or its arrows.
 *
 * All lettering inside the wheel is the headline serif: Taylor didn't like the
 * plain sans on the birth chart's wheel (Dec 24 2026).
 */

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { polar, sectorPath, wordArc } from "@/lib/chartWheel/geometry";
import { useTurn } from "@/components/learn/blocks/SkyWheel";
import { numberArt } from "@/lib/numerologyWheel";
import type { SliceTone } from "@/lib/numerologyWheel";
import "./numerology.css";

export interface NmSlice {
  /** 1 to 9. */
  digit: number;
  /** Which painting to show: the digit, or 11, 22 or 33. */
  art: number;
  /** The number by the middle, such as "3" or "2 · 11". */
  number: string;
  /** One word along the outer edge. */
  word: string;
  /** The label in the ring around the wheel. */
  ring: string;
  /** Fills the ring, for a slice that is theirs. */
  strong?: boolean;
  /** Colors the slice in. Without it the slice is pale. */
  tone?: SliceTone;
  /** What a screen reader says for this slice. */
  label: string;
}

const C = 183, RIM = 181, BAND = 158, OUT = 155, IN = 52, STEP = 40;
type XY = ReturnType<typeof polar>;

/** `xy` decides which way the wheel is turned. Words and paintings stay upright either way. */
function Slices({ slices, xy, picked, onPick, quiet = false }: { slices: NmSlice[]; xy: XY; picked?: number | null; onPick: (digit: number) => void; quiet?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const onKey = (digit: number) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(digit); }
  };
  return (
    <>
      {slices.map((s) => {
        const mid = -(s.digit - 1) * STEP, a = mid - STEP / 2, b = mid + STEP / 2;
        const fill = s.tone ? `var(--nw-${s.tone})` : `var(--nw-${s.digit % 2 ? "a" : "b"})`;
        const ink = s.tone ? `var(--nw-${s.tone}-ink)` : "var(--nw-ink)";
        const size = s.tone ? 46 : 40;
        const [px, py] = xy(mid, 102), [nx, ny] = xy(mid, 68);
        const ringSize = s.ring.length > 12 ? 15 : 17;
        // In the close-up the arrows do this for a keyboard, so the slices are for a finger or a mouse.
        const tap = quiet ? { onClick: () => onPick(s.digit) } : {
          role: "button", tabIndex: 0, "aria-label": s.label, "aria-pressed": picked === s.digit, onClick: () => onPick(s.digit), onKeyDown: onKey(s.digit),
        };
        return (
          <g key={s.digit} className="nw-tap" {...tap}>
            <path d={sectorPath(xy, a, b, RIM, BAND)} fill={s.strong ? "var(--nw-band)" : "var(--nw-off)"} stroke="var(--nw-gap)" strokeWidth="2.5" />
            <path className="nw-fill nw-edge" d={sectorPath(xy, a, b, OUT, IN)} fill={fill} stroke="var(--nw-gap)" strokeWidth="2.5" />
            <defs>
              <path id={`${uid}r${s.digit}`} d={wordArc(xy, C, mid, (RIM + BAND) / 2, ringSize - 2)} />
              <path id={`${uid}w${s.digit}`} d={wordArc(xy, C, mid, 140, 17)} />
            </defs>
            {s.ring && (
              <text fontSize={ringSize} letterSpacing=".02em" fill={s.strong ? "var(--nw-band-ink)" : "var(--nw-off-ink)"} textAnchor="middle">
                <textPath href={`#${uid}r${s.digit}`} startOffset="50%">{s.ring}</textPath>
              </text>
            )}
            <text fontSize="19" fill={ink} textAnchor="middle">
              <textPath href={`#${uid}w${s.digit}`} startOffset="50%">{s.word}</textPath>
            </text>
            <image href={numberArt(s.art)} x={px - size / 2} y={py - size / 2} width={size} height={size} opacity={s.tone ? 1 : 0.6} />
            <text x={nx} y={ny} fontSize={s.number.length > 2 ? 16 : s.tone ? 22 : 18} fill={ink} textAnchor="middle" dominantBaseline="central">{s.number}</text>
          </g>
        );
      })}
      {/* The open slice, outlined on top so its neighbors don't cover the line. */}
      {picked != null && (
        <path d={sectorPath(xy, -(picked - 1) * STEP - 19.4, -(picked - 1) * STEP + 19.4, OUT, IN + 1)} fill="none" stroke="var(--nw-ring)" strokeWidth="2" strokeLinejoin="round" pointerEvents="none" />
      )}
    </>
  );
}

export default function NmWheel({ slices, middle, picked, onPick, label }: {
  slices: NmSlice[];
  middle: { label: string; number: number };
  /** The slice whose reading is open. */
  picked?: number | null;
  onPick: (digit: number) => void;
  label: string;
}) {
  return (
    <div className="nw">
      <svg viewBox="0 0 366 366" role="group" aria-label={label}>
        <circle cx={C} cy={C} r={C - 0.5} fill="var(--nw-gap)" />
        <Slices slices={slices} xy={polar(C, C, 0, 90)} picked={picked} onPick={onPick} />
        <circle cx={C} cy={C} r={IN - 1.5} fill="var(--nw-mid)" />
        <text x={C} y={C - 18} fontSize="17" fill="var(--nw-mid-ink)" textAnchor="middle">{middle.label}</text>
        <text x={C} y={C + 12} fontSize="54" fill="var(--nw-lead)" textAnchor="middle" dominantBaseline="central">{middle.number}</text>
      </svg>
    </div>
  );
}

/** How much of the wheel the close-up shows, in the wheel's own units. */
const VIEW = { x: C - 134, y: -7, w: 268, h: 166 };

export function NmCloseUp({ slices, picked, onPick, onBack }: { slices: NmSlice[]; picked: number; onPick: (digit: number) => void; onBack: () => void }) {
  const turned = useTurn(-(picked - 1) * STEP);
  const [drag, setDrag] = useState(0);
  const from = useRef<number | null>(null);
  const moved = useRef(false);
  const step = (by: number) => onPick(((picked - 1 + by + 9) % 9) + 1);
  const at = (by: number) => slices[(picked - 1 + by + 9) % 9];

  const onPointerDown = (e: PointerEvent) => { from.current = e.clientX; moved.current = false; };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (from.current == null) return;
    const dx = e.clientX - from.current;
    if (Math.abs(dx) > 8) moved.current = true;
    // The slice stays under the finger: pixels to wheel units to degrees at the paintings.
    if (moved.current) setDrag((dx / (e.currentTarget.clientHeight || 220)) * VIEW.h * (180 / Math.PI / 110));
  };
  const onPointerEnd = () => {
    if (from.current == null) return;
    from.current = null;
    const by = Math.round(-drag / STEP + (Math.abs(drag) > 9 ? -Math.sign(drag) * 0.27 : 0));
    setDrag(0);
    if (by) step(Math.max(-2, Math.min(2, by)));
  };

  return (
    <div className="nw nw-close" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} onPointerLeave={onPointerEnd}>
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} aria-hidden="true">
        <circle cx={C} cy={C} r={C - 0.5} fill="var(--nw-gap)" />
        <Slices slices={slices} xy={polar(C, C, turned + drag, 90)} picked={picked} quiet onPick={(d) => { if (!moved.current && d !== picked) onPick(d); }} />
        <circle cx={C} cy={C} r={IN - 1.5} fill="var(--nw-mid)" />
      </svg>
      <button type="button" onClick={() => step(-1)} aria-label={`Turn to ${at(-1).label}`} className="nw-arrow" style={{ left: 6 }}>‹</button>
      <button type="button" onClick={() => step(1)} aria-label={`Turn to ${at(1).label}`} className="nw-arrow" style={{ right: 6 }}>›</button>
      <button type="button" onClick={onBack} className="nw-whole"><span>Whole wheel</span></button>
    </div>
  );
}
