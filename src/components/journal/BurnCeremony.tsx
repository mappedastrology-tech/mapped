"use client";

/**
 * Burn mode's ceremony: the page they wrote actually burns.
 *
 * The old version blanked the words the instant "Burn" was tapped and showed
 * a stock candle for three seconds, so the thing being released was never on
 * screen while it went. Here the written page stays up, the person presses
 * and holds to light it (a deliberate act, not a stray tap), and a ragged
 * flame front climbs from the bottom edge: paper chars, glows at the edge,
 * opens into holes, and throws embers and a little smoke. Then the release
 * screen in JournalClient takes over.
 *
 * Nothing here is stored or sent anywhere. The text only exists in memory to
 * draw the page, and the caller clears it as soon as onBurnt fires.
 *
 * Works on all four platforms: plain canvas, no plugins. Phones that can
 * vibrate get a short buzz when the match catches (navigator.vibrate, which
 * iOS ignores quietly). Reduced motion gets a gentle fade instead of fire.
 * Keyboard users hold Space or Enter on the button, same as a long press.
 */

import { useCallback, useEffect, useRef, useState } from "react";

interface Props {
  text: string;
  title?: string;
  /** The page is gone; show the release screen and clear the text. */
  onBurnt: () => void;
  /** They let go before it caught, or tapped Keep writing. */
  onCancel: () => void;
}

const HOLD_MS = 1100;
const BURN_MS = 4600;
const PAPER = "#efe3c8";
const INK = "#2b2118";

/* ── a small, fast value-noise field (no dependency) ── */
function makeNoise(w: number, h: number, seed: number): Float32Array {
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = new Float32Array(w * h);
  // three octaves of bilinear value noise
  const octaves: [number, number][] = [[6, 0.55], [14, 0.3], [34, 0.15]];
  for (const [cells, amp] of octaves) {
    const gw = cells + 1;
    const gh = Math.ceil((cells * h) / w) + 1;
    const grid = new Float32Array(gw * gh);
    for (let i = 0; i < grid.length; i++) grid[i] = rnd();
    for (let y = 0; y < h; y++) {
      const gy = (y / h) * (gh - 1);
      const y0 = Math.floor(gy), fy = gy - y0, y1 = Math.min(y0 + 1, gh - 1);
      for (let x = 0; x < w; x++) {
        const gx = (x / w) * (gw - 1);
        const x0 = Math.floor(gx), fx = gx - x0, x1 = Math.min(x0 + 1, gw - 1);
        const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
        const a = grid[y0 * gw + x0], b = grid[y0 * gw + x1];
        const c = grid[y1 * gw + x0], d = grid[y1 * gw + x1];
        out[y * w + x] += amp * (a + (b - a) * sx + (c - a + (a - b + d - c) * sx) * sy);
      }
    }
  }
  return out;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  for (const para of text.split(/\n/)) {
    if (!para.trim()) { lines.push(""); continue; }
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxW && line) { lines.push(line); line = word; }
      else line = next;
    }
    lines.push(line);
  }
  return lines;
}

interface Ember { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number }
interface Smoke { x: number; y: number; vy: number; r: number; life: number; max: number }

