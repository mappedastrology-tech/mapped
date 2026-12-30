/** Turns an "On this day" sky note ("Sun in Capricorn, Mars in Libra") into something a new reader can follow. */
import type { OnThisDayEvent } from "./onThisDay";

const STANDS_FOR: Record<string, string> = {
  Moon: "The Moon, which stands for feelings,",
  Mercury: "Mercury, the planet of words and ideas,",
  Venus: "Venus, the planet of love and art,",
  Mars: "Mars, the planet of drive,",
  Jupiter: "Jupiter, the planet of growth and luck,",
  Saturn: "Saturn, the planet of hard work,",
  Uranus: "Uranus, the planet of sudden change,",
  Neptune: "Neptune, the planet of dreams,",
  Pluto: "Pluto, the planet of deep change,",
};

export function readSky(note: string): { sun: string; planet: string | null; line: string } {
  const sun = /Sun in (\w+)/.exec(note)?.[1] ?? "";
  const m = /, (\w+) in (\w+)$/.exec(note);
  if (!m || !STANDS_FOR[m[1]]) return { sun, planet: null, line: "" };
  return { sun, planet: m[1], line: `${STANDS_FOR[m[1]]} was in ${m[2]}.` };
}

/** The Sun's sign over these events, the most common first. It differs only on days the Sun changes signs. */
export function sunSigns(events: OnThisDayEvent[]): string[] {
  const n = new Map<string, number>();
  for (const e of events) { const s = readSky(e.astroNote).sun; if (s) n.set(s, (n.get(s) ?? 0) + 1); }
  return [...n].sort((a, b) => b[1] - a[1]).map(([s]) => s);
}
