"use client";

/**
 * ConnectionsTree — the family-tree view at the top of the Connections page.
 *
 * You lead it: a large gold circle holding the constellation of your Sun
 * sign, your signs, a line about today, and a button each for your transits,
 * your year and your places. A dashed gold line runs from your circle to a
 * labelled row for each group: Partner (or Your home), Family, then Friends.
 * Every person is a real button with their initial, their name, and under it
 * who they are to you, so two people with the same name (a father and a son)
 * never look alike. Tapping a person opens their page. With a mouse or a
 * keyboard, the person you're on lights up with their lines and the rest dim.
 *
 * Phones get one tree going down the page, three people to a row. Wider
 * screens get one column per group under a bar from You.
 *
 * Presentational only: data and navigation live in the Maps page.
 */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { constellation } from "./person/art";

export interface TreePerson {
  id: string;
  name: string;
  /** "circle" (partner, children) | "origin" (family) | "friend" */
  group: string;
  /** Who they are to you: "Father", "Brother", "Friend". */
  relation: string;
  /** Their sun sign as the app's short code ("Vir"), or null with no chart. */
  sun?: string | null;
}

/**
 * Each person's star: the brightest star in the constellation of their sun
 * sign, with one line on what it is.
 */
export const SIGN_STARS: Record<string, { star: string; line: string }> = {
  Ari: { star: "Hamal", line: "The ram's head, the brightest star in Aries." },
  Tau: { star: "Aldebaran", line: "The bull's eye, the brightest star in Taurus." },
  Gem: { star: "Pollux", line: "The brighter of the two twins in Gemini." },
  Can: { star: "Al Tarf", line: "The crab's foot, the brightest star in Cancer." },
  Leo: { star: "Regulus", line: "The lion's heart, the brightest star in Leo." },
  Vir: { star: "Spica", line: "The ear of wheat the maiden holds, the brightest star in Virgo." },
  Lib: { star: "Zubeneschamali", line: "The northern claw, the brightest star in Libra." },
  Sco: { star: "Antares", line: "The scorpion's heart, a red supergiant and the brightest star in Scorpio." },
  Sag: { star: "Kaus Australis", line: "The bottom of the archer's bow, the brightest star in Sagittarius." },
  Cap: { star: "Deneb Algedi", line: "The tail of the sea goat, the brightest star in Capricorn." },
  Aqu: { star: "Sadalsuud", line: "The water bearer's shoulder, the brightest star in Aquarius." },
  Pis: { star: "Alpherg", line: "The brightest star in Pisces." },
};
/** A four-pointed star, drawn at the centre of a box `size` wide. */
function StarGlyph({ size, color, hollow }: { size: number; color: string; hollow?: boolean }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="-12 -12 24 24" style={{ display: "block", overflow: "visible" }}>
      <path
        d="M0 -11 C1.2 -3 3 -1.2 11 0 C3 1.2 1.2 3 0 11 C-1.2 3 -3 1.2 -11 0 C-3 -1.2 -1.2 -3 0 -11Z"
        fill={hollow ? "none" : color}
        stroke={color}
        strokeWidth={hollow ? 1.1 : 0}
        strokeDasharray={hollow ? "2 2" : undefined}
      />
    </svg>
  );
}

export const GROUP_COLORS: Record<string, string> = {
  circle: "#d9a191",
  origin: "#aab5d8",
  friend: "#93a5d6",
};
const YOU_COLOR = "#e2c785";
const TRUNK = "rgba(226,199,133,.6)";

/** Your circle, and the ring around it 8 further out. */
const YOU_R = 102;

/** Columns get used from this tree width up; below it the phone tree. */
const WIDE_FROM = 640;

type Node = { id: string; x: number; y: number; p: TreePerson };

interface Line { x1: number; y1: number; x2: number; y2: number; color: string; dashed: boolean; ids: string[] }
interface Label { text: string; x: number; y: number; color: string; center: boolean }

interface Layout { height: number; nodes: Node[]; lines: Line[]; labels: Label[] }

function groupsOf(people: TreePerson[], homeLabel: string) {
  return [
    { key: "circle", label: homeLabel, members: people.filter((p) => p.group === "circle") },
    { key: "origin", label: "Family", members: people.filter((p) => p.group === "origin") },
    { key: "friend", label: "Friends", members: people.filter((p) => p.group === "friend") },
  ].filter((g) => g.members.length > 0);
}

