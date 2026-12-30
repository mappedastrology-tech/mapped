"use client";

import { useRef, useState } from "react";
import PalmHand from "./PalmHand";
import { MainButton, QuietButton } from "./palmUi";
import { SERIF, UI, toneStyle, type Tone } from "@/components/learn/learnUi";
import { LINES, LINE_KEYS, PARTS, firstPart, isLine, partName, shortTags } from "@/lib/palmLines";
import type { Hand, PalmReading } from "@/lib/palmistry";

const TONE: Record<string, Tone> = { heartLine: "peach", headLine: "lav", lifeLine: "cream", fateLine: "peach", handShape: "lav", mounts: "cream", markings: "peach" };
const MARKS = "markings";

/** One hand's reading: the hand is the map, and the part you tap is explained under it. */
export default function PalmMap({ hand, reading, sharing, shareSaid, onShare, onRescan }: {
  hand: Hand; reading: PalmReading; sharing: boolean; shareSaid: string; onShare: () => void; onRescan: () => void;
}) {
  const [picked, setPicked] = useState(() => firstPart(reading));
  const map = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const marks = reading.notableMarkings || [];
  const section = reading.sections.find((s) => s.key === picked);
  const lines = LINE_KEYS.filter((k) => reading.sections.some((s) => s.key === k));
  const others = reading.sections.filter((s) => !isLine(s.key));

  const pick = (key: string) => {
    setPicked(key);
    // Keep the hand and its words on screen together, wherever the tap came from.
    requestAnimationFrame(() => {
      const top = map.current?.getBoundingClientRect().top ?? 0;
      const bottom = card.current?.getBoundingClientRect().bottom ?? 0;
      if (top < 70 || bottom > window.innerHeight - 64) map.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  };

  return (
    <div>
      <div ref={map} className="relative" style={{ ...toneStyle("cream"), borderRadius: 26, marginTop: 10, padding: "12px 0 10px", scrollMarginTop: "calc(env(safe-area-inset-top, 0px) + 80px)" }}>
        <div className="mx-auto" style={{ width: "min(66%, 250px, 29vh)", transform: "translateX(9%)" }}>
          <PalmHand hand={hand} on={picked} onPick={pick} />
        </div>
        <div className="absolute flex flex-col" style={{ left: 13, top: "50%", transform: "translateY(-22%)", gap: 8 }}>
          {lines.map((k) => (
            <button key={k} type="button" aria-pressed={picked === k} aria-label={LINES[k].name} onClick={() => pick(k)} className="palm-pin self-start flex items-center" style={{ background: picked === k ? "#ddd0f3" : "#fffaf0" }}>
              <i aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 5, background: LINES[k].color }} />{LINES[k].short}
            </button>
          ))}
        </div>
      </div>

      <section ref={card} aria-live="polite" style={{ ...toneStyle(TONE[picked] ?? "lav"), borderRadius: 24, padding: "16px 18px 17px", marginTop: 10 }}>
        {picked === MARKS ? (
          <>
            <p className="palm-kick">{marks.length > 1 ? "Rare marks" : "Rare mark"}</p>
            {marks.map((m, i) => (
              <div key={i} style={{ marginTop: i ? 13 : 4 }}>
                <h2 className="palm-head" style={{ fontSize: 22 }}>{m.name}</h2>
                <p className="palm-text">{m.meaning}</p>
              </div>
            ))}
            <p className="palm-small">Small shapes that only some hands have.</p>
          </>
        ) : section && (
          <>
            <p className="palm-kick flex items-center" style={{ gap: 9 }}>
              {isLine(section.key) && <i aria-hidden="true" style={{ width: 11, height: 11, borderRadius: 6, background: LINES[section.key].color, boxShadow: "0 0 0 2px #fffaf0" }} />}
              {partName(section)}
            </p>
            {section.headline && <h2 className="palm-head">{section.headline}</h2>}
            <p className="palm-text">{section.meaning}</p>
            {shortTags(section).length > 0 && (
              <div className="flex flex-wrap" style={{ gap: 6, marginTop: 11 }}>
                {shortTags(section).map((t) => <span key={t} className="palm-tag">{t}</span>)}
              </div>
            )}
            <div className="palm-small">
              {section.observed && <p><b>In this hand:</b> {section.observed}</p>}
              {isLine(section.key) && <p><b>Where it is:</b> {lower(LINES[section.key].where)}</p>}
              {PARTS[section.key] && <p><b>What it is:</b> {lower(PARTS[section.key].what)}</p>}
            </div>
          </>
        )}
      </section>

      {(others.length > 0 || marks.length > 0) && (
        <div className="grid" style={{ gridTemplateColumns: `repeat(${Math.min(3, others.length + (marks.length ? 1 : 0))}, minmax(0, 1fr))`, gap: 8, marginTop: 10 }}>
          {others.map((s) => <Tile key={s.key} name={partName(s)} sub={s.headline || ""} on={picked === s.key} onClick={() => pick(s.key)} />)}
          {marks.length > 0 && <Tile name={marks.length > 1 ? "Rare marks" : "Rare mark"} sub={marks.map((m) => m.name).join(", ")} on={picked === MARKS} onClick={() => pick(MARKS)} />}
        </div>
      )}

      <section style={{ ...toneStyle("lav"), borderRadius: 24, padding: "16px 18px 17px", marginTop: 10 }}>
        <p className="palm-kick">The {hand} hand, all together</p>
        <p style={{ fontFamily: SERIF, fontSize: 20, lineHeight: 1.25, margin: "4px 0 0" }}>{reading.summary}</p>
        {reading.closing && <p className="palm-text" style={{ marginTop: 9 }}>{reading.closing}</p>}
      </section>

      <div className="grid grid-cols-2" style={{ gap: 10, marginTop: 12 }}>
        <MainButton onClick={onShare} disabled={sharing}><span aria-live="polite">{sharing ? "Preparing…" : shareSaid || "Share"}</span></MainButton>
        <QuietButton onClick={onRescan}>Scan again</QuietButton>
      </div>
    </div>
  );
}

const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

function Tile({ name, sub, on, onClick }: { name: string; sub: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="flex flex-col items-stretch justify-start text-left transition-transform active:scale-[0.97]" style={{ ...toneStyle("cream"), borderRadius: 18, padding: "11px 12px", ...(on ? { boxShadow: "0 0 0 2px #b79be0" } : null) }}>
      <span className="block" style={{ fontFamily: SERIF, fontSize: 17, lineHeight: 1.1 }}>{name}</span>
      <span className="line-clamp-2" style={{ fontFamily: UI, fontSize: 12, lineHeight: 1.3, color: "var(--dl-soft)", marginTop: 3 }}>{sub}</span>
    </button>
  );
}
