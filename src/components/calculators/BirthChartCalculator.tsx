"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import BirthForm, { type BirthDetails } from "./BirthForm";
import { CITY_ERROR, clockChangeNote, showResult, timezoneFor, useSignedIn } from "./shared";
import { keepBirthForSignup } from "@/lib/calculators/handoff";
import type { BirthChart } from "@/lib/calculators/birthChart";

// The result is only fetched for someone who asks for it, so the page itself stays light.
const BirthChartResult = dynamic(() => import("./BirthChartResult"));

export default function BirthChartCalculator({ intro }: { intro: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [birth, setBirth] = useState<BirthDetails | null>(null);
  const [chart, setChart] = useState<BirthChart | null>(null);
  const [clockNote, setClockNote] = useState<string | null>(null);
  const signedIn = useSignedIn();

  async function run(b: BirthDetails) {
    if (!b.place) return;
    setBusy(true); setError("");
    try {
      const lat = Number(b.place.lat), lon = Number(b.place.lon);
      const [timezone, { birthChartFor }] = await Promise.all([timezoneFor(lat, lon), import("@/lib/calculators/birthChart"), import("./BirthChartResult")]);
      const c = birthChartFor({ birthDate: b.birthDate, birthTime: b.birthTime, latitude: lat, longitude: lon, timezone });
      if (!c) throw new Error("result");
      const note = await clockChangeNote(timezone, lat, lon, b.birthDate, b.birthTime);
      setBirth(b); setClockNote(note); setChart(c);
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
          <BirthForm button="Draw my birth chart" busy={busy} onSubmit={run} />
          {error && <p className="calc-error" role="alert">{error}</p>}
        </div>
      </section>
      {chart && birth && (
        <BirthChartResult key={`${birth.birthDate}${birth.birthTime}${birth.place?.lat}`} chart={chart} signedIn={signedIn} clockNote={clockNote}
          onSignup={() => keepBirthForSignup({ from: "birth-chart", birthDate: birth.birthDate, birthTime: birth.birthTime, place: birth.place ?? undefined })} />
      )}
    </>
  );
}
