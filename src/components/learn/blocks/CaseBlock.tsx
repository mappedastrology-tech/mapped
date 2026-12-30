"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { clockLabel, degreesApart, risingDegree, signIndex, sunHeight, sunInEast } from "@/lib/learn/skyClock";
import { loadMySky, type MySky } from "@/lib/learn/mySky";
import SkyWheel, { CASE_ART, SKY_SIGNS } from "./SkyWheel";

/** Odette: March 3 in Galveston, so her sun is with the Fish. */
const SUN = 342;
const LATITUDE = 29.3;
const SUNRISE = 6.25;
const LIGHTS = 8;

const CLUES = [
  { art: "record", name: "Birth record", text: "Odette was born on March 3 in Galveston. Every chart needs a date, a place and a time, so two of the three are safe. The date also tells us that the sun was with Pisces, the Fish." },
  { art: "letter", name: "Mother's letter", text: "“You arrived just as the sun was coming up, and you have been early for everything since.”" },
  { art: "compass", name: "Old compass", text: "A chart puts east on the left, and east is where everything in the sky comes up. The sign on that left edge when you are born is your rising sign." },
];

const CARDS = [
  { art: "aries", name: "Her rising sign", hint: "The sign coming up on the left edge.", moves: true, why: "Two hours later the Fish is well up and the Ram is on the left edge. A new sign comes up about every two hours." },
  { art: "saturn", name: "Saturn's sign", hint: "Where the slow planet of rules and patience was sitting.", moves: false, why: "Saturn stays in a sign for more than two years. It is not going to hurry for a slow clock." },
  { art: "houses", name: "Her houses", hint: "Twelve slices of the chart, each about a part of life, like home or work.", moves: true, why: "The houses are counted from the left edge, so when it moves they all move with it." },
];

type Step = "clues" | "sky" | "sign" | "cards" | "closed" | "yours";
type Note = { title: string; text: string } | null;

/** The palette's warm accent; it was gold until the lessons turned clay and lavender. */
const GOLD = "#f0b49c";
const CREAM = "#EDE6D6";

function Panel({ children, tone = "plum", className = "" }: { children: ReactNode; tone?: "plum" | "night" | "paper"; className?: string }) {
  const look = {
    plum: { background: "#2f2650", border: "1px solid #5b4f86", color: CREAM },
    night: { background: "#2a2348", border: "1px solid #5b4f86", color: CREAM },
    paper: { background: "#f3c9b3", border: "1px solid #dba287", color: "#3a1c10" },
  }[tone];
  return <div className={`rounded-2xl p-4 ${className}`} style={look}>{children}</div>;
}

const headline = { fontFamily: "var(--font-serif-lib)", fontSize: 25, lineHeight: 1.15 } as const;

function Pick({ children, onClick, gold, disabled, pressed, className = "" }: { children: ReactNode; onClick: () => void; gold?: boolean; disabled?: boolean; pressed?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      className={`lib-press rounded-xl px-3 py-2.5 text-[15px] font-medium ${className}`}
      style={{
        minHeight: 48,
        background: gold ? GOLD : pressed ? "#5b4a7a" : "#3a3163",
        color: gold ? "#2a120c" : CREAM,
        border: `1px solid ${gold || pressed ? GOLD : "#7565a3"}`,
        opacity: disabled ? 0.55 : 1,
      }}
    >
      {children}
    </button>
  );
}

/** What Odette's mother would say about the sky on the wheel right now. */
function skyRemark(hour: number): string {
  const rising = risingDegree(hour, SUN, LATITUDE);
  const height = sunHeight(rising, SUN);
  const east = sunInEast(rising, SUN);
  if (Math.abs(hour - 12) <= 2) return "The sun is high, so this is the middle of the day. Her mother would have mentioned lunch.";
  if (height > 0) return east ? "The sun is up already. You are close, so go back a little." : "The sun is on its way down the right side, so this is the afternoon. She arrived in the morning.";
  if (hour >= 3 && hour < 21) return east ? "It is still dark, and the sun is on its way. Go forward a little." : "The sun has gone down. Her mother said it was coming up, and she was there.";
  return "This is the middle of the night, and everyone but her mother is asleep.";
}

