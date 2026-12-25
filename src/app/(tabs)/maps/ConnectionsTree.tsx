"use client";

/**
 * ConnectionsTree — the family-tree view at the top of the Connections page.
 *
 * You sit at the top, and a dashed gold line runs from you to a labelled row
 * for each group: Partner (or Your home), Family, then Friends. Every person
 * is a real button with their initial, their name, and under it who they are
 * to you, so two people with the same name (a father and a son) never look
 * alike. Tapping a person opens their page. With a mouse or a keyboard, the
 * person you're on lights up with their lines and the rest dim. You and Your
 * places light up when tapped and open a small card under the tree, with a
 * button to your transits or your map.
 *
 * Phones get one tree going down the page, three people to a row. Wider
 * screens get one column per group under a bar from You.
 *
 * Presentational only: data and navigation live in the Maps page.
 */

import { useEffect, useRef, useState, type CSSProperties } from "react";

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
const SIGN_CODE: Record<string, string> = {
  Aries: "Ari", Taurus: "Tau", Gemini: "Gem", Cancer: "Can", Leo: "Leo", Virgo: "Vir",
  Libra: "Lib", Scorpio: "Sco", Sagittarius: "Sag", Capricorn: "Cap", Aquarius: "Aqu", Pisces: "Pis",
};

/** One sentence on a person's star, for the top of their page. */
export function starSentence(firstName: string, sun: string | null | undefined): string {
  const star = sun ? SIGN_STARS[sun] : undefined;
  if (!star) return `Add a birthday to give ${firstName} a star on your map.`;
  return `${firstName}'s star on your map is ${star.star}. It is ${star.line.charAt(0).toLowerCase()}${star.line.slice(1)}`;
}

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
  lines.push({ x1: cx, y1: 48, x2: W - 52 - 24, y2: 48, color: PLACES_COLOR, dashed: true, ids: ["places"] });

  // Three slots across, from just right of the trunk to the edge.
  const x0 = 30;
  const slot = (W - x0) / 3;
  let top = 144;
  let lastBranchY = 48;
  for (const g of groupsOf(people, homeLabel)) {
    const color = GROUP_COLORS[g.key];
    labels.push({ text: g.label, x: 34, y: top, color, center: false });
    const rows: Node[][] = [];
    g.members.forEach((p, i) => {
      const r = Math.floor(i / 3);
      if (!rows[r]) rows[r] = [];
      const n: Node = { kind: "person", id: p.id, x: x0 + slot * ((i % 3) + 0.5), y: top + 50 + r * 112, p };
      rows[r].push(n);
      nodes.push(n);
    });
    const first = rows[0][0];
    lines.push({ x1: trunkX, y1: first.y, x2: first.x, y2: first.y, color, dashed: true, ids: g.members.map((p) => p.id) });
    chainRows(rows, color, lines);
    lastBranchY = first.y;
    top = rows[rows.length - 1][0].y + 118;
  }
  if (lastBranchY > 48) {
    lines.push({ x1: trunkX, y1: 48, x2: cx - 28, y2: 48, color: TRUNK, dashed: true, ids: [] });
    lines.push({ x1: trunkX, y1: 48, x2: trunkX, y2: lastBranchY, color: TRUNK, dashed: true, ids: [] });
  }
  return { height: Math.max(top - 22, 170), nodes, lines, labels };
}