/**
 * Lines along each row, and a straight drop from each row to the next: from
 * the point on the row's line right above the next row's first person, or
 * from the row's first person when the line doesn't reach that far.
 */
function chainRows(rows: Node[][], color: string, lines: Line[]) {
  rows.forEach((row, r) => {
    for (let i = 0; i < row.length - 1; i++) {
      lines.push({ x1: row[i].x, y1: row[i].y, x2: row[i + 1].x, y2: row[i + 1].y, color, dashed: false, ids: [row[i].id, row[i + 1].id] });
    }
    const next = rows[r + 1];
    if (!next) return;
    const xs = row.map((n) => n.x);
    const spans = next[0].x >= Math.min(...xs) && next[0].x <= Math.max(...xs);
    const ids = spans ? row.map((n) => n.id).concat(next[0].id) : [row[0].id, next[0].id];
    lines.push({ x1: spans ? next[0].x : row[0].x, y1: row[0].y, x2: next[0].x, y2: next[0].y, color, dashed: false, ids });
  });
}

/** `head` is the height of the part about you, and `cy` the middle of your circle. */
function phoneLayout(W: number, people: TreePerson[], homeLabel: string, head: number, cy: number): Layout {
  const trunkX = 22;
  const nodes: Node[] = [];
  const lines: Line[] = [];
  const labels: Label[] = [];

  // Three slots across, from just right of the trunk to the edge.
  const x0 = 30;
  const slot = (W - x0) / 3;
  let top = head + 12;
  let lastBranchY = 0;
  for (const g of groupsOf(people, homeLabel)) {
    const color = GROUP_COLORS[g.key];
    labels.push({ text: g.label, x: 34, y: top, color, center: false });
    const rows: Node[][] = [];
    g.members.forEach((p, i) => {
      const r = Math.floor(i / 3);
      if (!rows[r]) rows[r] = [];
      const n: Node = { id: p.id, x: x0 + slot * ((i % 3) + 0.5), y: top + 50 + r * 112, p };
      rows[r].push(n);
      nodes.push(n);
    });
    const first = rows[0][0];
    lines.push({ x1: trunkX, y1: first.y, x2: first.x, y2: first.y, color, dashed: true, ids: g.members.map((p) => p.id) });
    chainRows(rows, color, lines);
    lastBranchY = first.y;
    top = rows[rows.length - 1][0].y + 118;
  }
  if (lastBranchY) {
    lines.push({ x1: trunkX, y1: cy, x2: W / 2 - YOU_R - 8, y2: cy, color: TRUNK, dashed: true, ids: [] });
    lines.push({ x1: trunkX, y1: cy, x2: trunkX, y2: lastBranchY, color: TRUNK, dashed: true, ids: [] });
  }
  return { height: lastBranchY ? top - 22 : head + 8, nodes, lines, labels };
}

/** `cx` is the middle of your circle, which sits to the left of your name here. */
function wideLayout(W: number, people: TreePerson[], homeLabel: string, head: number, cx: number, cy: number): Layout {
  const nodes: Node[] = [];
  const lines: Line[] = [];
  const labels: Label[] = [];

  const groups = groupsOf(people, homeLabel);
  const barY = head + 12;
  let bottom = barY;
  const colXs: number[] = [];
  groups.forEach((g, gi) => {
    const color = GROUP_COLORS[g.key];
    const colX = (W * (2 * gi + 1)) / (2 * groups.length);
    colXs.push(colX);
    labels.push({ text: g.label, x: colX, y: barY + 16, color, center: true });
    // Up to three stack in one column; more go two across.
    const perRow = g.members.length > 3 ? 2 : 1;
    const rows: Node[][] = [];
    g.members.forEach((p, i) => {
      const r = Math.floor(i / perRow);
      if (!rows[r]) rows[r] = [];
      const alone = perRow === 2 && i === g.members.length - 1 && i % 2 === 0;
      const x = perRow === 1 || alone ? colX : colX + (i % 2 ? 55 : -55);
      const n: Node = { id: p.id, x, y: barY + 90 + r * 112, p };
      rows[r].push(n);
      nodes.push(n);
    });
    // A drop from the bar to the group's first row, with a gap for its
    // label. With two across it lands on the line between the pair.
    const first = rows[0][0];
    const ids = g.members.map((p) => p.id);
    lines.push({ x1: colX, y1: barY, x2: colX, y2: barY + 10, color, dashed: true, ids });
    lines.push({ x1: colX, y1: barY + 48, x2: colX, y2: first.y, color, dashed: true, ids });
    chainRows(rows, color, lines);
    bottom = Math.max(bottom, rows[rows.length - 1][0].y);
  });
  if (colXs.length) {
    lines.push({ x1: cx, y1: cy + YOU_R + 8, x2: cx, y2: barY, color: TRUNK, dashed: true, ids: [] });
    lines.push({ x1: Math.min(cx, colXs[0]), y1: barY, x2: Math.max(cx, colXs[colXs.length - 1]), y2: barY, color: TRUNK, dashed: true, ids: [] });
  }
  return { height: colXs.length ? bottom + 96 : head + 8, nodes, lines, labels };
}

