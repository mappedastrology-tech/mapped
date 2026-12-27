// User's current location — the single source of truth for all
// location-aware calculations (sunrise/sunset, almanac, gardening zone,
// transits). Replaces the old hardcoded Austin, TX fallbacks.
//
// Resolution order:
//   1. Explicit location set in Account settings (profiles.location_*)
//   2. Birth location from the user's chart (everyone who onboarded has one)
//   3. null — callers decide how to degrade (most show a "set location" hint)
//
// Cached in localStorage (userId-scoped) so synchronous code paths don't
// need to await Supabase.

import { supabase } from "@/lib/supabase";
import { writeThemeCoords } from "@/lib/autoTheme";

export interface UserLocation {
  lat: number;
  lng: number;
  /** Human-readable label, e.g. "Brooklyn, New York, USA" */
  label: string;
  /** Where this location came from */
  source: "profile" | "birth";
  /** The place's IANA zone when known (the birth chart stores one). */
  timeZone?: string;
}

const cacheKey = (userId: string) => `mapped:location:${userId}`;

// ─── Cache ───────────────────────────────────────────────────────────────────

export function getCachedLocation(userId: string): UserLocation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(cacheKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserLocation;
    if (typeof parsed.lat !== "number" || typeof parsed.lng !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function cacheLocation(userId: string, loc: UserLocation): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(cacheKey(userId), JSON.stringify(loc));
  } catch {
    // storage full/unavailable — non-fatal
  }
  // The automatic light/dark theme needs coordinates before it knows who is
  // signed in — ThemeProvider sits above the session and also runs on the
  // signed-out pages — so a copy goes somewhere it can read without a user id.
  // Every path that caches a location comes through here, which is why this is
  // the one place it has to happen.
  try {
    writeThemeCoords({ lat: loc.lat, lng: loc.lng });
  } catch {
    // non-fatal: auto falls back to the system appearance setting
  }
}

export function clearCachedLocation(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(cacheKey(userId));
  } catch {
    // non-fatal
  }
}

// ─── Fetch / save ────────────────────────────────────────────────────────────

/**
 * Resolve the user's current location: explicit profile location first,
 * then birth location from their chart. Caches the result.
 */
export async function fetchUserLocation(userId: string): Promise<UserLocation | null> {
  // 1. Explicit location on profile
  try {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("location_lat, location_lng, location_label")
      .eq("id", userId)
      .maybeSingle();

    // Couldn't look. Not the same as "never set one", which would put someone
    // who has moved back in the town they were born in, sunrise and all.
    if (error) return getCachedLocation(userId);

    if (
      profile &&
      typeof profile.location_lat === "number" &&
      typeof profile.location_lng === "number"
    ) {
      const loc: UserLocation = {
        lat: profile.location_lat,
        lng: profile.location_lng,
        label: profile.location_label || "Your location",
        source: "profile",
      };
      cacheLocation(userId, loc);
      return loc;
    }
  } catch {
    // fall through to birth location
  }

  // 2. Birth location from chart. Users can have multiple chart rows
  // (historic duplicates), so take the most recent — .maybeSingle()
  // would error on duplicates and silently lose the location.
  try {
    const { data: chartRows } = await supabase
      .from("charts")
      .select("latitude, longitude, city_name, timezone")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1);

    const chart = chartRows?.[0];
    if (chart && typeof chart.latitude === "number" && typeof chart.longitude === "number") {
      const loc: UserLocation = {
        lat: chart.latitude,
        lng: chart.longitude,
        label: chart.city_name || "Your birth location",
        source: "birth",
        ...(typeof chart.timezone === "string" && chart.timezone.includes("/") ? { timeZone: chart.timezone } : {}),
      };
      cacheLocation(userId, loc);
      return loc;
    }
  } catch {
    // no chart either
  }

  return null;
}

/** Save an explicit current location to the user's profile. */
export async function saveUserLocation(
  userId: string,
  loc: { lat: number; lng: number; label: string }
): Promise<string | null> {
  const { error } = await supabase
    .from("profiles")
    .update({
      location_lat: loc.lat,
      location_lng: loc.lng,
      location_label: loc.label,
    })
    .eq("id", userId);

  if (error) return error.message;
  cacheLocation(userId, { ...loc, source: "profile" });
  return null;
}

// ─── Garden settings (account-synced) ────────────────────────────────────────
//
// The planting calendar's zip/zone are saved to the user's profile so they
// follow the account across devices. localStorage is kept as a synchronous
// cache and as the fallback when signed out.

export interface GardenSettings {
  zip: string;
  zone: string;
  /** Changed here and not on the account yet. */
  unsaved?: boolean;
}

const gardenCacheKey = (userId: string) => `mapped:garden:${userId}`;

export function getCachedGarden(userId: string): GardenSettings | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(gardenCacheKey(userId));
    if (!raw) return null;
    return JSON.parse(raw) as GardenSettings;
  } catch {
    return null;
  }
}

