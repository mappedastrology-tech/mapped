"use client";

/**
 * The parts of a reading as colored tiles, two to a row (chosen, Dec 26
 * 2026). Each has its picture and says its main point straight away. Where the
 * library says more, a tap opens the tile across the whole row; a laptop has
 * room for all of it, so nothing is folded there.
 */
import { useId, useState, type ReactNode } from "react";
import { splitGist } from "@/lib/gist";
import type { Tone } from "./PlacementPanels";

export type ArtName = "career" | "clarity" | "creativity" | "growth" | "heart" | "manifestation" | "peace" | "protection" | "release" | "rock" | "spirit" | "wealth" | "fire" | "earth" | "air" | "water";

export function Art({ name, size = 58 }: { name: ArtName; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/ritual icons/${name}.webp`} alt="" width={size} height={size} className="cs-art" style={{ width: size, height: size }} />;
}
export function SignArt({ sign, size = 92 }: { sign: string; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/today/sign-${sign.toLowerCase()}.webp`} alt="" width={size} height={size} className="cs-art" style={{ width: size, height: size }} />;
}

/** The twelve slices of the wheel, with the ones being talked about filled in. */
export function HouseRing({ lit, size = 58 }: { lit: number[]; size?: number }) {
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

/** A paragraph that leads with its main point and opens to the rest. `about` names it for a screen reader. */
export function FoldText({ text, about, min, max }: { text: string; about: string; min?: number; max?: number }) {
  const id = useId();
  const [on, setOn] = useState(false);
  const { gist, more } = splitGist(text, min, max);
  return (
    <div className="cs-fold" data-open={on || undefined}>
      <p className="text-[15.5px] leading-[1.55]">{gist}{more && <span id={id} className="cs-rest-of"> {more}</span>}</p>
      {more && <button type="button" aria-expanded={on} aria-controls={id} aria-label={`${about}: ${on ? "show less" : "read the rest"}`} onClick={() => setOn(!on)}>{on ? "Less" : "More"} <span aria-hidden="true" className="cs-l-turn">›</span></button>}
    </div>
  );
}

export interface TileItem { tone: Tone; art: ReactNode; title: string; text?: string | null }

export function Tiles({ items }: { items: TileItem[] }) {
  const id = useId();
  const [open, setOpen] = useState<string | null>(null);
  const full = items.filter((i) => i.text);
  if (!full.length) return null;
  return (
    <div className="cs-tiles" data-one={full.length === 1 || open != null || undefined}>
      {full.map((i) => {
        const { gist, more } = splitGist(i.text as string), on = open === i.title;
        return (
          <section key={i.title} className={`hd-${i.tone} hd-panel cs-tile`} data-open={on || undefined}>
            {i.art}
            <h4>{i.title}</h4>
            <p>{gist}{more && <span id={`${id}${i.title}`} className="cs-rest-of"> {more}</span>}</p>
            {more && (
              <button type="button" aria-expanded={on} aria-controls={`${id}${i.title}`} aria-label={`${i.title}: ${on ? "show less" : "read the rest"}`} onClick={() => setOpen(on ? null : i.title)}>
                {on ? "Less" : "More"} <span aria-hidden="true" className="cs-l-turn">›</span>
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}
