/**
 * The app's painted Moon, lit by the real amount. The painting of the dark Moon
 * sits underneath and the full one is cut to the lit part, so every night of a
 * month gets its own Moon instead of one of eight pictures.
 */
import { useId } from "react";

export default function PaintedMoon({ illum, waning, size, dim = false, className }: { illum: number; waning: boolean; size: number; dim?: boolean; className?: string }) {
  const id = "pm" + useId().replace(/\W/g, "");
  const lit = Math.max(0, Math.min(100, illum));
  // The edge of the light is half an ellipse: flat at half lit, a full circle at new and full.
  const rx = (Math.abs(1 - (2 * lit) / 100) * 50).toFixed(2);
  const edge = `M50 0A50 50 0 0 1 50 100A${rx} 50 0 0 ${lit > 50 ? 1 : 0} 50 0Z`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true" style={{ display: "block", flex: "none", overflow: "visible", opacity: dim ? 0.55 : 1 }}>
      <defs>
        <clipPath id={id + "d"}><circle cx="50" cy="50" r="49.6" /></clipPath>
        <clipPath id={id + "l"}><path d={edge} transform={waning ? "translate(100 0) scale(-1 1)" : undefined} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}d)`}>
        <image href="/moons/new-moon.webp" x="-7" y="-7" width="114" height="114" />
        <rect width="100" height="100" fill="#cbbfe8" opacity="0.14" />
        {lit > 1.5 && <g clipPath={`url(#${id}l)`}><image href="/moons/full-moon.webp" x="-7" y="-7" width="114" height="114" /></g>}
      </g>
      <circle cx="50" cy="50" r="49" fill="none" stroke="#cbbfe8" strokeOpacity="0.55" strokeWidth={size < 40 ? 3 : 1.6} />
    </svg>
  );
}
