/**
 * The Moon's phase at birth.
 *
 * Astrology reads the birth phase from how far the Moon has travelled past the
 * Sun along the zodiac (Moon longitude minus Sun longitude, 0–360°), split into
 * eight 45° phases (Dane Rudhyar's lunation cycle). This is the same reading
 * the Insights tab's "Your birth moon" card uses — chartAnalysis.ts calls
 * birthPhaseForAngle too — so the chart header and the card can never disagree.
 *
 * Note this is not the moon-calendar naming used on the Almanac: there "Full
 * Moon" is the day of the exact full moon, here it is the 45° that starts at
 * the exact full moon.
 *
 * Unknown birth time: see moonPhaseRange in moonRange.ts.
 */

// No ephemeris imports here: chartAnalysis.ts (and the Almanac through it)
// imports this file. The date-range check lives in moonRange.ts.

export interface BirthMoonPhase {
  /** Rudhyar phase name, e.g. "Waxing Crescent", "Balsamic". */
  name: string;
  /** Short keyword line (kept from the original chartAnalysis copy). */
  description: string;
  /** File name under /public/moons (without .webp). */
  image: string;
}

const PHASES: BirthMoonPhase[] = [
  { name: "New Moon", description: "Seed phase — new beginnings, instinct-driven", image: "new-moon" },
  { name: "Waxing Crescent", description: "Emergence — pushing forward despite resistance", image: "waxing-crescent" },
  { name: "First Quarter", description: "Crisis in action — building, deciding", image: "first-quarter" },
  { name: "Waxing Gibbous", description: "Refinement — analyzing, perfecting", image: "waxing-gibbous" },
  { name: "Full Moon", description: "Illumination — awareness, relationships, fulfillment", image: "full-moon" },
  { name: "Waning Gibbous", description: "Dissemination — sharing, teaching", image: "waning-gibbous" },
  { name: "Last Quarter", description: "Crisis in consciousness — reorientation", image: "third-quarter" },
  { name: "Balsamic", description: "Release — surrender, karmic completion", image: "waning-crescent" },
];

export function norm360(a: number): number {
  return ((a % 360) + 360) % 360;
}

/** Phase for a Moon-minus-Sun angle in degrees (any range; normalized). */
export function birthPhaseForAngle(angle: number): BirthMoonPhase {
  return PHASES[Math.min(7, Math.floor(norm360(angle) / 45))];
}

/** How the phase reads in a sentence: "a Waxing Crescent Moon", "a Balsamic Moon". */
export function birthPhaseLabel(phase: BirthMoonPhase): string {
  return /Moon$/.test(phase.name) ? phase.name : `${phase.name} Moon`;
}
