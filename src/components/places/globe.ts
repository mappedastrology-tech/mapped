/**
 * The Places globe: an old star chart in a brass ring that you can turn.
 *
 * One canvas, no libraries. The painting is a flat map of the world (one for
 * day, one for night) wrapped onto the globe pixel by pixel; the stars, the
 * lines, the city names and the twinkle are drawn over it. The ring stays still.
 *
 * It holds no React and knows no astrology: StarGlobe.tsx hands it the lines.
 */
import { COAST_STARS, LAND_STARS, STAR_LINKS } from "@/lib/astro/places/stars";

export interface GlobeLine { key: string; label: string; points: [number, number][]; color: string; near: { name: string; lat: number; lng: number }[] }
export interface GlobePin { label: string; lat: number; lng: number }
export interface GlobeState { theme: "light" | "dark"; lit: GlobeLine[]; focus: string | null; others: GlobeLine[]; pins: GlobePin[] }
export interface Globe { set(s: GlobeState): void; turnTo(lat: number, lng: number): void; nudge(dLat: number, dLng: number): void; zoom(by: number): void; destroy(): void }

type XYZ = [number, number, number];
type Box = [number, number, number, number];
const RAD = Math.PI / 180;
const ART = "/images/places/";
/** Where the globe sits in ring.webp: its center and its radius, in the picture's own pixels. */
const RING = { center: 548.2, radius: 386.8 };
const LOOK = {
  light: { line: "#6a3018", star: "#4a2110", halo: "#fbf0d8", text: "#3a1c12", glint: "#a06a00", tip: "#c08a1e", grid: 0.3, veil: 0.24, base: 0.62, lift: 0.4 },
  dark: { line: "#e3c27a", star: "#fff0c4", halo: "#0b0d1c", text: "#fff6ea", glint: "#fff0c4", tip: "#fff6dc", grid: 0.24, veil: 0.34, base: 0.6, lift: 0.6 },
};
const wrap = (d: number) => ((((d + 540) % 360) + 360) % 360) - 180;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Every half degree, so a glint can sit anywhere along a line. */
function fine(points: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  points.forEach(([lat, lng], i) => {
    if (i) {
      const [a, o] = points[i - 1], turn = wrap(lng - o), n = Math.max(1, Math.round(Math.abs(lat - a) / 0.5));
      for (let k = 1; k < n; k++) out.push([a + ((lat - a) * k) / n, wrap(o + (turn * k) / n)]);
    }
    out.push([lat, lng]);
  });
  return out;
}

const pictures = new Map<string, Promise<HTMLImageElement>>();
function picture(file: string): Promise<HTMLImageElement> {
  let p = pictures.get(file);
  if (!p) {
    p = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(file)); i.src = ART + file; });
    p.catch(() => pictures.delete(file));
    pictures.set(file, p);
  }
  return p;
}
const newCanvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

