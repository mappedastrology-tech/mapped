"use client";

/**
 * ChartList — every planet and point in the chart as one list, so any of them
 * is one tap away. Each row says the sign, the degree and the part of life, and
 * whether the planet is at home, exalted, in detriment, in fall or retrograde.
 */

import type { ReactNode } from "react";
import { SIGN_NAMES } from "@/components/ChartWheel";
import { degreeInSign } from "@/lib/astro/degrees";
import { mod360, signKeyOf } from "@/lib/chartWheel/geometry";
import { DIGNITY_NAME, ORDINAL } from "@/lib/chartWheel/words";
import { BodyArt, dignityOf, isBackward } from "./ChartSlices";

export interface ListItem { name: string; title?: string; absPosition: number; /** With no birth time, a body that could be in either of two signs: both names. */ signs?: string; /** The degree depends on the birth time, so leave it out. */ noDegree?: boolean; house?: number | null; retrograde?: boolean }
export interface ListGroup { title: string; items: ListItem[] }


export default function ChartList({ kicker, title, groups, onOpen, wordOf }: {
  kicker?: ReactNode; title: string; groups: ListGroup[]; onOpen: (name: string) => void;
  /** The part of life a house stands for, in one word. */
  wordOf: (house: number) => string;
}) {
  const full = groups.filter((g) => g.items.length);
  const anyTag = full.some((g) => g.items.some((i) => !i.signs && dignityOf(i.name, i.absPosition)));
  return (
    <div className="cs-list">
      <header>{kicker && <p>{kicker}</p>}<h2>{title}</h2></header>
      {full.map((g, n) => (
        <section key={g.title} aria-label={g.title}>
          {n > 0 && <h3>{g.title}</h3>}
          <ul>
            {g.items.map((i) => {
              const dignity = i.signs ? null : dignityOf(i.name, i.absPosition);
              const tags = [dignity && DIGNITY_NAME[dignity], isBackward(i) && "Retrograde"].filter(Boolean).join(" · ");
              return (
                <li key={i.name}>
                  <button type="button" onClick={() => onOpen(i.name)}>
                    <BodyArt name={i.name} size={34} />
                    <span className="cs-l-name"><b>{i.title ?? i.name}</b>{tags && <small>{tags}</small>}</span>
                    <span className="cs-l-sign"><i>{i.signs ?? SIGN_NAMES[signKeyOf(i.absPosition)]}</i><small>{i.signs || i.noDegree ? "" : `${degreeInSign(mod360(i.absPosition) % 30)}°`}</small></span>
                    {i.house ? <span className="cs-l-house">{wordOf(i.house)}<small>{ORDINAL[i.house]} house</small></span> : <span aria-hidden="true" className="cs-l-house">›</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {anyTag && <p className="cs-l-key">At home and exalted planets do well in their sign. In detriment and in fall, they work harder. Tap one to read why.</p>}
    </div>
  );
}

/** Turns Juno, Chiron, Lilith and the other small points on and off on the wheel. */
export function PointsSwitch({ on, set }: { on: boolean; set: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="w-full min-h-[48px] flex items-center justify-between gap-4 text-left">
      <span><b className="cs-title block" style={{ fontSize: 24 }}>Show the smaller points</b><span className="block mt-1 text-[14px] leading-snug">Juno, Chiron, Lilith, the Nodes and more, on the chart.</span></span>
      <span aria-hidden="true" className="relative shrink-0 rounded-full transition-colors" style={{ width: 46, height: 28, background: on ? "var(--hd-accent)" : "transparent", border: "1px solid var(--hd-accent)" }}>
        <span className="absolute top-[3px] rounded-full transition-all" style={{ width: 20, height: 20, left: on ? 21 : 3, background: on ? "var(--hd-on)" : "var(--hd-accent)" }} />
      </span>
    </button>
  );
}
