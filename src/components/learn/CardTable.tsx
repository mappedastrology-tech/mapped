"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The table that stays put while the reading scrolls under it.
 *
 * Its top edge is pinned above the screen, just far enough that the headline
 * and most of the stage scroll away and the last `mini` pixels of the stage,
 * with the controls, stay in view. The stage shrinks toward its bottom edge as
 * that happens, so the cards are always whole, only smaller.
 *
 * On a short screen the CSS leaves it unpinned and all of this does nothing.
 */
export default function CardTable({ head, stage, full, mini, controls, children }: {
  head: ReactNode;
  stage: ReactNode;
  /** The stage's height, and how much of it stays on screen. */
  full: number;
  mini: number;
  controls: ReactNode;
  children: ReactNode;
}) {
  const table = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = table.current, s = box.current, i = inner.current;
    const bar = document.querySelector<HTMLElement>("[data-lesson-bar]");
    if (!t || !s || !i || !bar) return;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const pinned = getComputedStyle(t).position === "sticky";
      const left = s.getBoundingClientRect().bottom - bar.getBoundingClientRect().bottom;
      const k = pinned ? Math.min(1, Math.max(mini / full, left / full)) : 1;
      i.style.transform = k === 1 ? "" : `scale(${k.toFixed(4)})`;
    };
    const ask = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const measure = () => {
      const line = (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight;
      t.style.top = `${line - (s.offsetTop + full - mini)}px`;
      // How far down the pinned part reaches, so nothing is scrolled to behind it.
      t.parentElement?.style.setProperty("--lt-pin", `${line + mini + t.offsetHeight - s.offsetTop - full}px`);
      ask();
    };
    measure();
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    watch?.observe(t);
    watch?.observe(bar);
    // The page scrolls inside a box on a phone and as a whole on a laptop.
    document.addEventListener("scroll", ask, { passive: true, capture: true });
    window.addEventListener("resize", measure);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      watch?.disconnect();
      document.removeEventListener("scroll", ask, { capture: true });
      window.removeEventListener("resize", measure);
    };
  }, [full, mini]);

  return (
    <section>
      <div ref={table} className="lt-table lt-pins lt-sky">
        <div className="lt-in">{head}</div>
        <div ref={box} className="lt-stage" style={{ height: full }}>
          <div ref={inner}>{stage}</div>
        </div>
        <div className="lt-in">{controls}</div>
      </div>
      <div className="lt-in lt-read">{children}</div>
    </section>
  );
}

/** Bring what was just picked into view, if the reading had scrolled past it. */
export function showUnderTable(panel: HTMLElement | null) {
  const table = panel?.closest("section")?.querySelector(".lt-table");
  if (!panel || !table) return;
  const line = table.getBoundingClientRect().bottom;
  if (panel.getBoundingClientRect().top >= line - 4) return;
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  panel.scrollIntoView?.({ block: "start", behavior: still ? "auto" : "smooth" });
}
