"use client";

/**
 * Maps Tab — your relationship map.
 *
 * Visual scrollable map with You at center and category nodes:
 * Family, Partner, Friends, City.
 * Tap a category to expand its members. Tap a member to see synastry.
 * Family section includes "Generate Family Analysis" for strengths & patterns.
 */

import React, { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { localDay } from "@/lib/localDay";
import { useRouter } from "next/navigation";
import { useTheme } from "@/components/ThemeProvider";
import { useIsDesktop } from "@/lib/useIsDesktop";
import { supabase } from "@/lib/supabase";
import { distanceToLine } from "@/lib/astro/lineDistance";
import { calculateChart } from "@/lib/astro/calculateChart";
import { birthTimeToUtcHour, isResolvedZone } from "@/lib/astro/birthTimezone";
import { fetchBirthTimezone, fillConnectionZones } from "@/lib/chartSystemSync";
import { SYNASTRY_VERSION, calculateSynastry } from "@/lib/astro/calculateSynastry";
import { buildConnectionReading, type ConnectionReading, type Relationship } from "@/lib/astro/connectionReading";
import { balanceOf, toneOf } from "@/lib/astro/linkRules";
import { moonSignRange, signRange } from "@/lib/astro/moonRange";
import PersonPage, { type PersonTab } from "./person/PersonPage";
import YouPage, { type YouTab } from "./person/YouPage";
import { leading, yourReads } from "./person/YourTransits";
import { withoutMoon } from "./person/TransitsTab";
import type { Asp, Body, Cusp, Person, Transit } from "./person/types";
import { usePaywall } from "@/hooks/usePaywall";
import { useTier } from "@/components/TierProvider";
import { useBirthTime } from "@/components/BirthTimeProvider";
import { TierBPlaceholder } from "@/components/BirthTimeCue";
import { SIGN_FULL } from "@/lib/knowledge";
import InfoTip from "@/components/InfoTip";
import CitySearch, { type LocationResult } from "@/components/CitySearch";
import { generateYearSummary } from "@/lib/solar-return-interpretations";
import { getLordOfTheYear } from "@/lib/rulers";
import ShareCard from "@/components/ShareCard";
import ExportButton from "@/components/ExportButton";
import { WORLD_COUNTRY_PATHS } from "@/lib/worldPaths";
import { getCachedLocation, fetchUserLocation } from "@/lib/userLocation";
import { DEFAULT_COORDS } from "@/lib/celestialMechanics";
import ConnectionsLanding from "./ConnectionsLanding";
import { chartCalcParams, chartSystemFromChart, chartSystemFromRow, type ChartSystem } from "@/lib/astro/vedic/system";

/* ═══════════════════════════════════════════
   Error Boundary — catches rendering crashes
   ═══════════════════════════════════════════ */
class DetailErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset: () => void },
  { error: Error | null; stack: string }
