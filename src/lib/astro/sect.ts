/**
 * Born by day or by night: whether the Sun was above the horizon.
 *
 * The horizon is the line from the Ascendant to the Descendant, so the exact
 * Ascendant settles it. The Sun's house only does when house 1 starts at the
 * Ascendant (Placidus, Porphyry). With whole-sign houses, house 1 starts at 0°
 * of the rising sign, so around sunrise and sunset the house says "night" for
 * someone born after the Sun was up. That was wrong on 1 in 11 Vedic charts,
 * and the Part of Fortune is worked out from it.
 */

const norm = (d: number) => ((d % 360) + 360) % 360;

/** Is this ecliptic longitude above the horizon, for an exact Ascendant? */
export const aboveHorizon = (longitude: number, ascendant: number) => norm(longitude - (ascendant + 180)) < 180;

/** null when it can't be known: no birth time, so no Ascendant and no house. */
export function isDayBirth(sun: { absPosition?: number | null } | null | undefined, sunHouse: number | null, ascendant?: number | null): boolean | null {
  if (sun?.absPosition != null && ascendant != null && Number.isFinite(sun.absPosition) && Number.isFinite(ascendant)) {
    return aboveHorizon(sun.absPosition, ascendant);
  }
  return sunHouse == null ? null : sunHouse >= 7 && sunHouse <= 12;
}
