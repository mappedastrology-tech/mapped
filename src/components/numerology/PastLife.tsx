"use client";

/**
 * The Past life tab: the map, the reading for the line that is lit, love and
 * money, the three purposes, and where all of it comes from. A tap on a line
 * changes the reading under the map, and a tap on a number slides its own
 * reading up.
 */

import { useState, type ReactNode } from "react";
import { LINES, SPOTS, pastLifeMap, tailKey, whereFrom, type LineId, type PastLifeMap as Numbers, type SpotId } from "@/lib/pastLife";
import { LEARN_WORDS, NOW_WORDS, NUMBER_WORDS, PAST_WORDS, TAIL_WORDS } from "@/lib/pastLifeReadings";
import { listed } from "@/lib/numerologyPage";
import NmSheet, { SheetPart } from "./NmSheet";
import PastLifeMap from "./PastLifeMap";

const DISPLAY = { fontFamily: "var(--font-display)", fontWeight: 400 } as const;
const HEAD = { fontFamily: "var(--font-heading)", fontWeight: 400, letterSpacing: "0.06em" } as const;

/** Finishes the sentence under the map once another line is lit, so a tap shows before anyone scrolls. */
const UNDER_MAP: Record<Exclude<LineId, "tail">, string> = {
  you: "are the numbers about you.", talents: "are your talents.", work: "are about your work and money.",
  center: "is the center of your map.", mom: "come from your mom's side.", dad: "come from your dad's side.",
};

/** The heading and the words for one number, in the place it sits. */
export function spotWords(map: Numbers, id: SpotId): { title: string; text: string } {
  const n = map[id].value, w = NUMBER_WORDS[n];
  switch (id) {
    case "past": return { title: PAST_WORDS[n].title, text: TAIL_WORDS[tailKey(map)].story };
    case "now": return NOW_WORDS[n];
    case "learn": return LEARN_WORDS[n];
    case "mom2": case "dad2": return { title: w.lesson, text: w.watch };
    case "work1": case "work2": case "work3": case "money": return { title: w.title, text: w.money };
    case "love": return { title: w.title, text: w.love };
    case "personal": case "social": case "spiritual": return { title: w.aim, text: w.purpose };
    default: return { title: w.title, text: w.best };
  }
}

