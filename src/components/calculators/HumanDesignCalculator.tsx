"use client";

import { useEffect, useState } from "react";
import BirthForm, { type BirthDetails } from "./BirthForm";
import HumanDesignResult from "./HumanDesignResult";
import { keepBirthForSignup } from "@/lib/calculators/handoff";
import type { HdPublicResult } from "@/lib/calculators/humanDesign";

export default function HumanDesignCalculator({ intro }: { intro: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [birth, setBirth] = useState<BirthDetails | null>(null);
  const [result, setResult] = useState<HdPublicResult | null>(null);
  const [clockNote, setClockNote] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let dead = false;
    import("@/lib/supabase").then(({ supabase }) => supabase.auth.getSession()).then(({ data }) => { if (!dead) setSignedIn(!!data.session); }).catch(() => {});
    return () => { dead = true; };
  }, []);

  async function run(b: BirthDetails) {
    setBusy(true); setError("");
    try {
      const lat = Number(b.place.lat), lon = Number(b.place.lon);
      const res = await fetch(`/api/timezone?lat=${lat}&lng=${lon}`);
      const { timezone } = await res.json();
      if (!res.ok || !timezone) throw new Error("timezone");
      const [{ humanDesignFor }, { resolveBirthOffset }] = await Promise.all([import("@/lib/calculators/humanDesign"), import("@/lib/astro/birthTimezone")]);
      const r = humanDesignFor({ birthDate: b.birthDate, birthTime: b.birthTime, latitude: lat, longitude: lon, timezone });
      if (!r) throw new Error("result");
      let note: string | null = null;
      if (b.birthTime) {
        const [y, m, d] = b.birthDate.split("-").map(Number); const [h, n] = b.birthTime.split(":").map(Number);
        const a = resolveBirthOffset(timezone, lat, lon, y, m, d, h + n / 60).ambiguity;
        if (a?.kind === "overlap") note = "The clocks went back that night, so your birth time happened twice. We used the first one.";
        if (a?.kind === "gap") note = "The clocks went forward that night and skipped your birth time. We read it as the time before the change.";
      }
      setBirth(b); setClockNote(note); setResult(r);
      requestAnimationFrame(() => {
        const el = document.getElementById("result");
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
    } catch {
      setError("We couldn’t look up your city’s time zone just now. Please try again in a moment.");
    } finally { setBusy(false); }
  }

  return (
    <>
      <section className="calc-hero" id="calculator">
        <div>{intro}</div>
        <div className="calc-panel paper">
          <BirthForm button="Show my type" busy={busy} onSubmit={run} />
          {error && <p className="calc-error" role="alert">{error}</p>}
        </div>
      </section>
      {result && (
        <HumanDesignResult result={result} signedIn={signedIn} clockNote={clockNote}
          onSignup={() => birth && keepBirthForSignup({ from: "human-design", birthDate: birth.birthDate, birthTime: birth.birthTime, place: birth.place })} />
      )}
    </>
  );
}