/**
 * "The case of the missing hour": the birth chart lesson as a small mystery.
 * Clues on a desk, a sky to turn, then a few cards, with a moon that fills as
 * each part is solved. Nothing here is timed or scored, and a wrong guess only
 * gets an explanation.
 */
export default function CaseBlock({ title, eyebrow }: { title: string; eyebrow: string }) {
  const [step, setStep] = useState<Step>("clues");
  const [seen, setSeen] = useState<number[]>([]);
  const [note, setNote] = useState<Note>(null);
  const [hour, setHour] = useState(12);
  const [card, setCard] = useState(0);
  const [solved, setSolved] = useState(0);
  const [mine, setMine] = useState<MySky | null>(null);
  const headRef = useRef<HTMLParagraphElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    let alive = true;
    loadMySky().then((s) => { if (alive) setMine(s); });
    return () => { alive = false; };
  }, []);

  // Each step swaps the buttons out, so focus follows to the new headline.
  // It also comes back into view, because the next button sits further down. The sky
  // needs the most room, so it starts at the top of the screen with its clock below.
  useEffect(() => {
    if (!moved.current) return;
    headRef.current?.focus({ preventScroll: true });
    headRef.current?.scrollIntoView?.({ block: step === "sky" ? "start" : "nearest" });
  }, [step, card]);

  const lights = step === "clues" ? seen.length : step === "sky" ? 3 : step === "sign" ? 4 : step === "cards" ? 5 + solved : LIGHTS;
  const moon = lights === 0 ? 0 : lights < 3 ? 1 : lights < 6 ? 2 : lights < LIGHTS ? 3 : 4;
  const rising = risingDegree(hour, SUN, LATITUDE);
  const up = SKY_SIGNS[signIndex(rising)];
  const cardDone = solved > card;

  function go(next: Step, withNote: Note = null) {
    moved.current = true;
    setStep(next);
    setNote(withNote);
  }

  function openClue(i: number) {
    setSeen((s) => (s.includes(i) ? s : [...s, i]));
    setNote({ title: CLUES[i].name, text: CLUES[i].text });
  }

  function settle(h: number) {
    const at = ((h % 24) + 24) % 24;
    if (degreesApart(risingDegree(at, SUN, LATITUDE), SUN) <= 7) {
      setHour(SUNRISE);
      go("sign", { title: "That is the sky her mother saw", text: "The sun is sitting on the left edge, just coming up over the Gulf." });
      return;
    }
    setHour(at);
    setNote({ title: clockLabel(at), text: skyRemark(at) });
  }

  function guess(moves: boolean) {
    moved.current = true;
    const c = CARDS[card];
    if (moves === c.moves) {
      setSolved(card + 1);
      setNote({ title: moves ? "Yes, it moves" : "Yes, it stays put", text: c.why });
    } else {
      setNote({ title: "Think about how fast it goes", text: c.why });
    }
  }

  function nextCard() {
    moved.current = true;
    if (card + 1 < CARDS.length) { setCard(card + 1); setNote(null); setHour(SUNRISE); return; }
    go("closed");
  }

  function again() {
    setSeen([]); setHour(12); setCard(0); setSolved(0);
    go("clues");
  }

  const story: Record<Step, { eyebrow: string; title: string; text: string }> = {
    clues: seen.length < 3
      ? { eyebrow: "After hours, by candlelight", title: "Odette wants to know her rising sign.", text: "The damp got to her birth record before we did, and the hour is a smudge. We can work it out from what is on the desk. Tap each clue." }
      : { eyebrow: "You have all three clues", title: "The library keeps a sky you can turn.", text: "Look back at any clue you like, and then go and find the hour she was born." },
    sky: { eyebrow: "Turn the sky", title: "Find the sky her mother described.", text: "The gold sun is with the Fish, because it was March 3. Move the clock until the sun is just coming up on the left." },
    sign: { eyebrow: "One question left", title: "Which sign was rising when Odette was born?", text: "Look for who is standing on the left edge with the sun." },
    cards: { eyebrow: `Before you sign it off, ${card + 1} of ${CARDS.length}`, title: "The clerk says the clock was two hours slow.", text: "If he is right, some of her chart changes and some of it stays exactly where it was." },
    closed: { eyebrow: "Case closed", title: "Odette has the Fish rising, and you never needed a clock.", text: "Astrologers call this rectification, which means working back to a birth time from clues. A drawer in the cabinet just came open for you." },
    yours: yoursStory(mine),
  };
  const now = story[step];
  const cur = CARDS[card];

  return (
    <section aria-label={title} className="flex flex-col gap-2.5">
      <Panel tone="night" className="flex items-end gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${CASE_ART}/cabinet.webp`} alt="" width={78} height={86} style={{ width: 78, height: "auto" }} />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] mb-1" style={{ color: GOLD }}>{eyebrow}</p>
          <p style={headline}>{title}</p>
        </div>
        <div className="flex flex-col items-center gap-1 flex-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${CASE_ART}/moon-${moon}.webp`} alt="" width={56} height={56} style={{ width: 56, height: 56, objectFit: "contain" }} />
          <span role="progressbar" aria-label="Moon filled" aria-valuemin={0} aria-valuemax={LIGHTS} aria-valuenow={lights} className="text-[12px]" style={{ color: CREAM }}>
            {lights === LIGHTS ? "Full moon" : `${lights} of ${LIGHTS}`}
          </span>
        </div>
      </Panel>

      <Panel>
        {/* The header has scrolled away by the second step, so the moon keeps filling here. */}
        {step !== "clues" && step !== "closed" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`${CASE_ART}/moon-${moon}.webp`} alt="" className="float-right ml-3" style={{ width: 52, height: 52, objectFit: "contain" }} />
        )}
        <p className="text-[13px] mb-1" style={{ color: GOLD }}>{now.eyebrow}</p>
        <p ref={headRef} tabIndex={-1} style={{ ...headline, scrollMarginTop: 110 }}>{now.title}</p>
        <p className="text-[15px] leading-relaxed mt-1.5">{now.text}</p>
      </Panel>

      {step === "clues" && (
        <div className="grid grid-cols-3 gap-2">
          {CLUES.map((c, i) => (
            <Pick key={c.art} onClick={() => openClue(i)} pressed={seen.includes(i)} className="!px-1 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${CASE_ART}/${c.art}.webp`} alt="" className="block mx-auto mb-1.5" style={{ height: 74, maxWidth: "100%", objectFit: "contain" }} />
              <span className="text-[13px]">{c.name}</span>
            </Pick>
          ))}
        </div>
      )}

      {step === "cards" && (
        <Panel tone="paper" className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${CASE_ART}/${cur.art}.webp`} alt="" className="block mx-auto mb-2" style={{ height: 96, objectFit: "contain" }} />
          <p style={headline}>{cur.name}</p>
          <p className="text-[14px] leading-relaxed mt-1">{cur.hint}</p>
        </Panel>
      )}

      {(step === "sky" || step === "sign") && (
        <Panel tone="night" className="!p-2.5">
          <SkyWheel rising={rising} sun={SUN} label={`The sky at ${clockLabel(hour)}. ${up.name}, ${up.animal}, is on the left edge.`} highlight={step === "sky"} />
          {step === "sky" && (
            <div className="mt-2 px-1.5 pb-1.5">
              <label htmlFor="case-clock" className="flex justify-between text-[15px]">
                <span>Time of birth</span><span style={{ color: GOLD }}>{clockLabel(hour)}</span>
              </label>
              <input
                id="case-clock" type="range" min={0} max={23.75} step={0.25} value={hour}
                aria-valuetext={clockLabel(hour)}
                onChange={(e) => { setHour(Number(e.target.value)); setNote(null); }}
                onPointerUp={(e) => settle(Number(e.currentTarget.value))}
                onKeyUp={(e) => { if (/^(Arrow|Page|Home|End)/.test(e.key)) settle(Number(e.currentTarget.value)); }}
                className="case-clock w-full my-1"
              />
              <div className="grid grid-cols-2 gap-2">
                <Pick onClick={() => settle(hour - 1)} className="text-center">1 hour back</Pick>
                <Pick onClick={() => settle(hour + 1)} className="text-center">1 hour later</Pick>
              </div>
            </div>
          )}
        </Panel>
      )}

      {step === "yours" && mine && (
        <Panel tone="night" className="!p-2.5">
          <SkyWheel rising={mine.rising !== null ? mine.rising * 30 + 15 : mine.sun} sun={mine.sun} highlight={mine.rising !== null} label={`Your own sky, with your sun in ${SKY_SIGNS[signIndex(mine.sun)].name}.`} />
        </Panel>
      )}

      {step === "closed" && (
        <Panel tone="night" className="flex items-center justify-center gap-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${CASE_ART}/moon-4.webp`} alt="A full moon, all eight parts lit" style={{ height: 116 }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${CASE_ART}/drawer.webp`} alt="A small wooden box with its drawer open" style={{ height: 116 }} />
        </Panel>
      )}

      <div aria-live="polite">
        {note && (
          <Panel tone="paper">
            <p className="text-[13px] mb-1" style={{ color: "#8a3a1f" }}>{note.title}</p>
            <p className="text-[15px] leading-relaxed">{note.text}</p>
          </Panel>
        )}
      </div>

      {step === "clues" && seen.length === 3 && <Pick gold onClick={() => go("sky")}>Turn the sky</Pick>}

      {step === "sign" && (
        <div className="flex flex-col gap-2">
          {[11, 0, 4].map((i) => (
            <Pick key={i} className="text-left" onClick={() => (i === 11
              ? go("cards", null)
              : setNote({ title: "Look at the left edge again", text: `${SKY_SIGNS[i].name}, ${SKY_SIGNS[i].animal}, is somewhere else on the wheel that morning. The sun is on the left edge, so look for who is standing with it.` }))}>
              {SKY_SIGNS[i].name}, {SKY_SIGNS[i].animal}
            </Pick>
          ))}
        </div>
      )}

      {step === "cards" && (cardDone
        ? <Pick gold onClick={nextCard}>{card + 1 < CARDS.length ? "Next card" : "Close the case"}</Pick>
        : (
          <div className="grid grid-cols-2 gap-2">
            <Pick onClick={() => guess(false)} className="text-center">It stays put</Pick>
            <Pick onClick={() => guess(true)} className="text-center">It changes</Pick>
          </div>
        ))}

      {step === "closed" && <Pick gold onClick={() => go("yours")}>{mine ? "Now look at your own sky" : "What about your own chart?"}</Pick>}

      {step === "yours" && (
        <>
          {!mine && (
            <Link href="/chart/new" className="lib-press rounded-xl px-3 py-3 text-[15px] font-medium text-center" style={{ background: GOLD, color: "#2a120c" }}>
              Make your birth chart
            </Link>
          )}
          <Pick onClick={again} className="text-center">Open the case again</Pick>
        </>
      )}
    </section>
  );
}

function yoursStory(mine: MySky | null) {
  if (!mine) {
    return { eyebrow: "Your turn", title: "Your own sky is waiting to be drawn.", text: "You need the same three things Odette did, which are your date, your place and your time. Your birth certificate is a good place to look for the hour, and so is whoever was in the room." };
  }
  const sun = SKY_SIGNS[signIndex(mine.sun)];
  if (mine.rising === null) {
    return { eyebrow: "Your turn", title: `Your sun is with ${sun.animal}.`, text: `That part of your chart is certain, because ${sun.name} only needs your birthday. Your rising sign needs the hour, so you have a missing hour of your own. Your birth certificate is a good first clue.` };
  }
  const rise = SKY_SIGNS[mine.rising];
  if (rise.name === sun.name) {
    return { eyebrow: "Your turn", title: `You were born near sunrise, with ${rise.animal} coming up.`, text: `Your sun and your rising sign are both ${sun.name}, just like Odette's. The person people meet at the door is the same one who lives in the house.` };
  }
  return { eyebrow: "Your turn", title: `This is your sky, with ${rise.animal} coming up.`, text: `Your sun is in ${sun.name}, and ${rise.name} was on the left edge when you were born. ${rise.name} is what people meet at the door, and ${sun.name} is who they get to know once they come in.` };
}