/** Read the account's saved garden zip/zone (null if none set yet). */
export async function fetchGardenSettings(userId: string): Promise<GardenSettings | null> {
  // A change that never reached the account goes up first, instead of the
  // account's older one coming down over it.
  const cached = getCachedGarden(userId);
  if (cached?.unsaved) {
    void saveGardenSettings(userId, { zip: cached.zip, zone: cached.zone });
    return cached;
  }
  try {
    const { data } = await supabase
      .from("profiles")
      .select("garden_zip, garden_zone")
      .eq("id", userId)
      .maybeSingle();
    if (data && (data.garden_zip || data.garden_zone)) {
      const g: GardenSettings = {
        zip: data.garden_zip || "",
        zone: data.garden_zone || "",
      };
      try {
        localStorage.setItem(gardenCacheKey(userId), JSON.stringify(g));
      } catch {
        // cache unavailable — non-fatal
      }
      return g;
    }
  } catch {
    // column missing / offline — caller falls back to localStorage/estimate
  }
  return null;
}

/** Persist part or all of the garden settings to the account (and cache). */
export async function saveGardenSettings(
  userId: string,
  patch: Partial<GardenSettings>
): Promise<void> {
  const current = getCachedGarden(userId) || { zip: "", zone: "" };
  const next: GardenSettings = { ...current, ...patch, unsaved: true };
  const keep = (g: GardenSettings) => {
    try {
      localStorage.setItem(gardenCacheKey(userId), JSON.stringify(g));
    } catch {
      // non-fatal
    }
  };
  keep(next);
  try {
    const payload: Record<string, string> = {};
    if (patch.zip !== undefined) payload.garden_zip = patch.zip;
    if (patch.zone !== undefined) payload.garden_zone = patch.zone;
    if (Object.keys(payload).length > 0) {
      const { error } = await supabase.from("profiles").update(payload).eq("id", userId);
      const now = getCachedGarden(userId);
      // Unless something newer was typed while this was on its way.
      if (!error && now?.zip === next.zip && now?.zone === next.zone) keep({ zip: next.zip, zone: next.zone });
    }
  } catch {
    // offline — the cache keeps it, marked unsaved, for the next visit
  }
}

// ─── Garden zone estimation ──────────────────────────────────────────────────

