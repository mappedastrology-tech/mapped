"use client";

/**
 * The past life map: the birthday around the edge, the center in the middle,
 * and a color for each line that crosses it (Taylor's pick, Dec 31 2026).
 *
 * The drawing is Mapped's own. It leaves out the eight-sided outline, the two
 * crossed squares, the ages, the heart and the dollar sign, which belong to a
 * registered trademark. Please keep them out.
 *
 * Each line is one button that lights it up. The family lines have a button at
 * both ends, and a keyboard only stops at the first.
 */

import { LINES, type LineId, type PastLifeMap as Numbers, type SpotId } from "@/lib/pastLife";

const W = 354, H = 398, CX = 177, CY = 200, EDGE = 148, R = 19;
/** How far from the middle each number of a straight line sits. */
const RINGS = [EDGE, 107, 66];
const at = (r: number, degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  return { x: Math.round((CX + r * Math.sin(a)) * 10) / 10, y: Math.round((CY - r * Math.cos(a)) * 10) / 10 };
};

interface Dot { id: SpotId; line: LineId; x: number; y: number }
const arm = (line: LineId, degrees: number, ids: SpotId[]): Dot[] => ids.map((id, i) => ({ id, line, ...at(RINGS[i], degrees) }));
const DOTS: Dot[] = [
  ...arm("you", 270, ["you1", "you2", "you3"]),
  ...arm("talents", 0, ["talent1", "talent2", "talent3"]),
  ...arm("work", 90, ["work1", "work2", "work3"]),
  ...arm("tail", 180, ["learn", "now", "past"]),
  { id: "dad1", line: "dad", ...at(EDGE, 302) }, { id: "dad2", line: "dad", ...at(EDGE, 122) },
  { id: "mom1", line: "mom", ...at(EDGE, 58) }, { id: "mom2", line: "mom", ...at(EDGE, 238) },
];
const dot = (id: SpotId) => DOTS.find((d) => d.id === id)!;
/** Where each line starts and ends. */
const PATHS: { line: LineId; from: { x: number; y: number }; to: { x: number; y: number } }[] = [
  { line: "you", from: { x: CX, y: CY }, to: dot("you1") },
  { line: "talents", from: { x: CX, y: CY }, to: dot("talent1") },
  { line: "work", from: { x: CX, y: CY }, to: dot("work1") },
  { line: "tail", from: { x: CX, y: CY }, to: dot("learn") },
  { line: "dad", from: dot("dad1"), to: dot("dad2") },
  { line: "mom", from: dot("mom1"), to: dot("mom2") },
];

type Words = { text: string; x: number; y: number; anchor?: "start" | "middle" | "end"; line: LineId; soft?: boolean };
const WORDS: Words[] = [
  { text: "Talents", x: CX, y: 24, line: "talents" },
  { text: "You", x: 29, y: CY - 27, line: "you" },
  { text: "Work", x: 325, y: CY - 27, line: "work" },
  { text: "Center", x: CX + 23, y: CY - 50, anchor: "start", line: "center" },
  { text: "Past life", x: CX + 27, y: dot("past").y + 4.5, anchor: "start", line: "tail" },
  { text: "Right now", x: CX + 27, y: dot("now").y + 4.5, anchor: "start", line: "tail" },
  { text: "To learn", x: CX + 27, y: dot("learn").y + 4.5, anchor: "start", line: "tail" },
  { text: "Karmic tail", x: CX, y: dot("learn").y + 38, line: "tail" },
  { text: "Dad's side", x: 8, y: dot("dad1").y - 43, anchor: "start", line: "dad" }, { text: "the gift", x: 8, y: dot("dad1").y - 27, anchor: "start", line: "dad", soft: true },
  { text: "Mom's side", x: 346, y: dot("mom1").y - 43, anchor: "end", line: "mom" }, { text: "the gift", x: 346, y: dot("mom1").y - 27, anchor: "end", line: "mom", soft: true },
  { text: "Mom's side", x: 8, y: dot("mom2").y + 37, anchor: "start", line: "mom" }, { text: "the lesson", x: 8, y: dot("mom2").y + 53, anchor: "start", line: "mom", soft: true },
  { text: "Dad's side", x: 346, y: dot("dad2").y + 37, anchor: "end", line: "dad" }, { text: "the lesson", x: 346, y: dot("dad2").y + 53, anchor: "end", line: "dad", soft: true },
];

/** The part of the drawing each button covers: left, top, width, height. Never under 44 across on a phone. */
const TAPS: { line: LineId; box: [number, number, number, number]; again?: boolean }[] = [
  { line: "tail", box: [CX - 26, CY + 40, 112, 156] },
  { line: "you", box: [0, CY - 42, 140, 67] },
  { line: "talents", box: [CX - 26, 6, 52, 152] },
  { line: "work", box: [214, CY - 42, 140, 67] },
  { line: "center", box: [CX - 30, CY - 30, 60, 60] },
  { line: "mom", box: [264, 60, 90, 92] },
  { line: "dad", box: [0, 60, 90, 92] },
  { line: "mom", box: [0, 252, 90, 92], again: true },
  { line: "dad", box: [264, 252, 90, 92], again: true },
];

export default function PastLifeMap({ map, lit, onPick }: { map: Numbers; lit: LineId; onPick: (line: LineId) => void }) {
  return (
    <div role="group" aria-label="Your past life map" className="pl-map relative mx-auto w-full max-w-[440px]">
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="block w-full h-auto">
        <circle cx={CX} cy={CY} r={EDGE} className="pl-disc" />
        <circle cx={CX} cy={CY} r={RINGS[2]} className="pl-ring" />
        {PATHS.map((p) => (
          <path key={p.line} d={`M${p.from.x} ${p.from.y}L${p.to.x} ${p.to.y}`} data-line={p.line} data-lit={p.line === lit || undefined} className="pl-path" />
        ))}
        {DOTS.map((d) => (
          <g key={d.id} data-line={d.line}>
            <circle cx={d.x} cy={d.y} r={R} className="pl-dot" />
            <text x={d.x} y={d.y + 8.6} textAnchor="middle" fontSize="26" className="pl-number">{map[d.id].value}</text>
          </g>
        ))}
        <g data-line="center" data-lit={lit === "center" || undefined}>
          <circle cx={CX} cy={CY} r="27" className="pl-dot" />
          <text x={CX} y={CY + 12} textAnchor="middle" fontSize="36" className="pl-number">{map.center.value}</text>
        </g>
        {WORDS.map((w, i) => (
          <text key={i} x={w.x} y={w.y} textAnchor={w.anchor ?? "middle"} fontSize="13" data-tail={w.line === "tail" || undefined} data-soft={w.soft || undefined} className="pl-word">{w.text}</text>
        ))}
      </svg>
      {TAPS.map(({ line, box: [x, y, w, h], again }) => (
        <button
          key={`${line}${again ? 2 : 1}`}
          onClick={() => onPick(line)}
          aria-pressed={again ? undefined : lit === line}
          aria-controls="pl-reading"
          aria-label={`${LINES[line].name}, ${LINES[line].spots.map((id) => map[id].value).join(", ")}`}
          aria-hidden={again || undefined}
          tabIndex={again ? -1 : undefined}
          className="pl-tap absolute"
          style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` }}
        />
      ))}
    </div>
  );
}
