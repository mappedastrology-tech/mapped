"use client";

/**
 * The line art at the top of a person's page: their Sun sign's constellation
 * inside a circle. Two circles overlap for a comparison, the overlap stands
 * alone for the chart you make together, moons ride rings for today's sky,
 * and a dial runs from birthday to birthday.
 */
import type { ReactNode } from "react";
import { SIGN_KEYS, type SignKey } from "@/lib/astro/person/signs";
import type { Verdict } from "@/lib/astro/person/areas";

/** Right ascension in hours, declination in degrees, dot size. */
type Star = [ra: number, dec: number, size: number];
export const CONSTELLATIONS: Record<SignKey, { stars: Record<string, Star>; lines: string[] }> = {
  Ari: { stars: { a: [2.12, 23.46, 3.6], b: [1.911, 20.81, 2.6], g: [1.892, 19.29, 2], c: [2.833, 27.26, 2.2] }, lines: ["c a b g"] },
  Tau: { stars: { z: [5.627, 21.14, 2.4], b: [5.438, 28.61, 3], a: [4.599, 16.51, 3.8], t: [4.478, 15.87, 2], g: [4.33, 15.63, 2], d: [4.382, 17.54, 2], e: [4.477, 19.18, 2.2], l: [4.011, 12.49, 2], o: [3.414, 9.03, 2] }, lines: ["z a t g d e b", "g l o"] },
  Gem: { stars: { c: [7.577, 31.89, 3.2], p: [7.755, 28.03, 3.6], t: [7.185, 30.25, 1.9], e: [6.732, 25.13, 2.3], m: [6.383, 22.51, 2.3], h: [6.248, 22.51, 2], d: [7.335, 21.98, 2], z: [7.068, 20.57, 2.1], g: [6.629, 16.4, 2.8], l: [7.301, 16.54, 1.9] }, lines: ["c t e m h", "p d z g", "d l", "c p"] },
  Can: { stars: { a: [8.975, 11.86, 2.2], d: [8.745, 18.15, 2.4], g: [8.721, 21.47, 2], i: [8.778, 28.76, 2.2], b: [8.275, 9.19, 3.2] }, lines: ["i g d a", "d b"] },
  Leo: { stars: { r: [10.139, 11.97, 3.7], h: [10.122, 16.76, 2], g: [10.333, 19.84, 2.8], z: [10.278, 23.42, 2], m: [9.879, 26.01, 1.9], e: [9.764, 23.77, 2.2], d: [11.235, 20.52, 2.4], t: [11.237, 15.43, 2.1], b: [11.818, 14.57, 2.8] }, lines: ["r h g z m e", "g d b t r", "d t"] },
  Vir: { stars: { s: [13.42, -11.16, 3.7], g: [12.694, -1.45, 2.5], d: [12.927, 3.4, 2.2], e: [13.036, 10.96, 2.5], z: [13.578, -0.6, 2.2], h: [12.332, -0.67, 1.9], b: [11.845, 1.76, 2.1], t: [14.027, 1.54, 1.9], i: [14.267, -6, 1.9], q: [13.166, -5.54, 1.9], m: [14.718, -5.66, 1.9], n: [14.771, 1.89, 1.9] }, lines: ["b h g d e", "g q s z d", "z t n", "s i m"] },
  Lib: { stars: { a: [14.848, -16.04, 2.8], b: [15.283, -9.38, 3.4], g: [15.592, -14.79, 2.1], s: [15.068, -25.28, 2.4], u: [15.617, -28.14, 2], t: [15.644, -29.78, 2] }, lines: ["s a b g u t", "a g"] },
  Sco: { stars: { b: [16.091, -19.81, 2.3], d: [16.006, -22.62, 2.5], p: [15.981, -26.11, 2.2], s: [16.353, -25.59, 2], a: [16.49, -26.43, 3.9], t: [16.598, -28.22, 2.1], e: [16.836, -34.29, 2.4], m: [16.864, -38.05, 2.1], z: [16.91, -42.36, 2], h: [17.203, -43.24, 2], q: [17.622, -43, 2.6], i: [17.793, -40.13, 2], k: [17.708, -39.03, 2.2], l: [17.56, -37.1, 3] }, lines: ["b d p", "d s a t e m z h q i k l"] },
  Sag: { stars: { g: [18.097, -30.42, 2.2], d: [18.35, -29.83, 2.4], e: [18.403, -34.38, 3.4], l: [18.466, -25.42, 2.3], f: [18.761, -26.99, 2], s: [18.921, -26.3, 2.9], t: [19.116, -27.67, 2], z: [19.044, -29.88, 2.4], m: [18.229, -21.06, 1.9] }, lines: ["d g e d l f d", "f s t z f", "z e", "l m"] },
  Cap: { stars: { a: [20.301, -12.54, 2.4], b: [20.35, -14.78, 2.6], p: [20.768, -25.27, 1.9], w: [20.864, -26.92, 1.9], z: [21.444, -22.41, 2.1], d: [21.784, -16.13, 3.3], g: [21.668, -16.66, 2.1], i: [21.371, -16.83, 1.9], t: [21.099, -17.23, 1.9] }, lines: ["a b p w z d g i t b"] },
  Aqu: { stars: { e: [20.795, -9.5, 1.9], b: [21.526, -5.57, 3.3], a: [22.096, -0.32, 2.7], g: [22.361, -1.39, 2], z: [22.48, -0.02, 2.1], h: [22.589, -0.12, 1.9], q: [22.281, -7.78, 1.9], l: [22.877, -7.58, 2], t: [22.826, -13.59, 1.9], d: [22.911, -15.82, 2.4], i: [22.107, -13.87, 1.9] }, lines: ["e b a g z h", "a q l t d", "b i"] },
  Pis: { stars: { t: [1.194, 30.09, 1.9], u: [1.324, 27.26, 1.9], f: [1.229, 24.58, 1.9], h: [1.525, 15.35, 3.2], o: [1.757, 9.16, 2], a: [2.034, 2.76, 2.2], n: [1.69, 5.49, 1.9], e: [1.049, 7.89, 1.9], d: [0.811, 7.59, 1.9], w: [-0.012, 6.86, 2.2], i: [-0.334, 5.63, 2], q: [-0.534, 6.38, 1.9], g: [-0.714, 3.28, 2.3], k: [-0.551, 1.26, 1.9], l: [-0.299, 1.78, 1.9] }, lines: ["t u f h o a n e d w i q g k l i"] },
};