// [lat, lng, zone]. US zones from the 2023 USDA map; elsewhere the usual
// published equivalent. Held to 3a-10b, the range the planting lists cover.
const ZONE_POINTS: [number, number, string][] = [
  [40.7, -74.0, "7b"], [42.4, -71.1, "7a"], [40.0, -75.2, "7b"], [38.9, -77.0, "8a"], [33.7, -84.4, "8a"], [25.8, -80.2, "10b"], [28.5, -81.4, "10a"],
  [30.4, -84.3, "9a"], [30.0, -90.1, "9b"], [29.8, -95.4, "9b"], [30.3, -97.7, "9a"], [29.4, -98.5, "9a"], [29.8, -99.2, "8b"], [32.8, -96.8, "8b"],
  [31.8, -106.4, "8b"], [35.2, -101.8, "7a"], [27.8, -97.4, "10a"], [26.2, -98.2, "10a"], [39.7, -105.0, "6a"], [35.7, -105.9, "6b"], [35.1, -106.6, "7b"],
  [33.4, -112.1, "10a"], [32.2, -110.9, "9b"], [35.2, -111.7, "6b"], [36.2, -115.1, "9b"], [39.5, -119.8, "7b"], [34.1, -118.2, "10b"], [32.7, -117.2, "10b"],
  [37.8, -122.4, "10b"], [38.6, -121.5, "9b"], [36.7, -119.8, "9b"], [45.5, -122.7, "9a"], [44.1, -121.3, "6b"], [47.6, -122.3, "9a"], [47.7, -117.4, "7a"],
  [43.6, -116.2, "7b"], [46.6, -112.0, "5a"], [45.8, -108.5, "5b"], [40.8, -111.9, "7b"], [41.1, -104.8, "6a"], [45.0, -93.3, "5a"], [46.8, -92.1, "4b"],
  [41.9, -87.6, "6b"], [42.3, -83.0, "6b"], [44.8, -85.6, "6a"], [41.5, -81.7, "7a"], [40.0, -83.0, "6b"], [39.8, -86.2, "6b"], [38.6, -90.2, "7a"],
  [36.2, -86.8, "7b"], [38.3, -85.8, "7a"], [35.1, -90.0, "8a"], [33.5, -86.8, "8a"], [35.8, -78.6, "8a"], [35.2, -80.8, "8a"], [35.6, -82.6, "7b"],
  [32.8, -79.9, "9a"], [37.5, -77.4, "8a"], [43.7, -70.3, "6a"], [44.5, -73.2, "5b"], [43.0, -71.5, "6a"], [42.9, -78.9, "6b"], [40.4, -80.0, "6b"],
  [46.9, -96.8, "4a"], [43.5, -96.7, "5a"], [41.3, -95.9, "5b"], [41.6, -93.6, "5b"], [39.1, -94.6, "6b"], [37.7, -97.3, "7a"], [35.5, -97.5, "7b"],
  [34.7, -92.3, "8a"], [32.3, -90.2, "8b"], [43.1, -89.4, "5b"], [43.0, -87.9, "6a"], [61.2, -149.9, "5a"], [64.8, -147.7, "3a"], [58.3, -134.4, "7a"],
  [21.3, -157.9, "10b"], [18.4, -66.1, "10b"],
  [43.7, -79.4, "7a"], [45.5, -73.6, "6a"], [45.4, -75.7, "5b"], [49.3, -123.1, "9a"], [51.0, -114.1, "4a"], [53.5, -113.5, "4a"], [49.9, -97.1, "3b"], [44.6, -63.6, "6b"],
  [19.4, -99.1, "10a"], [20.7, -103.3, "10b"], [25.7, -100.3, "9b"], [51.5, -0.1, "9b"], [53.5, -2.2, "9a"], [55.9, -3.2, "8b"], [53.3, -6.3, "9b"],
  [48.9, 2.4, "9a"], [43.3, 5.4, "9b"], [40.4, -3.7, "9a"], [41.4, 2.2, "10a"], [38.7, -9.1, "10b"], [41.9, 12.5, "9b"], [45.5, 9.2, "8b"],
  [52.5, 13.4, "8a"], [48.1, 11.6, "7b"], [52.4, 4.9, "8b"], [55.7, 12.6, "8a"], [59.9, 10.8, "6b"], [59.3, 18.1, "7a"], [60.2, 24.9, "6b"], [64.1, -21.9, "7b"], [69.6, 18.9, "7b"],
  [52.2, 21.0, "7a"], [50.1, 14.4, "7b"], [47.5, 19.0, "7b"], [44.4, 26.1, "7a"], [50.5, 30.5, "6a"], [55.8, 37.6, "5a"], [38.0, 23.7, "10a"], [41.0, 29.0, "9a"],
  [31.8, 35.2, "9b"], [30.0, 31.2, "10b"], [28.6, 77.2, "10a"], [35.7, 139.7, "9b"], [37.6, 127.0, "7a"], [39.9, 116.4, "7b"], [31.2, 121.5, "9a"],
  [-33.9, 151.2, "10b"], [-37.8, 145.0, "10a"], [-35.3, 149.1, "8b"], [-34.9, 138.6, "10b"], [-32.0, 115.9, "10b"], [-42.9, 147.3, "9b"],
  [-36.8, 174.8, "10a"], [-41.3, 174.8, "10a"], [-43.5, 172.6, "9a"], [-45.9, 170.5, "9b"], [-33.9, 18.4, "10b"], [-26.2, 28.0, "9b"],
  [-34.6, -58.4, "10a"], [-33.4, -70.7, "9b"], [-54.8, -68.3, "7b"], [-23.5, -46.6, "10b"],
];

/**
 * A starting guess at the garden zone, which people can change on the page.
 * It takes the nearest known city: latitude alone put Seattle in 4b (it is 9a)
 * and London in 4b too. Far from every city below, latitude is still used.
 */
export function estimateGardenZone(lat: number, lng?: number): string {
  if (typeof lng === "number") {
    let best = Infinity;
    let zone = "";
    for (const [a, o, z] of ZONE_POINTS) {
      const dx = (((lng - o + 540) % 360) - 180) * Math.cos((lat * Math.PI) / 180);
      const d = Math.hypot(lat - a, dx);
      if (d < best) { best = d; zone = z; }
    }
    if (best < 6) return zone;
  }
  const abs = Math.abs(lat);
  if (abs >= 47) return "4b";
  if (abs >= 44) return "5a";
  if (abs >= 42) return "5b";
  if (abs >= 40) return "6a";
  if (abs >= 38) return "6b";
  if (abs >= 36) return "7a";
  if (abs >= 34) return "7b";
  if (abs >= 32) return "8a";
  if (abs >= 30) return "8b";
  if (abs >= 28) return "9a";
  if (abs >= 26) return "9b";
  return "10a";
}

/**
 * A place's IANA zone from /api/timezone (the zone boundaries live on the
 * server). Null offline or on any failure; the caller then tells times on the
 * device's clock, as before.
 */
export async function fetchPlaceTimeZone(lat: number, lng: number, timeoutMs = 6000): Promise<string | null> {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(`/api/timezone?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`, ctrl ? { signal: ctrl.signal } : undefined);
    if (!res.ok) return null;
    const body = await res.json();
    return typeof body?.timezone === "string" && body.timezone.includes("/") ? body.timezone : null;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
