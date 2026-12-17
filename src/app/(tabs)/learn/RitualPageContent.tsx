"use client";

/**
 * Ritual page — daily ritual suggestions + browseable catalog by life area.
 *
 * Sections:
 * 1. Date context line (weekday · date · moon phase in sign)
 * 2. Today's Ritual — hero card with personalized suggestion
 * 3. Two side-by-side cards: Tonight's Moon (compact) + Ritual Calendar (date + this month's history)
 * 4. Today's Almanac — preview with good-for items
 * 5. Browse All Rituals — catalog with search + pagination
 * 6. Interactive Event Calendar — expands from Ritual Calendar card
 *
 * All colors use CSS custom properties for light/dark theme support.
 */

import { chosenNameOf } from "@/lib/chosenName";
import { useState, useMemo, useEffect, useCallback, useLayoutEffect, useRef, createContext, useContext } from "react";
import {
  getCustomRituals,
  deleteCustomRitual,
  syncCustomRituals,
  customRitualToCard,
  type CustomRitual,
  type CustomRitualCard,
} from "@/lib/customRituals";
import { useInPageBack } from "@/lib/useInPageBack";
import {
  getDailyEnergy,
  getCelestialEvents,
  getMoonPhaseImage,
  type CelestialEvent,
} from "@/lib/celestialCalendar";
import Image from "next/image";
import { ritualArtSrc } from "@/lib/ritualArt";
import { greetingFor, firstNameOf } from "@/lib/greeting";
import { getDailyRituals, type ModalityPrefs } from "@/lib/rituals";
import {
  RITUAL_CATALOG,
  ALL_RITUALS,
  RITUAL_CATEGORIES,
  RITUAL_KINDS,
  RITUAL_OCCASIONS,
  ritualKind,
  isEverydaySuggestion,
  findRitual,
  canonicalRitualId,
  type CatalogRitual,
  type RitualCategory,
  type RitualKind,
} from "@/lib/ritualCatalog";

const MOON_PHASE_OPTIONS: { key: CatalogRitual["bestPhases"][number]; label: string }[] = [
  { key: "new", label: "New moon" },
  { key: "waxing-crescent", label: "Waxing crescent" },
  { key: "first-quarter", label: "First quarter" },
  { key: "waxing-gibbous", label: "Waxing gibbous" },
  { key: "full", label: "Full moon" },
  { key: "waning-gibbous", label: "Waning gibbous" },
  { key: "last-quarter", label: "Last quarter" },
  { key: "waning-crescent", label: "Waning crescent" },
];

/** Occasions that actually have rituals, in the catalog's own order. */
const OCCASION_OPTIONS = Object.entries(RITUAL_OCCASIONS).filter(([key]) =>
  ALL_RITUALS.some((r) => r.eventType === key),
);
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import RitualCompletionCheckin from "@/components/RitualCompletionCheckin";
import ActivityCalendar from "@/components/ActivityCalendar";
import { getAllCompletions } from "@/lib/feedback";
import { ritualHistory, type CompletionLike } from "@/lib/practiceHistory";
import RefreshModal from "@/components/RefreshModal";
import MoonEventScreen from "@/components/MoonEventScreen";
import RitualWizard from "@/components/RitualWizard";
import { useToast } from "@/components/Toast";
// feedback utils available if needed later
import { getGoodForToday, getTodaySky } from "@/lib/almanacData";
import { getCachedLocation, fetchUserLocation, type UserLocation } from "@/lib/userLocation";
import MoonPracticePrompt from "@/components/firstVisit/MoonPracticePrompt";
// Theme handled via CSS variables — no useTheme needed here

// ─── Constants ──────────────────────────────────────────────────────────────

const RITUAL_PREFS_KEY = "mapped:ritual-modalities";

/** Decorative stars behind the Today hero moon — [x%, y%, size, opacity]. */
const RITUAL_HERO_STARS: [number, number, number, number][] = [
  [12, 14, 1.6, 0.5], [30, 8, 1.3, 0.4], [52, 18, 1.5, 0.45], [70, 10, 1.7, 0.32],
  [86, 22, 1.3, 0.4], [20, 30, 1.2, 0.35], [62, 32, 1.5, 0.3], [42, 40, 1.2, 0.4],
  [80, 40, 1.4, 0.36], [16, 46, 1.3, 0.3], [92, 12, 1.2, 0.42], [50, 6, 1.4, 0.3],
];

const RITUAL_MODALITIES = [
  { id: "crystals", icon: "💎", label: "Crystals" },
  { id: "candle", icon: "🕯", label: "Candles" },
  { id: "oils", icon: "💧", label: "Oils" },
  { id: "rune", icon: "ᚱ", label: "Runes" },
  { id: "chakra", icon: "🧘", label: "Chakras" },
  { id: "flowers", icon: "🌸", label: "Herbs" },
  { id: "tarot", icon: "🃏", label: "Tarot" },
  { id: "colors", icon: "🎨", label: "Colors" },
] as const;

function loadRitualPrefs(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const stored = localStorage.getItem(RITUAL_PREFS_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  const defaults: Record<string, boolean> = {};
  RITUAL_MODALITIES.forEach((m) => (defaults[m.id] = true));
  return defaults;
}

/** Maps element/category keys → image filenames in /public/ritual icons/ */
const RITUAL_ICON_MAP: Record<string, string> = {
  // elements
  fire: "fire.webp", water: "water.webp", earth: "earth.webp", air: "air.webp", spirit: "spirit.webp",
  // categories
  love: "heart.webp", career: "career.webp", health: "health.webp", wealth: "wealth.webp",
  creativity: "creativity.webp", protection: "protection.webp", growth: "growth.webp",
  peace: "peace.webp", clarity: "clarity.webp", release: "release.webp",
  manifestation: "manifestation.webp", foundation: "rock.webp",
};

/** Reusable icon component that renders watercolor PNGs from /ritual icons/ */
function RitualIcon({ name, id, size = 24, artSize, className = "" }: { name: string; id?: string; size?: number; artSize?: number; className?: string }) {
  const art = ritualArtSrc(id);
  if (art) {
    const s = artSize ?? size * 2;
    return <Image src={art} alt="" width={s} height={s} className={className} style={{ objectFit: "contain" }} />;
  }
  const file = RITUAL_ICON_MAP[name];
  if (!file) return <span style={{ fontSize: size }}>{"✨"}</span>; // fallback sparkle
  return (
    <Image
      src={`/ritual%20icons/${file}`}
      alt={name}
      width={size}
      height={size}
      className={className}
      style={{ objectFit: "contain" }}
    />
  );
}

const MOOD_LABELS: Record<string, string> = {
  calm: "Calming", energized: "Energizing", reflective: "Reflective",
  joyful: "Uplifting", grounded: "Grounding", releasing: "Releasing",
};

// ─── Saved rituals (heart/bookmark system) ─────────────────────────────────
const SAVED_RITUALS_KEY = "mapped:saved-rituals";

/**
 * Per-intention accent hexes from the design (Ritual - Today.dc.html CATS).
 * Tiles are accent-on-dark panels with fixed cream text in BOTH themes —
 * same treatment as the plum hero card, so no theme branching needed.
 */
const INTENTION_ACCENTS: Record<string, string> = {
  love: "#a8697e", manifestation: "#bb954e", protection: "#6f4a66",
  career: "#9c7a44", clarity: "#8b6f8c", peace: "#869471",
  growth: "#7a9350", release: "#6e9184", health: "#8c8c4c",
  wealth: "#c3a45f", creativity: "#c1734e", foundation: "#a5744f",
  all: "#7d5876",
};

/** Cream label color used on the accent tiles (design labelColor). */
const TILE_CREAM = "#f6efdc";

function HeartIcon({ filled, color = "#e8c37a", size = 17 }: { filled: boolean; color?: string; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : "none"} stroke={filled ? color : "#efe6cf"} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20.3s-7.2-4.5-9.7-8.8C.4 7.9 2.9 4.2 6.4 4.2 8.9 4.2 11 6.3 12 7.5c1-1.2 3.1-3.3 5.6-3.3 3.5 0 6 3.7 4.1 7.3C19.2 15.8 12 20.3 12 20.3z" />
    </svg>
  );
}

function BookmarkIcon({ filled, color = "var(--brass)", size = 15 }: { filled: boolean; color?: string; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : "none"} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 4.5h12v15l-6-4-6 4z" />
    </svg>
  );
}

// ─── Tradition display names ───────────────────────────────────────────────
const TRADITION_LABELS: Record<string, string> = {
  vedic: "Vedic / Hindu", chinese: "Chinese", celtic: "Celtic / Gaelic",
  islamic: "Islamic", western: "Western Astrology", indigenous: "Indigenous",
  astronomical: "Astronomical", pagan: "Pagan / Wiccan", egyptian: "Egyptian",
  persian: "Persian", tibetan: "Tibetan Buddhist", thai: "Thai",
  japanese: "Japanese / Shinto",
};

// ─── Ritual Tools (same data as account settings, shared localStorage key) ──
const TOOL_OPTIONS = [
  { id: "candles", icon: "🕯️", label: "Candles", desc: "Any color candle" },
  { id: "salt", icon: "🧂", label: "Salt", desc: "Sea salt or Epsom" },
  { id: "herbs", icon: "🌿", label: "Kitchen Herbs", desc: "Cinnamon, rosemary, bay, lavender" },
  { id: "bath", icon: "🛁", label: "Bathtub", desc: "For ritual baths and soaks" },
  { id: "mirror", icon: "🪞", label: "Mirror", desc: "Any mirror you can sit in front of" },
  { id: "rose-quartz", icon: "💗", label: "Rose Quartz", desc: "Love and self-love" },
  { id: "clear-quartz", icon: "🤍", label: "Clear Quartz", desc: "Clarity and amplification" },
  { id: "amethyst", icon: "💜", label: "Amethyst", desc: "Peace and intuition" },
  { id: "incense", icon: "🪔", label: "Incense", desc: "Frankincense, sandalwood, cedar" },
  { id: "crystals-other", icon: "💎", label: "Other Crystals", desc: "Citrine, black tourmaline, selenite, etc." },
  { id: "oils", icon: "💧", label: "Essential Oils", desc: "For anointing and scent" },
  { id: "tarot", icon: "🃏", label: "Tarot / Oracle Deck", desc: "For card-based rituals" },
];
const MY_TOOLS_KEY = "mapped:my-tools";

/** Save the "what I have at home" tool list (shared with Account settings). */
function storeTools(next: Record<string, boolean>) {
  try { localStorage.setItem(MY_TOOLS_KEY, JSON.stringify(next)); } catch {}
}

/**
 * The tools sheet edits the PAGE's tool list rather than its own copy, so
 * the rituals behind it update the moment a tool is switched on. (It used
 * to keep a private copy, and the page only noticed on the next visit.)
 */
