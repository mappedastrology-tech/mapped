/**
 * What the Almanac says about the Sun, the Moon and the planets for one place
 * and day, worked out with astronomy-engine.
 *
 * It used to be simple formulas and, for the planets, a table typed in for
 * 2026. The table had most of that year wrong (Venus in the morning sky all
 * summer, when it was the evening star), was the same for every place on
 * Earth, and would have repeated every year. Moonrise was up to 105 minutes
 * out, and north of the Arctic Circle midwinter had 24 hours of daylight.
 *
 * Kept apart from celestialMechanics because the theme needs that file on
 * every page, and this one brings the astronomy library with it.
 */
import * as Astronomy from "astronomy-engine";
import { clockIn, localDayWindow } from "@/lib/astro/skyCalendar";

export interface PlanetVisibility {
  name: string;
  direction: string;
  brightness: string;
  note: string;
}

export interface MeteorShower {
  name: string;
  peakDate: string;
  zhr: number;
  note: string;
}

export interface CelestialData {
  sunrise: string;
  sunset: string;
  /** 1440 where the Sun doesn't set that day, 0 where it doesn't rise. */
  dayLengthMinutes: number;
  /** Null on the day or so a month when the Moon doesn't rise. */
  moonrise: string | null;
  visiblePlanets: PlanetVisibility[];
  meteorShower: MeteorShower | null;
}

const NO_TIME = "–";
const HOUR = 3600000;

const PLANETS = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const;
const COMPASS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];

function brightnessOf(mag: number): string {
  const word = mag <= -3.5 ? "dazzling" : mag <= -1.5 ? "very bright" : mag <= 0 ? "bright" : mag <= 1 ? "moderately bright" : "faint";
  return `mag ${mag.toFixed(1).replace("-0.0", "0.0")}, ${word}`;
}

function heightAndCompass(body: Astronomy.Body, at: Date, obs: Astronomy.Observer) {
  const eq = Astronomy.Equator(body, at, obs, true, true);
  const h = Astronomy.Horizon(at, obs, eq.ra, eq.dec, "normal");
  return { height: h.altitude, compass: COMPASS[Math.round(h.azimuth / 45) % 8] };
}

/** The planets a person could pick out by eye at dusk or before the next dawn. */
function visiblePlanets(start: Date, obs: Astronomy.Observer, timeZone?: string | null): PlanetVisibility[] {
  const noon = new Date(start.getTime() + 12 * HOUR);
  // Dark enough to see a bright planet: the Sun eight degrees down.
  const dusk = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, -1, noon, 1, -8)?.date;
  if (!dusk) return [];
  const dawn = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, +1, dusk, 1, -8)?.date;
  if (!dawn) return [];

  const list: PlanetVisibility[] = [];
  for (const name of PLANETS) {
    const body = Astronomy.Body[name];
    const mag = Astronomy.Illumination(body, dusk).mag;
    // The brightest two show lower down, through the glow at the horizon.
    const lowest = mag < -1.5 ? 4 : 7;
    const evening = heightAndCompass(body, dusk, obs);
    const morning = heightAndCompass(body, dawn, obs);
    const up = evening.height >= lowest, upLater = morning.height >= lowest;
    if (mag > 1.9 || (!up && !upLater)) continue;
    const seen = up ? evening : morning;
    const height = seen.height < 15 ? "low in the" : seen.height > 50 ? "high in the" : "in the";
    let note = "Up all night";
    if (up && !upLater) {
      const sets = Astronomy.SearchRiseSet(body, obs, -1, dusk, 1)?.date;
      note = sets ? `Sets at ${clockIn(sets, timeZone)}` : "";
    } else if (!up) {
      const rises = Astronomy.SearchRiseSet(body, obs, +1, new Date(dawn.getTime() - 24 * HOUR), 1)?.date;
      note = rises ? `Rises at ${clockIn(rises, timeZone)}` : "";
    }
    list.push({ name, direction: `${height} ${seen.compass} ${up ? "after sunset" : "before sunrise"}`, brightness: brightnessOf(mag), note });
  }
  return list;
}

