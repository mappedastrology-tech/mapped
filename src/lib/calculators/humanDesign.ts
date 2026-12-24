/**
 * The free human design calculator (/humandesign): the maths wrapper. Runs in
 * the visitor's browser and is loaded only when they press the button, since
 * it brings the whole ephemeris with it. The words are in humanDesignCopy.ts.
 */
import { computeHumanDesign, type HumanDesignProfile } from "@/lib/humanDesign/engine";
import type { AuthorityId, HdType } from "@/lib/humanDesign/data";

export interface HdBirth {
  birthDate: string;
  birthTime: string | null;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface TypeShare { type: HdType; hours: number }

export type HdPublicResult =
  | { kind: "exact"; profile: HumanDesignProfile }
  /** No birth time: what each hour of that day would give. */
  | { kind: "day"; types: TypeShare[]; authorities: AuthorityId[]; sample: HumanDesignProfile };

export function humanDesignFor(b: HdBirth): HdPublicResult | null {
  if (b.birthTime) {
    const profile = computeHumanDesign({ ...b, birthTime: b.birthTime });
    return profile ? { kind: "exact", profile } : null;
  }
  // Every half hour of the day, from 00:15 so no sample sits on midnight. A type
  // that lasts less than that can be missed, so the page says “most likely”.
  const seen = new Map<HdType, number>();
  const auth = new Map<AuthorityId, number>();
  let sample: HumanDesignProfile | null = null;
  for (let i = 0; i < 48; i++) {
    const m = i * 30 + 15;
    const t = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const p = computeHumanDesign({ ...b, birthTime: t });
    if (!p) return null;
    seen.set(p.type, (seen.get(p.type) ?? 0) + 0.5);
    auth.set(p.authority, (auth.get(p.authority) ?? 0) + 0.5);
    if (i === 24) sample = p;
  }
  const types = [...seen].map(([type, hours]) => ({ type, hours })).sort((a, b2) => b2.hours - a.hours);
  const authorities = [...auth].sort((a, b2) => b2[1] - a[1]).map(([a]) => a);
  return { kind: "day", types, authorities, sample: sample! };
}
