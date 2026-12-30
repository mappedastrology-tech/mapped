"use client";

import { LINES, LINE_KEYS, MOUNTS, handX, type LineKey } from "@/lib/palmLines";
import type { Hand } from "@/lib/palmistry";

/**
 * Mapped's painted hand with the palm lines drawn on it. `on` is the part being
 * read: a line lights up and the rest fade, the mounts get rings, and the hand
 * shape gets a frame. With no `on`, every line shows. The lines are where
 * palmistry puts them, the same for everyone, not traced from a photo.
 */
export default function PalmHand({ hand, on, onPick, faded = false, label }: {
  hand: Hand;
  on?: string;
  onPick?: (key: LineKey) => void;
  faded?: boolean;
  label?: string;
}) {
  const flip = hand === "right" ? "translate(1254 0) scale(-1 1)" : undefined;
  const x = hand === "right" ? 1254 - 190 - 800 : 190;
  const all = on === undefined;
  return (
    <svg viewBox={`${x} 30 800 1190`} className="block w-full h-auto select-none" style={{ opacity: faded ? 0.4 : 1 }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <g transform={flip}>
        <image href="/images/hand-cutout.webp" width={1254} height={1254} />
        {!faded && LINE_KEYS.map((k) => {
          const lit = all || on === k;
          return (
            <g key={k} fill="none" strokeLinecap="round">
              {lit && <path d={LINES[k].path} stroke="#fffaf0" strokeWidth={26} opacity={0.75} />}
              <path d={LINES[k].path} stroke={LINES[k].color} strokeWidth={15} opacity={lit ? 1 : 0.4} className="palm-line" />
              {onPick && <path d={LINES[k].path} stroke="transparent" strokeWidth={64} pointerEvents="stroke" onClick={() => onPick(k)} style={{ cursor: "pointer" }} />}
            </g>
          );
        })}
        {on === "handShape" && (
          <g fill="none" stroke="#5b4796" strokeWidth={11} strokeDasharray="4 26" strokeLinecap="round">
            <rect x={466} y={486} width={470} height={516} rx={60} />
            <path d="M652 62 V470" />
          </g>
        )}
      </g>
      {on === "mounts" && MOUNTS.map((m) => (
        <g key={m.name}>
          <ellipse cx={handX(m.x, hand)} cy={m.y} rx={m.rx} ry={m.ry} fill="#e6dcf5" fillOpacity={0.72} stroke="#5b4796" strokeWidth={6} />
          <text x={handX(m.x, hand)} y={m.y + (m.sign ? 20 : 12)} textAnchor="middle" style={{ fontFamily: "var(--font-ui)", fontSize: m.sign ? 58 : 40, fontWeight: 600, fill: "#2b2440" }}>{m.sign ? `${m.sign}\uFE0E` : m.name}</text>
        </g>
      ))}
    </svg>
  );
}
