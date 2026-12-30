import type { ReactNode } from "react";
import type { CalloutTone, LessonBlock } from "@/lib/learn/types";
import { splitRich } from "@/lib/learn/richText";
import SortBlock from "./blocks/SortBlock";
import FlipBlock from "./blocks/FlipBlock";
import MatchBlock from "./blocks/MatchBlock";
import NameBlock from "./blocks/NameBlock";
import ExploreBlock from "./blocks/ExploreBlock";
import AnnotatedBlock from "./blocks/AnnotatedBlock";
import CaseBlock from "./blocks/CaseBlock";

const TONE: Record<CalloutTone, { label: string; panel: string }> = {
  evidence: { label: "What the evidence says", panel: "hd-lilac" },
  safety: { label: "Safety", panel: "hd-clay" },
  tradition: { label: "Tradition", panel: "hd-peach" },
  history: { label: "History", panel: "hd-plum" },
  culture: { label: "Cultural note", panel: "hd-lilac" },
  tip: { label: "Tip", panel: "hd-peach" },
};
const SWAP: Record<string, string> = { "hd-peach": "hd-lilac", "hd-lilac": "hd-peach", "hd-plum": "hd-lilac" };

/** Renders **bold** and *italic* inline. */
function RichText({ text }: { text: string }) {
  return (
    <>
      {splitRich(text).map((p, i) =>
        p.style === "bold" ? <strong key={i}>{p.text}</strong> : p.style === "italic" ? <em key={i}>{p.text}</em> : <span key={i}>{p.text}</span>,
      )}
    </>
  );
}

type Prose = Extract<LessonBlock, { kind: "text" | "list" | "heading" }>;
const isProse = (b: LessonBlock): b is Prose => b.kind === "text" || b.kind === "list" || b.kind === "heading";
type Play = Extract<LessonBlock, { kind: "flip" | "name" | "sort" | "match" | "explore" | "annotated" }>;
const isPlay = (b: LessonBlock): b is Play => ["flip", "name", "sort", "match", "explore", "annotated"].includes(b.kind);

export type Scene = { play: Play | null; read: LessonBlock[] };

/** Split a lesson, in its written order, at each thing there is to play with. */
export function lessonScenes(blocks: LessonBlock[]): Scene[] {
  const scenes: Scene[] = [];
  for (const b of blocks) {
    if (isPlay(b)) scenes.push({ play: b, read: [] });
    else {
      if (!scenes.length) scenes.push({ play: null, read: [] });
      scenes[scenes.length - 1].read.push(b);
    }
  }
  return scenes;
}

/** Text in a row shares a panel, until a heading starts a new one. Everything else gets its own. */
export function readingGroups(blocks: LessonBlock[]): (Prose[] | LessonBlock)[] {
  const out: (Prose[] | LessonBlock)[] = [];
  for (const b of blocks) {
    const last = out[out.length - 1];
    if (!isProse(b)) out.push(b);
    else if (Array.isArray(last) && b.kind !== "heading") last.push(b);
    else out.push([b]);
  }
  return out;
}

function ProseBlock({ b }: { b: Prose }) {
  if (b.kind === "heading") return <h2>{b.text}</h2>;
  if (b.kind === "text") return <p><RichText text={b.text} /></p>;
  const items = b.items.map((it, j) => <li key={j}><RichText text={it} /></li>);
  return b.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
}

/**
 * Short cells still line up in columns on a phone. When they are long, or there
 * are too many of them to fit side by side, each row turns into an entry of its own.
 */
export function needsStacking(headers: string[], rows: string[][]): boolean {
  if (headers.length <= 2) return false;
  if (rows.some((r) => r.some((cell, i) => cell.length > (i === r.length - 1 ? 46 : 14)))) return true;
  const widest = headers.map((h, i) => Math.max(...[h, ...rows.map((r) => r[i] ?? "")].flatMap((c) => c.split(/\s+/)).map((w) => w.length)));
  return widest.reduce((n, w) => n + w * 8.5 + 10, 0) > 318;
}

