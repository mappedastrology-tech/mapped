"use client";

/**
 * BugReportButton — a subtle, always-available "Report a bug" affordance.
 *
 * Mounted once in the tabs layout so it appears on every screen. It's just the
 * floating trigger; the actual capture/submit flow lives in BugReportModal,
 * shared with the Account screen so the experience is identical everywhere.
 */

import { useState } from "react";
import BugReportModal from "@/components/BugReportModal";
import { useKeyboardOpen } from "@/lib/useKeyboardOpen";

export default function BugReportButton({ liftAboveComposer = false }: { liftAboveComposer?: boolean }) {
  const [open, setOpen] = useState(false);
  /**
   * Out of the way while someone is typing.
   *
   * It is positioned against the bottom of the LAYOUT viewport, which on iOS
   * Safari the keyboard does not shrink — so with a keyboard up it is not
   * beside the composer any more, it is somewhere in the middle of whatever is
   * left of the screen, floating over the text being written. A floating
   * secondary affordance has no business there. The modal is left mounted so a
   * report already open is not touched — only the floating trigger behind it
   * goes away.
   */
  const keyboardOpen = useKeyboardOpen();

  return (
    <>
      {/*
        Bottom-LEFT on purpose. The bottom-right lane above the tab bar is the
        app's floating-action-button lane — the journal's voice-to-text mic sits
        there (right-[18px], bottom 98, 56px hit area). This button is z-40 and
        that mic is z-30, so sharing the corner meant a global, secondary
        affordance silently swallowing a screen's primary action.

        `liftAboveComposer` is for screens with a PINNED bottom composer (chat).
        There the bottom-left lane is occupied for the whole session, and
        elementFromPoint at the input's left edge returns this button rather
        than the input — the same class of bug as above.

        108px centres it on the composer's input pill, and those screens leave a
        matching left gutter for it, so it sits BESIDE the input rather than on
        top of it or on top of the thread. (Anywhere higher is inside the
        scrolling thread, where it would cover whatever happens to scroll under
        it — on Dolly, the tappable follow-up chips.)

        On lg+ there is no bottom tab bar, so it drops to the corner. Every page
        under the tabs layout ends with enough bottom padding (layout pb-24 /
        lg:pb-20, the web footer, AiConsentScreen) that its last line scrolls
        clear of this button instead of sitting underneath it.
      */}
      <button
        type="button"
        data-bugreport-ignore
        onClick={() => setOpen(true)}
        aria-label="Report a bug"
        title="Report a bug"
        // Inline, not a `hidden` attribute or a Tailwind class: the button's
        // own `flex` class would win over the UA stylesheet's [hidden] rule.
        style={keyboardOpen ? { display: "none" } : undefined}
        className={`fixed ${liftAboveComposer ? "bottom-[108px]" : "bottom-24 lg:bottom-6"} left-0 lg:left-4 z-40 flex items-center justify-center
                   w-4 h-11 rounded-r-lg lg:w-10 lg:h-10 lg:rounded-full
                   border border-l-0 lg:border-l border-foreground/10 bg-surface/80 text-muted shadow-sm backdrop-blur-sm
                   hover:text-terracotta hover:border-terracotta/30 active:scale-95 transition-all`}
      >
        {/*
          Below lg this is a 16px tab flush to the left edge, not a 40px disc.
          As a disc it sat 16px in and covered the left of every full-width
          primary button that scrolled under it at 390px — "I'm done ✓" on a
          ritual, "Save Reading" on a tarot result, labels in past readings.
          Every tab screen keeps at least a 16px side gutter (px-4/px-5), so
          a 16px tab lives entirely in the gutter and cannot cover content.
          Its hit area is extended upward/downward by the 44px height.
        */}
        <svg className="w-3 h-3 lg:w-[18px] lg:h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 2l1.5 2.5M16 2l-1.5 2.5" />
          <rect x="8" y="6" width="8" height="12" rx="4" />
          <path d="M8 11H4M16 11h4M8 15H4M16 15h4M9 18l-2 3M15 18l2 3M12 6V4" />
        </svg>
      </button>

      <BugReportModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
