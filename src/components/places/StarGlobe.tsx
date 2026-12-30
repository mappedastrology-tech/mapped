"use client";

import { useEffect, useRef, useState } from "react";
import { createGlobe, type Globe, type GlobeLine, type GlobePin } from "./globe";

/** The globe with its zoom buttons. `goTo` turns it: a new object each time, so the same place can be asked for twice. */
export default function StarGlobe({ theme, lit, focus, others, pins, goTo, onPick }: {
  theme: "light" | "dark"; lit: GlobeLine[]; focus: string | null; others: GlobeLine[]; pins: GlobePin[];
  goTo: { lat: number; lng: number } | null; onPick: (key: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null), globe = useRef<Globe | null>(null), pick = useRef(onPick);
  const [shows, setShows] = useState<"loading" | "ready" | "failed">("loading");
  const [again, setAgain] = useState(0);
  useEffect(() => { pick.current = onPick; }, [onPick]);
  useEffect(() => {
    if (!canvas.current) return;
    const g = createGlobe(canvas.current, { pick: (k) => pick.current(k), ready: () => setShows("ready"), failed: () => setShows("failed") });
    globe.current = g;
    return () => { g.destroy(); globe.current = null; };
  }, [again]);
  useEffect(() => { globe.current?.set({ theme, lit, focus, others, pins }); }, [theme, lit, focus, others, pins, again]);
  useEffect(() => { if (goTo) globe.current?.turnTo(goTo.lat, goTo.lng); }, [goTo, again]);

  const names = lit.map((l) => l.label).join("; ");
  const keys: Record<string, [number, number]> = { ArrowLeft: [0, -10], ArrowRight: [0, 10], ArrowUp: [10, 0], ArrowDown: [-10, 0] };
  return (
    <div className="pl-globe">
      <canvas
        ref={canvas} tabIndex={0} role="img"
        aria-label={`Globe of your lines. ${names ? `Lit: ${names}.` : "No line is lit."} Use the arrow keys to turn it.`}
        onKeyDown={(e) => { const d = keys[e.key]; if (d) { e.preventDefault(); globe.current?.nudge(...d); } }}
      />
      {shows === "loading" && <span className="pl-wait" role="status"><span className="pp-spin" aria-hidden="true" /><span className="sr-only">Drawing the globe</span></span>}
      {shows === "failed" && <span className="pl-wait">
        <span>The globe didn&rsquo;t load. Your readings are below.</span>
        <button type="button" className="pp-btn" onClick={() => { setShows("loading"); setAgain((n) => n + 1); }}>Try again</button>
      </span>}
      <div className="pl-zoom">
        <button type="button" aria-label="Zoom in" onClick={() => globe.current?.zoom(1.5)}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg></button>
        <button type="button" aria-label="Zoom out" onClick={() => globe.current?.zoom(1 / 1.5)}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14" /></svg></button>
      </div>
    </div>
  );
}
