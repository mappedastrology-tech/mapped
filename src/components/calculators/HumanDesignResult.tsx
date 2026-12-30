/**
 * What someone sees after the human design calculator has run. Takes only the
 * result, so it renders the same on the server, in tests and on the page.
 */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import HdBodyGraph from "@/components/humanDesign/HdBodyGraph";
import { AUTHORITY_COPY, LINE_COPY, TYPE_COPY, leadingType } from "@/lib/calculators/humanDesignCopy";
import type { HdPublicResult, TypeShare } from "@/lib/calculators/humanDesign";
import { CENTER_NAMES, CENTER_ORDER, type HdType } from "@/lib/humanDesign/data";
import type { HumanDesignProfile } from "@/lib/humanDesign/engine";
import { CENTER_CONTENT } from "@/lib/humanDesign/content.centers";
import { opening } from "@/lib/calculators/waitingCopy";
import WaitingInside, { type WaitingCard } from "./WaitingInside";

export const TYPE_ART: Record<HdType, string> = {
  Generator: "/images/learn/chakra-sacral.webp",
  "Manifesting Generator": "/images/learn/num-3.webp",
  Projector: "/images/learn/chakra-third-eye.webp",
  Manifestor: "/images/learn/almanac-sunday-sun.webp",
  Reflector: "/images/learn/almanac-monday-moon.webp",
};

const an = (t: HdType) => `a ${t}`;

/** “a”, “a and b”, “a, b and c” */
const listOf = (x: string[], word = "and") => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} ${word} ${x[x.length - 1]}`);

const hoursOf = (h: number) => `about ${h} ${h > 1 ? "hours" : h === 1 ? "hour" : "of an hour"}`.replace("0.5 of an hour", "half an hour");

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

/** When no type fills more than half the day, each one gets the same short introduction. */
function PossibleTypes({ types }: { types: TypeShare[] }) {
  return (
    <ul className="calc-maybe">
      {types.map((x) => (
        <li key={x.type}>
          <img src={TYPE_ART[x.type]} alt="" width={72} height={72} />
          <div>
            <h3>{x.type}</h3>
            <p>{TYPE_COPY[x.type].line}</p>
            <p className="calc-share">You’d be this type for {hoursOf(x.hours)} of that day.</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** One center that stays steady and one that picks up on other people, from the account's own readings. */
function centerCards(p: HumanDesignProfile): WaitingCard[] {
  // The sacral and the heart are what the type and its advice are already about.
  const pick = (on: boolean) => {
    const all = CENTER_ORDER.filter((c) => p.definedCenters.includes(c) === on);
    return all.find((c) => c !== "sacral" && c !== "solarPlexus") ?? all[0];
  };
  return [true, false].flatMap((on) => {
    const c = pick(on);
    if (!c) return [];
    const [reads, fades] = opening(CENTER_CONTENT[c][on ? "defined" : "open"]);
    return [{ key: c, from: `Your ${CENTER_NAMES[c]} center is ${on ? "colored in" : "open"}`, title: on ? "What you can count on" : "Where other people affect you", reads, fades }];
  });
}

export default function HumanDesignResult({ result, signedIn, clockNote, onSignup }: { result: HdPublicResult; signedIn: boolean; clockNote?: string | null; onSignup?: () => void }) {
  const exact = result.kind === "exact" ? result.profile : null;
  const days = result.kind === "day" ? result.types : [];
  // Null when the day is split and no single type can be called likely.
  const top = exact ? exact.type : leadingType(days);
  const names = days.map((x) => an(x.type));
  const heading = exact ? `You’re ${an(exact.type)}.`
    : !top ? (days.length === 2 ? `You could be ${listOf(names, "or")}.` : "You could be one of these types.")
    : days.length === 1 ? `You’re almost certainly ${an(top)}.` : `You’re probably ${an(top)}.`;

  return (
    <div className="calc-result">
      <section className={`calc-panel night calc-type${top ? "" : " split"}`} id="result" tabIndex={-1}>
        <div className="head">
          <p className="mh-eb">Your human design type</p>
          <h2>{heading}</h2>
          <p className="calc-line">{top ? TYPE_COPY[top].line : "Your birth time decides which one is yours."}</p>
          {top && <p className="calc-share">{TYPE_COPY[top].share}</p>}
          {result.kind === "day" && (
            <p className="calc-unsure">
              {days.length === 1
                ? "We checked every half hour of the day you were born, and you’d be this type each time. A type that lasts less than half an hour could be missed."
                : top
                  ? `Your type depends on your birth time. On the day you were born, the most likely types are ${listOf(days.map((x) => `${an(x.type)} for ${hoursOf(x.hours)}`))}. Your birth certificate usually has the time.`
                  : "These are the most likely types for the day you were born. Your birth certificate usually has the time."}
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
        ) : top && (
          <figure className="art"><img src={TYPE_ART[top]} alt="" width={260} height={260} /></figure>
        )}
        <div className="body">{top ? <TypeMeaning type={top} /> : <PossibleTypes types={days} />}</div>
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
          <p className="calc-term">This came out the same every half hour of the day you were born. Your profile and your body chart need a birth time.</p>
        </section>
      ) : (
        <section className="calc-panel brass" id="decide">
          <p className="mh-eb">What needs your birth time</p>
          <h2>How you decide, your profile and your chart</h2>
          <p>These parts of your design changed during the day you were born, so we leave them out until you have a birth time.</p>
        </section>
      ))}

      {signedIn || !exact ? (
        <section className="calc-panel join" id="account">
          <div>
            <h2>{signedIn ? "Your whole design is in your account." : "See your whole design when you find your birth time."}</h2>
            <p>{signedIn
              ? `Your account explains each of your nine centers and every gate in your chart${exact ? "" : ", once it has your birth time"}.`
              : "In a free Mapped account, human design needs your birth time before it shows your type, your nine centers and your gates. You can add the time whenever you find it, and your numbers don’t need one."}</p>
          </div>
          <div>
            {signedIn
              ? <Link className="btn" href="/human-design">Open my human design</Link>
              : <><Link className="btn" href="/onboarding?from=humandesign" onClick={onSignup}>Make my free account</Link>
                <p className="calc-private">We’ll fill in the birthday, time and city you just gave, so you only type them once. Accounts are for people 18 and over.</p></>}
          </div>
        </section>
      ) : (
        <WaitingInside title="Your body chart says a lot more." intro="These come from your full reading. You can read the rest in a free account."
          cards={centerCards(exact)}
          heading="Read your whole design for free." button="Read my full design" href="/onboarding?from=humandesign" onSignup={onSignup}
          inside={["What each of your nine centers does for you", `The ${exact.activeGates.length} bright numbers on your chart, one by one`, "Your birth chart and your numbers, from the same birthday"]}
          fine="We’ll fill in the birthday, time and city you just gave, so you only type them once. Accounts are for people 18 and over." />
      )}
    </div>
  );
}
