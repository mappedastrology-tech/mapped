"use client";

/**
 * TrialNote — one quiet line about the opening trial, on Home and the Dolly
 * tab (mobile and the desktop Web* screens).
 *
 * Why it exists: new accounts get seven days of Mapped+, and Free has no Dolly
 * at all. The days left used to show only on /account, so the first anyone
 * learned of the end was Dolly going away. This says it where they use her.
 *
 * Deliberately plain: no countdown, no colour change as the days run down, no
 * "only N left!". It states the fact, says what Free keeps, and offers the
 * plans once. Renders nothing for anyone who pays or holds a promo — see
 * trialStatus in lib/tier.ts.
 */

import Link from "next/link";
import { useTier } from "@/components/TierProvider";

interface TrialNoteProps {
  /** Opens the plans sheet in place. Without it, the link goes to /account. */
  onSeePlans?: () => void;
  className?: string;
}

export default function TrialNote({ onSeePlans, className }: TrialNoteProps) {
  const { trial, loading } = useTier();
  if (loading || trial.state === "none") return null;

  const text = trial.state === "trial"
    ? `Dolly: ${trial.daysLeft} ${trial.daysLeft === 1 ? "day" : "days"} left in your trial.`
    : "Your Mapped+ trial has ended. Free keeps your chart, transits, almanac, journal and learning. Dolly is part of Mapped+.";

  // Vertical padding on an inline link widens the tap target without
  // changing the line height.
  // --fg / --muted are the desktop shell's tokens (scoped to .mp-web); the
  // fallbacks are the mobile app's, so one component reads right on both.
  const linkStyle = { color: "var(--fg, var(--foreground))", textDecoration: "underline", textUnderlineOffset: 3, padding: "10px 0" } as const;

  return (
    <p
      className={className}
      data-testid="trial-note"
      style={{ fontFamily: "var(--font-ui)", fontSize: 12, lineHeight: 1.6, color: "var(--muted, var(--foreground-muted))" }}
    >
      {text}{" "}
      {onSeePlans ? (
        <button type="button" onClick={onSeePlans} className="font-semibold" style={linkStyle}>
          See plans
        </button>
      ) : (
        <Link href="/account" className="font-semibold" style={linkStyle}>
          See plans
        </Link>
      )}
    </p>
  );
}
