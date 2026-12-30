"use client";

import { useEffect, useRef, useState } from "react";
import { signIndex, sunHeight, wheelPoint } from "@/lib/learn/skyClock";

export const CASE_ART = "/images/learn/case";

export const SKY_SIGNS = [
  { name: "Aries", animal: "the Ram", art: "aries" },
  { name: "Taurus", animal: "the Bull", art: "taurus" },
  { name: "Gemini", animal: "the Twins", art: "gemini" },
  { name: "Cancer", animal: "the Crab", art: "cancer" },
  { name: "Leo", animal: "the Lion", art: "leo" },
  { name: "Virgo", animal: "the Maiden", art: "virgo" },
  { name: "Libra", animal: "the Scales", art: "libra" },
  { name: "Scorpio", animal: "the Scorpion", art: "scorpio" },
  { name: "Sagittarius", animal: "the Archer", art: "sagittarius" },
  { name: "Capricorn", animal: "the Sea-Goat", art: "capricorn" },
  { name: "Aquarius", animal: "the Water Bearer", art: "aquarius" },
  { name: "Pisces", animal: "the Fish", art: "pisces" },
];

const C = 170;

const STARS = Array.from({ length: 34 }, (_, i) => {
  const a = (((i * 137.5) % 180) * Math.PI) / 180;
  const r = 30 + ((i * 47) % 130);
  return { x: C + r * Math.cos(a), y: C - r * Math.sin(a), r: 0.7 + (i % 3) * 0.4 };
});

/** Turns toward a new degree the short way round, unless the person asked for less motion. */
export function useTurn(target: number): number {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    let diff = (((target - start) % 360) + 360) % 360;
    if (diff > 180) diff -= 360;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let began: number | null = null;
    let id = requestAnimationFrame(function step(now) {
      began ??= now;
      const t = still ? 1 : Math.min(1, (now - began) / 550);
      const at = start + diff * (1 - Math.pow(1 - t, 3));
      from.current = t === 1 ? target : at;
      setShown(from.current);
      if (t < 1) id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [target]);
  return shown;
}

/**
 * The sky as a birth chart draws it: east and the rising sign on the left, the
 * signs running counterclockwise, the ground across the middle.
 */
export default function SkyWheel({ rising, sun, label, highlight = true }: { rising: number; sun: number; label: string; highlight?: boolean }) {
  const at = useTurn(rising);
  const up = signIndex(at);
  const height = sunHeight(at, sun);
  const sky = height > 0.14 ? "#5f7fb0" : height > -0.14 ? "#8a5f6b" : "#22305c";
  const sunAt = wheelPoint(sun, at, 84, C);

  return (
    <svg viewBox="0 0 340 340" role="img" aria-label={label} className="block w-full h-auto">
      <circle cx={C} cy={C} r="166" fill="#3a2a1c" />
      <path d={`M4 ${C}A166 166 0 0 1 336 ${C}Z`} fill={sky} style={{ transition: "fill .5s ease" }} />
      <g fill="#EDE6D6" opacity={height > 0.14 ? 0 : height > -0.14 ? 0.4 : 1}>
        {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} />)}
      </g>
      <circle cx={C} cy={C} r="104" fill="none" stroke="#c9a961" strokeOpacity=".45" />
      {SKY_SIGNS.map((s, i) => {
        const mid = wheelPoint(i * 30 + 15, at, 134, C);
        const a = wheelPoint(i * 30, at, 104, C);
        const b = wheelPoint(i * 30, at, 164, C);
        const lit = highlight && i === up;
        return (
          <g key={s.art}>
            <path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="#c9a961" strokeOpacity=".35" />
            {lit && <circle cx={mid.x} cy={mid.y} r="27" fill="#c9a961" fillOpacity=".3" stroke="#e6cf8c" strokeWidth="2" />}
            <image href={`${CASE_ART}/${s.art}.webp`} x={mid.x - 24} y={mid.y - 24} width="48" height="48" opacity={i === up || mid.y < C + 2 ? 1 : 0.6} />
          </g>
        );
      })}
      <image href={`${CASE_ART}/sun.webp`} x={sunAt.x - 19} y={sunAt.y - 19} width="38" height="38" opacity={sunAt.y < C + 6 ? 1 : 0.65} />
      <path d={`M4 ${C}H336`} stroke="#e6cf8c" strokeWidth="2" />
      <circle cx="6" cy={C} r="6" fill="#e6cf8c" />
      <g fill="#EDE6D6" fontSize="14" textAnchor="middle" fontFamily="var(--font-body)">
        <text x={C} y={C - 10}>above ground</text>
        <text x={C} y={C + 20}>below ground</text>
      </g>
    </svg>
  );
}
