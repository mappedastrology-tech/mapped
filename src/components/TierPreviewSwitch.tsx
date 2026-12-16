"use client";

/**
 * The tier preview switch, for the team's test accounts (lib/tierPreview.ts).
 *
 *   - TierPreviewSection: a card at the top of Account, shown only to accounts
 *     on the preview list. Free, Mapped+ or Complete; Complete is the
 *     account's own full access, so choosing it ends the preview.
 *   - TierPreviewBadge: a small label pinned to the top of every screen while
 *     a preview is on, so it is never forgotten, and so the switch is one tap
 *     away on any screen, phone or desktop.
 *
 * Nothing renders for anyone else.
 */

import { useEffect, useRef, useState } from "react";
import { useTier } from "@/components/TierProvider";
import type { TierLevel } from "@/lib/tier";
import { TIER_PREVIEW_LABEL } from "@/lib/tierPreview";

const ORDER: TierLevel[] = ["free", "mid", "max"];
const RANK: Record<TierLevel, number> = { free: 0, mid: 1, max: 2 };

const HINT: Record<TierLevel, string> = {
  free: "No Dolly, one deck, one person on the map",
  mid: "Dolly and the AI features, one person on the map",
  max: "Everything, every deck",
};

function TierPreviewChoices({ compact = false }: { compact?: boolean }) {
  const { tier, realTier, setTierPreview } = useTier();
  const [saving, setSaving] = useState<TierLevel | null>(null);

  async function choose(next: TierLevel) {
    if (next === tier || saving) return;
    setSaving(next);
    // Choosing the account's own tier clears the preview.
    await setTierPreview(next === realTier ? null : next);
    // The page reloads on success; if it is still here, the save failed.
    setSaving(null);
  }

  return (
    <div className={compact ? "flex flex-col gap-1.5" : "flex flex-col sm:flex-row gap-2"} role="radiogroup" aria-label="Preview Mapped as">
      {ORDER.map((t) => {
        const selected = tier === t;
        const unavailable = RANK[t] > RANK[realTier];
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={unavailable || saving !== null}
            onClick={() => void choose(t)}
            data-testid={`tier-preview-${t}`}
            className={`flex-1 text-left rounded-xl border px-3 py-2.5 transition-all ${
              selected
                ? "bg-terracotta/15 border-terracotta/40 text-terracotta"
                : "bg-background border-foreground/18 text-foreground hover:border-foreground/30"
            } ${unavailable ? "opacity-40" : ""}`}
            style={{ minHeight: 44 }}
          >
            <span className="block text-sm font-semibold">
              {TIER_PREVIEW_LABEL[t]}
              {t === realTier ? " (your full access)" : ""}
              {saving === t ? " …" : ""}
            </span>
            <span className="block text-[11px] text-muted leading-snug mt-0.5">{HINT[t]}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The Account card. Only test accounts see it. */
export function TierPreviewSection() {
  const { canPreviewTier, tierPreview, loading } = useTier();
  if (loading || !canPreviewTier) return null;

  return (
    <div className="rounded-2xl bg-surface border border-foreground/15 p-5" data-testid="tier-preview-section">
      <h2 className="text-xs uppercase tracking-widest text-muted mb-1">Test as a customer</h2>
      <p className="text-[11px] text-muted leading-relaxed mb-3">
        Only your test accounts see this. Pick a plan to see Mapped exactly as a customer on it would.
        Nothing is charged and your account keeps its full access underneath; pick Complete to switch back.
        {tierPreview ? " Checkout is turned off while you preview." : ""}
      </p>
      <TierPreviewChoices />
    </div>
  );
}

/** The label pinned to the top of the screen while a preview is on. */
export function TierPreviewBadge() {
  const { canPreviewTier, tierPreview } = useTier();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!canPreviewTier || !tierPreview) return null;

  return (
    <div
      ref={boxRef}
      className="fixed left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center"
      style={{ top: "max(env(safe-area-inset-top), 8px)" }}
      data-testid="tier-preview-badge"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="rounded-full px-3.5 text-xs font-semibold shadow-md border"
        style={{
          minHeight: 32,
          background: "var(--terracotta, #b5543c)",
          color: "var(--terracotta-text, #3d2415)",
          borderColor: "rgba(0,0,0,0.12)",
          fontFamily: "var(--font-ui)",
        }}
      >
        Previewing {TIER_PREVIEW_LABEL[tierPreview]} · Change
      </button>
      {open && (
        <div
          className="mt-2 w-[min(92vw,320px)] rounded-2xl border border-foreground/15 p-3 shadow-xl"
          style={{ background: "var(--surface, var(--background))", color: "var(--foreground)" }}
        >
          <p className="text-[11px] text-muted leading-relaxed mb-2">
            You&apos;re seeing Mapped as a {TIER_PREVIEW_LABEL[tierPreview]} customer. Nothing is charged.
          </p>
          <TierPreviewChoices compact />
        </div>
      )}
    </div>
  );
}
