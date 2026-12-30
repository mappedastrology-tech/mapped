/**
 * Astrocartography calculator — TypeScript port of calculate_astrocartography.py.
 *
 * Calculates where each planet in a birth chart falls on the four angles
 * (Ascendant, Descendant, Midheaven, IC) at every longitude on Earth.
 * Returns lines that can be plotted on a world map.
 *
 * Uses astronomy-engine (pure JS) for astronomical calculations.
 */

import { distanceToLine } from "./lineDistance";
import { julday, getEquatorial, getPlanetLongitude, greenwichSidereal } from "./ephemeris";

// ---------- Constants ----------

/** Planet names for astrocartography (includes North Node) */
const PLANET_NAMES = [
  "Sun", "Moon", "Mercury", "Venus", "Mars",
  "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "North Node",
];

/** Colors for each planet (for frontend rendering) */
export const PLANET_COLORS: Record<string, string> = {
  Sun: "#f0c040",
  Moon: "#c0c0d0",
  Mercury: "#80b0d0",
  Venus: "#e08080",
  Mars: "#d05040",
  Jupiter: "#8060c0",
  Saturn: "#707060",
  Uranus: "#40b0b0",
  Neptune: "#6080d0",
  Pluto: "#905050",
  "North Node": "#b08040",
};

/** Line style per angle type */
export const ANGLE_STYLES: Record<string, string> = {
  ASC: "solid",
  DSC: "dashed",
  MC: "solid",
  IC: "dashed",
};

/** What each angle means for you in that location */
const ANGLE_MEANINGS: Record<string, string> = {
  ASC: "Rising — shapes your identity and how people see you in this area",
  DSC: "Setting — affects your relationships and partnerships in this area",
  MC: "Midheaven — influences your career and public reputation in this area",
  IC: "Nadir — affects your home life, roots, and inner security in this area",
};

/** What each planet activates */
export const PLANET_MEANINGS: Record<string, Record<string, string>> = {
  Sun: {
    keyword: "Vitality & Purpose",
    ASC: "You shine here. Your confidence and sense of self are amplified. People notice you and you feel most like yourself.",
    DSC: "You attract powerful partnerships here. Relationships in this area feel significant and identity-defining.",
    MC: "Career success and recognition come naturally here. This is where you build your legacy.",
    IC: "Deep sense of belonging. This place feels like home in a soul-level way. Good for putting down roots.",
  },
  Moon: {
    keyword: "Emotional Life",
    ASC: "Your emotions are right on the surface here. You feel everything more intensely. Great for emotional healing.",
    DSC: "Emotionally deep relationships form here. You attract nurturing partners.",
    MC: "Your public image is warm and approachable here. Good for careers involving care, food, or family.",
    IC: "Maximum emotional comfort. This is the place that feels most like home. Family connections are strong.",
  },
  Venus: {
    keyword: "Love & Beauty",
    ASC: "You feel beautiful and magnetic here. Social life thrives and romance comes easily.",
    DSC: "Love relationships flourish here. This is one of the best lines for finding a partner.",
    MC: "Success in creative fields, art, fashion, or anything aesthetic. People find you charming.",
    IC: "Your home here is beautiful and harmonious. Domestic life is peaceful and pleasurable.",
  },
  Mars: {
    keyword: "Drive & Conflict",
    ASC: "High energy and ambition here, but also conflicts and arguments. You feel driven but combative.",
    DSC: "Passionate but contentious relationships. Attraction is intense but fights are frequent.",
    MC: "Career drive is intense. Good for competitive fields, sports, military. Watch for workplace conflicts.",
    IC: "Restless home life. Renovations, arguments at home, or a drive to constantly change your living situation.",
  },
  Jupiter: {
    keyword: "Luck & Expansion",
    ASC: "Everything expands here — your optimism, opportunities, and sometimes your waistline. Lucky place.",
    DSC: "Generous, expansive relationships. You meet people who open doors and broaden your worldview.",
    MC: "Career growth and abundance. Promotions, recognition, and financial success come more easily.",
    IC: "Big, comfortable home. Abundance in domestic life. Good for family growth and real estate.",
  },
  Saturn: {
    keyword: "Discipline & Lessons",
    ASC: "Life feels harder here but the growth is real. You mature, take on responsibility, and build character.",
    DSC: "Serious, committed relationships but also heavy ones. Partnerships teach hard lessons.",
    MC: "Slow, earned career success. You build authority over time. Not easy, but lasting.",
    IC: "Heavy feeling at home. Family responsibilities weigh on you. Good for discipline, hard for comfort.",
  },
  Uranus: {
    keyword: "Freedom & Disruption",
    ASC: "You reinvent yourself here. Unexpected events shake up your identity. Exciting but unstable.",
    DSC: "Unconventional relationships. You attract unusual partners or your relationships take unexpected turns.",
    MC: "Sudden career changes — breakthroughs or breakdowns. Great for innovation and tech careers.",
    IC: "Unstable home life. Frequent moves or radical changes to your living situation. Freedom from roots.",
  },
  Neptune: {
    keyword: "Creativity & Illusion",
    ASC: "Dreamy, creative, spiritual energy. But also confusion about identity. Art flows easily here.",
    DSC: "Idealized relationships that may not be what they seem. Spiritual connections but also deception.",
    MC: "Creative career success — music, film, art, healing. But career direction may feel foggy.",
    IC: "Spiritual home. The place feels magical but boundaries dissolve. Watch for escapism.",
  },
  Pluto: {
    keyword: "Transformation & Power",
    ASC: "Intense personal transformation. You become a more powerful version of yourself here, but it is not comfortable.",
    DSC: "Intense, transformative relationships. Power dynamics are strong. Nothing stays surface-level.",
    MC: "Power and influence in career. You can rise to the top here, but watch for power struggles.",
    IC: "Deep psychological transformation at home. Family secrets surface. Profound but heavy.",
  },
  Mercury: {
    keyword: "Communication & Learning",
    ASC: "Your mind is sharp here. Communication flows, learning accelerates, and you connect easily with people.",
    DSC: "Intellectual partnerships. You attract people you can talk to for hours.",
    MC: "Great for writing, teaching, business, media careers. Your ideas get heard.",
    IC: "Your home is a hub of activity and conversation. Good for working from home and learning.",
  },
  "North Node": {
    keyword: "Purpose & Growth",
    ASC: "You step into your purpose here. Life feels aligned, like you are finally moving in the right direction.",
    DSC: "Purposeful partnerships. The people you meet here can push you toward who you are becoming.",
    MC: "Your career here feels like a calling, not just a job. Public recognition for being authentically yourself.",
    IC: "Deep roots. This place can connect you to something ancestral or deeply purposeful.",
  },
};

