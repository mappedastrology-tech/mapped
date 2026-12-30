"use client";

import { useState } from "react";

type Item = { glyph: string; img?: string; name: string; meta?: string; blurb: string; accent?: string };

/** Phones turn the zodiac signs into colored stickers unless they are asked for as text. */
const drawn = (glyph: string) => glyph.replace(/[\u2648-\u2653]\uFE0F?/g, (g) => `${g[0]}\uFE0E`);

/** Pictures sit on paper, because the dark ones vanish against the night. */
const PAPER = "#f6efe4";

/** The picture where there is one, and the glyph where there isn't. */
function Mark({ item, size }: { item: Item; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return item.img ? <img src={item.img} alt="" width={size} height={size} style={{ objectFit: "contain" }} /> : <>{drawn(item.glyph)}</>;
}

/**
 * Tap-the-wheel explorer (design frame Q). Glyph nodes are arranged around a
 * ring; tapping one updates the center orb and the detail card, and the runner
 * tracks how many of the set you've explored. Hit targets are 46px (a11y).
 */
export default function ExploreBlock({ prompt, instructions, image, items }: { prompt: string; instructions?: string; image?: string; items: Item[] }) {
  const [sel, setSel] = useState(0);
  const [seen, setSeen] = useState<Set<number>>(new Set([0]));

  const cur = items[sel];
  const accent = cur.accent ?? "var(--brass)";

  const SIZE = 248;
  const C = SIZE / 2;
  const R = C - 26;
  const NODE = 46;

  function pick(i: number) {
    setSel(i);
    setSeen((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
  }

  return (
    <div>
      <h2 className="lt-title" style={{ fontSize: 29 }}>{prompt}</h2>
      <p className="lt-hint">{instructions ?? "Tap any glyph to learn it"}</p>

      {/* wheel */}
      <div className="relative mx-auto mt-3" style={{ width: SIZE, height: SIZE }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "radial-gradient(circle at 50% 46%, rgba(201,169,97,0.16), rgba(16,13,10,0) 70%)" }} />
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" aria-hidden="true" loading="lazy" style={{ position: "absolute", inset: 22, width: SIZE - 44, height: SIZE - 44, objectFit: "contain", opacity: 0.2, filter: "saturate(0.7) drop-shadow(0 8px 22px rgba(0,0,0,0.55))" }} />
        )}
        {/* center orb */}
        <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: 72, height: 72, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, color: "var(--foreground)", zIndex: 2, background: cur.img ? PAPER : `radial-gradient(circle at 42% 36%, ${accent}40, rgba(16,13,10,0.92) 78%)`, boxShadow: `0 0 0 1px ${accent}66, 0 0 26px -6px ${accent}` }} aria-hidden="true">
          <Mark item={cur} size={50} />
        </div>
        {/* nodes */}
        {items.map((it, i) => {
          const ang = (i / items.length) * 2 * Math.PI - Math.PI / 2;
          const x = C + R * Math.cos(ang);
          const y = C + R * Math.sin(ang);
          const active = i === sel;
          const explored = seen.has(i);
          const a = it.accent ?? "var(--brass)";
          return (
            <button
              key={i}
              onClick={() => pick(i)}
              aria-label={it.name}
              aria-pressed={active}
              style={{
                position: "absolute", left: x, top: y, width: NODE, height: NODE,
                borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19,
                color: active ? a : explored ? "var(--lib-ink)" : "var(--lib-muted)",
                background: it.img ? PAPER : active ? "var(--lib-plum-island)" : explored ? `color-mix(in srgb, ${a} 12%, transparent)` : "var(--lib-track)",
                border: active
                  ? `2px solid ${a}`
                  : explored
                    ? "1px solid color-mix(in srgb, var(--brass-light) 40%, transparent)"
                    : "1px solid var(--lib-card-border)",
                boxShadow: active ? `0 0 18px -3px ${a}` : "none",
                transform: active ? "translate(-50%,-50%) scale(1.16)" : "translate(-50%,-50%)",
                transition: "all 0.18s ease",
              }}
            >
              <Mark item={it} size={32} />
            </button>
          );
        })}
      </div>

      {/* detail */}
      <div aria-live="polite" className="text-left mt-4 p-4" style={{ borderRadius: 16, background: "var(--lib-plum-island)", boxShadow: `inset 0 0 0 0.5px color-mix(in srgb, ${accent} 40%, transparent)` }}>
        <div className="flex items-center gap-3">
          <span className="flex items-center justify-center text-[22px]" style={{ width: 44, height: 44, borderRadius: 12, background: cur.img ? PAPER : `${accent}26`, color: accent }} aria-hidden="true"><Mark item={cur} size={34} /></span>
          <div className="min-w-0">
            <div className="text-[25px] leading-tight" style={{ fontFamily: "var(--font-serif-lib)", color: "var(--lib-on-plum)" }}>{cur.name}</div>
            {cur.meta && <div className="text-[14px] mt-0.5" style={{ color: "#ded6eb" }}>{cur.meta}</div>}
          </div>
        </div>
        <p className="text-[16px] leading-relaxed mt-3" style={{ color: "#f2efe6" }}>{cur.blurb}</p>
      </div>

      <p className="text-[14px] text-center mt-3" style={{ color: seen.size === items.length ? "var(--correct)" : "var(--lib-muted)", transition: "color .2s ease" }}>
        {seen.size === items.length ? "You've seen them all" : `${seen.size} of ${items.length} explored`}
      </p>
    </div>
  );
}
