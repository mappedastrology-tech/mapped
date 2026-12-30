"use client";

/**
 * The parts of a reading as colored tiles, each with its picture. A tile always
 * shows its whole text: someone who opened a reading wants to scroll through it,
 * not stop to tap for more (Dec 27 2026). So a phone gives each tile the full
 * width, and a laptop has room for two to a row.
 */
import type { ReactNode } from "react";
import type { Tone } from "./PlacementPanels";

export type ArtName = "career" | "clarity" | "creativity" | "growth" | "heart" | "manifestation" | "peace" | "protection" | "release" | "rock" | "spirit" | "wealth" | "fire" | "earth" | "air" | "water";

export function Art({ name, size = 50 }: { name: ArtName; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/ritual icons/${name}.webp`} alt="" width={size} height={size} className="cs-art" style={{ width: size, height: size }} />;
}
export function SignArt({ sign, size = 92 }: { sign: string; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/today/sign-${sign.toLowerCase()}.webp`} alt="" width={size} height={size} className="cs-art" style={{ width: size, height: size }} />;
}

/** The twelve slices of the wheel, with the ones being talked about filled in. */
export function HouseRing({ lit, size = 50 }: { lit: number[]; size?: number }) {
  const at = (r: number, deg: number) => { const a = (deg * Math.PI) / 180; return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 - r * Math.sin(a)).toFixed(1)}`; };
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ flex: "none", display: "block" }}>
      {Array.from({ length: 12 }, (_, i) => {
        const a = 180 + i * 30, b = a + 30;
        return <path key={i} d={`M${at(16, a)}L${at(47, a)}A47 47 0 0 0 ${at(47, b)}L${at(16, b)}A16 16 0 0 1 ${at(16, a)}Z`} fill={lit.includes(i + 1) ? "var(--hd-accent)" : "transparent"} fillOpacity={0.6} stroke="var(--hd-accent)" strokeWidth={1.3} />;
      })}
    </svg>
  );
}

export interface TileItem { tone: Tone; art: ReactNode; title: string; text?: string | null }

export function Tiles({ items }: { items: TileItem[] }) {
  const full = items.filter((i) => i.text);
  if (!full.length) return null;
  return (
    <div className="cs-tiles">
      {full.map((i) => (
        <section key={i.title} className={`hd-${i.tone} hd-panel cs-tile`}>
          {i.art}
          <h4>{i.title}</h4>
          <p>{i.text}</p>
        </section>
      ))}
    </div>
  );
}
