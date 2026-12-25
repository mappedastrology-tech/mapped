"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useHeaderHeight } from "@/lib/useHeaderHeight";
import type { Verdict } from "@/lib/astro/person/areas";
import { VERDICT } from "@/lib/astro/person/areas";
import { Mark } from "./art";

export type Tone = "s0" | "s1" | "s2" | "s3" | "s4";
export interface Jump { id: string; label: string }

const Chevron = () => (
  <svg className="pp-chev" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 9l6 6 6-6" /></svg>
);

/** One line of a list. With children it opens; without, it is only a fact. */
export function Row({ name, small, right, mark, children, plain = false }: {
  name: ReactNode; small?: ReactNode; right?: ReactNode; mark?: Verdict; children?: ReactNode; plain?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const inside = (
    <>
      {mark != null && <Mark v={mark} />}
      <span className="pp-name"><b>{name}</b>{small && <small>{small}</small>}</span>
      {right && <i>{right}</i>}
    </>
  );
  const cls = `pp-row${plain ? " pp-small" : ""}`;
  if (!children) return <div className={cls}>{inside}</div>;
  return (
    <>
      <button type="button" className={cls} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{inside}<Chevron /></button>
      <div id={id} hidden={!open} className="pp-open">{open && children}</div>
    </>
  );
}

/** A list of links that starts short and opens all the way. */
export function LinkRows<T>({ items, first = 6, render, more = "Show all" }: { items: T[]; first?: number; render: (item: T, i: number) => ReactNode; more?: string }) {
  const [all, setAll] = useState(false);
  if (!items.length) return null;
  // Never hide just one or two.
  const cut = all || items.length <= first + 2 ? items.length : first;
  return (
    <>
      <div className="pp-rows">{items.slice(0, cut).map(render)}</div>
      {cut < items.length && <button type="button" className="pp-btn" onClick={() => setAll(true)}>{more} {items.length}</button>}
    </>
  );
}
export const verdictWord = (v: Verdict) => VERDICT[v];

export function Panel({ id, tone, title, intro, mark, children }: { id?: string; tone: Tone; title: string; intro?: ReactNode; mark?: Verdict; children?: ReactNode }) {
  return (
    <section id={id} className={`pp-${tone}`}>
      <div className="pp-head">
        <h2 className="pp-title" tabIndex={-1}>{title}</h2>
        {mark != null && <><Mark v={mark} /><span className="sr-only">{VERDICT[mark]}</span></>}
      </div>
      {intro && <p className="pp-intro">{intro}</p>}
      {children}
    </section>
  );
}
export const Lead = ({ children }: { children: ReactNode }) => <p className="pp-lead">{children}</p>;
export const Sub = ({ children }: { children: ReactNode }) => <h3 className="pp-sub">{children}</h3>;

/** Links to the panels below. It stays under the app's header while you scroll. */
export function JumpRow({ items }: { items: Jump[] }) {
  const top = useHeaderHeight();
  const [now, setNow] = useState(items[0]?.id);
  const ids = items.map((i) => i.id).join(" ");
  useEffect(() => {
    const list = ids.split(" ");
    const find = () => {
      const line = top + 48 + 24;
      let at = list[0];
      for (const id of list) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= line) at = id; }
      setNow(at);
    };
    find();
    // Capture, because the page may scroll inside the laptop shell instead of the window.
    window.addEventListener("scroll", find, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", find, { capture: true });
  }, [ids, top]);
  // Keep the lit one in view when the row is wider than the phone.
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = row.current, on = el?.querySelector<HTMLElement>("[aria-current]");
    if (el && on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: "auto" });
  }, [now]);
  const go = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    el?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  };
  return (
    <nav ref={row} className="pp-jump" aria-label="On this page">
      {items.map((i) => <button key={i.id} type="button" aria-current={now === i.id ? "true" : undefined} onClick={() => go(i.id)}>{i.label}</button>)}
    </nav>
  );
}
export const Wait = ({ children }: { children: ReactNode }) => <div className="pp-s2"><div className="pp-wait" role="status"><span className="pp-spin" aria-hidden="true" />{children}</div></div>;
export const Arrow = ({ back }: { back?: boolean }) => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={back ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} /></svg>
);
/** Headlines over about 18 letters step down a size, so they stay on two lines or three. */
export const big = (text: string) => (text.length > 18 ? "pp-long" : undefined);
