"use client";

/**
 * The top of a free chart page: the words, the birthday form, and the result
 * once it has run. `run` gets the birthday and the city's time zone and gives
 * back the result to show. It loads its own engine, so the page stays light.
 */
import { useState, type ReactNode } from "react";
import BirthForm, { type BirthDetails } from "./BirthForm";
import { CITY_ERROR, clockChangeNote, showResult, timezoneFor, useSignedIn } from "./shared";
import { keepBirthForSignup, type CalculatorBirth } from "@/lib/calculators/handoff";

/** What every result is told about the visitor. */
export interface Visit { signedIn: boolean; clockNote: string | null; onSignup: () => void }
export type Result = (v: Visit) => ReactNode;
/** A birthday whose city is known, ready for an engine. */
export interface Born { birthDate: string; birthTime: string | null; latitude: number; longitude: number; timezone: string; city: string }

export async function bornFrom(b: BirthDetails): Promise<Born> {
  const latitude = Number(b.place!.lat), longitude = Number(b.place!.lon);
  return { birthDate: b.birthDate, birthTime: b.birthTime, latitude, longitude, timezone: await timezoneFor(latitude, longitude), city: b.place!.display_name.split(",")[0] };
}
export const noteFor = (b: Born) => clockChangeNote(b.timezone, b.latitude, b.longitude, b.birthDate, b.birthTime);

export default function ChartTool({ intro, from, button, time, before, after, check, run }: {
  intro: ReactNode; from: CalculatorBirth["from"]; button: string; time?: "optional" | "needed" | "none";
  before?: ReactNode; after?: ReactNode; check?: () => { id: string; msg: string } | null;
  run: (b: Born) => Promise<Result>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shown, setShown] = useState<{ n: number; result: Result; birth: BirthDetails; clockNote: string | null } | null>(null);
  const signedIn = useSignedIn();

  async function submit(birth: BirthDetails) {
    setBusy(true); setError("");
    try {
      const born = await bornFrom(birth);
      const [result, clockNote] = await Promise.all([run(born), noteFor(born)]);
      setShown((s) => ({ n: (s?.n ?? 0) + 1, result, birth, clockNote }));
      showResult();
    } catch { setError(CITY_ERROR); } finally { setBusy(false); }
  }

  return (
    <>
      <section className="calc-hero" id="calculator">
        <div>{intro}</div>
        <div className="calc-panel paper">
          <BirthForm button={button} busy={busy} time={time} before={before} after={after} check={check} onSubmit={submit} />
          {error && <p className="calc-error" role="alert">{error}</p>}
        </div>
      </section>
      {shown && <div key={shown.n} className="calc-result">{shown.result({
        signedIn, clockNote: shown.clockNote,
        onSignup: () => keepBirthForSignup({ from, birthDate: shown.birth.birthDate, birthTime: shown.birth.birthTime, place: shown.birth.place ?? undefined }),
      })}</div>}
    </>
  );
}
