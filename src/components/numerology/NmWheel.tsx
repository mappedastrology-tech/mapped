"use client";

/**
 * NmWheel — nine slices, one for each number from one to nine, clockwise from
 * the top. The Numerology page uses it twice: for their own numbers (Core) and
 * for the nine-year cycle (Cycles). It only draws what it is given and says
 * which slice was tapped, so its look can change without touching the page.
 */

import { useId, type KeyboardEvent } from "react";
import { polar, sectorPath, wordArc } from "@/lib/chartWheel/geometry";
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

const C = 183, RIM = 181, BAND = 159, OUT = 156, IN = 52, STEP = 40;

export default function NmWheel({ slices, middle, picked, onPick, label }: {
  slices: NmSlice[];
  middle: { label: string; number: number };
  /** The slice whose reading is open. */
  picked?: number | null;
  onPick: (digit: number) => void;
  label: string;
}) {
  const uid = useId().replace(/:/g, "");
  // Clockwise from the top, so slice n is centered on -(n - 1) * 40 degrees.
  const xy = polar(C, C, 0, 90);
  const onKey = (digit: number) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(digit); }
  };
  return (
    <div className="nw">
      <svg viewBox="0 0 366 366" role="group" aria-label={label}>
        <circle cx={C} cy={C} r={C - 0.5} fill="var(--nw-gap)" />
        {slices.map((s) => {
          const mid = -(s.digit - 1) * STEP, a = mid - STEP / 2, b = mid + STEP / 2;
          const fill = s.tone ? `var(--nw-${s.tone})` : `var(--nw-${s.digit % 2 ? "a" : "b"})`;
          const ink = s.tone ? `var(--nw-${s.tone}-ink)` : "var(--nw-ink)";
          const size = s.tone ? 46 : 39;
          const [px, py] = xy(mid, 103), [nx, ny] = xy(mid, 68);
          const ringSize = s.ring.length > 13 ? 11 : 12.5;
          return (
            <g key={s.digit} role="button" tabIndex={0} aria-label={s.label} aria-pressed={picked === s.digit} className="nw-tap" onClick={() => onPick(s.digit)} onKeyDown={onKey(s.digit)}>
              <path d={sectorPath(xy, a, b, RIM, BAND)} fill={s.strong ? "var(--nw-band)" : "var(--nw-off)"} stroke="var(--nw-gap)" strokeWidth="2.5" />
              <path className="nw-fill nw-edge" d={sectorPath(xy, a, b, OUT, IN)} fill={fill} stroke="var(--nw-gap)" strokeWidth="2.5" />
              <defs>
                <path id={`${uid}r${s.digit}`} d={wordArc(xy, C, mid, (RIM + BAND) / 2, ringSize)} />
                <path id={`${uid}w${s.digit}`} d={wordArc(xy, C, mid, 142, 13)} />
              </defs>
              {s.ring && (
                <text fontSize={ringSize} fontWeight={s.strong ? 700 : 500} letterSpacing=".04em" fill={s.strong ? "var(--nw-band-ink)" : "var(--nw-off-ink)"} textAnchor="middle">
                  <textPath href={`#${uid}r${s.digit}`} startOffset="50%">{s.ring}</textPath>
                </text>
              )}
              <text fontSize="13" fontWeight={s.tone ? 700 : 500} fill={ink} textAnchor="middle">
                <textPath href={`#${uid}w${s.digit}`} startOffset="50%">{s.word}</textPath>
              </text>
              <image href={numberArt(s.art)} x={px - size / 2} y={py - size / 2} width={size} height={size} opacity={s.tone ? 1 : 0.55} />
              <text className="nw-num" x={nx} y={ny} fontSize={s.number.length > 2 ? 15 : s.tone ? 20 : 16} fill={ink} textAnchor="middle" dominantBaseline="central">{s.number}</text>
            </g>
          );
        })}
        {/* The open slice, outlined on top so its neighbors don't cover the line. */}
        {picked != null && (
          <path d={sectorPath(xy, -(picked - 1) * STEP - 19.4, -(picked - 1) * STEP + 19.4, OUT, IN + 1)} fill="none" stroke="var(--nw-ring)" strokeWidth="2.5" strokeLinejoin="round" pointerEvents="none" />
        )}
        <circle cx={C} cy={C} r={IN - 1.5} fill="var(--nw-mid)" />
        <text x={C} y={C - 19} fontSize="13" fontWeight="500" fill="var(--nw-mid-ink)" textAnchor="middle">{middle.label}</text>
        <text className="nw-num" x={C} y={C + 10} fontSize="54" fill="var(--nw-lead)" textAnchor="middle" dominantBaseline="central">{middle.number}</text>
      </svg>
    </div>
  );
}
