"use client";

/**
 * The form for two people: yours first, then theirs. Only your own birthday is
 * carried over to sign-up, and neither one leaves the browser.
 */
import { useState, type ReactNode } from "react";
import BirthForm, { type BirthDetails } from "./BirthForm";
import { bornFrom, noteFor, type Born, type Result } from "./ChartTool";
import { CITY_ERROR, showResult, useSignedIn } from "./shared";
import { keepBirthForSignup, type CalculatorBirth } from "@/lib/calculators/handoff";

export type Relation = "partner" | "friend" | "family";

export default function PairTool({ intro, from, button, run }: {
  intro: ReactNode; from: CalculatorBirth["from"]; button: string;
  run: (you: Born, them: Born, name: string, relation: Relation) => Promise<Result>;
}) {
  const [you, setYou] = useState<BirthDetails | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [relation, setRelation] = useState<Relation>("partner");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shown, setShown] = useState<{ n: number; result: Result; clockNote: string | null } | null>(null);
  const signedIn = useSignedIn();

  async function submit(them: BirthDetails) {
    if (!you) return;
    setBusy(true); setError("");
    try {
      const [a, b] = await Promise.all([bornFrom(you), bornFrom(them)]);
      const [result, note] = await Promise.all([run(a, b, name.trim().split(/\s+/)[0], relation), noteFor(a)]);
      setShown((s) => ({ n: (s?.n ?? 0) + 1, result, clockNote: note }));
      showResult();
    } catch { setError(CITY_ERROR); } finally { setBusy(false); }
  }
  const go = (to: 1 | 2) => { setStep(to); requestAnimationFrame(() => {
    document.getElementById(to === 1 ? "you-month" : "them-name")?.focus({ preventScroll: true });
    // The new step starts at its own top, below the pinned links.
    document.getElementById("pair-form")?.scrollIntoView();
  }); };

  return (
    <>
      <section className="calc-hero" id="calculator">
        <div>{intro}</div>
        <div className="calc-panel paper" id="pair-form">
          <p className="calc-step" role="status"><b>{step === 1 ? "First, your birthday" : "Now theirs"}</b><span>Step {step} of 2</span></p>
          <div hidden={step !== 1}>
            <BirthForm id="you" button="Next, the other person" busy={false} onSubmit={(b) => { setYou(b); go(2); }} />
          </div>
          <div hidden={step !== 2}>
            <BirthForm id="them" other button={button} busy={busy} onSubmit={submit}
              check={() => (name.trim() ? null : { id: "them-name", msg: "Please add their first name, or any nickname, so your reading can use it." })}
              before={<>
                <div className="calc-row two">
                  <label><span>Their first name</span><input id="them-name" autoComplete="off" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} /></label>
                  <label><span>They’re my</span><select value={relation} onChange={(e) => setRelation(e.target.value as Relation)}><option value="partner">Partner or crush</option><option value="friend">Friend</option><option value="family">Family</option></select></label>
                </div>
              </>} />
            <button type="button" className="calc-back" onClick={() => go(1)}>Go back to your birthday</button>
          </div>
          {error && <p className="calc-error" role="alert">{error}</p>}
        </div>
      </section>
      {shown && you && <div key={shown.n} className="calc-result">{shown.result({
        signedIn, clockNote: shown.clockNote, onSignup: () => keepBirthForSignup({ from, birthDate: you.birthDate, birthTime: you.birthTime, place: you.place ?? undefined }),
      })}</div>}
    </>
  );
}
