"use client";

/**
 * ConnectionsTree — the family-tree view at the top of the Connections page.
 *
 * You sit at the top, and a dashed gold line runs from you to a labelled row
 * for each group: Partner (or Your home), Family, then Friends. Every person
 * is a real button with their initial, their name, and under it who they are
 * to you, so two people with the same name (a father and a son) never look
 * alike. Tapping someone lights them and their lines up, dims the rest, and
 * opens a small card under the tree with a button into their page.
 *
 * Phones get one tree going down the page, three people to a row. Wider
 * screens get one column per group under a bar from You.
 *
 * Presentational only: data and navigation live in the Maps page.
 */

import { useEffect, useRef, useState } from "react";

export interface TreePerson {
  id: string;
  name: string;
  /** "circle" (partner, children) | "origin" (family) | "friend" */
  group: string;
  /** Who they are to you: "Father", "Brother", "Friend". */
  relation: string;
}

export const GROUP_COLORS: Record<string, string> = {
  circle: "#d9a191",
  origin: "#aab5d8",
  friend: "#93a5d6",
};
const YOU_COLOR = "#e2c785";
const PLACES_COLOR = "#c9a961";
const TRUNK = "rgba(226,199,133,.6)";

/** Columns get used from this tree width up; below it the phone tree. */
const WIDE_FROM = 640;

type Node =
  | { kind: "you"; id: "you"; x: number; y: number }
  | { kind: "places"; id: "places"; x: number; y: number }
  | { kind: "person"; id: string; x: number; y: number; p: TreePerson };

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

function phoneLayout(W: number, people: TreePerson[], homeLabel: string): Layout {
  const cx = W / 2;
  const trunkX = 22;
  const nodes: Node[] = [];
  const lines: Line[] = [];
  const labels: Label[] = [];
  nodes.push({ kind: "you", id: "you", x: cx, y: 48 });
  nodes.push({ kind: "places", id: "places", x: W - 52, y: 48 });
  lines.push({ x1: cx, y1: 48, x2: W - 52, y2: 48, color: PLACES_COLOR, dashed: true, ids: ["places"] });

  // Three slots across, from just right of the trunk to the edge.
  const x0 = 30;
  const slot = (W - x0) / 3;
  let top = 122;
  let lastBranchY = 48;
  for (const g of groupsOf(people, homeLabel)) {
    const color = GROUP_COLORS[g.key];
    labels.push({ text: g.label, x: 34, y: top, color, center: false });
    const rows: Node[][] = [];
    g.members.forEach((p, i) => {
      const r = Math.floor(i / 3);
      if (!rows[r]) rows[r] = [];
      const n: Node = { kind: "person", id: p.id, x: x0 + slot * ((i % 3) + 0.5), y: top + 48 + r * 95, p };
      rows[r].push(n);
      nodes.push(n);
    });
    const first = rows[0][0];
    lines.push({ x1: trunkX, y1: first.y, x2: first.x, y2: first.y, color, dashed: true, ids: g.members.map((p) => p.id) });
    chainRows(rows, color, lines);
    lastBranchY = first.y;
    top = rows[rows.length - 1][0].y + 100;
  }
  if (lastBranchY > 48) {
    lines.push({ x1: trunkX, y1: 48, x2: cx - 28, y2: 48, color: TRUNK, dashed: true, ids: [] });
    lines.push({ x1: trunkX, y1: 48, x2: trunkX, y2: lastBranchY, color: TRUNK, dashed: true, ids: [] });
  }
  return { height: Math.max(top - 22, 150), nodes, lines, labels };
}

