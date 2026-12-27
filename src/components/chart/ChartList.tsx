"use client";

/**
 * ChartList — every planet and point in the chart as one list, so any of them
 * is one tap away. Each row says the sign, the degree and the part of life, and
 * whether the planet is at home, exalted, in detriment, in fall or retrograde.
 * A tapped row opens its reading right there, under it (Dec 26 2026).
 * One row is open at a time, and it stays pinned while you read, so the tap that
 * closes it is never far away.
 */

import { useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { SIGN_NAMES } from "@/components/ChartWheel";
import { degreeInSign } from "@/lib/astro/degrees";
import { mod360, signKeyOf } from "@/lib/chartWheel/geometry";
import { DIGNITY_NAME, ORDINAL } from "@/lib/chartWheel/words";
import { BodyArt, ReadingInPlace, dignityOf, isBackward } from "./ChartSlices";

export interface ListItem { name: string; title?: string; absPosition: number; /** With no birth time, a body that could be in either of two signs: both names. */ signs?: string; /** The degree depends on the birth time, so leave it out. */ noDegree?: boolean; house?: number | null; retrograde?: boolean }
export interface ListGroup { title: string; items: ListItem[] }


export default function ChartList({ kicker, title, groups, onOpen, wordOf }: {
  kicker?: ReactNode; title: string; groups: ListGroup[];
  /** Shows one on the wheel, from the end of its reading. */
  onOpen: (name: string) => void;
  /** The part of life a house stands for, in one word. */
  wordOf: (house: number) => string;
}) {
  const uid = useId().replace(/:/g, "");
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  /** The row that was tapped, and where it was on screen. */
  const tapped = useRef<{ name: string; top: number | null } | null>(null);
  const rowOf = (name: string) => root.current?.querySelector<HTMLElement>(`[data-row="${name}"]`) ?? null;

  const toggle = (name: string) => {
    tapped.current = { name, top: rowOf(name)?.getBoundingClientRect().top ?? null };
    setOpen(open === name ? null : name);
  };
  /** From inside one reading to another planet's: that row opens and comes into view. */
  const go = (name: string) => { tapped.current = { name, top: null }; setOpen(name); };

  // A long reading closing further up would pull the page out from under the tap. The tapped row stays where it was, unless its top was hidden.
  useLayoutEffect(() => {
    const t = tapped.current, li = t && rowOf(t.name);
    tapped.current = null;
    if (!t || !li) return;
    const pinned = parseFloat(getComputedStyle(li).scrollMarginTop) || 0, want = Math.max(pinned, t.top ?? pinned);
    li.style.scrollMarginTop = `${want}px`;
    li.scrollIntoView({ block: "start" });
    li.style.scrollMarginTop = "";
    if (t.top == null) li.querySelector("button")?.focus({ preventScroll: true });
  }, [open]);

  const full = groups.filter((g) => g.items.length);
  const anyTag = full.some((g) => g.items.some((i) => !i.signs && dignityOf(i.name, i.absPosition)));
  return (
    <div className="cs-list" ref={root}>
      <header>{kicker && <p>{kicker}</p>}<h2>{title}</h2></header>
      {full.map((g, n) => (
        <section key={g.title} aria-label={g.title}>
          {n > 0 && <h3 className="cs-l-group">{g.title}</h3>}
          <ul>
            {g.items.map((i) => {
              const dignity = i.signs ? null : dignityOf(i.name, i.absPosition);
              const tags = [dignity && DIGNITY_NAME[dignity], isBackward(i) && "Retrograde"].filter(Boolean).join(" · ");
              const on = open === i.name, id = `${uid}${i.name.replace(/ /g, "")}`, H = n > 0 ? "h4" : "h3";
              return (
                <li key={i.name} data-row={i.name} data-open={on || undefined}>
                  <H>
                    <button type="button" id={`${id}b`} aria-expanded={on} aria-controls={on ? `${id}r` : undefined} onClick={() => toggle(i.name)}>
                      <BodyArt name={i.name} size={34} />
                      <span className="cs-l-name"><b>{i.title ?? i.name}</b>{tags && <small>{tags}</small>}</span>
                      <span className="cs-l-sign"><i>{i.signs ?? SIGN_NAMES[signKeyOf(i.absPosition)]}</i><small>{i.signs || i.noDegree ? "" : `${degreeInSign(mod360(i.absPosition) % 30)}°`}</small></span>
                      <span className="cs-l-house">{i.house ? <>{wordOf(i.house)}<small>{ORDINAL[i.house]} house</small></> : null}</span>
                      <span aria-hidden="true" className="cs-l-turn">›</span>
                    </button>
                  </H>
                  {on && (
                    <div role="region" id={`${id}r`} aria-labelledby={`${id}b`} className="cs-l-read">
                      <Reading name={i.name} go={go} />
                      <div className="cs-pills"><button type="button" onClick={() => onOpen(i.name)}>See it on the chart</button></div>
                    </div>
                  )}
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

function Reading({ name, go }: { name: string; go: (name: string) => void }) {
  return useContext(ReadingInPlace)?.(name, go) ?? null;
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