/** What the top of the tree says about the reader. */
export interface TreeYou {
  /** Their Sun sign's short code, or null with no chart or no sure sign. */
  sun: string | null;
  hasChart: boolean;
  /** "Cancer Sun, Virgo Moon, Leo rising" */
  signs: string;
  /** One line about today's sky, or null until it's here. */
  today: string | null;
}

const PILL: CSSProperties = { minHeight: 44, padding: "0 15px", borderRadius: 999, border: "1px solid rgba(226,199,133,.5)", background: "rgba(7,9,19,.7)", color: "#f3e6c6", fontFamily: "var(--font-ui)", fontSize: 14, fontWeight: 600, whiteSpace: "nowrap", cursor: "pointer" };

/** Your circle: gold, with your Sun sign's constellation in it. */
function YouCircle({ sun }: { sun: string | null }) {
  const c = constellation(sun, 110, 110, 66), size = 2 * (YOU_R + 8);
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 220 220" style={{ display: "block", overflow: "visible", filter: "drop-shadow(0 0 26px rgba(226,199,133,.38))" }}>
      <circle cx="110" cy="110" r="109" fill="#0b0d1c" stroke={YOU_COLOR} strokeOpacity=".35" />
      <circle cx="110" cy="110" r={YOU_R} fill="#14162e" stroke={YOU_COLOR} strokeWidth="1.8" />
      {c?.lines.map((l, i) => <polyline key={i} points={l.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")} fill="none" stroke={YOU_COLOR} strokeOpacity=".6" />)}
      {c && Object.entries(c.at).map(([k, p]) => <circle key={k} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={p.size * 1.35} fill="#fff6e2" />)}
      {!c && <g transform="translate(83 83)"><StarGlyph size={54} color={YOU_COLOR} hollow /></g>}
    </svg>
  );
}

export default function ConnectionsTree({
  people,
  homeLabel,
  you,
  onSelectPerson,
  onSelectSelf,
  onOpenYear,
  onOpenPlaces,
  onEditChart,
}: {
  people: TreePerson[];
  homeLabel: string;
  you: TreeYou;
  onSelectPerson: (id: string) => void;
  onSelectSelf: () => void;
  onOpenYear: () => void;
  onOpenPlaces: () => void;
  onEditChart: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const circleRef = useRef<HTMLButtonElement>(null);
  const [width, setWidth] = useState(0);
  // Where your part ends and where your circle is, so the lines start from it however long your line runs.
  const [head, setHead] = useState({ height: 0, cx: 0, cy: 0 });
  // The star under the mouse or the keyboard focus.
  const [lit, setLit] = useState<string | null>(null);

  // Track the tree's own width and your part's height; the observer reports both once on start.
  useEffect(() => {
    const box = boxRef.current, top = headRef.current;
    if (!box || !top) return;
    const ro = new ResizeObserver(() => {
      setWidth(Math.round(box.clientWidth));
      const c = circleRef.current;
      if (!c) return;
      const next = { height: Math.round(top.offsetHeight), cx: Math.round(c.offsetLeft + c.offsetWidth / 2), cy: Math.round(c.offsetTop + c.offsetHeight / 2) };
      setHead((was) => (was.height === next.height && was.cx === next.cx && was.cy === next.cy ? was : next));
    });
    ro.observe(box);
    ro.observe(top);
    // On a laptop the words sit beside your circle, so when they get wider the circle moves.
    if (circleRef.current?.nextElementSibling) ro.observe(circleRef.current.nextElementSibling);
    return () => ro.disconnect();
  }, []);

  const wide = width >= WIDE_FROM;
  const layout: Layout | null = !width || !head.height ? null
    : wide ? wideLayout(width, people, homeLabel, head.height, head.cx, head.cy) : phoneLayout(width, people, homeLabel, head.height, head.cy);
  const height = layout?.height ?? 560;
  // As wide as the gap between two people, so a tap near the edge of one name
  // never opens the person beside them.
  const tapWidth = wide ? 110 : Math.min(116, Math.floor((width - 30) / 3));

  // A fixed scatter of faint stars behind the tree.
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = width * dpr;
    cv.height = height * dpr;
    const c = cv.getContext("2d");
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, width, height);
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const count = Math.round((width * height) / 900);
    for (let i = 0; i < count; i++) {
      const m = rnd();
      c.globalAlpha = 0.15 + m * 0.55;
      c.fillStyle = "#f6efdc";
      c.beginPath();
      c.arc(rnd() * width, rnd() * height, m > 0.93 ? 1.5 : 0.7, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }, [width, height]);

  const colorOf = (n: Node) => GROUP_COLORS[n.p.group] ?? YOU_COLOR;
  const starOf = (code?: string | null) => (code ? SIGN_STARS[code] ?? null : null);
  const mine = starOf(you.sun);
  // Three buttons fit on one line down to the narrowest phones.
  const pill = width < 340 ? { ...PILL, padding: "0 11px" } : PILL;

  return (
    <div>
      <div
        ref={boxRef}
        className="relative overflow-hidden"
        style={{ height, borderRadius: 22, background: "#070913", border: "1px solid rgba(226,199,133,.18)" }}
      >
        <canvas ref={canvasRef} aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, width: "100%", height }} />
        {/* You, first for a keyboard and a screen reader, and above the lines. */}
        <div ref={headRef} style={{ position: "absolute", left: 0, right: 0, top: 0, zIndex: 1, display: "flex", flexDirection: wide ? "row" : "column", alignItems: "center", justifyContent: "center", gap: wide ? 34 : 10, padding: wide ? "30px 32px 22px" : "28px 16px 22px", textAlign: wide ? "left" : "center" }}>
          <button ref={circleRef} onClick={you.hasChart ? onSelectSelf : onEditChart} aria-label={you.hasChart ? `You, ${you.signs}. Open your transits` : "You. Add your birth details"} style={{ flex: "0 0 auto", padding: 0, border: "none", borderRadius: 999, background: "none", cursor: "pointer" }}>
            <YouCircle sun={you.sun} />
          </button>
          <div style={{ minWidth: 0, maxWidth: wide ? 380 : undefined }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: 66, lineHeight: 0.95, letterSpacing: "-.02em", color: "#fff6e2" }}>You</h2>
            <p style={{ margin: "7px 0 0", fontFamily: "var(--font-ui)", fontSize: 14.5, lineHeight: 1.4, color: "#d8c9a8" }}>
              {you.hasChart ? you.signs : "Add your birth date to see your sky here."}
              {mine && <span style={{ display: "block", fontSize: 12.5, color: "#e2c785" }}>★ {mine.star}</span>}
            </p>
            {you.hasChart && (
              <p style={{ margin: wide ? "10px 0 0" : "12px auto 0", maxWidth: wide ? undefined : 300, minHeight: "2.4em", fontFamily: "var(--font-display)", fontStyle: "italic", fontSize: 22, lineHeight: 1.2, color: "#e2c785", textWrap: "balance" }}>{you.today}</p>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: wide ? "flex-start" : "center", gap: 8, marginTop: 16 }}>
              {you.hasChart ? (
                <>
                  <button onClick={onSelectSelf} style={{ ...pill, background: YOU_COLOR, borderColor: YOU_COLOR, color: "#21170d" }}>Your transits</button>
                  <button onClick={onOpenYear} style={pill} aria-label="Your year">Year</button>
                  <button onClick={onOpenPlaces} style={pill} aria-label="Your places map">Places</button>
                </>
              ) : <button onClick={onEditChart} style={{ ...PILL, background: YOU_COLOR, borderColor: YOU_COLOR, color: "#21170d" }}>Add your birth details</button>}
            </div>
          </div>
        </div>
        {layout && (
          <>
            {/* The stars sit under the lines, so each line runs straight through a star's middle. */}
            {layout.nodes.map((n) => {
              const color = colorOf(n), on = lit === n.id;
              const glow = on ? `drop-shadow(0 0 10px ${color})` : `drop-shadow(0 0 6px ${color}99)`;
              return (
                <div
                  key={`g-${n.id}`}
                  aria-hidden="true"
                  style={{
                    position: "absolute", left: n.x, top: n.y, width: 44, height: 44, marginLeft: -22, marginTop: -22,
                    display: "grid", placeItems: "center", pointerEvents: "none",
                    filter: `${glow}${lit && !on ? " brightness(.5) saturate(.6)" : ""}`,
                    transform: on ? "scale(1.18)" : undefined, transition: "transform .2s, filter .2s",
                  }}
                >
                  <StarGlyph size={44} color={color} hollow={!starOf(n.p.sun)} />
                </div>
              );
            })}
            <svg aria-hidden="true" width={width} height={height} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
              {layout.lines.map((l, i) => {
                const lineLit = !!lit && l.ids.includes(lit);
                return (
                  <line
                    key={i}
                    x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
                    stroke={l.color}
                    strokeOpacity={lit && l.ids.length && !lineLit ? 0.15 : l.dashed ? 0.8 : 0.6}
                    strokeWidth={l.dashed ? 1.6 : 1.4}
                    strokeDasharray={l.dashed ? "4 5" : undefined}
                    style={{ transition: "stroke-opacity .2s" }}
                  />
                );
              })}
            </svg>
            {layout.labels.map((g) => (
              <div
                key={g.text}
                aria-hidden="true"
                style={{ position: "absolute", left: g.x, top: g.y, transform: g.center ? "translateX(-50%)" : undefined, color: g.color, fontFamily: "var(--font-display)", fontStyle: "italic", fontSize: 21, lineHeight: 1, whiteSpace: "nowrap", pointerEvents: "none" }}
              >
                {g.text}
              </div>
            ))}
            {layout.nodes.map((n) => {
              const star = starOf(n.p.sun);
              const text = (t: string, style: CSSProperties) => (
                <span aria-hidden="true" style={{ maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "var(--font-ui)", padding: "0 4px", borderRadius: 4, background: "rgba(7,9,19,.88)", ...style }}>{t}</span>
              );
              return (
                <button
                  key={n.id}
                  // By id, never by name: two people can share a name.
                  onClick={() => onSelectPerson(n.id)}
                  onPointerEnter={(e) => { if (e.pointerType === "mouse") setLit(n.id); }}
                  onPointerLeave={() => setLit(null)}
                  onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setLit(n.id); }}
                  onBlur={() => setLit(null)}
                  aria-label={`${n.p.name}, ${n.p.relation}${star ? `, star ${star.star}` : ""}`}
                  style={{
                    position: "absolute", left: n.x, top: n.y, transform: "translate(-50%, -22px)", width: tapWidth,
                    display: "flex", flexDirection: "column", alignItems: "center", gap: 0,
                    background: "none", border: "none", padding: 0, cursor: "pointer", color: "inherit",
                    filter: lit && lit !== n.id ? "brightness(.5) saturate(.6)" : undefined, transition: "filter .2s",
                  }}
                >
                  <span aria-hidden="true" style={{ width: 44, height: 44, flex: "0 0 auto", marginBottom: 1 }} />
                  {text(n.p.name, { fontSize: 13.5, fontWeight: 600, color: "#f6efdc", lineHeight: 1.15 })}
                  {text(n.p.relation, { fontSize: 11, color: "#c9bda5", lineHeight: 1.2 })}
                  {text(star ? `★ ${star.star}` : "No star yet", { fontSize: 11, color: star ? "#e2c785" : "#8f846f", lineHeight: 1.2 })}
                </button>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
