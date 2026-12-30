"use client";

/**
 * Ritual Wizard — 5-question conversational ritual creator.
 *
 * Lives inside My Practice tab. Pulls from the user's chart, current sky,
 * and the ritual correspondence knowledge base to compose personalized rituals.
 *
 * Flow: Onboarding → Q1 (intent) → Q2 (body) → Q3 (tools) → Q4 (time) → Q5 (when) → Generate → Output
 */

import { useState, useRef, useEffect, useCallback } from "react";
import { readEvents } from "@/lib/eventStream";
import { localDay } from "@/lib/localDay";
import { authedFetch } from "@/lib/authedFetch";
import { getDailyEnergy } from "@/lib/celestialCalendar";
import {
  type CustomRitual,
  parseWizardOutput,
  previewWizardStream,
  isCrisisReply,
  stripCrisisMarker,
  saveCustomRitual,
  addToWizardHistory,
} from "@/lib/customRituals";
import { usePaywall } from "@/hooks/usePaywall";
import { useTier } from "@/components/TierProvider";
import { getWizardUsageThisMonth, incrementWizardUsage } from "@/lib/tier";
import { chartSystemFromRow, transitParams } from "@/lib/astro/vedic/system";
import CrisisCard from "@/components/CrisisCard";
import AiConsentScreen from "@/components/AiConsentScreen";

// ─── Types ─────────────────────────────────────────────────────────────────────

type WizardStep =
  | "onboarding"
  | "q1_intent"
  | "q2_body"
  | "q3_tools"
  | "q4_time"
  | "q5_when"
  | "generating"
  | "consent"
  | "result"
  | "crisis";

interface ChartData {
  bigThree?: { sun: string; moon: string; rising: string };
  planets?: { name: string; sign: string; position: number; house: string | null; retrograde: boolean }[];
  houses?: { number: number; sign: string; position: number }[];
  birthDate?: string;
  zodiacSystem?: string;
  ayanamsa?: string;
  houseSystem?: string;
}

interface TransitData {
  transitDate?: string;
  transitAspects?: {
    transitPlanet: string;
    transitSign: string;
    natalPlanet: string;
    aspect: string;
    orb: number;
    transitHouse: number;
  }[];
}

// ─── Component ─────────────────────────────────────────────────────────────────

interface RitualWizardProps {
  onClose: () => void;
  onSave: (ritual: CustomRitual) => void;
}

