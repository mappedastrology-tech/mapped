"use client";

import { useRef, useState, type ReactNode } from "react";
import { fillsCard } from "@/lib/learn/cardArt";
import CardTable, { showUnderTable } from "../CardTable";

type Card = { img: string; name: string; label?: string; title?: string; caption?: string; reversed?: boolean };

const TONES = ["hd-peach", "hd-lilac", "hd-clay", "hd-plum"];

/**
 * Where a card sits in the fan. The picked one stands in the middle; the rest
 * lean away on their own side, closer together when there are many. A pick at
 * either end moves the whole fan across so it stays centered.
 */
export function fanSpot(i: number, sel: number, n: number): { x: number; turn: number; size: number } {
  const step = n > 4 ? 20 : 34;
  const at = (k: number) => (k === 0 ? 0 : Math.sign(k) * (96 + (Math.abs(k) - 1) * step));
  const shift = Math.max(-54, Math.min(54, -(at(-sel) + at(n - 1 - sel)) / 2));
  const k = i - sel;
  return { x: Math.round(at(k) + shift), turn: Math.max(-12, Math.min(12, k * 4)), size: k === 0 ? 1 : 0.76 };
}

/**
 * Cards to turn over, on a table that stays on screen while the reading that
 * follows (`children`) scrolls under it. Tap a card, a name, or the arrows.
 */
export default function FlipBlock({ prompt, instructions, cards, back, children }: {
  prompt: string;
  instructions?: string;
  cards: Card[];
  /** Artwork for the face-down side. Tarot lessons pass /images/tarot/backside.webp; the rest get the full moon. */
  back?: string;
  children?: ReactNode;
}) {
  const [sel, setSel] = useState(0);
  const [turned, setTurned] = useState<Set<number>>(new Set());
  const panel = useRef<HTMLDivElement>(null);

  function pick(i: number) {
    setSel(i);
    setTurned((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
    // After the panel has its new words, so it is measured where it lands.
    requestAnimationFrame(() => showUnderTable(panel.current));
  }

  const card = cards[sel];
  const up = turned.has(sel);
  const all = turned.size === cards.length;
  // Names fit in a row of buttons only when there are few and they are short.
  const tabs = cards.length <= 4 && cards.every((c) => c.name.length <= (cards.length < 4 ? 12 : 10));

  const controls = tabs ? (
    <div className="lt-tabs" role="group" aria-label={prompt}>
      {cards.map((c, i) => (
        <button key={c.name} type="button" aria-pressed={up && i === sel} onClick={() => pick(i)}>{c.name}</button>
      ))}
    </div>
  ) : (
    <div className="lt-tabs lt-step">
      <button type="button" aria-label="Previous card" aria-disabled={sel === 0 || undefined} onClick={() => sel > 0 && pick(sel - 1)}><Arrow left /></button>
      <div><strong>{up ? card.name : "Tap the card to turn it"}</strong><span>{sel + 1} of {cards.length}</span></div>
      <button type="button" aria-label="Next card" aria-disabled={sel === cards.length - 1 || undefined} onClick={() => sel < cards.length - 1 && pick(sel + 1)}><Arrow /></button>
    </div>
  );

  return (
    <CardTable
      full={292}
      mini={112}
      head={<><h2 className="lt-title">{prompt}</h2><p className="lt-hint">{instructions ?? "Tap a card to turn it over"}</p></>}
      stage={cards.map((c, i) => {
        const spot = fanSpot(i, sel, cards.length);
        const isUp = turned.has(i);
        return (
          <button
            key={c.name}
            type="button"
            onClick={() => pick(i)}
            aria-label={isUp ? c.name : `Card ${i + 1} of ${cards.length}, face down`}
            className={`lt-fan ${isUp && i === sel ? "lt-lit" : ""}`}
            style={{
              transform: `translateX(${spot.x}px) rotate(${spot.turn}deg) scale(${spot.size})`,
              zIndex: 20 - Math.abs(i - sel),
              filter: i === sel ? undefined : "brightness(0.74)",
            }}
          >
            <span className="lt-flip" style={{ transform: isUp ? "rotateY(180deg)" : undefined }}>
              <span className={`lt-face ${back ? "" : "lt-back"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={back ?? "/moons/full-moon.webp"} alt="" />
              </span>
              <span className={`lt-face ${fillsCard(c.img) ? "" : "lt-cutout"}`} style={{ transform: "rotateY(180deg)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.img} alt="" style={c.reversed ? { transform: "rotate(180deg)" } : undefined} />
                {!fillsCard(c.img) && <b aria-hidden="true">{c.name}</b>}
              </span>
            </span>
          </button>
        );
      })}
      controls={controls}
    >
      <div ref={panel} role="status" className={`hd-panel lt-panel ${up ? TONES[sel % TONES.length] : "hd-paper"}`} style={{ scrollMarginTop: "calc(var(--lt-pin) + 14px)", minHeight: 132 }}>
        {up ? (
          <>
            <p className="lt-label">{card.label ?? (all ? `All ${cards.length} turned` : `${turned.size} of ${cards.length} turned`)}</p>
            <h3>{card.title ?? card.name}</h3>
            {card.caption && <p>{card.caption}</p>}
          </>
        ) : (
          <>
            <p className="lt-label">Face down</p>
            <h3>Turn a card over</h3>
            <p>What it means will show up here, and the cards stay up there while you read.</p>
          </>
        )}
      </div>
      {children}
    </CardTable>
  );
}

function Arrow({ left = false }: { left?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={left ? "M12.5 4L6.5 10l6 6" : "M7.5 4l6 6-6 6"} />
    </svg>
  );
}
