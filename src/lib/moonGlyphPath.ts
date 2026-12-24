/**
 * The lit part of a small Moon drawing, as an SVG path in a 22×22 box (disk of
 * radius 10 centred on 11,11), for the Northern Hemisphere view: lit on the
 * right while the Moon grows, on the left while it shrinks.
 *
 * The outline is the lit half of the rim, then the terminator back to the top.
 * The terminator is half an ellipse whose width is |1 − 2k| of the radius
 * (k = lit fraction), and it bows toward the lit rim for a crescent (less than
 * half lit) and away from it for a gibbous Moon. In SVG's y-down coordinates a
 * sweep flag of 1 runs clockwise (top → right → bottom). The terminator's flag
 * used to be the opposite one, so a nearly full Moon drew as a sliver and a
 * sliver drew as nearly full.
 *
 * Returns null when the disk is all dark (draw nothing) or all lit (draw the
 * whole disk).
 */
export function moonGlyphPath(illum: number, waning: boolean): string | null {
  const k = Math.max(0, Math.min(1, illum / 100));
  if (k <= 0.015 || k >= 0.985) return null;
  const rx = Math.abs(10 * (1 - 2 * k)).toFixed(2);
  const crescent = k < 0.5;
  if (!waning) {
    // Rim: top → right → bottom (clockwise, sweep 1). Terminator bottom → top:
    // through the right for a crescent (counter-clockwise, 0), the left for a gibbous (1).
    return `M11 1 A 10 10 0 0 1 11 21 A ${rx} 10 0 0 ${crescent ? 0 : 1} 11 1 Z`;
  }
  // Rim: top → left → bottom (counter-clockwise, sweep 0). Terminator bottom → top:
  // through the left for a crescent (clockwise, 1), the right for a gibbous (0).
  return `M11 1 A 10 10 0 0 0 11 21 A ${rx} 10 0 0 ${crescent ? 1 : 0} 11 1 Z`;
}

/** Whether the disk is drawn fully lit (no path, whole disk). */
export function moonGlyphFull(illum: number): boolean {
  return illum / 100 >= 0.985;
}
