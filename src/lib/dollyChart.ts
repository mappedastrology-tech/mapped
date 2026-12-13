import { chartSystemFromRow, type ChartSystemRow } from "@/lib/astro/vedic/system";
import { moonSignRange, type MoonRange } from "@/lib/astro/moonRange";

/**
 * The chart Dolly is sent, built from the user's saved `charts` row.
 *
 * One mapping for both Dolly screens. The mobile tab and the desktop
 * WebDolly each had their own copy of this, and the desktop one had drifted
 * into reading whatever sessionStorage held first — see WebDolly for what
 * that cost. The route only writes a "Birth Chart" section when `bigThree`
 * is present (buildChartSummary in api/dolly/route.ts), so that field is the
 * one that decides whether Dolly can see the chart at all.
 */
export interface DollyChart {
  bigThree?: { sun: string; moon: string; rising: string };
  planets: unknown[];
  houses: unknown[];
  specialPoints: unknown[];
  birthDate?: string;
  birthTime?: string;
  /** No known birth time: the chart is cast for a placeholder, with no Rising or houses. */
  unknownTime: boolean;
  /**
   * For an unknown birth time, the Moon's sign at both ends of the birth date —
   * the same check the /you screen shows (lib/astro/moonRange). Dolly names
   * both signs when it changes. Null for timed charts or when it can't be
   * worked out.
   */
  moonRange: MoonRange | null;
  ascendant: unknown;
  midheaven: unknown;
  zodiacSystem: string;
  ayanamsa: string;
  houseSystem: string;
  nodeType: string;
}

export interface SavedChartRow extends ChartSystemRow {
  big_three?: { sun: string; moon: string; rising: string } | null;
  planets?: unknown[] | null;
  houses?: unknown[] | null;
  special_points?: unknown[] | null;
  birth_date?: string | null;
  birth_time?: string | null;
  unknown_time?: boolean | null;
  latitude?: number | null;
  longitude?: number | null;
  ascendant?: unknown;
  midheaven?: unknown;
}

export function dollyChartFromRow(row: SavedChartRow): DollyChart {
  const system = chartSystemFromRow(row);
  const unknownTime = !!row.unknown_time;
  let moonRange: MoonRange | null = null;
  if (unknownTime && row.birth_date && row.latitude != null && row.longitude != null) {
    try {
      moonRange = moonSignRange({
        birthDate: row.birth_date,
        latitude: Number(row.latitude),
        longitude: Number(row.longitude),
        zodiacSystem: system.zodiacSystem,
        ayanamsa: system.ayanamsa,
      });
    } catch {
      moonRange = null; // Dolly is told the Moon is approximate instead
    }
  }
  return {
    bigThree: row.big_three ?? undefined,
    planets: row.planets || [],
    houses: row.houses || [],
    specialPoints: row.special_points || [],
    birthDate: row.birth_date ?? undefined,
    birthTime: row.birth_time ?? undefined,
    unknownTime,
    moonRange,
    ascendant: row.ascendant || null,
    midheaven: row.midheaven || null,
    ...system,
  };
}