const GOLD = "#e9b39b", PALE = "#fbe9dc", LILAC = "#b9a5dc";
const W = 390, H = 224, CX = 195, CY = 112, R = 101;

/** The constellation, sized to sit inside a circle of radius `r` around (x, y). East is on the left, as in the sky. */
export function constellation(sign: string | null | undefined, x: number, y: number, r: number) {
  const c = CONSTELLATIONS[sign as SignKey];
  if (!c) return null;
  const mid = Object.values(c.stars).reduce((s, v) => s + v[1], 0) / Object.keys(c.stars).length;
  const flat = Object.entries(c.stars).map(([k, [ra, dec, size]]) => ({ k, x: -ra * 15 * Math.cos((mid * Math.PI) / 180), y: -dec, size }));
  const [xs, ys] = [flat.map((s) => s.x), flat.map((s) => s.y)];
  const [mx, my] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const k = r / Math.max(...flat.map((s) => Math.hypot(s.x - mx, s.y - my)));
  const at = Object.fromEntries(flat.map((s) => [s.k, { x: x + (s.x - mx) * k, y: y + (s.y - my) * k, size: s.size }]));
  return { at, lines: c.lines.map((l) => l.split(" ").map((s) => at[s])) };
}
const f = (n: number) => Math.round(n * 10) / 10;
function Stars({ sign, x, y, r }: { sign?: string | null; x: number; y: number; r: number }) {
  const c = constellation(sign, x, y, r);
  if (!c) return null;
  return (
    <>
      {c.lines.map((l, i) => <polyline key={i} points={l.map((p) => `${f(p.x)},${f(p.y)}`).join(" ")} fill="none" stroke={GOLD} strokeOpacity=".55" />)}
      {Object.entries(c.at).map(([k, p]) => <circle key={k} cx={f(p.x)} cy={f(p.y)} r={p.size} fill={PALE} />)}
    </>
  );
}
const Sky = ({ children }: { children: ReactNode }) => <svg viewBox={`0 0 ${W} ${H}`} className="pp-art" aria-hidden="true">{children}</svg>;
const lens = (x: number, y: number, half: number, h: number) => {
  const r = f((half * half + h * h) / (2 * half));
  return `M${x} ${f(y - h)}A${r} ${r} 0 0 1 ${x} ${f(y + h)}A${r} ${r} 0 0 1 ${x} ${f(y - h)}Z`;
};

