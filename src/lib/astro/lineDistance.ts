/**
 * How far a place is from a line on the map, in degrees of arc (one is about
 * 69 miles). East to west degrees shrink toward the poles, and the map's two
 * edges are the same place, so plain subtraction put Fiji a world away from a
 * line just across the date line. Measured to the line itself, not to the
 * nearest of the points it is drawn through.
 */
export function distanceToLine(lat: number, lng: number, points: [number, number][]): number {
  const squeeze = Math.cos((lat * Math.PI) / 180);
  const at = ([pLat, pLng]: [number, number]): [number, number] => [((((pLng - lng + 540) % 360) + 360) % 360 - 180) * squeeze, pLat - lat];
  let best = Infinity, from: [number, number] | null = null;
  for (const p of points) {
    const to = at(p);
    let d = Math.hypot(to[0], to[1]);
    // Across the far side of the world a segment would seem to run past this place.
    if (from && Math.abs(to[0] - from[0]) < 90 * squeeze) {
      const dx = to[0] - from[0], dy = to[1] - from[1];
      const t = Math.max(0, Math.min(1, -(from[0] * dx + from[1] * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(from[0] + t * dx, from[1] + t * dy));
    }
    if (d < best) best = d;
    from = to;
  }
  return best;
}
