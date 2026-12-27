import { chartSystemFromRow, type ChartSystemRow } from "@/lib/astro/vedic/system";
import { moonSignRange, type MoonRange } from "@/lib/astro/moonRange";
import type { EitherSigns } from "@/lib/dollyUntimed";
import { calculateChart } from "@/lib/astro/calculateChart";
import { chartCalcParams } from "@/lib/astro/vedic/system";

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
  /** The same check for every planet: any that changed sign that day, with both signs. */
  eitherSign: EitherSigns | null;
  ascendant: unknown;
  midheaven: unknown;
  /**
   * Placements the saved row doesn't store: Descendant, IC, Part of Fortune,
   * Vertex, Ceres, Pallas, Juno, Vesta. Worked out from the birth data, the
   * same way the chart page shows them.
   */
  extraPoints: ExtraPoint[];
  zodiacSystem: string;
  ayanamsa: string;
  houseSystem: string;
  nodeType: string;
}

export interface ExtraPoint { name: string; sign: string; position: number; house: number | null; retrograde?: boolean }

export interface SavedChartRow extends ChartSystemRow {
  name?: string | null;
  timezone?: string | null;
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

/** The chart page's extra placements, recalculated from the row's birth data. */
export function extraPointsFromRow(row: SavedChartRow): ExtraPoint[] {
  if (!row.birth_date || row.latitude == null || row.longitude == null) return [];
  try {
    const unknownTime = !!row.unknown_time || !row.birth_time;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c: any = calculateChart({
      name: row.name || "",
      birthDate: row.birth_date,
      birthTime: row.birth_time || "12:00",
      unknownTime,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      timezone: row.timezone ?? null,
      ...chartCalcParams(chartSystemFromRow(row)),
    });
    const pick = (name: string, p: { sign: string; position: number; house?: number | null } | null | undefined): ExtraPoint[] =>
      p ? [{ name, sign: p.sign, position: p.position, house: unknownTime ? null : p.house ?? null }] : [];
    return [
      ...pick("Descendant", c.descendant),
      ...pick("IC", c.ic),
      ...pick("Part of Fortune", c.partOfFortune),
      ...pick("Vertex", c.vertex),
      ...(c.asteroids || []).map((a: ExtraPoint) => ({ name: a.name, sign: a.sign, position: a.position, house: unknownTime ? null : a.house, retrograde: a.retrograde })),
    ];
  } catch {
    return [];
  }
}

type BirthRow = Pick<SavedChartRow, "birth_date" | "latitude" | "longitude" | "timezone">;

/** With no birth time, every planet that changed sign on the birth date. */
export function eitherSignsFromRow(row: BirthRow & ChartSystemRow, system = chartSystemFromRow(row)): EitherSigns | null {
  if (!row.birth_date || row.latitude == null || row.longitude == null) return null;
  try {
    const c = calculateChart({
      name: "",
      birthDate: row.birth_date,
      birthTime: "12:00",
      unknownTime: true,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      timezone: row.timezone ?? null,
      ...chartCalcParams(system),
    }) as { eitherSign?: EitherSigns };
    return c.eitherSign && Object.keys(c.eitherSign).length ? c.eitherSign : null;
  } catch {
    return null;
  }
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
        timezone: row.timezone,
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
    eitherSign: unknownTime ? eitherSignsFromRow(row) : null,
    ascendant: row.ascendant || null,
    midheaven: row.midheaven || null,
    extraPoints: extraPointsFromRow(row),
    ...system,
  };
}
