/** The free birth Moon phase (/birth-moon-phase). Same phases as the birth Moon on a member's chart. */
import * as Astronomy from "astronomy-engine";
import { birthPhaseForAngle } from "@/lib/astro/birthMoonPhase";
import { resolveBirthOffset } from "@/lib/astro/birthTimezone";
import { elongationAtUtc } from "@/lib/astro/moonRange";
import { getPlanetLongitude, julday } from "@/lib/astro/ephemeris";
import { SIGN_NAMES } from "@/lib/astro/constants";
import type { PairBirth } from "./pair";

export interface BornMoon {
  /** Two when the birth time is missing and the phase changed that day. */
  phases: string[];
  /** How much of the Moon was lit, 0 to 100. */
  lit: number;
  growing: boolean;
  signs: string[];
  /** The next time the Moon is exactly as far from the Sun as it was then. */
  again: string;
}

const utcOf = (b: PairBirth, time: string) => {
  const [y, m, d] = b.birthDate.split("-").map(Number), [h, n] = time.split(":").map(Number);
  const { offsetHours } = resolveBirthOffset(b.timezone, b.latitude, b.longitude, y, m, d, h + n / 60);
  return new Date(Date.UTC(y, m - 1, d, h, n) - offsetHours * 36e5);
};
const signAt = (t: Date) => SIGN_NAMES[Math.floor(getPlanetLongitude(julday(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours() + t.getUTCMinutes() / 60), "Moon") / 30)];

export function moonFor(b: PairBirth, now = new Date()): BornMoon {
  const at = utcOf(b, b.birthTime ?? "12:00"), ends = b.birthTime ? [at] : [utcOf(b, "00:00"), utcOf(b, "23:59")];
  const angle = elongationAtUtc(at);
  return {
    phases: [...new Set(ends.map((t) => birthPhaseForAngle(elongationAtUtc(t)).name))],
    signs: [...new Set(ends.map(signAt))],
    lit: Math.round(((1 - Math.cos((angle * Math.PI) / 180)) / 2) * 100), growing: angle < 180,
    again: Astronomy.SearchMoonPhase(angle, now, 40)!.date.toISOString(),
  };
}
