"use client";

import { useState } from "react";
import { fillsCard } from "@/lib/learn/cardArt";

export type GameTarget = { name: string; img?: string; alt?: string };

const TONES = ["hd-peach", "hd-lilac", "hd-clay", "hd-plum"];
const YES = ["Yes, that's the one.", "That's right.", "Yes. Here's the next one.", "You've got it."];

/** Big for a word, smaller for a sentence, so the whole thing always fits. */
const wordSize = (s: string) => (s.length <= 9 ? 54 : s.length <= 16 ? 40 : s.length <= 32 ? 29 : 24);

/**
 * The one game lessons play: the cards (or the names) are on the table, one
 * word at a time is in your hand, and you tap where it belongs. Sorting and
 * matching are both this; a match is a group that holds one thing.
 *
 * Tapping rather than dragging, because a drag inside a page that scrolls
 * fights the scroll. A wrong tap says so and leaves the word in your hand.
 */
export default function CardGame({ prompt, hint, targets, items, answer, showPlaced, onAgain }: {
  prompt: string;
  hint?: string;
  targets: GameTarget[];
  /** In the order they are dealt. */
  items: string[];
  /** Each item's right target, by name. */
  answer: Map<string, string>;
  /** Lay each placed word under its card. Off for a match, where it is one long line. */
  showPlaced: boolean;
  onAgain: () => void;
}) {
  const [placed, setPlaced] = useState<string[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [say, setSay] = useState<string | null>(null);

  const left = items.filter((it) => !placed.includes(it));
  const inHand = chosen && left.includes(chosen) ? chosen : left[0];
  const done = left.length === 0;
  const pictures = targets.some((t) => t.img);
  const tarot = targets.some((t) => t.img?.includes("/tarot/"));
  const longNames = targets.some((t) => t.name.length > 14);
  const across = pictures ? (targets.length === 4 ? 4 : Math.min(3, targets.length)) : targets.length === 3 && !longNames ? 3 : 2;

  function tap(name: string) {
    if (done) return;
    if (answer.get(inHand) === name) {
      setPlaced((p) => [...p, inHand]);
      setChosen(null);
      setSay(YES[placed.length % YES.length]);
    } else {
      setMisses((n) => n + 1);
      setSay(`It isn't ${name}. Have another look.`);
      setShake(name);
      // Cleared after the shake, so a second wrong tap shakes again.
      setTimeout(() => setShake((s) => (s === name ? null : s)), 430);
    }
  }

  function again() {
    setPlaced([]);
    setChosen(null);
    setMisses(0);
    setSay(null);
    onAgain();
  }

  return (
    <section>
      <div className="lt-sky lt-game">
        <div className="lt-in">
          <h2 className="lt-title">{prompt}</h2>
          <p className="lt-hint">{hint ?? "Tap where each one belongs."}</p>
          <div className="lt-targets" style={{ gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))` }}>
            {targets.map((t, i) => {
              const got = placed.filter((it) => answer.get(it) === t.name);
              const full = !items.some((it) => answer.get(it) === t.name && !placed.includes(it));
              const tick = full && <span className="lt-tick"><Tick /><span className="sr-only">done</span></span>;
              return (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => tap(t.name)}
                  aria-disabled={done || undefined}
                  // One left over in a row of three sits in the middle.
                  style={across === 3 && targets.length % 3 === 1 && i === targets.length - 1 ? { gridColumn: 2 } : undefined}
                  className={`lt-target ${t.img ? "" : `lt-tile ${TONES[i % TONES.length]}`} ${shake === t.name ? "lt-shake" : ""}`}
                >
                  {t.img && (
                    <span className="lt-pic" style={{ aspectRatio: tarot ? "236 / 420" : "1 / 1", maxWidth: tarot ? (targets.length > 4 ? 78 : 92) : 104 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={t.img} alt={t.alt ?? ""} style={fillsCard(t.img) ? { objectFit: "cover" } : { objectFit: "contain", padding: 8 }} />
                      {!showPlaced && tick}
                    </span>
                  )}
                  <span className="lt-name">{t.name}</span>
                  {!t.img && !showPlaced && tick}
                  {showPlaced && got.length > 0 && <span className="lt-got">{got.map((g) => <span key={g}>{g}</span>)}</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="lt-in lt-read">
        {done ? (
          <div className="hd-panel lt-panel hd-lilac" role="status">
            <p className="lt-label">{items.length} of {items.length}</p>
            <h3>{misses === 0 ? "You got every one first time" : "They're all in the right place"}</h3>
            <p>{misses === 0 ? "Nothing left to fix here." : `It took ${misses} extra ${misses === 1 ? "tap" : "taps"}, which is how it sticks.`}</p>
            <button type="button" onClick={again} className="underline font-bold" style={{ minHeight: 44, fontSize: 16 }}>Play it again</button>
          </div>
        ) : (
          <>
            <div className="hd-panel hd-peach lt-ticket"><span style={{ fontSize: wordSize(inHand) }}>{inHand}</span></div>
            <p className="lt-say" role="status">
              {say ?? (targets.some((t) => t.img) ? "Tap the card this belongs to." : "Tap where this belongs.")}
              <span className="sr-only"> In your hand: {inHand}</span>
            </p>
            {left.length > 1 && (
              <div>
                <p className="lt-label" style={{ color: "var(--lib-ink)" }}>Or try one of these first</p>
                <div className="lt-chips">
                  {left.filter((it) => it !== inHand).map((it) => (
                    <button key={it} type="button" onClick={() => { setChosen(it); setSay(null); }}>{it}</button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export function Tick({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 8.5l4 4 7-8.5" />
    </svg>
  );
}
