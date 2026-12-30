"use client";

import { useState } from "react";
import BirthForm from "./BirthForm";
import LifePathResult from "./LifePathResult";
import { showResult, useSignedIn } from "./shared";
import { keepBirthForSignup } from "@/lib/calculators/handoff";
import { lifePathFor, type LifePathResult as Result } from "@/lib/calculators/numerology";

export default function LifePathCalculator({ intro }: { intro: React.ReactNode }) {
  const [found, setFound] = useState<{ birthDate: string; result: Result } | null>(null);
  const signedIn = useSignedIn();

  return (
    <>
      <section className="calc-hero" id="calculator">
        <div>{intro}</div>
        <div className="calc-panel paper">
          <BirthForm dateOnly button="Show my number" busy={false} onSubmit={({ birthDate }) => {
            const result = lifePathFor(birthDate);
            if (result) { setFound({ birthDate, result }); showResult(); }
          }} />
        </div>
      </section>
      {found && (
        <LifePathResult result={found.result} signedIn={signedIn}
          onSignup={() => keepBirthForSignup({ from: "numerology", birthDate: found.birthDate, birthTime: null })} />
      )}
    </>
  );
}
