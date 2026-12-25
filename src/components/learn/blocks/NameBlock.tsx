"use client";

import { useRef, useState, type ReactNode } from "react";
import { pythagoreanValue, reduceNumber } from "@/lib/numerology";
import CardTable, { showUnderTable } from "../CardTable";

type View = { tab: string; letters: "vowels" | "consonants" | "all"; label: string; title: string; text: string };

const TONES = ["hd-peach", "hd-clay", "hd-lilac"];

/** The letters a view uses, what they add to, and each step of the sum. */
export function nameSum(name: string, which: View["letters"]): { used: boolean[]; value: number; steps: string[] } {
  const letters = [...name.toUpperCase()];
  const used = letters.map((l) => which === "all" || "AEIOU".includes(l) === (which === "vowels"));
  const values = letters.filter((_, i) => used[i]).map(pythagoreanValue);
  let n = values.reduce((a, b) => a + b, 0);
  const steps = [`${values.join(" + ")} = ${n}`];
  const value = reduceNumber(n).value;
  while (n !== value) {
    const digits = [...String(n)].map(Number);
    n = digits.reduce((a, b) => a + b, 0);
    steps.push(`${digits.join(" + ")} = ${n}`);
  }
  return { used, value, steps };
}

/** A name on the table: pick which letters to add up, and read the number they make. */
export default function NameBlock({ name, prompt, views, children }: { name: string; prompt: string; views: View[]; children?: ReactNode }) {
  const [sel, setSel] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const view = views[sel];
  const { used, value, steps } = nameSum(name, view.letters);

  return (
    <CardTable
      full={136}
      mini={92}
      head={<h2 className="lt-title">{prompt}</h2>}
      stage={
        <div className="lt-letters" role="img" aria-label={`${[...name].map((l) => `${l} is ${pythagoreanValue(l)}`).join(", ")}.`}>
          {[...name].map((l, i) => (
            <span key={i} className={used[i] ? "lt-up" : undefined}><b>{l}</b><i>{pythagoreanValue(l)}</i></span>
          ))}
        </div>
      }
      controls={
        <div className="lt-tabs" role="group" aria-label="Which letters to add up">
          {views.map((v, i) => (
            <button key={v.tab} type="button" aria-pressed={i === sel} onClick={() => { setSel(i); requestAnimationFrame(() => showUnderTable(panel.current)); }}>{v.tab}</button>
          ))}
        </div>
      }
    >
      <div ref={panel} role="status" className={`hd-panel lt-panel ${TONES[sel % TONES.length]}`} style={{ scrollMarginTop: "calc(var(--lt-pin) + 14px)", overflow: "hidden" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="lt-art" src={`/images/learn/num-${value}.webp`} alt="" />
        <p className="lt-label">{view.label}</p>
        <h3>{view.title}</h3>
        <p><strong>{steps.map((s, i) => <span key={s}>{i > 0 && ", then "}<span className="whitespace-nowrap">{s}</span></span>)}</strong></p>
        <p>{view.text}</p>
      </div>
      {children}
    </CardTable>
  );
}
