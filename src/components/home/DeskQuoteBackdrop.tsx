"use client";

/**
 * DeskQuoteBackdrop — the night-sky picture behind the daily quote on a
 * laptop (lg and up). It renders nothing on a phone, where the quote stays
 * plain text on the page.
 *
 * Taylor's direction (Dec 16 2026): every background keeps the starry night
 * sky from the moon version she liked, but not every one is a moon. One of
 * five pictures shows each day, in turn:
 *   1. tonight's moon phase
 *   2. the sign of the current zodiac season
 *   3. sparkling stars over the hills
 *   4. first light, with the painted sun ring
 *   5. deep indigo, with the crystal ball
 *
 * The art is the app's own (moons, the Learn zodiac signs, the Learn sparkle
 * stars, the cut-paper sun and crystal ball), cropped into
 * /public/images/today so it sits tight in the box.
 */

import { useMemo } from "react";
import { moonFile, quoteBackdropIndex } from "@/lib/todayDesk";

type Variant = {
  skyPosition: string;
  overlay?: string;
  art: { src: string; height: number; top?: string; right?: number; opacity?: number }[];
};

export default function DeskQuoteBackdrop({ moonPhase, seasonSign, date }: { moonPhase: string; seasonSign: string; date?: Date }) {
  const variant = useMemo<Variant>(() => {
    const variants: Variant[] = [
      { skyPosition: "center 30%", art: [{ src: `/moons/${moonFile(moonPhase)}.webp`, height: 150 }] },
      { skyPosition: "center 62%", art: [{ src: `/images/today/sign-${seasonSign.toLowerCase()}.webp`, height: 150 }] },
      { skyPosition: "center 100%", art: [
        { src: "/images/today/sparkles.webp", height: 82, top: "26%", right: 70 },
        { src: "/images/today/sparkles.webp", height: 50, top: "70%", right: 150, opacity: 0.85 },
      ] },
      { skyPosition: "center 85%", overlay: "linear-gradient(160deg, rgba(14,18,34,0) 35%, rgba(196,128,96,0.55) 100%)", art: [{ src: "/images/today/sun-ring.webp", height: 160, opacity: 0.92 }] },
      { skyPosition: "center 12%", overlay: "linear-gradient(120deg, rgba(40,30,110,0.25), rgba(70,50,140,0.55))", art: [{ src: "/images/today/crystal-ball.webp", height: 160 }] },
    ];
    return variants[quoteBackdropIndex(date ?? new Date(), variants.length)];
  }, [moonPhase, seasonSign, date]);

  return (
    <div aria-hidden="true" className="hidden lg:block absolute inset-0 pointer-events-none" style={{ background: "#0b0f1c" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/night-sky.webp" alt="" className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: variant.skyPosition }} />
      {variant.overlay && <div className="absolute inset-0" style={{ background: variant.overlay }} />}
      {variant.art.map((a, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={a.src}
          alt=""
          className="absolute object-contain"
          style={{
            // The quote shares its row with the calendar, so the art sits in
            // the top-right corner and the words run underneath it.
            height: Math.round(a.height * 0.8),
            width: "auto",
            maxWidth: 180,
            right: a.right != null ? Math.round(a.right * 0.6) : 36,
            top: `${30 + i * 70}px`,
            opacity: a.opacity ?? 1,
          }}
        />
      ))}
    </div>
  );
}
