"use client";

/**
 * The signed-in person's saved location (profile), the same source the mobile
 * Almanac reads. Cached value first, then the fresh one. null when signed out
 * or nothing is saved, so callers fall back to DEFAULT_COORDS exactly as the
 * Almanac does.
 *
 * Before this, desktop pages called getTodaySky() with no coordinates and
 * always showed Austin's sunrise and sunset, so the desktop Home and the
 * mobile Almanac disagreed for the same account.
 */
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getCachedLocation, fetchUserLocation, type UserLocation } from "@/lib/userLocation";

export function useSavedLocation(): UserLocation | null {
  const [loc, setLoc] = useState<UserLocation | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const uid = session?.user?.id;
        if (!uid || cancelled) return;
        const cached = getCachedLocation(uid);
        if (cached && !cancelled) setLoc(cached);
        const fresh = await fetchUserLocation(uid);
        if (fresh && !cancelled) setLoc(fresh);
      } catch {
        // signed out or offline: callers use DEFAULT_COORDS
      }
    })();
    return () => { cancelled = true; };
  }, []);
  return loc;
}
