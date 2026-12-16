"use client";

/**
 * InfoTip — a small (i) icon that expands an inline explanation
 * when tapped. Uses a portal to render in document.body so it's
 * never clipped by overflow-hidden ancestors.
 */

import { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { placeTip } from "@/lib/tipPosition";

/**
 * Room the bottom tab bar takes on phones (it is gone at lg+). A tip that
 * flipped "above" but still ran under the bar was the original bug.
 */
function bottomInset(): number {
  return window.innerWidth >= 1024 ? 0 : 88;
}

interface InfoTipProps {
  term: string;
  explanation: string;
}

export default function InfoTip({ term, explanation }: InfoTipProps) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);

  // Placed from the tip's MEASURED height, after it renders: the first pass
  // puts it below the button, then this moves it above (or clamps it) when
  // it would run off the bottom of the screen or under the tab bar.
  const reposition = useCallback(() => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const tipH = tipRef.current?.offsetHeight ?? 120;
    const p = placeTip(
      { top: rect.top, bottom: rect.bottom, left: rect.left, width: rect.width },
      tipH,
      { width: window.innerWidth, height: window.innerHeight },
      { bottomInset: bottomInset() },
    );
    setPos({ top: p.top, left: p.left, width: p.width });
  }, []);

  useLayoutEffect(() => {
    if (open && pos && tipRef.current) {
      // Second pass with the real height; only re-set if it moved, so this
      // settles after one extra render.
      const rect = btnRef.current?.getBoundingClientRect();
      if (!rect) return;
      const p = placeTip(
        { top: rect.top, bottom: rect.bottom, left: rect.left, width: rect.width },
        tipRef.current.offsetHeight,
        { width: window.innerWidth, height: window.innerHeight },
        { bottomInset: bottomInset() },
      );
      if (Math.abs(p.top - pos.top) > 0.5 || Math.abs(p.left - pos.left) > 0.5) setPos({ top: p.top, left: p.left, width: p.width });
    }
  }, [open, pos]);

  useEffect(() => {
    if (!open) return;
    reposition();
    function handleClick(e: MouseEvent) {
      if (
        btnRef.current?.contains(e.target as Node) ||
        tipRef.current?.contains(e.target as Node)
      )
        return;
      setOpen(false);
    }
    function handleScroll() {
      setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("touchstart", handleClick as EventListener);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("touchstart", handleClick as EventListener);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [open, reposition]);

  return (
    <>
      {/*
        The dot stays 16px so it doesn't disturb the line of text it sits in,
        but 16px is well under the 44px touch floor. The ::before pad is
        absolutely positioned, so it more than doubles the hit area without
        changing layout. It stops at 36px rather than a full 44 on purpose:
        these sit inline in running text, and a 44px overlay would reach far
        enough to start eating taps meant for the words beside it.
      */}
      <span
        ref={btnRef}
        role="button"
        tabIndex={0}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(!open);
        }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); setOpen(!open); } }}
        className={`relative inline-flex items-center justify-center w-4 h-4 rounded-full
                    text-[9px] font-bold ml-1 transition-all flex-shrink-0 cursor-pointer select-none
                    before:absolute before:content-[''] before:-inset-2.5 before:rounded-full
                    ${open
                      ? "bg-terracotta/30 text-terracotta"
                      : "bg-foreground/8 text-muted hover:bg-foreground/12 hover:text-foreground"
                    }`}
        aria-label={`Learn about ${term}`}
      >
        i
      </span>

      {open &&
        pos &&
        createPortal(
          <div
            ref={tipRef}
            style={{ position: "fixed", top: pos.top, left: pos.left, width: pos.width, zIndex: 9999 }}
            className="rounded-xl bg-surface border border-foreground/20
                       shadow-xl shadow-ink/10 p-3.5"
          >
            <p className="text-foreground text-xs font-semibold mb-1">{term}</p>
            <p className="text-secondary text-xs leading-relaxed">{explanation}</p>
          </div>,
          document.body
        )}
    </>
  );
}