> {
  constructor(props: { children: React.ReactNode; onReset: () => void }) {
    super(props);
    this.state = { error: null, stack: "" };
  }
  static getDerivedStateFromError(error: Error) {
    return { error, stack: "" };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[DetailErrorBoundary] Render crash:", error, "\nStack:", error.stack, "\nComponent:", info.componentStack);
    this.setState({ stack: (error.stack || "") + "\n\nComponent tree:" + (info.componentStack || "") });
  }
  render() {
    if (this.state.error) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
          <p className="text-secondary text-sm mb-2">Something went wrong loading this chart.</p>
          <p className="text-muted text-xs mb-4 max-w-sm break-words">Try going back and reopening. If it keeps happening, report it in Account settings.</p>
          <button
            onClick={() => { this.setState({ error: null, stack: "" }); this.props.onReset(); }}
            className="px-5 py-2 rounded-full bg-terracotta text-cream text-sm font-medium"
          >
            Back to your map
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ═══════════════════════════════════════════
   Types
   ═══════════════════════════════════════════ */

interface Connection {
  id: string;
  name: string;
  relationship: string;
  category: string;
  birth_date: string;
  birth_time: string | null;
  unknown_time: boolean;
  city_name: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
  big_three: { sun: string; moon: string; rising: string } | null;
  planets: Planet[] | null;
  houses: unknown[] | null;
  aspects: unknown[] | null;
  special_points: SpecialPoint[] | null;
  midheaven: unknown | null;
  synastry: SynastryData | null;
}

interface Planet {
  name: string;
  sign: string;
  signNum: number;
  position: number;
  absPosition: number;
  house: string | null;
  retrograde: boolean;
}

interface SpecialPoint {
  name: string;
  sign: string;
  signNum: number;
  position: number;
  absPosition: number;
  house: string | null;
  retrograde: boolean;
}

interface SynastryData {
  crossAspects: CrossAspect[];
  fatedContacts: CrossAspect[];
  themes: { title: string; summary: string; score?: number; link?: { p1Name: string; p2Name: string; aspect: string } }[];
  harmony: number;
  tension: number;
  totalAspects: number;
}

interface CrossAspect {
  p1Name: string;
  p1Sign: string;
  p2Name: string;
  p2Sign: string;
  aspect: string;
  orb: number;
  fated?: boolean;
  fatedReason?: string;
  fatedCategory?: string;
  fatedCategoryLabel?: string;
  fatedKeywords?: string[];
  fatedWeight?: number;
}

interface UserChart {
  planets: Planet[];
  specialPoints: SpecialPoint[];
  houses?: { number: number; sign: string; signNum: number; position: number; absPosition: number }[];
  bigThree: { sun: string; moon: string; rising: string };
  birthDate?: string;
  birthTime?: string;
  /** No birth time was given, so "12:00" is a placeholder and the angles are unknown. */
  unknownTime?: boolean;
  /** Where the chart was cast — the first star on the places branch. */
  cityName?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  zodiacSystem?: string;
  ayanamsa?: string;
  houseSystem?: string;
  nodeType?: string;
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

interface ParentProfile {
  role: string;
  name: string;
  bigThree: string; // e.g. "Taurus Sun · Taurus Moon · Cap Rising"
  shadows: { label: string; planet: string; description: string }[];
  gifts: { label: string; planet: string; description: string }[];
  frictionWithYou: { label: string; source: string; description: string }[];
  harmonyWithYou: { label: string; source: string; description: string }[];
}

interface FamilyAnalysis {
  parentProfiles: ParentProfile[];
  siblingNotes: { trait: string; source: string; description: string }[];
}

interface TimelineEntry {
  id: string;
  cityName: string;
  lat: number;
  lng: number;
  startDate: string; // YYYY-MM-DD or just YYYY
  endDate: string;   // YYYY-MM-DD or "present"
}

interface TransitAspect {
  transitPlanet: string;
  transitSign: string;
  transitRetrograde: boolean;
  natalPlanet: string;
  natalSign: string;
  natalHouse: string | null;
  transitHouse: number;
  aspect: string;
  orb: number;
  /** Natal points in the same patch of sky that this transit hits identically. */
  alsoNatal?: string[];
  startDate?: string;
  exactDate?: string;
  endDate?: string;
}

interface TransitData {
  transitDate: string;
  transitPlanets: { name: string; sign: string; position: number; absPosition: number; retrograde: boolean }[];
  transitAspects: TransitAspect[];
}

/* ═══════════════════════════════════════════
   Compatibility Algorithm
   ═══════════════════════════════════════════ */

// Aspect weights for romantic compatibility scoring
/* ═══════════════════════════════════════════
   Data sanitizer — ensures connection data is safe to render
   ═══════════════════════════════════════════ */

// Sign → zodiac index (0–11), accepting both 3-letter and full names, so we can
// rebuild an absolute ecliptic longitude when a stored record is missing it.
const SIGN_TO_IDX: Record<string, number> = (() => {
  const abbr = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"];
  const full = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
  const m: Record<string, number> = {};
  abbr.forEach((s, i) => { m[s] = i; });
  full.forEach((s, i) => { m[s] = i; });
  return m;
})();

/**
 * Resolve an absolute longitude (0–360). If the stored absPosition is missing,
 * non-numeric, or a suspicious 0, rebuild it from sign + degree-in-sign. Returns
 * NaN when it can't be resolved (caller drops those). Without this, a bad record
 * collapsed every natal point to 0° Aries — making every person's transits identical.
 */
function resolveAbs(sign: unknown, position: unknown, absPosition: unknown): number {
  const pos = typeof position === "number" && isFinite(position) ? position : 0;
  if (typeof absPosition === "number" && isFinite(absPosition) && absPosition !== 0) return absPosition;
  const idx = typeof sign === "string" ? SIGN_TO_IDX[sign] : undefined;
  if (idx != null) return idx * 30 + pos;
  return typeof absPosition === "number" && isFinite(absPosition) ? absPosition : NaN;
}

function sanitizeConnection(conn: Connection): Connection {
  const safeNum = (v: unknown): number => (typeof v === "number" && isFinite(v) ? v : 0);
  const safeStr = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : String(v ?? fallback));

  // Ensure all string fields are actually strings (Supabase JSONB can return unexpected types)
  const name = safeStr(conn.name, "Unknown");
  const relationship = safeStr(conn.relationship, "friend");
  const category = safeStr(conn.category, "friend");
  const birth_date = safeStr(conn.birth_date, "2000-01-01");
  const birth_time = conn.birth_time != null ? safeStr(conn.birth_time) : null;
  const city_name = conn.city_name != null ? safeStr(conn.city_name) : null;

  // Sanitize big_three
  let big_three = conn.big_three;
  if (big_three && typeof big_three === "object") {
    big_three = {
      sun: safeStr(big_three.sun, "Ari"),
      moon: safeStr(big_three.moon, "Ari"),
      rising: safeStr(big_three.rising, ""),
    };
  }

  // Convert numeric house (1-12) back to the string format the rest of the app expects
  const HOUSE_WORDS = ["First","Second","Third","Fourth","Fifth","Sixth","Seventh","Eighth","Ninth","Tenth","Eleventh","Twelfth"];
  const normalizeHouse = (h: unknown): string | null => {
    if (h == null) return null;
    if (typeof h === "number" && h >= 1 && h <= 12) return `${HOUSE_WORDS[h - 1]}_House`;
    if (typeof h === "string") return h;
    return null;
  };

  // Sanitize planets — rebuild absPosition from sign+degree when missing so a
  // bad record doesn't collapse every planet to 0° Aries (which made everyone's
  // transits identical). Drop planets we genuinely can't resolve.
  const planets = Array.isArray(conn.planets)
    ? conn.planets.filter(p => p && typeof p.name === "string" && typeof p.sign === "string")
        .map(p => ({ ...p, absPosition: resolveAbs(p.sign, p.position, p.absPosition), position: safeNum(p.position), house: normalizeHouse(p.house) }))
        .filter(p => Number.isFinite(p.absPosition))
    : null;

  // Sanitize houses — same absPosition reconstruction so transit house
  // placement isn't thrown off by zeroed cusps.
  const houses = Array.isArray(conn.houses)
    ? (conn.houses as any[]).filter(h => h && typeof h.sign === "string")
        .map(h => ({ ...h, absPosition: resolveAbs(h.sign, h.position, h.absPosition), position: safeNum(h.position) }))
        .filter(h => Number.isFinite(h.absPosition))
    : null;

  // Sanitize special_points — same house normalization as planets
  const special_points = Array.isArray(conn.special_points)
    ? conn.special_points.filter((sp: any) => sp && typeof sp.name === "string")
        .map((sp: any) => ({ ...sp, absPosition: safeNum(sp.absPosition), position: safeNum(sp.position), house: normalizeHouse(sp.house) }))
    : conn.special_points;

  // Sanitize synastry
  let synastry = conn.synastry;
  if (synastry) {
    synastry = {
      ...synastry,
      crossAspects: Array.isArray(synastry.crossAspects) ? synastry.crossAspects : [],
      themes: Array.isArray(synastry.themes) ? synastry.themes : [],
      fatedContacts: Array.isArray(synastry.fatedContacts) ? synastry.fatedContacts : [],
      harmony: typeof synastry.harmony === "number" ? synastry.harmony : 0,
      tension: typeof synastry.tension === "number" ? synastry.tension : 0,
      totalAspects: typeof synastry.totalAspects === "number" ? synastry.totalAspects : 0,
    };
  }

  return { ...conn, name, relationship, category, birth_date, birth_time, city_name, big_three, planets, houses, special_points, synastry };
}

/* ═══════════════════════════════════════════
   Constants
   ═══════════════════════════════════════════ */

/** What the form says when the database refused. Nothing on screen has changed. */
/** The birthday year someone is in: this year's once their birthday has come, last year's until then. */
const birthdayYear = (birthDate?: string | null) => {
  const today = localDay(), y = Number(today.slice(0, 4));
  return birthDate && today.slice(5) < birthDate.slice(5) ? y - 1 : y;
};

/** "Cap" as "Capricorn". */
const signWord = (code?: string | null) => (code ? SIGN_FULL[code] || code : "");

/**
 * With no birth time the start of a birthday year is known only to within half
 * a day, and its Moon moves up to eight degrees in that. Near the edge of a sign
 * it could be in either, so it is left out rather than stated.
 */
function hedgeReturnMoon<T extends Record<string, any>>(data: T): T {
  const at = data?.planets?.find((p: { name: string }) => p.name === "Moon")?.absPosition;
  if (!data?.unknownTime || at == null || (at % 30 > 8 && at % 30 < 22)) return data;
  return { ...data, bigThree: { ...data.bigThree, moon: "" } };
}

/** Why a stay's dates can't be right, or null. An empty end means they still live there. */
const datesProblem = (from: string, to: string) =>
  from > localDay() ? "Check the start date. It can\u2019t be in the future."
    : to && to < from ? "The end date is before the start date." : null;

const notSaved = (name: string) =>
  `We couldn\u2019t save ${name.trim() || "this person"}. Check your connection and try again. Nothing on your map has changed.`;

/** What a form says when a save or a calculation didn't go through. */
const formTrouble = (err: unknown) =>
  err instanceof TypeError ? "That didn\u2019t go through. Check your connection and try again."
    : err instanceof Error ? err.message : "Something went wrong. Try again.";

/** What is wrong with the form, or null when it can be sent. */
function formProblem(f: { name: string; relationship: string; birthDate: string; lat: number | null; lng: number | null }): string | null {
  if (!f.name.trim() || !f.relationship || !f.birthDate) return "Name, relationship, and birth date are required.";
  if (f.birthDate > localDay()) return "Check the birth date. It can't be in the future.";
  if (f.birthDate < "1800-01-01") return "Check the birth date. Charts go back to the year 1800.";
  if (f.lat == null || f.lng == null) return "Please select a birth city.";
  return null;
}

const RELATIONSHIP_OPTIONS: { value: string; label: string; category: string }[] = [
  { value: "partner", label: "Partner", category: "partner" },
  { value: "mother", label: "Mother", category: "family" },
  { value: "father", label: "Father", category: "family" },
  { value: "sister", label: "Sister", category: "family" },
  { value: "brother", label: "Brother", category: "family" },
  { value: "child", label: "Child", category: "family" },
  { value: "niece", label: "Niece", category: "family" },
  { value: "nephew", label: "Nephew", category: "family" },
  { value: "godchild", label: "Godchild", category: "family" },
  { value: "grandmother", label: "Grandmother", category: "family" },
  { value: "grandfather", label: "Grandfather", category: "family" },
  { value: "aunt", label: "Aunt", category: "family" },
  { value: "uncle", label: "Uncle", category: "family" },
  { value: "friend", label: "Friend", category: "friend" },
];


// Relationships that belong to "Your Circle" (the family you're building)
const CIRCLE_RELATIONSHIPS = ["partner", "child", "godchild"];
// Everything else in family category is "Origin Family" (where you come from)
const ORIGIN_RELATIONSHIPS = ["mother", "father", "sister", "brother", "grandmother", "grandfather", "aunt", "uncle", "niece", "nephew"];

/** No birth time was given for this person, so the chart was cast for noon. */
function timeMissing(conn: { unknown_time?: boolean | null; birth_time?: string | null }): boolean {
  return !!conn.unknown_time || !conn.birth_time;
}

/**
 * A person's Moon sign, or both candidates when the birth time is unknown and
 * the Moon changed sign that day (it does on nearly half of all dates).
 */
function moonText(conn: Connection, sys: { zodiacSystem?: string; ayanamsa?: string } | null): string {
  const sign = conn.big_three?.moon;
  const full = (x: string) => SIGN_FULL[x] || x;
  if (!timeMissing(conn) || conn.latitude == null || conn.longitude == null) return sign ? full(sign) : "";
  try {
    const r = moonSignRange({
      birthDate: conn.birth_date, latitude: conn.latitude, longitude: conn.longitude, timezone: conn.timezone,
      zodiacSystem: sys?.zodiacSystem, ayanamsa: (sys?.ayanamsa as "lahiri" | "krishnamurti" | "raman" | undefined) ?? null,
    });
    if (r) return r.changesSign ? `${full(r.start)} or ${full(r.end)}` : full(r.start);
  } catch { /* fall through to the sign on the chart */ }
  return sign ? full(sign) : "";
}

/** The Sun, Mercury, Venus or Mars, when it changed sign on a birth date with no time. Usually none did. */
function unsureSigns(
  date: string | null | undefined, latitude: number | null | undefined, longitude: number | null | undefined,
  sys: { zodiacSystem?: string; ayanamsa?: string } | null, timezone?: string | null,
): { planet: string; label: string }[] {
  if (!date || latitude == null || longitude == null) return [];
  return (["Sun", "Mercury", "Venus", "Mars"] as const).flatMap((planet) => {
    try {
      const r = signRange(planet, {
        birthDate: date, latitude, longitude, timezone,
        zodiacSystem: sys?.zodiacSystem, ayanamsa: (sys?.ayanamsa as "lahiri" | "krishnamurti" | "raman" | undefined) ?? null,
      });
      return r?.changesSign ? [{ planet, label: `${SIGN_FULL[r.start] || r.start} or ${SIGN_FULL[r.end] || r.end}` }] : [];
    } catch { return []; }
  });
}

/** The same links at the same distances, whatever else the saved copy holds. */
function sameComparison(a: SynastryData | null | undefined, b: SynastryData): boolean {
  const id = (s: SynastryData) => JSON.stringify([(s as { version?: number }).version ?? 0, s.crossAspects.map((l) => [l.p1Name, l.p2Name, l.aspect, l.orb])]);
  return !!a && Array.isArray(a.crossAspects) && id(a) === id(b);
}

// Compute a chart's Vertex (fated point) from birth data. Returns null when the
// birth time is unknown or data is incomplete — synastry then simply skips it.
function chartVertex(
  birthDate?: string | null, birthTime?: string | null,
  latitude?: number | null, longitude?: number | null,
  unknownTime?: boolean | null, zodiacSystem?: string | null, ayanamsa?: string | null,
  timezone?: string | null,
): { sign: string; absPosition: number } | null {
  if (!birthDate || !birthTime || latitude == null || longitude == null || unknownTime) return null;
  try {
    const c = calculateChart({
      name: "",
      birthDate,
      birthTime,
      latitude,
      longitude,
      timezone,
      zodiacSystem: (zodiacSystem as "tropical" | "sidereal") || "tropical",
      ...(zodiacSystem === "sidereal" ? { ayanamsa: (ayanamsa as "lahiri" | "krishnamurti" | "raman") || "lahiri" } : {}),
    }) as { vertex?: { sign: string; absPosition: number } | null };
    return c.vertex ?? null;
  } catch {
    return null;
  }
}

/** The reader's own Vertex. An unknown birth time is stored as noon, so check the flag. */
function userVertex(chart: UserChart): { sign: string; absPosition: number } | null {
  return chartVertex(
    chart.birthDate, chart.birthTime, chart.latitude, chart.longitude,
    chart.unknownTime, chart.zodiacSystem, chart.ayanamsa, chart.timezone,
  );
}

function elementBg(sign: string): string {
  if (["Ari", "Leo", "Sag"].includes(sign)) return "bg-terracotta/8 border-terracotta/25";
  if (["Tau", "Vir", "Cap"].includes(sign)) return "bg-sage/8 border-sage/25";
  if (["Gem", "Lib", "Aqu"].includes(sign)) return "bg-amber/8 border-amber/25";
  return "bg-ink/8 border-ink/25";
}

/* ═══════════════════════════════════════════
   Helpers
   ═══════════════════════════════════════════ */


/**
 * When the Sun returns, on the clocks where the return is cast. The API's
 * returnDate/returnTime are UT; returnLocal is the same instant in the
 * location's zone. Without a birth time the instant is only known to within
 * a day, so only the date is shown.
 */
function solarReturnWhen(sr: Record<string, unknown>): string {
  const local = sr.returnLocal as { date: string; time: string; zone: string; abbreviation: string | null } | undefined;
  const d = new Date(`${local?.date ?? String(sr.returnDate)}T12:00:00`);
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const date = `${dayNames[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  if (sr.unknownTime) return date;
  const time = local ? `${local.time} ${local.abbreviation ?? local.zone.replace(/_/g, " ")}` : `${String(sr.returnTime)} UT`;
  return `${date} at ${time}`;
}

/** The same, on a 12-hour clock. */
const returnWords = (sr: Record<string, unknown>) => solarReturnWhen(sr).replace(/ at (\d{1,2}):(\d{2})/, (_, h, m) => ` at ${Number(h) % 12 || 12}:${m} ${Number(h) < 12 ? "AM" : "PM"}`);

/* ═══════════════════════════════════════════
   Timeline — planet line synopsis per location
   ═══════════════════════════════════════════ */

/** What it means to live near a planet's line */
const PLANET_LIVING_SYNOPSIS: Record<string, { theme: string; synopsis: string }> = {
  Sun: { theme: "Identity & Visibility", synopsis: "This was a place where you felt most like yourself — or were pushed to figure out who that was. Your confidence, visibility, and sense of purpose were amplified here. People noticed you." },
  Moon: { theme: "Emotional Life & Belonging", synopsis: "This place shaped your emotional landscape. It felt like home in some deep way, or it stirred up everything you needed to process about home, family, and safety. Your inner world was loud here." },
  Mercury: { theme: "Communication & Learning", synopsis: "Your mind was active here — new ideas, new connections, new ways of thinking. This was a place of learning, conversation, and mental stimulation. Information flowed to you easily." },
  Venus: { theme: "Love, Beauty & Pleasure", synopsis: "This was a place of attraction — you were drawn to the culture, the aesthetics, the social life. Relationships flourished here. You felt more beautiful, more connected, more alive to pleasure." },
  Mars: { theme: "Drive, Conflict & Energy", synopsis: "This place lit a fire under you. Your ambition, competitive edge, and physical energy were all heightened. It may have also brought conflict or impatience — everything felt more urgent here." },
  Jupiter: { theme: "Luck, Growth & Expansion", synopsis: "This was an expansive place for you. Opportunities came more easily, your worldview grew, and things felt possible. Abundance, travel, education, and optimism were all amplified." },
  Saturn: { theme: "Discipline, Structure & Challenges", synopsis: "This place tested you and made you grow up. Hard work, responsibility, and structure were the themes. It may have felt heavy at times, but the things you built here lasted." },
  Uranus: { theme: "Freedom, Disruption & Awakening", synopsis: "This place shook things up. Your sense of independence, your need for change, and your willingness to break from convention were all activated. Life here was unpredictable but liberating." },
  Neptune: { theme: "Dreams, Creativity & Illusion", synopsis: "This was a dreamy, creative, and sometimes confusing place. Boundaries blurred — between work and art, between you and others, between reality and fantasy. Inspiration was high, but so was fog." },
  Pluto: { theme: "Transformation & Power", synopsis: "This place transformed you at a deep level. Power dynamics, intensity, and the need to shed old versions of yourself were all present. You left this place a different person than when you arrived." },
};

/** Get synopsis for a location based on nearby planetary lines */
function getLocationSynopsis(lat: number, lng: number, lines: AstroLine[]): { planet: string; angle: string; dist: number; theme: string; synopsis: string }[] {
  const nearby: { planet: string; angle: string; dist: number; theme: string; synopsis: string }[] = [];

  for (const line of lines) {
    const dist = distanceToLine(lat, lng, line.points);
    if (dist > 15) continue; // Only count lines within 15 degrees

    const info = PLANET_LIVING_SYNOPSIS[line.planet];
    if (!info) continue;

    // Avoid duplicates — only keep the closest angle for each planet
    const existing = nearby.find(n => n.planet === line.planet);
    if (existing && existing.dist <= dist) continue;
    if (existing) {
      const idx = nearby.indexOf(existing);
      nearby[idx] = { planet: line.planet, angle: line.angle, dist, ...info };
    } else {
      nearby.push({ planet: line.planet, angle: line.angle, dist, ...info });
    }
  }

  return nearby.sort((a, b) => a.dist - b.dist);
}

/** Timeline localStorage key — scoped per user */
const TIMELINE_LS_KEY_BASE = "mapped_timeline";

function getTimelineKey(uid?: string | null): string {
  return uid ? `${TIMELINE_LS_KEY_BASE}:${uid}` : TIMELINE_LS_KEY_BASE;
}

function loadTimeline(uid?: string | null): TimelineEntry[] {
  try {
    const raw = localStorage.getItem(getTimelineKey(uid));
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveTimeline(entries: TimelineEntry[], uid?: string | null) {
  try { localStorage.setItem(getTimelineKey(uid), JSON.stringify(entries)); } catch { /* ignore */ }
}

/** Family analysis is persisted per user, keyed to a signature of the family
 * members — so it's saved once and only regenerated when the family changes. */
const familyKey = (uid?: string | null) => `mapped:familyAnalysis:${uid || "anon"}`;
const familyMembers = (conns: Connection[]) => conns.filter((c) => c.category === "family");
function familySignature(conns: Connection[]): string {
  // The version is part of it, so notes made by older rules are offered again.
  return `${SYNASTRY_VERSION}|` + familyMembers(conns)
    .map((c) => `${c.id}:${c.relationship}:${c.birth_date}:${c.birth_time || ""}`)
    .sort()
    .join("|");
}
type SavedFamily = { sig: string; analysis: FamilyAnalysis };

/* ═══════════════════════════════════════════
   Major Cities Database
   ═══════════════════════════════════════════ */

interface MajorCity {
  name: string;
  date: string; // YYYY-MM-DD founding/incorporation
  sun: string;  // 3-letter sign abbreviation
  lat: number;
  lng: number;
  country: string; // display label for filtering
}

// Sun sign derived from founding date. These are real incorporation/founding dates.
const MAJOR_CITIES: MajorCity[] = [
  // ── United States ──
  { name: "New York City", date: "1898-01-01", sun: "Cap", lat: 40.7128, lng: -74.006, country: "US" },
  { name: "Los Angeles", date: "1850-04-04", sun: "Ari", lat: 34.0522, lng: -118.2437, country: "US" },
  { name: "Chicago", date: "1837-03-04", sun: "Pis", lat: 41.8781, lng: -87.6298, country: "US" },
  { name: "Houston", date: "1837-06-05", sun: "Gem", lat: 29.7604, lng: -95.3698, country: "US" },
  { name: "Phoenix", date: "1881-02-25", sun: "Pis", lat: 33.4484, lng: -112.074, country: "US" },
  { name: "Philadelphia", date: "1701-10-25", sun: "Sco", lat: 39.9526, lng: -75.1652, country: "US" },
  { name: "San Antonio", date: "1837-05-05", sun: "Tau", lat: 29.4241, lng: -98.4936, country: "US" },
  { name: "San Diego", date: "1850-03-27", sun: "Ari", lat: 32.7157, lng: -117.1611, country: "US" },
  { name: "Dallas", date: "1856-02-02", sun: "Aqu", lat: 32.7767, lng: -96.797, country: "US" },
  { name: "San Francisco", date: "1850-04-15", sun: "Ari", lat: 37.7749, lng: -122.4194, country: "US" },
  { name: "Austin", date: "1839-12-27", sun: "Cap", lat: 30.2672, lng: -97.7431, country: "US" },
  { name: "Seattle", date: "1869-12-02", sun: "Sag", lat: 47.6062, lng: -122.3321, country: "US" },
  { name: "Denver", date: "1861-11-07", sun: "Sco", lat: 39.7392, lng: -104.9903, country: "US" },
  { name: "Nashville", date: "1806-12-29", sun: "Cap", lat: 36.1627, lng: -86.7816, country: "US" },
  { name: "Portland", date: "1851-02-08", sun: "Aqu", lat: 45.5152, lng: -122.6784, country: "US" },
  { name: "Miami", date: "1896-07-28", sun: "Leo", lat: 25.7617, lng: -80.1918, country: "US" },
  { name: "Atlanta", date: "1847-12-29", sun: "Cap", lat: 33.749, lng: -84.388, country: "US" },
  { name: "New Orleans", date: "1718-05-07", sun: "Tau", lat: 29.9511, lng: -90.0715, country: "US" },
  { name: "Minneapolis", date: "1867-03-01", sun: "Pis", lat: 44.9778, lng: -93.265, country: "US" },
  { name: "Boston", date: "1822-02-23", sun: "Pis", lat: 42.3601, lng: -71.0589, country: "US" },
  { name: "Las Vegas", date: "1911-05-15", sun: "Tau", lat: 36.1699, lng: -115.1398, country: "US" },
  { name: "Honolulu", date: "1907-04-30", sun: "Tau", lat: 21.3069, lng: -157.8583, country: "US" },

  // ── Canada ──
  { name: "Toronto", date: "1834-03-06", sun: "Pis", lat: 43.6532, lng: -79.3832, country: "Canada" },
  { name: "Vancouver", date: "1886-04-06", sun: "Ari", lat: 49.2827, lng: -123.1207, country: "Canada" },
  { name: "Montréal", date: "1832-06-05", sun: "Gem", lat: 45.5017, lng: -73.5673, country: "Canada" },

  // ── Mexico ──
  { name: "Mexico City", date: "1524-03-13", sun: "Pis", lat: 19.4326, lng: -99.1332, country: "Mexico" },

  // ── South America ──
  { name: "Buenos Aires", date: "1536-02-02", sun: "Aqu", lat: -34.6037, lng: -58.3816, country: "Argentina" },
  { name: "São Paulo", date: "1554-01-25", sun: "Aqu", lat: -23.5505, lng: -46.6333, country: "Brazil" },
  { name: "Rio de Janeiro", date: "1565-03-01", sun: "Pis", lat: -22.9068, lng: -43.1729, country: "Brazil" },
  { name: "Lima", date: "1535-01-18", sun: "Cap", lat: -12.0464, lng: -77.0428, country: "Peru" },
  { name: "Bogotá", date: "1538-08-06", sun: "Leo", lat: 4.711, lng: -74.0721, country: "Colombia" },
  { name: "Santiago", date: "1541-02-12", sun: "Aqu", lat: -33.4489, lng: -70.6693, country: "Chile" },
  { name: "Medellín", date: "1616-03-02", sun: "Pis", lat: 6.2442, lng: -75.5812, country: "Colombia" },
  { name: "Montevideo", date: "1724-12-24", sun: "Cap", lat: -34.9011, lng: -56.1645, country: "Uruguay" },

  // ── Europe ──
  { name: "London", date: "1189-10-08", sun: "Lib", lat: 51.5074, lng: -0.1278, country: "UK" },
  { name: "Paris", date: "0508-11-27", sun: "Sag", lat: 48.8566, lng: 2.3522, country: "France" },
  { name: "Berlin", date: "1237-10-28", sun: "Sco", lat: 52.52, lng: 13.405, country: "Germany" },
  { name: "Rome", date: "0753-04-21", sun: "Tau", lat: 41.9028, lng: 12.4964, country: "Italy" },
  { name: "Barcelona", date: "1249-04-11", sun: "Ari", lat: 41.3874, lng: 2.1686, country: "Spain" },
  { name: "Amsterdam", date: "1275-10-27", sun: "Sco", lat: 52.3676, lng: 4.9041, country: "Netherlands" },
  { name: "Lisbon", date: "1256-06-01", sun: "Gem", lat: 38.7223, lng: -9.1393, country: "Portugal" },
  { name: "Copenhagen", date: "1254-06-01", sun: "Gem", lat: 55.6761, lng: 12.5683, country: "Denmark" },
  { name: "Stockholm", date: "1252-08-01", sun: "Leo", lat: 59.3293, lng: 18.0686, country: "Sweden" },
  { name: "Vienna", date: "1221-06-01", sun: "Gem", lat: 48.2082, lng: 16.3738, country: "Austria" },
  { name: "Prague", date: "1348-04-07", sun: "Ari", lat: 50.0755, lng: 14.4378, country: "Czech Republic" },
  { name: "Athens", date: "1834-09-18", sun: "Vir", lat: 37.9838, lng: 23.7275, country: "Greece" },
  { name: "Istanbul", date: "0330-05-11", sun: "Tau", lat: 41.0082, lng: 28.9784, country: "Turkey" },
  { name: "Dublin", date: "1171-06-15", sun: "Gem", lat: 53.3498, lng: -6.2603, country: "Ireland" },
  { name: "Edinburgh", date: "1329-05-28", sun: "Gem", lat: 55.9533, lng: -3.1883, country: "UK" },
  { name: "Reykjavík", date: "1786-08-18", sun: "Leo", lat: 64.1466, lng: -21.9426, country: "Iceland" },

  // ── Africa ──
  { name: "Cape Town", date: "1652-04-06", sun: "Ari", lat: -33.9249, lng: 18.4241, country: "South Africa" },
  { name: "Marrakech", date: "1070-05-01", sun: "Tau", lat: 31.6295, lng: -7.9811, country: "Morocco" },
  { name: "Nairobi", date: "1899-07-01", sun: "Can", lat: -1.2921, lng: 36.8219, country: "Kenya" },
  { name: "Lagos", date: "1914-01-01", sun: "Cap", lat: 6.5244, lng: 3.3792, country: "Nigeria" },
  { name: "Cairo", date: "0969-07-06", sun: "Can", lat: 30.0444, lng: 31.2357, country: "Egypt" },
  { name: "Accra", date: "1877-03-28", sun: "Ari", lat: 5.6037, lng: -0.187, country: "Ghana" },
  { name: "Dar es Salaam", date: "1862-01-01", sun: "Cap", lat: -6.7924, lng: 39.2083, country: "Tanzania" },

  // ── Middle East ──
  { name: "Dubai", date: "1833-06-09", sun: "Gem", lat: 25.2048, lng: 55.2708, country: "UAE" },
  { name: "Tel Aviv", date: "1909-04-11", sun: "Ari", lat: 32.0853, lng: 34.7818, country: "Israel" },
  { name: "Beirut", date: "1888-01-01", sun: "Cap", lat: 33.8938, lng: 35.5018, country: "Lebanon" },

  // ── South & Southeast Asia ──
  { name: "Mumbai", date: "1661-09-21", sun: "Vir", lat: 19.076, lng: 72.8777, country: "India" },
  { name: "Delhi", date: "1911-12-12", sun: "Sag", lat: 28.6139, lng: 77.209, country: "India" },
  { name: "Bangalore", date: "1537-03-27", sun: "Ari", lat: 12.9716, lng: 77.5946, country: "India" },
  { name: "Bangkok", date: "1782-04-21", sun: "Tau", lat: 13.7563, lng: 100.5018, country: "Thailand" },
  { name: "Singapore", date: "1819-02-06", sun: "Aqu", lat: 1.3521, lng: 103.8198, country: "Singapore" },
  { name: "Bali", date: "1906-06-27", sun: "Can", lat: -8.3405, lng: 115.092, country: "Indonesia" },
  { name: "Hanoi", date: "1010-07-01", sun: "Can", lat: 21.0278, lng: 105.8342, country: "Vietnam" },
  { name: "Kathmandu", date: "0723-10-01", sun: "Lib", lat: 27.7172, lng: 85.324, country: "Nepal" },

  // ── East Asia ──
  { name: "Tokyo", date: "1868-07-17", sun: "Can", lat: 35.6762, lng: 139.6503, country: "Japan" },
  { name: "Kyoto", date: "0794-10-22", sun: "Lib", lat: 35.0116, lng: 135.7681, country: "Japan" },
  { name: "Seoul", date: "1394-10-28", sun: "Sco", lat: 37.5665, lng: 126.978, country: "South Korea" },
  { name: "Shanghai", date: "1927-07-07", sun: "Can", lat: 31.2304, lng: 121.4737, country: "China" },
  { name: "Hong Kong", date: "1842-08-29", sun: "Vir", lat: 22.3193, lng: 114.1694, country: "China" },
  { name: "Taipei", date: "1920-10-01", sun: "Lib", lat: 25.033, lng: 121.5654, country: "Taiwan" },

  // ── Oceania ──
  { name: "Sydney", date: "1842-07-20", sun: "Can", lat: -33.8688, lng: 151.2093, country: "Australia" },
  { name: "Melbourne", date: "1847-06-12", sun: "Gem", lat: -37.8136, lng: 144.9631, country: "Australia" },
  { name: "Auckland", date: "1871-04-24", sun: "Tau", lat: -36.8485, lng: 174.7633, country: "New Zealand" },
];

const COUNTRY_LIST = Array.from(new Set(MAJOR_CITIES.map(c => c.country))).sort();

// ─── Life Areas: astrocartography scoring by life question ───

type LifeAreaId = "destiny" | "love" | "money" | "healing" | "work" | "transformation" | "rest" | "adventure";

interface LifeArea {
  id: LifeAreaId;
  label: string;
  icon: string;
  question: string; // what the user is actually asking
  planets: Record<string, number>; // planet → weight (negative = penalizes)
  angles: Record<string, number>; // angle → multiplier
  relevantLines: { planet: string; angle: string }[]; // which lines to highlight on map
}

const LIFE_AREAS: LifeArea[] = [
  {
    id: "love",
    label: "Love",
    icon: "♀\uFE0E",
    question: "Where will I find love?",
    planets: { Venus: 5, Moon: 3, Mars: 2, Neptune: 1, Saturn: -1.5 },
    angles: { AC: 1.6, DC: 1.8, IC: 1.4, MC: 0.6 },
    relevantLines: [
      { planet: "Venus", angle: "ASC" }, { planet: "Venus", angle: "DSC" },
      { planet: "Venus", angle: "IC" }, { planet: "Venus", angle: "MC" },
      { planet: "Moon", angle: "DSC" }, { planet: "Mars", angle: "DSC" },
    ],
  },
  {
    id: "destiny",
    label: "Purpose",
    icon: "☊\uFE0E",
    question: "Where is my purpose?",
    planets: { "North Node": 5, Sun: 4, Jupiter: 3, Pluto: 1.5 },
    angles: { MC: 2.0, AC: 1.4, DC: 0.6, IC: 0.5 },
    relevantLines: [
      { planet: "North Node", angle: "MC" }, { planet: "North Node", angle: "ASC" },
      { planet: "Sun", angle: "MC" }, { planet: "Jupiter", angle: "MC" },
    ],
  },
  {
    id: "money",
    label: "Money",
    icon: "♃\uFE0E",
    question: "Where will I prosper?",
    planets: { Jupiter: 5, Venus: 3, Sun: 2.5, Pluto: 2, Saturn: 1 },
    angles: { MC: 2.0, AC: 1.4, DC: 0.5, IC: 0.4 },
    relevantLines: [
      { planet: "Jupiter", angle: "MC" }, { planet: "Jupiter", angle: "ASC" },
      { planet: "Venus", angle: "MC" }, { planet: "Sun", angle: "MC" },
      { planet: "Pluto", angle: "MC" },
    ],
  },
  {
    id: "healing",
    label: "Healing",
    icon: "☽\uFE0E",
    question: "Where can I rest and recover?",
    planets: { Moon: 5, Neptune: 3, Jupiter: 2.5, Venus: 1.5, Mars: -2, Saturn: -1 },
    angles: { IC: 2.0, DC: 1.2, AC: 0.8, MC: 0.4 },
    relevantLines: [
      { planet: "Moon", angle: "IC" }, { planet: "Neptune", angle: "IC" },
      { planet: "Jupiter", angle: "IC" }, { planet: "Venus", angle: "IC" },
    ],
  },
  {
    id: "work",
    label: "Best Work",
    icon: "♄\uFE0E",
    question: "Where will I do my best work?",
    planets: { Saturn: 5, Mercury: 4, Mars: 3, Sun: 2 },
    angles: { MC: 2.2, AC: 1.0, IC: 0.3, DC: 0.3 },
    relevantLines: [
      { planet: "Saturn", angle: "MC" }, { planet: "Mercury", angle: "MC" },
      { planet: "Mars", angle: "MC" }, { planet: "Sun", angle: "MC" },
    ],
  },
  {
    id: "transformation",
    label: "Transformation",
    icon: "♇\uFE0E",
    question: "Where will I be changed?",
    planets: { Pluto: 5, Uranus: 4, Saturn: 3, Neptune: 1.5 },
    angles: { AC: 1.8, MC: 1.4, IC: 1.0, DC: 0.8 },
    relevantLines: [
      { planet: "Pluto", angle: "ASC" }, { planet: "Pluto", angle: "MC" },
      { planet: "Uranus", angle: "ASC" }, { planet: "Saturn", angle: "MC" },
    ],
  },
  {
    id: "rest",
    label: "Rest",
    icon: "☾\uFE0E",
    question: "Where can I feel at home?",
    planets: { Moon: 5, Venus: 4, Jupiter: 3, Mars: -2, Pluto: -2 },
    angles: { IC: 2.2, DC: 1.0, AC: 0.6, MC: 0.3 },
    relevantLines: [
      { planet: "Moon", angle: "IC" }, { planet: "Venus", angle: "IC" },
      { planet: "Jupiter", angle: "IC" },
    ],
  },
  {
    id: "adventure",
    label: "Adventure",
    icon: "♅\uFE0E",
    question: "Where will I feel alive?",
    planets: { Jupiter: 4, Uranus: 5, Mars: 3.5, Sun: 2, Saturn: -1.5 },
    angles: { AC: 2.0, MC: 1.2, DC: 0.8, IC: 0.4 },
    relevantLines: [
      { planet: "Jupiter", angle: "ASC" }, { planet: "Uranus", angle: "ASC" },
      { planet: "Mars", angle: "ASC" }, { planet: "Uranus", angle: "MC" },
    ],
  },
];

// ─── City detail copy per life area (headline, description, reasoning, caveat) ───

interface CityDetail {
  headline: (city: string) => string;
  description: (city: string, topLine: { planet: string; angle: string }) => string;
  reasoning: (city: string, lines: { planet: string; angle: string; dist: number }[]) => string;
  caveat: string;
}

const ANGLE_NAMES: Record<string, string> = { ASC: "Ascendant", DSC: "Descendant", MC: "Midheaven", IC: "Nadir" };

/** Plain-English description of what each planet governs — no jargon */
const PLANET_PLAIN: Record<string, string> = {
  Sun: "your identity and confidence",
  Moon: "your emotions and inner life",
  Mercury: "your communication and thinking",
  Venus: "love, beauty, and attraction",
  Mars: "drive, ambition, and conflict",
  Jupiter: "luck, growth, and opportunity",
  Saturn: "discipline, responsibility, and hard lessons",
  Uranus: "sudden change and independence",
  Neptune: "creativity, intuition, and illusion",
  Pluto: "deep transformation and power",
  "North Node": "your sense of purpose and direction",
};

/** Specific crossing descriptions for planet pairs — keyed by sorted planet names */
const CROSSING_DESCRIPTIONS: Record<string, string> = {
  "Mars|Venus": "Attraction meets drive. Chemistry is strong here — passion runs hot, and romantic energy has an edge to it.",
  "Jupiter|Venus": "Love and luck combine. Social life expands, romantic opportunities multiply, and beauty feels effortless.",
  "Moon|Venus": "Emotional depth meets warmth. Relationships here have unusual tenderness. A place where love feels safe.",
  "Saturn|Venus": "Love meets commitment. Partnerships that form here tend to be serious and long-lasting, not casual.",
  "Neptune|Venus": "Romance feels dreamy and idealized. Art and creativity flow, but be careful — things may not be what they seem.",
  "Pluto|Venus": "Intense, transformative love. Relationships here change you fundamentally. Nothing stays surface-level.",
  "Uranus|Venus": "Love arrives unexpectedly. Relationships are exciting but unconventional — freedom matters as much as closeness.",
  "Mercury|Venus": "Charm meets wit. You communicate with warmth here, and social connections form through conversation and ideas.",
  "Jupiter|Sun": "Purpose meets expansion. You feel larger than life here — recognized, optimistic, and lucky.",
  "Saturn|Sun": "Identity meets discipline. This place demands you grow up and take yourself seriously. Hard, but you earn real authority.",
  "Pluto|Sun": "Identity meets transformation. Who you are fundamentally shifts here. You become more powerful, but it's not comfortable.",
  "Moon|Sun": "Your inner life and outer identity align. You feel emotionally whole here — what you feel matches who you are.",
  "Mercury|Sun": "Your mind and identity sharpen together. Communication comes naturally, and people listen when you speak.",
  "Neptune|Sun": "Your sense of self becomes more fluid and creative. Great for artistic work, but your direction can feel foggy.",
  "Uranus|Sun": "You reinvent yourself here. Expect sudden shifts in how you see yourself and how others see you.",
  "Mars|Sun": "Confidence and drive amplify each other. You feel bold and competitive here, but watch for ego clashes.",
  "Jupiter|Moon": "Emotional life expands. You feel generous, optimistic, and emotionally secure. A warm, abundant place.",
  "Mars|Moon": "Emotions run hot. You feel things intensely and react quickly. Passionate but sometimes volatile.",
  "Mercury|Moon": "Your feelings and your words connect easily. You understand your own emotions and can articulate them clearly.",
  "Saturn|Moon": "Emotional life feels heavier here. Family responsibilities weigh on you, but emotional maturity deepens.",
  "Neptune|Moon": "Intuition and emotion blur together. Deeply spiritual and empathetic, but boundaries can dissolve.",
  "Pluto|Moon": "Emotional intensity at its peak. Hidden feelings surface, psychological depth increases. Healing, but heavy.",
  "Uranus|Moon": "Emotional life is unpredictable. Moods shift quickly, living situations change, but you gain emotional freedom.",
  "Jupiter|Mars": "Energy and opportunity combine. You feel driven and lucky at the same time — a good place for bold moves.",
  "Mercury|Mars": "Sharp mind meets strong will. You argue well, think fast, and get things done. Watch for being too blunt.",
  "Saturn|Mars": "Drive meets discipline. Progress is slow but solid. You learn patience here, sometimes the hard way.",
  "Jupiter|Mercury": "Your mind expands. Learning, teaching, writing, and big ideas all thrive. Communication opens doors.",
  "Jupiter|Saturn": "Growth meets structure. Success comes through patience and persistence. Slow expansion that actually lasts.",
  "Neptune|Pluto": "Generational energy — deep spiritual and psychological undercurrents. The effect is subtle and collective.",
  "Pluto|Uranus": "Radical transformation. Old structures break down and something entirely new emerges. Intense and disruptive.",
  "Neptune|Uranus": "Innovation meets imagination. Boundaries dissolve in unexpected ways. Creative breakthroughs are possible.",
  "Saturn|Uranus": "Stability and disruption clash. You oscillate between wanting security and needing freedom. Tense but productive.",
  "Mercury|Saturn": "Thinking becomes more disciplined and serious. Good for focused study, but mental heaviness is possible.",
  "Mercury|Uranus": "Your mind speeds up. Original ideas come fast, and you think in ways that surprise people.",
  "Mercury|Neptune": "Imagination and communication merge. Great for creative writing and art, but clarity can suffer.",
  "Mercury|Pluto": "Your thinking goes deep. You uncover hidden truths and communicate with intensity. Research thrives here.",
  "Mars|Neptune": "Drive meets intuition. You pursue goals guided by feeling rather than logic. Inspiring, but sometimes directionless.",
  "Mars|Pluto": "Willpower and transformation combine. Enormous drive to change things — you push hard and don't back down.",
  "Mars|Uranus": "Energy is explosive and unpredictable. Sudden bursts of action, bold moves, and a need for independence.",
  "Mars|Saturn": "Ambition meets limitation. You work harder than anywhere else, but frustration can build. Persistence wins.",
  "Jupiter|Neptune": "Faith and optimism expand. A place for spiritual growth, creative vision, and idealism — but stay grounded.",
  "Jupiter|Pluto": "Power and expansion combine. Ambition is enormous here. You can achieve a lot, but watch for excess.",
  "Jupiter|Uranus": "Sudden luck and unexpected opportunities. Life takes surprising turns that tend to work out well.",
  "Neptune|Saturn": "Dreams meet reality. You learn which visions are worth building and which are illusions. Bittersweet clarity.",
  "Pluto|Saturn": "Power meets discipline. Transformation through hard work. You rebuild things from the ground up here.",
  "North Node|Sun": "Your identity aligns with your life purpose. You feel like you're finally heading in the right direction.",
  "Moon|North Node": "Your emotional instincts point toward your purpose. Home and direction feel connected.",
  "North Node|Venus": "Love and purpose align. Relationships here push you toward who you're meant to become.",
  "Jupiter|North Node": "Growth and purpose combine. Opportunities here can feel meaningful. Expansion serves your larger direction.",
  "Mars|North Node": "Your drive pushes you toward your purpose. Action feels meaningful and aligned here.",
  "Mercury|North Node": "Communication and learning serve your purpose. The ideas you encounter here can shape your path.",
  "North Node|Saturn": "Difficult lessons that serve your growth. The hard stuff here is the point — it's building something lasting.",
  "North Node|Pluto": "Deep transformation aligned with purpose. You can shed old versions of yourself and step into who you're becoming.",
  "North Node|Uranus": "Your path takes unexpected turns that feel right in hindsight. Freedom and purpose merge.",
  "Neptune|North Node": "Spiritual calling. Your intuition guides you toward your purpose, but the path isn't always clear.",
};

/** Get crossing description for a planet pair */
function getCrossingDescription(planet1: string, planet2: string): string {
  const key = [planet1, planet2].sort().join("|");
  if (CROSSING_DESCRIPTIONS[key]) return CROSSING_DESCRIPTIONS[key];
  // Fallback using plain descriptions
  const p1Desc = PLANET_PLAIN[planet1] || planet1.toLowerCase();
  const p2Desc = PLANET_PLAIN[planet2] || planet2.toLowerCase();
  return `${planet1} (${p1Desc}) and ${planet2} (${p2Desc}) overlap here. Both energies are active in this location, blending into something you'd feel in daily life.`;
}

/** Which life areas a given planet+angle combo is relevant for */
function lifeAreasForLine(planet: string, angle: string): string[] {
  return LIFE_AREAS
    .filter(area => area.relevantLines.some(rl => rl.planet === planet && rl.angle === angle))
    .map(area => area.label);
}
const ANGLE_PLAIN: Record<string, string> = {
  ASC: "rising over the horizon",
  DSC: "setting below the horizon",
  MC: "at the very top of the sky",
  IC: "at the deepest point below",
};

const LIFE_AREA_COPY: Record<LifeAreaId, CityDetail> = {
  love: {
    headline: (city) => `${city} is strong for love`,
    description: (_city, top) => {
      if (top.planet === "Venus" && top.angle === "ASC") return "You become more magnetic here — people are drawn to you almost without reason. Expect more attention, more offers, more beauty in daily life.";
      if (top.planet === "Venus" && top.angle === "DSC") return "Partnership energy is strong here. Connection can come more easily, and attraction can feel mutual.";
      if (top.planet === "Venus" && top.angle === "IC") return "A place for building something together. Domesticity feels sweet here, not stifling. Good for settling down with someone.";
      if (top.planet === "Moon" && top.angle === "DSC") return "Emotional connection comes easily here. Partnerships tend toward depth and intuition rather than surface chemistry.";
      return "Venus energy amplifies attraction and openness. You're more receptive to love here, and it's more receptive to you.";
    },
    reasoning: (_city, lines) => {
      const lineDesc = lines.slice(0, 2).map(l => `${l.planet} ${ANGLE_NAMES[l.angle] || l.angle} (${l.dist < 2 ? "very close" : l.dist < 5 ? "close" : "nearby"})`).join(" and ");
      return `Your ${lineDesc} line${lines.length > 1 ? "s run" : " runs"} through this area. Venus governs attraction, beauty, and magnetism. The ${ANGLE_NAMES[lines[0]?.angle] || "angle"} position means the energy is ${lines[0]?.angle === "ASC" ? "projected outward — others see it in you" : lines[0]?.angle === "DSC" ? "reflected back — you encounter it in others" : lines[0]?.angle === "IC" ? "internalized — it shapes your private life" : "elevated — it becomes public and visible"}.`;
    },
    caveat: "Venus lines amplify attraction but don't guarantee depth. This is a place for romance and connection, not necessarily for building something lasting without effort.",
  },
  destiny: {
    headline: (city) => `${city} aligns with your purpose`,
    description: (_city, top) => {
      if (top.planet === "North Node") return "Your sense of direction runs through here. Life can feel more on-track, like you're moving toward something rather than away.";
      if (top.planet === "Sun" && top.angle === "MC") return "You're seen here. Your public self and your true self can align more easily.";
      return "The energy here supports forward motion and things that matter to you.";
    },
    reasoning: (_city, lines) => {
      const lineDesc = lines.slice(0, 2).map(l => `${l.planet} ${ANGLE_NAMES[l.angle] || l.angle}`).join(" and ");
      return `Your ${lineDesc} line${lines.length > 1 ? "s pass" : " passes"} through here. Astrologers read the North Node as your direction of growth — where you're heading, not where you've been. At the Midheaven, that purpose becomes visible to others.`;
    },
    caveat: "Purpose lines can feel compelling and intense. Growth here isn't always comfortable, and the meaningful path isn't necessarily the easy one.",
  },
  money: {
    headline: (city) => `${city} favors prosperity`,
    description: (_city, top) => {
      if (top.planet === "Jupiter" && top.angle === "MC") return "Expansion at the top. Opportunities come to you here — bigger roles, better pay, luckier breaks. Things tend to work out.";
      if (top.planet === "Pluto" && top.angle === "MC") return "Power and wealth through transformation. This isn't passive abundance — it's the kind that comes from stepping into authority.";
      return "Financial energy flows more easily here. You're more likely to be in the right place at the right time for material gain.";
    },
    reasoning: (_city, lines) => {
      const lineDesc = lines.slice(0, 2).map(l => `${l.planet} ${ANGLE_NAMES[l.angle] || l.angle}`).join(" and ");
      return `Your ${lineDesc} line${lines.length > 1 ? "s cross" : " crosses"} this location. Jupiter expands whatever it touches — at the Midheaven, that means career and public success. Venus at the MC adds charm and ease to professional dealings.`;
    },
    caveat: "Prosperity lines increase opportunity, not guarantee outcomes. You still have to show up. But the wind is at your back here.",
  },
  healing: {
    headline: (city) => `${city} supports healing`,
    description: (_city, top) => {
      if (top.planet === "Moon" && top.angle === "IC") return "Emotional safety lives here. You can access feelings you've been avoiding, process old wounds, actually rest. The nervous system settles.";
      if (top.planet === "Neptune" && top.angle === "IC") return "Spiritual dissolution in the best sense — ego quiets down, intuition gets louder, creative/healing work flows. Just watch the escapism.";
      return "The energy here is gentle. Defenses come down naturally, not by force. Good for therapy, retreat, or just catching your breath.";
    },
    reasoning: (_city, lines) => {
      const lineDesc = lines.slice(0, 2).map(l => `${l.planet} ${ANGLE_NAMES[l.angle] || l.angle}`).join(" and ");
      return `Your ${lineDesc} line${lines.length > 1 ? "s touch" : " touches"} this area. The IC (Nadir) is the most private point in your chart — it governs home, roots, emotional foundations. Moon here deepens access to feelings; Neptune softens the boundaries that keep pain locked in.`;
    },
    caveat: "Healing locations can also amplify sensitivity and vulnerability. Neptune IC in particular can blur reality — pair deep inner work with grounding practices.",
  },
  work: {
    headline: (city) => `${city} sharpens your work`,
    description: (_city, top) => {
      if (top.planet === "Saturn" && top.angle === "MC") return "Mastery lives here. The work is harder but the results last. You build things that matter — reputation, expertise, legacy.";
      if (top.planet === "Mercury" && top.angle === "MC") return "Your ideas land here. Communication is clearer, writing is sharper, intellectual work finds its audience.";
      if (top.planet === "Mars" && top.angle === "MC") return "Drive and ambition amplify here. You work harder, push further, and people notice the intensity. Good for competition.";
      return "Professional focus comes more naturally here. Discipline feels less like punishment, more like flow.";
    },
    reasoning: (_city, lines) => {
      const lineDesc = lines.slice(0, 2).map(l => `${l.planet} ${ANGLE_NAMES[l.angle] || l.angle}`).join(" and ");
      return `Your ${lineDesc} line${lines.length > 1 ? "s converge" : " lands"} here. Saturn at the Midheaven is traditionally feared but actually represents mastery through sustained effort — the kind of reputation that's earned, not given. Mercury MC sharpens the mind for communication-heavy careers.`;
    },
    caveat: "Saturn MC is a crucible, not a shortcut. The work is real and sometimes isolating. But what you build here tends to outlast you.",
  },
  transformation: {
    headline: (city) => `${city} will change you`,
    description: (_city, top) => {
      if (top.planet === "Pluto") return "Nothing stays the same here. Old identities dissolve, power dynamics surface, and you either transform or leave. It's not subtle.";
      if (top.planet === "Uranus" && top.angle === "ASC") return "Awakening energy. You surprise yourself here — sudden clarity, unexpected reinvention, the feeling of finally seeing something you couldn't before.";
      return "The energy here dismantles what isn't working. It's uncomfortable while it's happening and clarifying in retrospect.";
    },
    reasoning: (_city, lines) => {
      const lineDesc = lines.slice(0, 2).map(l => `${l.planet} ${ANGLE_NAMES[l.angle] || l.angle}`).join(" and ");
      return `Your ${lineDesc} line${lines.length > 1 ? "s intersect" : " intersects"} here. Pluto governs death-and-rebirth cycles — the destruction of what's outlived its usefulness. Uranus is the lightning bolt — sudden, irreversible shifts in perspective. Neither is gentle, but both are honest.`;
    },
    caveat: "Transformation locations are powerful but not recreational. Visit with intention, not avoidance. The changes that happen here tend to be permanent.",
  },
  rest: {
    headline: (city) => `${city} feels like home`,
    description: (_city, top) => {
      if (top.planet === "Moon" && top.angle === "IC") return "Deep comfort here. Sleep improves, appetite normalizes, the constant low-grade anxiety of modern life quiets down. You can actually exhale.";
      if (top.planet === "Venus" && top.angle === "IC") return "Beauty in private life. Your home here would be lovely — aesthetics matter, pleasure isn't guilt-inducing, leisure feels earned.";
      return "You can stop performing here. The energy supports being rather than doing.";
    },
    reasoning: (_city, lines) => {
      const lineDesc = lines.slice(0, 2).map(l => `${l.planet} ${ANGLE_NAMES[l.angle] || l.angle}`).join(" and ");
      return `Your ${lineDesc} line${lines.length > 1 ? "s settle" : " settles"} here. The IC represents your innermost self — the version of you that exists when no one's watching. Moon at this angle deepens emotional security; Venus adds grace to daily domestic life; Jupiter makes the home feel spacious and generous.`;
    },
    caveat: "Rest locations can become too comfortable. Growth slows when everything feels easy. Best as a home base you return to, not a place to hide.",
  },
  adventure: {
    headline: (city) => `${city} wakes you up`,
    description: (_city, top) => {
      if (top.planet === "Uranus" && top.angle === "ASC") return "You're unpredictable here, in the best way. Routines break, spontaneity replaces planning, and you discover versions of yourself you didn't know existed.";
      if (top.planet === "Jupiter" && top.angle === "ASC") return "Everything feels possible here. You're luckier, bolder, more willing to say yes. The world expands when you show up.";
      if (top.planet === "Mars" && top.angle === "ASC") return "Physical energy surges here. You want to move, compete, explore. Sitting still feels wrong. Great for athletics, physical challenges, or just walking everywhere.";
      return "Restlessness has a direction here. You don't just want to escape — you want to discover.";
    },
    reasoning: (_city, lines) => {
      const lineDesc = lines.slice(0, 2).map(l => `${l.planet} ${ANGLE_NAMES[l.angle] || l.angle}`).join(" and ");
      return `Your ${lineDesc} line${lines.length > 1 ? "s activate" : " activates"} here. The Ascendant is your interface with the world — how you show up and what comes toward you. Jupiter on this angle expands your presence; Uranus electrifies it; Mars energizes it. All three favor bold action over careful planning.`;
    },
    caveat: "Adventure lines energize but don't stabilize. Great for trips, sabbaticals, and chapters of exploration. Less ideal if you need to slow down.",
  },
};

interface CityScore {
  city: MajorCity;
  scores: Record<LifeAreaId, number>;
  total: number;
  nearbyLines: { planet: string; angle: string; dist: number }[];
}

/** Calculate distance in degrees between a point and the nearest point on a line */
/** Convert proximity to a score: closer = higher. Max ~10 for right on the line, 0 for far away */
function proximityScore(distDeg: number): number {
  if (distDeg <= 2) return 10;
  if (distDeg <= 5) return 8;
  if (distDeg <= 10) return 6;
  if (distDeg <= 15) return 4;
  if (distDeg <= 25) return 2;
  return 0;
}

const ANGLE_MAP: Record<string, string> = { ASC: "AC", DSC: "DC", MC: "MC", IC: "IC" };

function scoreCitiesAstro(lines: AstroLine[], country?: string | null): CityScore[] {
  const cities = country ? MAJOR_CITIES.filter(c => c.country === country) : MAJOR_CITIES;
  return cities.map(city => {
    const nearby: { planet: string; angle: string; dist: number }[] = [];
    const scores: Record<string, number> = {};

    // Initialize all area scores
    for (const area of LIFE_AREAS) scores[area.id] = 0;

    for (const line of lines) {
      const dist = distanceToLine(city.lat, city.lng, line.points);
      if (dist > 30) continue;

      nearby.push({ planet: line.planet, angle: line.angle, dist });
      const score = proximityScore(dist);
      if (score === 0) continue;

      // Score each life area
      for (const area of LIFE_AREAS) {
        const pw = area.planets[line.planet] ?? 0;
        if (pw === 0) continue;
        const angleMapped = ANGLE_MAP[line.angle] || line.angle;
        const am = area.angles[angleMapped] ?? 1;
        scores[area.id] += score * pw * am;
      }
    }

    // Clamp negatives
    for (const area of LIFE_AREAS) scores[area.id] = Math.max(0, scores[area.id]);

    const total = Object.values(scores).reduce((sum, v) => sum + v, 0);
    return {
      city,
      scores: scores as Record<LifeAreaId, number>,
      total,
      nearbyLines: nearby.sort((a, b) => a.dist - b.dist).slice(0, 6),
    };
  }).sort((a, b) => b.total - a.total);
}

/* ═══════════════════════════════════════════
   Local storage helpers (works without auth)
   ═══════════════════════════════════════════ */

const LS_KEY = "mapped_connections";

function loadLocalConnections(): Connection[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalConnections(conns: Connection[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(conns));
  } catch { /* storage full */ }
}

/* ═══════════════════════════════════════════
   Family Analysis Algorithm
   ═══════════════════════════════════════════ */

/* ─── Planet shadow profiles — what each planet's sign reveals about a parent's patterns ─── */
const PLANET_SHADOW: Record<string, Record<string, { shadow: string; pattern: string }>> = {
  Mars: {
    Ari: { shadow: "Explosive anger", pattern: "anger comes fast and loud — short fuse, quick to yell, then acts like nothing happened" },
    Tau: { shadow: "Passive stubbornness", pattern: "won't fight openly but digs in and refuses to budge — the silent wall" },
    Gem: { shadow: "Verbal aggression", pattern: "weaponizes words when upset — sharp tongue, cutting remarks, argues to win" },
    Can: { shadow: "Guilt as control", pattern: "gets angry through hurt feelings — 'after everything I've done for you' energy" },
    Leo: { shadow: "Domination", pattern: "needs to be the authority — anger comes out when their ego is challenged" },
    Vir: { shadow: "Criticism as anger", pattern: "anger can come out as nitpicking — finding fault in the details, making you feel like nothing is quite right" },
    Lib: { shadow: "Passive aggression", pattern: "won't confront directly but you feel the cold — uses silence and withdrawal" },
    Sco: { shadow: "Punishing silence", pattern: "holds grudges, cuts you off emotionally, makes you earn your way back" },
    Sag: { shadow: "Brutal honesty as weapon", pattern: "says hurtful things and frames it as 'just being real' — no filter when angry" },
    Cap: { shadow: "Cold withdrawal", pattern: "shuts down emotionally and becomes all business — love becomes conditional on performance" },
    Aqu: { shadow: "Emotional dismissal", pattern: "treats your feelings like they're irrational — intellectualizes everything to avoid the real issue" },
    Pis: { shadow: "Victim mode", pattern: "makes themselves the wounded one even when they caused the harm — you end up apologizing" },
  },
  Saturn: {
    Ari: { shadow: "Fear of weakness", pattern: "taught you that vulnerability is dangerous — you have to be tough or you're failing" },
    Tau: { shadow: "Scarcity mindset", pattern: "money anxiety passed down — there's never enough, even when there is" },
    Gem: { shadow: "Intellectual pressure", pattern: "you had to be smart enough, say the right thing, always have an answer" },
    Can: { shadow: "Conditional nurturing", pattern: "love was available but it came with strings — you learned to earn comfort" },
    Leo: { shadow: "Performance pressure", pattern: "you had to shine or you were invisible — achievement became your identity" },
    Vir: { shadow: "Perfectionism", pattern: "nothing was ever good enough — you internalized the critic" },
    Lib: { shadow: "Peace at any price", pattern: "conflict was forbidden — you learned to suppress your real feelings to keep harmony" },
    Sco: { shadow: "Trust wounds", pattern: "secrets, control, or betrayal in the family — you learned that closeness is dangerous" },
    Sag: { shadow: "Restricted freedom", pattern: "beliefs were rigid, exploration was discouraged — you carry guilt about wanting more" },
    Cap: { shadow: "Emotional austerity", pattern: "feelings were a luxury — you were expected to handle things, not feel them" },
    Aqu: { shadow: "Alienation pattern", pattern: "being different was punished — you learned to hide the parts of you that didn't fit" },
    Pis: { shadow: "Boundary dissolution", pattern: "you were responsible for a parent's emotional state — their pain became yours to carry" },
  },
  Moon: {
    Ari: { shadow: "Emotional impulsivity", pattern: "reacts before thinking — emotional volatility that creates instability at home" },
    Tau: { shadow: "Emotional rigidity", pattern: "feelings have to fit the routine — change is threatening, comfort is king" },
    Gem: { shadow: "Emotional avoidance", pattern: "talks around feelings instead of sitting in them — deflects with humor or logic" },
    Can: { shadow: "Enmeshment", pattern: "love and worry are the same thing — can't let you grow up because it feels like losing you" },
    Leo: { shadow: "Centering themselves", pattern: "your emotions were always compared to theirs — hard to have your own experience" },
    Vir: { shadow: "Worry as love", pattern: "constant anxiety about getting it right — you learned that love means fixing" },
    Lib: { shadow: "Emotional performance", pattern: "everything had to look fine — real feelings were uncomfortable and got smoothed over" },
    Sco: { shadow: "Emotional intensity", pattern: "feelings went to 10 or 0 — you learned to walk on eggshells" },
    Sag: { shadow: "Emotional bypassing", pattern: "positivity as avoidance — your pain was reframed as a lesson instead of just held" },
    Cap: { shadow: "Emotional withholding", pattern: "love was shown through providing, not affection — you may struggle to feel 'enough' without achieving" },
    Aqu: { shadow: "Emotional distance", pattern: "present but not warm — you learned to self-soothe because comfort wasn't offered freely" },
    Pis: { shadow: "Emotional flooding", pattern: "absorbs everyone's pain — the household mood was dictated by this parent's state" },
  },
  Pluto: {
    Ari: { shadow: "Power through force", pattern: "my way or else — conflict in this family was about domination, not resolution" },
    Tau: { shadow: "Possessiveness", pattern: "love expressed as ownership — you may struggle with feeling controlled by people who love you" },
    Gem: { shadow: "Manipulation through information", pattern: "truth was a tool — what was told to whom was strategic" },
    Can: { shadow: "Emotional manipulation", pattern: "guilt, obligation, and loyalty used as leverage — love came with invisible strings" },
    Leo: { shadow: "Narcissistic patterns", pattern: "the family orbited around one person's needs — your role was to reflect their light" },
    Vir: { shadow: "Control through standards", pattern: "obsessive order — chaos was the enemy and you were the mess to be fixed" },
    Lib: { shadow: "Power hidden behind niceness", pattern: "everything looked harmonious on the surface while control operated underneath" },
    Sco: { shadow: "Family secrets", pattern: "there are things that happened in this family that were never spoken about — but you felt them" },
    Sag: { shadow: "Ideological control", pattern: "beliefs weren't questioned — leaving the family worldview felt like betrayal" },
    Cap: { shadow: "Achievement as worth", pattern: "your value was your output — rest, play, and softness weren't respected" },
    Aqu: { shadow: "Emotional exile", pattern: "being yourself meant being the outsider — conformity was the price of belonging" },
    Pis: { shadow: "Martyrdom cycle", pattern: "sacrifice was the family currency — someone always had to be suffering for others" },
  },
};

/* ─── Strength profiles — what a parent's strong placements gift to a child ─── */
const PLANET_GIFT: Record<string, Record<string, { gift: string; description: string }>> = {
  Sun: {
    Ari: { gift: "Courage", description: "taught you to go first, be direct, and back yourself" },
    Tau: { gift: "Steadiness", description: "showed you that reliability is a form of love" },
    Gem: { gift: "Curiosity", description: "made learning feel natural — you grew up asking questions" },
    Can: { gift: "Emotional safety", description: "made home feel like a real refuge" },
    Leo: { gift: "Self-worth", description: "taught you to own who you are without apologizing" },
    Vir: { gift: "Competence", description: "showed you that doing things well is its own reward" },
    Lib: { gift: "Fairness", description: "taught you to see both sides and treat people with grace" },
    Sco: { gift: "Resilience", description: "showed you that you can survive anything and come back stronger" },
    Sag: { gift: "Perspective", description: "taught you to see the bigger picture and stay hopeful" },
    Cap: { gift: "Work ethic", description: "showed you that what you build matters and discipline pays off" },
    Aqu: { gift: "Independent thinking", description: "taught you to trust your own mind even when others disagree" },
    Pis: { gift: "Compassion", description: "showed you how to hold space for other people's pain" },
  },
  Venus: {
    Ari: { gift: "Passionate love", description: "you learned that love should be exciting and fought for" },
    Tau: { gift: "Sensory warmth", description: "love was physical — good food, touch, comfort, beauty in the home" },
    Gem: { gift: "Verbal affection", description: "love was communicated — compliments, conversation, staying interested" },
    Can: { gift: "Devotional love", description: "you learned love as showing up no matter what" },
    Leo: { gift: "Generous love", description: "love was celebrated, expressed boldly, never hidden" },
    Vir: { gift: "Acts of service", description: "love looked like doing things for you — quiet, consistent, practical care" },
    Lib: { gift: "Harmonious partnership", description: "you grew up seeing what it looks like when people prioritize the relationship" },
    Sco: { gift: "Deep loyalty", description: "you learned that real love is unwavering, even in the dark" },
    Sag: { gift: "Freedom in love", description: "love wasn't possessive — you learned to let people be themselves" },
    Cap: { gift: "Committed love", description: "love meant building something together — showing up long-term" },
    Aqu: { gift: "Unconditional acceptance", description: "you were loved for your weirdness, not in spite of it" },
    Pis: { gift: "Unconditional love", description: "love was offered without conditions — tender, forgiving, all-encompassing" },
  },
  Jupiter: {
    Ari: { gift: "Bold optimism", description: "you learned to bet on yourself" },
    Tau: { gift: "Abundance mindset", description: "there was always enough — generosity was modeled" },
    Gem: { gift: "Intellectual richness", description: "knowledge was valued and shared freely" },
    Can: { gift: "Emotional generosity", description: "feelings were welcomed, not rationed" },
    Leo: { gift: "Creative confidence", description: "self-expression was encouraged and celebrated" },
    Vir: { gift: "Growth through skill", description: "getting better at things was the family ethos" },
    Lib: { gift: "Social intelligence", description: "you learned how to navigate people with grace" },
    Sco: { gift: "Emotional courage", description: "the family could go deep — nothing was too heavy to face" },
    Sag: { gift: "Expansive worldview", description: "you were encouraged to explore, question, and grow beyond your origins" },
    Cap: { gift: "Strategic thinking", description: "you learned to plan, build, and think long-term" },
    Aqu: { gift: "Progressive values", description: "you were raised to think for yourself and care about the bigger picture" },
    Pis: { gift: "Spiritual depth", description: "there was room for faith, intuition, and things beyond the material" },
  },
};

/* ─── How synastry aspects manifest as family patterns ─── */
const HARD_ASPECT_FAMILY: Record<string, string> = {
  // Parent planet → User planet: what the hard aspect creates
  "Mars→Moon": "Your {role}'s anger or aggression style directly impacts your emotional safety. You may have learned to manage their temper before your own feelings.",
  "Mars→Sun": "Your {role}'s drive and aggression clashed with your core identity. You may have felt steamrolled, or learned to fight back in ways that don't serve you.",
  "Saturn→Moon": "Your {role}'s rules, restrictions, or expectations weighed on you emotionally. You may carry a sense that you need to earn comfort or that your feelings are inconvenient.",
  "Saturn→Sun": "Your {role} put pressure on who you are — whether through criticism, high expectations, or withholding approval. Your confidence may be tangled up with their opinion of you.",
  "Saturn→Venus": "Your {role}'s restrictions shaped how you love. You may second-guess your worth in relationships or feel like affection has to be earned.",
  "Pluto→Moon": "There's a power dynamic between your {role} and your emotional world. Their intensity — whether overt or covert — shaped how safe you feel being vulnerable.",
  "Pluto→Sun": "Your {role}'s need for control touched your core identity. You may struggle with autonomy or feel like being yourself threatens the relationship.",
  "Pluto→Venus": "Your {role}'s intensity shaped your relationship patterns. You may confuse love with control, or seek out relationships that echo this power dynamic.",
  "Moon→Moon": "You absorb your {role}'s emotional state. Their moods became your moods — this is an inherited emotional pattern that takes conscious effort to untangle.",
  "Mars→Venus": "Your {role}'s aggression or drive clashed with your sense of love and beauty. You may have learned that conflict and love are inseparable.",
  "Neptune→Moon": "Your {role}'s boundaries were unclear — you may have grown up confused about what was real and what was performance in the family emotional life.",
  "Neptune→Sun": "Your {role} may have idealized you or been hard to pin down. You might struggle with seeing yourself clearly because the mirror they held up was foggy.",
};

const SOFT_ASPECT_FAMILY: Record<string, string> = {
  "Sun→Sun": "You and your {role} share a core understanding — your identities support each other. You see yourself reflected positively in them.",
  "Moon→Moon": "Emotional attunement comes naturally between you. Your {role}'s emotional style nurtures yours — this is inherited emotional safety.",
  "Venus→Venus": "You and your {role} share a love language. How they express care resonates with how you receive it.",
  "Venus→Moon": "Your {role}'s way of showing love directly nourishes your emotional needs. This is one of the warmest parent-child connections.",
  "Jupiter→Sun": "Your {role} expanded your sense of self — their optimism or generosity helped you believe in your own potential.",
  "Jupiter→Moon": "Your {role} made you feel emotionally abundant. Their presence in your life is a source of comfort and growth.",
  "Sun→Moon": "Your {role}'s identity nurtures your emotional world. Who they are makes you feel safe — this is a foundational family gift.",
};

function generateFamilyAnalysis(
  userChart: UserChart,
  connections: Connection[]
): FamilyAnalysis {
  const familyCore = connections.filter(
    (c) => c.category === "family"
  );
  const mom = familyCore.find((c) => c.relationship === "mother");
  const dad = familyCore.find((c) => c.relationship === "father");
  const siblings = familyCore.filter((c) => ["sister", "brother"].includes(c.relationship));

  const parents = [mom, dad].filter(Boolean) as Connection[];

  // ═══ BUILD PARENT PROFILES ═══
  const parentProfiles: ParentProfile[] = [];

  for (const parent of parents) {
    if (!parent.big_three) continue;
    const role = parent.relationship === "mother" ? "Mother" : "Father";
    const bt = parent.big_three;
    const moon = moonText(parent, userChart);
    const btStr = `${SIGN_FULL[bt.sun]} Sun · ${moon} Moon${bt.rising && !timeMissing(parent) ? ` · ${SIGN_FULL[bt.rising]} Rising` : ""}`;

    const shadows: ParentProfile["shadows"] = [];
    const gifts: ParentProfile["gifts"] = [];
    const frictionWithYou: ParentProfile["frictionWithYou"] = [];
    const harmonyWithYou: ParentProfile["harmonyWithYou"] = [];

    // Their chart shadows
    if (parent.planets) {
      const pMars = parent.planets.find((p) => p.name === "Mars");
      if (pMars) {
        const prof = PLANET_SHADOW.Mars[pMars.sign];
        if (prof) shadows.push({ label: prof.shadow, planet: `Mars in ${SIGN_FULL[pMars.sign]}`, description: prof.pattern });
      }
      const pSaturn = parent.planets.find((p) => p.name === "Saturn");
      if (pSaturn) {
        const prof = PLANET_SHADOW.Saturn[pSaturn.sign];
        if (prof) shadows.push({ label: prof.shadow, planet: `Saturn in ${SIGN_FULL[pSaturn.sign]}`, description: prof.pattern });
      }
      const moonProf = moon.includes(" or ") ? null : PLANET_SHADOW.Moon[bt.moon];
      if (moonProf) shadows.push({ label: moonProf.shadow, planet: `Moon in ${SIGN_FULL[bt.moon]}`, description: moonProf.pattern });
    }

    // Their gifts
    const sunGift = PLANET_GIFT.Sun[bt.sun];
    if (sunGift) gifts.push({ label: sunGift.gift, planet: `${SIGN_FULL[bt.sun]} Sun`, description: sunGift.description });

    if (parent.planets) {
      const pVenus = parent.planets.find((p) => p.name === "Venus");
      if (pVenus) {
        const vg = PLANET_GIFT.Venus[pVenus.sign];
        if (vg) gifts.push({ label: vg.gift, planet: `Venus in ${SIGN_FULL[pVenus.sign]}`, description: vg.description });
      }
    }

    // Synastry friction & harmony with you
    if (parent.synastry) {
      // Only links that have something to say here, closest first. A meeting
      // counts as hard or easy by its two planets.
      const said = (texts: Record<string, string>) => (a: CrossAspect) => !!texts[`${a.p2Name}→${a.p1Name}`];
      const byOrb = (a: CrossAspect, b: CrossAspect) => a.orb - b.orb;
      const hardAspects = parent.synastry.crossAspects.filter((a) => toneOf(a) === 2).filter(said(HARD_ASPECT_FAMILY)).sort(byOrb);
      const softAspects = parent.synastry.crossAspects.filter((a) => toneOf(a) === 0).filter(said(SOFT_ASPECT_FAMILY)).sort(byOrb);

      const usedH = new Set<string>();
      for (const asp of hardAspects.slice(0, 4)) {
        // p1 is the reader's planet and p2 the parent's; the text is keyed parent first.
        const key = `${asp.p2Name}→${asp.p1Name}`;
        if (usedH.has(key)) continue;
        const tpl = HARD_ASPECT_FAMILY[key];
        if (tpl) {
          usedH.add(key);
          frictionWithYou.push({
            label: `Their ${asp.p2Name} ${asp.aspect} your ${asp.p1Name}`,
            source: `${SIGN_FULL[asp.p2Sign]} → ${SIGN_FULL[asp.p1Sign]} (${asp.orb.toFixed(1)}°)`,
            description: tpl.replace(/\{role\}/g, role.toLowerCase()),
          });
        }
      }

      const usedS = new Set<string>();
      for (const asp of softAspects.slice(0, 3)) {
        // p1 is the reader's planet and p2 the parent's; the text is keyed parent first.
        const key = `${asp.p2Name}→${asp.p1Name}`;
        if (usedS.has(key)) continue;
        const tpl = SOFT_ASPECT_FAMILY[key];
        if (tpl) {
          usedS.add(key);
          harmonyWithYou.push({
            label: `Their ${asp.p2Name} ${asp.aspect} your ${asp.p1Name}`,
            source: `${SIGN_FULL[asp.p2Sign]} → ${SIGN_FULL[asp.p1Sign]}`,
            description: tpl.replace(/\{role\}/g, role.toLowerCase()),
          });
        }
      }
    }

    parentProfiles.push({
      role, name: parent.name, bigThree: btStr,
      shadows, gifts, frictionWithYou, harmonyWithYou,
    });
  }

  // ═══ Sibling notes ═══
  const siblingNotes: FamilyAnalysis["siblingNotes"] = [];
  for (const sib of siblings) {
    if (!sib.big_three || !sib.synastry) continue;
    const sibLabel = sib.name || sib.relationship;
    const { harmony, tension } = sib.synastry;
    // Weighed the way the score is: easy links are more common than hard ones,
    // so counting them called nearly every pair of siblings easy.
    const balance = balanceOf(sib.synastry.crossAspects);
    if (balance >= 0.2) {
      siblingNotes.push({
        trait: `Alliance with ${sibLabel}`,
        source: `${harmony} harmonious · ${tension} challenging`,
        description: `You and ${sibLabel} have more ease than friction. This sibling bond is a resource, especially when navigating the harder family dynamics.`,
      });
    } else if (balance <= -0.1) {
      siblingNotes.push({
        trait: `Tension with ${sibLabel}`,
        source: `${tension} challenging · ${harmony} harmonious`,
        description: `You and ${sibLabel} push each other's buttons. This sibling dynamic mirrors some of the family patterns — the friction is where the inherited stuff plays out between equals.`,
      });
    } else {
      siblingNotes.push({
        trait: `A bit of both with ${sibLabel}`,
        source: `${harmony} harmonious · ${tension} challenging`,
        description: `You and ${sibLabel} have easy links and harder ones in fairly even measure, so some things between you flow and others take a talk.`,
      });
    }
  }

  return { parentProfiles, siblingNotes };
}

function getElement(sign: string): string {
  if (["Ari", "Leo", "Sag"].includes(sign)) return "fire";
  if (["Tau", "Vir", "Cap"].includes(sign)) return "earth";
  if (["Gem", "Lib", "Aqu"].includes(sign)) return "air";
  return "water";
}

/* ═══════════════════════════════════════════
   Component
   ═══════════════════════════════════════════ */

export default function MapsTab() {
  const router = useRouter();
  const { gate, PaywallModal } = usePaywall();
  const { tier, limits } = useTier();
  const { precision: birthTimePrecision, shouldRender: shouldRenderTimeFeature } = useBirthTime();
  // ─── State ───
  const [userChart, setUserChart] = useState<UserChart | null>(null);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // Navigation
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [personTab, setPersonTab] = useState<"overview" | "synastry" | "chart" | "transits" | "solar" | "composite">("overview");
  const [showAddForm, setShowAddForm] = useState(false);
  const [addCategory, setAddCategory] = useState<string | null>(null);

  // City
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [cityName, setCityName] = useState<string | null>(null);
  const [cityDate, setCityDate] = useState("");
  const [cityLat, setCityLat] = useState<number | null>(null);
  const [cityLng, setCityLng] = useState<number | null>(null);
  // cityChart and cityLoading removed — astrocartography doesn't need city charts

  // Birth time placeholder
  const [showBirthTimePlaceholder, setShowBirthTimePlaceholder] = useState(false);

  // Astrocartography
  const [showAstroMap, setShowAstroMap] = useState(false);
  const [astroLines, setAstroLines] = useState<AstroLine[] | null>(null);
  const [astroNearby, setAstroNearby] = useState<NearbyLine[] | null>(null);
  const [astroLoading, setAstroLoading] = useState(false);
  const [astroError, setAstroError] = useState(false);
  const [selectedLifeArea, setSelectedLifeArea] = useState<LifeAreaId>("love");
  const [expandedCity, setExpandedCity] = useState<string | null>(null);
  const [countryFilter, setCountryFilter] = useState<string | null>(null);
  const [advancedMode, setAdvancedMode] = useState(false);
  const [astroParans, setAstroParans] = useState<Paran[]>([]);
  const [expandedParan, setExpandedParan] = useState<string | null>(null);

  const [loadFailed, setLoadFailed] = useState(false);
  /**
   * A person, your own page, the places map and the family notes each get a step
   * in the browser's history, so Back (and a phone's back swipe) goes to the map
   * instead of out of Connections, and a refresh keeps the person open.
   */
  const applyView = useCallback((search: string) => {
    const q = new URLSearchParams(search), view = q.get("view");
    setSelectedId(q.get("person"));
    setShowSelfView(view === "you");
    if (view !== "places") { setShowAstroMap(false); setAstroLines(null); setAstroNearby(null); setAstroParans([]); setAdvancedMode(false); }
    if (view !== "patterns") setFamilyAnalysis(null);
    setShowAddForm(false); setEditingConnectionId(null); setShowCityPicker(false);
  }, []);
  const enterView = useCallback((query: string) => {
    if (window.location.search === query) return;
    window.history.pushState({ mappedStep: true }, "", window.location.pathname + query);
  }, []);
  const leaveView = useCallback(() => {
    applyView("");
    if (window.history.state?.mappedStep && window.location.search) window.history.back();
    else if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
  }, [applyView]);
  useEffect(() => {
    // Only a person and your own page can be opened again straight from the address.
    const q = new URLSearchParams(window.location.search);
    if (q.has("person") || q.get("view") === "you") applyView(window.location.search);
    else if (q.has("view")) window.history.replaceState(null, "", window.location.pathname);
    const back = () => { if (/\/maps\/?$/.test(window.location.pathname)) applyView(window.location.search); };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [applyView]);

  // Reset to main view when Maps tab is tapped in bottom nav
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail === "/maps") {
        setSelectedId(null);
        setShowAddForm(false);
        setShowAstroMap(false);
        setShowCityPicker(false);
        setShowSelfView(false);
        setFamilyAnalysis(null);
        setShowFamilyPanel(false);
      }
    };
    window.addEventListener("nav:tab-tap", handler);
    return () => window.removeEventListener("nav:tab-tap", handler);
  }, []);

  // Map zoom/pan state + hovered line tooltip
  const [mapZoom, setMapZoom] = useState(1);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const [hoveredLine, setHoveredLine] = useState<{ planet: string; angle: string; keyword: string; meaning: string; x: number; y: number } | null>(null);
  const dragRef = useRef<{ dragging: boolean; startX: number; startY: number; panX: number; panY: number }>({ dragging: false, startX: 0, startY: 0, panX: 0, panY: 0 });
  const pinchRef = useRef<number | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const wheelHandlerRef = useRef<((e: WheelEvent) => void) | null>(null);

  // Callback ref: attaches non-passive wheel listener the instant the div mounts
  const mapRefCallback = useCallback((node: HTMLDivElement | null) => {
    // Clean up old listener
    if (mapContainerRef.current && wheelHandlerRef.current) {
      mapContainerRef.current.removeEventListener("wheel", wheelHandlerRef.current);
    }
    mapContainerRef.current = node;
    if (!node) return;
    const SVG_W = 800, SVG_H = 500;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      setMapZoom(z => {
        const nz = Math.max(1, Math.min(6, z * delta));
        const vw = SVG_W / nz, vh = SVG_H / nz;
        setMapPan(p => ({ x: Math.max(0, Math.min(SVG_W - vw, p.x)), y: Math.max(0, Math.min(SVG_H - vh, p.y)) }));
        return nz;
      });
    };
    wheelHandlerRef.current = handler;
    node.addEventListener("wheel", handler, { passive: false });
  }, []);

  // Life Timeline
  const [timelineEntries, setTimelineEntries] = useState<TimelineEntry[]>([]);
  const [showTimelineForm, setShowTimelineForm] = useState(false);
  const [tlCity, setTlCity] = useState("");
  const [tlLat, setTlLat] = useState<number | null>(null);
  const [tlLng, setTlLng] = useState<number | null>(null);
  const [tlStart, setTlStart] = useState("");
  const [tlEnd, setTlEnd] = useState("");
  const [tlPresent, setTlPresent] = useState(false);
  const [tlError, setTlError] = useState("");
  const [expandedTimeline, setExpandedTimeline] = useState<string | null>(null);

  const [editingTimelineId, setEditingTimelineId] = useState<string | null>(null);
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [editPresent, setEditPresent] = useState(false);

  // Add/Edit person form
  const [formName, setFormName] = useState("");
  const [formRelationship, setFormRelationship] = useState("");
  const [formBirthDate, setFormBirthDate] = useState("");
  const [formBirthTime, setFormBirthTime] = useState("");
  const [formUnknownTime, setFormUnknownTime] = useState(false);
  const [formCity, setFormCity] = useState("");
  // The city the coordinates below belong to. Typing anything else drops them,
  // or a new city name would be saved with the old city's chart.
  const pickedCity = useRef("");
  // The same for the two city boxes on the places map.
  const pickedPlace = useRef("");
  const [formLat, setFormLat] = useState<number | null>(null);
  const [formLng, setFormLng] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [removeError, setRemoveError] = useState<{ id: string; text: string } | null>(null);
  const [editingConnectionId, setEditingConnectionId] = useState<string | null>(null);
  const [swipedId, setSwipedId] = useState<string | null>(null);

  // Synastry loading
  const [synastryLoading, setSynastryLoading] = useState(false);

  // Family analysis — generated on demand, then persisted per user
  const [familyAnalysis, setFamilyAnalysis] = useState<FamilyAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [showFamilyPanel, setShowFamilyPanel] = useState(false);
  const [savedFamily, setSavedFamily] = useState<SavedFamily | null>(null);

  // Load any previously-saved family analysis for this user.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(familyKey(userId));
      setSavedFamily(raw ? (JSON.parse(raw) as SavedFamily) : null);
    } catch { setSavedFamily(null); }
  }, [userId]);

  // Aspect accordion
  const [openAspect, setOpenAspect] = useState<string | null>(null);

  // Transits
  const [transitData, setTransitData] = useState<TransitData | null>(null);
  const [transitLoading, setTransitLoading] = useState(false);
  const [transitPersonId, setTransitPersonId] = useState<string | null>(null); // track which person's transits are loaded
  // Escape closes whichever pop-up is on top, as it does elsewhere in the app.
  useEffect(() => {
    if (!showAddForm && !showCityPicker && !showFamilyPanel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (showCityPicker) setShowCityPicker(false);
      else if (showAddForm) { setShowAddForm(false); setEditingConnectionId(null); }
      else setShowFamilyPanel(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [showAddForm, showCityPicker, showFamilyPanel]);

  const [transitDate, setTransitDate] = useState(() => localDay());
  const [selfTransitDate, setSelfTransitDate] = useState(() => localDay());

  // Solar return
  const transitTurn = useRef(0);
  const solarTurn = useRef(0);
  const compositeTurn = useRef(0);
  const selfTransitTurn = useRef(0);
  const selfSolarTurn = useRef(0);
  const [solarReturnData, setSolarReturnData] = useState<Record<string, any> | null>(null);
  const [solarReturnLoading, setSolarReturnLoading] = useState(false);
  const [solarReturnPersonId, setSolarReturnPersonId] = useState<string | null>(null);
  const [solarReturnYear, setSolarReturnYear] = useState(() => new Date().getFullYear());

  // Composite chart
  const [compositeData, setCompositeData] = useState<Record<string, any> | null>(null);
  const [compositeLoading, setCompositeLoading] = useState(false);
  const [compositePersonId, setCompositePersonId] = useState<string | null>(null);

  // Self view (transit overlap)
  const [showSelfView, setShowSelfView] = useState(false);
  const [selfTab, setSelfTab] = useState<YouTab>("transits");
  // Opening a person (or your own chart) swaps the whole page, but the window
  // kept the landing's scroll, so on a laptop the card opened below the fold.
  // The tab layout scrolls an inner box, not the window, so reset whichever
  // box above the page is scrolled.
  useEffect(() => {
    if (!selectedId && !showSelfView) return;
    window.scrollTo({ top: 0 });
    let el: HTMLElement | null = document.querySelector("main");
    while (el) {
      if (el.scrollTop > 0) el.scrollTop = 0;
      el = el.parentElement;
    }
  }, [selectedId, showSelfView]);

  // Maps is an immersive night-sky experience — force dark while this tab is
  // mounted (no light mode here), and put back whatever was there on leave.
  //
  // This used to read "mapped:theme" from storage and fall back to "light"
  // when it was anything else. But that key holds a MODE, which is
  // legitimately "auto" — and on a fresh install ThemeProvider applies a
  // detected theme without writing anything at all. So a new user on a
  // dark-mode phone, or anyone who chose Auto, got switched to light every
  // time they left this tab, while ThemeProvider still believed it was dark
  // and handed dark-mode inks to everything that asked.
  //
  // The provider already knows what it resolved; restore that.
  const { theme: resolvedTheme } = useTheme();
  const resolvedThemeRef = useRef(resolvedTheme);
  resolvedThemeRef.current = resolvedTheme;

  // Someone's page, or your own, follows the reader's own light or dark setting. The laptop
  // shell around it is always the night one, so there it stays dark.
  const onDesktop = useIsDesktop();
  const lightAllowed = (!!selectedId || showSelfView) && !onDesktop;
  useEffect(() => {
    const html = document.documentElement;
    if (lightAllowed) { html.setAttribute("data-theme", resolvedTheme); return; }
    const forceDark = () => { if (html.getAttribute("data-theme") !== "dark") html.setAttribute("data-theme", "dark"); };
    forceDark();
    const obs = new MutationObserver(forceDark);
    obs.observe(html, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      obs.disconnect();
      html.setAttribute("data-theme", resolvedThemeRef.current);
    };
  }, [lightAllowed, resolvedTheme]);
  const [selfTransitData, setSelfTransitData] = useState<TransitData | null>(null);
  /**
   * The date selfTransitData was computed for, and the person overlapTransitData
   * belongs to.
   *
   * Two different functions write selfTransitData — fetchBothTransits always
   * for today, fetchSelfTransits for whatever day your page shows — and neither
   * recorded which. Set the page to 15 Nov, open "Between Us", come back, and
   * the page still read 15 Nov over today's sky, because the tab only refetches
   * when the data is absent. Likewise, switching the overlap dropdown mid-flight
   * let the slower response land last, so the header named one person while the
   * cards described another. The detail tab already solved this with
   * transitPersonId; these are the same idea.
   */
  const [selfTransitDateLoaded, setSelfTransitDateLoaded] = useState<string | null>(null);
  /** Today's transits, kept for the line under You on the tree when the page moves to another day. */
  const [selfToday, setSelfToday] = useState<Transit[] | null>(null);
  const [overlapTransitPersonId, setOverlapTransitPersonId] = useState<string | null>(null);
  const [selfTransitLoading, setSelfTransitLoading] = useState(false);

  const [overlapPersonId, setOverlapPersonId] = useState<string | null>(null);
  const [overlapTransitData, setOverlapTransitData] = useState<TransitData | null>(null);
  const [overlapTransitLoading, setOverlapTransitLoading] = useState(false);

  // ─── Load data ───
  useEffect(() => {
    async function load() {
      let signedInUserId: string | null = null;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          signedInUserId = session.user.id;
          setUserId(signedInUserId);
        }
      } catch { /* continue without auth */ }

      let foundChart = false;
      let own: UserChart | null = null;
      // Connections are recalculated in the USER's system so synastry and
      // comparisons never mix zodiacs (a tropical Venus vs a sidereal Mars).
      let userSystem: ChartSystem = chartSystemFromRow(null);
      if (signedInUserId) {
        const { data: chartData, error: chartErr } = await supabase
          .from("charts")
          .select("*")
          .eq("user_id", signedInUserId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        // Not the same as having no chart: an empty map would tell them to start over.
        if (chartErr) { setLoadFailed(true); setIsLoading(false); return; }
        if (chartData) {
          own = {
            planets: chartData.planets || [],
            specialPoints: chartData.special_points || [],
            houses: chartData.houses || [],
            bigThree: chartData.big_three,
            birthDate: chartData.birth_date,
            birthTime: chartData.birth_time,
            // birth_time is "12:00" for an unknown time; this flag is the only
            // signal (solar-return angles and time depend on it).
            unknownTime: !!chartData.unknown_time,
            cityName: chartData.city_name ?? undefined,
            latitude: chartData.latitude,
            longitude: chartData.longitude,
            timezone: chartData.timezone,
            ...chartSystemFromRow(chartData),
          };
          setUserChart(own);
          userSystem = chartSystemFromRow(chartData);
          foundChart = true;
        }
      }

      if (!foundChart) {
        try {
          const stored = sessionStorage.getItem("chartResult");
          if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.planets && parsed.bigThree) {
              own = {
                planets: parsed.planets || [],
                specialPoints: parsed.specialPoints || [],
                houses: parsed.houses || [],
                bigThree: parsed.bigThree,
                birthDate: parsed.birthDate,
                birthTime: parsed.birthTime,
                unknownTime: !!parsed.unknownTime,
                latitude: parsed.latitude,
                longitude: parsed.longitude,
                timezone: parsed.timezone,
                ...chartSystemFromChart(parsed),
              };
              setUserChart(own);
              userSystem = chartSystemFromChart(parsed);
            }
          }
        } catch { /* ignore */ }
      }

      if (signedInUserId) {
        try {
          const { data: conns, error: connsErr } = await supabase
            .from("connections").select("*")
            .eq("user_id", signedInUserId)
            .order("created_at", { ascending: true });
          if (connsErr) { setLoadFailed(true); setIsLoading(false); return; }
          if (conns && conns.length > 0) {
            // Recalculate every connection's chart client-side to ensure
            // correct timezone + Placidus house cusps.
            const zoned = await fillConnectionZones(conns as any[], userSystem);
            // Compare again from today's charts, too. The saved comparison went
            // stale whenever the reader changed their own birth time or a time
            // zone was corrected, because nothing worked it out again.
            const mine = own?.planets?.length
              ? { planets: own.planets, specialPoints: own.specialPoints, unknownTime: !!own.unknownTime, vertex: userVertex(own) }
              : null;
            const recalculated = zoned.map((conn: any) => {
              if (!conn.birth_date || conn.latitude == null || conn.longitude == null) return conn;
              try {
                const fresh = calculateChart({
                  name: conn.name || "",
                  birthDate: conn.birth_date,
                  // No time: cast for noon and say so, or the noon Rising and
                  // houses stored when they were added stay on as fact.
                  birthTime: conn.birth_time || "12:00",
                  unknownTime: timeMissing(conn),
                  latitude: conn.latitude,
                  longitude: conn.longitude,
                  cityName: conn.city_name,
                  timezone: conn.timezone,
                  ...chartCalcParams(userSystem),
                }) as any;
                return {
                  ...conn,
                  big_three: fresh.bigThree,
                  planets: fresh.planets,
                  houses: fresh.houses,
                  aspects: fresh.aspects,
                  special_points: fresh.specialPoints || null,
                  midheaven: fresh.midheaven || null,
                  ...(mine ? {
                    synastry: calculateSynastry(
                      mine as any,
                      { planets: fresh.planets, specialPoints: fresh.specialPoints || [], unknownTime: timeMissing(conn), vertex: fresh.vertex ?? null } as any,
                      conn.category,
                    ),
                  } : {}),
                };
              } catch (err) {
                console.error("[maps recalc] Failed for", conn.name, err);
                return conn;
              }
            });
            setConnections(recalculated);
            // Dolly reads the saved copy, so keep it in step with the page.
            for (const conn of recalculated) {
              const was = zoned.find((c: any) => c.id === conn.id) as any;
              if (!conn.synastry || conn.synastry === was?.synastry || sameComparison(was?.synastry, conn.synastry)) continue;
              void supabase.from("connections").update({ synastry: conn.synastry }).eq("id", conn.id).then(() => {}, () => {});
            }
          } else {
            // Signed-in user has no connections yet — start empty, don't load someone else's localStorage
            setConnections([]);
          }
        } catch {
          setLoadFailed(true); setIsLoading(false); return;
        }
      } else {
        setConnections(loadLocalConnections());
      }

      setIsLoading(false);
    }
    load();
  }, []);

  // Load saved city + timeline on mount (scoped per user)
  useEffect(() => {
    if (userId) {
      try {
        const saved = localStorage.getItem(`mapped:city:${userId}`);
        if (saved) {
          const data = JSON.parse(saved);
          setCityName(data.name);
          if (data.date) setCityDate(data.date);
          setCityLat(data.lat);
          setCityLng(data.lng);
        }
      } catch { /* ignore */ }
    }
    setTimelineEntries(loadTimeline(userId));
  }, [userId]);

  // Load astrocartography when user opens the view
  useEffect(() => {
    if (!showAstroMap || astroLines || astroLoading) return;

    // Try to get birth data from userChart or fallback to sessionStorage
    let birthDate = userChart?.birthDate;
    let birthTime = userChart?.birthTime || "12:00";
    let birthLat = userChart?.latitude;
    let birthLng = userChart?.longitude;
    let birthZone: string | null | undefined = userChart?.timezone;

    if (!birthDate) {
      try {
        const raw = sessionStorage.getItem("chartResult");
        if (raw) {
          const parsed = JSON.parse(raw);
          birthDate = parsed.birthDate;
          birthTime = parsed.birthTime || "12:00";
          birthLat = parsed.latitude;
          birthLng = parsed.longitude;
          birthZone = parsed.timezone;
          // Also update userChart state for future use
          if (birthDate && userChart) {
            setUserChart({ ...userChart, birthDate, birthTime, latitude: birthLat, longitude: birthLng, timezone: parsed.timezone });
          }
        }
      } catch { /* ignore */ }
    }

    if (!birthDate) return; // truly no birth data available

    setAstroLoading(true);
    setAstroError(false);
    const [y, m, d] = String(birthDate).split("-").map(Number);
    const lat = Number(birthLat || 0), lng = Number(birthLng || 0);
    // Every line moves 1° of longitude per 4 minutes of birth time, so the
    // local time must become UT with the birthplace's real zone. Charts saved
    // before zones were stored hold "UTC" (a placeholder, not a zone): look
    // the zone up, and fall back to the coordinate estimate only if offline.
    const zoneReady: Promise<string | null | undefined> = isResolvedZone(birthZone)
      ? Promise.resolve(birthZone)
      : fetchBirthTimezone(lat, lng);
    zoneReady
      .then((zone) => fetch("/api/astrocartography", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthYear: y, birthMonth: m, birthDay: d,
          birthHourUtc: birthTimeToUtcHour(String(birthDate), String(birthTime || "12:00"), zone, lat, lng),
          birthLat: lat,
          birthLng: lng,
          targetLat: cityLat ?? birthLat ?? 30,
          targetLng: cityLng ?? birthLng ?? -98,
          radius: 8,
        }),
      }))
      .then(res => {
        if (!res.ok) { setAstroError(true); return null; }
        return res.json();
      })
      .then(data => {
        if (data) {
          setAstroLines(data.lines || []);
          setAstroNearby(data.nearbyLines || []);
          setAstroParans(data.parans || []);
        }
      })
      .catch(() => { setAstroError(true); })
      .finally(() => setAstroLoading(false));
  }, [showAstroMap]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Grouped connections ───

  const selected = useMemo(() => {
    const raw = connections.find((c) => c.id === selectedId) || null;
    return raw ? sanitizeConnection(raw) : null;
  }, [connections, selectedId]);

  // With no birth time, whatever changed sign that day could be in either of two.
  const either = useMemo(() => {
    if (!selected || !timeMissing(selected) || !selected.birth_date || selected.latitude == null || selected.longitude == null) return undefined;
    try {
      return (calculateChart({
        name: "", birthDate: selected.birth_date, birthTime: "12:00", unknownTime: true, latitude: selected.latitude, longitude: selected.longitude,
        cityName: selected.city_name, timezone: selected.timezone ?? undefined, ...chartCalcParams(chartSystemFromChart(userChart)),
      } as Parameters<typeof calculateChart>[0]) as unknown as { eitherSign?: Record<string, [string, string]> }).eitherSign;
    } catch { return undefined; }
  }, [selected, userChart]);

  // Auto-refresh stale synastry: stored synastry JSON predating the current
  // SYNASTRY_VERSION (old copy, nodal duplicates, direction bugs) gets
  // recalculated once when the connection is opened.
  const autoRecalcedIds = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!selectedId || !userChart) return;
    const raw = connections.find((c) => c.id === selectedId);
    if (!raw || !raw.planets || !raw.synastry) return;
    const storedVersion = (raw.synastry as { version?: number }).version ?? 0;
    if (storedVersion >= SYNASTRY_VERSION) return;
    if (autoRecalcedIds.current.has(raw.id)) return;
    autoRecalcedIds.current.add(raw.id);
    void recalcSynastry(raw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, userChart, connections]);

  // ─── Add person ───
  const handleAddPerson = useCallback(async () => {
    const problem = formProblem({ name: formName, relationship: formRelationship, birthDate: formBirthDate, lat: formLat, lng: formLng });
    if (problem) { setFormError(problem); return; }
    const name = formName.trim();
    /**
     * How many people this plan may have on the map.
     *
     * Was `tier === "free" && connections.length >= 1`, which gave every paid
     * plan an unlimited map. Mapped+ is now one person — your partner, with
     * every depth tool pointed at them — and the whole map is what Mapped
     * Complete opens. Read from limits rather than compared against a tier
     * name so the number lives in one place; the paywall names the right plan
     * because it reads it off the feature, not off a hardcoded string.
     */
    // A new partner takes the old one's place, so the old one doesn't count:
    // "Change partner" used to stop at the paywall.
    const addingPartner = RELATIONSHIP_OPTIONS.find((r) => r.value === formRelationship)?.category === "partner";
    const staying = addingPartner ? connections.filter((c) => c.category !== "partner") : connections;
    if (staying.length >= limits.synastryPartners) {
      if (gate("multiple_synastry")) return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      // Use same zodiac system as the user's chart
      // Same system as the user's chart (zodiac, ayanamsa, houses, nodes).
      const userCalcParams = chartCalcParams(chartSystemFromChart(userChart));

      const calcRes = await fetch("/api/chart/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          birthDate: formBirthDate,
          birthTime: formUnknownTime ? "12:00" : formBirthTime || "12:00",
          unknownTime: formUnknownTime || !formBirthTime,
          latitude: formLat,
          longitude: formLng,
          cityName: formCity,
          ...userCalcParams,
        }),
      });

      if (!calcRes.ok) throw new Error("Chart calculation failed");
      const chartResult = await calcRes.json();

      const rel = RELATIONSHIP_OPTIONS.find((r) => r.value === formRelationship);
      const category = rel?.category || "friend";

      // Calculate synastry with context
      let synastryResult = null;
      if (userChart) {
        const synRes = await fetch("/api/synastry", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chart1: { planets: userChart.planets, specialPoints: userChart.specialPoints, bigThree: userChart.bigThree, unknownTime: !!userChart.unknownTime, vertex: userVertex(userChart) },
            chart2: { planets: chartResult.planets, specialPoints: chartResult.specialPoints || [], bigThree: chartResult.bigThree, unknownTime: !!chartResult.unknownTime, vertex: chartResult.vertex ?? null },
            context: category,
          }),
        });
        if (synRes.ok) synastryResult = await synRes.json();
      }

      const newConn: Connection = {
        id: crypto.randomUUID(),
        name,
        relationship: formRelationship,
        category,
        birth_date: formBirthDate,
        birth_time: formUnknownTime ? null : formBirthTime || null,
        unknown_time: formUnknownTime || !formBirthTime,
        city_name: formCity,
        latitude: formLat,
        longitude: formLng,
        // Resolved server-side from the coordinates by /api/chart/calculate.
        timezone: chartResult.timezone ?? null,
        big_three: chartResult.bigThree,
        planets: chartResult.planets,
        houses: chartResult.houses,
        aspects: chartResult.aspects,
        special_points: chartResult.specialPoints || null,
        midheaven: chartResult.midheaven || null,
        synastry: synastryResult,
      };

      const oldPartners = category === "partner" ? connections.filter(c => c.category === "partner") : [];
      let stillThere: string[] = [];
      if (userId) {
        // Save the new person first. If that fails, say so and change nothing;
        // it used to show them on the map until the next visit.
        const { data: dbConn, error: dbErr } = await supabase
          .from("connections")
          .insert({ ...newConn, user_id: userId })
          .select().single();
        if (dbErr) {
          console.warn("[addPerson] save failed:", dbErr.message);
          throw new Error(notSaved(formName));
        }
        if (dbConn) newConn.id = dbConn.id;
        // Only now is it safe to remove the partner they replace.
        const removed = await Promise.all(oldPartners.map(async (old) => {
          const { error } = await supabase.from("connections").delete().eq("id", old.id);
          return error ? old.id : null;
        }));
        stillThere = removed.filter((id): id is string => id !== null);
      }

      // A replaced partner leaves the map, unless the database still has them.
      const gone = new Set(oldPartners.map(c => c.id).filter(id => !stillThere.includes(id)));
      const base = connections.filter(c => !gone.has(c.id));
      const updated = [...base, newConn];
      setConnections(updated);
      if (!userId) saveLocalConnections(updated);

      setFormName(""); setFormRelationship(""); setFormBirthDate("");
      setFormBirthTime(""); setFormUnknownTime(false); setFormCity("");
      setFormLat(null); setFormLng(null); setShowAddForm(false);
    } catch (err) {
      setFormError(formTrouble(err));
    } finally {
      setIsSubmitting(false);
    }
  }, [formName, formRelationship, formBirthDate, formBirthTime, formUnknownTime, formCity, formLat, formLng, userChart, userId, connections, tier, gate]);

  // ─── Remove a connection ───
  const handleRemoveConnection = useCallback(async (connId: string) => {
    setRemoveError(null);
    if (userId) {
      const { error } = await supabase.from("connections").delete().eq("id", connId);
      if (error) {
        // They'd have come back on the next visit with no explanation.
        console.warn("[removeConnection] failed:", error.message);
        setRemoveError({ id: connId, text: "They couldn\u2019t be removed just now, so they\u2019re still on your map. Check your connection and try again." });
        return;
      }
    }
    const updated = connections.filter(c => c.id !== connId);
    setConnections(updated);
    if (!userId) saveLocalConnections(updated);
    leaveView();
    setOpenAspect(null);
    setPersonTab("overview");
  }, [userId, connections, leaveView]);

  // ─── Edit person ───
  const handleEditPerson = useCallback(async () => {
    if (!editingConnectionId) return;
    const problem = formProblem({ name: formName, relationship: formRelationship, birthDate: formBirthDate, lat: formLat, lng: formLng });
    if (problem) { setFormError(problem); return; }
    const name = formName.trim();

    setIsSubmitting(true);
    setFormError("");

    try {
      const oldConn = connections.find(c => c.id === editingConnectionId);
      if (!oldConn) throw new Error("Connection not found");

      // Check if birth info changed (needs recalculation)
      const birthChanged =
        oldConn.birth_date !== formBirthDate ||
        (oldConn.birth_time || "") !== (formUnknownTime ? "" : formBirthTime) ||
        oldConn.latitude !== formLat ||
        oldConn.longitude !== formLng;

      let chartResult = null;
      let synastryResult = oldConn.synastry;

      if (birthChanged) {
        // Same system as the user's chart (zodiac, ayanamsa, houses, nodes).
        const userCalcParams = chartCalcParams(chartSystemFromChart(userChart));

        const calcRes = await fetch("/api/chart/calculate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            birthDate: formBirthDate,
            birthTime: formUnknownTime ? "12:00" : formBirthTime || "12:00",
            unknownTime: formUnknownTime || !formBirthTime,
            latitude: formLat,
            longitude: formLng,
            cityName: formCity,
            ...userCalcParams,
          }),
        });
        if (!calcRes.ok) {
          const errBody = await calcRes.json().catch(() => ({}));
          throw new Error(errBody.error || "Chart calculation failed. Check their birth info.");
        }
        chartResult = await calcRes.json();

        // Validate chart result has expected shape
        if (!chartResult?.planets || !chartResult?.bigThree) {
          throw new Error("Chart calculation returned incomplete data. Try again.");
        }

      }
      const cat = RELATIONSHIP_OPTIONS.find(r => r.value === formRelationship)?.category || oldConn.category;
      // A new chart needs a new comparison, and so does a friend who becomes family.
      if (birthChanged || cat !== oldConn.category) {
        const now = chartResult ?? {
          planets: oldConn.planets, specialPoints: oldConn.special_points, bigThree: oldConn.big_three, unknownTime: timeMissing(oldConn),
          vertex: chartVertex(oldConn.birth_date, oldConn.birth_time, oldConn.latitude, oldConn.longitude, oldConn.unknown_time, (userChart as any)?.zodiacSystem, (userChart as any)?.ayanamsa, oldConn.timezone),
        };
        if (userChart && now.planets) {
          try {
            const synRes = await fetch("/api/synastry", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                chart1: { planets: userChart.planets, specialPoints: userChart.specialPoints, bigThree: userChart.bigThree, unknownTime: !!userChart.unknownTime, vertex: userVertex(userChart) },
                chart2: { planets: now.planets, specialPoints: now.specialPoints || [], bigThree: now.bigThree, unknownTime: !!now.unknownTime, vertex: now.vertex ?? null },
                context: cat,
              }),
            });
            if (synRes.ok) synastryResult = await synRes.json();
          } catch {
            // Synastry failure shouldn't block the edit — just keep old synastry
            console.warn("[editPerson] Synastry recalc failed, keeping old data");
          }
        }
      }

      const category = cat;

      const updatedConn: Connection = {
        ...oldConn,
        name,
        relationship: formRelationship,
        category,
        birth_date: formBirthDate,
        birth_time: formUnknownTime ? null : formBirthTime || null,
        unknown_time: formUnknownTime || !formBirthTime,
        city_name: formCity,
        latitude: formLat,
        longitude: formLng,
        ...(chartResult ? {
          // A new place means a new zone; the old one must not follow it.
          timezone: chartResult.timezone ?? null,
          big_three: chartResult.bigThree,
          planets: chartResult.planets,
          houses: chartResult.houses,
          aspects: chartResult.aspects,
          special_points: chartResult.specialPoints || null,
          midheaven: chartResult.midheaven || null,
        } : {}),
        synastry: synastryResult,
      };

      if (userId) {
        // Only send fields that exist as columns in the connections table
        const dbPayload: Record<string, unknown> = {
          name: updatedConn.name,
          relationship: updatedConn.relationship,
          category: updatedConn.category,
          birth_date: updatedConn.birth_date,
          birth_time: updatedConn.birth_time,
          unknown_time: updatedConn.unknown_time,
          city_name: updatedConn.city_name,
          latitude: updatedConn.latitude,
          longitude: updatedConn.longitude,
          timezone: updatedConn.timezone,
          big_three: updatedConn.big_three,
          planets: updatedConn.planets,
          houses: updatedConn.houses,
          aspects: updatedConn.aspects,
          special_points: updatedConn.special_points,
          midheaven: updatedConn.midheaven,
          synastry: updatedConn.synastry,
        };
        const { data: kept, error: dbErr } = await supabase.from("connections").update(dbPayload).eq("id", updatedConn.id).select("id");
        if (dbErr) {
          console.warn("[editPerson] save failed:", dbErr.message);
          throw new Error(notSaved(formName));
        }
        // No error and no row: they were removed on another device meanwhile.
        if (!kept?.length) throw new Error(`${oldConn.name} was removed from your map on another device, so there was nothing to change.`);
      }

      const updated = connections.map(c => c.id === editingConnectionId ? updatedConn : c);
      setConnections(updated);
      if (!userId) saveLocalConnections(updated);

      setFormName(""); setFormRelationship(""); setFormBirthDate("");
      setFormBirthTime(""); setFormUnknownTime(false); setFormCity("");
      setFormLat(null); setFormLng(null); setShowAddForm(false);
      setEditingConnectionId(null);
      // After editing (especially birthday), go back to map view so
      // the detail view re-mounts cleanly when the user taps again.
      if (birthChanged) {
        // Their sky, year and shared chart were worked out from the old birth details.
        setTransitPersonId(null); setSolarReturnPersonId(null); setCompositePersonId(null);
        leaveView();
        setPersonTab("overview");
      }
    } catch (err) {
      console.warn("[editPerson] Error:", err);
      setFormError(formTrouble(err));
    } finally {
      setIsSubmitting(false);
    }
  }, [editingConnectionId, formName, formRelationship, formBirthDate, formBirthTime, formUnknownTime, formCity, formLat, formLng, userChart, userId, connections]);

  // ─── Recalc synastry ───
  async function recalcSynastry(conn: Connection) {
    if (!userChart || !conn.planets) return;
    setSynastryLoading(true);
    try {
      // The Vertex (a fated point) needs an accurate birth time + location.
      // Compute it fresh for both charts so it can drive fated marks.
      const connVertex = chartVertex(
        conn.birth_date, conn.birth_time,
        (conn as any).latitude, (conn as any).longitude,
        (conn as any).unknown_time, (userChart as any).zodiacSystem, (userChart as any).ayanamsa, conn.timezone,
      );
      const res = await fetch("/api/synastry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chart1: { planets: userChart.planets, specialPoints: userChart.specialPoints, bigThree: userChart.bigThree, unknownTime: !!userChart.unknownTime, vertex: userVertex(userChart) },
          chart2: { planets: conn.planets, specialPoints: conn.special_points || [], bigThree: conn.big_three, unknownTime: timeMissing(conn), vertex: connVertex },
          context: conn.category,
        }),
      });
      if (res.ok) {
        const synData = await res.json();
        if (userId) {
          try { await supabase.from("connections").update({ synastry: synData }).eq("id", conn.id); } catch { /* ignore */ }
        }
        const updated = connections.map((c) => c.id === conn.id ? { ...c, synastry: synData } : c);
        setConnections(updated);
        if (!userId) saveLocalConnections(updated);
      }
    } catch { /* silently fail */ }
    finally { setSynastryLoading(false); }
  }

  // ─── Resolve the user's current location (cache-first) for coordinate fallbacks ───
  async function resolveUserLoc() {
    if (!userId) return null;
    return getCachedLocation(userId) ?? (await fetchUserLocation(userId));
  }

  // ─── Fetch transits for a person ───
  async function fetchTransits(conn: Connection, date?: string) {
    if (!conn.planets) return;
    // Stepping through days quickly sends several requests, and only the last one counts.
    const turn = ++transitTurn.current;
    setTransitLoading(true);
    const useDate = date || transitDate;
    try {
      const loc = await resolveUserLoc();
      const res = await fetch("/api/transits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          natalPlanets: conn.planets,
          natalHouses: conn.houses || [],
          transitDate: useDate,
          latitude: conn.latitude ?? loc?.lat,
          longitude: conn.longitude ?? loc?.lng,
          zodiacSystem: userChart?.zodiacSystem || "tropical",
          ...(userChart?.zodiacSystem === "sidereal" ? { ayanamsa: userChart?.ayanamsa || "lahiri" } : {}),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (turn !== transitTurn.current) return;
        setTransitData(data);
        setTransitPersonId(conn.id);
      } else if (turn === transitTurn.current) setTransitData(null);
    } catch { if (turn === transitTurn.current) setTransitData(null); } // the page offers to try again
    finally { if (turn === transitTurn.current) setTransitLoading(false); }
  }

  // ─── Fetch solar return chart ───
  async function fetchSolarReturn(conn: Connection, year?: number) {
    if (!conn.planets) return;
    const targetYear = year || solarReturnYear;
    const turn = ++solarTurn.current;
    setSolarReturnLoading(true);
    try {
      // Find the natal Sun's absolute position
      const sunPlanet = conn.planets.find((p: any) => p.name === "Sun");
      if (!sunPlanet) { setSolarReturnLoading(false); return; }

      const loc = await resolveUserLoc();
      const res = await fetch("/api/chart/solar-return", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          natalSunAbsPos: sunPlanet.absPosition,
          birthDate: conn.birth_date,
          birthTime: conn.birth_time || "12:00",
          unknownTime: conn.unknown_time || !conn.birth_time,
          // Lets the API recompute the natal Sun unrounded (see calculateSolarReturn).
          birthTimezone: conn.timezone,
          birthLatitude: conn.latitude,
          birthLongitude: conn.longitude,
          // last resort — user has no location set
          latitude: conn.latitude ?? loc?.lat ?? DEFAULT_COORDS.lat,
          longitude: conn.longitude ?? loc?.lng ?? DEFAULT_COORDS.lng,
          year: targetYear,
          name: conn.name,
          cityName: conn.city_name || "",
          houseSystem: userChart?.houseSystem,
          zodiacSystem: userChart?.zodiacSystem || "tropical",
          ...(userChart?.zodiacSystem === "sidereal" ? { ayanamsa: userChart?.ayanamsa || "lahiri" } : {}),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (turn !== solarTurn.current) return;
        setSolarReturnData(hedgeReturnMoon(data));
        setSolarReturnPersonId(conn.id);
        setSolarReturnYear(targetYear);
      } else if (turn === solarTurn.current) setSolarReturnData(null);
    } catch (err) {
      console.warn("Solar return fetch error:", err);
      if (turn === solarTurn.current) setSolarReturnData(null);
    } finally {
      if (turn === solarTurn.current) setSolarReturnLoading(false);
    }
  }

  // ─── Fetch composite chart ───
  async function fetchComposite(conn: Connection) {
    if (!conn.planets || !userChart?.planets) return;
    const turn = ++compositeTurn.current;
    setCompositeLoading(true);
    try {
      const res = await fetch("/api/composite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chart1: {
            planets: userChart.planets,
            houses: userChart.houses || [],
            specialPoints: userChart.specialPoints || [],
            unknownTime: !!userChart.unknownTime,
          },
          chart2: {
            planets: conn.planets,
            houses: conn.houses || [],
            specialPoints: conn.special_points || [],
            unknownTime: timeMissing(conn),
          },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (turn !== compositeTurn.current) return;
        setCompositeData(data);
        setCompositePersonId(conn.id);
      }
    } catch (err) {
      console.warn("Composite fetch error:", err);
    } finally {
      if (turn === compositeTurn.current) setCompositeLoading(false);
    }
  }

  // ─── Fetch both transit sets for the overlap view (parallel) ───
  async function fetchBothTransits(conn: Connection) {
    const errors: string[] = [];

    // Set BOTH loading states upfront before any awaits to prevent race conditions
    setSelfTransitLoading(true);
    setOverlapTransitLoading(true);

    const today = localDay();
    const loc = await resolveUserLoc();

    // Build both requests
    // Get YOUR planet data: try userChart → sessionStorage → Supabase direct query
    let selfPlanets: unknown[] | null = userChart?.planets && userChart.planets.length > 0 ? userChart.planets : null;
    let selfHouses: unknown[] = userChart?.houses || [];
    let selfLat: number | undefined = userChart?.latitude ?? loc?.lat;
    let selfLng: number | undefined = userChart?.longitude ?? loc?.lng;

    if (!selfPlanets) {
      try {
        const stored = sessionStorage.getItem("chartResult");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.planets?.length > 0) {
            selfPlanets = parsed.planets;
            selfHouses = parsed.houses || [];
            selfLat = parsed.latitude || selfLat;
            selfLng = parsed.longitude || selfLng;
          }
        }
      } catch { /* ignore */ }
    }

    // Last resort: query Supabase directly — get auth session fresh (don't rely on userId state)
    if (!selfPlanets) {
      try {
        const { data: { session: authSession } } = await supabase.auth.getSession();
        const uid = authSession?.user?.id || userId;
        if (uid) {
          const { data: freshChart } = await supabase
            .from("charts")
            .select("planets, houses, latitude, longitude")
            .eq("user_id", uid)
            .order("created_at", { ascending: false })
            .limit(1)
            .single();
          if (freshChart && freshChart.planets?.length > 0) {
            selfPlanets = freshChart.planets as unknown[];
            selfHouses = (freshChart.houses || []) as unknown[];
            selfLat = freshChart.latitude ?? selfLat;
            selfLng = freshChart.longitude ?? selfLng;
            setUserChart((prev) => prev ? { ...prev, planets: freshChart.planets, houses: freshChart.houses || [] } : {
              planets: freshChart.planets as Planet[],
              specialPoints: [],
              houses: (freshChart.houses || []) as UserChart["houses"],
              bigThree: { sun: "", moon: "", rising: "" },
              latitude: freshChart.latitude,
              longitude: freshChart.longitude,
            });
            if (!userId) setUserId(uid);
          }
        }
      } catch { /* ignore */ }
    }

    const selfPromise = selfPlanets
      ? fetch("/api/transits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            natalPlanets: selfPlanets,
            natalHouses: selfHouses,
            transitDate: today,
            latitude: selfLat,
            longitude: selfLng,
            zodiacSystem: userChart?.zodiacSystem || "tropical",
            ...(userChart?.zodiacSystem === "sidereal" ? { ayanamsa: userChart?.ayanamsa || "lahiri" } : {}),
          }),
        })
          .then(async (res) => {
            if (res.ok) { setSelfTransitData(await res.json()); setSelfTransitDateLoaded(today); }
            else { errors.push(`Your transits failed (${res.status})`); console.error("Self transit:", res.status, await res.text()); }
          })
          .catch((err) => { errors.push(`Your transits: ${err}`); console.error("Self transit error:", err); })
      : Promise.resolve(errors.push("Your chart has no planet data — try recalculating your chart on the You tab"));

    const overlapPromise = conn.planets
      ? fetch("/api/transits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            natalPlanets: conn.planets,
            natalHouses: conn.houses || [],
            transitDate: today,
            latitude: conn.latitude ?? loc?.lat,
            longitude: conn.longitude ?? loc?.lng,
            zodiacSystem: userChart?.zodiacSystem || "tropical",
            ...(userChart?.zodiacSystem === "sidereal" ? { ayanamsa: userChart?.ayanamsa || "lahiri" } : {}),
          }),
        })
          .then(async (res) => {
            if (res.ok) { setOverlapTransitData(await res.json()); setOverlapTransitPersonId(conn.id); }
            else { errors.push(`${conn.name} transits failed (${res.status})`); console.error("Overlap transit:", res.status, await res.text()); }
          })
          .catch((err) => { errors.push(`${conn.name} transits: ${err}`); console.error("Overlap transit error:", err); })
      : Promise.resolve(errors.push(`${conn.name} has no planet data`));

    // Wait for BOTH to complete before clearing loading
    await Promise.all([selfPromise, overlapPromise]);

    setSelfTransitLoading(false);
    setOverlapTransitLoading(false);
    if (errors.length > 0) console.warn("Between us:", errors.join(" · "));
  }

  // Standalone fetcher for the "You" circle tap (no overlap needed)
  async function fetchSelfTransits(date?: string) {
    if (!userChart?.planets) return;
    const turn = ++selfTransitTurn.current;
    setSelfTransitLoading(true);
    const useDate = date || selfTransitDate;
    try {
      const loc = await resolveUserLoc();
      const res = await fetch("/api/transits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          natalPlanets: userChart.planets,
          natalHouses: userChart.houses || [],
          transitDate: useDate,
          latitude: userChart.latitude ?? loc?.lat,
          longitude: userChart.longitude ?? loc?.lng,
          zodiacSystem: userChart.zodiacSystem || "tropical",
          ...(userChart.zodiacSystem === "sidereal" ? { ayanamsa: userChart.ayanamsa || "lahiri" } : {}),
        }),
      });
      const data = res.ok ? await res.json() : null;
      if (turn !== selfTransitTurn.current) return;
      setSelfTransitData(data);
      setSelfTransitDateLoaded(data ? useDate : null);
      if (data && useDate === localDay()) setSelfToday(data.transitAspects ?? null);
    } catch (err) {
      console.warn("Self transit error:", err);
      if (turn === selfTransitTurn.current) { setSelfTransitData(null); setSelfTransitDateLoaded(null); }
    } finally { if (turn === selfTransitTurn.current) setSelfTransitLoading(false); }
  }

  // The tree and your own page both start with today's sky, so it's asked for once your chart is here.
  const selfAsked = useRef(false);
  useEffect(() => {
    if (selectedId) { selfAsked.current = false; return; }
    if (selfAsked.current || !userChart?.planets?.length || selfTransitData || selfTransitLoading) return;
    selfAsked.current = true;
    fetchSelfTransits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, userChart, selfTransitData, selfTransitLoading]);

  // ─── Fetch self solar return ───
  const [selfSolarReturn, setSelfSolarReturn] = useState<Record<string, any> | null>(null);
  const [selfSolarLoading, setSelfSolarLoading] = useState(false);
  const [selfSolarYear, setSelfSolarYear] = useState(() => new Date().getFullYear());

  async function fetchSelfSolarReturn(year?: number) {
    if (!userChart?.planets) return;
    const targetYear = year || selfSolarYear;
    const turn = ++selfSolarTurn.current;
    setSelfSolarLoading(true);
    try {
      const sunPlanet = userChart.planets.find((p: any) => p.name === "Sun");
      if (!sunPlanet) { setSelfSolarLoading(false); return; }

      const loc = await resolveUserLoc();
      const res = await fetch("/api/chart/solar-return", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          natalSunAbsPos: sunPlanet.absPosition,
          birthDate: userChart.birthDate,
          birthTime: userChart.birthTime || "12:00",
          unknownTime: !!userChart.unknownTime || !userChart.birthTime,
          // Lets the API recompute the natal Sun unrounded (see calculateSolarReturn).
          birthTimezone: userChart.timezone,
          birthLatitude: userChart.latitude,
          birthLongitude: userChart.longitude,
          // last resort — user has no location set
          latitude: userChart.latitude ?? loc?.lat ?? DEFAULT_COORDS.lat,
          longitude: userChart.longitude ?? loc?.lng ?? DEFAULT_COORDS.lng,
          year: targetYear,
          name: "You",
          houseSystem: userChart.houseSystem,
          zodiacSystem: userChart.zodiacSystem || "tropical",
          ...(userChart.zodiacSystem === "sidereal" ? { ayanamsa: userChart.ayanamsa || "lahiri" } : {}),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (turn !== selfSolarTurn.current) return;
        setSelfSolarReturn(hedgeReturnMoon(data));
        setSelfSolarYear(targetYear);
      } else if (turn === selfSolarTurn.current) setSelfSolarReturn(null);
    } catch (err) {
      console.warn("Self solar return error:", err);
      if (turn === selfSolarTurn.current) setSelfSolarReturn(null);
    } finally {
      if (turn === selfSolarTurn.current) setSelfSolarLoading(false);
    }
  }

  // ─── Generate family analysis ───
  function handleFamilyAnalysis() {
    if (!userChart) return;
    setAnalysisLoading(true);
    setTimeout(() => {
      const analysis = generateFamilyAnalysis(userChart, connections);
      const saved: SavedFamily = { sig: familySignature(connections), analysis };
      setSavedFamily(saved);
      try { localStorage.setItem(familyKey(userId), JSON.stringify(saved)); } catch { /* ignore */ }
      setFamilyAnalysis(analysis);
      enterView("?view=patterns");
      setAnalysisLoading(false);
      setShowFamilyPanel(false);
    }, 500);
  }

  // ─── Helpers ───
  const inputClass = `w-full px-4 py-3 rounded-xl bg-surface border border-foreground/18
    text-foreground placeholder:text-muted text-sm
    focus:outline-none focus:border-terracotta/50 focus:ring-1 focus:ring-terracotta/25`;

  function changeFormCity(val: string) {
    setFormCity(val);
    if (val !== pickedCity.current) { setFormLat(null); setFormLng(null); }
  }

  // Your map holds one partner. Say who is replaced before it happens.
  const currentPartner = connections.find((c) => c.category === "partner");
  const replacingPartner = !editingConnectionId && formRelationship === "partner" && currentPartner
    ? `This replaces ${currentPartner.name} as your partner on the map.`
    : null;

  function openAddForm(category: string) {
    pickedCity.current = "";
    setEditingConnectionId(null);
    setAddCategory(category);
    setShowAddForm(true);
    setFormRelationship("");
    setFormName("");
    setFormBirthDate("");
    setFormBirthTime("");
    setFormUnknownTime(false);
    setFormCity("");
    setFormLat(null);
    setFormLng(null);
    setFormError("");
  }

  function openEditForm(conn: Connection) {
    setEditingConnectionId(conn.id);
    setAddCategory(conn.category);
    setFormName(conn.name);
    setFormRelationship(conn.relationship);
    setFormBirthDate(conn.birth_date);
    setFormBirthTime(conn.birth_time || "");
    setFormUnknownTime(conn.unknown_time);
    pickedCity.current = conn.city_name || "";
    setFormCity(conn.city_name || "");
    setFormLat(conn.latitude);
    setFormLng(conn.longitude);
    setFormError("");
    setShowAddForm(true);
  }

  // Editing offers every relationship, so a friend can become a brother. "Partner"
  // is left out while someone else already is one, because the map holds one.
  const filteredRelationships = editingConnectionId
    ? RELATIONSHIP_OPTIONS.filter((r) => r.category !== "partner" || !currentPartner || currentPartner.id === editingConnectionId)
    : addCategory
    ? addCategory === "circle"
      ? RELATIONSHIP_OPTIONS.filter((r) => CIRCLE_RELATIONSHIPS.includes(r.value))
      : addCategory === "origin"
        ? RELATIONSHIP_OPTIONS.filter((r) => ORIGIN_RELATIONSHIPS.includes(r.value))
        : RELATIONSHIP_OPTIONS.filter((r) => r.category === addCategory)
    : RELATIONSHIP_OPTIONS;

  /* ═══════════════════════════════════════════
     Render
     ═══════════════════════════════════════════ */

  if (loadFailed) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center">
        <h1 className="text-2xl text-foreground mb-2" style={{ fontFamily: "var(--font-heading)" }}>Your connections did not load</h1>
        <p className="text-secondary text-sm mb-6 max-w-xs leading-relaxed">Everyone you added is safe. Check your connection and try again.</p>
        <button type="button" onClick={() => window.location.reload()} className="px-8 min-h-[44px] rounded-full font-semibold text-sm" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>Try again</button>
      </main>
    );
  }
  if (isLoading) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    );
  }

  // ─── Self view: My Transits + Relationship weather ───
  if (showSelfView) {
    const solar = selfSolarReturn, noTime = !!userChart?.unknownTime;
    const solarSigns = (["sun", "moon", "rising"] as const).flatMap((k) => (solar?.bigThree?.[k] ? [{ label: k[0].toUpperCase() + k.slice(1), value: signWord(solar.bigThree[k]) }] : []));
    const lord = userChart?.birthDate && userChart.houses?.length && !noTime ? getLordOfTheYear(userChart.birthDate, userChart.planets, userChart.houses, new Date(`${selfTransitDate}T12:00:00`)) : null;
    const next = lord ? new Date(lord.nextBirthday) : null;
    const loadYear = (y: number) => { setSelfSolarYear(y); fetchSelfSolarReturn(y); };
    const pick = (id: string | null) => {
      setOverlapPersonId(id);
      setOverlapTransitData(null);
      setOverlapTransitPersonId(null);
      const conn = connections.find((c) => c.id === id);
      if (conn) { setSelfTransitData(null); fetchBothTransits(conn); }
    };
    return (
      <DetailErrorBoundary onReset={leaveView}>
        <YouPage
          tab={selfTab}
          onTab={(tab) => {
            setSelfTab(tab);
            // The Between us tab refills this with today's sky, so read the chosen day again.
            if (tab === "transits" && (!selfTransitData || selfTransitDateLoaded !== selfTransitDate) && !selfTransitLoading) fetchSelfTransits();
            if (tab === "solar" && !selfSolarReturn && !selfSolarLoading) loadYear(birthdayYear(userChart?.birthDate));
          }}
          onBack={() => { leaveView(); pick(null); }}
          onEdit={() => router.push(userChart?.planets?.length ? "/chart/new?edit=true" : "/chart/new")}
          sun={userChart?.bigThree?.sun || null} hasChart={!!userChart?.planets?.length} noTime={noTime} houses={(userChart?.houses as Cusp[] | undefined) ?? []}
          transits={{
            data: selfTransitData?.transitAspects ?? null, sky: (selfTransitData?.transitPlanets ?? []).map((b) => ({ ...b, house: null })), busy: selfTransitLoading, date: selfTransitDate,
            setDate: (d) => { setSelfTransitDate(d); fetchSelfTransits(d); }, retry: () => fetchSelfTransits(),
          }}
          lead={lord && next ? { planet: lord.lordPlanet, house: lord.profectionHouse, until: localDay(next) } : null}
          solar={{
            data: solar, busy: selfSolarLoading, year: selfSolarYear, setYear: loadYear, retry: () => fetchSelfSolarReturn(),
            when: solar ? returnWords(solar) : null,
            tools: solar && (
              <>
                <ShareCard type="solar" name="My" theme={generateYearSummary(solar).title} subtitle={solarSigns.map((x) => `${x.value} ${x.label}`).join(" · ") || undefined} highlights={solarSigns} />
                <ExportButton label="Save a copy" type="solar-return" name="My Solar Return" bigThree={solar.bigThree} planets={solar.planets} houses={solar.houses} aspects={solar.aspects} specialPoints={solar.specialPoints}
                  meta={{ year: String(selfSolarYear), returnWhen: solarReturnWhen(solar), returnUtc: solar.unknownTime ? "" : solar.returnUtc || "" }} />
              </>
            ),
          }}
          between={{
            people: connections.filter((c) => c.planets).map((c) => ({ id: c.id, name: c.name, first: c.name.split(" ")[0], relation: RELATIONSHIP_OPTIONS.find((r) => r.value === c.relationship)?.label ?? c.relationship, sun: c.big_three?.sun ?? null, noTime: timeMissing(c) })),
            id: overlapPersonId, pick, busy: selfTransitLoading || overlapTransitLoading,
            yours: selfTransitData?.transitAspects ?? null, theirs: overlapTransitPersonId === overlapPersonId ? overlapTransitData?.transitAspects ?? null : null,
            retry: () => { const conn = connections.find((c) => c.id === overlapPersonId); if (conn) fetchBothTransits(conn); },
          }}
        />
      </DetailErrorBoundary>
    );
  }

  // ─── Detail view for selected connection ───
  if (selected) {
    let syn: SynastryData | null = null;
    let bt: { sun: string; moon: string; rising: string } | null = null;
    let personPlanets: Planet[] = [];
    let personHouses: { number: number; sign: string; signNum: number; position: number; absPosition: number }[] = [];
    let isPartner = false;
    let reading: ConnectionReading<CrossAspect> | null = null;

    try {
      syn = (selected.synastry as SynastryData | null) ?? null;
      bt = selected.big_three ?? null;
      personPlanets = selected.planets || [];
      personHouses = (selected.houses || []) as { number: number; sign: string; signNum: number; position: number; absPosition: number }[];
      isPartner = selected.category === "partner";

      // Normalize synastry data — Supabase JSONB round-trips can drop empty arrays
      if (syn) {
        if (!Array.isArray(syn.crossAspects)) syn.crossAspects = [];
        if (!Array.isArray(syn.themes)) syn.themes = [];
        if (!Array.isArray(syn.fatedContacts)) syn.fatedContacts = [];
        if (typeof syn.harmony !== "number") syn.harmony = 0;
        if (typeof syn.tension !== "number") syn.tension = 0;
      }

      // Compute compatibility
      if (syn) {
        reading = buildConnectionReading(
          syn,
          selected.name.split(" ")[0] || "them",
          selected.category as Relationship,
          { you: !!userChart?.unknownTime, them: timeMissing(selected) },
        );
      }
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : "Unknown error";
      const errStack = e instanceof Error ? e.stack : "";
      console.error("[maps] Detail view setup crashed:", e, "\nStack:", errStack, "\nSelected:", JSON.stringify({ name: selected.name, category: selected.category, hasSyn: !!selected.synastry, hasPlanets: !!selected.planets, planetHouses: selected.planets?.slice(0,3).map(p => ({ n: p.name, h: p.house, ht: typeof p.house })) }));
      // Show error fallback instead of crashing the page
      return (
        <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
          <p className="text-secondary text-sm mb-2">Something went wrong loading this chart (setup).</p>
          <p className="text-muted text-xs mb-4 max-w-sm break-words">{errMsg}</p>
          <pre className="text-muted text-[8px] leading-tight mb-4 max-w-sm overflow-auto max-h-48 text-left whitespace-pre-wrap break-all bg-foreground/5 p-2 rounded">{errStack}</pre>
          <button
            onClick={() => { leaveView(); setPersonTab("overview"); }}
            className="px-5 py-2 rounded-full bg-terracotta text-cream text-sm font-medium"
          >
            Back to your map
          </button>
        </main>
      );
    }

    // Safe first-name helper — guards against non-string name from Supabase
    const firstName = String(selected.name || "").split(" ")[0] || "them";
    const moonLabel = moonText(selected, userChart);
    const noTime = timeMissing(selected);
    const open = noTime ? unsureSigns(selected.birth_date, selected.latitude, selected.longitude, userChart, selected.timezone) : [];
    const sunLabel = open.find((x) => x.planet === "Sun")?.label;
    const person: Person = {
      name: String(selected.name || "Them"), first: firstName === "them" ? "Them" : firstName, relationship: RELATIONSHIP_OPTIONS.find((r) => r.value === selected.relationship)?.label ?? selected.relationship,
      category: selected.category as Relationship, birthDate: selected.birth_date, birthTime: selected.birth_time, noTime,
      city: selected.city_name, latitude: selected.latitude, longitude: selected.longitude, timezone: selected.timezone,
      sun: sunLabel ? null : bt?.sun || null, sunLabel, unsure: open.map((x) => x.planet), either, rising: noTime ? null : bt?.rising || null, moonLabel,
      // The code for the one sign it can be, or nothing when it could be either of two.
      moon: Object.keys(SIGN_FULL).find((k) => SIGN_FULL[k] === moonLabel) ?? null,
    };
    const openPersonTab = (tab: PersonTab) => {
      setPersonTab(tab);
      if (!selected.planets) return;
      if (tab === "composite" && userChart?.planets && (compositePersonId !== selected.id || !compositeData)) fetchComposite(selected);
      if (tab === "transits" && (transitPersonId !== selected.id || !transitData)) fetchTransits(selected);
      if (tab === "solar" && (solarReturnPersonId !== selected.id || !solarReturnData)) {
      const y = solarReturnPersonId === selected.id ? solarReturnYear : birthdayYear(selected.birth_date);
      setSolarReturnYear(y);
      fetchSolarReturn(selected, y);
    }
    };
    const signLine = (three: { sun?: string; moon?: string; rising?: string } | null | undefined) =>
      [["sun", "Sun"], ["moon", "Moon"], ["rising", "Rising"]].flatMap(([k, label]) => {
        const v = three?.[k as "sun"];
        return v ? [{ label, value: SIGN_FULL[v] || v }] : [];
      });
    /** Share and save, for whichever tab is open. */
    const personTools = (tab: PersonTab, title: string) => {
      const them = [{ label: "Sun", value: sunLabel ?? SIGN_FULL[bt?.sun ?? ""] ?? "" }, { label: "Moon", value: moonLabel }, { label: "Rising", value: noTime ? "" : SIGN_FULL[bt?.rising ?? ""] ?? "" }].filter((x) => x.value);
      const text = (x: { label: string; value: string }[]) => x.map((i) => `${i.value} ${i.label}`).join(" · ") || undefined;
      if (tab === "chart") return (
        <>
          <ShareCard type="natal" name={selected.name} subtitle={text(them)} highlights={personPlanets.slice(0, 6).map((p) => ({ label: p.name, value: SIGN_FULL[p.sign] || p.sign }))} />
          <ExportButton label="Save a copy" type="natal-chart" name={selected.name} bigThree={bt || undefined} planets={selected.planets || undefined} houses={(selected.houses as unknown[]) || undefined} aspects={(selected.aspects as unknown[]) || undefined} specialPoints={selected.special_points || undefined} />
        </>
      );
      if (tab === "synastry" && reading && syn && reading.all.length) return (
        <>
          <ShareCard type="synastry" name="You" name2={firstName} score={reading.score}
            subtitle={text(signLine(userChart?.bigThree).filter((x) => x.label !== "Rising" && !(userChart?.unknownTime && x.label === "Moon")))} subtitle2={text(them.filter((x) => x.label !== "Rising"))}
            highlights={[{ label: "Easy", value: String(syn.harmony) }, { label: "Takes care", value: String(syn.tension) }, { label: "Meaningful", value: String(syn.fatedContacts.length) }]} />
          <ExportButton label="Save a copy" type="synastry" name="You" name2={firstName} aspects={reading.all}
            meta={{ "Score": String(reading.score), "Harmonious aspects": String(syn.harmony), "Challenging aspects": String(syn.tension), "Meaningful contacts": String(syn.fatedContacts.length) }} />
        </>
      );
      if (tab === "composite" && compositeData && compositePersonId === selected.id) return (
        <>
          <ShareCard type="composite" name="You" name2={firstName} theme={title} subtitle={text(signLine(compositeData.bigThree))} highlights={signLine(compositeData.bigThree)} />
          <ExportButton label="Save a copy" type="composite" name="You" name2={firstName} bigThree={compositeData.bigThree} planets={compositeData.planets} houses={compositeData.houses} aspects={compositeData.aspects} specialPoints={compositeData.specialPoints} />
        </>
      );
      if (tab === "solar" && solarReturnData && solarReturnPersonId === selected.id) return (
        <>
          <ShareCard type="solar" name={selected.name} theme={title} subtitle={text(signLine(solarReturnData.bigThree))} highlights={signLine(solarReturnData.bigThree)} />
          <ExportButton label="Save a copy" type="solar-return" name={selected.name} bigThree={solarReturnData.bigThree} planets={solarReturnData.planets} houses={solarReturnData.houses} aspects={solarReturnData.aspects} specialPoints={solarReturnData.specialPoints}
            meta={{ year: String(solarReturnYear), returnWhen: solarReturnWhen(solarReturnData), returnUtc: solarReturnData.unknownTime ? "" : solarReturnData.returnUtc || "" }} />
        </>
      );
      return null;
    };

    return (
      <DetailErrorBoundary onReset={() => { leaveView(); setPersonTab("overview"); }}>
      <PersonPage
        key={selected.id}
        person={person}
        you={{
          planets: (userChart?.planets as Body[] | undefined) ?? null, noTime: !!userChart?.unknownTime,
          unsure: userChart?.unknownTime ? unsureSigns(userChart.birthDate, userChart.latitude, userChart.longitude, userChart, userChart.timezone).map((x) => x.planet) : undefined,
        }}
        tab={personTab}
        onTab={openPersonTab}
        onBack={() => { leaveView(); setPersonTab("overview"); }}
        onEdit={() => openEditForm(selected)}
        onRemove={() => { if (confirm(`Remove ${selected.name} from your map?`)) handleRemoveConnection(selected.id); }}
        removeError={removeError?.id === selected.id ? removeError.text : null}
        onChangePartner={isPartner ? () => { leaveView(); setTimeout(() => openAddForm("partner"), 80); } : undefined}
        planets={personPlanets.length ? (personPlanets as Body[]) : null}
        houses={personHouses}
        points={(selected.special_points || []) as Body[]}
        aspects={(selected.aspects || []) as Asp[]}
        reading={reading}
        compare={selected.planets ? { run: () => recalcSynastry(selected), busy: synastryLoading } : undefined}
        composite={{ data: compositePersonId === selected.id ? compositeData : null, busy: compositeLoading, retry: () => fetchComposite(selected) }}
        transits={{
          data: transitPersonId === selected.id ? transitData?.transitAspects ?? null : null, sky: transitPersonId === selected.id ? (transitData?.transitPlanets ?? []).map((b) => ({ ...b, house: null })) : [], busy: transitLoading, date: transitDate,
          setDate: (d) => { setTransitDate(d); fetchTransits(selected, d); }, retry: () => fetchTransits(selected),
        }}
        solar={{
          data: solarReturnPersonId === selected.id ? solarReturnData : null, busy: solarReturnLoading, year: solarReturnYear,
          when: solarReturnData && solarReturnPersonId === selected.id ? returnWords(solarReturnData) : null,
          setYear: (y) => { setSolarReturnYear(y); fetchSolarReturn(selected, y); }, retry: () => fetchSolarReturn(selected),
        }}
        tools={personTools}
      />

        {/* Edit modal (must be inside this return block) */}
        {showAddForm && (
          <div className="fixed inset-0 z-50 flex items-end justify-center backdrop-blur-sm" style={{ backgroundColor: "var(--modal-overlay)" }}
            onClick={(e) => { if (e.target === e.currentTarget) { setShowAddForm(false); setEditingConnectionId(null); } }}>
            <div className="w-full max-w-lg max-h-[85vh] rounded-t-2xl border border-foreground/18 bg-background animate-slide-up flex flex-col">
              <div className="flex items-center justify-between p-5 pb-2 flex-shrink-0">
                <h3 className="text-lg text-foreground" style={{ fontFamily: "var(--font-heading)" }}>
                  {editingConnectionId ? "Edit info" : "Add a person"}
                </h3>
                <button onClick={() => { setShowAddForm(false); setEditingConnectionId(null); }} aria-label="Close" className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted hover:text-foreground transition-colors">
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="flex flex-col gap-3 px-5 pb-6 overflow-y-auto">
                <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)}
                  placeholder="Their name" aria-label="Their name" className={inputClass} />
                <select value={formRelationship} onChange={(e) => setFormRelationship(e.target.value)}
                  aria-label="Relationship type"
                  className={`${inputClass} ${!formRelationship ? "text-muted" : ""}`}>
                  <option value="" disabled>Relationship</option>
                  {filteredRelationships.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
                <input type="date" min="1800-01-01" max={localDay()} value={formBirthDate} onChange={(e) => setFormBirthDate(e.target.value)}
                  aria-label="Their birth date" className={inputClass} />
                {!formUnknownTime && (
                  <input type="time" value={formBirthTime} onChange={(e) => setFormBirthTime(e.target.value)}
                    aria-label="Their birth time" className={inputClass} />
                )}
                <label className="flex items-center gap-2 text-muted text-xs">
                  <input type="checkbox" checked={formUnknownTime}
                    onChange={(e) => setFormUnknownTime(e.target.checked)}
                    aria-label="Birth time unknown"
                    style={{ appearance: "auto", width: 18, height: 18, accentColor: "var(--terracotta)" }} />
                  Birth time unknown
                </label>
                <CitySearch
                  value={formCity}
                  onChange={changeFormCity}
                  onSelect={(loc: LocationResult) => {
                    pickedCity.current = loc.display_name;
                    setFormCity(loc.display_name);
                    setFormLat(parseFloat(loc.lat));
                    setFormLng(parseFloat(loc.lon));
                  }}
                />
                {replacingPartner && <p className="text-secondary text-xs">{replacingPartner}</p>}
                {formError && <p role="alert" className="text-terracotta text-xs">{formError}</p>}
                <button onClick={editingConnectionId ? handleEditPerson : handleAddPerson} disabled={isSubmitting}
                  className="px-6 py-3 rounded-full bg-terracotta text-cream font-semibold text-sm tracking-wide hover:bg-terracotta-light active:scale-[0.98] transition-all disabled:opacity-50 mt-2">
                  {isSubmitting
                    ? (editingConnectionId ? "Updating chart..." : "Calculating their chart...")
                    : (editingConnectionId ? "Save changes" : "Add to map")}
                </button>
              </div>
            </div>
          </div>
        )}
      </DetailErrorBoundary>
    );
  }

  // ─── Family Analysis view ───
  if (familyAnalysis) {
    return (
      <main className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full overflow-y-auto">
        <button
          onClick={leaveView}
          className="flex items-center gap-2 text-muted text-sm mb-6 active:text-secondary"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to your map
        </button>

        <div className="text-center mb-8">
          <h2 className="text-2xl text-foreground mb-2" style={{ fontFamily: "var(--font-heading)" }}>
            Family Analysis
          </h2>
          <p className="text-muted text-sm">
            How your family&rsquo;s charts shaped who you are.
          </p>
        </div>

        {/* Parent Profiles */}
        {familyAnalysis.parentProfiles.map((parent, pi) => (
          <div key={pi} className="mb-8">
            {/* Parent header */}
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-lg text-foreground" style={{ fontFamily: "var(--font-heading)" }}>
                {parent.name}
              </h2>
              <span className="text-muted text-xs">{parent.role}</span>
            </div>
            <p className="text-muted text-xs mb-4">{parent.bigThree}</p>

            {/* Their shadows */}
            {parent.shadows.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-muted text-xs uppercase tracking-widest">Their patterns</p>
                  <InfoTip
                    term="Shadow Patterns"
                    explanation="These are your parent's hardwired tendencies — their conflict style, fears, and emotional coping. You absorbed these growing up whether you wanted to or not."
                  />
                </div>
                <div className="flex flex-col gap-2">
                  {parent.shadows.map((s, si) => (
                    <div key={si} className="rounded-lg border border-terracotta/10 bg-terracotta/5 px-3 py-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-terracotta text-sm font-medium">{s.label}</span>
                        <span className="text-muted text-[10px]">{s.planet}</span>
                      </div>
                      <p className="text-secondary text-xs leading-relaxed">{s.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* What they gave you */}
            {parent.gifts.length > 0 && (
              <div className="mb-4">
                <p className="text-muted text-xs uppercase tracking-widest mb-2">What they gave you</p>
                <div className="flex flex-col gap-2">
                  {parent.gifts.map((g, gi) => (
                    <div key={gi} className="rounded-lg border border-sage/10 bg-sage/5 px-3 py-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sage text-sm font-medium">{g.label}</span>
                        <span className="text-muted text-[10px]">{g.planet}</span>
                      </div>
                      <p className="text-secondary text-xs leading-relaxed">{g.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Friction with you */}
            {parent.frictionWithYou.length > 0 && (
              <div className="mb-4">
                <p className="text-muted text-xs uppercase tracking-widest mb-2">Where you clash</p>
                <div className="flex flex-col gap-2">
                  {parent.frictionWithYou.map((f, fi) => (
                    <div key={fi} className="rounded-lg border border-terracotta/10 bg-terracotta/5 px-3 py-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-terracotta/80 text-sm font-medium">{f.label}</span>
                        <span className="text-muted text-[10px]">{f.source}</span>
                      </div>
                      <p className="text-secondary text-xs leading-relaxed">{f.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Harmony with you */}
            {parent.harmonyWithYou.length > 0 && (
              <div className="mb-4">
                <p className="text-muted text-xs uppercase tracking-widest mb-2">Where you connect</p>
                <div className="flex flex-col gap-2">
                  {parent.harmonyWithYou.map((h, hi) => (
                    <div key={hi} className="rounded-lg border border-sage/10 bg-sage/5 px-3 py-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sage/80 text-sm font-medium">{h.label}</span>
                        <span className="text-muted text-[10px]">{h.source}</span>
                      </div>
                      <p className="text-secondary text-xs leading-relaxed">{h.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Divider between parents */}
            {pi < familyAnalysis.parentProfiles.length - 1 && (
              <div className="border-t border-foreground/15 mt-6 mb-2" />
            )}
          </div>
        ))}

        {/* Sibling Notes */}
        {familyAnalysis.siblingNotes.length > 0 && (
          <div className="mb-8">
            <h2 className="text-lg text-foreground mb-3" style={{ fontFamily: "var(--font-heading)" }}>
              Sibling dynamics
            </h2>
            <div className="flex flex-col gap-3">
              {familyAnalysis.siblingNotes.map((sn, si) => (
                <div key={si} className="rounded-xl border border-foreground/15 bg-card/45 px-4 py-4">
                  <p className="text-foreground text-sm font-medium mb-1">{sn.trait}</p>
                  <p className="text-muted text-xs mb-2">{sn.source}</p>
                  <p className="text-secondary text-sm leading-relaxed">{sn.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {familyAnalysis.parentProfiles.length === 0 && familyAnalysis.siblingNotes.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted text-sm">
              Add your parents and siblings to unlock family analysis.
            </p>
          </div>
        )}

        <div className="h-8" />
      </main>
    );
  }

  // ─── City handlers ───
  function handleCitySubmit() {
    if (cityLat == null || cityLng == null) return;

    // Save to localStorage (scoped per user)
    if (userId) {
      try {
        localStorage.setItem(`mapped:city:${userId}`, JSON.stringify({
          name: cityName, date: cityDate, lat: cityLat, lng: cityLng,
        }));
      } catch { /* ignore */ }
    }

    setShowCityPicker(false);

    // If already in astro view, recalculate with new city location
    if (showAstroMap) {
      setAstroLines(null);
      setAstroNearby(null);
      // The useEffect watching showAstroMap won't re-fire since it's already true
      // So we trigger it by toggling off then on
      setShowAstroMap(false);
      setTimeout(() => setShowAstroMap(true), 50);
    }
  }



  // ─── Birth Time Placeholder for Astrocartography ───
  if (showBirthTimePlaceholder) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="flex items-center gap-3 px-5 pt-5 pb-3">
          <button onClick={() => setShowBirthTimePlaceholder(false)} aria-label="Go back" className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted hover:text-foreground transition-colors">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M13 4L7 10L13 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          </button>
          <h2 className="text-base font-semibold text-foreground">Astrocartography</h2>
        </div>
        <div className="px-5 py-8">
          <TierBPlaceholder feature="astrocartography" showRectification={true} showSkip onSkip={() => setShowBirthTimePlaceholder(false)} />
        </div>
      </div>
    );
  }

  // ─── Astrocartography View (main city experience) ───
  if (showAstroMap && userChart) {
    const svgW = 800;
    const svgH = 500;
    const projX = (lng: number) => ((lng + 180) / 360) * svgW;
    const projY = (lat: number) => ((90 - lat) / 180) * svgH;
    const planetSet = new Set((astroLines || []).map(l => l.planet));
    const planetList = Array.from(planetSet);

    // City rankings based on astrocartography line proximity
    const scores = astroLines ? scoreCitiesAstro(astroLines, countryFilter) : [];
    const activeArea = LIFE_AREAS.find(a => a.id === selectedLifeArea) || LIFE_AREAS[0];
    // Sort by closest relevant line (strength badge order), then by area score as tiebreaker
    const topForArea = scores
      .filter(s => (s.scores[selectedLifeArea] || 0) > 0)
      .map(s => {
        const areaRelevant = s.nearbyLines.filter(nl =>
          activeArea.relevantLines.some(rl => rl.planet === nl.planet && rl.angle === nl.angle)
        );
        const closestDist = areaRelevant.length > 0 ? Math.min(...areaRelevant.map(l => l.dist)) : 999;
        return { ...s, closestDist };
      })
      .sort((a, b) => a.closestDist - b.closestDist || (b.scores[selectedLifeArea] || 0) - (a.scores[selectedLifeArea] || 0))
      .slice(0, 10);

    // Filter lines for the selected life area
    const relevantLineSet = new Set(activeArea.relevantLines.map(l => `${l.planet}|${l.angle}`));
    const filteredLines = (astroLines || []).filter(l => relevantLineSet.has(`${l.planet}|${l.angle}`));
    const allLines = astroLines || [];

    return (
      <main className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full overflow-y-auto">
        <button
          onClick={leaveView}
          className="flex items-center gap-2 text-muted text-sm mb-6 active:text-secondary"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to your map
        </button>

        <div className="text-center mb-6">
          <h2 className="text-2xl text-foreground mb-1" style={{ fontFamily: "var(--font-heading)" }}>
            Your Map
          </h2>
          <p className="text-muted text-sm">
            {advancedMode ? "All your planetary lines, crossings, and details" : "Where your planetary energy lands on Earth"}
          </p>
          {cityName && (
            <div className="flex items-center justify-center gap-2 mt-2">
              <span className="text-ink text-xs">
                Viewing from {cityName.split(",")[0]}
              </span>
              <button
                onClick={() => setShowCityPicker(true)}
                className="text-muted text-xs underline underline-offset-2 hover:text-foreground transition-colors"
              >
                change
              </button>
            </div>
          )}
          {!cityName && (
            <button
              onClick={() => setShowCityPicker(true)}
              className="mt-2 text-ink text-xs underline underline-offset-2 hover:text-ink/70 transition-colors"
            >
              Set your city to see nearby lines
            </button>
          )}
        </div>

        {/* Advanced / Simple toggle — right below the header */}
        {astroLines && (
          <div className="flex items-center justify-center gap-2 mb-5">
            <button
              onClick={() => { setAdvancedMode(false); setExpandedParan(null); setHoveredLine(null); setMapZoom(1); setMapPan({ x: 0, y: 0 }); }}
              className={`text-xs px-3 py-1 rounded-full transition-all ${
                !advancedMode
                  ? "bg-foreground/10 text-foreground font-medium"
                  : "bg-foreground/3 text-muted"
              }`}
            >
              Life Areas
            </button>
            <button
              onClick={() => { setAdvancedMode(true); setExpandedCity(null); }}
              className={`text-xs px-3 py-1 rounded-full transition-all ${
                advancedMode
                  ? "bg-foreground/10 text-foreground font-medium"
                  : "bg-foreground/3 text-muted"
              }`}
            >
              Full Chart
            </button>
          </div>
        )}

        {/* ─── No birth data ─── */}
        {!astroLoading && !astroLines && !astroError && !userChart.birthDate && (
          <div className="text-center py-12">
            <p className="text-muted text-sm mb-2">Birth date and time needed</p>
            <p className="text-muted text-xs">Astrocartography requires your exact birth data. Try recalculating your chart first.</p>
          </div>
        )}

        {/* ─── Server-side calculation unavailable ─── */}
        {!astroLoading && astroError && (
          <div className="text-center py-12 px-4">
            <p className="text-muted text-base mb-2" style={{ fontFamily: "var(--font-heading)" }}>Something went wrong</p>
            <p className="text-muted text-sm leading-relaxed">
              We couldn&apos;t load your astrocartography map right now. Please check your birth details and try again.
              If the problem continues, try signing out and back in.
            </p>
          </div>
        )}

        {/* ─── Loading ─── */}
        {astroLoading && (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-2 border-ink/30 border-t-ink rounded-full animate-spin mx-auto mb-3" role="status" aria-label="Loading" />
            <p className="text-muted text-sm">Calculating planetary lines...</p>
            <p className="text-muted text-xs mt-1">This takes a moment</p>
          </div>
        )}

        {astroLines && (
          <>
            {/* ─── SVG World Map (zoomable & pannable) ─── */}
            <div
              ref={mapRefCallback}
              className="rounded-xl border border-foreground/18 bg-card/45 overflow-hidden mb-1 select-none relative cursor-grab"
              onPointerDown={(e) => {
                dragRef.current = { dragging: true, startX: e.clientX, startY: e.clientY, panX: mapPan.x, panY: mapPan.y };
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
                setHoveredLine(null);
              }}
              onPointerMove={(e) => {
                if (!dragRef.current.dragging) return;
                const dx = (e.clientX - dragRef.current.startX) / mapZoom;
                const dy = (e.clientY - dragRef.current.startY) / mapZoom;
                const sc = svgW / ((e.currentTarget as HTMLElement).clientWidth || svgW);
                const vw = svgW / mapZoom, vh = svgH / mapZoom;
                const nx = Math.max(0, Math.min(svgW - vw, dragRef.current.panX - dx * sc));
                const ny = Math.max(0, Math.min(svgH - vh, dragRef.current.panY - dy * sc));
                setMapPan({ x: nx, y: ny });
              }}
              onPointerUp={() => { dragRef.current.dragging = false; }}
              onPointerCancel={() => { dragRef.current.dragging = false; }}
              onTouchStart={(e) => {
                if (e.touches.length === 2) {
                  const dx = e.touches[0].clientX - e.touches[1].clientX;
                  const dy = e.touches[0].clientY - e.touches[1].clientY;
                  pinchRef.current = Math.sqrt(dx * dx + dy * dy);
                }
              }}
              onTouchMove={(e) => {
                if (e.touches.length === 2 && pinchRef.current) {
                  const dx = e.touches[0].clientX - e.touches[1].clientX;
                  const dy = e.touches[0].clientY - e.touches[1].clientY;
                  const dist = Math.sqrt(dx * dx + dy * dy);
                  const ratio = dist / pinchRef.current;
                  setMapZoom(z => {
                    const nz = Math.max(1, Math.min(6, z * ratio));
                    const vw = svgW / nz, vh = svgH / nz;
                    setMapPan(p => ({ x: Math.max(0, Math.min(svgW - vw, p.x)), y: Math.max(0, Math.min(svgH - vh, p.y)) }));
                    return nz;
                  });
                  pinchRef.current = dist;
                }
              }}
              onTouchEnd={() => { pinchRef.current = null; }}
            >
              {/* Zoom controls — advanced mode only */}
              {advancedMode && <div className="absolute top-2 right-2 z-10 flex flex-col gap-1">
                <button
                  onClick={() => {
                    setMapZoom(z => {
                      const nz = Math.min(6, z * 1.4);
                      const vw = 800 / nz, vh = 500 / nz;
                      setMapPan(p => ({ x: Math.max(0, Math.min(800 - vw, p.x)), y: Math.max(0, Math.min(500 - vh, p.y)) }));
                      return nz;
                    });
                  }}
                  className="bg-card/70 backdrop-blur-sm rounded-full w-7 h-7 min-w-[44px] min-h-[44px] flex items-center justify-center text-secondary text-sm font-bold active:bg-card/90 hover:bg-card/80 transition-colors"
                  aria-label="Zoom in"
                >
                  +
                </button>
                <button
                  onClick={() => {
                    setMapZoom(z => {
                      const nz = Math.max(1, z / 1.4);
                      const vw = 800 / nz, vh = 500 / nz;
                      setMapPan(p => ({ x: Math.max(0, Math.min(800 - vw, p.x)), y: Math.max(0, Math.min(500 - vh, p.y)) }));
                      return nz;
                    });
                  }}
                  className="bg-card/70 backdrop-blur-sm rounded-full w-7 h-7 min-w-[44px] min-h-[44px] flex items-center justify-center text-secondary text-sm font-bold active:bg-card/90 hover:bg-card/80 transition-colors"
                  aria-label="Zoom out"
                >
                  −
                </button>
                {mapZoom > 1 && (
                  <button
                    onClick={() => { setMapZoom(1); setMapPan({ x: 0, y: 0 }); }}
                    className="bg-card/70 backdrop-blur-sm rounded-full w-7 h-7 min-w-[44px] min-h-[44px] flex items-center justify-center text-muted text-xs active:bg-card/90 hover:bg-card/80 transition-colors"
                    aria-label="Reset zoom"
                  >
                    ×
                  </button>
                )}
              </div>}
              <svg
                viewBox={`${mapPan.x} ${mapPan.y} ${svgW / mapZoom} ${svgH / mapZoom}`}
                className="w-full"
                style={{ minHeight: 220, cursor: advancedMode && mapZoom > 1 ? "grab" : "default", pointerEvents: "none" }}
              >
                <rect width={svgW} height={svgH} fill="#f0e6d2" />
                {[-120, -60, 0, 60, 120].map(lng => (
                  <line key={`g-lng-${lng}`} x1={projX(lng)} y1={0} x2={projX(lng)} y2={svgH} stroke="#2A1F18" strokeWidth="0.5" strokeOpacity={0.15} />
                ))}
                {[-60, -30, 0, 30, 60].map(lat => (
                  <line key={`g-lat-${lat}`} x1={0} y1={projY(lat)} x2={svgW} y2={projY(lat)} stroke="#2A1F18" strokeWidth="0.5" strokeOpacity={0.15} />
                ))}
                <line x1={0} y1={projY(0)} x2={svgW} y2={projY(0)} stroke="#5a1f1a" strokeWidth="0.8" strokeOpacity={0.4} />

                {/* Country outlines — Natural Earth 110m */}
                {WORLD_COUNTRY_PATHS.map((d, i) => (
                  <path key={`c-${i}`} d={d} fill="#2C2216" fillOpacity={0.25} stroke="#2A1F18" strokeWidth="0.3" strokeOpacity={0.3} />
                ))}

                {/* ── Country labels (always visible) ── */}
                {[
                  { name: "United States", lat: 40, lng: -100 },
                  { name: "Canada", lat: 56, lng: -100 },
                  { name: "Mexico", lat: 24, lng: -102 },
                  { name: "Brazil", lat: -10, lng: -52 },
                  { name: "Argentina", lat: -35, lng: -64 },
                  { name: "Colombia", lat: 4, lng: -73 },
                  { name: "Peru", lat: -10, lng: -76 },
                  { name: "Chile", lat: -33, lng: -71 },
                  { name: "UK", lat: 54, lng: -2 },
                  { name: "France", lat: 47, lng: 2 },
                  { name: "Spain", lat: 40, lng: -4 },
                  { name: "Germany", lat: 51, lng: 10 },
                  { name: "Italy", lat: 43, lng: 12 },
                  { name: "Turkey", lat: 39, lng: 35 },
                  { name: "Egypt", lat: 27, lng: 30 },
                  { name: "Nigeria", lat: 9, lng: 8 },
                  { name: "Kenya", lat: 0, lng: 38 },
                  { name: "South Africa", lat: -30, lng: 25 },
                  { name: "India", lat: 22, lng: 79 },
                  { name: "China", lat: 35, lng: 103 },
                  { name: "Japan", lat: 37, lng: 138 },
                  { name: "Australia", lat: -25, lng: 134 },
                  { name: "Thailand", lat: 15, lng: 101 },
                  { name: "Indonesia", lat: -3, lng: 118 },
                  { name: "Russia", lat: 60, lng: 90 },
                  { name: "Morocco", lat: 32, lng: -6 },
                  { name: "Iran", lat: 33, lng: 53 },
                  { name: "Saudi Arabia", lat: 24, lng: 45 },
                ].map(c => (
                  <text key={c.name} x={projX(c.lng)} y={projY(c.lat)} textAnchor="middle"
                    fill="#2A1F18" fontSize={mapZoom >= 2 ? "5" : "3.5"} fontWeight="600" fillOpacity={0.2}
                    style={{ textTransform: "uppercase", letterSpacing: mapZoom >= 2 ? "1px" : "0.5px" }}>
                    {c.name}
                  </text>
                ))}

                {/* ── State / region labels (zoom ≥ 2) ── */}
                {mapZoom >= 2 && [
                  { name: "California", lat: 37, lng: -120 },
                  { name: "Texas", lat: 31.5, lng: -99 },
                  { name: "Florida", lat: 28, lng: -82 },
                  { name: "New York", lat: 43, lng: -75 },
                  { name: "Illinois", lat: 40, lng: -89 },
                  { name: "Pennsylvania", lat: 41, lng: -77 },
                  { name: "Georgia", lat: 33, lng: -83 },
                  { name: "Colorado", lat: 39, lng: -105.5 },
                  { name: "Washington", lat: 47.5, lng: -120.5 },
                  { name: "Tennessee", lat: 36, lng: -86 },
                  { name: "Louisiana", lat: 31, lng: -92 },
                  { name: "Arizona", lat: 34.2, lng: -111.5 },
                  { name: "Minnesota", lat: 46, lng: -94 },
                  { name: "Oregon", lat: 44, lng: -120.5 },
                  { name: "Massachusetts", lat: 42.3, lng: -71.8 },
                  { name: "Nevada", lat: 39, lng: -116.5 },
                  { name: "Hawaii", lat: 20, lng: -156 },
                  { name: "Ontario", lat: 50, lng: -85 },
                  { name: "Québec", lat: 52, lng: -72 },
                  { name: "British Columbia", lat: 54, lng: -125 },
                  { name: "England", lat: 52.5, lng: -1.2 },
                  { name: "Scotland", lat: 57, lng: -4 },
                  { name: "Bavaria", lat: 49, lng: 11.5 },
                  { name: "Catalonia", lat: 41.8, lng: 1.5 },
                  { name: "Tuscany", lat: 43.3, lng: 11.3 },
                  { name: "Maharashtra", lat: 19.5, lng: 75 },
                  { name: "Rajasthan", lat: 27, lng: 74 },
                  { name: "Queensland", lat: -22, lng: 145 },
                  { name: "New South Wales", lat: -33, lng: 147 },
                  { name: "Hokkaido", lat: 43, lng: 143 },
                ].map(s => (
                  <text key={s.name} x={projX(s.lng)} y={projY(s.lat)} textAnchor="middle"
                    fill="#2A1F18" fontSize="3" fontWeight="400" fillOpacity={0.15}
                    style={{ letterSpacing: "0.3px" }}>
                    {s.name}
                  </text>
                ))}

                {/* ── City dots + labels (zoom ≥ 2.5) ── */}
                {mapZoom >= 2.5 && MAJOR_CITIES.map(city => (
                  <g key={`city-${city.name}`}>
                    <circle cx={projX(city.lng)} cy={projY(city.lat)} r="1" fill="#2A1F18" fillOpacity={0.25} />
                    <text x={projX(city.lng) + 2} y={projY(city.lat) + 1} fill="#2A1F18" fontSize="2.5" fillOpacity={0.3}>
                      {city.name}
                    </text>
                  </g>
                ))}

                {/* Planetary lines — advanced shows all, life-area highlights relevant */}
                {allLines.map((line, li) => {
                  const pts = line.points;
                  if (pts.length < 2) return null;
                  const isRelevant = advancedMode || relevantLineSet.has(`${line.planet}|${line.angle}`);
                  const pathD = pts.map((p, i) => `${i === 0 || Math.abs(p[1] - pts[i - 1][1]) > 180 ? "M" : "L"}${projX(p[1]).toFixed(1)},${projY(p[0]).toFixed(1)}`).join(" ");
                  const isHovered = hoveredLine?.planet === line.planet && hoveredLine?.angle === line.angle;
                  return (
                    <g key={`line-${li}`}>
                      {/* Visible line */}
                      <path d={pathD} fill="none" stroke={isHovered ? "#fff" : isRelevant ? line.color : "#2C2216"}
                        strokeWidth={isHovered ? "3" : isRelevant ? (advancedMode ? "1.5" : "2.2") : "0.8"}
                        strokeOpacity={isHovered ? 1 : isRelevant ? (advancedMode ? 0.7 : 0.85) : 0.15}
                        strokeDasharray={line.style === "dashed" ? "4 3" : undefined} />
                      {/* Wide invisible hit area for hover — advanced mode only */}
                      {advancedMode && <path d={pathD} fill="none" stroke="transparent" strokeWidth={Math.max(8, 12 / mapZoom)}
                        style={{ pointerEvents: "auto", cursor: "pointer" }}
                        onPointerEnter={(e) => {
                          const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement)?.getBoundingClientRect();
                          setHoveredLine({
                            planet: line.planet, angle: line.angle,
                            keyword: line.keyword, meaning: line.meaning,
                            x: e.clientX - (rect?.left || 0),
                            y: e.clientY - (rect?.top || 0),
                          });
                        }}
                        onPointerMove={(e) => {
                          if (!hoveredLine || hoveredLine.planet !== line.planet || hoveredLine.angle !== line.angle) return;
                          const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement)?.getBoundingClientRect();
                          setHoveredLine(prev => prev ? {
                            ...prev,
                            x: e.clientX - (rect?.left || 0),
                            y: e.clientY - (rect?.top || 0),
                          } : null);
                        }}
                        onPointerLeave={() => setHoveredLine(null)} />}
                    </g>
                  );
                })}

                {/* Paran markers (advanced mode) */}
                {advancedMode && astroParans.slice(0, 20).map((p, pi) => (
                  <g key={`paran-${pi}`}>
                    <circle cx={projX(p.lng)} cy={projY(p.lat)} r="2" fill="none" stroke="#fff" strokeWidth="1" strokeOpacity={0.6} />
                    <circle cx={projX(p.lng)} cy={projY(p.lat)} r="1.2" fill={p.color1} fillOpacity={0.9} />
                  </g>
                ))}

                {/* Timeline location markers */}
                {timelineEntries.map((entry) => (
                  <g key={entry.id}>
                    <circle cx={projX(entry.lng)} cy={projY(entry.lat)} r="2.5" fill="var(--sage)" stroke="#f0e6d2" strokeWidth="0.6" />
                    <text x={projX(entry.lng)} y={projY(entry.lat) - 5} textAnchor="middle" fill="#2A1F18" fontSize="4" fontWeight="600">
                      {String(entry.cityName || "").split(",")[0]}
                    </text>
                  </g>
                ))}

                {/* Birth location */}
                {userChart.latitude != null && userChart.longitude != null && (
                  <g>
                    <circle cx={projX(userChart.longitude)} cy={projY(userChart.latitude)} r="3" fill="#5a1f1a" stroke="#f0e6d2" strokeWidth="0.8" />
                    <text x={projX(userChart.longitude)} y={projY(userChart.latitude) - 6} textAnchor="middle" fill="#5a1f1a" fontSize="4" fontWeight="700">Born</text>
                  </g>
                )}
              </svg>

              {/* Hover tooltip for astrocartography lines (advanced mode) */}
              {advancedMode && hoveredLine && (() => {
                const areas = lifeAreasForLine(hoveredLine.planet, hoveredLine.angle);
                const angleName = ANGLE_NAMES[hoveredLine.angle] || hoveredLine.angle;
                return (
                  <div
                    className="absolute z-20 pointer-events-none"
                    style={{ left: hoveredLine.x + 12, top: hoveredLine.y - 8, maxWidth: 240 }}
                  >
                    <div className="bg-[var(--ink)] text-[var(--cream)] rounded-xl px-3 py-2.5 shadow-lg text-xs leading-snug">
                      <div className="font-bold mb-0.5">
                        {hoveredLine.planet} {angleName}
                      </div>
                      {hoveredLine.keyword && (
                        <div className="text-[var(--cream)]/60 text-[10px] mb-1">{hoveredLine.keyword}</div>
                      )}
                      <div className="text-[var(--cream)]/80 mb-1.5">{hoveredLine.meaning}</div>
                      {areas.length > 0 && (
                        <div className="text-[10px] text-[var(--cream)]/50 border-t border-[var(--cream)]/10 pt-1 mt-1">
                          Relevant for: {areas.join(", ")}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
            {advancedMode && mapZoom <= 1 && (
              <p className="text-muted text-[9px] text-center mb-2">Scroll to zoom · drag to pan · hover lines for details</p>
            )}

            {/* Legend (advanced mode only) */}
            {advancedMode && (
              <div className="flex flex-wrap items-center gap-2 mb-1 px-1">
                {planetList.map(planet => {
                  const line = astroLines.find(l => l.planet === planet);
                  return (
                    <div key={planet} className="flex items-center gap-1.5 text-xs">
                      <div className="w-3 h-0.5 rounded-full" style={{ backgroundColor: line?.color || "#888" }} />
                      <span className="text-muted">{planet}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {advancedMode && (
              <div className="flex items-center gap-1.5 text-xs mb-4 px-1">
                <span className="text-muted">solid = Rising/Midheaven</span>
                <span className="text-muted">|</span>
                <span className="text-muted">dashed = Setting/Nadir</span>
                <span className="text-muted">·</span>
                <span className="text-muted">hover any line for details</span>
              </div>
            )}

            {/* ─── Lines Near You (Advanced mode) ─── */}
            {advancedMode && astroNearby && astroNearby.length > 0 && (
              <div className="mb-8">
                <h2 className="text-foreground text-base font-medium mb-2" style={{ fontFamily: "var(--font-heading)" }}>
                  {cityName ? `Lines near ${cityName.split(",")[0]}` : "Lines near where you were born"}
                </h2>
                <p className="text-muted text-xs mb-4">
                  Planetary lines within ~500 miles{cityName ? ` of ${cityName.split(",")[0]}` : " of your birthplace"}. The closer the line, the stronger you feel its energy in your daily life.
                </p>
                <div className="flex flex-col gap-3">
                  {astroNearby.map((nl) => {
                    const isOpen = openAspect === `astro-${nl.planet}-${nl.angle}`;
                    const strengthLabel = nl.distance < 2 ? "Very Strong" : nl.distance < 4 ? "Strong" : nl.distance < 6 ? "Moderate" : "Subtle";
                    const strengthColor = nl.distance < 2 ? "text-sage" : nl.distance < 4 ? "text-sage/70" : nl.distance < 6 ? "text-amber" : "text-muted";
                    const angleLabel = nl.angle === "ASC" ? "Rising Line" : nl.angle === "DSC" ? "Setting Line" : nl.angle === "MC" ? "Midheaven Line" : "Nadir Line";
                    const angleExplain = nl.angle === "ASC" ? "Shapes your identity, appearance, and how people perceive you"
                      : nl.angle === "DSC" ? "Influences your relationships, partnerships, and who you attract"
                      : nl.angle === "MC" ? "Governs your career, public reputation, and life direction"
                      : "Affects your home life, emotional foundations, and sense of belonging";

                    return (
                      <button
                        key={`${nl.planet}-${nl.angle}`}
                        className={`rounded-xl border ${isOpen ? "border-foreground/15" : "border-foreground/15"} bg-surface/60 px-4 py-4 text-left w-full transition-colors`}
                        onClick={() => setOpenAspect(isOpen ? null : `astro-${nl.planet}-${nl.angle}`)}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: nl.color, opacity: 0.8 }} />
                            <span className="text-foreground text-sm font-medium">{nl.planet}</span>
                            <span className="text-muted text-xs">{angleLabel}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-medium ${strengthColor}`}>{strengthLabel}</span>
                            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                              className={`text-muted transition-transform ${isOpen ? "rotate-180" : ""}`}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                          </div>
                        </div>
                        <p className="text-ink text-xs font-medium mb-0.5">{nl.keyword}</p>
                        <p className="text-muted text-xs">{nl.distance < 1 ? "Less than 1" : nl.distance}&deg; from this line</p>

                        {isOpen && (
                          <div className="mt-3 pt-3 border-t border-foreground/15 space-y-3">
                            {/* Angle explanation */}
                            <div className="rounded-lg bg-foreground/3 px-3 py-2">
                              <p className="text-muted text-[10px] uppercase tracking-wider mb-1">{nl.angle} Line</p>
                              <p className="text-muted text-xs leading-relaxed">{angleExplain}</p>
                            </div>
                            {/* Planet-specific meaning for this angle */}
                            {nl.meaning && (
                              <div>
                                <p className="text-muted text-[10px] uppercase tracking-wider mb-1">What this means for you</p>
                                <p className="text-secondary text-sm leading-relaxed">{nl.meaning}</p>
                              </div>
                            )}
                            {/* Strength interpretation */}
                            <div>
                              <p className="text-muted text-[10px] uppercase tracking-wider mb-1">Strength</p>
                              <p className="text-muted text-xs leading-relaxed">
                                {nl.distance < 2
                                  ? `At ${nl.distance < 1 ? "less than 1" : nl.distance}° away, this is one of your most powerful lines in this area. You likely feel ${nl.planet}'s energy constantly — it colors your entire experience of living here.`
                                  : nl.distance < 4
                                  ? `At ${nl.distance}° away, this line has a strong influence. ${nl.planet}'s energy is a consistent theme in your life here, even if you don't always notice it consciously.`
                                  : nl.distance < 6
                                  ? `At ${nl.distance}° away, this is a moderate influence. You may feel ${nl.planet}'s energy during certain periods or situations, but it's not the dominant theme.`
                                  : `At ${nl.distance}° away, this is a subtle background influence. ${nl.planet}'s themes are present but not overpowering — they come out in specific circumstances.`}
                              </p>
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                {/* Geographic proximity note */}
                <div className="mt-3 rounded-lg bg-foreground/3 px-3 py-2">
                  <p className="text-muted text-xs leading-relaxed">
                    Astrocartography lines run across hundreds of miles, so nearby cities (within the same state or region) will often share the same lines. This is normal — it means the entire area carries similar planetary energy for you.
                  </p>
                </div>
              </div>
            )}

            {advancedMode && astroNearby && astroNearby.length === 0 && (
              <div className="rounded-xl border border-foreground/15 bg-card/45 px-4 py-4 mb-8 text-center">
                <p className="text-muted text-sm">No major planetary lines pass near your location.</p>
                <p className="text-muted text-xs mt-1">Your strongest planetary energy is elsewhere on the globe.</p>
              </div>
            )}

            {/* ─── Crossings (Advanced mode) ─── */}
            {advancedMode && astroParans.length > 0 && (
              <div className="mb-8">
                <h2 className="text-foreground text-base font-medium mb-1" style={{ fontFamily: "var(--font-heading)" }}>
                  Crossings
                </h2>
                <p className="text-muted text-xs mb-1.5">
                  Each line on your map represents one planet at one angle. A crossing is where two of those lines meet — meaning two different planetary energies overlap at the same place on Earth.
                </p>
                <p className="text-muted text-xs mb-3">
                  That overlap creates a blend. If your Venus line crosses your Jupiter line somewhere, that spot carries both love and expansion energy — which tends to be stronger together than either one alone.
                </p>
                <div className="flex flex-col gap-1.5">
                  {astroParans.slice(0, 15).map((p, pi) => {
                    const key = `${p.planet1}-${p.planet2}-${p.lat}-${p.lng}`;
                    const isOpen = expandedParan === key;
                    const angleName1 = ANGLE_NAMES[p.angle1] || p.angle1;
                    const angleName2 = ANGLE_NAMES[p.angle2] || p.angle2;
                    // Find which life areas this crossing is relevant to
                    const areas1 = lifeAreasForLine(p.planet1, p.angle1);
                    const areas2 = lifeAreasForLine(p.planet2, p.angle2);
                    const allAreas = Array.from(new Set([...areas1, ...areas2]));
                    return (
                      <button
                        key={key}
                        onClick={() => setExpandedParan(isOpen ? null : key)}
                        className={`rounded-lg border bg-card/50 text-left w-full transition-all ${isOpen ? "border-foreground/15 px-3.5 py-2.5" : "border-foreground/8 px-3 py-2"}`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 shrink-0">
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color1 }} />
                            <span className="text-muted text-[10px]">+</span>
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color2 }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-foreground text-[13px] font-medium block truncate">
                              {p.planet1} + {p.planet2}
                            </span>
                            <span className="text-muted text-[10px] block truncate">
                              {PLANET_PLAIN[p.planet1] || ""} meets {PLANET_PLAIN[p.planet2] || ""}
                            </span>
                          </div>
                          <span className="text-muted text-[10px] shrink-0">
                            {Math.abs(p.lat).toFixed(0)}°{p.lat >= 0 ? "N" : "S"}, {Math.abs(p.lng).toFixed(0)}°{p.lng >= 0 ? "E" : "W"}
                          </span>
                          <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                            className={`text-muted transition-transform shrink-0 ${isOpen ? "rotate-180" : ""}`}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                        {isOpen && (
                          <div className="mt-2.5 pt-2.5 border-t border-foreground/6 space-y-2">
                            {/* What's crossing */}
                            <div className="flex flex-wrap gap-1.5">
                              <span className="text-[10px] bg-foreground/4 text-muted px-2 py-0.5 rounded-full">{p.planet1} {angleName1}</span>
                              <span className="text-[10px] bg-foreground/4 text-muted px-2 py-0.5 rounded-full">{p.planet2} {angleName2}</span>
                            </div>
                            {/* Plain-English meaning */}
                            <p className="text-secondary text-xs leading-relaxed">
                              {getCrossingDescription(p.planet1, p.planet2)}
                            </p>
                            {/* Life area relevance */}
                            {allAreas.length > 0 && (
                              <p className="text-muted text-[10px]">
                                Relevant for: {allAreas.join(", ")}
                              </p>
                            )}
                            {/* How crossings work */}
                            <div className="rounded bg-foreground/3 px-2.5 py-2">
                              <p className="text-muted text-[10px] leading-relaxed">
                                This crossing is where your {p.planet1} {angleName1.toLowerCase()} line meets your {p.planet2} {angleName2.toLowerCase()} line. The closer you are to it, the more tightly the two energies blend. Think of it as both planets &ldquo;speaking&rdquo; at the same time in the same place.
                              </p>
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ─── Life Area Tabs + City Rankings (default view) ─── */}
            {!advancedMode && (
            <div className="mb-8">
              {/* Tab strip */}
              <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2 -mx-1 px-1 scrollbar-hide">
                {LIFE_AREAS.map(area => (
                  <button
                    key={area.id}
                    onClick={() => { setSelectedLifeArea(area.id); setExpandedCity(null); }}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap transition-all ${
                      selectedLifeArea === area.id
                        ? "bg-foreground/10 text-foreground font-medium"
                        : "bg-foreground/3 text-muted active:bg-foreground/8"
                    }`}
                  >
                    <span className="text-xs">{area.icon}</span>
                    {area.label}
                  </button>
                ))}
              </div>

              {/* Question + country filter row */}
              <div className="flex items-center justify-between mb-3">
                <p className="text-muted text-xs italic">{activeArea.question}</p>
                <select
                  value={countryFilter || ""}
                  aria-label="Filter by country"
                  onChange={(e) => { setCountryFilter(e.target.value || null); setExpandedCity(null); }}
                  className="text-[10px] text-muted bg-transparent border border-foreground/10 rounded-md px-1.5 py-0.5 outline-none cursor-pointer"
                >
                  <option value="">All countries</option>
                  {COUNTRY_LIST.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* City cards for selected area */}
              {topForArea.length === 0 && (
                <div className="rounded-lg border border-foreground/8 bg-card/30 px-3 py-4 text-center">
                  <p className="text-muted text-xs">No strong {activeArea.label.toLowerCase()} locations{countryFilter ? ` in ${countryFilter}` : ""}.</p>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                {topForArea.map((s, i) => {
                  const isExpanded = expandedCity === `${activeArea.id}-${s.city.name}`;
                  const copy = LIFE_AREA_COPY[activeArea.id];
                  const areaLines = s.nearbyLines.filter(nl =>
                    activeArea.relevantLines.some(rl => rl.planet === nl.planet && (
                      (rl.angle === "ASC" && nl.angle === "ASC") ||
                      (rl.angle === "DSC" && nl.angle === "DSC") ||
                      (rl.angle === "MC" && nl.angle === "MC") ||
                      (rl.angle === "IC" && nl.angle === "IC")
                    ))
                  );
                  const topLine = areaLines[0] || s.nearbyLines[0];

                  return (
                    <button
                      key={s.city.name}
                      onClick={() => setExpandedCity(isExpanded ? null : `${activeArea.id}-${s.city.name}`)}
                      className={`rounded-lg border bg-card/50 text-left w-full transition-all ${isExpanded ? "border-foreground/15 px-3.5 py-3" : "border-foreground/8 px-3 py-2"}`}
                    >
                      {/* Collapsed row: tight single-line */}
                      <div className="flex items-center gap-2">
                        <span className="text-muted text-[10px] w-3 shrink-0 text-right">{i + 1}</span>
                        <span className="text-foreground text-[13px] font-medium flex-1 truncate">{s.city.name}</span>
                        <span className={`text-[9px] font-medium px-1.5 py-px rounded-full shrink-0 ${
                          s.closestDist < 2 ? "bg-sage/15 text-sage" :
                          s.closestDist < 5 ? "bg-amber/12 text-amber" :
                          "bg-foreground/4 text-muted"
                        }`}>
                          {s.closestDist < 2 ? "Very strong" : s.closestDist < 5 ? "Strong" : "Moderate"}
                        </span>
                        <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                          className={`text-muted transition-transform shrink-0 ${isExpanded ? "rotate-180" : ""}`}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>

                      {/* Expanded detail */}
                      {isExpanded && topLine && (
                        <div className="mt-2.5 pt-2.5 border-t border-foreground/6 space-y-2.5">
                          <p className="text-secondary text-xs leading-relaxed">
                            {copy.description(s.city.name, topLine)}
                          </p>

                          <div className="rounded bg-foreground/3 px-2.5 py-2">
                            <p className="text-muted text-[9px] uppercase tracking-widest mb-1">Why this works</p>
                            <p className="text-muted text-[11px] leading-relaxed">
                              {copy.reasoning(s.city.name, areaLines.length > 0 ? areaLines : [topLine])}
                            </p>
                          </div>

                          {areaLines.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {areaLines.slice(0, 4).map((nl, j) => (
                                <span key={j} className="text-[9px] text-muted bg-foreground/4 px-1.5 py-px rounded-full">
                                  {nl.planet} {nl.angle} · {nl.dist < 1 ? "<1" : Math.round(nl.dist)}°
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="border-l-[1.5px] border-foreground/8 pl-2.5">
                            <p className="text-muted text-[11px] leading-relaxed italic">
                              {copy.caveat}
                            </p>
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            )}

            {/* ═══ LIFE TIMELINE ═══ */}
            <div className="mb-8">
              <h2 className="text-foreground text-base font-medium mb-2" style={{ fontFamily: "var(--font-heading)" }}>
                Your Life Timeline
              </h2>
              <p className="text-muted text-xs mb-4">
                Add places you&rsquo;ve lived to see how your planetary lines shaped each chapter.
              </p>

              {/* Existing entries — sorted by start date */}
              {timelineEntries.length > 0 && (
                <div className="flex flex-col gap-3 mb-4">
                  {[...timelineEntries]
                    .sort((a, b) => String(a.startDate || "").localeCompare(String(b.startDate || "")))
                    .map((entry) => {
                      const isExpanded = expandedTimeline === entry.id;
                      const synopsis = astroLines ? getLocationSynopsis(entry.lat, entry.lng, astroLines) : [];
                      const startYear = String(entry.startDate || "").split("-")[0];
                      const endLabel = entry.endDate === "present" ? "Present" : String(entry.endDate || "").split("-")[0];

                      return (
                        <div key={entry.id} className="rounded-xl border border-foreground/18 bg-card/50 overflow-hidden">
                          <button
                            onClick={() => setExpandedTimeline(isExpanded ? null : entry.id)}
                            className="w-full flex items-center gap-3 px-4 py-3 text-left"
                          >
                            {/* Timeline dot + line */}
                            <div className="flex flex-col items-center flex-shrink-0">
                              <div className={`w-3 h-3 rounded-full ${entry.endDate === "present" ? "bg-sage" : "bg-ink"}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-foreground text-sm font-medium truncate">{entry.cityName}</p>
                              <p className="text-muted text-xs">{startYear} &ndash; {endLabel}</p>
                            </div>
                            {synopsis.length > 0 && (
                              <span className="text-muted text-xs flex-shrink-0">
                                {synopsis.length} line{synopsis.length !== 1 ? "s" : ""}
                              </span>
                            )}
                            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                              className={`text-muted transition-transform flex-shrink-0 ${isExpanded ? "rotate-180" : ""}`}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>

                          {isExpanded && (
                            <div className="px-4 pb-4 border-t border-foreground/15">
                              {synopsis.length === 0 ? (
                                <p className="text-muted text-xs pt-3">
                                  No major planetary lines pass near this location. The astrological influence here was subtle — shaped more by transits and your overall chart than by geographic placement.
                                </p>
                              ) : (
                                <div className="flex flex-col gap-3 pt-3">
                                  {synopsis.map((s, i) => (
                                    <div key={i}>
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="text-ink text-xs font-medium">{s.planet} {s.angle}</span>
                                        <span className="text-muted text-[10px]">
                                          {s.dist < 3 ? "strong effect" : s.dist < 8 ? "moderate effect" : "subtle effect"}
                                        </span>
                                      </div>
                                      <p className="text-foreground text-xs font-medium mb-0.5">{s.theme}</p>
                                      <p className="text-muted text-xs leading-relaxed">{s.synopsis}</p>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Edit dates / Delete */}
                              {editingTimelineId === entry.id ? (
                                <div className="mt-3 pt-3 border-t border-foreground/15" onClick={(e) => e.stopPropagation()}>
                                  <p className="text-muted text-xs mb-2 font-medium">Edit dates</p>
                                  <div className="grid grid-cols-2 gap-2 mb-2">
                                    <div>
                                      <label className="text-muted text-[10px] mb-0.5 block">From</label>
                                      <input
                                        type="date"
                                        value={editStart}
                                        onChange={(e) => setEditStart(e.target.value)}
                                        aria-label="Start date"
                                        className="w-full bg-foreground/5 rounded-lg px-2 py-1.5 text-base text-foreground border border-foreground/18 focus:border-ink/50 outline-none"
                                      />
                                    </div>
                                    <div>
                                      <label className="text-muted text-[10px] mb-0.5 block">To</label>
                                      {/* Segmented toggle: Date vs Present */}
                                      <div className="flex rounded-lg overflow-hidden border border-foreground/18 mb-1">
                                        <button
                                          type="button"
                                          onClick={() => setEditPresent(false)}
                                          className={`flex-1 py-1.5 text-[10px] font-medium transition-colors ${!editPresent ? "bg-ink text-cream" : "bg-foreground/5 text-muted"}`}
                                        >
                                          Date
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => { setEditPresent(true); setEditEnd(""); }}
                                          className={`flex-1 py-1.5 text-[10px] font-medium transition-colors ${editPresent ? "bg-sage text-cream" : "bg-foreground/5 text-muted"}`}
                                        >
                                          Still here
                                        </button>
                                      </div>
                                      {!editPresent && (
                                        <input
                                          type="date"
                                          value={editEnd}
                                          onChange={(e) => setEditEnd(e.target.value)}
                                          aria-label="End date"
                                          className="w-full bg-foreground/5 rounded-lg px-2 py-1.5 text-base text-foreground border border-foreground/18 focus:border-ink/50 outline-none"
                                        />
                                      )}
                                    </div>
                                  </div>
                                  {tlError && <p role="alert" className="text-xs text-terracotta mb-2">{tlError}</p>}
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => {
                                        if (!editStart) return;
                                        const wrong = datesProblem(editStart, editPresent ? "" : editEnd);
                                        setTlError(wrong ?? "");
                                        if (wrong) return;
                                        const updated = timelineEntries.map(t =>
                                          t.id === entry.id
                                            ? { ...t, startDate: editStart, endDate: editPresent ? "present" : (editEnd || "present") }
                                            : t
                                        );
                                        setTimelineEntries(updated);
                                        saveTimeline(updated, userId);
                                        setEditingTimelineId(null);
                                      }}
                                      disabled={!editStart}
                                      className="flex-1 py-1.5 rounded-full bg-ink text-cream text-xs font-medium active:scale-[0.98] disabled:opacity-40"
                                    >
                                      Save
                                    </button>
                                    <button
                                      onClick={() => setEditingTimelineId(null)}
                                      className="px-3 py-1.5 rounded-full border border-foreground/18 text-muted text-xs"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="mt-3 pt-3 border-t border-foreground/15 flex items-center gap-3">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setTlError("");
                                      setEditingTimelineId(entry.id);
                                      setEditStart(entry.startDate);
                                      setEditEnd(entry.endDate === "present" ? "" : entry.endDate);
                                      setEditPresent(entry.endDate === "present");
                                    }}
                                    className="text-ink/60 text-xs hover:text-ink transition-colors"
                                  >
                                    Edit dates
                                  </button>
                                  <span className="text-foreground/10">|</span>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const updated = timelineEntries.filter(t => t.id !== entry.id);
                                      setTimelineEntries(updated);
                                      saveTimeline(updated, userId);
                                      setExpandedTimeline(null);
                                      setEditingTimelineId(null);
                                    }}
                                    className="text-terracotta/40 text-xs hover:text-terracotta transition-colors"
                                  >
                                    Remove
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}

              {/* Add location form */}
              {showTimelineForm ? (
                <div className="rounded-xl border border-ink/20 bg-ink/5 px-4 py-4 mb-3">
                  <p className="text-foreground text-sm font-medium mb-3" style={{ fontFamily: "var(--font-heading)" }}>
                    Add a place you&rsquo;ve lived
                  </p>

                  <div className="mb-3">
                    <label className="text-muted text-xs mb-1 block">City</label>
                    <CitySearch
                      value={tlCity}
                      onChange={(v: string) => { setTlCity(v); if (v !== pickedPlace.current) { setTlLat(null); setTlLng(null); } setTlError(""); }}
                      onSelect={(loc: LocationResult) => {
                        pickedPlace.current = loc.display_name;
                        setTlCity(loc.display_name);
                        setTlLat(parseFloat(loc.lat));
                        setTlLng(parseFloat(loc.lon));
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-3">
                    <div>
                      <label className="text-muted text-xs mb-1 block">From</label>
                      <input
                        type="date"
                        value={tlStart}
                        onChange={(e) => setTlStart(e.target.value)}
                        aria-label="Residence start date"
                        className="w-full bg-foreground/5 rounded-lg px-3 py-2 text-base text-foreground border border-foreground/18 focus:border-ink/50 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-muted text-xs mb-1 block">To</label>
                      {/* Segmented toggle: Date vs Present */}
                      <div className="flex rounded-lg overflow-hidden border border-foreground/18 mb-1">
                        <button
                          type="button"
                          onClick={() => setTlPresent(false)}
                          className={`flex-1 py-2 text-xs font-medium transition-colors ${!tlPresent ? "bg-ink text-cream" : "bg-foreground/5 text-muted"}`}
                        >
                          Date
                        </button>
                        <button
                          type="button"
                          onClick={() => { setTlPresent(true); setTlEnd(""); }}
                          className={`flex-1 py-2 text-xs font-medium transition-colors ${tlPresent ? "bg-sage text-cream" : "bg-foreground/5 text-muted"}`}
                        >
                          I still live here
                        </button>
                      </div>
                      {!tlPresent && (
                        <input
                          type="date"
                          value={tlEnd}
                          onChange={(e) => setTlEnd(e.target.value)}
                          aria-label="Residence end date"
                          className="w-full bg-foreground/5 rounded-lg px-3 py-2 text-base text-foreground border border-foreground/18 focus:border-ink/50 outline-none"
                        />
                      )}
                    </div>
                  </div>

                  {tlError && <p role="alert" className="text-xs text-terracotta mb-3">{tlError}</p>}
                  <div className="flex gap-2">
                    <button
                      onClick={async () => {
                        if (!tlCity || !tlStart) return;
                        const wrong = datesProblem(tlStart, tlPresent ? "" : tlEnd);
                        if (wrong) { setTlError(wrong); return; }
                        // If lat is missing (user typed but didn't select), geocode now
                        let lat = tlLat;
                        let lng = tlLng;
                        if (lat == null || lng == null) {
                          try {
                            // Through our own /api/geocode, like CitySearch —
                            // never the geocoder straight from the device. See
                            // that route for why (the User-Agent a browser
                            // drops, the shared cache, honest failures).
                            const look = async (extra: string) => {
                              const res = await fetch(`/api/geocode?q=${encodeURIComponent(tlCity)}${extra}`);
                              const data = await res.json().catch(() => ({ places: [] }));
                              return res.ok && Array.isArray(data?.places) ? data.places[0] ?? null : null;
                            };
                            // Our own list first, then the wider one for small places.
                            const first = (await look("")) ?? (await look("&wide=1"));
                            if (first) {
                              lat = parseFloat(first.lat);
                              lng = parseFloat(first.lon);
                            }
                          } catch { /* said below */ }
                        }
                        // Without a place on the map there is nothing to read, and a
                        // stand-in would read the lines off the coast of Africa.
                        if (lat == null || lng == null) {
                          setTlError(`We couldn\u2019t find ${tlCity}. Pick a city from the list, or check your connection.`);
                          return;
                        }
                        const newEntry: TimelineEntry = {
                          id: `tl-${Date.now()}`,
                          cityName: tlCity,
                          lat,
                          lng,
                          startDate: tlStart,
                          endDate: tlPresent ? "present" : (tlEnd || "present"),
                        };
                        const updated = [...timelineEntries, newEntry];
                        setTimelineEntries(updated);
                        saveTimeline(updated, userId);
                        setShowTimelineForm(false);
                        setTlCity(""); setTlLat(null); setTlLng(null);
                        setTlStart(""); setTlEnd(""); setTlPresent(false); setTlError("");
                        setExpandedTimeline(newEntry.id); // Auto-expand the new entry
                      }}
                      disabled={!tlCity || !tlStart}
                      className="flex-1 py-2.5 rounded-full bg-ink text-cream text-sm font-semibold active:scale-[0.98] transition-all disabled:opacity-40"
                    >
                      Add to timeline
                    </button>
                    <button
                      onClick={() => {
                        setShowTimelineForm(false);
                        setTlCity(""); setTlLat(null); setTlLng(null);
                        setTlStart(""); setTlEnd(""); setTlPresent(false); setTlError("");
                      }}
                      className="px-4 py-2.5 rounded-full border border-foreground/18 text-muted text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowTimelineForm(true)}
                  className="w-full rounded-xl border border-dashed border-foreground/15 py-3 text-muted text-sm hover:border-ink/30 hover:text-ink transition-colors"
                >
                  + Add a place you&rsquo;ve lived
                </button>
              )}
            </div>

            {/* ─── Explainer ─── */}
            <div className="rounded-xl border border-foreground/15 bg-card/40 px-4 py-3 mb-6">
              <p className="text-muted text-xs leading-relaxed">
                Astrocartography maps where your planets were rising (ASC), setting (DSC), at their highest point (MC), or lowest point (IC) at your birth. Lines show where each planet&rsquo;s energy is strongest. Cities are ranked by how close your planetary lines pass — the closer a line, the stronger its influence on your life there. Your life timeline shows how each place activated different planetary energies during the time you lived there.
              </p>
            </div>
          </>
        )}

        {/* City picker modal (duplicated here because this view returns early) */}
        {showCityPicker && (
          <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm px-4" style={{ backgroundColor: "var(--modal-overlay)" }}
            onClick={(e) => { if (e.target === e.currentTarget) setShowCityPicker(false); }}>
            <div className="w-full max-w-lg rounded-2xl border border-foreground/18 bg-background p-5 pb-6 animate-slide-up shadow-xl">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg text-foreground" style={{ fontFamily: "var(--font-heading)" }}>
                  Change your city
                </h3>
                <button onClick={() => setShowCityPicker(false)} aria-label="Close" className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted hover:text-foreground transition-colors">
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <p className="text-muted text-xs mb-4">
                Search for a city to see which planetary lines are nearby.
              </p>
              <div className="flex flex-col gap-3">
                <CitySearch
                  value={cityName || ""}
                  onChange={(val) => { setCityName(val); if (val !== pickedPlace.current) { setCityLat(null); setCityLng(null); } }}
                  onSelect={(loc: LocationResult) => {
                    pickedPlace.current = loc.display_name;
                setCityName(loc.display_name);
                    setCityLat(parseFloat(loc.lat));
                    setCityLng(parseFloat(loc.lon));
                  }}
                />
                <button onClick={handleCitySubmit} disabled={cityLat == null}
                  className="px-6 py-3 rounded-full bg-ink text-cream font-semibold text-sm tracking-wide active:scale-[0.98] transition-all disabled:opacity-50 mt-2">
                  Set city
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  // ─── Main map view ───
  // With no birth time the Moon, and now and then the Sun, could be in either of two signs.
  const ownSun = () => (userChart?.unknownTime && unsureSigns(userChart.birthDate, userChart.latitude, userChart.longitude, userChart, userChart.timezone).find((x) => x.planet === "Sun")?.label) || signWord(userChart?.bigThree?.sun);
  const ownMoon = () => moonText({
    big_three: userChart?.bigThree, birth_date: userChart?.birthDate, birth_time: userChart?.birthTime ?? null, unknown_time: !!userChart?.unknownTime,
    latitude: userChart?.latitude ?? null, longitude: userChart?.longitude ?? null, timezone: userChart?.timezone ?? null,
  } as unknown as Connection, userChart);
  const skyPeople = connections.map((c) => ({
    id: c.id,
    name: c.name,
    sun: c.big_three?.sun ?? null,
    group: c.category === "friend"
      ? "friend"
      : (c.category === "partner" || CIRCLE_RELATIONSHIPS.includes(c.relationship))
        ? "circle"
        : "origin",
    // Who they are to you, under every name: the only way to tell apart two
    // people with the same name, such as a father and a son.
    relation: RELATIONSHIP_OPTIONS.find((r) => r.value === c.relationship)?.label
      ?? (c.relationship ? c.relationship.charAt(0).toUpperCase() + c.relationship.slice(1) : "Friend"),
  }));
  const openPerson = (id: string) => { setSelectedId(id); setPersonTab("overview"); setShowSelfView(false); enterView(`?person=${encodeURIComponent(id)}`); };
  const openYear = () => { openSelf(); setSelfTab("solar"); if (!selfSolarReturn && !selfSolarLoading) { const y = birthdayYear(userChart?.birthDate); setSelfSolarYear(y); fetchSelfSolarReturn(y); } };
  const openSelf = () => { setShowSelfView(true); setSelectedId(null); setSelfTab("transits"); enterView("?view=you"); if (!selfTransitData) fetchSelfTransits(); };
  const openGroup = (g: string) => { if (g === "origin") setShowFamilyPanel(true); };
  const addPerson = (category: string) => openAddForm(category);
  const openPlaces = () => {
    if (!shouldRenderTimeFeature("astrocartography")) { setShowBirthTimePlaceholder(true); return; }
    if (gate("astrocartography")) return;
    if (userChart && !userChart.birthDate) {
      try {
        const raw = sessionStorage.getItem("chartResult");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.birthDate) {
            setUserChart((prev) => prev ? { ...prev, birthDate: parsed.birthDate, birthTime: parsed.birthTime, latitude: parsed.latitude, longitude: parsed.longitude, timezone: parsed.timezone } : prev);
          }
        }
      } catch { /* ignore */ }
    }
    setShowAstroMap(true);
    enterView("?view=places");
  };
  const you = {
    // A Sun that could be in either of two signs gets no constellation.
    sun: ownSun().includes(" or ") ? null : userChart?.bigThree?.sun || null, hasChart: !!userChart?.planets?.length,
    signs: userChart?.planets?.length ? [`${ownSun()} Sun`, ownMoon() && `${ownMoon()} Moon`, !userChart.unknownTime && userChart.bigThree?.rising && `${signWord(userChart.bigThree.rising)} rising`].filter(Boolean).join(", ") : "",
    today: selfToday ? leading(yourReads(userChart?.unknownTime ? withoutMoon(selfToday) : selfToday))?.r.text.split(/(?<=\.) /)[0] ?? "The sky is leaving your chart alone for now." : null,
  };

  return (
    <main className="w-full">
      {/* ═══ CONNECTIONS — a family tree, then a card per group ═══ */}
      <ConnectionsLanding
        people={skyPeople}
        you={you}
        onOpenYear={openYear}
        onEditChart={() => router.push("/chart/new")}
        onSelectPerson={openPerson}
        onSelectSelf={openSelf}
        onSelectGroup={openGroup}
        onAdd={addPerson}
        onOpenPlaces={openPlaces}
      />

      {/* ═══ ORIGIN FAMILY PANEL — members + generate/view/regenerate ═══ */}
      {showFamilyPanel && (() => {
        const members = familyMembers(connections);
        const currentSig = familySignature(connections);
        const isStale = savedFamily ? savedFamily.sig !== currentSig : false;
        const hasCurrent = !!savedFamily && !isStale;
        const btnLabel = analysisLoading
          ? "Generating…"
          : hasCurrent ? "Traits & Patterns"
          : savedFamily ? "Regenerate traits & patterns"
          : "Generate traits & patterns";
        return (
          <div className="fixed inset-0 z-50 flex items-end justify-center backdrop-blur-sm" style={{ backgroundColor: "var(--modal-overlay)" }}
            onClick={(e) => { if (e.target === e.currentTarget) setShowFamilyPanel(false); }}>
            <div className="w-full max-w-lg max-h-[85vh] rounded-t-2xl border border-foreground/18 bg-background animate-slide-up flex flex-col">
              <div className="flex items-center justify-between p-5 pb-2 flex-shrink-0">
                <h3 className="text-lg text-foreground" style={{ fontFamily: "var(--font-heading)" }}>Origin Family</h3>
                <button onClick={() => setShowFamilyPanel(false)} aria-label="Close" className="text-muted hover:text-foreground transition-colors">
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M18 6L6 18M6 6l12 12" /></svg>
                </button>
              </div>
              <div className="px-5 pb-6 overflow-y-auto">
                <p className="text-muted text-[13px] mb-3">Your family&rsquo;s traits &amp; patterns, cross-referenced across these members:</p>
                {members.length === 0 ? (
                  <p className="text-secondary text-sm py-6 text-center">Add your parents and siblings to your map first.</p>
                ) : (
                  <ul className="flex flex-col gap-2 mb-5">
                    {members.map((m) => (
                      <li key={m.id} className="flex items-center gap-3 rounded-xl px-4 py-2.5" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)" }}>
                        <span className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0" style={{ background: "rgba(180,189,216,0.18)", color: "var(--lavender)" }}>{m.name.charAt(0).toUpperCase()}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-foreground text-sm font-medium truncate">{m.name}</p>
                          <p className="text-muted text-xs capitalize">{m.relationship}{m.big_three ? ` · ${SIGN_FULL[m.big_three.sun]} Sun` : ""}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {isStale && (
                  <p className="text-[12px] mb-3" style={{ color: "var(--brass-light)" }}>Your family changed since this was generated — regenerate for an up-to-date reading.</p>
                )}
                {members.length > 0 && (
                  <button
                    onClick={() => {
                      if (analysisLoading) return;
                      if (hasCurrent && savedFamily) { setFamilyAnalysis(savedFamily.analysis); enterView("?view=patterns"); setShowFamilyPanel(false); }
                      else { handleFamilyAnalysis(); }
                    }}
                    disabled={analysisLoading || !userChart}
                    className="w-full py-3.5 rounded-full font-semibold text-sm tracking-wide active:scale-[0.98] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                    style={{ backgroundColor: "var(--btn-primary-bg)", color: "var(--btn-primary-text)" }}
                  >
                    {hasCurrent && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z" /></svg>}
                    {btnLabel}{hasCurrent ? " ›" : ""}
                  </button>
                )}
                {!userChart && <p className="text-muted text-xs text-center mt-3">Calculate your own chart first.</p>}
              </div>
            </div>
          </div>
        );
      })()}

      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center backdrop-blur-sm" style={{ backgroundColor: "var(--modal-overlay)" }}
          onClick={(e) => { if (e.target === e.currentTarget) { setShowAddForm(false); setEditingConnectionId(null); } }}>
          <div className="w-full max-w-lg max-h-[85vh] rounded-t-2xl border border-foreground/18 bg-background animate-slide-up flex flex-col">
            <div className="flex items-center justify-between p-5 pb-2 flex-shrink-0">
              <h3 className="text-lg text-foreground" style={{ fontFamily: "var(--font-heading)" }}>
                {editingConnectionId ? "Edit info" : "Add a person"}
              </h3>
              <button onClick={() => { setShowAddForm(false); setEditingConnectionId(null); }} aria-label="Close form" className="text-muted hover:text-foreground transition-colors">
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex flex-col gap-3 px-5 pb-6 overflow-y-auto">
              <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)}
                placeholder="Their name" aria-label="Their name" className={inputClass} />

              <select value={formRelationship} onChange={(e) => setFormRelationship(e.target.value)}
                aria-label="Relationship type" className={`${inputClass} ${!formRelationship ? "text-muted" : ""}`}>
                <option value="" disabled>Relationship</option>
                {filteredRelationships.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>

              <input type="date" min="1800-01-01" max={localDay()} value={formBirthDate} onChange={(e) => setFormBirthDate(e.target.value)}
                aria-label="Their birth date" className={inputClass} />

              {!formUnknownTime && (
                <input type="time" value={formBirthTime} onChange={(e) => setFormBirthTime(e.target.value)}
                  aria-label="Their birth time" className={inputClass} />
              )}
              <label className="flex items-center gap-2 text-muted text-xs">
                <input type="checkbox" checked={formUnknownTime}
                  onChange={(e) => setFormUnknownTime(e.target.checked)}
                  aria-label="Birth time unknown" style={{ appearance: "auto", width: 18, height: 18, accentColor: "var(--terracotta)" }} />
                Birth time unknown
              </label>

              <CitySearch
                value={formCity}
                onChange={changeFormCity}
                onSelect={(loc: LocationResult) => {
                  pickedCity.current = loc.display_name;
                  setFormCity(loc.display_name);
                  setFormLat(parseFloat(loc.lat));
                  setFormLng(parseFloat(loc.lon));
                }}
              />

              {replacingPartner && <p className="text-secondary text-xs">{replacingPartner}</p>}
              {formError && <p role="alert" className="text-terracotta text-xs">{formError}</p>}

              <button onClick={editingConnectionId ? handleEditPerson : handleAddPerson} disabled={isSubmitting}
                className="px-6 py-3 rounded-full bg-terracotta text-cream font-semibold text-sm tracking-wide hover:bg-terracotta-light active:scale-[0.98] transition-all disabled:opacity-50 mt-2">
                {isSubmitting
                  ? (editingConnectionId ? "Updating chart..." : "Calculating their chart...")
                  : (editingConnectionId ? "Save changes" : "Add to map")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* City picker modal */}
      {showCityPicker && (
        <div className="fixed inset-0 z-50 flex items-end justify-center backdrop-blur-sm" style={{ backgroundColor: "var(--modal-overlay)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowCityPicker(false); }}>
          <div className="w-full max-w-lg rounded-t-2xl border border-foreground/18 bg-background p-5 pb-8 animate-slide-up">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg text-foreground" style={{ fontFamily: "var(--font-heading)" }}>
                Set your city
              </h3>
              <button onClick={() => setShowCityPicker(false)} aria-label="Close city picker" className="text-muted hover:text-foreground transition-colors">
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="text-muted text-xs mb-4">
              Enter the city you live in to see which planetary lines are nearby and how they shape your experience there.
            </p>

            <div className="flex flex-col gap-3">
              <CitySearch
                value={cityName || ""}
                onChange={(val) => { setCityName(val); if (val !== pickedPlace.current) { setCityLat(null); setCityLng(null); } }}
                onSelect={(loc: LocationResult) => {
                  pickedPlace.current = loc.display_name;
                setCityName(loc.display_name);
                  setCityLat(parseFloat(loc.lat));
                  setCityLng(parseFloat(loc.lon));
                }}
              />

              <button onClick={handleCitySubmit} disabled={cityLat == null}
                className="px-6 py-3 rounded-full bg-ink text-cream font-semibold text-sm tracking-wide active:scale-[0.98] transition-all disabled:opacity-50 mt-2">
                Set city
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="h-8" />
      {PaywallModal}
    </main>
  );
}