function wideLayout(W: number, people: TreePerson[], homeLabel: string): Layout {
  const cx = W / 2;
  const nodes: Node[] = [];
  const lines: Line[] = [];
  const labels: Label[] = [];
  nodes.push({ kind: "you", id: "you", x: cx, y: 50 });
  nodes.push({ kind: "places", id: "places", x: cx + 130, y: 50 });
  lines.push({ x1: cx, y1: 50, x2: cx + 130, y2: 50, color: PLACES_COLOR, dashed: true, ids: ["places"] });

  const groups = groupsOf(people, homeLabel);
  const barY = 118;
  let bottom = 150;
  const colXs: number[] = [];
  groups.forEach((g, gi) => {
    const color = GROUP_COLORS[g.key];
    const colX = (W * (2 * gi + 1)) / (2 * groups.length);
    colXs.push(colX);
    labels.push({ text: g.label, x: colX, y: 140, color, center: true });
    // Up to three stack in one column; more go two across.
    const perRow = g.members.length > 3 ? 2 : 1;
    const rows: Node[][] = [];
    g.members.forEach((p, i) => {
      const r = Math.floor(i / perRow);
      if (!rows[r]) rows[r] = [];
      const alone = perRow === 2 && i === g.members.length - 1 && i % 2 === 0;
      const x = perRow === 1 || alone ? colX : colX + (i % 2 ? 55 : -55);
      const n: Node = { kind: "person", id: p.id, x, y: 205 + r * 100, p };
      rows[r].push(n);
      nodes.push(n);
    });
    // A drop from the bar to the group's first row, with a gap for its
    // label. With two across it lands on the line between the pair.
    const first = rows[0][0];
    const ids = g.members.map((p) => p.id);
    lines.push({ x1: colX, y1: barY, x2: colX, y2: 132, color, dashed: true, ids });
    lines.push({ x1: colX, y1: 170, x2: colX, y2: first.y, color, dashed: true, ids });
    chainRows(rows, color, lines);
    bottom = Math.max(bottom, rows[rows.length - 1][0].y);
  });
  if (colXs.length) {
    lines.push({ x1: cx, y1: 102, x2: cx, y2: barY, color: TRUNK, dashed: true, ids: [] });
    lines.push({ x1: Math.min(cx, colXs[0]), y1: barY, x2: Math.max(cx, colXs[colXs.length - 1]), y2: barY, color: TRUNK, dashed: true, ids: [] });
  }
  return { height: colXs.length ? bottom + 80 : 150, nodes, lines, labels };
}

