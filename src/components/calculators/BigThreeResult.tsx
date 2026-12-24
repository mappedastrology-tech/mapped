/** What someone sees after the zodiac calculator has run. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { SIGN_COPY, type Sign } from "@/lib/calculators/bigThreeCopy";
import type { BigThree, DaySign } from "@/lib/calculators/bigThree";

export const signArt = (s: Sign) => `/images/learn/zodiac-${s.toLowerCase()}.webp`;
// A non-breaking space, so a line never ends on “a”.
const a = (s: string) => (/^[AEIOU]/.test(s) ? `an\u00a0${s}` : `a\u00a0${s}`);

/** “Scorpio”, or “Scorpio or Sagittarius” on a day it changed. */
const either = (v: DaySign) => ("then" in v ? `${v.sign} or ${v.then}` : v.sign);

function SignCard({ tone, eyebrow, part, value, field }: { tone: string; eyebrow: string; part: string; value: DaySign; field: "sun" | "moon" | "rising" }) {
  const two = "then" in value;
  return (
    <section className={`calc-panel ${tone} calc-sign`} id={field}>
      <p className="mh-eb">{eyebrow}</p>
      <div className="calc-sign-top">
        <h2>{`${either(value)} ${part}`}</h2>
        <span><img src={signArt(value.sign)} alt="" width={96} height={160} />{two && <img src={signArt(value.then)} alt="" width={96} height={160} />}</span>
      </div>
      {two ? (
        <>
          <p>The {part} changed signs at about {value.at} where you were born that day, so your birth time decides which one is yours.</p>
          <p><b>Before {value.at}, {value.sign}:</b> {SIGN_COPY[value.sign][field]}</p>
          <p><b>After {value.at}, {value.then}:</b> {SIGN_COPY[value.then][field]}</p>
        </>
      ) : <p>{SIGN_COPY[value.sign][field]}</p>}
    </section>
  );
}

export default function BigThreeResult({ result, signedIn, clockNote, onSignup }: { result: BigThree; signedIn: boolean; clockNote?: string | null; onSignup?: () => void }) {
  const exact = result.kind === "exact";
  const sun: DaySign = exact ? { sign: result.sun } : result.sun;
  const moon: DaySign = exact ? { sign: result.moon } : result.moon;

  return (
    <div className="calc-result">
      <section className="calc-panel night calc-big" id="result" tabIndex={-1}>
        <p className="mh-eb">Your Sun, Moon and rising signs</p>
        <h2>{exact
          ? `You’re ${a(result.sun)} Sun, ${a(result.moon)} Moon and ${a(result.rising)} rising.`
          : `You’re ${a(either(sun))} Sun and ${a(either(moon))} Moon.`}</h2>
        {exact ? (
          <p className="calc-line">New people meet {SIGN_COPY[result.rising].meet}. The ones closest to you know {SIGN_COPY[result.moon].need}. Under both of those, {SIGN_COPY[result.sun].drive}.</p>
        ) : (
          <p className="calc-unsure">Your rising sign needs a birth time, because it changes about every two hours. Your birth certificate usually has the time, and you can come back and add it.</p>
        )}
        {exact && result.risingNear && <p className="calc-unsure">You were born within five minutes of the rising sign changing to {result.risingNear}. If your birth time was rounded, read {result.risingNear} rising too.</p>}
        {clockNote && <p className="calc-unsure">{clockNote}</p>}
      </section>

      <div className={exact ? "calc-three" : "calc-two"}>
        <SignCard tone="brass" eyebrow="Who you are" part="Sun" field="sun" value={sun} />
        <SignCard tone="lav" eyebrow="How you feel" part="Moon" field="moon" value={moon} />
        {exact && <SignCard tone="paper" eyebrow="How you come across" part="rising" field="rising" value={{ sign: result.rising }} />}
      </div>

      <section className="calc-panel join" id="account">
        <div>
          <h2>{signedIn ? "Your whole birth chart is in your account." : "See your whole birth chart for free."}</h2>
          <p>{signedIn
            ? "Your account shows every planet in your chart and what each one says about you."
            : "Your Sun, Moon and rising are three parts of a full chart. A free Mapped account shows the other planets too, like how you love and how you handle conflict, and what the sky means for you today."}</p>
        </div>
        <div>
          {signedIn
            ? <Link className="btn" href="/you">Open my chart</Link>
            : <Link className="btn" href="/onboarding?from=zodiac" onClick={onSignup}>Make my free account</Link>}
          {!signedIn && <p className="calc-private">We’ll fill in the birthday, time and city you just gave, so you only type them once. Accounts are for people 18 and over.</p>}
        </div>
      </section>
    </div>
  );
}
