"use client";

/**
 * "Clocks weren't standardized where and when you were born."
 *
 * Shown on the chart page and at the onboarding reveal for a timed birth
 * before 1970 that Mapped read on daylight time only because the time zone's
 * reference city used it (see lib/astro/localDaylightTime for the full rule).
 * One tap moves the chart to standard time; one more tap undoes it.
 *
 * The parent owns what the tap does, because the two screens store the chart
 * differently: onSwitch receives the standard-time offset to apply
 * ("UTC-06:00"), or null to look the birthplace's zone up again (undo).
 */

import { useState } from "react";
import type { LocalDaylightNote as Note } from "@/lib/astro/localDaylightTime";

interface Props {
  note: Note;
  onSwitch: (zone: string | null) => Promise<void>;
  /** "dark" for the night-sky reveal, where the page colours don't apply. */
  tone?: "page" | "dark";
  className?: string;
}

export default function LocalDaylightNote({ note, onSwitch, tone = "page", className = "" }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(zone: string | null) {
    setBusy(true);
    setError("");
    try {
      await onSwitch(zone);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const dark = tone === "dark";
  const box = dark
    ? { background: "rgba(255,255,255,0.10)", border: "1px solid rgba(255,255,255,0.20)", color: "inherit" }
    : { background: "var(--background-card)", border: "0.5px solid var(--border-card)", color: "var(--foreground-secondary)" };
  const link = dark ? { color: "inherit" } : { color: "var(--brass)" };

  return (
    <div
      role="note"
      data-testid="local-daylight-note"
      className={`rounded-xl px-3.5 py-3 text-left text-[12px] leading-relaxed ${className}`}
      style={box}
    >
      {note.state === "assumed-daylight" ? (
        <>
          <p>
            Clocks weren&rsquo;t standardized where and when you were born. Before 1970, each town chose
            whether to use daylight saving time. Mapped assumed your town used it, because {note.city}, the
            nearest big city, did that day. If your town stayed on standard time, your rising sign and
            houses could be different.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(note.standardZone)}
            className="mt-2 underline underline-offset-2 font-semibold min-h-[44px] disabled:opacity-50"
            style={link}
          >
            {busy ? "Updating your chart…" : "My town was on standard time"}
          </button>
        </>
      ) : (
        <>
          <p>
            You told us your town was on standard time when you were born, so your chart uses it.
            {" "}{note.city}, the nearest big city, was on daylight saving time that day.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(null)}
            className="mt-2 underline underline-offset-2 font-semibold min-h-[44px] disabled:opacity-50"
            style={link}
          >
            {busy ? "Updating your chart…" : "Undo"}
          </button>
        </>
      )}
      {error && <p className="mt-1" role="alert">{error}</p>}
    </div>
  );
}