function wideLayout(W: number, people: TreePerson[], homeLabel: string): Layout {
  const cx = W / 2;
  const nodes: Node[] = [];
  const lines: Line[] = [];
  const labels: Label[] = [];
  nodes.push({ kind: "you", id: "you", x: cx, y: 50 });
  nodes.push({ kind: "places", id: "places", x: cx + 130, y: 50 });
  lines.push({ x1: cx, y1: 50, x2: cx + 130 - 24, y2: 50, color: PLACES_COLOR, dashed: true, ids: ["places"] });

  const groups = groupsOf(people, homeLabel);
  const barY = 150;
  let bottom = 150;
  const colXs: number[] = [];
  groups.forEach((g, gi) => {
    const color = GROUP_COLORS[g.key];
    const colX = (W * (2 * gi + 1)) / (2 * groups.length);
    colXs.push(colX);
    labels.push({ text: g.label, x: colX, y: 166, color, center: true });
    // Up to three stack in one column; more go two across.
    const perRow = g.members.length > 3 ? 2 : 1;
    const rows: Node[][] = [];
    g.members.forEach((p, i) => {
      const r = Math.floor(i / perRow);
      if (!rows[r]) rows[r] = [];
      const alone = perRow === 2 && i === g.members.length - 1 && i % 2 === 0;
      const x = perRow === 1 || alone ? colX : colX + (i % 2 ? 55 : -55);
      const n: Node = { kind: "person", id: p.id, x, y: 240 + r * 112, p };
      rows[r].push(n);
      nodes.push(n);
    });
    // A drop from the bar to the group's first row, with a gap for its
    // label. With two across it lands on the line between the pair.
    const first = rows[0][0];
    const ids = g.members.map((p) => p.id);
    lines.push({ x1: colX, y1: barY, x2: colX, y2: 160, color, dashed: true, ids });
    lines.push({ x1: colX, y1: 198, x2: colX, y2: first.y, color, dashed: true, ids });
    chainRows(rows, color, lines);
    bottom = Math.max(bottom, rows[rows.length - 1][0].y);
  });
  if (colXs.length) {
    lines.push({ x1: cx, y1: 130, x2: cx, y2: barY, color: TRUNK, dashed: true, ids: [] });
    lines.push({ x1: Math.min(cx, colXs[0]), y1: barY, x2: Math.max(cx, colXs[colXs.length - 1]), y2: barY, color: TRUNK, dashed: true, ids: [] });
  }
  return { height: colXs.length ? bottom + 96 : 170, nodes, lines, labels };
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
  const cardRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // The open card: only You and Your places have one.
  const [sel, setSel] = useState<"you" | "places" | null>(null);
  // The star under the mouse or the keyboard focus.
  const [hover, setHover] = useState<string | null>(null);
  const lit = hover ?? sel;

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

  // On a phone the card opens under a tall tree, so bring it into view.
  useEffect(() => {
    if (!sel) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cardRef.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }, [sel]);

  const layout: Layout | null = width
    ? (width >= WIDE_FROM ? wideLayout : phoneLayout)(width, people, homeLabel)
    : null;
  const height = layout?.height ?? 420;
  // As wide as the gap between two people, so a tap near the edge of one name
  // never opens the person beside them.
  const tapWidth = width >= WIDE_FROM ? 110 : Math.min(116, Math.floor((width - 30) / 3));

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
  // By id, never by name: two people can share a name.
  const tap = (n: Node) => {
    if (n.kind === "person") onSelectPerson(n.id);
    else setSel((cur) => (cur === n.id ? null : n.id));
  };

  const colorOf = (n: Node) => (n.kind === "you" ? YOU_COLOR : n.kind === "places" ? PLACES_COLOR : GROUP_COLORS[n.p.group] ?? YOU_COLOR);
  const youLine = userSun ? `${userSun} sun` : "Your chart";
  const starOf = (n: Node) => {
    const code = n.kind === "you" ? (userSun ? SIGN_CODE[userSun] : null) : n.kind === "person" ? n.p.sun ?? null : null;
    return code ? SIGN_STARS[code] ?? null : null;
  };

  const sheet = (() => {
    if (!selNode || selNode.kind === "person") return null;
    const color = colorOf(selNode);
    const star = starOf(selNode);
    const isPlaces = selNode.kind === "places";
    const name = isPlaces ? "Your places" : "You";
    const sub = isPlaces ? "Where your chart lands on Earth" : youLine;
    const go = isPlaces ? "Open map" : "Your transits";
    const act = isPlaces ? onOpenPlaces : onSelectSelf;
    return (
      <div ref={cardRef} role="region" aria-label={`${name}, ${sub}`} className="relative" style={{ scrollMarginBottom: 110, display: "flex", flexWrap: "wrap", alignItems: "center", margin: "10px auto 0", maxWidth: 460, gap: 12, padding: "12px 34px 12px 14px", borderRadius: 18, background: "#10121e", border: "1px solid rgba(226,199,133,.35)" }}>
        {isPlaces ? (
          <span aria-hidden="true" style={{ width: 42, height: 42, borderRadius: 999, flex: "0 0 auto", display: "grid", placeItems: "center", border: `1.5px solid ${color}`, color, fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 17 }}>◎</span>
        ) : (
          <span style={{ flex: "0 0 auto" }}><StarGlyph size={38} color={color} hollow={!star} /></span>
        )}
        <span className="min-w-0 flex-1" style={{ flexBasis: 200 }}>
          <span className="block truncate" style={{ fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 16, color: "#f6efdc" }}>{name}</span>
          <span className="block truncate" style={{ fontFamily: "var(--font-ui)", fontSize: 12.5, color: "#c9bda5" }}>{sub}</span>
          {!isPlaces && (
            <span className="block" style={{ fontFamily: "var(--font-ui)", fontSize: 12.5, lineHeight: 1.4, color: "#e2c785", marginTop: 3 }}>
              {star ? `★ ${star.star}. ${star.line}` : "Add your birthday to get your star."}
            </span>
          )}
        </span>
        <button onClick={act} style={{ marginLeft: "auto", height: 40, padding: "0 14px", borderRadius: 999, border: "none", background: "#c9a961", color: "#21170d", fontFamily: "var(--font-ui)", fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", cursor: "pointer" }}>{go} ›</button>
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
            {/* The stars sit under the lines, so each line runs straight through a star's middle. */}
            {layout.nodes.map((n) => {
              const color = colorOf(n);
              const on = lit === n.id;
              const dim = !!lit && !on && n.kind !== "you";
              const size = n.kind === "you" ? 52 : 44;
              const glow = on ? `drop-shadow(0 0 10px ${color})` : `drop-shadow(0 0 6px ${color}99)`;
              return (
                <div
                  key={`g-${n.id}`}
                  aria-hidden="true"
                  style={{
                    position: "absolute", left: n.x, top: n.y, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2,
                    display: "grid", placeItems: "center", pointerEvents: "none",
                    filter: `${glow}${dim ? " brightness(.5) saturate(.6)" : ""}`,
                    transform: on ? "scale(1.18)" : undefined, transition: "transform .2s, filter .2s",
                  }}
                >
                  {n.kind === "places" ? (
                    <span style={{ width: 44, height: 44, borderRadius: 999, display: "grid", placeItems: "center", background: "#0e1222", border: `1.5px solid ${color}`, color, fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 17 }}>◎</span>
                  ) : (
                    <StarGlyph size={size} color={color} hollow={!starOf(n)} />
                  )}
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
              const on = lit === n.id;
              const dim = !!lit && !on && n.kind !== "you";
              const isYou = n.kind === "you";
              const name = isYou ? "You" : n.kind === "places" ? "Your places" : n.p.name;
              const sub = isYou ? youLine : n.kind === "places" ? "Your map" : n.p.relation;
              const star = starOf(n);
              const half = isYou ? 26 : 22;
              const text = (t: string, style: CSSProperties) => (
                <span aria-hidden="true" style={{ maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "var(--font-ui)", padding: "0 4px", borderRadius: 4, background: "rgba(7,9,19,.88)", ...style }}>{t}</span>
              );
              return (
                <button
                  key={n.id}
                  onClick={() => tap(n)}
                  onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(n.id); }}
                  onPointerLeave={() => setHover(null)}
                  onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setHover(n.id); }}
                  onBlur={() => setHover(null)}
                  aria-expanded={n.kind === "person" ? undefined : sel === n.id}
                  aria-label={`${name}, ${sub}${star ? `, star ${star.star}` : ""}`}
                  style={{
                    position: "absolute", left: n.x, top: n.y, transform: `translate(-50%, -${half}px)`, width: tapWidth,
                    display: "flex", flexDirection: "column", alignItems: "center", gap: 0,
                    background: "none", border: "none", padding: 0, cursor: "pointer", color: "inherit",
                    filter: dim ? "brightness(.5) saturate(.6)" : undefined, transition: "filter .2s",
                  }}
                >
                  <span aria-hidden="true" style={{ width: half * 2, height: half * 2, flex: "0 0 auto", marginBottom: 1 }} />
                  {text(name, { fontSize: 13.5, fontWeight: 600, color: "#f6efdc", lineHeight: 1.15 })}
                  {text(sub, { fontSize: 11, color: "#c9bda5", lineHeight: 1.2 })}
                  {n.kind !== "places" && text(star ? `★ ${star.star}` : "No star yet", { fontSize: 11, color: star ? "#e2c785" : "#8f846f", lineHeight: 1.2 })}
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
