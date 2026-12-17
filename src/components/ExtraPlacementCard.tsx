"use client";

/**
 * One expandable row on the chart page for a placement that has no
 * knowledge-base entry of its own: Descendant, IC, Part of Fortune, Vertex,
 * Ceres, Pallas, Juno and Vesta. Text lives in lib/astro/extraPointText.ts.
 */

import { SIGN_NAMES } from "@/components/ChartWheel";
import { SIGN_FULL } from "@/lib/knowledge";
import { degreeInSign } from "@/lib/astro/degrees";
import { EXTRA_POINT_TEXT, houseLine, type SignAbbr } from "@/lib/astro/extraPointText";

export type ExtraPointKey = keyof typeof EXTRA_POINT_TEXT;

const ORDINAL: Record<number, string> = {
  1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th", 6: "6th",
  7: "7th", 8: "8th", 9: "9th", 10: "10th", 11: "11th", 12: "12th",
};

function elementColor(sign: string): string {
  if (["Ari", "Leo", "Sag"].includes(sign)) return "text-terracotta";
  if (["Tau", "Vir", "Cap"].includes(sign)) return "text-sage";
  if (["Gem", "Lib", "Aqu"].includes(sign)) return "text-amber";
  return "text-lavender";
}

/** "18° · 10th House", or just "18°" when the house is unknown. */
export function degreeAndHouse(position: number, house?: number | string | null): string {
  const deg = `${degreeInSign(position)}°`;
  const n = typeof house === "number" ? house : house != null ? parseInt(String(house), 10) : NaN;
  return Number.isFinite(n) && ORDINAL[n] ? `${deg} · ${ORDINAL[n]} House` : deg;
}

export default function ExtraPlacementCard({
  pointKey, title, symbol, sign, position, house, retrograde, isOpen, onToggle,
}: {
  pointKey: ExtraPointKey;
  /** Row title, e.g. "Part of Fortune". */
  title: string;
  /** Glyph or abbreviation shown at the left of the row. */
  symbol: string;
  sign: string;
  position: number;
  house?: number | string | null;
  retrograde?: boolean;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const text = EXTRA_POINT_TEXT[pointKey];
  const color = elementColor(sign);
  const reading = text.bySign[sign as SignAbbr];
  const inHouse = houseLine(pointKey, house);
  return (
    <div className="placement-card transition-colors duration-200">
      <button
        onClick={(e) => {
          const opening = !isOpen;
          onToggle();
          if (opening) { const el = e.currentTarget; setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block: "start" }), 100); }
        }}
        className="flex items-center justify-between py-3 px-4 w-full text-left active:scale-[0.99] transition-all"
      >
        <div className="flex items-center gap-3">
          <span className={`text-lg ${color}`} style={{ fontFamily: "var(--font-heading)" }}>{symbol}</span>
          <span className="placement-card-text text-sm font-medium">{title}</span>
          {retrograde && <span className="placement-card-text-secondary text-[10px]">Rx</span>}
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <span className={`text-sm font-medium ${color}`}>{SIGN_NAMES[sign] || sign}</span>
            <span className="placement-card-text-secondary text-xs ml-2">{degreeAndHouse(position, house)}</span>
          </div>
          <svg aria-hidden="true" className={`w-4 h-4 placement-card-text-muted flex-shrink-0 transition-transform duration-200 ${isOpen ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </button>
      <div className={`overflow-hidden transition-all duration-300 ease-out ${isOpen ? "max-h-[5000px] opacity-100" : "max-h-0 opacity-0"}`}>
        <div className="px-4 pb-5 pt-1">
          <div className="h-px bg-lavender/15 mb-5" />
          <span className="block placement-card-text-secondary text-[10px] uppercase tracking-widest mb-1">{text.kicker}</span>
          <h3 className={`text-xl ${color} mb-3`} style={{ fontFamily: "var(--font-heading)" }}>
            {title} in {SIGN_FULL[sign] || sign}
          </h3>
          <p className="placement-card-text-secondary text-sm leading-relaxed mb-4">{text.whatItIs}</p>
          {reading && <p className="placement-card-text text-[15px] leading-relaxed mb-4">{reading}</p>}
          {inHouse && <p className="placement-card-text text-[15px] leading-relaxed">{inHouse}</p>}
        </div>
      </div>
    </div>
  );
}
