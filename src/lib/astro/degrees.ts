/**
 * The whole-degree number shown next to a sign ("Taurus 29°").
 *
 * Astrologers truncate, never round: 29.6° of Taurus is still Taurus, so it
 * reads 29°, and the next degree up, 30°, does not exist (it is 0° Gemini).
 * Rounding with toFixed(0) showed "Taurus 30°". The clamp also covers values
 * that were rounded to hundredths upstream and landed on exactly 30.00.
 */
export function degreeInSign(position: number): number {
  if (!Number.isFinite(position)) return 0;
  return Math.min(29, Math.max(0, Math.floor(position + 1e-9)));
}

/**
 * Position within a sign from an absolute longitude, truncated to hundredths
 * so it can never reach 30.00. Use for stored or computed positions.
 */
export function positionInSign(longitude: number): number {
  const norm = ((longitude % 360) + 360) % 360;
  return Math.floor((norm % 30) * 100 + 1e-6) / 100;
}