/** Each panel's color. Two of one color in a row run together, so the second one changes. */
function panelLooks(groups: (Prose[] | LessonBlock)[]): string[] {
  const looks: string[] = [];
  for (const g of groups) {
    const own = Array.isArray(g) || g.kind === "table" ? "hd-paper" : g.kind === "keyfacts" ? "lt-dusk" : g.kind === "callout" ? TONE[g.tone].panel : "";
    looks.push(own === looks[looks.length - 1] ? SWAP[own] ?? own : own);
  }
  return looks;
}

function Reading({ blocks }: { blocks: LessonBlock[] }) {
  const groups = readingGroups(blocks);
  const looks = panelLooks(groups);
  return (
    <>
      {groups.map((b, i) => {
        let inside: ReactNode;
        if (Array.isArray(b)) inside = b.map((p, j) => <ProseBlock key={j} b={p} />);
        else if (b.kind === "callout") {
          const t = TONE[b.tone];
          inside = (
            <>
              <p className="lt-label">{t.label}</p>
              {b.title && b.title !== t.label && <h2>{b.title}</h2>}
              <p><RichText text={b.text} /></p>
            </>
          );
        } else if (b.kind === "keyfacts") {
          inside = (
            <>
              <h2>Worth remembering</h2>
              <ul className="lt-facts">{b.items.map((it, j) => <li key={j}><RichText text={it} /></li>)}</ul>
            </>
          );
        } else if (b.kind === "table") {
          // The roles keep it a table for a screen reader when the phone layout
          // turns its rows into blocks.
          inside = (
            <table role="table" className={`lt-rows ${needsStacking(b.headers, b.rows) ? "lt-wide" : ""}`}>
              <thead role="rowgroup"><tr role="row">{b.headers.map((h, j) => <th key={j} role="columnheader" scope="col">{h}</th>)}</tr></thead>
              <tbody role="rowgroup">
                {b.rows.map((row, ri) => (
                  <tr key={ri} role="row">{row.map((cell, ci) => <td key={ci} role="cell" data-label={b.headers[ci]}><RichText text={cell} /></td>)}</tr>
                ))}
              </tbody>
            </table>
          );
        } else if (b.kind === "case") {
          return <CaseBlock key={i} title={b.title} eyebrow={b.eyebrow} />;
        } else return null;
        return <div key={i} className={`hd-panel lt-panel ${looks[i]}`}>{inside}</div>;
      })}
    </>
  );
}

/**
 * A lesson's body. Things to play with are full-width stretches of night sky;
 * cards and names stay pinned there while the reading after them scrolls.
 */
export default function LessonBlocks({ blocks }: { blocks: LessonBlock[] }) {
  return (
    <>
      {lessonScenes(blocks).map(({ play, read }, i) => {
        const reading = read.length > 0 && <Reading blocks={read} />;
        if (play?.kind === "flip") return <FlipBlock key={i} prompt={play.prompt} instructions={play.instructions} cards={play.cards} back={play.back}>{reading}</FlipBlock>;
        if (play?.kind === "name") return <NameBlock key={i} name={play.name} prompt={play.prompt} views={play.views}>{reading}</NameBlock>;
        const below = reading && <div className="lt-in lt-read" style={play?.kind === "sort" || play?.kind === "match" ? { paddingTop: 0 } : undefined}>{reading}</div>;
        return (
          <div key={i}>
            {play?.kind === "sort" && <SortBlock prompt={play.prompt} instructions={play.instructions} groups={play.groups} />}
            {play?.kind === "match" && <MatchBlock prompt={play.prompt} instructions={play.instructions} pairs={play.pairs} />}
            {play?.kind === "explore" && <Sky><ExploreBlock prompt={play.prompt} instructions={play.instructions} image={play.image} items={play.items} /></Sky>}
            {play?.kind === "annotated" && <Sky><AnnotatedBlock prompt={play.prompt} instructions={play.instructions} image={play.image} pins={play.pins} /></Sky>}
            {below}
          </div>
        );
      })}
    </>
  );
}

const Sky = ({ children }: { children: ReactNode }) => <div className="lt-sky lt-game"><div className="lt-in">{children}</div></div>;
