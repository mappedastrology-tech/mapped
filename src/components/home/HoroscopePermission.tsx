"use client";

/**
 * The question Home never asked.
 *
 * A new account lands here first. The server will not send a chart to the AI
 * service until the person has said yes, and Home used to take that refusal as
 * "no luck today": it kept the short reading and told nobody. So it asks, in
 * the reading card, where the missing thing would be.
 *
 * It opens the same permission screen Dolly, palmistry and the ritual wizard
 * use, with the whole list and both answers. Nothing is agreed to here, and
 * the reading already on the page stays readable whatever they choose.
 */

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import AiConsentScreen from "@/components/AiConsentScreen";
import { useDialogKeys } from "@/lib/useDialogKeys";

export default function HoroscopePermission({ onAnswered }: { onAnswered: (agreed: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDialogKeys(open, ref, close);

  return (
    <div className="mt-6 pt-5 lg:pb-5 text-center" style={{ borderTop: "1px solid rgba(201,169,97,0.3)" }} data-testid="horoscope-permission">
      <p className="text-[14px] leading-[1.6] mb-4 max-w-md mx-auto" style={{ fontFamily: "var(--font-body)", color: "#f0e6d2" }}>
        This is the short version, written from your main signs. Mapped can write today&rsquo;s reading from
        your whole chart. It uses an outside AI service to do that, so we need your permission first.
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full px-5 text-[14px] font-semibold active:scale-[0.97] transition-transform"
        style={{ minHeight: 44, background: "#c9a961", color: "#1a1815", fontFamily: "var(--font-ui)" }}
      >
        See what gets sent
      </button>

      {open && createPortal(
        <div ref={ref} className="fixed inset-0 z-[100] flex flex-col" style={{ background: "var(--background)" }}>
          <div className="flex justify-end px-4 pb-1 pt-[max(env(safe-area-inset-top),12px)]">
            <button type="button" onClick={close} className="text-sm text-muted hover:text-foreground" style={{ minHeight: 44, minWidth: 44 }}>
              Close
            </button>
          </div>
          <AiConsentScreen
            feature="horoscope"
            onGranted={() => { setOpen(false); onAnswered(true); }}
            onDeclined={() => { setOpen(false); onAnswered(false); }}
          />
        </div>,
        document.body,
      )}
    </div>
  );
}