// ---------- Types ----------

interface AstrocartographyInput {
  birthYear: number;
  birthMonth: number;
  birthDay: number;
  birthHourUtc: number;
  birthLat: number;
  birthLng: number;
  targetLat?: number;
  targetLng?: number;
  radius?: number;
}

interface AstroLine {
  planet: string;
  angle: string;
  points: [number, number][];
  color: string;
  style: string;
  keyword: string;
  meaning: string;
}

interface NearbyLine {
  planet: string;
  angle: string;
  distance: number;
  keyword: string;
  meaning: string;
  color: string;
}

interface Paran {
  planet1: string;
  angle1: string;
  planet2: string;
  angle2: string;
  lat: number;
  lng: number;
  distance: number;
  color1: string;
  color2: string;
}

// ---------- Core calculation ----------

/** Lines share these latitudes, so where two cross can be read off step by step. */
const MAX_LAT = 80;
/** Every 2 degrees, then every half degree near the poles, where rising and setting lines bend hard. */
const LATS: number[] = [];
for (let lat = -MAX_LAT; lat <= MAX_LAT; lat += lat < -52 || lat >= 52 ? 0.5 : 2) LATS.push(lat);
const NEXT_LAT = new Map(LATS.map((lat, i) => [lat, LATS[i + 1]]));
const wrap = (deg: number) => ((((deg + 540) % 360) + 360) % 360) - 180;
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Where each planet was really on the horizon or the meridian. This used to work
 * from the zodiac degree alone, as if every planet sat exactly on the Sun's path:
 * right for the Sun, but Pluto's lines were up to 17 degrees off, Venus's and
 * the Moon's 5 to 7.
 */
