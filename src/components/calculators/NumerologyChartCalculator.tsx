"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import BirthForm from "./BirthForm";
import { showResult, useSignedIn } from "./shared";
import { keepBirthForSignup } from "@/lib/calculators/handoff";
import type { NameChart } from "@/lib/calculators/nameNumbers";

const NumerologyChartResult = dynamic(() => import("./NumerologyChartResult"));

export default function NumerologyChartCalculator({ intro }: { intro: React.ReactNode }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [found, setFound] = useState<{ n: number; name: string; birthDate: string; chart: NameChart } | null>(null);
  const signedIn = useSignedIn();
  return (
    <>
      <section className="calc-hero" id="calculator">
        <div>{intro}</div>
        <div className="calc-panel paper">
          <BirthForm dateOnly button="Show my numbers" busy={busy}
            check={() => (name.trim().split(/\s+/).length > 1 ? null : { id: "calc-name", msg: "Please add your full name at birth, with your last name and any middle names." })}
            before={<fieldset><legend><label htmlFor="calc-name">What’s your full name at birth?</label></legend>
              <input id="calc-name" autoComplete="off" maxLength={80} placeholder="First, middle and last" value={name} onChange={(e) => setName(e.target.value)} /></fieldset>}
            onSubmit={async ({ birthDate }) => {
              setBusy(true); setError("");
              try {
                const [{ nameChartFor }] = await Promise.all([import("@/lib/calculators/nameNumbers"), import("./NumerologyChartResult")]);
                const chart = nameChartFor(name, birthDate);
                if (!chart) { setError("We can only add up names written with the letters A to Z. If yours uses another alphabet, try it the way it’s spelled in English."); return; }
                setFound((f) => ({ n: (f?.n ?? 0) + 1, name: name.trim(), birthDate, chart }));
                showResult();
              } catch { setError("Something didn’t load. Please check your connection and try again."); } finally { setBusy(false); }
            }} />
          {error && <p className="calc-error" role="alert">{error}</p>}
        </div>
      </section>
      {found && <NumerologyChartResult key={found.n} name={found.name} chart={found.chart}
        visit={{ signedIn, clockNote: null, onSignup: () => keepBirthForSignup({ from: "numerology", birthDate: found.birthDate, birthTime: null }) }} />}
    </>
  );
}