function RitualToolsPopup({ myTools, onChange, onClose }: { myTools: Record<string, boolean>; onChange: (next: Record<string, boolean>) => void; onClose: () => void }) {
  const toggleTool = (id: string) => onChange({ ...myTools, [id]: !myTools[id] });
  const allOn = TOOL_OPTIONS.every((t) => myTools[t.id]);
  const setAll = (on: boolean) => onChange(Object.fromEntries(TOOL_OPTIONS.map((t) => [t.id, on])));

  const enabledCount = Object.values(myTools).filter(Boolean).length;

  return (
    <>
      {/* Backdrop — covers entire screen */}
      <div
        className="fixed inset-0 z-[60]"
        style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        onClick={onClose}
      />
      {/* Bottom sheet — pinned to bottom of viewport, centered */}
      <div
        className="fixed bottom-0 left-1/2 z-[61] rounded-t-3xl"
        style={{
          transform: "translateX(-50%)",
          width: "100%",
          maxWidth: "28rem",
          backgroundColor: "var(--background-card)",
          border: "1px solid var(--border-card)",
          maxHeight: "80dvh",
          display: "flex",
          flexDirection: "column",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Customize ritual tools"
      >
        {/* Fixed header */}
        <div style={{ flexShrink: 0, padding: "20px 20px 12px" }}>
          <div className="flex justify-center mb-4">
            <div className="w-10 h-1 rounded-full" style={{ backgroundColor: "var(--border)" }} />
          </div>
          <p className="text-[11px] uppercase tracking-[0.15em] font-bold mb-1" style={{ color: "var(--terracotta)" }}>
            Your Ritual Tools
          </p>
          <p className="text-[12px] leading-relaxed" style={{ color: "var(--foreground-muted)" }}>
            {enabledCount > 0
              ? `${enabledCount} selected — rituals are filtered to match what you have`
              : "Tell us what you have at home so we can suggest rituals that work for you"}
          </p>
          <button
            onClick={() => setAll(!allOn)}
            className="mt-2 text-[12px] font-semibold underline underline-offset-2"
            style={{ color: "var(--terracotta)" }}
          >
            {allOn ? "Clear all" : "I have all of these"}
          </button>
        </div>

        {/* Scrollable grid */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            WebkitOverflowScrolling: "touch",
            overscrollBehavior: "contain",
            padding: "0 20px 12px",
            minHeight: 0,
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            {TOOL_OPTIONS.map((tool) => (
              <button
                key={tool.id}
                onClick={() => toggleTool(tool.id)}
                className="flex items-center gap-2.5 p-3 rounded-xl text-left transition-all"
                style={{
                  backgroundColor: myTools[tool.id] ? "var(--tag-green-bg)" : "var(--background-elevated)",
                  border: myTools[tool.id] ? "1px solid var(--sage)" : "1px solid var(--border-card)",
                }}
              >
                <span className="text-[16px] shrink-0">{tool.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium" style={{ color: myTools[tool.id] ? "var(--foreground)" : "var(--foreground-muted)" }}>
                    {tool.label}
                  </p>
                  <p className="text-[10px] leading-tight mt-0.5" style={{ color: "var(--foreground-faint)" }}>
                    {tool.desc}
                  </p>
                </div>
                <div
                  className="ml-auto w-7 h-4 rounded-full flex items-center px-0.5 shrink-0 transition-all"
                  style={{
                    backgroundColor: myTools[tool.id] ? "var(--sage)" : "var(--border)",
                    justifyContent: myTools[tool.id] ? "flex-end" : "flex-start",
                  }}
                >
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "white" }} />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Fixed footer — always visible */}
        <div style={{ flexShrink: 0, padding: "12px 20px 32px", borderTop: "1px solid var(--border-card)" }}>
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl text-[14px] font-semibold transition-all"
            style={{ fontFamily: "var(--font-ui)", backgroundColor: "var(--btn-primary-bg)", color: "var(--btn-primary-text)" }}
          >
            Done
          </button>
        </div>
      </div>
    </>
  );
}

const CATEGORY_COLORS: Record<string, string> = {
  moon: "var(--brass)",
  solar: "var(--terracotta)",
  festival: "var(--sage)",
  season: "var(--sage)",
  planetary: "var(--oxblood-light)",
};

const CATEGORY_SYMBOLS: Record<string, { icon: string; meaning: string }> = {
  moon: { icon: "🌙", meaning: "Lunar events mark the rhythm of release and renewal. Cultures across the world have tracked the moon to time planting, ceremony, and emotional cycles." },
  solar: { icon: "☀️", meaning: "Solar events mark the turning of the year — equinoxes and solstices divide the year into its four great quarters, each with its own energy." },
  festival: { icon: "🎭", meaning: "Festivals honor the intersection of celestial timing and cultural memory. They're moments when a community pauses to mark what matters." },
  season: { icon: "🍃", meaning: "Seasonal markers connect your practice to the actual rhythms of the earth — the tilt of the planet, the length of light." },
  planetary: { icon: "🪐", meaning: "Planetary events — retrogrades, conjunctions, returns — are moments when specific archetypal energies shift. The sky mirrors the inner landscape." },
};

// ─── Interactive Event Calendar ─────────────────────────────────────────────

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

function EventCalendar({
  events,
  todayDate,
  onSelectEvent,
  selectedEvent,
  cardShadow,
}: {
  events: CelestialEvent[];
  todayDate: Date;
  onSelectEvent: (event: CelestialEvent | null) => void;
  selectedEvent: CelestialEvent | null;
  cardShadow: string;
}) {
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const todayDay = todayDate.getDate();
  const todayMonth = todayDate.getMonth();
  const todayYear = todayDate.getFullYear();
  const isCurrentMonth = viewMonth === todayMonth && viewYear === todayYear;

  // Build event lookup: day number → events[]
  const eventsByDay = useMemo(() => {
    const map = new Map<number, CelestialEvent[]>();
    events.forEach((e) => {
      const d = e.date instanceof Date ? e.date : new Date(e.date + "T12:00:00");
      if (d.getMonth() === viewMonth && d.getFullYear() === viewYear) {
        const day = d.getDate();
        if (!map.has(day)) map.set(day, []);
        map.get(day)!.push(e);
      }
    });
    return map;
  }, [events, viewMonth, viewYear]);

  // Grid layout
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(viewYear - 1); }
    else setViewMonth(viewMonth - 1);
    setSelectedDay(null);
    onSelectEvent(null);
  };

  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(viewYear + 1); }
    else setViewMonth(viewMonth + 1);
    setSelectedDay(null);
    onSelectEvent(null);
  };

  const goToToday = () => {
    setViewMonth(todayMonth);
    setViewYear(todayYear);
    setSelectedDay(null);
    onSelectEvent(null);
  };

  const handleDayTap = (day: number) => {
    const dayEvents = eventsByDay.get(day);
    if (selectedDay === day) {
      setSelectedDay(null);
      onSelectEvent(null);
    } else {
      setSelectedDay(day);
      onSelectEvent(dayEvents?.[0] ?? null);
    }
  };

  // Events for selected day
  const selectedDayEvents = selectedDay ? (eventsByDay.get(selectedDay) ?? []) : [];

  return (
    <div className="rounded-2xl mb-5 overflow-hidden" style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)", boxShadow: cardShadow }}>
      {/* Month nav */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <button onClick={prevMonth} aria-label="Previous month" className="p-2 -ml-2 rounded-lg transition-colors" style={{ color: "var(--foreground-muted)" }}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
        </button>
        <button onClick={goToToday} className="text-center">
          <p className="text-[15px] font-bold" style={{ fontFamily: "var(--font-ui)", color: "var(--foreground)" }}>{monthLabel}</p>
          {!isCurrentMonth && (
            <p className="text-[10px] font-medium" style={{ color: "var(--terracotta)" }}>Back to today</p>
          )}
        </button>
        <button onClick={nextMonth} aria-label="Next month" className="p-2 -mr-2 rounded-lg transition-colors" style={{ color: "var(--foreground-muted)" }}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 px-3">
        {WEEKDAY_LABELS.map((d, i) => (
          <div key={i} className="text-center py-1">
            <span className="text-[10px] font-semibold uppercase" style={{ color: "var(--foreground-faint)" }}>{d}</span>
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div className="grid grid-cols-7 px-3 pb-3">
        {/* Empty cells for offset */}
        {Array.from({ length: firstDayOfMonth }).map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const isToday = isCurrentMonth && day === todayDay;
          const dayEvents = eventsByDay.get(day);
          const hasEvents = !!dayEvents && dayEvents.length > 0;
          const isSelected = selectedDay === day;

          // Get up to 3 category colors for dot indicators
          const dotColors = hasEvents
            ? [...new Set(dayEvents.map(e => CATEGORY_COLORS[e.category] || "var(--foreground-faint)"))].slice(0, 3)
            : [];

          return (
            <button
              key={day}
              onClick={() => handleDayTap(day)}
              className="aspect-square flex flex-col items-center justify-center rounded-xl transition-all relative"
              style={{
                backgroundColor: isSelected
                  ? "var(--terracotta)"
                  : isToday
                    ? "var(--terracotta-bg)"
                    : "transparent",
              }}
            >
              <span
                className="text-[13px] font-medium"
                style={{
                  color: isSelected
                    ? "var(--btn-primary-text)"
                    : isToday
                      ? "var(--terracotta)"
                      : hasEvents
                        ? "var(--foreground)"
                        : "var(--foreground-muted)",
                  fontWeight: isToday || hasEvents ? 600 : 400,
                }}
              >
                {day}
              </span>
              {/* Event dots */}
              {hasEvents && (
                <div className="flex gap-[2px] mt-[1px]">
                  {dotColors.map((color, di) => (
                    <span
                      key={di}
                      className="w-[4px] h-[4px] rounded-full"
                      style={{ backgroundColor: isSelected ? "var(--btn-primary-text)" : color, opacity: isSelected ? 0.8 : 1 }}
                    />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected day detail */}
      {selectedDay !== null && selectedDayEvents.length > 0 && (
        <div className="px-4 pb-4 space-y-2" style={{ borderTop: "1px solid var(--border)" }}>
          <p className="text-[10px] uppercase tracking-wider font-semibold pt-3" style={{ color: "var(--foreground-faint)" }}>
            {new Date(viewYear, viewMonth, selectedDay).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </p>
          {selectedDayEvents.map((evt) => {
            const isActive = selectedEvent?.id === evt.id;
            const sym = CATEGORY_SYMBOLS[evt.category] || CATEGORY_SYMBOLS.moon;
            return (
              <div key={evt.id}>
                <button
                  onClick={() => onSelectEvent(isActive ? null : evt)}
                  className="w-full text-left p-3 rounded-xl transition-all"
                  style={{
                    backgroundColor: isActive ? "var(--terracotta-bg)" : "var(--background-elevated)",
                    border: isActive ? "1px solid var(--border-accent)" : "1px solid transparent",
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[14px]">{sym.icon}</span>
                    <span className="text-[13px] font-semibold flex-1" style={{ fontFamily: "var(--font-ui)", color: "var(--foreground)" }}>{evt.name}</span>
                    <svg aria-hidden="true" className={`w-3.5 h-3.5 transition-transform ${isActive ? "rotate-90" : ""}`} style={{ color: "var(--foreground-faint)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase" style={{ backgroundColor: "var(--tag-bg)", color: "var(--tag-text)" }}>
                      {TRADITION_LABELS[evt.tradition] || evt.tradition}
                    </span>
                    <span className="text-[10px]" style={{ color: "var(--foreground-faint)" }}>{evt.ritualHint.slice(0, 50)}{evt.ritualHint.length > 50 ? "..." : ""}</span>
                  </div>
                </button>

                {/* Expanded event detail */}
                {isActive && (
                  <div className="px-3 pb-1 pt-2 space-y-3">
                    <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{evt.description}</p>
                    <div className="p-3 rounded-xl" style={{ backgroundColor: "var(--background-elevated)" }}>
                      <p className="text-[9px] uppercase tracking-wider font-semibold mb-1.5" style={{ color: "var(--foreground-faint)" }}>What it symbolizes</p>
                      <p className="text-[12px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{sym.meaning}</p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase tracking-wider font-semibold mb-1.5" style={{ color: "var(--foreground-faint)" }}>Practice suggestion</p>
                      <p className="text-[12px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{evt.ritualHint}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Selected day with no events */}
      {selectedDay !== null && selectedDayEvents.length === 0 && (
        <div className="px-4 pb-4 pt-3 text-center" style={{ borderTop: "1px solid var(--border)" }}>
          <p className="text-[12px]" style={{ color: "var(--foreground-faint)" }}>
            No celestial events on {new Date(viewYear, viewMonth, selectedDay).toLocaleDateString("en-US", { month: "long", day: "numeric" })}
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Ritual Card Component ──────────────────────────────────────────────────

/**
 * Ritual ids finished today. A context rather than a prop because the card is
 * rendered from six places on this page and every one of them needs it: the
 * card used to offer "I'm done" again straight after you had finished.
 */
const DoneTodayContext = createContext<ReadonlySet<string>>(new Set());

function RitualDetailCard({
  ritual,
  isExpanded,
  onToggle,
  onComplete,
  variant = "default",
}: {
  ritual: CatalogRitual | CustomRitualCard | { id: string; title: string; description: string; steps: string[]; mood: string; element: string; source?: string; isPersonalized?: boolean; duration?: string };
  isExpanded: boolean;
  onToggle: () => void;
  onComplete?: (ritualId: string, ritualTitle: string) => void;
  variant?: "default" | "featured";
}) {
  const isFeatured = variant === "featured";
  const doneToday = useContext(DoneTodayContext).has(ritual.id);
  return (
    <div
      className="rounded-2xl transition-all"
      style={{
        backgroundColor: isFeatured ? "var(--terracotta-bg)" : "var(--background-card)",
        border: isFeatured ? "1px solid var(--border-accent)" : "1px solid var(--border-card)",
      }}
    >
      <button onClick={onToggle} className="w-full text-left p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <RitualIcon name={ritual.element} id={ritual.id} size={20} artSize={40} />
              <h3 className="text-[14px] font-medium" style={{ fontFamily: "var(--font-ui)", color: "var(--foreground)" }}>{ritual.title}</h3>
            </div>
            <div className="flex items-center gap-2 text-[10px] flex-wrap">
              {(() => {
                const r = ritual as CatalogRitual & { source?: string; isPersonalized?: boolean; isCustom?: boolean };
                const tierLabel = r.tier === 0 ? "No tools" : r.tier === 1 ? "Household" : r.tier === 2 ? "Crystals" : r.tier === 3 ? "Full Practice" : r.tier === 4 ? "Advanced" : null;
                return (
                  <>
                    {r.mood && (
                      <span
                        className="px-1.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: isFeatured ? "var(--terracotta-bg)" : "var(--tag-bg)",
                          color: isFeatured ? "var(--terracotta)" : "var(--tag-text)",
                        }}
                      >
                        {MOOD_LABELS[r.mood] || r.mood}
                      </span>
                    )}
                    {r.isCustom && (
                      <span className="px-1.5 py-0.5 rounded-full font-semibold"
                            style={{ backgroundColor: "var(--tag-bg)", color: "var(--brass)" }}>
                        Yours
                      </span>
                    )}
                    {r.duration && <span style={{ color: "var(--foreground-faint)" }}>{r.duration}</span>}
                    {tierLabel && (
                      <span className="px-1.5 py-0.5 rounded-full font-medium"
                            style={{ backgroundColor: "var(--tag-green-bg)", color: "var(--tag-green-text)" }}>
                        {tierLabel}
                      </span>
                    )}
                    {r.signSpecific && (
                      <span className="px-1.5 py-0.5 rounded-full font-medium"
                            style={{ backgroundColor: "var(--tag-bg)", color: "var(--tag-text)" }}>
                        {r.signSpecific}
                      </span>
                    )}
                    {r.source && <span style={{ color: "var(--foreground-faint)" }}>{r.source}</span>}
                    {r.isPersonalized && (
                      <span className="px-1.5 py-0.5 rounded-full font-bold"
                            style={{ backgroundColor: "var(--tag-bg)", color: "var(--amber)" }}>
                        For You
                      </span>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
          <svg aria-hidden="true" className={`w-4 h-4 transition-transform shrink-0 mt-1 ${isExpanded ? "rotate-90" : ""}`}
               style={{ color: "var(--foreground-faint)" }}
               fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        {!isExpanded && (
          <p className="text-[12px] leading-relaxed mt-1.5 line-clamp-2" style={{ color: "var(--foreground-muted)" }}>{ritual.description}</p>
        )}
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 pt-0">
          <div className="pt-3" style={{ borderTop: "1px solid var(--border)" }}>
            {ritualArtSrc(ritual.id) && (
              <div className="flex justify-center mb-3">
                <Image src={ritualArtSrc(ritual.id)!} alt="" width={156} height={156} style={{ objectFit: "contain" }} />
              </div>
            )}
            <p className="text-[12px] leading-relaxed mb-4" style={{ color: "var(--foreground-secondary)" }}>{ritual.description}</p>

            {/* Tools needed */}
            {(() => {
              const r = ritual as CatalogRitual;
              return r.toolsNeeded && r.toolsNeeded.length > 0 ? (
                <div className="mb-4 p-2.5 rounded-xl" style={{ backgroundColor: "var(--background-elevated)" }}>
                  <p className="text-[10px] uppercase tracking-wider font-semibold mb-1.5" style={{ color: "var(--foreground-muted)" }}>You&apos;ll need</p>
                  <p className="text-[11px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{r.toolsNeeded.join(" · ")}</p>
                </div>
              ) : null;
            })()}

            {/* Best timing */}
            {(() => {
              const r = ritual as CatalogRitual;
              return r.bestTiming ? (
                <div className="mb-4 flex items-start gap-2">
                  <span className="text-[11px] mt-0.5">⏰</span>
                  <p className="text-[11px] italic" style={{ color: "var(--foreground-muted)" }}>{r.bestTiming}</p>
                </div>
              ) : null;
            })()}

            {/* Steps */}
            <div className="space-y-3">
              {ritual.steps.map((step, i) => (
                <div key={i} className="flex gap-3">
                  <span className="text-[11px] font-bold mt-0.5 shrink-0" style={{ color: "var(--terracotta)", opacity: 0.6 }}>{i + 1}</span>
                  <p className="text-[12px] leading-[1.7]" style={{ color: "var(--foreground-secondary)" }}>{step}</p>
                </div>
              ))}
            </div>

            {/* Affirmation */}
            {(ritual as CatalogRitual).affirmation && (
              <div className="mt-4 p-3 rounded-xl" style={{ backgroundColor: "var(--terracotta-bg)", border: "1px solid var(--border-accent)" }}>
                <p className="text-[9px] uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--foreground-faint)" }}>Affirmation to carry</p>
                <p className="text-[13px] italic leading-relaxed" style={{ color: "var(--foreground)" }}>&ldquo;{(ritual as CatalogRitual).affirmation}&rdquo;</p>
              </div>
            )}

            {/* After instructions */}
            {(ritual as CatalogRitual).afterInstructions && (
              <div className="mt-3">
                <p className="text-[9px] uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--foreground-faint)" }}>After</p>
                <p className="text-[11px] leading-relaxed" style={{ color: "var(--foreground-muted)" }}>{(ritual as CatalogRitual).afterInstructions}</p>
              </div>
            )}

            {/* Honest framing — only when the ritual leans on crystals, oils, or chakras */}
            {(() => {
              const r = ritual as CatalogRitual;
              const hay = `${r.description} ${(r.toolsNeeded || []).join(" ")} ${r.steps.join(" ")}`.toLowerCase();
              const usesCorrespondence = /crystal|quartz|amethyst|citrine|obsidian|selenite|tourmaline|fluorite|labradorite|carnelian|moonstone|rose quartz|essential oil|\boils?\b|chakra/.test(hay);
              if (!usesCorrespondence) return null;
              return (
                <div className="mt-3 p-2.5 rounded-xl" style={{ backgroundColor: "var(--background-elevated)" }}>
                  <p className="text-[10px] leading-relaxed" style={{ color: "var(--foreground-muted)" }}>
                    Crystals, oils, and chakras are traditional, symbolic practices — not scientifically proven to have physical or medical effects. Use them as focusing tools alongside, never instead of, professional care.
                  </p>
                </div>
              );
            })()}

            {/* Done today — shown instead of the button once it is logged. */}
            {onComplete && doneToday && (
              <div className="mt-5 text-center">
                <p
                  className="w-full py-3 rounded-xl text-[13px] font-medium"
                  role="status"
                  style={{ backgroundColor: "var(--background-elevated)", color: "var(--foreground-secondary)", border: "1px solid var(--border-card)" }}
                >
                  ✓ Done today
                </p>
                <button
                  onClick={() => onComplete(ritual.id, ritual.title)}
                  className="mt-2 text-[12px] underline underline-offset-2"
                  style={{ color: "var(--foreground-muted)", minHeight: 44 }}
                >
                  Did it again? Log another
                </button>
              </div>
            )}

            {/* I'm Done button */}
            {onComplete && !doneToday && (
              <button
                onClick={() => onComplete(ritual.id, ritual.title)}
                className="mt-5 w-full py-3 rounded-xl text-[13px] font-medium transition-colors"
                style={{ backgroundColor: "var(--btn-primary-bg)", color: "var(--btn-primary-text)" }}
              >
                I&apos;m done ✓
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * The line under the intentions that says what switching tools on unlocks.
 *
 * Tool filters start empty, so a new person sees only the rituals that need
 * nothing (about two thirds of the library) — Wealth showed 1, Career 2 —
 * with no hint that the rest exist. The default stays "what you can do right
 * now"; this says how many more there are and turns them on in one tap.
 */
function ToolsUnlockNote({ count, where, onChoose, onAll }: { count: number; where?: string; onChoose: () => void; onAll: () => void }) {
  return (
    <div className="rounded-2xl px-4 py-3.5 mb-4" style={{ background: "var(--background-card)", border: "0.5px solid var(--border-card)" }}>
      <p className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>
        {count} more {count === 1 ? "ritual" : "rituals"}{where ? ` in ${where}` : ""} {count === 1 ? "uses" : "use"} candles, crystals, oils or other tools.
        Turn on the ones you have and {count === 1 ? "it shows" : "they show"} up here.
      </p>
      <div className="flex flex-wrap gap-2 mt-2.5">
        <button onClick={onAll} className="px-3.5 py-2 rounded-full text-[12px] font-semibold"
                style={{ background: "var(--brass)", color: "var(--btn-primary-text)" }}>
          I have them all
        </button>
        <button onClick={onChoose} className="px-3.5 py-2 rounded-full text-[12px] font-medium"
                style={{ color: "var(--foreground-secondary)", border: "0.5px solid var(--border-card)" }}>
          Choose my tools
        </button>
      </div>
    </div>
  );
}

/**
 * The element that actually scrolls this page. In the tabs layout that is a
 * div (overflow-y: auto), not the window — which is why opening an intention
 * used to land wherever the long page had been scrolled to.
 */
function scrollParent(el: HTMLElement | null): HTMLElement | null {
  let n = el?.parentElement ?? null;
  while (n) {
    const oy = getComputedStyle(n).overflowY;
    if (oy === "auto" || oy === "scroll") return n;
    n = n.parentElement;
  }
  return (document.scrollingElement as HTMLElement | null) ?? null;
}

type OpenRitual = { ritual: CatalogRitual | CustomRitualCard; customId?: string };

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function RitualPageContent() {

  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => {
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, [today]);
  const energy = useMemo(() => getDailyEnergy(today), [today]);
  const events = useMemo(() => getCelestialEvents(today.getFullYear()), [today]);

  // ── User location (profile → birth chart fallback) for real sun times ──
  // Same pattern as AlmanacPageContent. Hook stays at the top — never
  // conditional, never after an early return (Rules of Hooks).
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const uid = session?.user?.id;
        if (!uid || cancelled) return;
        const cached = getCachedLocation(uid);
        if (cached && !cancelled) setUserLocation(cached);
        const fresh = await fetchUserLocation(uid);
        if (fresh && !cancelled) setUserLocation(fresh);
      } catch {
        // signed out / offline — getTodaySky falls back to its defaults
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Almanac preview data
  const almanacGoodFor = useMemo(() => getGoodForToday(today), [today]);
  const almanacSky = useMemo(
    () => getTodaySky(today, userLocation ? { lat: userLocation.lat, lng: userLocation.lng } : null),
    [today, userLocation]
  );
  const almanacMoonSign = almanacSky.moonSign;


  const [ritualModPrefs] = useState<ModalityPrefs>(loadRitualPrefs);
  const [chartInfo, setChartInfo] = useState<{ sunSign?: string; moonSign?: string; risingSign?: string }>({});

  const rituals = useMemo(
    () => getDailyRituals(today, chartInfo, ritualModPrefs),
    [today, chartInfo, ritualModPrefs]
  );

  // ─── Tool prefs (shared with Account settings; also edited here via Customize) ───
  const [myTools, setMyTools] = useState<Record<string, boolean>>({});
  const updateTools = useCallback((next: Record<string, boolean>) => {
    setMyTools(next);
    storeTools(next);
  }, []);
  const turnOnAllTools = useCallback(() => {
    updateTools(Object.fromEntries(TOOL_OPTIONS.map((t) => [t.id, true])));
  }, [updateTools]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mapped:my-tools");
      if (saved) setMyTools(JSON.parse(saved));
    } catch {}
  }, []);

  // Catalog state
  const [expandedRitual, setExpandedRitual] = useState<string | null>(null);
  const [expandedQuick, setExpandedQuick] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<RitualCategory | null>(null);
  /**
   * Whether the intention tiles have opened their own screen.
   *
   * Tapping "Love" used to set a filter on a list that lives a long way down
   * the page, below the search bar — so from where your thumb was, the tap did
   * nothing at all. It is a place you are going, so it behaves like one: a
   * screen with the intention's name at the top, its rituals under it, and a
   * way back.
   */
  const [browsingCategory, setBrowsingCategory] = useState(false);
  const [expandedCatalogRitual, setExpandedCatalogRitual] = useState<string | null>(null);
  const [catalogPage, setCatalogPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  // Browse filters: what kind of practice, which moon, which occasion.
  const [kindFilter, setKindFilter] = useState<RitualKind | "">("");
  const [phaseFilter, setPhaseFilter] = useState<string>("");
  const [occasionFilter, setOccasionFilter] = useState<string>("");
  const ITEMS_PER_PAGE = 8;

  // Calendar (interactive month view at top)
  const [selectedEvent, setSelectedEvent] = useState<CelestialEvent | null>(null);

  // Completion check-in state
  const [showCheckin, setShowCheckin] = useState<{ ritualId: string; ritualTitle: string } | null>(null);

  // Refresh mode state
  const [showRefresh, setShowRefresh] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const { toast } = useToast();

  // Moon event overlay (full/new moon detail screen)
  const [showMoonEvent, setShowMoonEvent] = useState(false);

  // Customize tools popup
  const [showCustomize, setShowCustomize] = useState(false);

  // ─── Saved rituals (hearted for later) ───
  const [savedRituals, setSavedRituals] = useState<string[]>([]);
  const [expandedSaved, setExpandedSaved] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SAVED_RITUALS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Merged rituals keep working: an old id becomes the ritual it was folded into.
          const ids = parsed.filter((id): id is string => typeof id === "string").map(canonicalRitualId);
          setSavedRituals([...new Set(ids)]);
        }
      }
    } catch {}
  }, []);

  const toggleSaved = (ritualId: string) => {
    setSavedRituals((prev) => {
      const next = prev.includes(ritualId) ? prev.filter((id) => id !== ritualId) : [...prev, ritualId];
      try { localStorage.setItem(SAVED_RITUALS_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const savedRitualObjects = useMemo(
    () => savedRituals.map((id) => findRitual(id)).filter((r): r is CatalogRitual => !!r),
    [savedRituals]
  );

  const handleRitualComplete = (ritualId: string, ritualTitle: string) => {
    setShowCheckin({ ritualId, ritualTitle });
  };

  // ─── My rituals (saved from "Create your own") ───
  // The builder saved to localStorage and nothing ever read it back.
  const [customRituals, setCustomRituals] = useState<CustomRitual[]>([]);
  const refreshCustom = useCallback(() => setCustomRituals(getCustomRituals()), []);
  useEffect(() => {
    let alive = true;
    try { setCustomRituals(getCustomRituals()); } catch {}
    // Pull any saved on another device, then show the merged list.
    syncCustomRituals().then(() => { if (alive) setCustomRituals(getCustomRituals()); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  // ─── Sub-screens: an opened ritual, or an intention ───
  const [openRitual, setOpenRitual] = useState<OpenRitual | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const pageScroll = useRef(0);

  // Load chart info
  useEffect(() => {
    async function loadChart() {
      try {
        const cached = sessionStorage.getItem("mapped:chart-bigthree");
        if (cached) { setChartInfo(JSON.parse(cached)); return; }
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;
        const { data: chart } = await supabase.from("charts").select("big_three").eq("user_id", session.user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
        if (chart?.big_three) {
          const bt = chart.big_three as { sun?: string; moon?: string; rising?: string };
          setChartInfo({ sunSign: bt.sun, moonSign: bt.moon, risingSign: bt.rising });
          try { sessionStorage.setItem("mapped:chart-bigthree", JSON.stringify({ sunSign: bt.sun, moonSign: bt.moon, risingSign: bt.rising })); } catch {}
        }
      } catch {}
    }
    loadChart();
  }, []);

  // The person's first name for the greeting — the account name first, as on
  // Home, then the name on their saved chart. "Seeker" only when neither exists.
  const [firstName, setFirstName] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;
        let name: string | null = firstNameOf(chosenNameOf(session.user));
        if (!name) {
          const { data: chart } = await supabase.from("charts").select("name").eq("user_id", session.user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
          name = firstNameOf(chart?.name);
        }
        if (!cancelled && name) setFirstName(name);
      } catch { /* keep "Seeker" */ }
    })();
    return () => { cancelled = true; };
  }, []);

  // Map tool IDs to keywords that appear in ritual toolsNeeded arrays
  const toolKeywords: Record<string, string[]> = useMemo(() => ({
    "candles": ["candle"],
    "salt": ["salt"],
    "herbs": ["herb", "cinnamon", "rosemary", "bay", "lavender", "peppermint"],
    "bath": ["bath", "tub"],
    "mirror": ["mirror"],
    "rose-quartz": ["rose quartz"],
    "clear-quartz": ["clear quartz"],
    "amethyst": ["amethyst"],
    "incense": ["incense", "frankincense", "sandalwood", "palo santo"],
    "crystals-other": ["citrine", "black tourmaline", "selenite", "carnelian", "lapis", "crystal"],
    "oils": ["oil"],
    "tarot": ["tarot", "oracle"],
  }), []);

  /**
   * Whether a tool list mentions a keyword, as a WORD.
   *
   * This used to be a plain `includes`, and "oils" maps to the keyword "oil" —
   * which is inside "soil". The Spring Equinox ritual needs "a small pot of
   * soil", so the catalog's only Spring Equinox ritual vanished from Browse,
   * search and both daily surfaces unless you happened to switch on Essential
   * Oils. The trailing `s?` keeps real plurals matching ("essential oils",
   * "crystals") without the substring reach.
   */
  const mentionsTool = useCallback((needed: string, keyword: string): boolean => {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}s?\\b`).test(needed);
  }, []);

  // Check if user has the tools needed for a ritual
  const userHasToolsFor = useMemo(() => {
    return (ritual: CatalogRitual): boolean => {
      if (!ritual.toolsNeeded || ritual.toolsNeeded.length === 0) return true;
      const needed = ritual.toolsNeeded.join(" ").toLowerCase();
      for (const [toolId, keywords] of Object.entries(toolKeywords)) {
        if (myTools[toolId]) continue;
        for (const kw of keywords) {
          if (mentionsTool(needed, kw)) return false;
        }
      }
      return true;
    };
  }, [myTools, toolKeywords, mentionsTool]);

  // Filter catalog by user's tools
  const toolFilteredCatalog = useMemo(
    () => RITUAL_CATALOG.filter(userHasToolsFor),
    [userHasToolsFor]
  );
  // What switching tools on would add (see ToolsUnlockNote).
  const lockedRituals = useMemo(
    () => RITUAL_CATALOG.filter((r) => !userHasToolsFor(r)),
    [userHasToolsFor]
  );

  // Local day-of-year (avoids UTC rollover mid-evening)
  const localDayOfYear = useMemo(() => {
    const start = new Date(today.getFullYear(), 0, 0);
    return Math.floor((today.getTime() - start.getTime()) / 86400000);
  }, [today]);

  // Active ritual tracking — persists across page visits
  const [activeRitual, setActiveRitual] = useState<{ id: string; startedAt: string; dayNumber: number } | null>(() => {
    try {
      const saved = localStorage.getItem("mapped:active-ritual");
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      // Calculate which day they're on
      const startDate = new Date(parsed.startedAt);
      const daysDiff = Math.floor((today.getTime() - startDate.getTime()) / 86400000);
      return { ...parsed, id: canonicalRitualId(String(parsed.id)), dayNumber: daysDiff + 1 };
    } catch { return null; }
  });

  const startActiveRitual = (ritualId: string) => {
    const data = { id: ritualId, startedAt: todayStr, dayNumber: 1 };
    setActiveRitual(data);
    try { localStorage.setItem("mapped:active-ritual", JSON.stringify(data)); } catch {}
  };

  const clearActiveRitual = () => {
    setActiveRitual(null);
    try { localStorage.removeItem("mapped:active-ritual"); } catch {}
  };

  // Daily suggested ritual — cached in localStorage so it stays consistent all day
  const dailySuggestion = useMemo(
    () => {
      const cacheKey = `mapped:daily-ritual-${todayStr}`;
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          const found = findRitual(cached);
          if (found) return found;
        }
        // Clean old days
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("mapped:daily-ritual-") && k !== cacheKey) {
            localStorage.removeItem(k);
          }
        }
      } catch {}

      // Event rituals (solstices, retrogrades, a Saturn return) only make
      // sense on their day, and the Honey Jar and Freezer are for someone who
      // has a person in mind — none of them is an arbitrary day's pick.
      const everyday = (rs: CatalogRitual[]) => rs.filter(isEverydaySuggestion);
      const pool = toolFilteredCatalog.length > 0 ? everyday(toolFilteredCatalog) : everyday(RITUAL_CATALOG);
      const phaseMatches = pool.filter((r) => r.bestPhases.includes(energy.moonPhase.phase));
      if (phaseMatches.length === 0) return pool[0];
      const pick = phaseMatches[localDayOfYear % phaseMatches.length];
      try { localStorage.setItem(cacheKey, pick.id); } catch {}
      return pick;
    },
    [energy.moonPhase.phase, toolFilteredCatalog, todayStr, localDayOfYear]
  );

  // Tonight's Moon ritual
  // On full/new moon days, use the same ritual from getDailyRituals() (matches home screen + practice page)
  // On other phases, pick a phase-appropriate catalog ritual
  const moonRitual = useMemo(() => {
    const phase = energy.moonPhase.phase;

    if (phase === "full" || phase === "new") {
      // Use the central moon ritual from rituals.ts — same one shown on MoonEventScreen
      const daily = getDailyRituals(new Date());
      // Wrap as a CatalogRitual-like shape for RitualDetailCard compatibility
      const r = daily.moonRitual;
      return {
        id: r.id,
        title: r.title,
        description: r.description,
        steps: r.steps,
        category: "moon" as RitualCategory,
        duration: r.duration || "15 min",
        mood: r.mood,
        element: r.element,
        tier: 0,
        bestPhases: [phase],
        contentTags: ["moon", phase],
      } as CatalogRitual;
    }

    const pool = toolFilteredCatalog.filter(
      (r) =>
        isEverydaySuggestion(r) &&
        r.bestPhases.includes(phase) &&
        r.id !== "time-new-moon-intention" &&
        r.id !== "time-full-moon-release" &&
        r.id !== dailySuggestion.id
    );
    if (pool.length === 0) return null;
    const dayOfYear = localDayOfYear;
    return pool[(dayOfYear + 7) % pool.length];
  }, [energy.moonPhase.phase, toolFilteredCatalog, dailySuggestion.id]);

  // Filtered catalog rituals (category + tools + search)
  // Filtered + paginated rituals for Browse section
  const filteredRituals = useMemo(() => {
    // Searching reaches the whole library, including the opt-in-gated rituals
    // — the catalog's own notes say "Always searchable regardless of opt-in
    // status". Browsing and the daily suggestion do not.
    const searching = !!searchQuery.trim();
    const base = searching ? ALL_RITUALS.filter(userHasToolsFor) : toolFilteredCatalog;
    let pool = selectedCategory
      ? base.filter((r) => r.category === selectedCategory)
      : base;
    if (kindFilter) pool = pool.filter((r) => ritualKind(r) === kindFilter);
    if (phaseFilter) pool = pool.filter((r) => (r.bestPhases as string[]).includes(phaseFilter));
    if (occasionFilter) pool = pool.filter((r) => r.eventType === occasionFilter);
    if (searching) {
      const q = searchQuery.toLowerCase().trim();
      const kindLabel = (r: CatalogRitual) => RITUAL_KINDS.find((k) => k.key === ritualKind(r))?.label.toLowerCase() ?? "";
      const occasionLabel = (r: CatalogRitual) => (r.eventType ? RITUAL_OCCASIONS[r.eventType] ?? r.eventType : "").toLowerCase();
      pool = pool.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.mood.toLowerCase().includes(q) ||
          kindLabel(r).includes(q) ||
          occasionLabel(r).includes(q) ||
          (r.toolsNeeded ?? []).some((t) => t.toLowerCase().includes(q)) ||
          (r.contentTags && r.contentTags.some((t) => t.toLowerCase().includes(q)))
      );
    }
    return pool;
  }, [selectedCategory, toolFilteredCatalog, searchQuery, kindFilter, phaseFilter, occasionFilter]);

  const totalPages = Math.ceil(filteredRituals.length / ITEMS_PER_PAGE);
  const paginatedRituals = useMemo(
    () => filteredRituals.slice(catalogPage * ITEMS_PER_PAGE, (catalogPage + 1) * ITEMS_PER_PAGE),
    [filteredRituals, catalogPage]
  );

  useEffect(() => { setCatalogPage(0); }, [selectedCategory, searchQuery, kindFilter, phaseFilter, occasionFilter]);

  // Ritual history — this month's count, active days, and what is done today.
  // Read after mount (localStorage) and again whenever a check-in closes, so a
  // ritual just finished shows as done without a reload. No streak: see
  // lib/practiceHistory for why the old one never counted, and
  // lib/activityHistory for why it is a monthly history now.
  const [ritualLog, setRitualLog] = useState<CompletionLike[]>([]);
  const refreshRitualLog = useCallback(() => {
    try { setRitualLog(getAllCompletions()); } catch { setRitualLog([]); }
  }, []);
  useEffect(() => { refreshRitualLog(); }, [refreshRitualLog]);
  const history = useMemo(() => ritualHistory(ritualLog, today), [ritualLog, today]);

  const dateStr = today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  const cardShadow = "var(--card-shadow)";

  // Context line: "TUESDAY · WAXING LIBRA MOON"
  const contextLine = useMemo(() => {
    const weekday = today.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
    // Compact moon label: "WAXING LIBRA MOON"
    const phaseWord = energy.moonPhase.label.split(" ")[0].toUpperCase(); // "Waxing" from "Waxing Gibbous"
    const moonSign = almanacMoonSign.toUpperCase();
    return `${weekday} · ${phaseWord} ${moonSign} MOON`;
  }, [today, energy.moonPhase.label, almanacMoonSign]);

  const ritualGreeting = useMemo(() => greetingFor(today), [today]);

  // Quick, no-tools rituals for the "For right now" shelf.
  const quickRituals = useMemo(
    () => toolFilteredCatalog.filter((r) => r.tier === 0 && r.id !== dailySuggestion.id).slice(0, 3),
    [toolFilteredCatalog, dailySuggestion.id],
  );

  // Calendar expanded state
  const [showCalendar, setShowCalendar] = useState(false);

  /**
   * Which screen is showing. Sub-screens open at the top, and going back
   * returns to the exact spot on the rituals page they were opened from.
   */
  const screen = openRitual ? `ritual:${openRitual.ritual.id}` : browsingCategory ? `category:${selectedCategory ?? "all"}` : "page";
  const openScreen = (open: () => void) => {
    if (screen === "page") pageScroll.current = scrollParent(mainRef.current)?.scrollTop ?? 0;
    open();
  };
  const closeScreen = useCallback(() => {
    if (openRitual) { setOpenRitual(null); return; }
    setBrowsingCategory(false);
    setSearchQuery("");
    // Otherwise the page's "All rituals" tile keeps counting the last
    // intention and that tile stays highlighted.
    setSelectedCategory(null);
  }, [openRitual]);
  useLayoutEffect(() => {
    const el = scrollParent(mainRef.current);
    if (!el) return;
    el.scrollTop = screen === "page" ? pageScroll.current : 0;
  }, [screen]);
  // The phone's Back closes the sub-screen instead of leaving rituals.
  useInPageBack(screen !== "page", screen, closeScreen);

  /**
   * The search box, the ritual list and its pager.
   *
   * Shared verbatim between the main page and the intention screen, so the
   * two can never drift into being two different browsers of the same
   * catalogue.
   */
  const ritualResults = (
    <>
          {/* Search bar */}
          <div className="mb-4">
            <div className="relative">
              <svg aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--foreground-faint)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rituals..."
                aria-label="Search rituals"
                /* text-base, not text-[13px]: below 16px iOS zooms the page in on focus
                   and leaves it zoomed. */
                className="w-full pl-10 pr-4 py-3 rounded-2xl text-base focus:outline-none transition-all"
                style={{
                  backgroundColor: "var(--background-card)",
                  border: "1px solid var(--border-card)",
                  color: "var(--foreground)",
                  boxShadow: cardShadow,
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center"
                  style={{ color: "var(--foreground-muted)" }}
                >
                  <svg aria-hidden="true" className="w-5 h-5 rounded-full p-0.5" style={{ backgroundColor: "var(--background-elevated)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Browse by kind, moon and occasion. Native selects: on a phone
              they open the system picker, which is easier than a long row
              of chips with thirteen kinds in it. */}
          <div className="mb-4 grid grid-cols-3 gap-2">
            {([
              { label: "Kind", value: kindFilter, set: (v: string) => setKindFilter(v as RitualKind | ""), all: "Any kind", options: RITUAL_KINDS.map((k) => [k.key, k.label] as const) },
              { label: "Moon", value: phaseFilter, set: setPhaseFilter, all: "Any moon", options: MOON_PHASE_OPTIONS.map((p) => [p.key, p.label] as const) },
              { label: "Occasion", value: occasionFilter, set: setOccasionFilter, all: "Any occasion", options: OCCASION_OPTIONS.map(([k, l]) => [k, l] as const) },
            ] as { label: string; value: string; set: (v: string) => void; all: string; options: (readonly [string, string])[] }[]).map((f) => (
              <label key={f.label} className="block min-w-0">
                <span className="sr-only">{f.label}</span>
                <select
                  value={f.value}
                  onChange={(e) => f.set(e.target.value)}
                  aria-label={f.label}
                  /* text-base, as with the search box: iOS zooms on anything smaller. */
                  className="w-full truncate rounded-2xl px-3 py-2.5 text-base focus:outline-none"
                  style={{
                    backgroundColor: f.value ? "color-mix(in srgb, var(--brass) 18%, var(--background-card))" : "var(--background-card)",
                    border: `1px solid ${f.value ? "var(--brass)" : "var(--border-card)"}`,
                    color: "var(--foreground)",
                    boxShadow: cardShadow,
                  }}
                >
                  <option value="">{f.all}</option>
                  {f.options.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          {/* Ritual list (paginated) */}
          <div className="space-y-2.5">
            {paginatedRituals.map((ritual) => (
              <div key={ritual.id} style={{ boxShadow: cardShadow }} className="rounded-2xl">
                <RitualDetailCard
                  ritual={ritual}
                  isExpanded={expandedCatalogRitual === ritual.id}
                  onToggle={() => setExpandedCatalogRitual(expandedCatalogRitual === ritual.id ? null : ritual.id)}
                  onComplete={handleRitualComplete}
                />
              </div>
            ))}

            {filteredRituals.length === 0 && (
              <div className="text-center py-10">
                <div className="text-[32px] mb-3 opacity-40">🔮</div>
                <p className="text-[14px] font-medium mb-1" style={{ color: "var(--foreground-muted)" }}>No rituals found</p>
                <p className="text-[12px]" style={{ color: "var(--foreground-faint)" }}>
                  {searchQuery ? `Nothing matches "${searchQuery}"` : "Try a different category"}
                </p>
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="mt-3 px-4 py-2 rounded-full text-[12px] font-medium" style={{ backgroundColor: "var(--terracotta-bg)", color: "var(--terracotta)" }}>
                    Clear search
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Pagination controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-5 px-1">
              <button
                onClick={() => setCatalogPage((p) => Math.max(0, p - 1))}
                disabled={catalogPage === 0}
                className="px-4 py-2.5 rounded-full text-[12px] font-medium transition-all"
                style={{
                  color: catalogPage === 0 ? "var(--foreground-ghost)" : "var(--foreground-secondary)",
                  backgroundColor: catalogPage === 0 ? "transparent" : "var(--background-card)",
                  boxShadow: catalogPage === 0 ? "none" : cardShadow,
                  cursor: catalogPage === 0 ? "not-allowed" : "pointer",
                }}
              >
                ← Prev
              </button>
              <span className="text-[11px] font-medium" style={{ color: "var(--foreground-faint)" }}>
                {catalogPage + 1} of {totalPages}
              </span>
              <button
                onClick={() => setCatalogPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={catalogPage >= totalPages - 1}
                className="px-4 py-2.5 rounded-full text-[12px] font-medium transition-all"
                style={{
                  color: catalogPage >= totalPages - 1 ? "var(--foreground-ghost)" : "var(--foreground-secondary)",
                  backgroundColor: catalogPage >= totalPages - 1 ? "transparent" : "var(--background-card)",
                  boxShadow: catalogPage >= totalPages - 1 ? "none" : cardShadow,
                  cursor: catalogPage >= totalPages - 1 ? "not-allowed" : "pointer",
                }}
              >
                Next →
              </button>
            </div>
          )}
    </>
  );

  /** Sheets and overlays, rendered on every screen of this page. */
  const modals = (
    <>
      {/* ═══ MODALS ═══ */}

      {/* Post-ritual completion check-in */}
      {showCheckin && (
        <RitualCompletionCheckin
          ritualId={showCheckin.ritualId}
          ritualTitle={showCheckin.ritualTitle}
          moonPhase={energy.moonPhase.phase}
          zodiacSeason={energy.zodiacSeason.sign}
          onClose={() => { setShowCheckin(null); refreshRitualLog(); }}
          onComplete={() => { setShowCheckin(null); refreshRitualLog(); }}
        />
      )}

      {/* Refresh mode — "Not Feeling This?" */}
      {showRefresh && (
        <RefreshModal
          onSelect={(ritual) => {
            // Open the pick on its own screen. It used to expand the ritual
            // in place, which only worked for the few rituals already on the
            // visible page — for anything else the sheet closed on nothing.
            setShowRefresh(false);
            openScreen(() => setOpenRitual({ ritual }));
          }}
          onClose={() => setShowRefresh(false)}
        />
      )}

      {/* The ritual wizard — builds a custom ritual from your chart and tonight's sky. */}
      {showWizard && (
        /*
          The wizard calls itself role="dialog" aria-modal but lays itself out
          as a flow element — it was written to BE a page, and nothing ever
          rendered it. Dropped in as-is it appeared below the whole rituals
          page, so "Create your own" looked like it had done nothing. The
          overlay is here rather than inside the component so the wizard stays
          usable as a full screen if it ever gets a route of its own.
        */
        <div
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto overscroll-contain"
          style={{ background: "var(--background)" }}
        >
          <RitualWizard
            onClose={() => setShowWizard(false)}
            onSave={(ritual) => {
              setShowWizard(false);
              refreshCustom();
              toast.success(`“${ritual.title}” saved to My rituals.`);
            }}
          />
        </div>
      )}

      {/* Customize ritual tools popup */}
      {showCustomize && (
        <RitualToolsPopup myTools={myTools} onChange={updateTools} onClose={() => setShowCustomize(false)} />
      )}

      {/* Moon event detail screen (full/new moon days) */}
      {showMoonEvent && (
        <MoonEventScreen
          onClose={() => setShowMoonEvent(false)}
        />
      )}
    </>
  );

  /**
   * The intention screen.
   *
   * Everything the tiles used to filter, on a screen of its own, with the
   * intention named at the top and a way back. Rendered instead of the page
   * rather than over it, so the browser's own Back has nothing to undo and
   * the bottom navigation stays exactly where it was.
   */
  /**
   * One ritual on a screen of its own — a pick from "Suggest another", or one
   * of My rituals. Opens at the top; Back returns to where you were.
   */
  if (openRitual) {
    const { ritual, customId } = openRitual;
    return (
      <DoneTodayContext.Provider value={history.doneToday}>
      <main ref={mainRef} className="flex-1 flex flex-col max-w-lg lg:max-w-2xl mx-auto w-full pb-6 px-5 lg:pt-6">
        <div className="flex items-center gap-3 pt-4 pb-3">
          <button
            onClick={closeScreen}
            aria-label="Back to rituals"
            className="shrink-0 flex items-center justify-center rounded-full"
            style={{ width: 36, height: 36, background: "var(--background-card)", border: "0.5px solid var(--border-card)", color: "var(--foreground-secondary)" }}
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <p className="text-[11px] uppercase tracking-[0.15em] font-bold" style={{ color: "var(--terracotta)" }}>
            {customId ? "My rituals" : "Rituals"}
          </p>
        </div>
        <div className="rounded-2xl overflow-hidden" style={{ boxShadow: cardShadow }}>
          <RitualDetailCard
            ritual={ritual}
            isExpanded={true}
            onToggle={closeScreen}
            onComplete={handleRitualComplete}
            variant="featured"
          />
        </div>
        {customId && (
          <button
            onClick={() => {
              if (!confirm("Delete this ritual? This can't be undone.")) return;
              deleteCustomRitual(customId);
              refreshCustom();
              closeScreen();
              toast.success("Ritual deleted.");
            }}
            className="mt-4 self-center px-4 py-2.5 rounded-full text-[12.5px] font-medium"
            style={{ color: "var(--foreground-muted)", border: "0.5px solid var(--border-card)" }}
          >
            Delete this ritual
          </button>
        )}
        {modals}
      </main>
      </DoneTodayContext.Provider>
    );
  }

  if (browsingCategory) {
    const meta = RITUAL_CATEGORIES.find((c) => c.key === selectedCategory);
    const label = meta?.label ?? "All rituals";
    const accent = INTENTION_ACCENTS[selectedCategory ?? "all"];
    const lockedHere = selectedCategory ? lockedRituals.filter((r) => r.category === selectedCategory).length : lockedRituals.length;
    return (
      <DoneTodayContext.Provider value={history.doneToday}>
      <main ref={mainRef} className="flex-1 flex flex-col max-w-lg lg:max-w-2xl mx-auto w-full pb-6 px-5 lg:pt-6">
        <div className="flex items-center gap-3 pt-4 pb-3">
          <button
            onClick={closeScreen}
            aria-label="Back to rituals"
            className="shrink-0 flex items-center justify-center rounded-full"
            style={{ width: 36, height: 36, background: "var(--background-card)", border: "0.5px solid var(--border-card)", color: "var(--foreground-secondary)" }}
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <span className="shrink-0 w-10 h-10 rounded-[12px] flex items-center justify-center"
                style={{ background: `linear-gradient(150deg, color-mix(in srgb, ${accent} 90%, #110D0B), color-mix(in srgb, ${accent} 66%, #1A1612))`, border: `0.5px solid color-mix(in srgb, ${accent} 55%, transparent)` }}>
            {selectedCategory === null
              ? <span style={{ color: TILE_CREAM, fontSize: 17 }}>{"\u2726\uFE0E"}</span>
              : <RitualIcon name={selectedCategory} size={21} />}
          </span>
          <div className="min-w-0">
            <h1 className="truncate" style={{ fontFamily: "var(--font-serif)", fontSize: 22, fontWeight: 500, color: "var(--foreground)" }}>{label}</h1>
            <p className="text-[12px]" style={{ color: "var(--foreground-muted)" }}>
              {filteredRituals.length} {filteredRituals.length === 1 ? "ritual" : "rituals"}
            </p>
          </div>
        </div>
        {lockedHere > 0 && !searchQuery && (
          <ToolsUnlockNote count={lockedHere} where={meta?.label} onChoose={() => setShowCustomize(true)} onAll={turnOnAllTools} />
        )}
        {ritualResults}
        {modals}
      </main>
      </DoneTodayContext.Provider>
    );
  }

  return (
    <DoneTodayContext.Provider value={history.doneToday}>
    <main ref={mainRef} className="flex-1 flex flex-col max-w-lg lg:max-w-2xl mx-auto w-full pb-6 px-5 lg:pt-6">

      {/* ═══ GREETING HEADER ═══ */}
      <div className="relative pt-5 pb-4">
        <div className="absolute right-0 flex items-center gap-2" style={{ top: 20 }}>
          <button
            onClick={() => document.getElementById("saved-shelf")?.scrollIntoView({ behavior: "smooth", block: "start" })}
            aria-label={`Saved rituals: ${savedRituals.length}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors"
            style={{ border: "0.5px solid var(--border-card)", background: "var(--background-card)" }}
          >
            <BookmarkIcon filled={savedRituals.length > 0} />
            <span className="text-[11px] font-bold" style={{ color: "var(--foreground-secondary)" }}>{savedRituals.length}</span>
          </button>
          <button
            onClick={() => setShowCustomize(true)}
            className="text-[11px] font-medium px-3 py-1.5 rounded-full transition-colors"
            style={{ color: "var(--foreground-faint)", border: "0.5px solid var(--border-card)", background: "var(--background-card)" }}
          >
            Customize
          </button>
        </div>
        {/*
          The greeting sat at lineHeight 1 with a 2px gap under it, so the
          script font's descenders ran straight into the cap-height of SEEKER
          below — two display faces colliding, which is most of why the top of
          this page was hard to read. It gets its own line now, and the
          sentence under the title moves off --foreground-muted, which at
          13.5px on this background was the faintest text on the screen.
        */}
        <p style={{ fontFamily: "var(--font-script)", fontSize: 30, lineHeight: 1.25, color: "var(--brass)", margin: "0 0 4px" }}>
          {ritualGreeting},
        </p>
        <h1 style={{ fontFamily: "var(--font-heading)", fontSize: 40, fontWeight: 400, letterSpacing: "0.04em", lineHeight: 1.05, margin: "0 0 10px", color: "var(--foreground)" }}>
          {firstName ?? "Seeker"} <span style={{ fontFamily: "var(--font-script)", fontSize: 24, color: "var(--brass)" }}>☾</span>
        </h1>
        <p className="text-[14.5px] leading-[1.55]" style={{ color: "var(--foreground-secondary)" }}>
          Small rituals for whatever you&rsquo;re calling in — matched to tonight&rsquo;s moon.
        </p>
      </div>

      {/* The moon-practice question, moved here from onboarding. Shows once. */}
      <MoonPracticePrompt />

      {/* ═══ ACTIVE RITUAL (pinned multi-day practice — shown above today's ritual when active) ═══ */}
      {activeRitual && (() => {
        const ritual = findRitual(activeRitual.id);
        if (!ritual) return null;
        return (
          <>
            <div className="rounded-2xl p-5 mb-4" style={{
              backgroundColor: "var(--background-card)",
              border: "2px solid var(--terracotta)",
              boxShadow: cardShadow,
            }}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: "var(--icon-thumb-love)" }}>
                  <RitualIcon name={ritual.element} id={ritual.id} size={28} artSize={40} />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] uppercase tracking-[0.15em] font-bold" style={{ color: "var(--terracotta)" }}>
                    Your Active Practice — Day {activeRitual.dayNumber}
                  </p>
                  <h2 className="text-[18px] font-bold" style={{ fontFamily: "var(--font-serif)", color: "var(--foreground)" }}>
                    {ritual.title}
                  </h2>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setExpandedRitual(expandedRitual === ritual.id ? null : ritual.id)}
                  className="flex-1 py-3 rounded-xl text-[14px] font-semibold transition-all active:scale-[0.98]"
                  style={{ backgroundColor: "var(--btn-primary-bg)", color: "var(--btn-primary-text)" }}
                >
                  Continue today
                </button>
                <button
                  onClick={clearActiveRitual}
                  className="px-4 py-3 rounded-xl text-[13px] font-medium transition-colors"
                  style={{ color: "var(--foreground-muted)", border: "1px solid var(--border-card)" }}
                >
                  Done
                </button>
              </div>
            </div>
            {expandedRitual === activeRitual.id && (
              <div className="mb-4 -mt-1 rounded-2xl overflow-hidden" style={{ boxShadow: cardShadow }}>
                <RitualDetailCard
                  ritual={ritual}
                  isExpanded={true}
                  onToggle={() => setExpandedRitual(null)}
                  onComplete={handleRitualComplete}
                  variant="featured"
                />
              </div>
            )}
          </>
        );
      })()}

      {/* ═══ TODAY HERO CARD (moon + tonight's ritual) ═══ */}
      <div
        className="relative overflow-hidden mb-3"
        style={{ height: 344, borderRadius: 26, background: "linear-gradient(178deg,#2E3B5E 0%,#1E2740 62%,#141A2A 100%)", border: "0.5px solid rgba(201,169,97,0.18)", boxShadow: "0 16px 38px rgba(0,0,0,0.4)" }}
      >
        {/* starfield + glow */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          {RITUAL_HERO_STARS.map(([x, y, s, o], i) => (
            <span key={i} className="absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, background: "#e8dfc4", opacity: o }} />
          ))}
        </div>
        <div aria-hidden="true" className="absolute pointer-events-none" style={{ top: 22, left: "50%", transform: "translateX(-50%)", width: 172, height: 172, borderRadius: "50%", background: "radial-gradient(circle, rgba(232,223,196,0.22), transparent 66%)" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={getMoonPhaseImage(energy.moonPhase.phase)} alt={energy.moonPhase.label} style={{ position: "absolute", top: 28, left: "50%", transform: "translateX(-50%)", width: 92, height: 92, objectFit: "contain", filter: "drop-shadow(0 6px 18px rgba(0,0,0,0.5))" }} />
        <button
          onClick={() => toggleSaved(dailySuggestion.id)}
          aria-label={savedRituals.includes(dailySuggestion.id) ? "Remove ritual from saved" : "Save ritual for later"}
          className="active:scale-95 transition-transform"
          style={{ position: "absolute", top: 16, right: 16, zIndex: 3, width: 38, height: 38, borderRadius: "50%", border: "none", cursor: "pointer", background: "rgba(17,13,11,0.4)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          <HeartIcon filled={savedRituals.includes(dailySuggestion.id)} />
        </button>

        <div className="absolute left-0 right-0 bottom-0" style={{ padding: "22px 24px 24px", background: "linear-gradient(180deg,transparent 0%,rgba(23,19,15,0.5) 32%,rgba(23,19,15,0.92) 100%)" }}>
          <p className="text-[9.5px] uppercase font-bold mb-2" style={{ letterSpacing: "0.2em", color: "#e0c488" }}>{contextLine}</p>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 30, fontWeight: 500, lineHeight: 1.05, letterSpacing: "-0.01em", margin: "0 0 6px", color: "#f6efdc" }}>
            {dailySuggestion.title}
          </h2>
          <p style={{ fontFamily: "var(--font-ui)", fontStyle: "italic", fontSize: 14.5, lineHeight: 1.45, color: "#cbbf9e", margin: "0 0 16px" }}>
            {dailySuggestion.description.split(".")[0]}.
          </p>
          <button
            onClick={() => setExpandedRitual(expandedRitual === dailySuggestion.id ? null : dailySuggestion.id)}
            className="w-full active:scale-[0.98] transition-transform"
            style={{ padding: 15, borderRadius: 99, border: "none", cursor: "pointer", background: "#e0c488", color: "#1D1813", fontSize: 13, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase" }}
          >
            Begin tonight&rsquo;s ritual
          </button>
        </div>
      </div>
      {/*
        Two ways past tonight's suggestion.

        This was a single line of --foreground-faint text reading "Something
        else", which says neither what it does nor that it is a button. And
        the ritual wizard — the thing that builds you one of your own — was
        reachable from nowhere in the app at all: the component existed and
        nothing rendered it.
      */}
      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={() => setShowRefresh(true)}
          className="flex-1 py-3 rounded-full text-[13.5px] font-medium transition-colors"
          style={{ color: "var(--foreground-secondary)", border: "0.5px solid var(--border-card)", background: "var(--background-card)" }}
        >
          Suggest another
        </button>
        <button
          onClick={() => setShowWizard(true)}
          className="flex-1 py-3 rounded-full text-[13.5px] font-semibold transition-colors"
          style={{ color: "var(--btn-primary-text)", background: "var(--brass)" }}
        >
          Create your own
        </button>
      </div>

      {/* Expanded today's ritual detail */}
      {expandedRitual === dailySuggestion.id && (
        <div className="mb-4 -mt-3 rounded-2xl overflow-hidden" style={{ boxShadow: cardShadow }}>
          <RitualDetailCard
            ritual={dailySuggestion}
            isExpanded={true}
            onToggle={() => setExpandedRitual(null)}
            onComplete={handleRitualComplete}
            variant="featured"
          />
        </div>
      )}

      {/* ═══ SAVED FOR LATER (hearted rituals shelf) ═══ */}
      {savedRitualObjects.length > 0 && (
        <div id="saved-shelf" className="mb-8" style={{ scrollMarginTop: 16 }}>
          <div className="flex items-baseline justify-between">
            <h3 className="flex items-center gap-2" style={{ fontFamily: "var(--font-serif)", fontSize: 20, fontWeight: 500, color: "var(--foreground)", margin: 0 }}>
              <BookmarkIcon filled={true} />
              Saved for later
            </h3>
            <span className="text-[11.5px]" style={{ color: "var(--foreground-faint)" }}>
              {savedRitualObjects.length} saved
            </span>
          </div>
          <p className="text-[12.5px] mb-3.5 mt-0.5" style={{ color: "var(--foreground-muted)" }}>Pick up a ritual you set aside.</p>
          <div className="flex gap-3 overflow-x-auto -mx-5 px-5 pb-1.5">
            {savedRitualObjects.map((r) => {
              const cat = RITUAL_CATEGORIES.find((c) => c.key === r.category);
              const accent = INTENTION_ACCENTS[r.category] || INTENTION_ACCENTS.all;
              return (
                <button
                  key={r.id}
                  onClick={() => setExpandedSaved(expandedSaved === r.id ? null : r.id)}
                  className="relative shrink-0 text-left active:scale-[0.98] transition-transform"
                  style={{ width: 158, padding: 14, borderRadius: 16, background: "var(--background-card)", border: "0.5px solid var(--border-card)", boxShadow: cardShadow }}
                >
                  <span
                    role="button"
                    aria-label="Remove from saved"
                    onClick={(e) => { e.stopPropagation(); toggleSaved(r.id); if (expandedSaved === r.id) setExpandedSaved(null); }}
                    className="absolute flex items-center justify-center"
                    style={{ top: 8, right: 8, padding: 6, cursor: "pointer" }}
                  >
                    <HeartIcon filled={true} color={accent} size={15} />
                  </span>
                  <span
                    className="inline-flex items-center justify-center"
                    style={{ width: 38, height: 38, borderRadius: 11, background: `color-mix(in srgb, ${accent} 18%, transparent)`, border: `0.5px solid color-mix(in srgb, ${accent} 30%, transparent)` }}
                  >
                    <RitualIcon name={r.category} size={20} />
                  </span>
                  <span className="block" style={{ fontFamily: "var(--font-ui)", fontSize: 15, fontWeight: 500, lineHeight: 1.15, color: "var(--foreground)", marginTop: 11 }}>
                    {r.title}
                  </span>
                  <span className="block text-[11px]" style={{ color: "var(--foreground-muted)", marginTop: 4 }}>
                    {cat?.label || r.category} · {r.duration || "5 min"}
                  </span>
                </button>
              );
            })}
          </div>
          {expandedSaved && (() => {
            const r = savedRitualObjects.find((s) => s.id === expandedSaved);
            if (!r) return null;
            return (
              <div className="mt-2 rounded-2xl overflow-hidden" style={{ boxShadow: cardShadow }}>
                <RitualDetailCard ritual={r} isExpanded={true} onToggle={() => setExpandedSaved(null)} onComplete={handleRitualComplete} variant="featured" />
              </div>
            );
          })()}
        </div>
      )}

      {/* ═══ MY RITUALS (built with "Create your own") ═══ */}
      {customRituals.length > 0 && (
        <div id="my-rituals" className="mb-8" style={{ scrollMarginTop: 16 }}>
          <div className="flex items-baseline justify-between">
            <h3 style={{ fontFamily: "var(--font-serif)", fontSize: 20, fontWeight: 500, color: "var(--foreground)", margin: 0 }}>
              My rituals
            </h3>
            <span className="text-[11.5px]" style={{ color: "var(--foreground-faint)" }}>
              {customRituals.length} saved
            </span>
          </div>
          <p className="text-[12.5px] mb-3.5 mt-0.5" style={{ color: "var(--foreground-muted)" }}>The ones you built with Create your own.</p>
          <div className="flex flex-col gap-2.5">
            {customRituals.map((r) => {
              const card = customRitualToCard(r);
              const made = r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : null;
              return (
                <button
                  key={r.id}
                  onClick={() => openScreen(() => setOpenRitual({ ritual: card, customId: r.id }))}
                  className="w-full text-left flex items-center gap-3 px-4 py-3.5 active:scale-[0.99] transition-transform"
                  style={{ borderRadius: 16, background: "var(--background-card)", border: "0.5px solid var(--border-card)", boxShadow: cardShadow }}
                >
                  <span className="shrink-0 w-9 h-9 rounded-[11px] flex items-center justify-center" style={{ background: "color-mix(in srgb, var(--brass) 16%, transparent)", color: "var(--brass)", fontSize: 16 }}>
                    {"\u2736\uFE0E"}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block truncate" style={{ fontFamily: "var(--font-ui)", fontSize: 15, fontWeight: 500, color: "var(--foreground)" }}>{card.title}</span>
                    <span className="block text-[11.5px] mt-0.5" style={{ color: "var(--foreground-muted)" }}>
                      {[card.duration, made && `Made ${made}`].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span aria-hidden="true" className="shrink-0 text-[20px]" style={{ color: "var(--foreground-faint)" }}>›</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ FOR RIGHT NOW (quick rituals) ═══ */}
      {quickRituals.length > 0 && (
        <div className="mb-8">
          <h3 style={{ fontFamily: "var(--font-serif)", fontSize: 20, fontWeight: 500, color: "var(--foreground)", margin: 0 }}>For right now</h3>
          <p className="text-[12.5px] mb-3.5 mt-0.5" style={{ color: "var(--foreground-muted)" }}>The fastest way back to yourself.</p>
          <div className="flex flex-col gap-3">
            {quickRituals.map((r) => (
              <div key={r.id}>
                <button
                  onClick={() => setExpandedQuick(expandedQuick === r.id ? null : r.id)}
                  className="w-full text-left flex items-stretch overflow-hidden active:scale-[0.99] transition-transform"
                  style={{ borderRadius: 18, background: "var(--background-card)", border: "0.5px solid var(--border-card)", minHeight: 84, boxShadow: cardShadow }}
                >
                  <span className="shrink-0 flex flex-col items-center justify-center gap-1.5" style={{ width: 74, background: "color-mix(in srgb, var(--terracotta) 8%, transparent)" }}>
                    <RitualIcon name={r.element} id={r.id} size={26} artSize={54} />
                    <span className="text-[10px] font-bold tracking-[0.02em]" style={{ color: "var(--terracotta)" }}>{r.duration || "5 min"}</span>
                  </span>
                  <span className="flex-1 min-w-0 px-4 py-3.5 flex flex-col justify-center">
                    <span className="block" style={{ fontFamily: "var(--font-heading)", fontSize: 17, lineHeight: 1.15, color: "var(--foreground)" }}>{r.title}</span>
                    <span className="block text-[12.5px] mt-0.5" style={{ lineHeight: 1.4, color: "var(--foreground-muted)" }}>{r.description.split(".")[0]}.</span>
                  </span>
                  <span className="self-center text-[20px] px-4 shrink-0" style={{ color: "var(--foreground-faint)", transform: expandedQuick === r.id ? "rotate(90deg)" : "none", transition: "transform .2s" }}>›</span>
                </button>
                {expandedQuick === r.id && (
                  <div className="mt-2 rounded-2xl overflow-hidden" style={{ boxShadow: cardShadow }}>
                    <RitualDetailCard ritual={r} isExpanded={true} onToggle={() => setExpandedQuick(null)} onComplete={handleRitualComplete} variant="featured" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ DAY ROW ═══ */}
      <div className="flex items-center justify-between mb-5 pt-2" style={{ borderTop: "1px solid var(--border)" }}>
        <span className="text-[14px] font-medium" style={{ color: "var(--foreground-muted)" }}>
          {history.thisMonth > 0
            ? `${history.thisMonth} ${history.thisMonth === 1 ? "ritual" : "rituals"} this month`
            : `No rituals logged yet in ${today.toLocaleDateString("en-US", { month: "long" })}`}
        </span>
      </div>

      {/* ═══ TWO SIDE-BY-SIDE CARDS: Moon + Calendar ═══ */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {/* Tonight's Moon (compact) */}
        <button
          onClick={() => {
            const phase = energy.moonPhase.phase;
            if (phase === "full" || phase === "new") {
              setShowMoonEvent(true);
            } else if (moonRitual) {
              setExpandedRitual(expandedRitual === moonRitual.id ? null : moonRitual.id);
            }
          }}
          className="rounded-2xl p-4 text-left relative overflow-hidden active:scale-[0.97] transition-all"
          style={{ backgroundColor: "var(--moon-card-bg)", border: "1px solid var(--border-card)", boxShadow: cardShadow }}
        >
          <div className="absolute top-3 right-3">
            <Image src={getMoonPhaseImage(energy.moonPhase.phase)} alt={energy.moonPhase.label} width={40} height={40} className="object-contain opacity-80" />
          </div>
          <p className="text-[10px] uppercase tracking-[0.12em] font-bold mb-1.5 pr-10" style={{ color: "var(--foreground-secondary)" }}>
            Tonight&apos;s Moon
          </p>
          <h2 className="text-[17px] font-bold leading-tight mb-1" style={{ fontFamily: "var(--font-serif)", color: "var(--foreground)" }}>
            {energy.moonPhase.label}
          </h2>
          <p className="text-[11px] leading-snug" style={{ color: "var(--foreground-muted)" }}>
            {energy.moonPhase.energy.split(".")[0]}.
          </p>
        </button>

        {/* Ritual Calendar card */}
        <button
          onClick={() => setShowCalendar(!showCalendar)}
          className="rounded-2xl p-4 text-left active:scale-[0.97] transition-all"
          style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)", boxShadow: cardShadow }}
        >
          <p className="text-[10px] uppercase tracking-[0.12em] font-bold mb-2" style={{ color: "var(--terracotta)" }}>
            Ritual Calendar
          </p>
          <div className="flex items-baseline gap-1 mb-1.5">
            <span className="text-[32px] font-bold leading-none" style={{ fontFamily: "var(--font-serif-lib)", color: "var(--foreground)" }}>
              {today.getDate()}
            </span>
            <span className="text-[15px] font-medium" style={{ color: "var(--foreground-muted)" }}>
              {today.toLocaleDateString("en-US", { month: "short" })}
            </span>
          </div>
          <ActivityCalendar
            active={history.activeDays}
            now={today}
            color="var(--terracotta)"
            dot={6}
            gap={3}
            label={`Rituals on ${history.daysThisMonth} ${history.daysThisMonth === 1 ? "day" : "days"} this month`}
          />
          <p className="text-[11px] font-medium mt-1.5" style={{ color: "var(--foreground-muted)" }}>
            {history.daysThisMonth} {history.daysThisMonth === 1 ? "day" : "days"} this month
          </p>
        </button>
      </div>

      {/* Expanded moon ritual */}
      {moonRitual && expandedRitual === moonRitual.id && (
        <div className="mb-4 -mt-2 rounded-2xl overflow-hidden" style={{ boxShadow: cardShadow }}>
          <RitualDetailCard
            ritual={moonRitual}
            isExpanded={true}
            onToggle={() => setExpandedRitual(null)}
            onComplete={handleRitualComplete}
            variant="default"
          />
        </div>
      )}

      {/* Event calendar (expands from Browse all) */}
      {showCalendar && (
        <EventCalendar
          events={events}
          todayDate={today}
          onSelectEvent={setSelectedEvent}
          selectedEvent={selectedEvent}
          cardShadow={cardShadow}
        />
      )}

      {/* ═══ TODAY'S ALMANAC ═══ */}
      <Link href="/almanac" className="block rounded-2xl p-4 mb-4 overflow-hidden active:scale-[0.98] transition-all" style={{ backgroundColor: "var(--sage-bg)", border: "1px solid var(--border-card)", boxShadow: cardShadow }}>
        <div className="flex items-center justify-between mb-2">
          <p className="text-[11px] uppercase tracking-[0.12em] font-bold" style={{ color: "var(--tag-green-text)" }}>
            🌾 Today&apos;s Almanac
          </p>
          <span className="text-[11px] font-semibold" style={{ color: "var(--sage-strong)" }}>
            View full →
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          {almanacGoodFor.activities.slice(0, 2).map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-[12px] font-semibold" style={{ color: "var(--sage)" }}>✓</span>
              <span className="text-[12px]" style={{ color: "var(--foreground-secondary)" }}>
                {item.icon} {item.activity}
              </span>
            </div>
          ))}
        </div>
      </Link>
      {/* ═══ WHAT ARE YOU CALLING IN? (intention tiles) ═══ */}
      <div className="mb-5">
        <div className="flex items-baseline justify-between mb-0.5">
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 20, fontWeight: 500, color: "var(--foreground)" }}>
            What are you calling in?
          </h2>
          <span className="text-[11.5px]" style={{ color: "var(--foreground-faint)" }}>{RITUAL_CATEGORIES.length} intentions</span>
        </div>
        <p className="text-[12.5px] mb-4" style={{ color: "var(--foreground-muted)" }}>Browse the library by intention.</p>
        {lockedRituals.length > 0 && (
          <ToolsUnlockNote count={lockedRituals.length} onChoose={() => setShowCustomize(true)} onAll={turnOnAllTools} />
        )}

        <div className="grid grid-cols-2 gap-2.5 mb-4">
          {([{ key: null as string | null, label: "All rituals" }, ...RITUAL_CATEGORIES.map((c) => ({ key: c.key as string | null, label: c.label }))]).map((cat) => {
            const active = selectedCategory === cat.key;
            const count = cat.key === null ? filteredRituals.length : toolFilteredCatalog.filter((r) => r.category === cat.key).length;
            // Accent-on-dark tile treatment from the design — fixed cream text
            // on a per-category gradient panel, same in both themes (like the
            // plum hero card).
            const accent = INTENTION_ACCENTS[cat.key ?? "all"];
            return (
              <button
                key={cat.key ?? "all"}
                onClick={() => openScreen(() => {
                  setSelectedCategory(cat.key as RitualCategory | null);
                  setSearchQuery("");
                  setBrowsingCategory(true);
                })}
                className="flex items-center gap-3 px-3.5 py-3.5 rounded-[16px] text-left transition-all"
                style={{
                  background: `linear-gradient(150deg, color-mix(in srgb, ${accent} 90%, #110D0B), color-mix(in srgb, ${accent} 66%, #1A1612))`,
                  border: `0.5px solid ${active ? TILE_CREAM : `color-mix(in srgb, ${accent} 55%, transparent)`}`,
                  boxShadow: active
                    ? `0 7px 18px color-mix(in srgb, ${accent} 26%, transparent), inset 0 0 0 1px rgba(246,239,220,0.55)`
                    : `0 7px 18px color-mix(in srgb, ${accent} 26%, transparent)`,
                }}
              >
                <span className="shrink-0 w-9 h-9 rounded-[11px] flex items-center justify-center" style={{ background: "rgba(255,255,255,0.16)", border: "0.5px solid rgba(255,255,255,0.14)" }}>
                  {cat.key === null ? <span style={{ color: TILE_CREAM, fontSize: 16 }}>{"\u2726\uFE0E"}</span> : <RitualIcon name={cat.key} size={20} />}
                </span>
                <span className="min-w-0">
                  <span className="block" style={{ fontFamily: "var(--font-ui)", fontSize: 15, fontWeight: 500, lineHeight: 1.1, color: TILE_CREAM }}>{cat.label}</span>
                  <span className="block text-[10.5px] mt-0.5" style={{ letterSpacing: "0.03em", color: "rgba(246,239,220,0.72)" }}>{count} {count === 1 ? "ritual" : "rituals"}</span>
                </span>
              </button>
            );
          })}
        </div>

        {ritualResults}
      </div>

      {modals}
    </main>
    </DoneTodayContext.Provider>
  );
}
