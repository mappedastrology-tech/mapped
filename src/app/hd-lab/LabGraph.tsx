"use client";

/**
 * HdBodyGraph — the bodygraph drawing on the Human Design page: a soft body
 * silhouette, the nine centers colored by definition, the faint web of all 36
 * channels, glowing amber wiring for the person's own channels, and all 64
 * gates as numbered circles.
 *
 * Tapping a center or a gate calls onPick. The drawing itself is one labelled
 * image to a screen reader, because the page lists every center and every
 * active gate as ordinary buttons underneath it.
 *
 * `mini` draws the same thing without numbers, small, as decoration.
 */

import { CENTER_NAMES, CHANNELS, type CenterId } from "@/lib/humanDesign/data";

/** Gate positions in the 300×622 viewBox. Neighbours sit at least 20 units
 *  apart, so the numbers can be drawn at a readable size and tapped. */
const GATE_POS: Record<number, [number, number]> = {
  // Head
  64: [128, 52], 61: [150, 52], 63: [172, 52],
  // Ajna
  47: [128, 88], 24: [150, 88], 4: [172, 88], 17: [139, 109], 11: [161, 109], 43: [150, 131],
  // Throat
  62: [128, 182], 23: [150, 182], 56: [172, 182], 16: [128, 202], 35: [172, 202], 20: [128, 222],
  12: [172, 222], 45: [172, 242], 31: [128, 262], 8: [150, 262], 33: [172, 262],
  // G
  1: [150, 304], 7: [132, 324], 13: [168, 324], 10: [114, 344], 25: [186, 344], 15: [132, 364], 46: [168, 364], 2: [150, 384],
  // Heart
  21: [244, 354], 51: [224, 366], 26: [224, 387], 40: [244, 399],
  // Sacral
  5: [128, 436], 14: [150, 436], 29: [172, 436], 34: [128, 456], 27: [128, 476], 59: [172, 476],
  42: [128, 496], 3: [150, 496], 9: [172, 496],
  // Spleen
  48: [20, 415], 57: [40, 429], 44: [60, 443], 50: [78, 459], 32: [60, 475], 28: [40, 489], 18: [20, 503],
  // Solar Plexus
  36: [280, 415], 22: [260, 429], 37: [240, 443], 6: [222, 459], 49: [240, 475], 55: [260, 489], 30: [280, 503],
  // Root
  53: [128, 544], 60: [150, 544], 52: [172, 544], 54: [128, 564], 19: [172, 564], 38: [128, 584], 39: [172, 584],
  58: [128, 604], 41: [172, 604],
};

/** Channels that would cut across a center if drawn straight: curve through here. */
const BEND: Record<string, [number, number]> = {
  "16-48": [0, 240],
  "20-57": [18, 270],
  "20-34": [58, 339],
  "34-57": [92, 428],
  "12-22": [292, 262],
  "35-36": [306, 240],
  "26-44": [140, 408],
};

function channelPath(gates: [number, number]): string {
  const [x1, y1] = GATE_POS[gates[0]];
  const [x2, y2] = GATE_POS[gates[1]];
  const bend = BEND[`${gates[0]}-${gates[1]}`];
  return bend ? `M${x1} ${y1}Q${bend[0]} ${bend[1]} ${x2} ${y2}` : `M${x1} ${y1}L${x2} ${y2}`;
}

const CENTERS: { id: CenterId; d: string; color: string; label: string; at: [number, number]; anchor: "start" | "middle" | "end" }[] = [
  { id: "head", d: "M150 2L204 66H96Z", color: "#d4a13a", label: "Head", at: [200, 40], anchor: "start" },
  { id: "ajna", d: "M94 74H206L150 158Z", color: "#8aa055", label: "Ajna", at: [200, 104], anchor: "start" },
  { id: "throat", d: "M115 169H185V275H115Z", color: "#c9a961", label: "Throat", at: [110, 182], anchor: "end" },
  { id: "g", d: "M150 290L204 344L150 398L96 344Z", color: "#d4a13a", label: "Identity", at: [150, 344], anchor: "middle" },
  { id: "heart", d: "M258 334V419L204 377Z", color: "#c07a52", label: "Heart", at: [250, 324], anchor: "middle" },
  { id: "sacral", d: "M115 423H185V509H115Z", color: "#c07a52", label: "Sacral", at: [157, 457], anchor: "middle" },
  { id: "spleen", d: "M7 398V520L96 459Z", color: "#8aa055", label: "Spleen", at: [7, 533], anchor: "start" },
  { id: "solarPlexus", d: "M293 398V520L204 459Z", color: "#9d8fd0", label: "Solar Plexus", at: [293, 533], anchor: "end" },
  { id: "root", d: "M115 531H185V617H115Z", color: "#8aa055", label: "Root", at: [150, 575], anchor: "middle" },
];

export type HdPick = { kind: "center"; id: CenterId } | { kind: "gate"; gate: number };

