"use client";

import { useState } from "react";

type Card = { img: string; name: string; caption?: string; reversed?: boolean };

/**
 * Tap-to-flip card grid (design frame T). Each card does a real 3D flip from an
 * ornate gold back to its art; the caption bar follows the last card turned and
 * a counter tracks how many have been revealed.
 */
export default function FlipBlock({ prompt, instructions, cards, back }: {
  prompt: string;
  instructions?: string;
  cards: Card[];
  /**
   * Artwork for the face-down side. Tarot lessons pass /images/tarot/backside.webp;
   * the ornate fallback below suits any other set better than a tarot back would.
   */
  back?: string;
}) {
  const [flipped, setFlipped] = useState<Set<number>>(new Set());
  const [last, setLast] = useState<number | null>(null);

  function flip(i: number) {
    setLast(i);
    setFlipped((prev) => {
      const next = new Set(prev);
      next.add(i);
      return next;
    });
  }

  const turned = flipped.size;
  const cap = last != null ? cards[last] : null;
  // A row of three with one left over looks like a mistake, so four cards go two by two.
  const twoAcross = cards.length === 4;

  return (
    <div style={{ borderRadius: 18, padding: 16, background: "var(--lib-card)", border: "1px solid var(--lib-card-border)", boxShadow: "var(--lib-card-shadow)" }}>
      <p className="text-[9px] uppercase font-semibold text-center" style={{ letterSpacing: "0.2em", color: "var(--brass)" }}>Tap to reveal</p>
      <p className="text-[17px] text-center mt-1.5" style={{ fontFamily: "var(--font-serif-lib)", color: "var(--lib-ink)" }}>{prompt}</p>
      <p className="text-[12px] text-center mt-2" style={{ color: turned === cards.length ? "var(--correct)" : "var(--lib-muted)", transition: "color .2s ease" }}>
        {turned === cards.length ? "All turned — nicely done" : instructions ?? `${turned} of ${cards.length} turned`}
      </p>

      <div className={`grid gap-2.5 mt-4 ${twoAcross ? "grid-cols-2 mx-auto" : "grid-cols-3"}`} style={twoAcross ? { maxWidth: 320 } : undefined}>
        {cards.map((c, i) => {
          const isFlipped = flipped.has(i);
          return (
            <button key={i} onClick={() => flip(i)} aria-label={isFlipped ? c.name : `Card ${i + 1}, tap to reveal`} style={{ perspective: 820, height: twoAcross ? 256 : 182 }} className="active:scale-[0.98] transition-transform">
              <div style={{ position: "relative", width: "100%", height: "100%", transformStyle: "preserve-3d", transition: "transform 0.6s cubic-bezier(.2,.7,.2,1)", transform: isFlipped ? "rotateY(180deg)" : "none" }}>
                {/* back */}
                <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", borderRadius: 11, overflow: "hidden", background: "radial-gradient(circle at 50% 32%, #26314F, #1A1612 70%)", boxShadow: "0 10px 22px -10px rgba(0,0,0,0.7), inset 0 0 0 0.5px rgba(201,169,97,0.5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {back ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={back} alt="" aria-hidden="true" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  ) : (
                    <span style={{ width: "62%", height: "78%", borderRadius: 8, border: "1px solid rgba(201,169,97,0.45)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--brass)", fontSize: 22 }} aria-hidden="true">✦</span>
                  )}
                </div>
                {/* front */}
                <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: "rotateY(180deg)", borderRadius: 11, overflow: "hidden", boxShadow: "0 12px 26px -8px rgba(0,0,0,0.78), inset 0 0 0 0.5px rgba(201,169,97,0.55)" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.img} alt={c.name} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transform: c.reversed ? "rotate(180deg)" : undefined }} />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* caption */}
      <div role="status" className="flex items-center gap-3 mt-4 px-4 py-3" style={{ borderRadius: 16, background: "var(--lib-plum-island)", boxShadow: "inset 0 0 0 0.5px rgba(201,169,97,0.4)", minHeight: 30 }}>
        {cap ? (
          <>
            <span className="shrink-0 text-center text-[18px] font-bold" style={{ fontFamily: "var(--font-serif-lib)", color: "var(--brass-light)", minWidth: 22 }}>{(last ?? 0) + 1}</span>
            <div className="min-w-0">
              <div className="text-[15px] leading-tight" style={{ fontFamily: "var(--font-serif-lib)", color: "var(--lib-on-plum)" }}>{cap.name}</div>
              {cap.caption && <div className="text-[11.5px] mt-0.5" style={{ color: "rgba(240,230,210,0.72)" }}>{cap.caption}</div>}
            </div>
          </>
        ) : (
          <>
            <span className="shrink-0 text-center" style={{ color: "var(--brass-light)", fontSize: 18, minWidth: 22 }} aria-hidden="true">✦</span>
            <div className="min-w-0">
              <div className="text-[13px] leading-tight" style={{ color: "var(--lib-on-plum)" }}>Turn a card to read its meaning</div>
              <div className="text-[11.5px] mt-0.5" style={{ color: "rgba(240,230,210,0.72)" }}>Its name and meaning will show up here.</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
