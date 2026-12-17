"use client";

/**
 * StarSky — the browsable night sky on the Connections page.
 *
 * The real sky: every star down to magnitude 5.2 and the constellation line
 * figures (d3-celestial data, see lib/skyData), with the people in your orbit
 * drawn as bright named stars in it. Two ways of placing them, picked by
 * Taylor on the swipe page:
 *
 * - "zodiac" (phones): one long strip of the zodiac that wraps round as you
 *   drag. Each person sits in the constellation of their sun sign, You in
 *   yours, and the sign buttons fly you to a sign.
 * - "mine" (laptops): your home, origin family and friends each form their
 *   own named constellation around You, among the real ones.
 *
 * Two sizes:
 * - "band" sits at the top of the Connections page. It only pans sideways
 *   (zodiac) or by mouse (mine), so a finger on it can still scroll the page,
 *   and a tap on a star opens that person straight away.
 * - "full" is the full-screen sky: drag, pinch or scroll to zoom, and a tap
 *   opens a card for the person first.
 *
 * Names and their relationship line are drawn at a fixed size on screen,
 * whatever the zoom, so they never shrink to unreadable the way the old map's
 * did.
 */

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { SkyCatalog } from "@/lib/skyData";
import type { LandingPerson } from "./ConnectionsLanding";

const COL: Record<string, string> = { circle: "#d9a191", origin: "#aab5d8", friend: "#93a5d6", you: "#e2c785", places: "#c9a961" };
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
/** The app's short sun codes (SIGN_FULL keys) to the constellation ids in the sky data. */
const CODE_CON: Record<string, string> = { Ari: "Ari", Tau: "Tau", Gem: "Gem", Can: "Cnc", Leo: "Leo", Vir: "Vir", Lib: "Lib", Sco: "Sco", Sag: "Sgr", Cap: "Cap", Aqu: "Aqr", Pis: "Psc" };
const CODE_SIGN: Record<string, string> = { Ari: "Aries", Tau: "Taurus", Gem: "Gemini", Can: "Cancer", Leo: "Leo", Vir: "Virgo", Lib: "Libra", Sco: "Scorpio", Sag: "Sagittarius", Cap: "Capricorn", Aqu: "Aquarius", Pis: "Pisces" };
const SIGN_CON: Record<string, string> = Object.fromEntries(Object.entries(CODE_CON).map(([code, con]) => [CODE_SIGN[code], con]));
const CON_SIGN: Record<string, string> = Object.fromEntries(Object.entries(SIGN_CON).map(([s, c]) => [c, s]));