export default function PastLife({ birthDate, karma }: { birthDate: string; karma?: ReactNode }) {
  const [lit, setLit] = useState<LineId>("tail");
  const [open, setOpen] = useState<SpotId | null>(null);
  const map = pastLifeMap(birthDate);
  if (!map) return null;
  const line = LINES[lit];

  /** A tap on the line that is already lit goes down to its reading, so no tap does nothing. */
  function pick(next: LineId) {
    if (next === lit) document.getElementById("pl-reading")?.scrollIntoView({ block: "start" });
    else setLit(next);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:gap-5 items-start">
      <div className="flex flex-col gap-4">
        <section className="hd-paper hd-panel" style={{ paddingLeft: 0, paddingRight: 0, paddingTop: 8 }}>
          <PastLifeMap map={map} lit={lit} onPick={pick} />
          <p className="text-[23px] leading-[1.25] text-center px-6 pt-3" style={{ ...DISPLAY, textWrap: "balance" }}>{lit === "tail" ? `Your numbers read your past life as one where ${TAIL_WORDS[tailKey(map)].line}.` : `${listed(line.spots.map((id) => String(map[id].value)))} ${UNDER_MAP[lit]}`}</p>
          <p className="text-[14px] leading-[1.4] text-center px-6 pt-1.5">{lit === "tail" ? "Tap a line to read its numbers." : "The reading is right below the map."}</p>
        </section>

        <section id="pl-reading" aria-live="polite" className="hd-peach hd-panel" style={{ paddingBottom: 6 }}>
          <Heading>{line.name}</Heading>
          <p className="text-[14.5px] leading-[1.55] mt-1">{line.about}</p>
          <Rows map={map} ids={line.spots} onOpen={setOpen} />
        </section>
      </div>

      <div className="flex flex-col gap-4">
        <section className="hd-lilac hd-panel" style={{ paddingBottom: 6 }}>
          <Heading>Love and money</Heading>
          <p className="text-[14.5px] leading-[1.55] mt-1">Your love line starts at your past life number. Your money line starts where money comes in. They cross at one number that belongs to both.</p>
          <Crossing map={map} onOpen={setOpen} />
          <Rows map={map} ids={["love", "meet", "money"]} onOpen={setOpen} />
        </section>
        <section className="hd-peach hd-panel" style={{ paddingBottom: 6 }}>
          <Heading>Your purposes</Heading>
          <p className="text-[14.5px] leading-[1.55] mt-1">These three are traditionally read as what your life is for. The first two are added together to make the third.</p>
          <Rows map={map} ids={["personal", "social", "spiritual"]} onOpen={setOpen} />
        </section>
        {karma}
        <section className="hd-paper hd-panel">
          <h2 className="text-[28px] leading-[1.1]" style={DISPLAY}>Where this comes from</h2>
          <div className="text-[15px] leading-[1.6] mt-2 flex flex-col gap-2.5">
            <p>These numbers follow the destiny matrix, a modern method that is credited to Natalia Ladini. It turns a birthday into numbers from 1 to 22, one for each of the big cards in tarot.</p>
            <p>Nobody can prove a past life. Treat this as a story to think about, and keep the parts that fit you.</p>
          </div>
        </section>
      </div>

      {open && <SpotSheet map={map} id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <h2 className="text-[21px] leading-[1.2]" style={HEAD}>{children}</h2>;
}

function Rows({ map, ids, onOpen }: { map: Numbers; ids: SpotId[]; onOpen: (id: SpotId) => void }) {
  return (
    <div className="nm-list mt-1.5">
      {ids.map((id, i) => {
        const n = map[id].value, words = spotWords(map, id);
        const same = ids.slice(0, i).find((x) => map[x].value === n && spotWords(map, x).text === words.text);
        return (
          <button key={id} onClick={() => onOpen(id)} className="w-full py-3.5 flex items-start gap-3 text-left">
            <span aria-hidden="true" className="nm-lead shrink-0 w-[62px] text-[58px] leading-[0.86] pt-1" style={{ ...DISPLAY, letterSpacing: "-0.02em" }}>{n}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-[13.5px] font-semibold leading-[1.35]">{SPOTS[id].label}<span className="sr-only">, number {n}</span></span>
              <span className="block text-[22px] leading-[1.15]" style={DISPLAY}>{words.title}</span>
              <span className="block text-[14.5px] leading-[1.55] mt-1">{same ? `This is the same number as ${lower(SPOTS[same].label)}. A number that comes up twice is traditionally read as twice as strong.` : words.text}</span>
            </span>
            <span aria-hidden="true" className="text-[15px] self-center">→</span>
          </button>
        );
      })}
    </div>
  );
}

const lower = (label: string) => label[0].toLowerCase() + label.slice(1);

/** The love line from the left and the money line from the right, meeting at the number they share. */
function Crossing({ map, onOpen }: { map: Numbers; onOpen: (id: SpotId) => void }) {
  const stops: { id: SpotId; name: string; side: "love" | "both" | "money" }[] = [
    { id: "past", name: "Past life", side: "love" }, { id: "love", name: "Love", side: "love" },
    { id: "meet", name: "Both", side: "both" },
    { id: "money", name: "Money", side: "money" }, { id: "work3", name: "Comes in", side: "money" },
  ];
  return (
    <div role="group" aria-label="Your love line and your money line" className="pl-cross grid grid-cols-5 mt-3 -mx-1.5">
      {stops.map((s) => (
        <button key={s.id} onClick={() => onOpen(s.id)} aria-label={`${SPOTS[s.id].label}, number ${map[s.id].value}. Read it.`} data-side={s.side} className="pl-stop relative flex flex-col items-center text-center pb-2">
          <span className="pl-bead" style={DISPLAY}>{map[s.id].value}</span>
          <span className="block text-[13px] leading-[1.25] mt-1.5">{s.name}</span>
        </button>
      ))}
    </div>
  );
}

function SpotSheet({ map, id, onClose }: { map: Numbers; id: SpotId; onClose: () => void }) {
  const spot = map[id], w = NUMBER_WORDS[spot.value], words = spotWords(map, id);
  const lesson = id === "mom2" || id === "dad2";
  const side = id.startsWith("mom") ? "Your mom's side, " : id.startsWith("dad") ? "Your dad's side, " : "";
  return (
    <NmSheet number={spot.value} label={side ? side + lower(SPOTS[id].label) : SPOTS[id].label} title={words.title} onClose={onClose}>
      {id === "past" && <p className="mb-2">{PAST_WORDS[spot.value].text}</p>}
      <p>{words.text}</p>
      {words.text !== w.best && <SheetPart title="The best of this number">{w.best}</SheetPart>}
      {!lesson && <SheetPart title="What to watch for">{w.watch}</SheetPart>}
      <SheetPart title="Try this">{w.tryThis}</SheetPart>
      <SheetPart title="Where it comes from">{whereFrom(id, spot)}</SheetPart>
    </NmSheet>
  );
}