export default function BurnCeremony({ text, title, onBurnt, onCancel }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"ready" | "holding" | "burning">("ready");
  const [hold, setHold] = useState(0);
  const holdStart = useRef<number | null>(null);
  const holdRaf = useRef<number | null>(null);
  const burnRaf = useRef<number | null>(null);
  const doneRef = useRef(false);
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  /* ── draw the written page once, at device resolution ── */
  const pageRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });

  const paintPage = useCallback(() => {
    const wrap = wrapRef.current, canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(wrap.clientWidth), h = Math.round(wrap.clientHeight);
    sizeRef.current = { w, h, dpr };
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;

    const page = document.createElement("canvas");
    page.width = w * dpr; page.height = h * dpr;
    const p = page.getContext("2d")!;
    p.scale(dpr, dpr);
    // paper with a faint warm vignette and fibres
    p.fillStyle = PAPER; p.fillRect(0, 0, w, h);
    const g = p.createRadialGradient(w / 2, h * 0.45, h * 0.2, w / 2, h / 2, h * 0.8);
    g.addColorStop(0, "rgba(255,250,235,0.35)"); g.addColorStop(1, "rgba(120,84,40,0.18)");
    p.fillStyle = g; p.fillRect(0, 0, w, h);
    p.globalAlpha = 0.05;
    for (let i = 0; i < 260; i++) {
      p.fillStyle = i % 2 ? "#7a5a34" : "#fff";
      p.fillRect(Math.random() * w, Math.random() * h, 1, Math.random() * 6 + 1);
    }
    p.globalAlpha = 1;
    // the words
    const pad = 26;
    let y = pad + 6;
    p.fillStyle = INK;
    if (title?.trim()) {
      p.font = `600 19px 'Bodoni Moda', Georgia, serif`;
      for (const l of wrapLines(p, title.trim(), w - pad * 2)) { p.fillText(l, pad, y + 16); y += 26; }
      y += 8;
    }
    p.font = `16px Georgia, 'Times New Roman', serif`;
    const lines = wrapLines(p, text.trim() || " ", w - pad * 2);
    for (const l of lines) {
      if (y > h - pad) break;
      p.fillText(l, pad, y + 16); y += 25;
    }
    pageRef.current = page;

    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(page, 0, 0);
  }, [text, title]);

  useEffect(() => {
    paintPage();
    const onResize = () => { if (phase !== "burning") paintPage(); };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [paintPage, phase]);

  /* ── the burn itself ── */
  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    // The text is no longer needed on this canvas either.
    const c = canvasRef.current;
    if (c) c.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    pageRef.current = null;
    onBurnt();
  }, [onBurnt]);

  const startBurn = useCallback(() => {
    setPhase("burning");
    try { navigator.vibrate?.(35); } catch { /* not supported */ }
    if (reduced) { window.setTimeout(finish, 1300); return; }

    const canvas = canvasRef.current, page = pageRef.current;
    if (!canvas || !page) { finish(); return; }
    const { w, h, dpr } = sizeRef.current;
    const ctx = canvas.getContext("2d")!;

    // Burn field at half resolution (smoothed when drawn): lower = burns
    // first. Bottom edge first, ragged by noise, with a slight lean so it
    // doesn't rise like a curtain.
    const fw = Math.max(60, Math.round(w / 2)), fh = Math.max(90, Math.round(h / 2));
    const noise = makeNoise(fw, fh, Math.floor(Math.random() * 1e9));
    const field = new Float32Array(fw * fh);
    const lean = Math.random() < 0.5 ? -0.12 : 0.12;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const fromBottom = 1 - y / fh;
      field[y * fw + x] = fromBottom * 0.72 + noise[y * fw + x] * 0.36 + (x / fw - 0.5) * lean;
    }
    const keep = document.createElement("canvas"); keep.width = fw; keep.height = fh;
    const tint = document.createElement("canvas"); tint.width = fw; tint.height = fh;
    const kctx = keep.getContext("2d")!, tctx = tint.getContext("2d")!;
    const kImg = kctx.createImageData(fw, fh), tImg = tctx.createImageData(fw, fh);

    const embers: Ember[] = [];
    const smoke: Smoke[] = [];
    const t0 = performance.now();
    let last = t0;

    const frame = (now: number) => {
      const dt = Math.min(48, now - last) / 1000; last = now;
      const k = Math.min(1, (now - t0) / BURN_MS);
      // ease in: slow catch, then it takes hold
      const eased = k < 0.3 ? (k * k) / 0.3 : k;
      const front = -0.08 + 1.36 * eased;
      const edge: number[] = [];

      for (let i = 0; i < field.length; i++) {
        const d = field[i] - front; // <0 burnt, small >0 = edge/char
        const o = i * 4;
        if (d < 0) { kImg.data[o + 3] = 0; tImg.data[o + 3] = 0; continue; }
        kImg.data[o] = kImg.data[o + 1] = kImg.data[o + 2] = 255; kImg.data[o + 3] = 255;
        if (d < 0.022) { // glowing edge: a hot thin core fading to deep orange
          const c = d / 0.022; // 0 at the burning lip, 1 at the char
          tImg.data[o] = 255 - c * 40; tImg.data[o + 1] = 205 - c * 130; tImg.data[o + 2] = 120 - c * 100; tImg.data[o + 3] = 255;
          if (edge.length < 600) edge.push(i);
        } else if (d < 0.09) { // char
          const a = 1 - (d - 0.025) / 0.065;
          tImg.data[o] = 38; tImg.data[o + 1] = 22; tImg.data[o + 2] = 12; tImg.data[o + 3] = Math.round(235 * a);
        } else if (d < 0.17) { // scorch: paper browning ahead of the flame
          const a = 1 - (d - 0.09) / 0.08;
          tImg.data[o] = 120; tImg.data[o + 1] = 70; tImg.data[o + 2] = 28; tImg.data[o + 3] = Math.round(90 * a);
        } else tImg.data[o + 3] = 0;
      }
      kctx.putImageData(kImg, 0, 0);
      tctx.putImageData(tImg, 0, 0);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(page, 0, 0);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(keep, 0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-atop";
      ctx.drawImage(tint, 0, 0, canvas.width, canvas.height);
      // soft glow along the edge
      ctx.globalCompositeOperation = "lighter";
      ctx.filter = "blur(8px)";
      ctx.globalAlpha = 0.4;
      ctx.drawImage(tint, 0, 0, canvas.width, canvas.height);
      ctx.filter = "none";
      ctx.globalAlpha = 1;

      // embers and smoke off the flame front
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sx = w / fw, sy = h / fh;
      for (let n = 0; n < 5 && edge.length; n++) {
        const i = edge[Math.floor(Math.random() * edge.length)];
        const ex = (i % fw) * sx, ey = Math.floor(i / fw) * sy;
        embers.push({ x: ex, y: ey, vx: (Math.random() - 0.5) * 22, vy: -(40 + Math.random() * 70), life: 0, max: 0.8 + Math.random() * 1.2, r: 0.8 + Math.random() * 1.8 });
        if (Math.random() < 0.2) smoke.push({ x: ex, y: ey, vy: -(18 + Math.random() * 20), r: 10 + Math.random() * 16, life: 0, max: 1.6 + Math.random() * 1.2 });
      }
      for (let i = smoke.length - 1; i >= 0; i--) {
        const s = smoke[i]; s.life += dt; s.y += s.vy * dt; s.r += 14 * dt;
        if (s.life > s.max) { smoke.splice(i, 1); continue; }
        const a = 0.12 * (1 - s.life / s.max);
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
        g.addColorStop(0, `rgba(150,140,130,${a})`); g.addColorStop(1, "rgba(150,140,130,0)");
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = "lighter";
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i]; e.life += dt;
        e.x += (e.vx + Math.sin((e.life + i) * 6) * 12) * dt; e.y += e.vy * dt;
        if (e.life > e.max) { embers.splice(i, 1); continue; }
        const a = 1 - e.life / e.max;
        ctx.fillStyle = `rgba(255,${150 + Math.round(80 * a)},70,${a})`;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (0.6 + a * 0.4), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";

      if (k < 1 || embers.length || smoke.length) {
        if (k >= 1 && now - t0 > BURN_MS + 1400) { finish(); return; }
        burnRaf.current = requestAnimationFrame(frame);
      } else finish();
    };
    burnRaf.current = requestAnimationFrame(frame);
  }, [finish, reduced]);

  useEffect(() => () => {
    if (holdRaf.current) cancelAnimationFrame(holdRaf.current);
    if (burnRaf.current) cancelAnimationFrame(burnRaf.current);
  }, []);

  /* ── press and hold to light ── */
  const beginHold = () => {
    if (phase === "burning") return;
    setPhase("holding");
    holdStart.current = performance.now();
    const tick = (now: number) => {
      if (holdStart.current === null) return;
      const v = Math.min(1, (now - holdStart.current) / HOLD_MS);
      setHold(v);
      if (v >= 1) { holdStart.current = null; startBurn(); return; }
      holdRaf.current = requestAnimationFrame(tick);
    };
    holdRaf.current = requestAnimationFrame(tick);
  };
  const endHold = () => {
    if (holdStart.current === null) return;
    holdStart.current = null;
    if (holdRaf.current) cancelAnimationFrame(holdRaf.current);
    setHold(0);
    setPhase("ready");
  };

  const burning = phase === "burning";
  const R = 30, C = 2 * Math.PI * R;

  return (
    <div className="jt-overlay fixed inset-0 z-[70] flex flex-col items-center" style={{ background: "#0a0705" }} role="dialog" aria-modal="true" aria-label="Burn this page">
      <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(90% 60% at 50% 60%, rgba(120,60,22,0.28), transparent 70%)" }} />

      <p className="relative mt-[max(env(safe-area-inset-top),18px)] pt-4 mb-3 text-[12px] uppercase font-semibold" style={{ letterSpacing: "0.14em", color: "#c99366", opacity: burning ? 0 : 1, transition: "opacity 0.4s" }}>
        Burn after writing
      </p>

      <div
        ref={wrapRef}
        className="relative w-[min(86vw,420px)] flex-1 max-h-[62vh] min-h-[280px]"
        style={reduced && burning ? { opacity: 0, transition: "opacity 1.2s ease-in" } : undefined}
      >
        <canvas ref={canvasRef} className="absolute inset-0 rounded-[3px]" style={{ boxShadow: burning ? "none" : "0 18px 40px -18px rgba(0,0,0,0.8)" }} aria-hidden />
        {/* Screen readers get the words as text until the page burns. */}
        <div className="sr-only">{burning ? "" : `${title ? title + ". " : ""}${text}`}</div>
      </div>

      <div className="relative flex flex-col items-center gap-3 pb-[max(env(safe-area-inset-bottom),24px)] pt-6" style={{ opacity: burning ? 0 : 1, transition: "opacity 0.4s", pointerEvents: burning ? "none" : "auto" }}>
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); beginHold(); }}
          onPointerUp={endHold}
          onPointerLeave={endHold}
          onPointerCancel={endHold}
          onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); beginHold(); } }}
          onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") endHold(); }}
          onContextMenu={(e) => e.preventDefault()}
          className="relative flex items-center justify-center rounded-full select-none touch-none"
          style={{ width: 78, height: 78, background: "radial-gradient(circle at 50% 40%, #c46733, #8f3a17)", boxShadow: `0 0 ${18 + hold * 40}px ${hold * 10}px rgba(232,112,52,${0.25 + hold * 0.5})` }}
          aria-label="Press and hold to burn this page"
        >
          <svg width={78} height={78} className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx={39} cy={39} r={R} fill="none" stroke="rgba(255,230,200,0.18)" strokeWidth={3} />
            <circle cx={39} cy={39} r={R} fill="none" stroke="#ffd6a3" strokeWidth={3} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - hold)} />
          </svg>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fdf1e6" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 2c1 3-1 4-1 6 0 1.6 1.1 2.6 1.1 4.2A3.1 3.1 0 0 1 9 15c0-1.4.6-2 .6-3.2C7.4 13 7 15.4 7 17a5 5 0 0 0 10 0c0-4.4-3.2-6-5-9-.7-1.2-.5-4 0-6z" />
          </svg>
        </button>
        <p className="m-0 text-[13px]" style={{ color: "#d8ceb6", fontFamily: "'Bodoni Moda', Georgia, serif", fontStyle: "italic" }}>
          {phase === "holding" ? "Keep holding…" : "Press and hold to burn it."}
        </p>
        <button type="button" onClick={onCancel} className="text-[12px] uppercase font-semibold py-2 px-4" style={{ letterSpacing: "0.1em", color: "#b78d63" }}>
          Keep writing
        </button>
      </div>
    </div>
  );
}
