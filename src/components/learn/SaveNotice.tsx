"use client";

/**
 * What to say when finishing something didn't end in it being saved.
 *
 * Two cases that used to look exactly like success: the connection dropped
 * (the screen said "Lesson complete" and added the XP anyway), and nobody was
 * signed in (it said "+0 XP" and nothing else).
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { PrimaryPill } from "./LessonChrome";

/** While a save is waiting, the connection coming back is reason to try again. */
export function useRetryWhenOnline(waiting: boolean, retry: () => void) {
  const latest = useRef(retry);
  useEffect(() => { latest.current = retry; });
  useEffect(() => {
    if (!waiting) return;
    const go = () => latest.current();
    window.addEventListener("online", go);
    return () => window.removeEventListener("online", go);
  }, [waiting]);
}

function Notice({ title, children, border }: { title: string; children: ReactNode; border: string }) {
  return (
    <div className="rounded-2xl p-5 text-center" style={{ backgroundColor: "var(--background-card)", border: `1px solid ${border}`, boxShadow: "var(--card-shadow)" }}>
      <p className="text-[20px]" style={{ color: "var(--foreground)", fontFamily: "var(--font-serif-lib)" }}>{title}</p>
      {children}
    </div>
  );
}

const BODY = { color: "var(--foreground-secondary)" };

/** The save failed. `kept` says it is stored on the device and will be tried
 *  again by itself; without it, this button is the only other chance. */
export function NotSaved({ what, retrying, onRetry, kept = true }: { what: string; retrying: boolean; onRetry: () => void; kept?: boolean }) {
  return (
    <Notice title={`Your ${what} didn’t save`} border="var(--lib-wrong)">
      <p className="text-[14px] leading-relaxed mt-2 mb-4" style={BODY}>
        We couldn&rsquo;t reach your account. Everything you finished before is safe
        {kept ? ", and this one is kept on this device until it goes through." : ". Try again once you’re back online."}
      </p>
      <PrimaryPill full arrow={false} disabled={retrying} onClick={onRetry}>{retrying ? "Trying again…" : "Try again"}</PrimaryPill>
    </Notice>
  );
}

/** Finished while signed out. */
export function SignedOutNotice({ title, what }: { title: string; what: string }) {
  const here = usePathname() ?? "/library";
  return (
    <Notice title={title} border="var(--brass)">
      <p className="text-[14px] leading-relaxed mt-2 mb-4" style={BODY}>
        You&rsquo;re not signed in, so {what} wasn&rsquo;t saved. A free account keeps your lessons, XP and certificates.
      </p>
      <PrimaryPill full href="/onboarding">Make a free account</PrimaryPill>
      <Link href={`/welcome?mode=signin&next=${encodeURIComponent(here)}`} className="inline-flex items-center justify-center w-full text-[14px] font-semibold" style={{ minHeight: 44, marginTop: 4, color: "var(--brass)" }}>
        Sign in
      </Link>
    </Notice>
  );
}
