import { natalPointsLabel } from "@/lib/transitFormat";
import { chartSystemFromChart, transitParams } from "@/lib/astro/vedic/system";
import { certainChart, type Untimed } from "@/lib/dollyUntimed";

const SIGN_FULL: Record<string, string> = {
  Ari: "Aries", Tau: "Taurus", Gem: "Gemini", Can: "Cancer",
  Leo: "Leo", Vir: "Virgo", Lib: "Libra", Sco: "Scorpio",
  Sag: "Sagittarius", Cap: "Capricorn", Aqu: "Aquarius", Pis: "Pisces",
};
const SIGN_ABBR = Object.keys(SIGN_FULL);
const expandSign = (s: string) => SIGN_FULL[s] || SIGN_FULL[s?.slice(0, 3)] || s;
const signToIndex = (s: string) => Math.max(0, SIGN_ABBR.indexOf((s || "").slice(0, 3)));

export interface ConnectionChart extends Untimed {
  name: string;
  planets?: { name: string; sign: string; position: number; house: string | number | null; retrograde: boolean }[] | null;
  houses?: { number: number; sign: string; position: number }[] | null;
}

interface TransitAspect {
  transitPlanet: string; transitSign: string; natalPlanet: string; alsoNatal?: string[];
  aspect: string; orb: number; transitHouse: number;
}

/**
 * Transits for the people on the user's map, worked out here from each
 * person's saved placements. Dolly used to say she had their placements but
 * not their forecast, which was true and also the wrong answer: the same
 * ephemeris that serves the user's transits serves anyone's.
 * Bounded to the first few people with a chart, because each one adds lines.
 */
export async function buildConnectionTransits(
  connections: ConnectionChart[],
  now: Date,
  /** The user's chart. Everyone on their map is cast in the same zodiac and houses. */
  owner?: Parameters<typeof chartSystemFromChart>[0],
): Promise<string> {
  const withCharts = connections.filter(c => c.planets?.length).slice(0, 6).map(certainChart);
  if (!withCharts.length) return "";
  const { calculateTransits } = await import("@/lib/astro/calculateTransits");
  const { getUpcomingTransitWindows } = await import("@/lib/astro/dollyTiming");
  const system = chartSystemFromChart(owner);
  const transitDate = now.toISOString().split("T")[0];
  const outer = ["Pluto", "Neptune", "Uranus", "Saturn", "Jupiter"];
  const lines: string[] = ["\n## Transits to the people in the user's life (THEIR charts, not the user's)"];
  for (const c of withCharts) {
    lines.push(`\n### ${c.name}`);
    try {
      const natalPlanets = (c.planets ?? []).map(p => ({
        ...p,
        absPosition: typeof (p as unknown as { absPosition?: number }).absPosition === "number"
          ? (p as unknown as { absPosition: number }).absPosition
          : signToIndex(p.sign) * 30 + p.position,
        house: p.house == null ? null : Number(p.house),
      }));
      const natalHouses = (c.houses ?? []).map(h => ({ ...h, house: h.number, absPosition: signToIndex(h.sign) * 30 + h.position }));
      const t = calculateTransits({ natalPlanets, natalHouses, transitDate, ...transitParams(system) }) as { transitAspects?: TransitAspect[] };
      const aspects = t.transitAspects ?? [];
      const major = aspects.filter(a => outer.includes(a.transitPlanet));
      const minor = aspects.filter(a => !outer.includes(a.transitPlanet)).slice(0, 4);
      if (!major.length && !minor.length) lines.push("No close transits to their chart today.");
      for (const a of [...major, ...minor]) {
        lines.push(`- Transit ${a.transitPlanet} in ${expandSign(a.transitSign)} ${a.aspect} their natal ${natalPointsLabel(a)} (${a.orb.toFixed(1)}° orb)`);
      }
      const upcoming = getUpcomingTransitWindows({ planets: (c.planets ?? []).map(p => ({ ...p, house: p.house == null ? null : String(p.house) })), houses: c.houses ?? [], ...system }, now, 12);
      if (upcoming) lines.push(upcoming.replace(/^## Upcoming exact transits/, `Upcoming exact transits to ${c.name}'s chart`).replace(/your personal points/g, "their personal points").replace(/your natal/g, "their natal"));
    } catch {
      lines.push("Their transits could not be worked out from the saved chart.");
    }
  }
  return lines.join("\n");
}