export default function RitualWizard({ onClose, onSave }: RitualWizardProps) {
  const { gate, PaywallModal } = usePaywall();
  const { tier, limits } = useTier();
  const [step, setStep] = useState<WizardStep>("onboarding");

  // Wizard inputs
  const [intention, setIntention] = useState("");
  const [bodyLevel, setBodyLevel] = useState<"mostly_body" | "mostly_mind" | "both" | null>(null);
  const [tools, setTools] = useState<string[]>([]);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [timing, setTiming] = useState<string | null>(null);

  // Chart context
  const [chart, setChart] = useState<ChartData | null>(null);
  const [transits, setTransits] = useState<TransitData | null>(null);
  const [userName, setUserName] = useState("");

  // Generation state
  const [streamedText, setStreamedText] = useState("");
  const [generatedRitual, setGeneratedRitual] = useState<CustomRitual | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [spinsUsed, setSpinsUsed] = useState(0);

  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Load chart context on mount
  useEffect(() => {
    async function loadChart() {
      // Try Supabase first (dynamic import to avoid module-level crash if env vars missing)
      try {
        const { supabase } = await import("@/lib/supabase");
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const { data: chartData } = await supabase
            .from("charts")
            .select("*")
            .eq("user_id", session.user.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .single();

          if (chartData) {
            // With no birth time, the rising sign, houses and an unsure Moon
            // are left out instead of being sent as fact.
            const { chartForAi } = await import("@/lib/chartForAi");
            const sure = (await chartForAi(chartData, null)).chart;
            setChart({
              bigThree: sure.bigThree,
              planets: sure.planets || [],
              houses: sure.houses || [],
              birthDate: chartData.birth_date,
              ...chartSystemFromRow(chartData),
            });
            setUserName(chartData.name || "");

            // Fetch transits
            try {
              const today = localDay();
              // Dynamic import to match the supabase pattern above (userLocation imports supabase)
              const { getCachedLocation, fetchUserLocation } = await import("@/lib/userLocation");
              const loc = getCachedLocation(session.user.id) ?? (await fetchUserLocation(session.user.id));
              const res = await fetch("/api/transits", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  natalPlanets: chartData.planets || [],
                  natalHouses: chartData.houses || [],
                  transitDate: today,
                  latitude: chartData.latitude ?? loc?.lat,
                  longitude: chartData.longitude ?? loc?.lng,
                  // Same zodiac + ayanamsa as the natal chart being compared against.
                  ...transitParams(chartSystemFromRow(chartData)),
                }),
              });
              if (res.ok) setTransits((await chartForAi(chartData, await res.json())).transits);
            } catch { /* continue without transits */ }
            return;
          }
        }
      } catch { /* continue with sessionStorage fallback */ }

      // Fallback to sessionStorage
      try {
        const saved = sessionStorage.getItem("chartResult");
        if (saved) {
          const parsed = JSON.parse(saved);
          setChart({
            bigThree: parsed.bigThree,
            planets: parsed.planets,
            houses: parsed.houses,
            birthDate: parsed.birthDate || parsed.birth_date,
          });
          setUserName(parsed.name || "");
        }
      } catch { /* no chart available */ }
    }
    loadChart();
  }, []);

  // Auto-focus intent input
  useEffect(() => {
    if (step === "q1_intent") {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [step]);

  // Focus trap for wizard overlay
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = dialog.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const trap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last?.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    first?.focus();
    document.addEventListener('keydown', trap);
    return () => document.removeEventListener('keydown', trap);
  }, [step, onClose]);

  // ─── Generate ritual ──────────────────────────────────────────────────

  const generateRitual = useCallback(async () => {
    // Tier gate: wizard feature
    if (gate("wizard")) return;
    // Mid-tier monthly limit check
    if (tier === "mid" && getWizardUsageThisMonth() >= limits.wizardPerMonth) {
      if (gate("wizard")) return;
      return;
    }
    setStep("generating");
    setStreamedText("");
    setError(null);
    // A re-spin that fails gives the last ritual back (it used to be lost).
    const keep = generatedRitual;
    const wasSaved = saved;
    const giveUp = (message: string) => {
      setError(message);
      if (keep) {
        setGeneratedRitual(keep);
        setSaved(wasSaved);
        setSpinsUsed((n) => Math.max(0, n - 1)); // a failed one isn't used up
      }
      setStep("result");
    };
    setGeneratedRitual(null);
    setSaved(false);
    let quiet: ReturnType<typeof setTimeout> | undefined;
    let timedOut = false;

    let energy;
    try {
      energy = getDailyEnergy(new Date());
    } catch {
      energy = { moonPhase: { label: "Unknown", phase: "full" } };
    }
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    try {
      const controller = new AbortController();
      abortRef.current = controller;
      // Nothing heard for this long: stop waiting and say so.
      const listen = () => {
        clearTimeout(quiet);
        quiet = setTimeout(() => { timedOut = true; controller.abort(); }, 45000);
      };
      listen();

      const res = await authedFetch("/api/wizard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intention,
          bodyLevel,
          tools,
          minutes,
          timing,
          chart,
          transits,
          userName,
          moonPhase: energy.moonPhase.label,
          dayOfWeek: dayNames[new Date().getDay()],
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({ error: "Unknown error" }));
        // No AI permission on record: ask for it, the way Dolly's page does.
        // Their answers stay, so a yes goes straight on to the ritual.
        if (res.status === 403 && errBody.code === "ai_consent_required") {
          setStep("consent");
          return;
        }
        throw new Error(errBody.error || `Error: ${res.status}`);
      }

      if (!res.body) throw new Error("No response stream");

      let fullText = "";

      for await (const part of readEvents(res.body)) {
        listen();
        if (part.error) throw new Error(part.error);
        if (part.text) { fullText += part.text; setStreamedText(fullText); }
      }

      // Check for crisis response
      if (isCrisisReply(fullText)) {
        setStreamedText(stripCrisisMarker(fullText));
        setStep("crisis");
        return;
      }

      // Parse the output — guard against null values
      if (!bodyLevel || minutes === null || !timing) {
        giveUp("Missing inputs. Please go back and complete all steps.");
        return;
      }

      const ritual = parseWizardOutput(fullText, {
        intentionText: intention,
        bodyLevel,
        tools,
        minutes,
        timing,
      });

      if (ritual) {
        setGeneratedRitual(ritual);
        addToWizardHistory(ritual, false);
        incrementWizardUsage();
        setStep("result");
      } else {
        giveUp("That one didn't come through whole. Try again?");
      }
    } catch (err) {
      if (timedOut) { giveUp("This is taking too long. Check your connection and try again."); return; }
      if ((err as Error).name === "AbortError") return;
      const message = err instanceof Error ? err.message : "";
      giveUp(!message || /failed to fetch|load failed|networkerror|network error/i.test(message)
        ? "Mapped couldn't be reached. Check your connection and try again."
        : message);
    } finally {
      clearTimeout(quiet);
    }
  }, [intention, bodyLevel, tools, minutes, timing, chart, transits, userName, gate, tier, limits, generatedRitual, saved]);

  // Closed while it was writing: stop, so a ritual nobody sees isn't counted.
  useEffect(() => () => abortRef.current?.abort(), []);

  // ─── Handlers ──────────────────────────────────────────────────────────

  function handleSaveRitual() {
    if (!generatedRitual) return;
    try {
      saveCustomRitual(generatedRitual);
    } catch {
      setError("This device is out of storage, so it couldn't be saved here.");
      return;
    }
    setError(null);
    addToWizardHistory(generatedRitual, true);
    setSaved(true);
    onSave(generatedRitual);
  }

  function handleRespin() {
    if (spinsUsed >= 3) return;
    setSpinsUsed(s => s + 1);
    generateRitual();
  }

  function handleToolToggle(tool: string) {
    setTools(prev =>
      prev.includes(tool) ? prev.filter(t => t !== tool) : [...prev, tool]
    );
  }

  // ─── Render helpers ────────────────────────────────────────────────────

  const wizardBubble = (text: string) => (
    <div className="mb-4">
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-5 h-5 rounded-full bg-terracotta/10 border border-terracotta/15 flex items-center justify-center">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" strokeWidth="2"
               stroke="var(--terracotta)" strokeLinecap="round" strokeLinejoin="round" className="opacity-50">
            <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
          </svg>
        </div>
        <span className="text-muted text-[10px] uppercase tracking-widest">Wizard</span>
      </div>
      <p className="text-secondary text-[14px] leading-relaxed pl-7">{text}</p>
    </div>
  );

  const optionButton = (
    label: string,
    selected: boolean,
    onClick: () => void,
    icon?: string,
  ) => (
    <button
      key={label}
      onClick={onClick}
      className={`w-full text-left px-4 py-3 rounded-xl border text-[13px] transition-all active:scale-[0.98] ${
        selected
          ? "bg-terracotta/10 border-terracotta/25 text-foreground"
          : "bg-card/40 border-foreground/12 text-secondary hover:border-foreground/20"
      }`}
    >
      {icon && <span className="mr-2">{icon}</span>}
      {label}
    </button>
  );

  const nextButton = (onClick: () => void, disabled?: boolean) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className="mt-4 w-full py-3 rounded-xl text-[13px] font-medium transition-all active:scale-[0.98] disabled:opacity-30"
      style={{ backgroundColor: "var(--terracotta)", color: "var(--btn-primary-text)" }}
    >
      Next
    </button>
  );

  // ─── Step: Onboarding ──────────────────────────────────────────────────

  if (step === "onboarding") {
    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Ritual Wizard" className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full">
        {/* Back button */}
        <button onClick={onClose} className="text-muted text-[12px] mb-6 self-start flex items-center gap-1 min-h-[44px]">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back
        </button>

        <div className="flex-1 flex flex-col items-center justify-center px-4">
          <div className="w-16 h-16 rounded-full bg-terracotta/10 border border-terracotta/20 flex items-center justify-center mb-5">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" strokeWidth="1.5"
                 stroke="var(--terracotta)" strokeLinecap="round" strokeLinejoin="round" className="opacity-60">
              <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
            </svg>
          </div>

          <h2 className="text-foreground text-xl mb-2" style={{ fontFamily: "var(--font-display)" }}>
            Build your ritual
          </h2>

          <p className="text-muted text-[13px] leading-relaxed text-center max-w-[300px] mb-2">
            Tell us what you&apos;re working on, what you have on hand, and how much time you&apos;ve got. We&apos;ll put together a ritual that fits.
          </p>
          <p className="text-muted text-[12px] leading-relaxed text-center max-w-[280px] mb-8">
            Timed to today&apos;s moon and your chart.
          </p>

          <button
            onClick={() => setStep("q1_intent")}
            className="px-8 py-3.5 rounded-xl text-[14px] font-medium transition-all active:scale-[0.97]"
            style={{ backgroundColor: "var(--terracotta)", color: "var(--btn-primary-text)" }}
          >
            Start
          </button>
        </div>
      </div>
    );
  }

  // ─── Step: Q1 — Intent ─────────────────────────────────────────────────

  const INTENTION_OPTIONS = [
    { id: "love", label: "Love", icon: "💗" },
    { id: "money", label: "Money", icon: "💰" },
    { id: "protection", label: "Protection", icon: "🛡" },
    { id: "luck", label: "Luck", icon: "🍀" },
    { id: "job", label: "Career / Job", icon: "💼" },
    { id: "confidence", label: "Confidence", icon: "🔥" },
    { id: "healing", label: "Healing", icon: "🩹" },
    { id: "letting_go", label: "Letting go", icon: "🍂" },
    { id: "clarity", label: "Clarity", icon: "🔮" },
    { id: "peace", label: "Peace / Calm", icon: "🕊" },
    { id: "creativity", label: "Creativity", icon: "🎨" },
    { id: "grief", label: "Grief / Loss", icon: "🖤" },
  ];

  if (step === "q1_intent") {
    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Ritual Wizard — choose your intention" className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full">
        <button onClick={onClose} className="text-muted text-[12px] mb-6 self-start flex items-center gap-1 min-h-[44px]">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back
        </button>

        {wizardBubble("What's this ritual for?")}

        <div className="pl-7">
          <div className="grid grid-cols-3 gap-2 mb-3">
            {INTENTION_OPTIONS.map(opt => (
              <button
                key={opt.id}
                onClick={() => setIntention(opt.id)}
                className={`flex flex-col items-center gap-1.5 py-3.5 rounded-xl border text-[12px] transition-all active:scale-[0.97] ${
                  intention === opt.id
                    ? "bg-terracotta/10 border-terracotta/25 text-foreground"
                    : "bg-card/40 border-foreground/12 text-secondary hover:border-foreground/20"
                }`}
              >
                <span className="text-[20px]">{opt.icon}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          {nextButton(
            () => setStep("q2_body"),
            !intention
          )}
        </div>
      </div>
    );
  }

  // ─── Step: Q2 — Body level ─────────────────────────────────────────────

  if (step === "q2_body") {
    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Ritual Wizard — body or mind" className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full">
        <button onClick={() => setStep("q1_intent")} className="text-muted text-[12px] mb-6 self-start flex items-center gap-1 min-h-[44px]">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back
        </button>

        {wizardBubble("Want this to involve your body — actual movement, water, breath — or stay mostly in your head and heart?")}

        <div className="pl-7 space-y-2.5">
          {optionButton("Mostly body", bodyLevel === "mostly_body", () => setBodyLevel("mostly_body"), "🫀")}
          {optionButton("Mostly mind", bodyLevel === "mostly_mind", () => setBodyLevel("mostly_mind"), "🧠")}
          {optionButton("Both", bodyLevel === "both", () => setBodyLevel("both"), "✨")}

          {nextButton(
            () => setStep("q3_tools"),
            !bodyLevel
          )}
        </div>
      </div>
    );
  }

  // ─── Step: Q3 — Tools ──────────────────────────────────────────────────

  if (step === "q3_tools") {
    const TOOL_OPTIONS = [
      { id: "none", label: "Just me (no tools)", icon: "🙏" },
      { id: "candle", label: "Candle (any color)", icon: "🕯" },
      { id: "paper", label: "Paper + pen", icon: "✏️" },
      { id: "bath", label: "A bath/shower", icon: "🛁" },
      { id: "music", label: "Music", icon: "🎵" },
      { id: "stones", label: "Stones/crystals", icon: "💎" },
      { id: "oils", label: "Essential oils", icon: "💧" },
      { id: "full_kit", label: "The full kit", icon: "🧰" },
    ];

    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Ritual Wizard — choose your tools" className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full">
        <button onClick={() => setStep("q2_body")} className="text-muted text-[12px] mb-6 self-start flex items-center gap-1 min-h-[44px]">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back
        </button>

        {wizardBubble("What can you actually use right now?")}

        <div className="pl-7 space-y-2">
          {TOOL_OPTIONS.map(opt => {
            const isNone = opt.id === "none";
            const selected = isNone ? tools.length === 0 : tools.includes(opt.id);
            return (
              <button
                key={opt.id}
                onClick={() => {
                  if (isNone) {
                    setTools([]);
                  } else {
                    handleToolToggle(opt.id);
                  }
                }}
                className={`w-full text-left px-4 py-2.5 rounded-xl border text-[13px] transition-all active:scale-[0.98] flex items-center gap-2 ${
                  selected
                    ? "bg-terracotta/10 border-terracotta/25 text-foreground"
                    : "bg-card/40 border-foreground/12 text-secondary hover:border-foreground/20"
                }`}
              >
                <span>{opt.icon}</span>
                <span>{opt.label}</span>
                {selected && !isNone && (
                  <span className="ml-auto text-terracotta text-[11px]">✓</span>
                )}
              </button>
            );
          })}

          {nextButton(() => setStep("q4_time"))}
        </div>
      </div>
    );
  }

  // ─── Step: Q4 — Time ───────────────────────────────────────────────────

  if (step === "q4_time") {
    const TIME_OPTIONS = [
      { value: 5, label: "5 minutes" },
      { value: 15, label: "15 minutes" },
      { value: 30, label: "30 minutes" },
      { value: 60, label: "An hour or more" },
    ];

    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Ritual Wizard — choose time" className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full">
        <button onClick={() => setStep("q3_tools")} className="text-muted text-[12px] mb-6 self-start flex items-center gap-1 min-h-[44px]">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back
        </button>

        {wizardBubble("How much time do you actually have?")}

        <div className="pl-7 space-y-2.5">
          {TIME_OPTIONS.map(opt => (
            optionButton(opt.label, minutes === opt.value, () => setMinutes(opt.value))
          ))}

          {nextButton(
            () => setStep("q5_when"),
            minutes === null
          )}
        </div>
      </div>
    );
  }

  // ─── Step: Q5 — When ───────────────────────────────────────────────────

  if (step === "q5_when") {
    const TIMING_OPTIONS = [
      { value: "now", label: "Right now" },
      { value: "tonight", label: "Tonight after sunset" },
      { value: "next_new_moon", label: "Next new moon" },
      { value: "next_full_moon", label: "Next full moon" },
    ];

    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Ritual Wizard — choose timing" className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full">
        <button onClick={() => setStep("q4_time")} className="text-muted text-[12px] mb-6 self-start flex items-center gap-1 min-h-[44px]">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back
        </button>

        {wizardBubble("Doing this now, or planning ahead?")}

        <div className="pl-7 space-y-2.5">
          {TIMING_OPTIONS.map(opt => (
            optionButton(opt.label, timing === opt.value, () => setTiming(opt.value))
          ))}

          <button
            onClick={() => {
              if (timing && bodyLevel && minutes !== null && intention.trim()) generateRitual();
            }}
            disabled={!timing || !bodyLevel || minutes === null || !intention.trim()}
            className="mt-4 w-full py-3.5 rounded-xl text-[14px] font-medium transition-all active:scale-[0.97] disabled:opacity-30"
            style={{ backgroundColor: "var(--terracotta)", color: "var(--btn-primary-text)" }}
          >
            Create my ritual
          </button>
        </div>
        {PaywallModal}
      </div>
    );
  }

  // ─── Step: Generating ──────────────────────────────────────────────────

  if (step === "generating") {
    // What has arrived so far, labels and markdown removed. The ritual takes
    // ~15s to write; showing it build is calmer than a raw label dump behind
    // "One sec." (which is what this used to be).
    const preview = previewWizardStream(streamedText);
    const started = !!preview.title;
    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Ritual Wizard — generating ritual" className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full">
        <div className={`flex flex-col items-center ${started ? "pt-4" : "flex-1 justify-center"}`}>
          <div className="w-12 h-12 rounded-full bg-terracotta/10 border border-terracotta/20 flex items-center justify-center mb-4 animate-pulse">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1.5"
                 stroke="var(--terracotta)" strokeLinecap="round" strokeLinejoin="round" className="opacity-50" aria-hidden="true">
              <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
            </svg>
          </div>
          <p className="text-muted text-[14px]" style={{ fontFamily: "var(--font-ui)" }} aria-live="polite">
            {started ? "Writing it out…" : "Building your ritual from tonight’s sky."}
          </p>
          {!started && <p className="text-muted text-[12px] mt-1">This takes about fifteen seconds.</p>}
        </div>

        {started && (
          <div className="mt-6 rounded-2xl border border-foreground/12 px-5 py-4" style={{ background: "var(--card)" }}>
            <h2 className="text-foreground text-lg" style={{ fontFamily: "var(--font-display)" }}>✶ {preview.title}</h2>
            {preview.why && (
              <p className="text-muted text-[13px] leading-relaxed italic mt-3">{preview.why}</p>
            )}
            {preview.steps.length > 0 && (
              <ol className="mt-4 space-y-2.5">
                {preview.steps.map((st, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="text-terracotta/50 text-[13px] font-medium tabular-nums flex-shrink-0 w-5 text-right">{i + 1}.</span>
                    <p className="text-secondary text-[13px] leading-relaxed">{st}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    );
  }

  // ─── Step: AI permission ───────────────────────────────────────────────

  if (step === "consent") {
    return (
      <div ref={dialogRef} className="flex-1 flex flex-col">
        <AiConsentScreen
          onGranted={() => { void generateRitual(); }}
          onDeclined={() => {
            setError("Dolly writes these rituals, and she's switched off. Your answers weren't sent to the AI service. The rituals already in Mapped work without her.");
            setStep("result");
          }}
        />
      </div>
    );
  }

  // ─── Step: Crisis response ─────────────────────────────────────────────

  if (step === "crisis") {
    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Ritual Wizard — support resources" className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full">
        <button onClick={onClose} className="text-muted text-[12px] mb-6 self-start flex items-center gap-1 min-h-[44px]">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back
        </button>

        <div className="flex-1 flex flex-col items-center justify-center px-4">
          <div className="max-w-[360px] w-full">
            {/* The model's own words first, when it sent any. */}
            {streamedText && (
              <p className="text-secondary text-[14px] leading-relaxed mb-4">{streamedText}</p>
            )}
            {/* The shared card, rather than the 988 line that used to be
                hardcoded here: it was US-only with nothing for anyone else,
                and it said something slightly different from every other
                place in the app that has to handle this. One source. */}
            <CrisisCard />
          </div>

          <button
            onClick={onClose}
            className="mt-6 text-muted text-[12px]"
          >
            Back to My Practice
          </button>
        </div>
      </div>
    );
  }

  // ─── Step: Result ──────────────────────────────────────────────────────

  if (step === "result") {
    // Error state
    if (error && !generatedRitual) {
      return (
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Ritual Wizard — error" className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full">
          <button onClick={onClose} className="text-muted text-[12px] mb-6 self-start flex items-center gap-1 min-h-[44px]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Back
          </button>

          <div className="flex-1 flex flex-col items-center justify-center px-4">
            <p className="text-muted text-[14px] mb-4">{error}</p>
            <div className="flex gap-3">
              <button
                onClick={generateRitual}
                className="px-5 py-2.5 rounded-xl text-[13px] font-medium border border-terracotta/25 text-terracotta"
              >
                Try again
              </button>
              <button
                onClick={() => setStep("q1_intent")}
                className="px-5 py-2.5 rounded-xl text-[13px] text-muted border border-foreground/12"
              >
                Change answers
              </button>
            </div>
          </div>
          {PaywallModal}
        </div>
      );
    }

    const r = generatedRitual;
    if (!r) return null;

    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Ritual Wizard — your ritual" className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full pb-28 overflow-y-auto">
        <button onClick={onClose} className="text-muted text-[12px] mb-4 self-start flex items-center gap-1">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Back
        </button>

        {/* Ritual card */}
        <div className="rounded-2xl border border-foreground/12 overflow-hidden"
             style={{ background: "var(--card)" }}>

          {/* Header with star icon */}
          <div className="px-5 pt-5 pb-3 border-b border-foreground/8">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-muted text-[10px] uppercase tracking-widest">Custom · Built {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
            </div>
            <h2 className="text-foreground text-lg" style={{ fontFamily: "var(--font-display)" }}>
              ✶ {r.title}
            </h2>
            {(r.duration || r.materials) && (
              <p className="text-muted text-[12px] mt-1">
                {r.duration}{r.materials ? ` · ${r.materials}` : ""}
              </p>
            )}
          </div>

          {/* Why this for you */}
          {r.whyThisForYou && (
            <div className="px-5 py-4 border-b border-foreground/6">
              <p className="text-muted text-[13px] leading-relaxed italic">
                {r.whyThisForYou}
              </p>
            </div>
          )}

          {/* Steps */}
          <div className="px-5 py-4 space-y-3">
            {r.steps.map((step, i) => (
              <div key={i} className="flex gap-3">
                <span className="text-terracotta/50 text-[13px] font-medium tabular-nums flex-shrink-0 w-5 text-right">
                  {i + 1}.
                </span>
                <p className="text-secondary text-[13px] leading-relaxed">
                  {step}
                </p>
              </div>
            ))}
          </div>

          {/* Affirmation */}
          {r.affirmation && (
            <div className="px-5 py-4 border-t border-foreground/6">
              <p className="text-muted text-[9px] uppercase tracking-widest mb-1.5">
                Affirmation to carry
              </p>
              <p className="text-secondary text-[14px] font-medium italic">
                &ldquo;{r.affirmation}&rdquo;
              </p>
            </div>
          )}

          {/* Astro footnote */}
          {r.astroFootnote && (
            <div className="px-5 py-3 border-t border-foreground/6" style={{ background: "var(--background-elevated)" }}>
              <p className="text-muted text-[11px] leading-relaxed italic">
                {r.astroFootnote}
              </p>
            </div>
          )}
        </div>

        {error && <p role="alert" className="text-muted text-[13px] mt-4">{error}{/storage/.test(error) ? "" : " The ritual above is the one you had."}</p>}

        {/* Action buttons */}
        <div className="flex gap-3 mt-4">
          {!saved ? (
            <button
              onClick={handleSaveRitual}
              className="flex-1 py-3 rounded-xl text-[13px] font-medium transition-all active:scale-[0.98]"
              style={{ backgroundColor: "var(--terracotta)", color: "var(--btn-primary-text)" }}
            >
              Save to my practice
            </button>
          ) : (
            <div className="flex-1 py-3 rounded-xl text-[13px] font-medium text-center border border-sage/30 text-sage">
              ✓ Saved
            </div>
          )}

          {spinsUsed < 3 && (
            <button
              onClick={handleRespin}
              className="px-5 py-3 rounded-xl text-[13px] text-muted border border-foreground/12 hover:border-foreground/20 transition-all active:scale-[0.98]"
            >
              Re-spin
            </button>
          )}
        </div>

        {saved && (
          <button
            onClick={onClose}
            className="mt-3 w-full py-3 rounded-xl text-[13px] text-muted border border-foreground/10"
          >
            Done
          </button>
        )}
      </div>
    );
  }

  return <>{PaywallModal}</>;
}