const WIDE = "(min-width: 1024px)";
/** True on laptop-wide screens, which get "your own constellations"; phones get the zodiac sky. */
export function useWideScreen(): boolean {
  return useSyncExternalStore(
    (on) => { const mq = window.matchMedia(WIDE); mq.addEventListener("change", on); return () => mq.removeEventListener("change", on); },
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}

type Node = { id: string; name: string; rel: string; group: string; x: number; y: number };
type Shown = { node: Node; x: number; y: number };

export default function StarSky({
  mode,
  variant,
  people,
  userSun,
  onSelectPerson,
  onSelectSelf,
  onOpenPlaces,
}: {
  /** zodiac: people in their sun signs; mine: your groups spread across a wide sky (laptops); close: your groups stacked to fit a phone. */
  mode: "zodiac" | "mine" | "close";
  variant: "band" | "full";
  people: LandingPerson[];
  /** The user's sun as the app's short code ("Sco"), or null without a chart. */
  userSun: string | null;
  onSelectPerson: (id: string) => void;
  onSelectSelf: () => void;
  onOpenPlaces: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flyRef = useRef<((sign: string) => void) | null>(null);
  const [sheet, setSheet] = useState<Node | null>(null);
  const [touched, setTouched] = useState(false);
  // Latest callbacks, so the drawing effect does not restart when they change.
  const cb = useRef({ onSelectPerson, onSelectSelf, onOpenPlaces, setSheet, variant });
  useEffect(() => { cb.current = { onSelectPerson, onSelectSelf, onOpenPlaces, setSheet, variant }; });

  const peopleKey = people.map((p) => `${p.id}:${p.group}:${p.sun}:${p.name}:${p.relation}`).join("|") + `|${userSun}`;

  useEffect(() => {
    const wrap = wrapRef.current;
    const cv = canvasRef.current;
    if (!wrap || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let alive = true;
    let raf = 0;
    let sky: SkyCatalog | null = null;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0;
    const dpr = Math.max(1, Math.min(2.5, window.devicePixelRatio || 1));
    const view = { x: 0, y: 0, s: 1 };
    let worldW = 0, worldH = 0;
    let project: (ra: number, dec: number) => [number, number] = () => [0, 0];
    let nodes: Node[] = [];
    let groupLabels: { text: string; x: number; y: number; color: string; align?: CanvasTextAlign }[] = [];
    let threads: { from: Node; to: Node; color: string; bend?: number }[] = [];
    let chains: { ids: Node[]; color: string; loop: boolean }[] = [];
    let shown: Shown[] = [];
    const t0 = performance.now();

    const setup = (cat: SkyCatalog) => {
      sky = cat;
      const conById = Object.fromEntries(cat.cons.map((c) => [c.id, c]));
      const you: Node = { id: "you", name: "You", rel: userSun ? `${CODE_SIGN[userSun] ?? ""} sun` : "Your chart", group: "you", x: 0, y: 0 };
      const places: Node = { id: "places", name: "Your places", rel: "Where your chart lands", group: "places", x: 0, y: 0 };

      if (mode === "zodiac") {
        const k = 9;
        worldW = 360 * k; worldH = 110 * k;
        project = (ra, dec) => [((((180 - ra) % 360) + 360) % 360) * k, (55 - dec) * k];
        // Everyone in their sun sign; anyone without a chart sits beside You.
        const bySign: Record<string, Node[]> = {};
        const add = (n: Node, code: string | null) => {
          const key = code && CODE_CON[code] ? code : userSun && CODE_CON[userSun] ? userSun : "Sco";
          (bySign[key] = bySign[key] || []).push(n);
        };
        add(you, userSun);
        people.forEach((p) => add({ id: p.id, name: p.name, rel: p.relation, group: p.group, x: 0, y: 0 }, p.sun));
        Object.entries(bySign).forEach(([code, arr]) => {
          const c = conById[CODE_CON[code]].c;
          const perRow = 3;
          arr.forEach((n, i) => {
            const row = Math.floor(i / perRow);
            const inRow = Math.min(perRow, arr.length - row * perRow);
            const col = i % perRow;
            const [x, y] = project(c[0] - (col - (inRow - 1) / 2) * 9, c[1] - 6 - row * 8);
            n.x = x; n.y = y;
          });
          nodes.push(...arr);
        });
        // Your places sits just left of You, so it stays in view on a short band.
        places.x = you.x - 100; places.y = you.y + 10;
        nodes.push(places);
      } else {
        const k = 7;
        worldW = 2520; worldH = 1700;
        project = (ra, dec) => [((((180 - ra) % 360) + 360) % 360) * k, (100 - dec) * k * 0.9 + 40];
        const cx = worldW / 2, cy = 820;
        you.x = cx; you.y = cy;
        nodes.push(you);
        const groups: Record<string, LandingPerson[]> = { circle: [], origin: [], friend: [] };
        people.forEach((p) => (groups[p.group] || groups.friend).push(p));
        if (mode === "close") {
          // Phones: home above you, then family, then friends, stacked so everyone fits one screen with big names.
          groups.circle.forEach((p, i) => {
            const n = { id: p.id, name: p.name, rel: p.relation, group: p.group, x: cx + (i - (groups.circle.length - 1) / 2) * 110, y: cy - 100 } as Node;
            nodes.push(n);
            threads.push({ from: you, to: n, color: COL.circle });
          });
          let top = cy + 110;
          let widest = -1;
          const stack = (arr: LandingPerson[], label: string, color: string) => {
            if (!arr.length) return;
            const n = arr.length;
            const rx = n === 1 ? 0 : Math.min(150, 70 + n * 10), ry = n === 1 ? 0 : Math.min(110, 24 + n * 8);
            const gy = top + ry;
            const made = arr.map((p, i) => {
              const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
              return { id: p.id, name: p.name, rel: p.relation, group: p.group, x: cx + Math.cos(a) * rx, y: gy + Math.sin(a) * ry } as Node;
            });
            nodes.push(...made);
            if (n > 1) chains.push({ ids: made, color, loop: n > 2 });
            // A group further down gets its own line that curves round the groups above it, so it reads as joined to you.
            threads.push({ from: you, to: made[0], color, bend: widest < 0 ? undefined : Math.max(120, widest + 80) });
            groupLabels.push({ text: label, x: cx - Math.max(rx, 70) - 4, y: gy - ry + 4, color, align: "left" });
            widest = Math.max(widest, rx);
            top = gy + ry + 95;
          };
          stack(groups.origin, "Family", COL.origin);
          stack(groups.friend, "Friends", COL.friend);
          places.x = cx + 110; places.y = cy - 40;
          nodes.push(places);
          threads.push({ from: you, to: places, color: COL.places });
          return;
        }
        // Each group: members round an ellipse, joined in a loop, so the lines never cross.
        const ring = (arr: LandingPerson[], gx: number, gy: number, label: string, color: string) => {
          if (!arr.length) return;
          const n = arr.length;
          const rx = n === 1 ? 0 : Math.min(260, 95 + n * 16), ry = n === 1 ? 0 : Math.min(210, 80 + n * 13);
          const made = arr.map((p, i) => {
            const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
            return { id: p.id, name: p.name, rel: p.relation, group: p.group, x: gx + Math.cos(a) * rx, y: gy + Math.sin(a) * ry } as Node;
          });
          nodes.push(...made);
          if (n > 1) chains.push({ ids: made, color, loop: n > 2 });
          // Thread from You to the nearest member.
          const near = made.reduce((b, m) => (Math.hypot(m.x - cx, m.y - cy) < Math.hypot(b.x - cx, b.y - cy) ? m : b), made[0]);
          threads.push({ from: you, to: near, color });
          groupLabels.push({ text: label, x: gx, y: gy - ry - 70, color });
        };
        const home = groups.circle;
        const homeLabel = home.length && home.every((p) => p.relation.toLowerCase() === "partner") ? "Your partner" : "Your home";
        if (home.length) {
          const made = home.map((p, i) => ({ id: p.id, name: p.name, rel: p.relation, group: p.group, x: cx + (i - (home.length - 1) / 2) * 130, y: cy - 240 }) as Node);
          nodes.push(...made);
          if (made.length > 1) chains.push({ ids: made, color: COL.circle, loop: false });
          threads.push({ from: you, to: made[Math.floor((made.length - 1) / 2)], color: COL.circle });
          groupLabels.push({ text: homeLabel, x: cx, y: cy - 310, color: COL.circle });
        }
        ring(groups.origin, cx - 330, cy + 60, "Origin family", COL.origin);
        ring(groups.friend, cx + 330, cy + 60, "Friends", COL.friend);
        places.x = cx; places.y = cy + 270;
        nodes.push(places);
        threads.push({ from: you, to: places, color: COL.places });
      }
    };

    const size = () => {
      const r = wrap.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
    };

    const centreOnYou = () => {
      const you = nodes.find((n) => n.id === "you");
      if (!you) return;
      if (mode === "close") {
        // Fit the stack from your home down to your friends, with room for the title above.
        const topY = Math.min(...nodes.map((n) => n.y)), botY = Math.max(...nodes.map((n) => n.y)) + 50;
        view.s = variant === "band" ? 0.72 : Math.max(0.6, Math.min(1, (H - 130) / (botY - topY)));
        view.x = you.x - W / 2 / view.s;
        view.y = variant === "band" ? you.y - (H * 0.5) / view.s : topY - 110 / view.s;
        return;
      }
      if (mode === "mine") {
        // Hold everyone on screen: the groups span about 1100 by 800 world pixels.
        view.s = Math.max(0.45, Math.min(1, W / 1100, H / 820));
      } else {
        view.s = variant === "band" ? 0.85 : 1;
      }
      view.x = you.x - W / 2 / view.s;
      view.y = you.y - (variant === "band" ? H * 0.58 : H / 2) / view.s;
    };

    const toScreen = (x: number, y: number): [number, number] => {
      let sx = (x - view.x) * view.s;
      if (mode === "zodiac") { const ww = worldW * view.s; sx = ((sx % ww) + ww) % ww; if (sx > W + 200) sx -= ww; }
      return [sx, (y - view.y) * view.s];
    };

    const clamp = () => {
      // Room past the edges, so You can sit mid-screen on a tall phone.
      const pad = Math.max(80, (H / view.s) * 0.35);
      if (mode === "zodiac") view.y = Math.max(-pad, Math.min(worldH - H / view.s + pad, view.y));
      else {
        view.x = Math.max(-pad, Math.min(worldW - W / view.s + pad, view.x));
        view.y = Math.max(-pad, Math.min(worldH - H / view.s + pad, view.y));
      }
    };

    const draw = (now: number) => {
      if (!alive) return;
      raf = requestAnimationFrame(draw);
      if (!sky || !W) return;
      const t = reduce ? 0 : (now - t0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const starScale = Math.min(1.4, Math.max(0.7, view.s));

      // Stars
      ctx.fillStyle = "#f6efdc";
      for (let i = 0; i < sky.stars.length; i++) {
        const st = sky.stars[i];
        const [wx, wy] = project(st[0], st[1]);
        const [x, y] = toScreen(wx, wy);
        if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
        const r = Math.max(0.5, 2.4 - st[2] * 0.36) * starScale;
        ctx.globalAlpha = Math.min(1, 1.25 - st[2] * 0.17) * (0.75 + 0.25 * Math.sin(t * 1.7 + i));
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Constellation figures (zodiac ones in brass on the zodiac sky)
      for (const c of sky.cons) {
        const strong = mode === "zodiac" && !!CON_SIGN[c.id];
        ctx.strokeStyle = strong ? "rgba(226,199,133,.6)" : mode === "close" ? "rgba(232,223,196,.1)" : "rgba(232,223,196,.16)";
        ctx.lineWidth = strong ? 1.4 : 1;
        for (const seg of c.l) {
          ctx.beginPath();
          let last: [number, number] | null = null;
          for (let i = 0; i < seg.length; i++) {
            const [wx, wy] = project(seg[i][0], seg[i][1]);
            const [x, y] = toScreen(wx, wy);
            if (!last || Math.abs(x - last[0]) > W) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            last = [x, y];
          }
          ctx.stroke();
        }
      }

      // The ecliptic, the Sun's path through the zodiac
      if (mode === "zodiac") {
        ctx.setLineDash([4, 6]); ctx.strokeStyle = "rgba(226,199,133,.28)"; ctx.lineWidth = 1; ctx.beginPath();
        let last: [number, number] | null = null;
        for (let ra = -180; ra <= 180; ra += 2) {
          const dec = (Math.atan(Math.sin((((ra + 360) % 360) * Math.PI) / 180) * Math.tan((23.44 * Math.PI) / 180)) * 180) / Math.PI;
          const [wx, wy] = project(ra, dec); const [x, y] = toScreen(wx, wy);
          if (!last || Math.abs(x - last[0]) > W) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          last = [x, y];
        }
        ctx.stroke(); ctx.setLineDash([]);
      }

      // Constellation names
      ctx.textAlign = "center";
      for (const c of sky.cons) {
        const sign = mode === "zodiac" ? CON_SIGN[c.id] : undefined;
        const [wx, wy] = project(c.c[0], c.c[1]);
        const [x, y] = toScreen(wx, wy);
        if (x < -90 || x > W + 90 || y < -60 || y > H + 60) continue;
        if (sign) {
          ctx.font = 'italic 24px "Instrument Serif", Georgia, serif';
          ctx.fillStyle = "rgba(226,199,133,.95)";
          ctx.shadowColor = "rgba(0,0,0,.9)"; ctx.shadowBlur = 8;
          ctx.fillText(sign, x, y - 52);
          ctx.shadowBlur = 0;
        } else if (mode === "mine" || (mode === "zodiac" && view.s > 0.8)) {
          ctx.font = '600 10px "DM Sans", sans-serif';
          ctx.fillStyle = "rgba(232,223,196,.42)";
          ctx.fillText(c.name.toUpperCase(), x, y);
        }
      }

      // Your own constellations
      const line = (a: Node, b: Node) => { const [x1, y1] = toScreen(a.x, a.y); const [x2, y2] = toScreen(b.x, b.y); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); };
      ctx.lineWidth = 1.4;
      for (const th of threads) {
        ctx.setLineDash([4, 5]); ctx.globalAlpha = th.bend ? 0.85 : 0.55; ctx.strokeStyle = th.color; ctx.lineWidth = th.bend ? 1.8 : 1.4;
        ctx.beginPath();
        if (th.bend) {
          const [x1, y1] = toScreen(th.from.x, th.from.y), [x2, y2] = toScreen(th.to.x, th.to.y);
          const b = th.bend * view.s;
          ctx.moveTo(x1, y1);
          ctx.bezierCurveTo(x1 + b, y1 + 50 * view.s, x2 + b * 1.15, y2 - 80 * view.s, x2, y2);
        } else line(th.from, th.to);
        ctx.stroke();
      }
      ctx.setLineDash([]); ctx.lineWidth = 1.4;
      for (const ch of chains) {
        ctx.globalAlpha = 0.55; ctx.strokeStyle = ch.color; ctx.beginPath();
        for (let i = 0; i < ch.ids.length - 1; i++) line(ch.ids[i], ch.ids[i + 1]);
        if (ch.loop) line(ch.ids[ch.ids.length - 1], ch.ids[0]);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const g of groupLabels) {
        const [x, y] = toScreen(g.x, g.y);
        ctx.font = 'italic 26px "Instrument Serif", Georgia, serif';
        ctx.fillStyle = g.color; ctx.shadowColor = "rgba(0,0,0,.9)"; ctx.shadowBlur = 10;
        ctx.textAlign = g.align ?? "center";
        ctx.fillText(g.text, x, y); ctx.shadowBlur = 0;
      }
      ctx.textAlign = "center";

      // People
      shown = [];
      for (const n of nodes) {
        const [x, y] = toScreen(n.x, n.y);
        if (x < -70 || x > W + 70 || y < -70 || y > H + 70) continue;
        const col = COL[n.group] || COL.friend;
        const big = n.id === "you";
        const r = big ? 9 : n.id === "places" ? 5.5 : 6.5;
        const halo = r * 4.2 * (1 + 0.12 * Math.sin(t * 2 + x * 0.01));
        const g = ctx.createRadialGradient(x, y, 0, x, y, halo);
        g.addColorStop(0, col); g.addColorStop(0.25, col + "aa"); g.addColorStop(1, col + "00");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, halo, 0, 7); ctx.fill();
        ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(255,250,240,.7)"; ctx.lineWidth = 1; ctx.beginPath();
        ctx.moveTo(x - r * 2.2, y); ctx.lineTo(x + r * 2.2, y); ctx.moveTo(x, y - r * 2.2); ctx.lineTo(x, y + r * 2.2); ctx.stroke();
        ctx.shadowColor = "rgba(0,0,0,.95)"; ctx.shadowBlur = 6;
        ctx.font = `600 ${big ? 15 : 14}px "DM Sans", sans-serif`; ctx.fillStyle = "#f6efdc";
        ctx.fillText(n.name, x, y + r + 20);
        ctx.font = '500 11.5px "DM Sans", sans-serif'; ctx.fillStyle = "#d4c7ae";
        ctx.fillText(n.rel, x, y + r + 35);
        ctx.shadowBlur = 0;
        shown.push({ node: n, x, y });
      }
    };

    // Gestures
    const pts = new Map<number, { x: number; y: number }>();
    let drag: { x: number; y: number; vx: number; vy: number } | null = null;
    let pinch: { d: number; s: number } | null = null;
    let moved = 0;
    const full = variant === "full";
    const MIN = 0.45, MAX = 2.4;

    const down = (e: PointerEvent) => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      setTouched(true);
      // On a phone's band only the zodiac pans; otherwise a finger just taps, and the page scrolls.
      if (!full && e.pointerType === "touch" && mode !== "zodiac") { drag = null; return; }
      if (full && pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: view.s }; drag = null;
      } else {
        drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
      }
    };
    const move = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      const prev = pts.get(e.pointerId)!;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved += Math.abs(e.clientX - prev.x) + Math.abs(e.clientY - prev.y);
      if (pinch && pts.size >= 2) {
        const [a, b] = [...pts.values()];
        const s1 = Math.max(MIN, Math.min(MAX, (pinch.s * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d));
        view.x += W / 2 / view.s - W / 2 / s1; view.y += H / 2 / view.s - H / 2 / s1; view.s = s1; clamp();
      } else if (drag) {
        view.x = drag.vx - (e.clientX - drag.x) / view.s;
        // On the band a finger only moves the sky sideways, so the page can still scroll.
        if (full || e.pointerType !== "touch") view.y = drag.vy - (e.clientY - drag.y) / view.s;
        clamp();
      }
    };
    const up = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      const tap = moved < 10 && pts.size === 1;
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (!pts.size) drag = null;
      if (!tap) return;
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      let best: Shown | null = null, bd = 34;
      for (const s of shown) { const d = Math.hypot(s.x - x, s.y + 10 - y); if (d < bd) { bd = d; best = s; } }
      if (!best) return;
      const n = best.node;
      if (cb.current.variant === "full" && n.id !== "places") { cb.current.setSheet(n); return; }
      if (n.id === "you") cb.current.onSelectSelf();
      else if (n.id === "places") cb.current.onOpenPlaces();
      else cb.current.onSelectPerson(n.id);
    };
    const wheel = (e: WheelEvent) => {
      if (!full) return; // the band never zooms, so the page scrolls under the mouse
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const s1 = Math.max(MIN, Math.min(MAX, view.s * Math.exp(-e.deltaY * 0.0015)));
      view.x += px / view.s - px / s1; view.y += py / view.s - py / s1; view.s = s1; clamp();
    };

    // Fly to a sign (zodiac buttons)
    flyRef.current = (sign: string) => {
      if (!sky || mode !== "zodiac") return;
      const con = sky.cons.find((c) => c.id === SIGN_CON[sign]);
      if (!con) return;
      const [wx, wy] = project(con.c[0], con.c[1]);
      const start = { ...view };
      let tx = wx - W / 2 / view.s;
      while (tx - start.x > worldW / 2) tx -= worldW;
      while (tx - start.x < -worldW / 2) tx += worldW;
      const ty = Math.max(-80, Math.min(worldH - H / view.s + 80, wy - H / 2 / view.s));
      const t1 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t1) / (reduce ? 1 : 650)), ease = 1 - Math.pow(1 - k, 3);
        view.x = start.x + (tx - start.x) * ease; view.y = start.y + (ty - start.y) * ease;
        if (k < 1 && alive) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    cv.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", wheel, { passive: false });
    const ro = new ResizeObserver(() => { size(); clamp(); });
    ro.observe(wrap);
    size();

    import("@/lib/skyData").then((mod) => {
      if (!alive) return;
      setup(mod.default);
      centreOnYou();
      clamp();
    });
    raf = requestAnimationFrame(draw);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      cv.removeEventListener("wheel", wheel);
      flyRef.current = null;
    };
    // peopleKey stands for people and userSun.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, variant, peopleKey]);

  const full = variant === "full";
  const sheetLine = sheet
    ? sheet.id === "you" ? sheet.rel : `${sheet.rel}${(() => { const p = people.find((x) => x.id === sheet.id); return p?.sun && CODE_SIGN[p.sun] ? ` · ${CODE_SIGN[p.sun]} sun` : ""; })()}`
    : "";

  return (
    <div ref={wrapRef} className="absolute inset-0" style={{ overflow: "hidden" }}>
      <canvas
        ref={canvasRef}
        aria-label={mode === "zodiac" ? "The zodiac sky with the people in your orbit in their sun signs" : "Your constellations: your home, family and friends among the stars"}
        role="img"
        style={{ position: "absolute", inset: 0, cursor: "grab", touchAction: full ? "none" : "pan-y" }}
      />

      {!touched && !(mode === "close" && !full) && (
        <div aria-hidden="true" style={{ position: "absolute", left: full ? "50%" : 14, transform: full ? "translateX(-50%)" : "none", bottom: full ? (mode === "zodiac" ? "calc(env(safe-area-inset-bottom, 0px) + 72px)" : "calc(env(safe-area-inset-bottom, 0px) + 22px)") : 14, padding: "7px 13px", borderRadius: 999, background: "rgba(20,26,42,.7)", border: "1px solid rgba(232,223,196,.14)", fontFamily: "var(--font-ui)", fontSize: 12.5, color: "#d4c7ae", whiteSpace: "nowrap", pointerEvents: "none", zIndex: 2 }}>
          {full ? (mode === "zodiac" ? "Drag to travel the zodiac · pinch to zoom" : mode === "close" ? "Tap a star to see how you fit" : "Drag to browse the sky · scroll to zoom") : mode === "zodiac" ? "Drag sideways to travel the zodiac" : mode === "close" ? "Tap a star to see how you fit" : "Drag to browse the sky"}
        </div>
      )}

      {full && mode === "zodiac" && (
        <div className="no-scrollbar" style={{ position: "absolute", left: 0, right: 0, bottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)", display: "flex", gap: 7, overflowX: "auto", padding: "0 14px", zIndex: 3 }}>
          {SIGNS.map((s) => (
            <button key={s} onClick={() => flyRef.current?.(s)} style={{ flex: "0 0 auto", height: 44, padding: "0 15px", borderRadius: 999, border: "1px solid rgba(226,199,133,.35)", background: "rgba(14,18,32,.8)", color: "#f0e6d2", fontFamily: "var(--font-ui)", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>{s}</button>
          ))}
        </div>
      )}

      {full && sheet && (
        <div role="dialog" aria-label={sheet.name} style={{ position: "absolute", left: 12, right: 12, bottom: "calc(env(safe-area-inset-bottom, 0px) + 14px)", zIndex: 5, display: "flex", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, background: "rgba(16,18,30,.97)", border: "1px solid rgba(226,199,133,.3)", boxShadow: "0 16px 40px rgba(0,0,0,.6)", maxWidth: 520, marginInline: "auto" }}>
          <span aria-hidden="true" style={{ width: 46, height: 46, borderRadius: 999, flex: "0 0 auto", display: "grid", placeItems: "center", border: `1.5px solid ${COL[sheet.group] || COL.friend}`, color: COL[sheet.group] || COL.friend, fontFamily: "var(--font-ui)", fontWeight: 600, fontSize: 18, boxShadow: `0 0 18px -2px ${COL[sheet.group] || COL.friend}` }}>
            {sheet.id === "you" ? "☉\uFE0E" : sheet.name.charAt(0).toUpperCase()}
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontFamily: "var(--font-ui)", fontSize: 17, fontWeight: 600, color: "#f6efdc" }}>{sheet.name}</span>
            <span style={{ display: "block", fontFamily: "var(--font-ui)", fontSize: 13, color: "#c9bda5", marginTop: 2 }}>{sheetLine}</span>
          </span>
          <button
            onClick={() => { const n = sheet; setSheet(null); if (n.id === "you") onSelectSelf(); else onSelectPerson(n.id); }}
            style={{ height: 44, padding: "0 14px", borderRadius: 999, border: "none", background: "#c9a961", color: "#21170d", fontFamily: "var(--font-ui)", fontSize: 13.5, fontWeight: 700, whiteSpace: "nowrap", cursor: "pointer" }}
          >
            {sheet.id === "you" ? "Your transits ›" : "How you two fit ›"}
          </button>
          <button onClick={() => setSheet(null)} aria-label="Close" style={{ position: "absolute", right: 4, top: 0, width: 32, height: 32, background: "none", border: "none", color: "#8f846f", fontSize: 20, cursor: "pointer" }}>×</button>
        </div>
      )}
    </div>
  );
}
