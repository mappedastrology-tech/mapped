"use client";

/**
 * A reading that slides up from the bottom, like the one a line on the Almanac
 * opens. The page behind stays where it was. The close button, the handle, a
 * tap outside, Escape and a pull down on the handle all close it, and focus goes
 * back to what was tapped.
 */

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

export default function NmSheet({ number, label, title, onClose, children }: { number: number | number[]; label: string; title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const pull = useRef<number | null>(null);
  useEffect(() => { close.current = onClose; }, [onClose]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { close.current(); return; }
      if (e.key !== "Tab" || !box.current) return;
      const stops = [...box.current.querySelectorAll<HTMLElement>("button:not([tabindex])")];
      const first = stops[0], last = stops[stops.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === first || at === box.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  /** Three karmic lessons are wider than one number, so the type gets smaller. */
  const numbers = Array.isArray(number) ? number : [number];
  const size = [212, 212, 170, 128, 100, 82, 68][numbers.length] ?? 54;
  const moved = (y: number) => Math.max(0, y - (pull.current ?? y));
  return createPortal(
    <div className="nm-shade fixed inset-0 z-[100] flex flex-col justify-end lg:justify-center" onClick={onClose}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="nm-sheet-title" tabIndex={-1} className="nm-sheet relative w-full max-w-lg mx-auto outline-none" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          tabIndex={-1}
          aria-hidden="true"
          className="nm-grab block w-full h-9 shrink-0"
          onPointerDown={(e) => { pull.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (pull.current != null && box.current) box.current.style.transform = `translateY(${moved(e.clientY)}px)`; }}
          onPointerUp={(e) => { const far = moved(e.clientY); pull.current = null; if (box.current) box.current.style.transform = ""; if (far > 70) onClose(); }}
          onPointerCancel={() => { pull.current = null; if (box.current) box.current.style.transform = ""; }}
        />
        <button onClick={onClose} aria-label="Close" className="nm-close absolute right-3 top-3 z-[1] w-11 h-11 rounded-full flex items-center justify-center">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
        <div className="overflow-y-auto overscroll-contain px-6 pt-2 pb-10 flex-1 min-h-0">
          <p aria-hidden="true" className="nm-lead text-center" style={{ fontFamily: "var(--font-display)", fontSize: size, lineHeight: 0.76, height: size * 0.775, letterSpacing: "-0.03em" }}><Numbers values={numbers} /></p>
          <p className="text-center text-[14.5px] mt-5">{label}</p>
          <h2 id="nm-sheet-title" className="text-center text-[34px] leading-[1.1]" style={{ fontFamily: "var(--font-display)", fontWeight: 400, textWrap: "balance" }}>{title}</h2>
          <div className="text-[16px] leading-[1.6] mt-4 flex flex-col">{children}</div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** One number, or several with enough room between them that 4, 6 and 8 never read as 468. */
export function Numbers({ values }: { values: number[] }) {
  return <>{values.map((n, i) => <span key={i} style={i ? { marginLeft: "0.3em" } : undefined}>{n}</span>)}</>;
}

/** One part of a reading, under a hairline. */
export function SheetPart({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="nm-part">
      <h3 className="nm-lead text-[16px] font-bold">{title}</h3>
      <p>{children}</p>
    </div>
  );
}
