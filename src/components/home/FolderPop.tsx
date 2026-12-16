"use client";

/**
 * FolderPop — on a laptop, a Today card's details open in a window over the
 * page instead of unfolding in place (Taylor asked for this on Dec 16 2026:
 * "make these pop out and not unfold"). On a phone it renders its children
 * exactly where they were, so the app is unchanged.
 */

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useIsDesktop } from "@/lib/useIsDesktop";

export default function FolderPop({
  title,
  eyebrow,
  onClose,
  children,
}: {
  title: string;
  eyebrow?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (!isDesktop) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDesktop, onClose]);

  if (!isDesktop || typeof document === "undefined") return <>{children}</>;

  return createPortal(
    <div className="desk-pop-backdrop" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="desk-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="desk-pop-head">
          <div className="min-w-0">
            {eyebrow && <p className="desk-pop-eyebrow">{eyebrow}</p>}
            <h2 className="desk-pop-title">{title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="desk-pop-close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="desk-pop-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
