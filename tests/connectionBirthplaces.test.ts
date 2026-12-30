import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

process.env.NEXT_PUBLIC_SUPABASE_URL ||= "https://example.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||= "test";

import { computeHumanDesign } from "../src/lib/humanDesign/engine";
import { lookupTimezone } from "../src/lib/astro/geoTimezone";

// A made-up Nashville birth, read off the founding school's own calculator
// (Jovian Archive, December 2026): Projector, Self-Projected, 3/6, 15:40 UTC.
const NASHVILLE = {
  id: "a", name: "Sample", birth_date: "1975-11-14", birth_time: "09:40", unknown_time: false,
  latitude: 36.1627, longitude: -86.7816, city_name: "Nashville", timezone: null as string | null,
  synastry: { version: 5, harmony: 1 } as Record<string, unknown> | null,
};
const design = (tz: string | null) => computeHumanDesign({
  birthDate: NASHVILLE.birth_date, birthTime: NASHVILLE.birth_time,
  latitude: NASHVILLE.latitude, longitude: NASHVILLE.longitude, timezone: tz,
})!;

async function load(updates: { id: string; payload: Record<string, unknown> }[]) {
  const { supabase } = await import("../src/lib/supabase");
  const sync = await import("../src/lib/chartSystemSync");
  (supabase as unknown as { from: unknown }).from = () => ({
    update: (payload: Record<string, unknown>) => ({
      eq: (_: string, id: string) => { updates.push({ id, payload }); return Promise.resolve({ error: null }); },
    }),
  });
  return sync;
}
const SYS = { zodiacSystem: "tropical", ayanamsa: "lahiri", houseSystem: "placidus", nodeType: "mean" } as never;

test("an estimated zone gives the wrong Human Design type, the real one matches the official chart", () => {
  assert.equal(design(null).type, "Manifestor");
  const real = design(lookupTimezone(NASHVILLE.latitude, NASHVILLE.longitude));
  assert.equal(real.type, "Projector");
  assert.equal(real.authority, "selfProjected");
  assert.equal(real.profile, "3/6");
  assert.equal(real.definition, 1);
});

test("a person saved without a zone gets the real one, saved once, and a rebuilt chart", async () => {
  const updates: { id: string; payload: Record<string, unknown> }[] = [];
  const { fillConnectionZones } = await load(updates);
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async (url: string) => {
    calls++;
    const q = new URL(url, "https://x.test").searchParams;
    return Response.json({ timezone: lookupTimezone(Number(q.get("lat")), Number(q.get("lng"))) });
  }) as never;
  try {
    const dallas = { ...NASHVILLE, id: "b", latitude: 32.7767, longitude: -96.797 };
    const done = { ...NASHVILLE, id: "c", timezone: "America/Chicago" };
    const noPlace = { ...NASHVILLE, id: "d", latitude: null, longitude: null };
    const out = await fillConnectionZones([NASHVILLE, { ...NASHVILLE, id: "a2" }, dallas, done, noPlace], SYS);
    assert.equal(calls, 2, "one lookup per place");
    assert.deepEqual(out.map((r) => r.timezone), ["America/Chicago", "America/Chicago", "America/Chicago", "America/Chicago", null]);
    assert.equal(design(out[0].timezone).type, "Projector");
    // The birth moment moved: chart rebuilt, stored synastry marked stale.
    assert.equal(out[0].synastry!.version, 0);
    assert.ok(updates.find((u) => u.id === "a")!.payload.big_three);
    // The estimate was already right: only the zone is written.
    assert.equal(out[2].synastry!.version, 5);
    assert.deepEqual(updates.find((u) => u.id === "b")!.payload, { timezone: "America/Chicago" });
    assert.ok(!updates.some((u) => u.id === "c" || u.id === "d"));
  } finally { globalThis.fetch = realFetch; }
});

test("with no connection the people come back as they were", async () => {
  const updates: { id: string; payload: Record<string, unknown> }[] = [];
  const { fillConnectionZones } = await load(updates);
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () => { throw new Error("offline"); }) as never;
  try {
    assert.deepEqual(await fillConnectionZones([NASHVILLE], SYS), [NASHVILLE]);
    assert.equal(updates.length, 0);
  } finally { globalThis.fetch = realFetch; }
});

test("typing a different city in the Connections form drops the old city's coordinates", () => {
  const src = readFileSync("src/app/(tabs)/maps/page.tsx", "utf8");
  assert.equal(src.match(/onChange=\{changeFormCity\}/g)?.length, 2, "both forms use it");
  assert.match(src, /if \(val !== pickedCity\.current\) \{ setFormLat\(null\); setFormLng\(null\); \}/);
  assert.equal(src.match(/pickedCity\.current = loc\.display_name;/g)?.length, 2, "a picked suggestion keeps its coordinates");
});
