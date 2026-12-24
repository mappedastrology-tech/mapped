/**
 * What someone sees after the human design calculator has run. Takes only the
 * result, so it renders the same on the server, in tests and on the page.
 */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import HdBodyGraph from "@/components/humanDesign/HdBodyGraph";
import { AUTHORITY_COPY, LINE_COPY, TYPE_COPY } from "@/lib/calculators/humanDesignCopy";
import type { HdPublicResult } from "@/lib/calculators/humanDesign";
import { CENTER_NAMES, CENTER_ORDER, type HdType } from "@/lib/humanDesign/data";
import type { HumanDesignProfile } from "@/lib/humanDesign/engine";

export const TYPE_ART: Record<HdType, string> = {
  Generator: "/images/learn/chakra-sacral.webp",
  "Manifesting Generator": "/images/learn/num-3.webp",
  Projector: "/images/learn/chakra-third-eye.webp",
  Manifestor: "/images/learn/almanac-sunday-sun.webp",
  Reflector: "/images/learn/almanac-monday-moon.webp",
};

const an = (t: HdType) => `a ${t}`;

/** “a”, “a and b”, “a, b and c” */
const listOf = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} and ${x[x.length - 1]}`);

const centersOf = (p: HumanDesignProfile, on: boolean) =>
  listOf(CENTER_ORDER.filter((c) => p.definedCenters.includes(c) === on).map((c) => CENTER_NAMES[c])) || "none";

function TypeMeaning({ type }: { type: HdType }) {
  const c = TYPE_COPY[type];
  return (
    <>
      <p>{c.means}</p>
      <div className="calc-do"><h3>{c.doTitle}</h3><p>{c.doText}</p></div>
      <p>{c.offText}</p>
      <p className="calc-try"><b>Try this week:</b> {c.tryIt}</p>
    </>
  );
}

export default function HumanDesignResult({ result, signedIn, clockNote, onSignup }: { result: HdPublicResult; signedIn: boolean; clockNote?: string | null; onSignup?: () => void }) {
  const exact = result.kind === "exact" ? result.profile : null;
  const top = exact ? exact.type : result.kind === "day" ? result.types[0].type : "Generator";
  const oneType = result.kind === "exact" || result.types.length === 1;

  return (
    <div className="calc-result">
      <section className="calc-panel night calc-type" id="result" tabIndex={-1}>
        <div className="head">
          <p className="mh-eb">Your human design type</p>
          <h2>{oneType ? `You’re ${an(top)}.` : `You’re probably ${an(top)}.`}</h2>
          <p className="calc-line">{TYPE_COPY[top].line}</p>
          <p className="calc-share">{TYPE_COPY[top].share}</p>
          {result.kind === "day" && (
            <p className="calc-unsure">
              {oneType
                ? "You’d be this type at any time on the day you were born, so you can trust it without a birth time."
                : `Your type depends on your birth time. On the day you were born, you’d be ${listOf(result.types.map((x, i) => `${an(x.type)} for ${x.hours}${i ? "" : " of the 24 hours"}`))}. Your birth certificate usually has the time.`}
            </p>
          )}
          {clockNote && <p className="calc-unsure">{clockNote}</p>}
        </div>
        {exact ? (
          <figure>
            <div className="chart" aria-hidden><HdBodyGraph definedCenters={exact.definedCenters} definedChannels={exact.definedChannels} activeGates={exact.activeGates} /></div>
            {/* The drawing's own label points to lists that only the signed-in page has. */}
            <p className="sr-only">Your body chart. Colored centers: {centersOf(exact, true)}. Open centers: {centersOf(exact, false)}.</p>
            <figcaption>This is your body chart. The colored shapes are the parts of you that stay steady, and the dark ones are where you pick up on other people. The bright numbers are the traits switched on in you.</figcaption>
          </figure>
        ) : (
          <figure className="art"><img src={TYPE_ART[top]} alt="" width={260} height={260} /></figure>
        )}
        <div className="body"><TypeMeaning type={top} /></div>
      </section>

      {exact && (
        <div className="calc-two">
          <section className="calc-panel brass" id="decide">
            <p className="mh-eb">How you decide</p>
            <h2>{AUTHORITY_COPY[exact.authority].title}</h2>
            <p>{AUTHORITY_COPY[exact.authority].text}</p>
            <p className="calc-term">Human design calls this {AUTHORITY_COPY[exact.authority].name.toLowerCase()}.</p>
          </section>
          <section className="calc-panel lav" id="profile">
            <p className="mh-eb">Your profile</p>
            <h2>{exact.profile}</h2>
            <p>{LINE_COPY[exact.profileLines[0]].self}</p>
            <p>{LINE_COPY[exact.profileLines[1]].seen}</p>
            <p className="calc-term">The first number is the side of you that you know well, and the second is the side other people tend to see. Human design calls yours {exact.profileName}.</p>
          </section>
        </div>
      )}
      {result.kind === "day" && (result.authorities.length === 1 ? (
        <section className="calc-panel brass" id="decide">
          <p className="mh-eb">How you decide</p>
          <h2>{AUTHORITY_COPY[result.authorities[0]].title}</h2>
          <p>{AUTHORITY_COPY[result.authorities[0]].text}</p>
          <p className="calc-term">This is the same at any time on the day you were born. Your profile and your body chart need a birth time.</p>
        </section>
      ) : (
        <section className="calc-panel brass" id="decide">
          <p className="mh-eb">What needs your birth time</p>
          <h2>How you decide, your profile and your chart</h2>
          <p>These parts of your design changed during the day you were born, so we leave them out until you have a birth time.</p>
        </section>
      ))}

      <section className="calc-panel join" id="account">
        <div>
          <h2>{signedIn ? "Your whole design is in your account." : "Read the rest of your design for free."}</h2>
          <p>{signedIn
            ? "Your account explains each of your nine centers and every gate in your chart."
            : "A free Mapped account keeps this result, explains each of your nine centers and every gate in your chart, and reads your birth chart and your numbers beside it."}</p>
        </div>
        <div>
          {signedIn
            ? <Link className="btn" href="/human-design">Open my human design</Link>
            : <Link className="btn" href="/onboarding?from=humandesign" onClick={onSignup}>Make my free account</Link>}
          {!signedIn && <p className="calc-private">We’ll fill in the birthday, time and city you just gave, so you only type them once. Accounts are for people 18 and over.</p>}
        </div>
      </section>
    </div>
  );
}