export function createGlobe(cv: HTMLCanvasElement, on: { pick: (key: string) => void; ready: () => void; failed: () => void }): Globe {
  const c = cv.getContext("2d")!;
  let state: GlobeState = { theme: "dark", lit: [], focus: null, others: [], pins: [] };
  let paint: { data: Uint8ClampedArray; w: number; h: number; theme: string } | null = null, wanted = "";
  let ring: HTMLImageElement | null = null, coast: number[][] | null = null, coastAsked = false;
  let lat0 = 30, lng0 = -30, scale = 1, moving = false, sweep = 1, flight = 0, gone = false;
  let frame = 0, twinkle = 0, until = 0, last = 0, rough = 420;
  let small: HTMLCanvasElement | null = null, pixels: ImageData | null = null, still: HTMLCanvasElement | null = null;
  /** Lines as they were last drawn, in CSS pixels, for finding the one under a tap. */
  let targets: { key: string; at: [number, number][]; first: boolean }[] = [];
  let glints: { x: number; y: number; size: number; phase: number; color: string; alpha: number }[] = [], shimmer: XYZ[] = [], S = 1;
  const paths = new WeakMap<object, [number, number][]>();
  const pathOf = (l: GlobeLine) => { let p = paths.get(l.points); if (!p) paths.set(l.points, (p = fine(l.points))); return p; };
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ─── The painting ─── */
  async function load() {
    const theme = state.theme, big = (cv.clientWidth || 360) > 480;
    if (wanted === theme) return;
    wanted = theme;
    try {
      const [map, brass] = await Promise.all([picture(theme === "light" ? "globe-day.webp" : "globe-night.webp"), picture("ring.webp")]);
      if (gone || wanted !== theme) return;
      const w = big ? 3072 : 2048, h = w / 2, t = newCanvas(w, h), x = t.getContext("2d", { willReadFrequently: true })!;
      x.drawImage(map, 0, 0, w, h);
      paint = { data: x.getImageData(0, 0, w, h).data, w, h, theme };
      ring = brass;
      on.ready(); redraw();
    } catch { if (!gone) { wanted = ""; on.failed(); } }
  }
  async function loadCoast() {
    if (coastAsked) return;
    coastAsked = true;
    try { coast = (await (await fetch(`${ART}coast.json`)).json()) as number[][]; redraw(); } catch { coastAsked = false; }
  }

  /* ─── Drawing ─── */
  function draw() {
    const css = cv.clientWidth;
    if (!paint || !ring || !css) return;
    const started = performance.now();
    const N = Math.round(css * Math.min(2, window.devicePixelRatio || 1));
    if (cv.width !== N) { cv.width = N; cv.height = N; }
    S = N / css;
    const look = LOOK[state.theme], night = state.theme === "dark", CX = N / 2, CY = N * 0.535, R0 = N * 0.39, R = R0 * scale;
    const sa = Math.sin(lat0 * RAD), ca = Math.cos(lat0 * RAD);

    const q = moving ? Math.min(N, rough) : Math.min(N, 900);
    if (!small || !pixels || small.width !== q) { small = newCanvas(q, q); pixels = small.getContext("2d")!.createImageData(q, q); }
    const o = pixels.data, { data: t, w: W, h: H } = paint, Rq = (q / 2) * scale, half = q / 2;
    for (let y = 0, p = 0; y < q; y++) {
      const Y = (half - y - 0.5) / Rq;
      for (let x = 0; x < q; x++, p += 4) {
        const X = (x + 0.5 - half) / Rq, rr = X * X + Y * Y;
        if (rr >= 1) { o[p + 3] = 0; continue; }
        const Z = Math.sqrt(1 - rr), a = Math.asin(Z * sa + Y * ca), l = lng0 * RAD + Math.atan2(X, Z * ca - Y * sa);
        let u = (l / (2 * Math.PI) + 0.5) * W; u = ((u % W) + W) % W;
        const v = Math.min(H - 1.01, Math.max(0, (0.5 - a / Math.PI) * H));
        const light = look.base + look.lift * Math.min(1, Math.max(0, -X * 0.42 + Y * 0.5 + Z * 0.76) * 1.25);
        const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0, x1 = (x0 + 1) % W;
        const i0 = (y0 * W + x0) * 4, i1 = (y0 * W + x1) * 4, i2 = i0 + W * 4, i3 = i1 + W * 4;
        const w0 = (1 - fx) * (1 - fy) * light, w1 = fx * (1 - fy) * light, w2 = (1 - fx) * fy * light, w3 = fx * fy * light;
        o[p] = t[i0] * w0 + t[i1] * w1 + t[i2] * w2 + t[i3] * w3;
        o[p + 1] = t[i0 + 1] * w0 + t[i1 + 1] * w1 + t[i2 + 1] * w2 + t[i3 + 1] * w3;
        o[p + 2] = t[i0 + 2] * w0 + t[i1 + 2] * w1 + t[i2 + 2] * w2 + t[i3 + 2] * w3;
        o[p + 3] = Math.min(255, (1 - Math.sqrt(rr)) * Rq * 255);
      }
    }
    small.getContext("2d")!.putImageData(pixels, 0, 0);
    c.clearRect(0, 0, N, N);
    if (night) {
      const g = c.createRadialGradient(CX, CY, R0 * 1.08, CX, CY, R0 * 1.19);
      g.addColorStop(0, "rgba(201,169,97,.34)"); g.addColorStop(1, "rgba(201,169,97,0)");
      c.fillStyle = g; c.fillRect(0, 0, N, N);
    }
    c.save();
    c.beginPath(); c.arc(CX, CY, R0 * 1.005, 0, 7); c.clip();
    c.imageSmoothingEnabled = true;
    c.drawImage(small, CX - R0, CY - R0, 2 * R0, 2 * R0);

    const at = (lat: number, lng: number): XYZ => {
      const k = Math.cos(lat * RAD), x = k * Math.sin((lng - lng0) * RAD), z = k * Math.cos((lng - lng0) * RAD), s = Math.sin(lat * RAD);
      return [CX + R * x, CY - R * (ca * s - sa * z), sa * s + ca * z];
    };
    const seen = (p: XYZ) => p[2] > 0.1 && Math.hypot(p[0] - CX, p[1] - CY) < R0 * 0.985;
    const trace = (pts: Iterable<[number, number]>) => { let pen = false; for (const [a, b] of pts) { const p = at(a, b); if (p[2] > 0.01) { if (pen) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); pen = true; } else pen = false; } };
    c.lineCap = c.lineJoin = "round";

    c.beginPath();
    for (let a = -75; a < 90; a += 15) trace(Array.from({ length: 61 }, (_, i): [number, number] => [a, i * 6 - 180]));
    for (let b = -180; b < 180; b += 15) trace(Array.from({ length: 31 }, (_, i): [number, number] => [i * 6 - 90, b]));
    c.strokeStyle = look.line; c.globalAlpha = look.grid; c.lineWidth = 0.8 * S; c.stroke();
    if (scale > 1.6 && coast && !moving) {
      // The painting softens up close, so the coast is inked over it.
      c.beginPath();
      for (const flat of coast) trace(Array.from({ length: flat.length / 2 }, (_, i): [number, number] => [flat[i * 2], flat[i * 2 + 1]]));
      c.globalAlpha = 0.75; c.lineWidth = 1.2 * S; c.stroke();
    }
    const inner = LAND_STARS.map(([a, b]) => at(a, b));
    c.beginPath();
    for (const [i, j] of STAR_LINKS) if (inner[i][2] > 0.1 && inner[j][2] > 0.1) { c.moveTo(inner[i][0], inner[i][1]); c.lineTo(inner[j][0], inner[j][1]); }
    c.globalAlpha = 0.75; c.lineWidth = S; c.stroke(); c.globalAlpha = 1;
    c.fillStyle = look.star;
    const star = (x: number, y: number, size: number) => { c.beginPath(); for (let i = 0; i < 8; i++) { const d = i % 2 ? size * 0.26 : size, a = (i * Math.PI) / 4; c.lineTo(x + d * Math.sin(a), y - d * Math.cos(a)); } c.fill(); };
    LAND_STARS.forEach(([, , size], i) => { if (inner[i][2] > 0.1) star(inner[i][0], inner[i][1], size * S); });
    for (const [a, b, size] of COAST_STARS) {
      const p = at(a, b);
      if (p[2] < 0.08) continue;
      if (size > 3) star(p[0], p[1], size * S); else { c.beginPath(); c.arc(p[0], p[1], size * S, 0, 7); c.fill(); }
    }

    const { lit, others, focus } = state;
    if (lit.length) { c.globalAlpha = look.veil; c.fillStyle = look.halo; c.fillRect(0, 0, N, N); c.globalAlpha = 1; }
    const stroke = (l: GlobeLine, width: number, color: string, alpha: number, part = 1) => {
      const pts = pathOf(l);
      c.beginPath(); trace(part < 1 ? pts.slice(0, Math.ceil(pts.length * part)) : pts);
      c.globalAlpha = alpha; c.lineWidth = width * S; c.strokeStyle = color; c.stroke(); c.globalAlpha = 1;
    };
    for (const l of others) { stroke(l, 5, look.halo, 0.7); stroke(l, 2.2, l.color, 0.8); }
    const order = [...lit].sort((a, b) => Number(a.key === focus) - Number(b.key === focus));
    for (const l of order) {
      const f = l.key === focus, part = f ? sweep : 1;
      stroke(l, f ? 22 : 14, l.color, night ? 0.2 : 0.1, part); stroke(l, f ? 16 : 12, l.color, night ? 0.28 : 0.14, part);
      stroke(l, f ? 11 : 9, look.halo, 1, part); stroke(l, f ? 6.4 : 4.6, l.color, 1, part);
    }
    c.restore();
    const k = R0 / RING.radius;
    c.drawImage(ring, CX - RING.center * k, CY - RING.center * k, ring.width * k, ring.height * k);

    /* Names. A name only shows where it fits, and a dot never shows without its name. */
    const taken: Box[] = [];
    const inRing = (b: Box) => [[0, 1], [2, 1], [0, 3], [2, 3]].every(([i, j]) => Math.hypot(b[i] - CX, b[j] - CY) < R0 * 1.02);
    const clash = (b: Box) => !inRing(b) || taken.some((z) => b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1]);
    const font = (size: number, weight = 600) => { c.font = `${weight} ${size * S}px "DM Sans", system-ui, sans-serif`; };
    c.textBaseline = "middle"; c.lineJoin = "round";
    const place = (name: string, lat: number, lng: number, pin: boolean) => {
      const p = at(lat, lng);
      if (!seen(p)) return;
      const w = c.measureText(name).width, r = 7 * S, dot: Box = [p[0] - r, p[1] - r, p[0] + r, p[1] + r];
      if (clash(dot)) return;
      for (const dx of [11 * S, -11 * S - w]) {
        const b: Box = [p[0] + dx, p[1] - 9 * S, p[0] + dx + w, p[1] + 9 * S];
        if (clash(b)) continue;
        c.beginPath();
        if (pin) { c.moveTo(p[0], p[1] - 7 * S); c.lineTo(p[0] + 6 * S, p[1]); c.lineTo(p[0], p[1] + 7 * S); c.lineTo(p[0] - 6 * S, p[1]); c.closePath(); } else c.arc(p[0], p[1], 4.5 * S, 0, 7);
        c.fillStyle = pin ? look.tip : look.text; c.strokeStyle = look.halo; c.lineWidth = 3 * S; c.stroke(); c.fill();
        c.fillStyle = look.text; c.lineWidth = 4 * S; c.strokeText(name, b[0], p[1]); c.fillText(name, b[0], p[1]);
        taken.push(dot, b);
        return;
      }
    };
    const shown = new Set<string>();
    font(13.5);
    for (const l of [...order].reverse()) for (const n of l.near.slice(0, scale > 1.6 ? 8 : 3)) if (!shown.has(n.name)) { shown.add(n.name); place(n.name, n.lat, n.lng, false); }
    font(12.5);
    for (const p of state.pins) place(p.label, p.lat, p.lng, true);
    if (sweep === 1) for (const l of [...order].reverse()) {
      font(15);
      const w = c.measureText(l.label).width + 26 * S, h = 16 * S, vis = pathOf(l).map(([a, b]) => at(a, b)).filter(seen);
      for (const part of [0.3, 0.2, 0.42, 0.12, 0.55, 0.66, 0.78]) {
        const p = vis[(vis.length * part) | 0];
        if (!p) break;
        const b: Box = [p[0] - w / 2, p[1] - h, p[0] + w / 2, p[1] + h];
        if (clash(b)) continue;
        taken.push(b);
        c.beginPath(); c.arc(b[0] + h, p[1], h, Math.PI / 2, Math.PI * 1.5); c.arc(b[2] - h, p[1], h, -Math.PI / 2, Math.PI / 2); c.closePath();
        c.fillStyle = l.color; c.strokeStyle = look.halo; c.lineWidth = 2.5 * S; c.fill(); c.stroke();
        c.fillStyle = look.halo; c.fillText(l.label, b[0] + 13 * S, p[1] + 0.5 * S);
        break;
      }
    }

    targets = [...order.map((l) => ({ l, first: true })), ...others.map((l) => ({ l, first: false }))]
      .map(({ l, first }) => ({ key: l.key, first, at: pathOf(l).filter((_, i) => i % 4 === 0).map(([a, b]) => at(a, b)).filter((p) => p[2] > 0.05).map((p): [number, number] => [p[0] / S, p[1] / S]) }));

    /* Where the light catches: on the map's own stars, and along the lit lines. */
    const clear = (x: number, y: number) => !taken.some((b) => x > b[0] - 7 * S && x < b[2] + 7 * S && y > b[1] - 7 * S && y < b[3] + 7 * S);
    glints = []; shimmer = [];
    LAND_STARS.forEach(([, , size], i) => { const p = inner[i]; if (i % 2 === 0 && seen(p) && clear(p[0], p[1])) glints.push({ x: p[0], y: p[1], size: size * 1.9 * S, phase: i * 1.7, color: look.star, alpha: 0.75 }); });
    order.forEach((l, n) => {
      const f = l.key === focus, pts = pathOf(l), vis = pts.slice(0, f ? Math.ceil(pts.length * sweep) : pts.length).map(([a, b]) => at(a, b)).filter(seen);
      let gap = 0, m = 0;
      for (let i = 1; i < vis.length; i++) {
        const a = vis[i], b = vis[i - 1], dx = a[0] - b[0], dy = a[1] - b[1], len = Math.hypot(dx, dy) || 1;
        gap += len;
        if (gap < (f ? 10 : 24) * S) continue;
        gap = 0; m++;
        const off = [0, 15, -12, 0, 20, -19, 11][m % 7] * S * (f ? 1 : 0.8), x = a[0] - (dy / len) * off, y = a[1] + (dx / len) * off;
        if (clear(x, y)) glints.push({ x, y, size: (off ? [7, 11, 5, 9, 4][m % 5] : 9.5) * S * (f ? 1 : 0.75), phase: m * 2.4 + n, color: off ? (m % 2 ? look.glint : l.color) : "#fffaf0", alpha: 1 });
      }
      if (!f) return;
      shimmer = vis.filter((p) => clear(p[0], p[1]));
      if (sweep < 1 && vis.length) { const e = vis[vis.length - 1]; glints.push({ x: e[0], y: e[1], size: 20 * S, phase: 0, color: look.tip, alpha: 2 }); }
    });

    if (!moving) {
      if (!still || still.width !== N) still = newCanvas(N, N);
      const x = still.getContext("2d")!; x.clearRect(0, 0, N, N); x.drawImage(cv, 0, 0);
    } else {
      // A slower phone turns a coarser globe, and it sharpens when it stops.
      const took = performance.now() - started;
      if (took > 26 && rough > 240) rough = Math.round(rough * 0.85);
    }
    shine(performance.now());
    if (!calm()) { until = performance.now() + 20000; if (!twinkle) twinkle = requestAnimationFrame(tick); }
  }

  function shine(now: number) {
    const live = !calm();
    if (live && shimmer.length > 8) {
      const end = Math.floor((((now / 2600) % 1.25) * shimmer.length));
      c.lineCap = "round"; c.strokeStyle = "#fffaf0";
      for (let j = 0; j < 3; j++) {
        const from = Math.max(0, end - (24 - j * 8)), to = Math.min(shimmer.length - 1, end);
        if (to - from < 2) break;
        c.beginPath();
        for (let i = from; i <= to; i++) {
          const p = shimmer[i], b = shimmer[i - 1];
          if (i > from && Math.hypot(p[0] - b[0], p[1] - b[1]) < 24 * S) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]);
        }
        c.globalAlpha = 0.3; c.lineWidth = (3 + j) * S * 0.8; c.stroke();
      }
    }
    for (const g of glints) {
      const k = g.alpha > 1 ? 1 : live ? Math.max(0.3, 0.5 + 0.5 * Math.sin(now / 430 + g.phase)) : 0.6 + 0.4 * Math.sin(g.phase), size = g.size * (0.45 + 0.55 * k);
      c.globalAlpha = Math.min(1, k * 1.15) * Math.min(1, g.alpha); c.fillStyle = g.color;
      c.beginPath();
      for (let i = 0; i < 8; i++) { const d = i % 2 ? size * 0.17 : i % 4 ? size * 0.72 : size, a = (i * Math.PI) / 4; c.lineTo(g.x + d * Math.sin(a), g.y - d * Math.cos(a)); }
      c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  }
  /** The twinkle rests 20 seconds after the last touch, so an open page doesn't use up a battery. */
  function tick(now: number) {
    twinkle = 0;
    if (gone) return;
    if (!moving && still && now - last > 32) { last = now; c.clearRect(0, 0, cv.width, cv.height); c.drawImage(still, 0, 0); shine(now); }
    if (now < until) twinkle = requestAnimationFrame(tick);
  }
  function redraw() { if (!frame && !gone) frame = requestAnimationFrame(() => { frame = 0; draw(); }); }

  function turnTo(lat: number, lng: number) {
    const toLat = clamp(lat - 8, -40, 45), id = ++flight;
    if (calm() || !paint) { lat0 = toLat; lng0 = lng; sweep = 1; moving = false; return redraw(); }
    const fromLat = lat0, fromLng = lng0, turn = wrap(lng - lng0), start = performance.now();
    moving = true;
    const step = (now: number) => {
      if (id !== flight || gone) return;
      const x = clamp((now - start) / 700, 0, 1), e = x * x * (3 - 2 * x);
      lat0 = fromLat + (toLat - fromLat) * e; lng0 = wrap(fromLng + turn * e); sweep = x >= 1 ? 1 : 0.08 + 0.92 * e;
      if (x >= 1) moving = false;
      draw();
      if (x < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function zoom(by: number) { scale = clamp(scale * by, 1, 4); if (scale > 1.6) loadCoast(); redraw(); }
  function halt() { flight++; sweep = 1; moving = false; }

  /* ─── Touch and mouse ─── */
  const fingers = new Map<number, [number, number]>();
  let moved = 0, spread = 0;
  const down = (e: PointerEvent) => {
    halt();
    try { cv.setPointerCapture(e.pointerId); } catch { /* a finger that has already lifted */ }
    fingers.set(e.pointerId, [e.clientX, e.clientY]); moved = fingers.size > 1 ? 99 : 0; spread = 0;
  };
  const move = (e: PointerEvent) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f[0], dy = e.clientY - f[1];
    f[0] = e.clientX; f[1] = e.clientY;
    if (fingers.size > 1) {
      const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (spread) zoom(d / spread);
      spread = d; moved = 99;
      return;
    }
    moved += Math.hypot(dx, dy);
    if (moved < 5) return;
    moving = true;
    const per = 1 / (cv.clientWidth * 0.39 * scale) / RAD;
    lng0 = wrap(lng0 - (dx * per) / Math.max(0.35, Math.cos(lat0 * RAD))); lat0 = clamp(lat0 + dy * per, -85, 85);
    redraw();
  };
  const up = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return;
    moving = false;
    if (e.type === "pointerup" && moved < 5) {
      const box = cv.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
      let key: string | null = null, best = 16;
      for (const t of targets) for (let i = 1; i < t.at.length; i++) {
        const [ax, ay] = t.at[i - 1], [bx, by] = t.at[i], len = (bx - ax) ** 2 + (by - ay) ** 2;
        if (len > 9000) continue;
        const s = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (len || 1), 0, 1), d = Math.hypot(x - ax - s * (bx - ax), y - ay - s * (by - ay));
        if (d < best) { best = d; key = t.key; }
      }
      if (key) on.pick(key);
    }
    redraw();
  };
  const wheel = (e: WheelEvent) => { if (!e.ctrlKey) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.01)); };
  cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move);
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", wheel, { passive: false });
  const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(redraw);
  sized?.observe(cv);

  return {
    set(s) { state = s; if (paint?.theme !== s.theme) load(); redraw(); },
    turnTo, zoom,
    nudge(dLat, dLng) { halt(); lat0 = clamp(lat0 + dLat, -85, 85); lng0 = wrap(lng0 + dLng); redraw(); },
    destroy() {
      gone = true; flight++;
      cancelAnimationFrame(frame); cancelAnimationFrame(twinkle); sized?.disconnect();
      cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up); cv.removeEventListener("wheel", wheel);
    },
  };
}
