/** What someone sees after the numerology calculator has run. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { BIRTHDAY_COPY, LIFE_PATH_COPY, PERSONAL_YEAR_COPY, isMasterNumber } from "@/lib/calculators/numerologyCopy";
import { MONTHS, sayAdding, type LifePathResult as Result } from "@/lib/calculators/numerology";

export const numberArt = (n: number) => `/images/learn/num-${n}.webp`;
const last = (x: number[]) => x[x.length - 1];

export default function LifePathResult({ result, signedIn, onSignup }: { result: Result; signedIn: boolean; onSignup?: () => void }) {
  const c = LIFE_PATH_COPY[result.lifePath];
  const starts = [MONTHS.indexOf(result.adding[0].label) + 1, result.day, Number(result.adding[2].label)];
  const sum = result.adding.reduce((a, s) => a + last(s.steps), 0);
  const base = [...String(result.lifePath)].reduce((a, x) => a + Number(x), 0);

  return (
    <div className="calc-result">
      <section className="calc-panel night calc-type" id="result" tabIndex={-1}>
        <div className="head">
          <p className="mh-eb">Your life path number</p>
          <h2>You’re a life path {result.lifePath}.</h2>
          <p className="calc-line">{c.line}</p>
          <p className="calc-share">Numerology calls this number {c.name}.{isMasterNumber(result.lifePath) && ` It’s a master number, read as a stronger version of ${base}, so ${LIFE_PATH_COPY[base].name} describes you too.`}</p>
        </div>
        <figure className="art"><img src={numberArt(result.lifePath)} alt="" width={260} height={260} /></figure>
        <div className="body">
          <p>{c.means}</p>
          <div className="calc-do"><h3>{c.doTitle}</h3><p>{c.doText}</p></div>
          <p>{c.watch}</p>
          <p className="calc-try"><b>Try this week:</b> {c.tryIt}</p>
        </div>
      </section>

      <div className="calc-two">
        <section className="calc-panel brass" id="birthday">
          <p className="mh-eb">Your birthday number</p>
          <h2>{result.birthday}</h2>
          <p>{BIRTHDAY_COPY[result.birthday]}</p>
          <p className="calc-term">This comes from the day of the month you were born, and it sits beside your life path as an extra talent.</p>
        </section>
        <section className="calc-panel lav" id="year">
          <p className="mh-eb">Your {result.year}</p>
          <h2>{result.year} is {PERSONAL_YEAR_COPY[result.personalYear].theme}.</h2>
          <p>{PERSONAL_YEAR_COPY[result.personalYear].text}</p>
          <p className="calc-term">Numerology calls this personal year {result.personalYear}. It runs from January to December and changes every year, in a cycle of nine.</p>
        </section>
      </div>

      <section className="calc-panel paper" id="adding">
        <p className="mh-eb">How we got {result.lifePath}</p>
        <h2>Your birthday, added up</h2>
        <ul className="calc-adding">
          {result.adding.map((s, i) => (
            <li key={s.label}><b>{s.label}</b><span>{sayAdding(starts[i], s.steps)}</span></li>
          ))}
          <li className="sum"><b>All together</b><span>{result.total.label} = {sum}{result.total.steps.length > 1 ? `, and ${sayAdding(sum, result.total.steps)}` : ""}</span></li>
        </ul>
      </section>

      <section className="calc-panel join" id="account">
        <div>
          <h2>{signedIn ? "The rest of your numbers are in your account." : "See the rest of your numbers for free."}</h2>
          <p>{signedIn
            ? "Your account has the numbers in your name, and the ones for this month and today."
            : "A free Mapped account adds the numbers hidden in your name and the ones for this month and today, and reads your birth chart and your human design beside them."}</p>
        </div>
        <div>
          {signedIn
            ? <Link className="btn" href="/numerology">Open my numerology</Link>
            : <Link className="btn" href="/onboarding?from=lifepath" onClick={onSignup}>Make my free account</Link>}
          {!signedIn && <p className="calc-private">We’ll fill in the birthday you just gave, so you only type it once. Accounts are for people 18 and over.</p>}
        </div>
      </section>
    </div>
  );
}