export const OneArt = ({ sign, r = R, children }: { sign?: string | null; r?: number; children?: ReactNode }) => (
  <Sky>
    <circle cx={CX} cy={CY} r={r} fill={LILAC} fillOpacity=".1" stroke={GOLD} strokeWidth="1.2" />
    <Stars sign={sign} x={CX} y={CY} r={r * 0.7} />
    {children}
  </Sky>
);
/** The more you share, the more the circles overlap. */
export function PairArt({ you, them, score }: { you?: string | null; them?: string | null; score: number }) {
  const d = score >= 65 ? 148 : score >= 45 ? 166 : 182, [a, b] = [CX - d / 2, CX + d / 2];
  const shift = 10;
  return (
    <Sky>
      <circle cx={a} cy={CY} r={R} fill={GOLD} fillOpacity=".07" /><circle cx={b} cy={CY} r={R} fill={LILAC} fillOpacity=".1" />
      <path d={lens(CX, CY, R - d / 2, Math.sqrt(R * R - (d / 2) ** 2))} fill={GOLD} fillOpacity=".22" />
      <circle cx={a} cy={CY} r={R} fill="none" stroke={GOLD} strokeWidth="1.2" /><circle cx={b} cy={CY} r={R} fill="none" stroke={GOLD} strokeWidth="1.2" />
      <Stars sign={you} x={a - shift} y={CY} r={60} /><Stars sign={them} x={b + shift} y={CY} r={60} />
    </Sky>
  );
}
export const TogetherArt = () => (
  <Sky>
    <circle cx={121} cy={CY} r={R} fill="none" stroke={GOLD} strokeOpacity=".28" /><circle cx={269} cy={CY} r={R} fill="none" stroke={GOLD} strokeOpacity=".28" />
    <path d={lens(CX, CY, 62, 101)} fill={GOLD} fillOpacity=".16" stroke={GOLD} strokeWidth="1.4" />
    <path d={lens(CX, CY, 38, 62)} fill="none" stroke={GOLD} strokeOpacity=".5" />
    <circle cx={CX} cy={CY} r="4" fill={PALE} />
  </Sky>
);
const onRing = (r: number, deg: number) => [f(CX + r * Math.cos((deg * Math.PI) / 180)), f(CY - r * Math.sin((deg * Math.PI) / 180))];
export const OrbitArt = ({ sign }: { sign?: string | null }) => (
  <OneArt sign={sign} r={52}>
    <circle cx={CX} cy={CY} r="78" fill="none" stroke={GOLD} strokeOpacity=".4" /><circle cx={CX} cy={CY} r={R} fill="none" stroke={GOLD} strokeOpacity=".6" />
    {[[78, 215, 4.5], [R, 20, 6], [R, 142, 6]].map(([r, a, s]) => { const [x, y] = onRing(r, a); return <circle key={a} cx={x} cy={y} r={s} fill={GOLD} />; })}
  </OneArt>
);
/** `through` is how much of the birthday year has passed, 0 to 1. */
export function YearArt({ sign, through }: { sign?: string | null; through: number }) {
  const t = Math.min(0.999, Math.max(0, through)), [x, y] = onRing(R, 90 - t * 360);
  return (
    <OneArt sign={sign}>
      {Array.from({ length: 12 }, (_, i) => { const [a, b] = onRing(90, i * 30), [c, d] = onRing(R, i * 30); return <line key={i} x1={a} y1={b} x2={c} y2={d} stroke={GOLD} strokeOpacity=".7" />; })}
      {t > 0 && <path d={`M${CX} ${CY - R}A${R} ${R} 0 ${t > 0.5 ? 1 : 0} 1 ${x} ${y}`} fill="none" stroke={PALE} strokeWidth="3" />}
      <circle cx={x} cy={y} r="7" fill={PALE} />
    </OneArt>
  );
}

/** Two small circles: the more they overlap, the easier it is. */
export function Mark({ v }: { v: Verdict }) {
  const w = 40, r = 8.5, d = [7, 13, 19][v], y = d < 2 * r ? Math.sqrt(r * r - (d / 2) ** 2) : 0;
  return (
    <svg className="pp-mark" width={w} height="20" viewBox={`0 0 ${w} 20`} aria-hidden="true">
      {y > 0 && <path d={`M20 ${f(10 - y)}A${r} ${r} 0 0 1 20 ${f(10 + y)}A${r} ${r} 0 0 1 20 ${f(10 - y)}Z`} fill="currentColor" />}
      {[-1, 1].map((s) => <circle key={s} cx={20 + (s * d) / 2} cy="10" r={r} fill="none" stroke="currentColor" strokeWidth="1.3" />)}
    </svg>
  );
}
export const isSign = (s?: string | null): s is SignKey => SIGN_KEYS.includes(s as SignKey);
