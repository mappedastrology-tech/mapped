"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import BirthForm from "./BirthForm";
import { showResult, useSignedIn } from "./shared";
import { keepBirthForSignup } from "@/lib/calculators/handoff";
import type { AnimalResult } from "@/lib/calculators/chineseZodiac";

const ChineseZodiacResult = dynamic(() => import("./ChineseZodiacResult"));

export default function ChineseZodiacCalculator({ intro }: { intro: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [found, setFound] = useState<{ birthDate: string; result: AnimalResult } | null>(null);
  const signedIn = useSignedIn();
  return (
    <>
      <section className="calc-hero" id="calculator">
        <div>{intro}</div>
        <div className="calc-panel paper">
          <BirthForm dateOnly button="Show my animal" busy={busy} onSubmit={async ({ birthDate }) => {
            setBusy(true); setError("");
            try {
              const [{ animalFor }] = await Promise.all([import("@/lib/calculators/chineseZodiac"), import("./ChineseZodiacResult")]);
              setFound({ birthDate, result: animalFor(birthDate)! });
              showResult();
            } catch { setError("Something didn’t load. Please check your connection and try again."); } finally { setBusy(false); }
          }} />
          {error && <p className="calc-error" role="alert">{error}</p>}
        </div>
      </section>
      {found && <ChineseZodiacResult key={found.birthDate} birthDate={found.birthDate} result={found.result}
        visit={{ signedIn, clockNote: null, onSignup: () => keepBirthForSignup({ from: "chinese-zodiac", birthDate: found.birthDate, birthTime: null }) }} />}
    </>
  );
}