export default function ConnectionsTree({
  people,
  homeLabel,
  userSun,
  onSelectPerson,
  onSelectSelf,
  onOpenPlaces,
}: {
  people: TreePerson[];
  homeLabel: string;
  /** The user's sun sign, written out ("Scorpio"), or null with no chart. */
  userSun: string | null;
  onSelectPerson: (id: string) => void;
  onSelectSelf: () => void;
  onOpenPlaces: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [sel, setSel] = useState<string | null>(null);

  // Track the tree's own width; the observer reports it once on start.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setWidth(Math.round(entries[0].contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Close the card with Escape.
  useEffect(() => {
    if (!sel) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSel(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sel]);

  const layout: Layout | null = width
    ? (width >= WIDE_FROM ? wideLayout : phoneLayout)(width, people, homeLabel)
    : null;
  const height = layout?.height ?? 420;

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

  const selNode = layout?.nodes.find((n) => n.id === sel) ?? null;
  const toggle = (id: string) => setSel((cur) => (cur === id ? null : id));

  const colorOf = (n: Node) => (n.kind === "you" ? YOU_COLOR : n.kind === "places" ? PLACES_COLOR : GROUP_COLORS[n.p.group] ?? YOU_COLOR);
  const youLine = userSun ? `${userSun} sun` : "Your chart";

  const sheet = (() => {
    if (!selNode) return null;
    const color = colorOf(selNode);
    const name = selNode.kind === "you" ? "You" : selNode.kind === "places" ? "Your places" : selNode.p.name;
    const sub = selNode.kind === "you" ? youLine : selNode.kind === "places" ? "Where your chart lands on Earth" : selNode.p.relation;
    const go = selNode.kind === "you" ? "Your transits" : selNode.kind === "places" ? "Open map" : "More about this connection";
    const act = selNode.kind === "you" ? onSelectSelf : selNode.kind === "places" ? onOpenPlaces : () => onSelectPerson(selNode.id);
    const initial = selNode.kind === "you" ? "Y" : selNode.kind === "places" ? "◎" : name.charAt(0).toUpperCase();
    return (
      <div role="region" aria-label={`${name}, ${sub}`} className="relative flex items-center" style={{ margin: "10px auto 0", maxWidth: 460, gap: 12, padding: "12px 34px 12px 14px", borderRadius: 18, background: "#10121e", border: "1px solid rgba(226,199,133,.35)" }}>
        <span aria-hidden="true" style={{ width: 42, height: 42, borderRadius: 999, flex: "0 0 auto", display: "grid", placeItems: "center", border: `1.5px solid ${color}`, color, fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 17 }}>{initial}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate" style={{ fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 16, color: "#f6efdc" }}>{name}</span>
          <span className="block truncate" style={{ fontFamily: "var(--font-ui)", fontSize: 12.5, color: "#c9bda5" }}>{sub}</span>
        </span>
        <button onClick={act} style={{ height: 40, padding: "0 14px", borderRadius: 999, border: "none", background: "#c9a961", color: "#21170d", fontFamily: "var(--font-ui)", fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", cursor: "pointer" }}>{go} ›</button>
        <button onClick={() => setSel(null)} aria-label="Close" style={{ position: "absolute", right: 4, top: 4, width: 28, height: 28, background: "none", border: "none", color: "#8f846f", fontSize: 18, cursor: "pointer" }}>×</button>
      </div>
    );
  })();

  return (
    <div>
      <div
        ref={boxRef}
        className="relative overflow-hidden"
        style={{ height, borderRadius: 22, background: "#070913", border: "1px solid rgba(226,199,133,.18)" }}
      >
        <canvas ref={canvasRef} aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, width: "100%", height }} />
        {layout && (
          <>
            <svg aria-hidden="true" width={width} height={height} style={{ position: "absolute", left: 0, top: 0 }}>
              {layout.lines.map((l, i) => {
                const lit = !!sel && l.ids.includes(sel);
                return (
                  <line
                    key={i}
                    x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
                    stroke={l.color}
                    strokeOpacity={sel && l.ids.length && !lit ? 0.15 : l.dashed ? 0.8 : 0.6}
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
              const color = colorOf(n);
              const on = sel === n.id;
              const dim = !!sel && !on && n.kind !== "you";
              const isYou = n.kind === "you";
              const name = isYou ? "You" : n.kind === "places" ? "Your places" : n.p.name;
              const sub = isYou ? youLine : n.kind === "places" ? "Your map" : n.p.relation;
              const size = isYou ? 52 : 44;
              return (
                <button
                  key={n.id}
                  onClick={() => toggle(n.id)}
                  aria-pressed={on}
                  aria-label={`${name}, ${sub}`}
                  style={{
                    position: "absolute", left: n.x, top: n.y, transform: "translate(-50%, -22px)", width: 100,
                    display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                    background: "none", border: "none", padding: 0, cursor: "pointer", color: "inherit",
                    filter: dim ? "brightness(.5) saturate(.6)" : undefined, transition: "filter .2s",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: size, height: size, borderRadius: 999, display: "grid", placeItems: "center",
                      background: isYou ? "#c9a961" : "#0e1222", border: `1.5px solid ${color}`,
                      color: isYou ? "#21170d" : color, fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: isYou ? 14 : 17,
                      boxShadow: on ? `0 0 26px 2px ${color}` : `0 0 16px -2px ${color}`,
                      transform: on ? "scale(1.18)" : undefined, transition: "transform .2s, box-shadow .2s",
                    }}
                  >
                    {isYou ? "You" : n.kind === "places" ? "◎" : n.p.name.charAt(0).toUpperCase()}
                  </span>
                  {!isYou && (
                    <span aria-hidden="true" style={{ maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "var(--font-ui)", fontSize: 13.5, fontWeight: 600, color: "#f6efdc", lineHeight: 1.1, textShadow: "0 1px 6px #000" }}>{name}</span>
                  )}
                  <span aria-hidden="true" style={{ maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: isYou ? 0 : -2, fontFamily: "var(--font-ui)", fontSize: 11, color: "#c9bda5", textShadow: "0 1px 6px #000" }}>{sub}</span>
                </button>
              );
            })}
          </>
        )}
      </div>
      {sheet}
    </div>
  );
}
