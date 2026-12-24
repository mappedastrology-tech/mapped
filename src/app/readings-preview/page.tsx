"use client";
/**
 * PREVIEW ONLY — remove before the saved-readings build goes live.
 *
 * The real Readings components with sample readings, for pictures of the
 * screens: a deploy preview can't sign in, so the real Tarot tab can't be
 * photographed there. Nothing here is saved to the device or an account. It
 * renders only on a deploy preview or localhost.
 *
 *   /readings-preview            phone
 *   /readings-preview?desktop=1  desktop
 *   &tz=America/Chicago          place sky dates as a phone in that zone would
 */
import { useEffect, useMemo, useState } from "react";
import ReadingsHub from "@/components/tarot/ReadingsHub";
import PullBanner from "@/components/tarot/PullBanner";
import SavedPanel from "@/components/tarot/SavedPanel";
import WebShell, { useWebTheme } from "@/components/web/WebShell";
import { APP_SKY } from "@/components/tarot/skySource";
import type { SkySource } from "@/lib/tarotSpecialDays";
import type { JournalReading } from "@/lib/tarotJournal";

const TODAY = new Date(2026, 11, 23, 12);

function at(day: number, hour = 9): string { return new Date(2026, 11, day, hour).toISOString(); }

const C = (name: string, position?: string, reversed = false) => ({ name, ...(position ? { position } : {}), reversed });

const DAILY: [number, string, string][] = [
  [1, "classic-tarot", "The Empress"], [2, "city", "Chicago"], [3, "ordinary-dogs", "Whippet"], [5, "classic-tarot", "Two of Cups"],
  [6, "aesthetics", "Japandi"], [7, "bird", "American Robin"], [8, "classic-tarot", "The Hermit"], [9, "classic-tarot", "Three of Pentacles"],
  [10, "stitched-animal", "Fox"], [11, "classic-tarot", "Eight of Pentacles"], [12, "city", "New Orleans"], [14, "classic-tarot", "The Sun"],
  [15, "ordinary-dogs", "Dalmatian"], [16, "classic-tarot", "Nine of Cups"], [17, "classic-tarot", "The Star"], [18, "aesthetics", "Cottagecore"],
  [19, "bird", "Northern Cardinal"], [20, "city", "Toronto"], [21, "classic-tarot", "Ace of Swords"], [22, "classic-tarot", "Six of Wands"],
  [23, "stitched-animal", "Swan"],
];

function demoReadings(): JournalReading[] {
  const out: JournalReading[] = DAILY.map(([d, deck, name]) => ({
    id: `d${d}`, date: at(d, 8), deck, spreadName: "Daily Pull", kind: "daily", cards: [C(name, "Today")],
  }));
  out.push(
    { id: "m12", date: at(1, 9), deck: "classic-tarot", spreadName: "Your December pull", kind: "monthly", question: "What does December hold?",
      cards: [C("Wheel of Fortune", "The month ahead"), C("Three of Cups", "Where to put your energy"), C("Two of Swords", "What to watch for")], tags: ["family"] },
    { id: "launch", date: at(22, 14), deck: "classic-tarot", spreadName: "Past · Present · Future", name: "Launch check-in", question: "What do I need to know about the launch?",
      cards: [C("Six of Wands", "Past"), C("The Hermit", "Present"), C("Ace of Cups", "Future")], tags: ["launch", "work"], mood: "Hopeful",
      note: "The Hermit again. Taking the weekend off before launch week." },
    { id: "sol", date: at(21, 19), deck: "classic-tarot", spreadName: "Winter solstice pull", kind: "solstice", question: "What does this winter ask of me?",
      cards: [C("The Star", "The season ahead"), C("The Hermit", "What to tend"), C("Four of Cups", "What to rest", true)], tags: ["family"], mood: "Calm" },
    { id: "nm", date: at(9, 20), deck: "classic-tarot", spreadName: "New moon pull", kind: "new-moon",
      cards: [C("Ace of Pentacles", "What to start"), C("Page of Wands", "What will help it grow"), C("Five of Swords", "What to watch for", true)], tags: ["home"] },
    { id: "home1", date: at(9, 12), deck: "aesthetics", spreadName: "Home Oracle — Three Card", name: "Kitchen plans", cards: [C("Japandi"), C("Grandmillennial"), C("Cottagecore")], tags: ["home"] },
    { id: "love1", date: at(18, 21), deck: "classic-tarot", spreadName: "Relationship", cards: [C("Two of Cups", "You"), C("Knight of Cups", "Them", true)], tags: ["love"], mood: "Curious" },
    { id: "own1", date: at(22, 20), deck: "classic-tarot", spreadName: "Own deck reading", kind: "own-deck", source: "own-deck",
      cards: [C("Queen of Wands", "Me"), C("Ten of Pentacles", "The house")], tags: ["home"], note: "Pulled with my grandmother's deck." },
    { id: "w2", date: at(22, 9), deck: "classic-tarot", spreadName: "Past · Present · Future", name: "Team planning", cards: [C("Three of Pentacles"), C("Two of Wands"), C("The Chariot")], tags: ["work"] },
  );
  return out;
}

