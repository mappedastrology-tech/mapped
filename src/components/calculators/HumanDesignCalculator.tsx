"use client";

import { useState } from "react";
import BirthForm, { type BirthDetails } from "./BirthForm";
import HumanDesignResult from "./HumanDesignResult";
import { CITY_ERROR, clockChangeNote, showResult, timezoneFor, useSignedIn } from "./shared";
import { keepBirthForSignup } from "@/lib/calculators/handoff";
import type { HdPublicResult } from "@/lib/calculators/humanDesign";

export default function HumanDesignCalculator({ intro }: { intro: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [birth, setBirth] = useState<BirthDetails | null>(null);
  const [result, setResult] = useState<HdPublicResult | null>(null);
  const [clockNote, setClockNote] = useState<string | null>(null);
  const signedIn = useSignedIn();

  async function run(b: BirthDetails) {
    if (!b.place) return;
    setBusy(true); setError("");
    try {
      const lat = Number(b.place.lat), lon = Number(b.place.lon);
      const [timezone, { humanDesignFor }] = await Promise.all([timezoneFor(lat, lon), import("@/lib/calculators/humanDesign")]);
      const r = humanDesignFor({ birthDate: b.birthDate, birthTime: b.birthTime, latitude: lat, longitude: lon, timezone });
      if (!r) throw new Error("result");
      const note = await clockChangeNote(timezone, lat, lon, b.birthDate, b.birthTime);
      setBirth(b); setClockNote(note); setResult(r);
      showResult();
    } catch {
      setError(CITY_ERROR);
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
          onSignup={() => birth && keepBirthForSignup({ from: "human-design", birthDate: birth.birthDate, birthTime: birth.birthTime, place: birth.place ?? undefined })} />
      )}
    </>
  );
}
