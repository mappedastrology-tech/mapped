/**
 * Where everything goes on the birth chart wheel.
 *
 * One place decides direction: the Ascendant is at the left and degrees run
 * counterclockwise, so houses 1 to 6 sit in the lower half and the Midheaven
 * near the top. An older wheel subtracted here and drew every chart upside down.
 */

export const SIGN_ORDER = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"] as const;

export interface WheelBody { name: string; absPosition: number; retrograde?: boolean }
export interface WheelCusp { number: number; absPosition: number }

export const mod360 = (d: number) => ((d % 360) + 360) % 360;
/** Degrees from a to b, going the way the zodiac runs. */
export const spanDeg = (a: number, b: number) => mod360(b - a);
/** Signed shortest turn from a to b, -180 to 180. */
export const turnDeg = (a: number, b: number) => mod360(b - a + 180) - 180;
export const signKeyOf = (d: number) => SIGN_ORDER[Math.floor(mod360(d) / 30)];

export type Point = [number, number];
const n2 = (n: number) => Math.round(n * 100) / 100;

/** Maps a zodiac degree and a radius to a point. `zero` is the degree drawn at `base` (180 = left, 90 = top). */
export function polar(cx: number, cy: number, zero: number, base = 180) {
  return (deg: number, r: number): Point => {
    const a = ((base + (deg - zero)) * Math.PI) / 180;
    return [n2(cx + r * Math.cos(a)), n2(cy - r * Math.sin(a))];
  };
}

/** A ring segment from degree a to degree b between two radii. */
export function sectorPath(xy: ReturnType<typeof polar>, a: number, b: number, outer: number, inner: number): string {
  const s = spanDeg(a, b) || 360;
  const large = s > 180 ? 1 : 0;
  const p = xy(a, outer), q = xy(a + s, outer), m = xy(a + s, inner), k = xy(a, inner);
  return `M${p}A${outer} ${outer} 0 ${large} 0 ${q}L${m}A${inner} ${inner} 0 ${large} 1 ${k}Z`;
}

/** An arc to set words on. It runs the other way on the lower half, so words never read upside down. */
export function wordArc(xy: ReturnType<typeof polar>, cy: number, mid: number, r: number, size: number): string {
  const low = xy(mid, r)[1] > cy + 2;
  const rr = n2(low ? r + size * 0.36 : r - size * 0.36);
  const half = Math.min(80, 12000 / r);
  const [a, b] = low ? [xy(mid - half, rr), xy(mid + half, rr)] : [xy(mid + half, rr), xy(mid - half, rr)];
  return `M${a}A${rr} ${rr} 0 0 ${low ? 0 : 1} ${b}`;
}

export interface Slice { key: string; start: number; end: number; house: number | null }

/** The twelve slices: houses when the birth time is known, signs when it isn't. */
export function slicesOf(houses: WheelCusp[]): Slice[] {
  if (houses.length === 12) {
    return houses.map((h, i) => ({ key: `h${h.number}`, start: h.absPosition, end: houses[(i + 1) % 12].absPosition, house: h.number }));
  }
  return SIGN_ORDER.map((s, i) => ({ key: s, start: i * 30, end: mod360((i + 1) * 30), house: null }));
}

export function sliceIndexOf(slices: Slice[], deg: number): number {
  const i = slices.findIndex((s) => spanDeg(s.start, deg) < spanDeg(s.start, s.end));
  return i < 0 ? 0 : i;
}

/** Middle of the slice, or of the bigger piece when `line` (the rising line) cuts through it. */
export function openMiddle(start: number, end: number, line: number | null): number {
  const w = spanDeg(start, end);
  const cut = line == null ? w : spanDeg(start, line);
  if (cut <= 0 || cut >= w) return start + w / 2;
  return cut > w / 2 ? start + cut / 2 : start + (cut + w) / 2;
}

/** Pushes crowded bodies apart until each has `gap` degrees, keeping their order around the wheel. */
export function spreadBodies<T extends WheelBody>(bodies: T[], gap: number): (T & { at: number })[] {
  const a = bodies.map((b) => ({ ...b, at: b.absPosition })).sort((x, y) => x.at - y.at);
  if (a.length < 2) return a;
  const need = Math.min(gap, 360 / a.length);
  for (let round = 0; round < 800; round++) {
    let moved = false;
    for (let i = 0; i < a.length; i++) {
      const p = a[i], q = a[(i + 1) % a.length];
      const wrap = i === a.length - 1 ? 360 : 0;
      const short = need - (q.at + wrap - p.at);
      if (short > 0.01) { p.at -= short / 2; q.at += short / 2; moved = true; }
    }
    if (!moved) break;
  }
  return a;
}

export interface Packed { index: number; at: number; r: number; size: number }

/**
 * Fits circles inside one slice, in zodiac order, rows from the outside in.
 * They get smaller until they all fit, so nothing spills into the next slice.
 */
export function packSlice(start: number, end: number, count: number, opts = { outer: 142, inner: 68, max: 36, min: 9 }): Packed[] {
  const w = spanDeg(start, end), mid = start + w / 2;
  if (!count) return [];
  for (let size = opts.max; ; size -= 0.5) {
    const out: Packed[] = [];
    let left = count;
    for (let r = opts.outer - size / 2; left > 0 && r - size / 2 >= opts.inner; r -= size + 0.5) {
      // Room across the slice at the row's narrower, inner edge.
      const room = 2 * (r - size / 2) * Math.tan((Math.min(w, 150) / 2) * (Math.PI / 180)) - 2;
      const fits = Math.min(left, Math.floor((room + 1.5) / (size + 1.5)));
      if (fits < 1) break;
      const step = (((size + 1.5) / r) * 180) / Math.PI;
      for (let k = 0; k < fits; k++) out.push({ index: count - left + k, at: mid + (k - (fits - 1) / 2) * step, r, size });
      left -= fits;
    }
    if (left === 0 || size <= opts.min) return out;
  }
}