const METEOR_SHOWERS = [
  { name: "Quadrantids", peakMonth: 1, peakDay: 3, zhr: 110, note: "Brief but intense shower; best after midnight. Radiant in Bootes." },
  { name: "Lyrids", peakMonth: 4, peakDay: 22, zhr: 18, note: "Ancient shower from Comet Thatcher. Look near Vega after midnight." },
  { name: "Eta Aquariids", peakMonth: 5, peakDay: 6, zhr: 50, note: "Debris from Halley's Comet. Best in predawn hours, favors southern latitudes." },
  { name: "Delta Aquariids", peakMonth: 7, peakDay: 30, zhr: 25, note: "Gentle summer shower. Best after midnight, radiant in Aquarius." },
  { name: "Perseids", peakMonth: 8, peakDay: 12, zhr: 100, note: "The crowd favorite! Fast, bright meteors from Comet Swift-Tuttle." },
  { name: "Draconids", peakMonth: 10, peakDay: 8, zhr: 10, note: "Best in the evening, unusual for a meteor shower. Look toward Draco." },
  { name: "Orionids", peakMonth: 10, peakDay: 21, zhr: 20, note: "Another Halley's Comet shower. Fast meteors near Orion's club." },
  { name: "Leonids", peakMonth: 11, peakDay: 17, zhr: 15, note: "Famous for occasional storms. Radiant in Leo, best after midnight." },
  { name: "Geminids", peakMonth: 12, peakDay: 14, zhr: 150, note: "The year's best shower! Bright, slow meteors from asteroid Phaethon." },
  { name: "Ursids", peakMonth: 12, peakDay: 22, zhr: 10, note: "Modest shower near the winter solstice. Radiant near Polaris." },
];

function activeMeteorShower(day: Date): MeteorShower | null {
  const noonOf = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  for (const s of METEOR_SHOWERS) {
    // The peak nearest this day, so Jan 1 still sees early January's and Dec 31 does too.
    const near = [-1, 0, 1].some((y) => Math.abs(noonOf(day) - Date.UTC(day.getFullYear() + y, s.peakMonth - 1, s.peakDay)) <= 3 * 24 * HOUR);
    if (near) return { name: s.name, peakDate: `${s.peakMonth}/${s.peakDay}`, zhr: s.zhr, note: s.note };
  }
  return null;
}

export interface MoonPass { kind: "overhead" | "underfoot" | "rise" | "set"; at: Date }

/** Each time the Moon passes overhead or underfoot, rises or sets between two instants, in order. */
export function moonPasses(from: Date, to: Date, lat: number, lng: number): MoonPass[] {
  const obs = new Astronomy.Observer(lat, lng, 0);
  const Moon = Astronomy.Body.Moon;
  const next: Record<MoonPass["kind"], (t: Date) => Date | undefined> = {
    overhead: (t) => Astronomy.SearchHourAngle(Moon, obs, 0, t).time.date,
    underfoot: (t) => Astronomy.SearchHourAngle(Moon, obs, 12, t).time.date,
    rise: (t) => Astronomy.SearchRiseSet(Moon, obs, +1, t, 3)?.date,
    set: (t) => Astronomy.SearchRiseSet(Moon, obs, -1, t, 3)?.date,
  };
  const list: MoonPass[] = [];
  for (const kind of Object.keys(next) as MoonPass["kind"][]) {
    for (let at = next[kind](from); at && at < to; at = next[kind](new Date(at.getTime() + 12 * HOUR))) list.push({ kind, at });
  }
  return list.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** `day` names the date; times are told on `timeZone`'s clock (the device's when omitted). */
export function getCelestialData(day: Date, lat: number, lng: number, timeZone?: string | null): CelestialData {
  const { start, end } = localDayWindow(day, timeZone);
  const days = (end.getTime() - start.getTime()) / (24 * HOUR);
  const obs = new Astronomy.Observer(lat, lng, 0);

  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, start, days)?.date;
  // The sunset that ends that daylight: in Iceland in June it's after midnight.
  const set = rise && Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, rise, 1)?.date;
  const noon = Astronomy.SearchHourAngle(Astronomy.Body.Sun, obs, 0, start).time.date;
  const dayLengthMinutes = rise && set
    ? Math.round((set.getTime() - rise.getTime()) / 60000)
    : heightAndCompass(Astronomy.Body.Sun, noon, obs).height > 0 ? 1440 : 0;
  const moonrise = Astronomy.SearchRiseSet(Astronomy.Body.Moon, obs, +1, start, days)?.date;

  return {
    sunrise: rise ? clockIn(rise, timeZone) : NO_TIME,
    sunset: set ? clockIn(set, timeZone) : NO_TIME,
    dayLengthMinutes,
    moonrise: moonrise ? clockIn(moonrise, timeZone) : null,
    visiblePlanets: visiblePlanets(start, obs, timeZone),
    meteorShower: activeMeteorShower(day),
  };
}
