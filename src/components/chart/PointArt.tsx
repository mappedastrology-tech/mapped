/**
 * The smaller points of the chart, drawn as fine line symbols (chosen,
 * Dec 26 2026). They're our own paths rather than font characters, because the
 * symbol fonts draw some of them as boxes or not at all on some phones.
 */

/** Each symbol, in a box 24 wide and 24 high. */
const SYMBOL: Record<string, string> = {
  Chiron: "M12 2.6V14.4M17.4 3.4 12 8.4l5.4 5.2M15.4 18a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 0 1 6.8 0z",
  "North Node": "M8.2 16.2C3.4 11 4.6 4 12 4s8.6 7 3.8 12.2M8.8 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM20.2 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
  "South Node": "M8.2 7.8C3.4 13 4.6 20 12 20s8.6-7 3.8-12.2M8.8 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM20.2 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
  Lilith: "M15.6 3A6.2 6.2 0 1 0 15.6 13.2 5.6 5.6 0 0 1 15.6 3zM11.4 14.3V22M7.6 18.4h7.6",
  Ceres: "M8.4 4.4a5.6 5.6 0 1 1 3.8 10V22M8.2 18.2h8",
  Pallas: "M12 2.4 17 8.6 12 14.6 7 8.6zM12 14.6V22M8 18.4h8",
  Juno: "M12 2.4V22M6.2 8.2h11.6M7.9 4.1l8.2 8.2M16.1 4.1 7.9 12.3M8 18.4h8",
  Vesta: "M12 2.6c3.2 3.6 4 6 2.6 8.4a3.1 3.1 0 0 1-5.2 0C8 8.6 9.5 7 12 2.6zM4.6 13l3.8 5h7.2l3.8-5M12 18v3.8",
  "Part of Fortune": "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6",
  Vertex: "M3.4 6l4.6 12.4L12.6 6M14 11.4l6.4 7M20.4 11.4l-6.4 7",
};
/** The four corners of the chart are letters in a thin ring. */
const CORNER: Record<string, string> = { Rising: "AC", Descendant: "DC", Midheaven: "MC", IC: "IC" };

/** Whether a name is one of the points this file can draw. */
export const isPoint = (name: string) => name in SYMBOL || name in CORNER;

export default function PointArt({ name, x, y, size }: { name: string; x: number; y: number; size: number }) {
  if (CORNER[name]) {
    return (
      <>
        <circle cx={x} cy={y} r={size * 0.46} fill="none" stroke="var(--fl-line)" strokeWidth={size * 0.035} />
        <text x={x} y={y + size * 0.02} textAnchor="middle" dominantBaseline="central" fontSize={size * 0.42} fill="var(--fl-ink)" style={{ fontFamily: "var(--font-display)" }}>
          {CORNER[name]}
        </text>
      </>
    );
  }
  if (!SYMBOL[name]) return null;
  const s = (size * 0.98) / 24;
  // Drawn twice: a wide stroke in the page's color keeps the chart's lines from running through it.
  return (
    <g transform={`translate(${x - 12 * s} ${y - 12.2 * s}) scale(${s})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={SYMBOL[name]} stroke="var(--background)" strokeWidth={6} />
      <path d={SYMBOL[name]} stroke="var(--fl-ink)" strokeWidth={1.9} />
    </g>
  );
}
