"use client";

import Link from "next/link";
import { artZoom } from "@/lib/learn/lessonArt";
import { Icon } from "@/components/dolly/icons";

/** The pieces Learn's home, a course and the Library share. Colors come from the .dl and .ln tokens. */

export const UI = "var(--font-ui)";
export const SERIF = "var(--font-serif)";

/** A picture at an even visual size. Tarot cards keep their shape and a small shadow. */
export function Art({ src, size, className = "", style }: { src: string; size: number; className?: string; style?: React.CSSProperties }) {
  const card = src.includes("/tarot/");
  const zoom = artZoom(src);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src} alt="" aria-hidden="true" draggable={false} loading="lazy" className={`shrink-0 ${src.includes("/zodiac-") ? "ln-sign" : ""} ${className}`}
      style={card
        ? { height: size, width: "auto", borderRadius: Math.max(3, size * 0.06), boxShadow: "0 2px 7px rgba(0,0,0,.28)", ...style }
        : { width: size, height: size, objectFit: "contain", transform: zoom === 1 ? undefined : `scale(${zoom})`, ...style }}
    />
  );
}

/** The page's name in the middle, with an optional way back on the left. */
export function TitleBar({ title, back, backLabel = "Back" }: { title: string; back?: string; backLabel?: string }) {
  return (
    <div className="flex items-center justify-between" style={{ minHeight: 52, padding: "0 6px" }}>
      {back ? (
        <Link href={back} aria-label={backLabel} className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ color: "var(--dl-ink)" }}>
          <Icon name="back" />
        </Link>
      ) : <span className="w-11 shrink-0" />}
      <h1 className="text-center" style={{ fontFamily: "var(--font-heading)", fontWeight: 400, fontSize: 21, lineHeight: 1.15, letterSpacing: "0.07em", color: "var(--dl-ink)", margin: 0 }}>{title}</h1>
      <span className="w-11 shrink-0" />
    </div>
  );
}

export function SectionTitle({ children, side, id, style }: { children: React.ReactNode; side?: React.ReactNode; id?: string; style?: React.CSSProperties }) {
  return (
    <div className="flex items-baseline justify-between gap-3" style={{ margin: "20px 2px 8px", ...style }}>
      <h2 id={id} style={{ fontFamily: "var(--font-heading)", fontWeight: 400, fontSize: 14, letterSpacing: "0.09em", color: "var(--dl-acc)", margin: 0 }}>{children}</h2>
      {side && <span style={{ fontFamily: UI, fontSize: 12.5, fontWeight: 600, color: "var(--dl-acc)" }}>{side}</span>}
    </div>
  );
}

/** The soft lavender, peach and cream the topics take turns wearing. */
export const TONES = ["lav", "peach", "cream", "peach", "cream", "lav", "cream", "lav", "peach", "lav", "cream"] as const;
export type Tone = (typeof TONES)[number];
export const toneStyle = (t: Tone): React.CSSProperties => ({ background: `var(--ln-${t})`, color: "var(--ln-on)", boxShadow: "0 0 0 1px var(--ln-edge)" });

export function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} className="overflow-hidden" style={{ height: 6, borderRadius: 3, background: "var(--ln-track)" }}>
      <div style={{ height: "100%", borderRadius: 3, width: `${Math.min(1, Math.max(0, value)) * 100}%`, background: "var(--ln-path)" }} />
    </div>
  );
}