function calculateLines(
  birthYear: number,
  birthMonth: number,
  birthDay: number,
  birthHourUtc: number,
): { lines: AstroLine[]; planets: Record<string, number> } {
  const jd = julday(birthYear, birthMonth, birthDay, birthHourUtc);
  const gst = greenwichSidereal(jd);
  const planetPositions: Record<string, number> = {};
  const lines: AstroLine[] = [];

  for (const planetName of PLANET_NAMES) {
    planetPositions[planetName] = Math.round(getPlanetLongitude(jd, planetName) * 100) / 100;
    const { ra, dec } = getEquatorial(jd, planetName);

    for (const angleType of ["ASC", "DSC", "MC", "IC"] as const) {
      const points: [number, number][] = [];
      if (angleType === "MC" || angleType === "IC") {
        const lng = round2(wrap(ra - gst + (angleType === "IC" ? 180 : 0)));
        for (const lat of LATS) points.push([lat, lng]);
      } else {
        for (const lat of LATS) {
          // The hour angle at which it crosses the horizon. None where it never sets or never rises.
          const cosH = -Math.tan((lat * Math.PI) / 180) * Math.tan((dec * Math.PI) / 180);
          if (Math.abs(cosH) > 1) continue;
          const h = (Math.acos(cosH) * 180) / Math.PI;
          points.push([lat, round2(wrap(ra - gst + (angleType === "ASC" ? -h : h)))]);
        }
      }

      if (points.length > 2) {
        lines.push({
          planet: planetName,
          angle: angleType,
          points,
          color: PLANET_COLORS[planetName] ?? "#888",
          style: ANGLE_STYLES[angleType] ?? "solid",
          keyword: PLANET_MEANINGS[planetName]?.keyword ?? "",
          meaning: PLANET_MEANINGS[planetName]?.[angleType] ?? "",
        });
      }
    }
  }

  return { lines, planets: planetPositions };
}

// ---------- Nearby lines ----------

function findNearbyLines(
  lines: AstroLine[],
  targetLat: number,
  targetLng: number,
  radiusDeg: number = 5,
): NearbyLine[] {
  return lines
    .map((line) => ({
      planet: line.planet,
      angle: line.angle,
      distance: Math.round(distanceToLine(targetLat, targetLng, line.points) * 10) / 10,
      keyword: line.keyword,
      meaning: line.meaning,
      color: line.color,
    }))
    .filter((l) => l.distance < radiusDeg)
    .sort((a, b) => a.distance - b.distance);
}

// ---------- Crossings ----------

/** Every place two different planets' lines meet, nearest to `near` first. */
function findParans(lines: AstroLine[], near: [number, number] | null): Paran[] {
  const parans: Paran[] = [];
  const byLat = lines.map((l) => new Map(l.points));
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const a = lines[i], b = lines[j];
      if (a.planet === b.planet) continue;
      for (const [lat, lngA] of a.points) {
        const next = NEXT_LAT.get(lat);
        if (next === undefined) continue;
        const lngB = byLat[j].get(lat), nextA = byLat[i].get(next), nextB = byLat[j].get(next);
        if (lngB === undefined || nextA === undefined || nextB === undefined) continue;
        const gap = wrap(lngA - lngB), then = wrap(nextA - nextB);
        // The gap changes side between these two latitudes, near zero and not at the far side of the world.
        if (gap * then > 0 || Math.abs(gap) > 60 || Math.abs(then) > 60 || gap === then) continue;
        const t = gap / (gap - then);
        parans.push({
          planet1: a.planet, angle1: a.angle, planet2: b.planet, angle2: b.angle,
          lat: Math.round((lat + t * (next - lat)) * 10) / 10,
          lng: Math.round(wrap(lngA + t * wrap(nextA - lngA)) * 10) / 10,
          distance: 0, color1: a.color, color2: b.color,
        });
        break;
      }
    }
  }
  if (!near) return parans;
  const far = (p: Paran) => distanceToLine(near[0], near[1], [[p.lat, p.lng]]);
  return parans.sort((x, y) => far(x) - far(y));
}

// ---------- Main export ----------

export function calculateAstrocartography(input: AstrocartographyInput) {
  const { birthYear, birthMonth, birthDay, birthHourUtc } = input;

  const result = calculateLines(birthYear, birthMonth, birthDay, birthHourUtc);

  // Find parans (line crossings)
  const parans = findParans(
    result.lines,
    input.targetLat !== undefined && input.targetLng !== undefined ? [input.targetLat, input.targetLng] : null,
  );

  const output: Record<string, unknown> = {
    lines: result.lines,
    planets: result.planets,
    parans,
  };

  // If a target location is provided, find nearby lines
  if (input.targetLat !== undefined && input.targetLng !== undefined) {
    output.nearbyLines = findNearbyLines(
      result.lines,
      input.targetLat,
      input.targetLng,
      input.radius ?? 5,
    );
  }

  return output;
}
