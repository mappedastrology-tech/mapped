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
import PlacesView, { LinesHere, type Crossing } from "@/components/places/PlacesView";
import type { RawLine } from "@/lib/astro/places/places";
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
  const [astroLines, setAstroLines] = useState<RawLine[] | null>(null);
  const [astroLoading, setAstroLoading] = useState(false);
  const [astroError, setAstroError] = useState(false);
  const [astroNoTime, setAstroNoTime] = useState(false);
  const [astroTry, setAstroTry] = useState(0);
  const [astroParans, setAstroParans] = useState<Crossing[]>([]);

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
    if (view !== "places") { setShowAstroMap(false); setAstroLines(null); setAstroParans([]); }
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

  // Life Timeline
  const [timelineEntries, setTimelineEntries] = useState<TimelineEntry[]>([]);
  const livedPins = useMemo(() => timelineEntries.map((t) => ({ label: String(t.cityName || "").split(",")[0], lat: t.lat, lng: t.lng })), [timelineEntries]);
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

  // Someone's page, your own and Places follow the reader's own light or dark setting. The laptop
  // shell around it is always the night one, so there it stays dark.
  const onDesktop = useIsDesktop();
  const lightAllowed = (!!selectedId || showSelfView || showAstroMap) && !onDesktop;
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
    let birthTime = userChart?.unknownTime ? null : userChart?.birthTime;
    let birthLat = userChart?.latitude;
    let birthLng = userChart?.longitude;
    let birthZone: string | null | undefined = userChart?.timezone;

    if (!birthDate) {
      try {
        const raw = sessionStorage.getItem("chartResult");
        if (raw) {
          const parsed = JSON.parse(raw);
          birthDate = parsed.birthDate;
          birthTime = parsed.unknownTime ? null : parsed.birthTime;
          birthLat = parsed.latitude;
          birthLng = parsed.longitude;
          birthZone = parsed.timezone;
          // Also update userChart state for future use
          if (birthDate && userChart) {
            setUserChart({ ...userChart, birthDate, birthTime: birthTime ?? undefined, latitude: birthLat, longitude: birthLng, timezone: parsed.timezone });
          }
        }
      } catch { /* ignore */ }
    }

    // Every line moves about 17 miles a minute, so a stand-in time would draw someone else's map.
    if (!birthDate || !birthTime || birthLat == null || birthLng == null) { setAstroNoTime(true); return; }
    setAstroNoTime(false);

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
          birthHourUtc: birthTimeToUtcHour(String(birthDate), String(birthTime), zone, lat, lng),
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
          setAstroParans(data.parans || []);
        }
      })
      .catch(() => { setAstroError(true); })
      .finally(() => setAstroLoading(false));
  }, [showAstroMap, astroTry]); // eslint-disable-line react-hooks/exhaustive-deps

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

  // ─── Places ───
  if (showAstroMap && userChart) {
    const born = userChart.latitude != null && userChart.longitude != null ? { lat: Number(userChart.latitude), lng: Number(userChart.longitude) } : null;
    return (
      <>
        <PlacesView
          raw={astroLines} crossings={astroParans} busy={astroLoading} failed={astroError} ready={!astroNoTime}
          theme={onDesktop ? "dark" : resolvedTheme} born={born}
          city={cityName && cityLat != null && cityLng != null ? { name: cityName, lat: cityLat, lng: cityLng } : null}
          livedPins={livedPins}
          onBack={leaveView} onCity={() => setShowCityPicker(true)} onEdit={() => router.push("/chart/new")} onRetry={() => setAstroTry((n) => n + 1)}
          lived={(placeLines) => (
            <div className="mt-4">
              {/* Existing entries — sorted by start date */}
              {timelineEntries.length > 0 && (
                <div className="flex flex-col gap-3 mb-4">
                  {[...timelineEntries]
                    .sort((a, b) => String(a.startDate || "").localeCompare(String(b.startDate || "")))
                    .map((entry) => {
                      const isExpanded = expandedTimeline === entry.id;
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
                            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                              className={`text-muted transition-transform flex-shrink-0 ${isExpanded ? "rotate-180" : ""}`}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>

                          {isExpanded && (
                            <div className="px-4 pb-4 border-t border-foreground/15">
                              <LinesHere lat={entry.lat} lng={entry.lng} lines={placeLines} max={3} />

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

          )}
        />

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
                Search for a city to see which of your lines reach it.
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
      </>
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
