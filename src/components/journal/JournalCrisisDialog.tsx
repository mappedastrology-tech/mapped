"use client";

import { useEffect, useRef } from "react";
import CrisisCard from "@/components/CrisisCard";
import { CRISIS_RESPONSE } from "@/lib/journal";

/**
 * The support card the journal shows when an entry reads like crisis.
 *
 * It is drawn once, above every journal view, because saving moves the page
 * to the home view: when it lived inside the writing view it vanished on Save
 * and only appeared the next time someone started an entry. It sits above the
 * burn ceremony too (z-[90] over z-[80]).
 *
 * Focus moves to it when it opens and returns where it was when it closes.
 * Escape closes it, and Tab stays inside it while it is open.
 */
export default function JournalCrisisDialog({ onClose }: { onClose: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const firstButtonRef = useRef<HTMLButtonElement>(null);
  // The parent makes a new onClose on every render; keep the latest in a ref
  // so focus is set once, when the card opens, and not on every re-render.
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    firstButtonRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onCloseRef.current(); return; }
      if (e.key !== "Tab" || !boxRef.current) return;
      const items = Array.from(
        boxRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (before && document.contains(before)) before.focus();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[90] px-6"
      role="dialog"
      aria-modal="true"
      aria-label="Support resources"
      data-testid="journal-crisis-dialog"
    >
      <div ref={boxRef} className="bg-background rounded-2xl p-5 max-w-sm w-full max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
        <CrisisCard />
        <div className="flex flex-col gap-2 mt-4">
          {CRISIS_RESPONSE.options.map((opt, i) => (
            <button
              key={opt}
              ref={i === 0 ? firstButtonRef : undefined}
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-foreground/15 text-secondary text-sm hover:border-foreground/30 transition-colors"
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