export interface Palette { colors: Record<CenterId, string>; line: string; outline: string; open: string; on: string; body: string; glow: string }
export default function LabGraph({
  p,
  definedCenters,
  definedChannels,
  activeGates,
  onPick,
  mini = false,
  plain = false,
}: {
  p: Palette;
  definedCenters: CenterId[];
  definedChannels: { gates: [number, number] }[];
  activeGates: number[];
  onPick?: (pick: HdPick) => void;
  mini?: boolean;
  plain?: boolean;
}) {
  const defined = new Set(definedCenters);
  const active = new Set(activeGates);
  const names = (on: boolean) => CENTERS.filter((c) => defined.has(c.id) === on).map((c) => CENTER_NAMES[c.id]).join(", ") || "none";
  const label = `Your body graph. Colored centers: ${names(true)}. Open centers: ${names(false)}. Every center and gate is explained in the lists on this page.`;

  const svg = (
    <svg
      viewBox="0 0 300 622"
      style={{ width: "100%", height: "auto", display: "block" }}
      fontFamily="'DM Sans', sans-serif"
      {...(mini ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
    >
      {/* body silhouette */}
      <g fill={p.body}>
        <ellipse cx="150" cy="56" rx="62" ry="62" />
        <path d="M44 214C52 170 104 152 150 150C196 152 248 170 256 214L262 340C284 390 298 440 292 520C262 590 210 620 150 621C90 620 38 590 8 520C2 440 16 390 38 340Z" />
      </g>

      {/* all 36 channels, faint */}
      <g stroke={p.line} strokeWidth={mini ? 1.6 : 1.4} fill="none" strokeLinecap="round">
        {CHANNELS.map((ch) => <path key={ch.gates.join("-")} d={channelPath(ch.gates)} />)}
      </g>

      {/* the person's own channels */}
      <g fill="none" strokeLinecap="round">
        {definedChannels.map((ch) => <path key={`g${ch.gates.join("-")}`} d={channelPath(ch.gates)} stroke={p.glow} strokeOpacity="0.3" strokeWidth={mini ? 13 : 10} />)}
        {definedChannels.map((ch) => <path key={ch.gates.join("-")} d={channelPath(ch.gates)} stroke={p.glow} strokeWidth={mini ? 5.5 : 4.5} />)}
      </g>

      {CENTERS.map((c) => {
        const on = defined.has(c.id);
        return (
          <path
            key={c.id}
            d={c.d}
            strokeLinejoin="round"
            fill={on ? p.colors[c.id] : p.open}
            fillOpacity={1}
            stroke={on ? p.on : p.outline}
            strokeWidth={mini ? 2 : 1.5}
            onClick={onPick && (() => onPick({ kind: "center", id: c.id }))}
            style={onPick && { cursor: "pointer" }}
          />
        );
      })}

      {!mini && (
        <>
          <g fontSize="9" fontWeight="600" fill="#f3ead0" stroke="#0a0f20" strokeWidth="2.6" paintOrder="stroke" style={{ pointerEvents: "none" }}>
            {CENTERS.map((c) => {
              const inside = c.anchor === "middle" && c.id !== "heart";
              return (
                <text key={c.id} x={c.at[0]} y={c.at[1]} textAnchor={c.anchor} dominantBaseline="central"
                  {...(inside && defined.has(c.id) ? { fill: "#1d1508", stroke: "none" } : {})}>
                  {c.label}
                </text>
              );
            })}
          </g>
          <g fontSize="9.6" textAnchor="middle">
            {Object.entries(GATE_POS).map(([key, [x, y]]) => {
              const num = Number(key);
              const on = active.has(num);
              return (
                <g
                  key={num}
                  transform={`translate(${x} ${y})`}
                  onClick={onPick && (() => onPick({ kind: "gate", gate: num }))}
                  style={onPick && { cursor: "pointer" }}
                >
                  <circle r={10.5} fill="transparent" />
                  <circle
                    r={8.6}
                    fill={on ? "#f0c566" : "#171d30"}
                    stroke={on ? "#fff6df" : "rgba(232,236,251,0.35)"}
                    strokeWidth={on ? 1.2 : 0.7}
                  />
                  <text y={3.4} fontWeight={on ? 700 : 500} fill={on ? "#12203a" : "#e8ecfb"}>{num}</text>
                </g>
              );
            })}
          </g>
        </>
      )}
    </svg>
  );

  if (mini || plain) return svg;

  return (
    <div
      className="relative mx-auto w-full"
      style={{ maxWidth: 430, borderRadius: 24, padding: "16px 10px 16px", background: "#2C2216", border: "0.5px solid rgba(201,169,97,0.16)" }}
    >
      {svg}
      <div className="flex justify-center flex-wrap gap-x-5 gap-y-1.5 mt-3 text-[12px]" style={{ color: "#e8ecfb" }}>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" style={{ width: 11, height: 11, borderRadius: 2, background: "#d4a13a" }} />
          Colored: always on
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" style={{ width: 11, height: 11, borderRadius: 2, border: "1.4px solid rgba(232,236,251,0.6)" }} />
          Open: picks up other people
        </span>
      </div>
    </div>
  );
}
