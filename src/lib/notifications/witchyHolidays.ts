/**
 * The eight witchy holidays (the Wheel of the Year), as notifications.
 *
 * Four fall on fixed dates. The other four are the solstices and equinoxes,
 * which move by a day from year to year, so they are worked out for the year
 * and read on the person's own calendar.
 *
 * Each message says what the day is and one thing to do with it.
 */

import * as Astronomy from "astronomy-engine";
import { ymdInZone } from "@/lib/notifications/catalogue";

export interface WitchyHoliday {
  name: string;
  title: string;
  body: string;
}

const HOLIDAYS: Record<string, Omit<WitchyHoliday, "name">> = {
  Imbolc: {
    title: "Today is Imbolc",
    body: "Imbolc marks the first signs of spring under the frost. Clean one corner of your home and start the project you've been saving for spring.",
  },
  Ostara: {
    title: "Today is Ostara",
    body: "Ostara is the spring equinox, when day and night are the same length. Plant something, even a single seed, for what you want to grow this year.",
  },
  Beltane: {
    title: "Today is Beltane",
    body: "Beltane celebrates fire, love and the start of summer. Spend time outside today and do one thing that makes you feel alive.",
  },
  Litha: {
    title: "Today is Litha",
    body: "Litha is midsummer, the longest day of the year. Stay outside while the light lasts and celebrate what's going well.",
  },
  Lughnasadh: {
    title: "Today is Lughnasadh",
    body: "Lughnasadh is the first harvest. Bake or cook something from the season, and give thanks for what you've worked hard for.",
  },
  Mabon: {
    title: "Today is Mabon",
    body: "Mabon is the autumn equinox and the second harvest. Share a meal, give away what you don't need, and thank the year for what it gave you.",
  },
  Samhain: {
    title: "Tonight is Samhain",
    body: "Samhain is the witches' new year and the night to honor the people you've lost. Tell a story about one of them tonight, and let go of one thing from this year.",
  },
  Yule: {
    title: "Tonight is Yule",
    body: "Yule is the longest night of the year, and the days get longer from here. Keep tonight slow and cozy, and write down what you want to grow as the light comes back.",
  },
};

const FIXED: { month: number; day: number; name: string }[] = [
  { month: 2, day: 1, name: "Imbolc" },
  { month: 5, day: 1, name: "Beltane" },
  { month: 8, day: 1, name: "Lughnasadh" },
  { month: 10, day: 31, name: "Samhain" },
];

const SEASONS = new Map<number, Astronomy.SeasonInfo | null>();

/** The year's solstices and equinoxes, worked out once per year. */
function seasonsFor(year: number): Astronomy.SeasonInfo | null {
  if (!SEASONS.has(year)) {
    try {
      SEASONS.set(year, Astronomy.Seasons(year));
    } catch {
      SEASONS.set(year, null);
    }
  }
  return SEASONS.get(year) ?? null;
}

/** The witchy holiday on this local date (YYYY-MM-DD in the person's zone), if any. */
export function witchyHolidayOn(ymd: string, timeZone?: string | null): WitchyHoliday | null {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return null;

  const fixed = FIXED.find((f) => f.month === m && f.day === d);
  if (fixed) return { name: fixed.name, ...HOLIDAYS[fixed.name] };

  const seasons = seasonsFor(y);
  if (!seasons) return null;
  const turning: [Date, string][] = [
    [seasons.mar_equinox.date, "Ostara"],
    [seasons.jun_solstice.date, "Litha"],
    [seasons.sep_equinox.date, "Mabon"],
    [seasons.dec_solstice.date, "Yule"],
  ];
  for (const [at, name] of turning) {
    if (ymdInZone(at, timeZone) === ymd) return { name, ...HOLIDAYS[name] };
  }
  return null;
}
