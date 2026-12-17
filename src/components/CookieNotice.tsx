"use client";

/**
 * Asks visitors in Europe, the UK and Switzerland whether Google Analytics may
 * set its cookies. Their law needs that yes first; elsewhere nothing shows.
 * Until they answer, Google's consent mode keeps GA's cookies off for those
 * countries (see Tracking). The answer is kept in this browser.
 *
 * Shown only on the website, only when GA is switched on, never in the apps.
 */

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { IDS, looksEuropean, saveConsent, storedConsent, trackingAllowedHere } from "@/lib/tracking";

export default function CookieNotice() {
  const pathname = usePathname() || "/";
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!IDS.ga4 || !trackingAllowedHere(pathname)) return;
    if (storedConsent() || !looksEuropean()) return;
    setShow(true);
  }, [pathname]);

  if (!show) return null;

  const answer = (v: "granted" | "denied") => { saveConsent(v); setShow(false); };

  return (
    <div
      role="dialog"
      aria-label="Cookies"
      className="fixed z-[60] bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-[380px] rounded-2xl px-5 py-4 shadow-lg"
      style={{ background: "#1a2744", color: "#efe7da", fontFamily: "'DM Sans', sans-serif" }}
    >
      <p className="text-[14px] leading-relaxed mb-3">
        Mapped uses Google Analytics to count visits and see which pages help people. Is it okay to set its cookies?{" "}
        <Link href="/privacy" className="underline underline-offset-2" style={{ color: "#e8b4b8" }}>Privacy</Link>
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => answer("granted")}
          className="flex-1 min-h-[40px] rounded-full text-[14px] font-semibold"
          style={{ background: "#efe7da", color: "#1a2744" }}
        >
          Allow
        </button>
        <button
          type="button"
          onClick={() => answer("denied")}
          className="flex-1 min-h-[40px] rounded-full text-[14px] font-semibold border"
          style={{ borderColor: "rgba(239,231,218,0.5)", color: "#efe7da" }}
        >
          No thanks
        </button>
      </div>
    </div>
  );
}