/** Shifts sky instants so this browser's calendar shows them as a phone in `tz` would. */
function shiftedSky(tz: string | null): SkySource {
  if (!tz) return APP_SKY;
  const shift = (d: Date) => {
    const there = new Date(d.toLocaleString("en-US", { timeZone: tz }));
    const here = new Date(d.toLocaleString("en-US"));
    return new Date(d.getTime() + (there.getTime() - here.getTime()));
  };
  return {
    moons: (k, y) => APP_SKY.moons(k, y).map(shift),
    seasons: (y) => { const s = APP_SKY.seasons(y); return { springEquinox: shift(s.springEquinox), summerSolstice: shift(s.summerSolstice), autumnEquinox: shift(s.autumnEquinox), winterSolstice: shift(s.winterSolstice) }; },
    eclipses: (a, b) => APP_SKY.eclipses(a, b).map((e) => ({ ...e, at: shift(e.at) })),
  };
}

export default function ReadingsPreview() {
  const [allowed, setAllowed] = useState(false);
  const [params, setParams] = useState<URLSearchParams | null>(null);
  useEffect(() => {
    const h = window.location.hostname;
    setAllowed(h.startsWith("deploy-preview-") || h === "localhost" || h === "127.0.0.1");
    setParams(new URLSearchParams(window.location.search));
  }, []);
  const demo = useMemo(() => demoReadings(), []);
  const sky = useMemo(() => shiftedSky(params?.get("tz") ?? null), [params]);
  const { theme, toggle } = useWebTheme();
  if (!allowed || !params) return null;
  const birthday = { month: 11, day: 12 };

  if (params.get("desktop")) {
    return (
      <WebShell current="tarot" theme={theme} onToggleTheme={toggle} footerTagline="The cards are a mirror, not a map.">
        <div style={{ maxWidth: 1240, margin: "0 auto", padding: "40px 32px 20px" }}>
          <div style={{ textAlign: "center", maxWidth: 640, margin: "0 auto 26px" }}>
            <p style={{ fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 25, color: "var(--brass)", margin: "0 0 4px" }}>draw your day</p>
            <h1 style={{ fontFamily: "var(--deco)", fontWeight: 400, fontSize: 54, lineHeight: 1.05, margin: 0, color: "var(--fg)" }}>Tarot</h1>
          </div>
          <div style={{ maxWidth: 980, margin: "0 auto 26px" }}>
            <PullBanner userId={null} demo={demo} today={TODAY} birthday={birthday} sky={sky} onStart={() => {}} />
          </div>
          <ReadingsHub variant="desktop" userId={null} demo={demo} today={TODAY} birthday={birthday} sky={sky} onStartPull={() => {}} stickyTop={72} />
        </div>
      </WebShell>
    );
  }

  return (
    <main className="flex-1 flex flex-col px-5 pt-5 pb-8 max-w-lg mx-auto w-full">
      <div className="text-center pt-1 pb-1">
        <p style={{ fontFamily: "var(--font-heading)", fontSize: 30, fontWeight: 400, letterSpacing: "0.16em", textTransform: "uppercase", lineHeight: 1.1, color: "var(--foreground)" }}>Tarot</p>
        <p style={{ fontFamily: "var(--font-script)", fontSize: 38, lineHeight: 1, marginTop: -2, color: "var(--brass)" }}>choose your deck</p>
      </div>
      <div className="mt-5">
        <PullBanner userId={null} demo={demo} today={TODAY} birthday={birthday} sky={sky} onStart={() => {}} />
      </div>
      <p className="text-[11px] uppercase font-semibold mt-6" style={{ letterSpacing: "0.14em", color: "var(--foreground-muted)" }}>After the last card is drawn</p>
      <SavedPanel userId={null} readingId="sol" demo={demo} />
      <ReadingsHub variant="phone" userId={null} demo={demo} today={TODAY} birthday={birthday} sky={sky} onStartPull={() => {}} />
    </main>
  );
}
