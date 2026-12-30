"use client";

/**
 * Journal Page — chart-shaped journaling with prompts, patterns, and privacy.
 *
 * Views:
 *  - Home: today's prompt + recent entries + patterns card
 *  - Compose: entry writing/voice with prompt
 *  - Entry: past entry detail with sky context
 *  - Patterns: metadata pattern surfacing (mid+)
 *  - Welcome: first-time onboarding
 */

import BurnCeremony from "@/components/journal/BurnCeremony";
import { Suspense, useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { authedFetch } from "@/lib/authedFetch";
import { getTarotHistoryKey } from "@/lib/completionSync";
import { useTier } from "@/components/TierProvider";
import { usePaywall } from "@/hooks/usePaywall";
import {
  type JournalEntry,
  type FilterKey,
  getLocalEntries,
  addEntry,
  updateEntry,
  deleteEntry,
  canWriteEntry,
  getRemainingEntries,
  FREE_MONTHLY_CAP,
  readDraft,
  writeDraft,
  clearDraft,
  filterEntries,
  autoTag,
  detectCrisisContent,
  JOURNAL_PRIVACY_COPY,
  pullJournalEntries,
} from "@/lib/journal";
import {
  selectPrompt,
  getNextPrompt,
  markPromptShown,
  type PromptContext,
  type JournalPrompt,
} from "@/lib/journal-prompts";
import {
  getMoonPhase,
  PLANETARY_DAYS,
} from "@/lib/celestialCalendar";
import { getActiveRetrogrades } from "@/lib/astro/currentSky";
import { MOOD_PALETTE } from "@/lib/feedback";
import { journalPatterns, hidePattern, showHiddenPatterns } from "@/lib/journalPatterns";
import { EntryRow, JournalHeader, MoonOn, PatternsPage, PlanetArt, type JournalTab } from "@/components/journal/journalParts";
import { Panel, Stars } from "@/components/almanac/almanacParts";
import JournalCrisisDialog from "@/components/journal/JournalCrisisDialog";
import { isNativeApp } from "@/lib/isNativeApp";

const BACK = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>;

type View = "home" | "compose" | "entry" | "patterns" | "all";

// Entry type categories → themed tokens, tag labels, and the classifier used
// across the home feed, calendar, stats ring, and the All-entries archive.
type EntryType = "ritual" | "tarot" | "prompt" | "heavy";
const TYPE_COLOR: Record<EntryType, string> = { ritual: "var(--type-ritual)", tarot: "var(--type-tarot)", prompt: "var(--type-prompt)", heavy: "var(--type-heavy)" };
const TYPE_LABEL: Record<EntryType, string> = { ritual: "From your ritual", tarot: "From your Tarot pull", prompt: "From a prompt", heavy: "Free writing" };

// Time-of-day word so the title prompt matches when the user is actually writing.
function currentTimeWord(): string {
  const h = new Date().getHours();
  if (h < 5) return "tonight";
  if (h < 12) return "this morning";
  if (h < 17) return "this afternoon";
  if (h < 21) return "this evening";
  return "tonight";
}

// Tappable title suggestions, tuned to the time of day.
function titleIdeas(timeWord: string): string[] {
  const base = ["What's on my mind", "Letting it out", "A quiet moment", "Where I am right now"];
  if (timeWord.includes("morning")) return ["Morning pages", "Setting my intention", "How I woke up", ...base].slice(0, 5);
  if (timeWord.includes("afternoon")) return ["Midday check-in", "Catching my breath", ...base].slice(0, 5);
  return ["Winding down", "Releasing the day", "Tonight's reflection", ...base].slice(0, 5);
}

// Minimal Web Speech API shapes (not in the standard TS DOM lib).
interface SpeechAlt { transcript: string }
interface SpeechResult { isFinal: boolean; 0: SpeechAlt; length: number }
interface SpeechResults { length: number; [i: number]: SpeechResult }
interface SpeechEvt { resultIndex: number; results: SpeechResults }
interface SpeechRecognitionLike {
  continuous: boolean; interimResults: boolean; lang: string;
  start(): void; stop(): void;
  onresult: ((e: SpeechEvt) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
}

export default function JournalPageWrapper() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center"><div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" /></div>}>
      <JournalPage />
    </Suspense>
  );
}

function JournalPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { tier, loading: tierLoading } = useTier();
  const { gate, PaywallModal } = usePaywall();

  // ─── State ─────────────────────────────────────────────────────────────────
  const [view, setView] = useState<View>("home");
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  /** The account did not answer and nothing is kept on this device. */
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadTry, setLoadTry] = useState(0);

  // Tab state
  const [activeTab, setActiveTab] = useState<"calendar" | "pulls">("calendar");

  // Compose state
  const [currentPrompt, setCurrentPrompt] = useState<JournalPrompt | null>(null);
  const [composeText, setComposeText] = useState("");
  const [composeTitle, setComposeTitle] = useState("");
  // An unfinished entry was brought back (lib/journal, "Unfinished entry").
  const [draftBack, setDraftBack] = useState<{ hadPhoto: boolean; confirming?: boolean } | null>(null);
  // The prompt they came for, kept in case they'd rather start fresh.
  const freshPromptRef = useRef<JournalPrompt | null>(null);
  const [saveError, setSaveError] = useState("");
  const openedPageRef = useRef(false);
  // True when compose was opened via the home-page check-in deep link, so the
  // back button returns to the app home rather than the journal's own home tab.
  const [composeFromHome, setComposeFromHome] = useState(false);
  const [isBurn, setIsBurn] = useState(false);
  const [promptCycleCount, setPromptCycleCount] = useState(0);
  const [cycledIds, setCycledIds] = useState<string[]>([]);
  const [showCrisisModal, setShowCrisisModal] = useState(false);
  // A burn that waits for the support card to be closed. The card comes
  // first; the ceremony starts only once they have read it and chosen.
  const burnAfterCrisisRef = useRef(false);
  const [showFirstSaveMsg, setShowFirstSaveMsg] = useState(false);
  // Burn ceremony: idle → burning (candle + embers, ~3.15s) → gone (release screen)
  const [burnStage, setBurnStage] = useState<"idle" | "burning" | "gone">("idle");
  const burnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [selectedMoods, setSelectedMoods] = useState<string[]>([]);
  // Read again each time the writing page opens: the app can sit open for days.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const timeWord = useMemo(currentTimeWord, [view]);
  const [composeImage, setComposeImage] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [listening, setListening] = useState(false); // voice-to-text sheet open
  const [voiceSupported, setVoiceSupported] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const usedVoiceRef = useRef(false);
  const textBeforeVoiceRef = useRef("");
  const [voiceProblem, setVoiceProblem] = useState("");
  const [photoProblem, setPhotoProblem] = useState("");
  const composeScrollRef = useRef<HTMLDivElement>(null);

  // Calendar month navigation (0 = current month) + All-entries type filter
  const [calOffset, setCalOffset] = useState(0);
  const [allFilter, setAllFilter] = useState<"all" | EntryType>("all");
  /** One day of the calendar, when it holds more than one thing. */
  const [allDay, setAllDay] = useState<string | null>(null);

  // Each part of the Journal opens at its own top (they kept the last one's
  // scroll position, so they opened partway down). Back from an entry returns
  // to the spot in the list it was opened from.
  const topRef = useRef<HTMLDivElement>(null);
  const backTo = useRef<number | null>(null);
  const scroller = () => {
    let el = topRef.current?.parentElement;
    while (el && !(el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
    return el ?? document.documentElement;
  };
  useEffect(() => {
    if (view === "compose") return;
    scroller().scrollTop = view === "entry" ? 0 : backTo.current ?? 0;
    if (view !== "entry") backTo.current = null;
  }, [view]);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    // Not in the phone apps: iPhone needs microphone and speech permissions the
    // app doesn't ask for, so the button could only fail. The keyboard's own
    // dictation key works there.
    setVoiceSupported(!isNativeApp() && !!(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  // Entering compose: start at the top. Without this, switching from a
  // scrolled-down home view (or the textarea's autofocus) left the view stuck
  // near the bottom, unable to scroll up.
  useEffect(() => {
    if (view === "compose") {
      composeScrollRef.current?.scrollTo({ top: 0 });
      if (typeof window !== "undefined") window.scrollTo(0, 0);
    }
  }, [view]);

  // Keep what they're writing as they write it, so Back, another tab, a refresh
  // or a closed app doesn't lose it. Never in Burn mode: nothing there is kept.
  useEffect(() => {
    if (view !== "compose") return;
    if (isBurn) { clearDraft(); return; }
    if (!composeText.trim()) return;
    writeDraft({
      text: composeText,
      title: composeTitle,
      moods: selectedMoods,
      prompt: currentPrompt,
      hadPhoto: !!composeImage,
    });
  }, [view, isBurn, composeText, composeTitle, selectedMoods, currentPrompt, composeImage]);

  // Every way into the writing screen goes through here: an unfinished entry
  // comes back with its own prompt, and otherwise the page is blank.
  function openPage(prompt: JournalPrompt | null) {
    freshPromptRef.current = prompt;
    openedPageRef.current = true;
    const draft = readDraft();
    setCurrentPrompt(draft ? (draft.prompt as JournalPrompt | null) : prompt);
    setComposeText(draft?.text ?? "");
    setComposeTitle(draft?.title ?? "");
    setSelectedMoods(draft?.moods ?? []);
    setDraftBack(draft ? { hadPhoto: draft.hadPhoto } : null);
    // "Different prompt" must never hand back the one already showing.
    setPromptCycleCount(0);
    setCycledIds([prompt?.id, (draft?.prompt as JournalPrompt | null)?.id].filter((x): x is string => !!x));
    setSaveError("");
    setView("compose");
  }

  function startFresh() {
    clearDraft();
    setDraftBack(null);
    setCurrentPrompt(freshPromptRef.current);
    setComposeText("");
    setComposeTitle("");
    setSelectedMoods([]);
    setComposeImage(null);
  }
  const [aiPromptLoading, setAiPromptLoading] = useState(false);

  // Entry detail
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [editingEntry, setEditingEntry] = useState(false);
  const [editText, setEditText] = useState("");
  const [editTitle, setEditTitle] = useState("");
  /** Back or Cancel pressed with changes not saved. */
  const [leavingEdit, setLeavingEdit] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  /** Where the open entry was opened from. */
  const [cameFrom, setCameFrom] = useState<JournalTab>("home");

  // Patterns
  // Worked out from the entries as they are now, so a new or deleted entry counts.
  const [patternsHidden, setPatternsHidden] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const patterns = useMemo(() => journalPatterns(entries), [entries, patternsHidden]);


  // Filter
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");

  // Pulls tab
  const [pullHistory, setPullHistory] = useState<Array<{ id?: string; date: string; cards: Array<{ name: string; reversed?: boolean; keywords?: string[]; position?: string }>; spread?: string; spreadName?: string; question?: string; notes?: string }>>([]);
  const [bulkSelectMode, setBulkSelectMode] = useState(false);
  const [selectedPulls, setSelectedPulls] = useState<Set<number>>(new Set());
  const [expandedPullIdx, setExpandedPullIdx] = useState<number | null>(null);
  const [pullCopied, setPullCopied] = useState<number | null>(null);

  // Pagination
  const [entriesPage, setEntriesPage] = useState(1);
  const [pullsPage, setPullsPage] = useState(1);
  const ENTRIES_PER_PAGE = 8;
  const PULLS_PER_PAGE = 8;

  // ─── Load ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      // What's on this device shows straight away; the account's copy joins it.
      // It used to wait for the network, so a slow connection was a spinner.
      const here = getLocalEntries();
      if (here.length) {
        setEntries(here);
        setLoading(false);
      }
      // The session, not getUser(): that asks the server, so offline it said
      // nobody was signed in.
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      setUserId(user?.id || null);

      let local = here;
      let couldNotRead = false;
      if (user) {
        const pull = await pullJournalEntries(user.id);
        local = pull.entries;
        couldNotRead = !pull.ok;
      }
      setEntries(local);
      setLoadFailed(couldNotRead && local.length === 0);
      // An empty page here may only mean the account didn't answer. Don't greet
      // a year of writing as a first visit.
      if (couldNotRead && local.length === 0) {
        setLoading(false);
        return;
      }

      // First-time users go straight to compose with today's prompt
      const hasEntries = local.length > 0;
      if (!hasEntries && !openedPageRef.current) {
        const prompt = selectPrompt({
          moonPhase: getMoonPhase(new Date())?.phase || "waxing-crescent",
          dayOfWeek: new Date().getDay(),
          activeTransits: [],
        });
        openPage(prompt);
      }

      setLoading(false);
    })();
  }, [tier, loadTry]);

  // Load tarot pull history (scoped per user)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(getTarotHistoryKey(userId));
      if (saved) setPullHistory(JSON.parse(saved));
    } catch { /* ignore */ }
  }, [userId]);

  // ─── Auto-compose from home CTA ────────────────────────────────────────────
  // Navigate here instantly, generate AI prompt in background
  useEffect(() => {
    const promptParam = searchParams.get("prompt");
    const generateParam = searchParams.get("generatePrompt");

    if (promptParam) {
      // Already have a cached prompt — go straight to compose
      const ctx = searchParams.get("context") || "";
      openPage({ id: "ai-prompt", text: promptParam, category: "generic" });
      setComposeFromHome(true);
      // Clean URL
      window.history.replaceState({}, "", "/journal");
    } else if (generateParam) {
      // Start compose immediately with local prompt, fetch AI prompt in background
      const localPrompt = selectPrompt({
        moonPhase: getMoonPhase(new Date())?.phase || "waxing-crescent",
        dayOfWeek: new Date().getDay(),
        activeTransits: [],
      });
      openPage(localPrompt);
      const broughtBack = !!readDraft();
      setComposeFromHome(true);

      // Fire AI prompt generation in background
      setAiPromptLoading(true);
      try {
        const body = JSON.parse(decodeURIComponent(generateParam));
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 6000);
        authedFetch("/api/journal/prompt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify(body),
        })
          .then((r) => r.json())
          .then((data) => {
            clearTimeout(timeout);
            if (data.prompt) {
              const aiPrompt: JournalPrompt = { id: "ai-prompt", text: data.prompt, category: "generic" };
              freshPromptRef.current = aiPrompt;
              // An unfinished entry keeps the prompt it was answering.
              if (!broughtBack) setCurrentPrompt(aiPrompt);
            }
          })
          .catch(() => { clearTimeout(timeout); })
          .finally(() => setAiPromptLoading(false));
      } catch {
        setAiPromptLoading(false);
      }
      // Clean URL
      window.history.replaceState({}, "", "/journal");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Home, a tarot card and the birthday reading open the writing page directly.
  // The free limit applies there too, once the plan is known: before, those
  // links let a ninth entry through while "Begin writing" said the month was full.
  useEffect(() => {
    if (loading || tierLoading || view !== "compose" || !composeFromHome) return;
    if (canWriteEntry(tier as "free" | "mid")) return;
    setComposeFromHome(false);
    setView("home");
    gate("unlimited_dolly");
  }, [loading, tierLoading, tier, view, composeFromHome, gate]);

  // ─── Prompt Context ────────────────────────────────────────────────────────
  const promptContext: PromptContext = useMemo(() => {
    const now = new Date();
    const moonPhase = getMoonPhase(now);
    const dayOfWeek = now.getDay();

    let lordOfYear: string | undefined;
    let activeTransits: string[] = [];

    if (typeof window !== "undefined") {
      try {
        const chart = JSON.parse(sessionStorage.getItem("mapped:chartData") || "{}");
        if (chart.lordOfYear) lordOfYear = chart.lordOfYear;
      } catch { /* ignore */ }

      // Convert stored transit aspects into trigger keys for prompt matching
      try {
        const transits = JSON.parse(sessionStorage.getItem("mapped:transits") || "[]");
        const aspectMap: Record<string, string> = {
          conjunction: "conjunct", opposition: "opposite",
          trine: "trine", square: "square", sextile: "sextile",
        };
        if (Array.isArray(transits)) {
          const natalMap: Record<string, string> = {
            ascendant: "asc", midheaven: "mc", "north node": "north_node",
          };
          activeTransits = transits.map((t: { transitPlanet: string; natalPlanet: string; aspect: string }) => {
            const planet = t.transitPlanet.toLowerCase();
            const aspect = aspectMap[t.aspect.toLowerCase()] || t.aspect.toLowerCase();
            const rawNatal = t.natalPlanet.toLowerCase();
            const natal = natalMap[rawNatal] || rawNatal.replace(/\s+/g, "_");
            return `${planet}_${aspect}_${natal}`;
          }).filter(Boolean);

          // Check for Saturn return (transit Saturn conjunct natal Saturn)
          const saturnReturn = transits.find((t: { transitPlanet: string; natalPlanet: string; aspect: string; orb: number }) =>
            t.transitPlanet === "Saturn" && t.natalPlanet === "Saturn" && t.aspect === "conjunction" && t.orb < 5
          );
          if (saturnReturn) activeTransits.push("saturn_return");

          // Venus return
          const venusReturn = transits.find((t: { transitPlanet: string; natalPlanet: string; aspect: string; orb: number }) =>
            t.transitPlanet === "Venus" && t.natalPlanet === "Venus" && t.aspect === "conjunction" && t.orb < 3
          );
          if (venusReturn) activeTransits.push("venus_return");

          // Mars return
          const marsReturn = transits.find((t: { transitPlanet: string; natalPlanet: string; aspect: string; orb: number }) =>
            t.transitPlanet === "Mars" && t.natalPlanet === "Mars" && t.aspect === "conjunction" && t.orb < 3
          );
          if (marsReturn) activeTransits.push("mars_conjunct_mars");
        }
      } catch { /* ignore */ }

      try {
        if (getActiveRetrogrades(now).some((p) => p.planet === "Mercury")) activeTransits.push("mercury_retrograde");
      } catch { /* ignore */ }
    }

    return {
      moonPhase: moonPhase?.phase || "waxing-crescent",
      dayOfWeek,
      lordOfYear,
      activeTransits,
    };
  }, []);

  // ─── Speech Recognition ─────────────────────────────────────────────────────
  // ─── Handlers ──────────────────────────────────────────────────────────────

  function startCompose() {
    if (!canWriteEntry(tier as "free" | "mid")) {
      gate("unlimited_dolly"); // triggers paywall
      return;
    }
    const prompt = selectPrompt(promptContext);
    setIsBurn(false);
    setComposeImage(null);
    setComposeFromHome(false);
    usedVoiceRef.current = false;
    try { recognitionRef.current?.stop(); } catch { /* */ }
    setIsRecording(false);
    openPage(prompt);
  }

  // Voice-to-text: the mic FAB opens a "Listening…" sheet; dictated speech is
  // appended to the entry body live via the Web Speech API. "Stop & insert"
  // keeps what was heard; "Cancel" simply stops without adding more.
  function startListening() {
    textBeforeVoiceRef.current = composeText;
    resumeListening();
  }

  function resumeListening() {
    if (!voiceSupported) return;
    setListening(true);
    setVoiceProblem("");
    try {
      const w = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (!Ctor) { setIsRecording(false); return; }
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = "en-US";
      rec.onresult = (e) => {
        let chunk = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) chunk += e.results[i][0].transcript;
        }
        chunk = chunk.trim();
        if (chunk) {
          usedVoiceRef.current = true;
          setComposeText((prev) => (prev ? prev.replace(/\s+$/, "") + " " : "") + chunk + " ");
        }
      };
      rec.onend = () => setIsRecording(false);
      rec.onerror = (e) => {
        setIsRecording(false);
        setVoiceProblem(
          e?.error === "not-allowed" || e?.error === "service-not-allowed"
            ? "Mapped can\u2019t use the microphone. Allow it for this site in your browser\u2019s settings, then try again."
            : e?.error === "no-speech"
            ? "Nothing was heard. Try again a little closer to the microphone."
            : e?.error === "network"
            ? "Voice to text needs the internet, and it isn\u2019t reachable right now."
            : "",
        );
      };
      recognitionRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch { setIsRecording(false); }
  }

  function stopListening() {
    try { recognitionRef.current?.stop(); } catch { /* */ }
    setIsRecording(false);
    setListening(false);
  }

  // Cancel takes back what was dictated, which is what the word says.
  function cancelListening() {
    if (recognitionRef.current) recognitionRef.current.onresult = null;
    stopListening();
    setComposeText(textBeforeVoiceRef.current);
  }

  // Attach a photo — compressed to keep on-device storage reasonable.
  function onPickJournalPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoProblem("");
    // Some browsers can't open every format (an iPhone's HEIC, a damaged file).
    const cantOpen = () => setPhotoProblem("That photo couldn\u2019t be opened here. A JPEG or PNG will work.");
    const reader = new FileReader();
    reader.onerror = cantOpen;
    reader.onload = () => {
      const img = new Image();
      img.onerror = cantOpen;
      img.onload = () => {
        const maxW = 1100;
        const scale = Math.min(1, maxW / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        setComposeImage(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function cyclePrompt() {
    if (promptCycleCount >= 2) return; // Max 3 total
    const next = getNextPrompt(promptContext, cycledIds);
    if (next) {
      setCurrentPrompt(next);
      setCycledIds((prev) => [...prev, next.id]);
      setPromptCycleCount((c) => c + 1);
    }
  }

  function goFreeWrite() {
    setCurrentPrompt(null);
  }

  async function saveEntry() {
    if (!composeText.trim()) return;

    // Crisis detection. The entry is still saved exactly as before; the
    // support card is drawn above every view, so it stays up after Save.
    const crisis = detectCrisisContent(composeText);
    if (crisis) setShowCrisisModal(true);

    const now = new Date();
    const moonPhase = getMoonPhase(now);

    const entry: JournalEntry = {
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      user_id: userId || "local",
      // Local calendar date — toISOString() is UTC and stamps evening
      // entries with tomorrow's date.
      date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`,
      title: composeTitle.trim() || undefined,
      text: composeText,
      content: composeText,
      prompt_id: currentPrompt?.id || null,
      prompt_text: currentPrompt?.text || null,
      prompt: currentPrompt?.text || "(free write)",
      mood: selectedMoods.length ? selectedMoods.join(", ") : undefined,
      image: composeImage || undefined,
      is_burn: isBurn,
      is_voice: usedVoiceRef.current,
      tags: autoTag(composeText, now, moonPhase?.phase || "unknown", null, []),
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };

    if (!isBurn) {
      // Stay on the page when it can't be kept. It used to stop here with no
      // message, and the writing was gone on the next tap of Back.
      if (!addEntry(entry)) {
        setSaveError(composeImage
          ? "This didn\u2019t save: there\u2019s no room left for photos on this device. Your writing is still here. Remove the photo and press Save again."
          : "This didn\u2019t save: Mapped has run out of room on this device. Your writing is still here. Delete an older entry that has a photo, then press Save again.");
        return;
      }
      setSaveError("");
      clearDraft();
      setDraftBack(null);
      setEntries((prev) => [entry, ...prev]);
    }

    // Mark the prompt as used so it won't repeat for 30 days
    if (currentPrompt?.id) {
      try { markPromptShown(currentPrompt.id); } catch { /* storage full: the entry itself is saved */ }
    }

    // Show first-time message
    const isFirst = entries.length === 0;
    if (isFirst && !isBurn) {
      setShowFirstSaveMsg(true);
      setTimeout(() => setShowFirstSaveMsg(false), 4000);
    }

    if (isBurn) {
      // Burn ceremony: candle + embers, then the "You are released." screen.
      // Nothing was persisted above; this only plays the release animation.
      try { recognitionRef.current?.stop(); } catch { /* */ }
      setIsRecording(false);
      setListening(false);
      // BurnCeremony shows the page, they hold to light it, and it calls
      // back when the page has burnt. After a crisis entry the support card
      // comes first and the ceremony waits until it is closed.
      if (crisis) burnAfterCrisisRef.current = true;
      else setBurnStage("burning");
    } else {
      setView("home");
    }
  }

  // "Write another" on the release screen — fresh burn page, same overlay.
  function resetBurn() {
    if (burnTimerRef.current) clearTimeout(burnTimerRef.current);
    setBurnStage("idle");
    setComposeText("");
    setComposeTitle("");
    setSelectedMoods([]);
    usedVoiceRef.current = false;
    composeScrollRef.current?.scrollTo({ top: 0 });
  }

  // "Done" on the release screen (or closing compose) — tear down the overlay.
  // A compose opened from the home check-in returns to /home instead.
  function closeCompose() {
    if (burnTimerRef.current) clearTimeout(burnTimerRef.current);
    try { recognitionRef.current?.stop(); } catch { /* */ }
    setIsRecording(false);
    setListening(false);
    setBurnStage("idle");
    setIsBurn(false);
    setComposeText("");
    if (composeFromHome) {
      setComposeFromHome(false);
      router.push("/home");
    } else {
      setView("home");
    }
  }

  // Clear any pending burn timer on unmount.
  useEffect(() => () => { if (burnTimerRef.current) clearTimeout(burnTimerRef.current); }, []);

  function openEntry(entry: JournalEntry) {
    // Back returns to the list it was opened from.
    if (view === "home" || view === "all" || view === "patterns") {
      setCameFrom(view);
      backTo.current = scroller().scrollTop;
    }
    setSelectedEntry(entry);
    setEditingEntry(false);
    setEditText(entry.text || entry.content || "");
    setEditTitle(entry.title || "");
    setLeavingEdit(false);
    setConfirmingDelete(false);
    setSaveError("");
    setView("entry");
  }

  function handleDeleteEntry() {
    if (!selectedEntry) return;
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    deleteEntry(selectedEntry.id);
    setEntries((prev) => prev.filter((e) => e.id !== selectedEntry.id));
    setConfirmingDelete(false);
    setView("home");
  }

  function handleSaveEdit() {
    if (!selectedEntry || !editText.trim()) return;
    // An edit can add the words that need the support card, so it gets the
    // same check as a new entry.
    if (detectCrisisContent(editText)) setShowCrisisModal(true);
    const title = editTitle.trim() || undefined;
    if (!updateEntry(selectedEntry.id, editText, editTitle, selectedEntry)) {
      setSaveError("Your change didn\u2019t save: Mapped has run out of room on this device. Delete an older entry that has a photo, then press Save again.");
      return;
    }
    setSaveError("");
    setEntries((prev) => prev.map((e) => e.id === selectedEntry.id ? { ...e, title, text: editText, content: editText } : e));
    setSelectedEntry({ ...selectedEntry, title, text: editText, content: editText });
    setLeavingEdit(false);
    setEditingEntry(false);
  }

  // Leaving an edit part way used to drop it without a word.
  function leaveEdit(then: () => void) {
    const changed = !!selectedEntry && editingEntry
      && (editText !== (selectedEntry.text || selectedEntry.content || "") || editTitle.trim() !== (selectedEntry.title || ""));
    if (changed && !leavingEdit) { setLeavingEdit(true); return; }
    setLeavingEdit(false);
    setEditingEntry(false);
    then();
  }

  // ─── Filtered entries ──────────────────────────────────────────────────────
  const filteredEntries = useMemo(() => filterEntries(entries, activeFilter), [entries, activeFilter]);
  const remaining = getRemainingEntries(tier as "free" | "mid");
  const nextMonthStart = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
    .toLocaleDateString("en-US", { month: "long", day: "numeric" });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const todayPrompt = useMemo(() => selectPrompt(promptContext), [view]);

  // Check if today's entry already exists
  const todayEntry = useMemo(() => {
    const todayStr = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
    return entries.find((e) => {
      const d = e.created_at || e.date;
      return d && new Date(d).toLocaleDateString("en-CA") === todayStr;
    }) || null;
  }, [entries]);

  // Also read again each time a page opens, so a page left open overnight
  // doesn't head today's writing with yesterday's date and Moon.
  /* eslint-disable react-hooks/exhaustive-deps */
  const composeDate = useMemo(() => {
    const d = new Date();
    return {
      day: d.getDate(),
      month: d.toLocaleDateString("en-US", { month: "long" }),
      weekday: d.toLocaleDateString("en-US", { weekday: "long" }),
      year: d.getFullYear(),
    };
  }, [view]);
  const composeMoonLabel = useMemo(() => getMoonPhase(new Date())?.label || "", [view]);
  /* eslint-enable react-hooks/exhaustive-deps */
  // The card pulled today, if one was. An older one is not "today's card".
  const todayCard = (() => {
    const p = pullHistory[0];
    if (!p || new Date(p.date).toLocaleDateString("en-CA") !== new Date().toLocaleDateString("en-CA")) return undefined;
    return p.cards?.find((c) => c.name)?.name;
  })();

  // ─── Shared feed ───────────────────────────────────────────────────────────
  // One chronological stream of journal entries + tarot pulls, classified by
  // type. Used by the home week-strip/calendar/stats/recent AND the All-entries
  // archive, so it lives above the per-view early returns.
  const classifyEntry = useCallback((e: JournalEntry): EntryType => {
    const pid = (e.prompt_id || "").toLowerCase();
    const pt = (e.prompt_text || e.prompt || "").toLowerCase();
    // "(free write)" is what a prompt-less entry stores; it used to count as
    // a prompt answer, so free writing was filed under the horoscope.
    if (pt === "(free write)") return "heavy";
    if (pid.includes("tarot") || pt.includes("tarot")) return "tarot";
    if (pid.includes("ritual") || pt.includes("ritual")) return "ritual";
    if (e.prompt_id || e.prompt_text || e.prompt) return "prompt";
    return "heavy";
  }, []);
  type FeedItem = { key: string; date: Date; type: EntryType; excerpt: string; entry: JournalEntry | null };
  const feed: FeedItem[] = useMemo(() => [
    ...entries.map((e, i) => ({
      key: `e${e.id || i}`,
      date: new Date(e.created_at || e.date || Date.now()),
      type: classifyEntry(e),
      excerpt: (e.text || e.content || "").trim(),
      entry: e,
    })),
    ...pullHistory.map((p, i) => ({
      key: `p${p.id || i}`,
      date: new Date(p.date),
      type: "tarot" as const,
      excerpt: p.notes?.trim() || (p.cards?.map((c) => c.name).filter(Boolean).join(", ")) || "Card pull",
      entry: null,
    })),
  ].filter((f) => !isNaN(f.date.getTime())).sort((a, b) => b.date.getTime() - a.date.getTime()), [entries, pullHistory, classifyEntry]);

  const closeCrisis = () => {
    setShowCrisisModal(false);
    if (burnAfterCrisisRef.current) {
      burnAfterCrisisRef.current = false;
      setBurnStage("burning");
    }
  };
  const crisisDialog = showCrisisModal ? <JournalCrisisDialog onClose={closeCrisis} /> : null;

  const renderView = () => {
  if (loading) {
    return <div className="flex-1 flex items-center justify-center"><div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" /></div>;
  }

  // ─── Welcome View ──────────────────────────────────────────────────────────
  // ─── Compose View ──────────────────────────────────────────────────────────
  if (view === "compose") {
    const wordCount = composeText.trim() ? composeText.trim().split(/\s+/).filter(Boolean).length : 0;
    const canSave = !!composeText.trim();
    return (
      <main className="jr min-h-full flex flex-col">
        <div className="max-w-lg lg:max-w-2xl mx-auto w-full flex flex-col flex-1 px-5">
        {/* Header — back · New entry / Burn after writing · Save / Burn */}
        <div className="jr-bar-top relative z-10">
          <button onClick={closeCompose} aria-label="Back" className="jr-round">{BACK}</button>
          <span className="av-title" style={{ fontSize: 19, color: isBurn ? "var(--jr-lead)" : "var(--foreground)" }}>{isBurn ? "Burn after writing" : "New entry"}</span>
          <button onClick={saveEntry} disabled={!canSave} className="jr-pill jr-solid" style={isBurn ? { background: "#a5451d", color: "#fff5ee", borderColor: "#a5451d" } : undefined}>
            {isBurn ? "Burn" : "Save"}
          </button>
        </div>

        {/* Burn ambiance — warm bottom glow + rising embers while burn mode is on */}
        {isBurn && (
          <>
            <div aria-hidden className="absolute inset-0 pointer-events-none z-0" style={{ background: "radial-gradient(120% 68% at 50% 122%, rgba(74,36,16,0.92) 0%, rgba(42,20,9,0.55) 34%, transparent 68%)" }} />
            <div aria-hidden className="absolute inset-0 pointer-events-none overflow-hidden z-0">
              {[[8,4,7,0],[18,3,6,1.2],[27,5,8,0.4],[38,3,7,2.1],[47,4,6,0.8],[55,3,8,1.6],[63,5,7,0.2],[72,3,6,2.6],[80,4,8,1.0],[88,3,7,1.8],[14,2,9,3.0],[34,2,10,2.3],[60,2,9,0.6],[84,2,10,3.4]].map((p, i) => (
                <span key={i} className="absolute rounded-full" style={{ left: `${p[0]}%`, bottom: -12, width: p[1], height: p[1], background: "#ffb066", boxShadow: `0 0 ${p[1] * 2}px ${Math.max(1, Math.round(p[1] / 2))}px rgba(233,112,52,0.75)`, animation: `jt-ember ${p[2]}s ease-in ${p[3]}s infinite` }} />
              ))}
            </div>
          </>
        )}

        <div ref={composeScrollRef} className="av flex-1 content-start pb-28 relative z-[1]">
          {saveError && (
            <p role="alert" className="text-[13px] leading-relaxed rounded-2xl px-4 py-3 mb-4 mt-0" style={{ background: "var(--background-card)", border: "0.5px solid var(--oxblood-light)", color: "var(--foreground)" }}>{saveError}</p>
          )}
          {draftBack && !isBurn && !saveError && (
            <div role="status" className="flex items-center gap-3 text-[13px] leading-relaxed rounded-2xl px-4 py-2 mb-4" style={{ background: "var(--background-card)", border: "0.5px solid var(--border-card)", color: "var(--foreground-secondary)" }}>
              <span className="flex-1">Here&rsquo;s what you were writing.{draftBack.hadPhoto ? " The photo needs adding again." : ""}</span>
              <button
                onClick={() => draftBack.confirming ? startFresh() : setDraftBack({ ...draftBack, confirming: true })}
                className="min-h-[44px] px-2 font-semibold underline underline-offset-2"
                style={{ color: "var(--journal-accent)" }}
              >
                {draftBack.confirming ? "Erase it?" : "Start fresh"}
              </button>
            </div>
          )}
          {/* The day and its Moon */}
          <Panel tone="hero">
            <Stars />
            <div className="jr-dated">
              <MoonOn date={new Date()} size={76} className="av-glow" />
              <div>
                <p className="av-kicker">{composeDate.weekday}</p>
                <p className="av-name av-big">{composeDate.month} {composeDate.day}</p>
                <p className="av-soft">{[composeMoonLabel, todayCard && `Today’s card · ${todayCard}`].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
          </Panel>

          {currentPrompt && (
            <Panel tone="foryou">
              <div className="av-kicker">Today&rsquo;s prompt</div>
              <p className="jr-prompt">{currentPrompt.text}</p>
              <div className="jr-ideas">
                {promptCycleCount < 2 && <button onClick={cyclePrompt}>Different prompt</button>}
                <button onClick={goFreeWrite}>Write something else</button>
              </div>
            </Panel>
          )}
          {aiPromptLoading && (
            <div className="flex items-center gap-2 px-1" role="status">
              <div className="w-3 h-3 border rounded-full animate-spin" style={{ borderColor: "color-mix(in srgb, var(--jr-lead) 40%, transparent)", borderTopColor: "var(--jr-lead)" }} />
              <span className="text-[14px]" style={{ color: "var(--foreground-secondary)" }}>Personalizing your prompt…</span>
            </div>
          )}

          {/* The page */}
          <Panel tone="yourday">
            <input
              value={composeTitle}
              onChange={(e) => setComposeTitle(e.target.value)}
              placeholder={`Give ${timeWord} a title…`}
              aria-label="Entry title"
              className="jr-name"
            />
            {!composeTitle && !composeText && (
              <div className="jr-ideas">
                {titleIdeas(timeWord).map((t) => (
                  <button key={t} type="button" onClick={() => setComposeTitle(t)}>{t}</button>
                ))}
              </div>
            )}
            <textarea
              ref={textareaRef}
              value={composeText}
              onChange={(e) => {
                setComposeText(e.target.value);
                // Emptied on purpose: don't bring it back next time.
                if (!e.target.value.trim()) clearDraft();
              }}
              placeholder={`Let the words come — whatever's on your mind ${timeWord}…`}
              aria-label="Journal entry"
              className="jr-words"
              /* 16px: below it iOS zooms the page in on focus and leaves it zoomed. */
              style={{ minHeight: 180, fontSize: 16, lineHeight: 1.7 }}
            />

            {/* Attached photo preview */}
            {composeImage && (
              <div className="mt-4 relative inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={composeImage} alt="Attached to entry" style={{ maxHeight: 220, maxWidth: "100%", borderRadius: 14, display: "block" }} />
                <button
                  type="button"
                  onClick={() => setComposeImage(null)}
                  aria-label="Remove photo"
                  className="absolute top-2 right-2 w-11 h-11 rounded-full flex items-center justify-center text-xl"
                  style={{ background: "rgba(20,17,14,0.72)", color: "#fff", border: "none", lineHeight: 1 }}
                >
                  ×
                </button>
              </div>
            )}

            {/* Photo and word count. In burn mode nothing is kept, so neither shows. */}
            {!isBurn && (
              <div className="jr-sheet-foot">
                <button type="button" onClick={() => fileInputRef.current?.click()} className="jr-pill">
                  {composeImage ? "Change photo" : "Add photo"}
                </button>
                {(photoProblem || composeImage) && (
                  <span role={photoProblem ? "alert" : undefined} style={photoProblem ? { color: "var(--foreground)" } : undefined}>
                    {photoProblem || "Photos stay on this device only."}
                  </span>
                )}
                <span className="ml-auto">{wordCount} {wordCount === 1 ? "word" : "words"}</span>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={onPickJournalPhoto} className="hidden" />
              </div>
            )}
          </Panel>

          {/* MOOD */}
          <Panel tone="good">
            <h2 className="av-title" style={{ fontSize: 21 }}>How {timeWord} feels</h2>
            <div className="jr-moods">
              {MOOD_PALETTE.map((m) => (
                <button
                  key={m.word}
                  aria-pressed={selectedMoods.includes(m.word)}
                  onClick={() => setSelectedMoods((prev) => prev.includes(m.word) ? prev.filter((x) => x !== m.word) : [...prev, m.word])}
                >
                  {m.word}
                </button>
              ))}
            </div>
          </Panel>

          {/* BURN MODE */}
          <Panel tone="hold">
            <button type="button" onClick={() => setIsBurn((v) => !v)} aria-pressed={isBurn} className="jr-burn">
              <span className="flex-1 min-w-0">
                <span className="av-name block">Burn mode</span>
                <span className="av-soft block mt-1">Sometimes, you need to get things out and then not ever see it again. Use burn mode to release it.</span>
              </span>
              <span className="jr-switch" aria-hidden="true"><i /></span>
            </button>
          </Panel>
        </div>

        {/* Mic FAB — opens the voice-to-text listening sheet */}
        {voiceSupported && !listening && burnStage === "idle" && (
          <button
            type="button"
            onClick={startListening}
            aria-label="Voice to text"
            className="fixed right-[18px] z-[30] w-14 h-14 rounded-full flex items-center justify-center"
            style={{ bottom: 98, boxShadow: "0 8px 22px -6px rgba(0,0,0,0.5)", background: isBurn ? "linear-gradient(180deg,#c46733,#a5451d)" : "var(--journal-accent)" }}
          >
            <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke={isBurn ? "#fdf1e6" : "var(--journal-on-accent)"} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><path d="M12 19v3" /></svg>
          </button>
        )}

        {/* Listening sheet — voice-to-text */}
        {listening && (
          <div className="jt-overlay fixed inset-0 z-[45] flex items-end" style={{ background: "rgba(8,6,10,0.55)", backdropFilter: "blur(3px)" }} onClick={stopListening}>
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full box-border px-[22px] pt-4 pb-[30px]"
              style={{ background: "var(--background-card)", borderTopLeftRadius: 26, borderTopRightRadius: 26, borderTop: "0.5px solid var(--border-card)", boxShadow: "0 -14px 40px -18px rgba(0,0,0,0.6)", animation: "jt-push 0.3s cubic-bezier(0.22,1,0.36,1)" }}
            >
              <div className="mx-auto mb-5 rounded-full" style={{ width: 40, height: 4, background: "color-mix(in srgb, var(--foreground) 12%, transparent)" }} />
              <div className="flex flex-col items-center gap-[5px] mb-5">
                <div className="relative flex items-center justify-center mb-2" style={{ width: 76, height: 76 }}>
                  <div className="absolute rounded-full" style={{ inset: 6, background: "var(--journal-accent)", opacity: 0.35, animation: "jt-pulse 1.6s ease-out infinite" }} />
                  <div className="absolute rounded-full" style={{ inset: 6, background: "var(--journal-accent)", opacity: 0.35, animation: "jt-pulse 1.6s ease-out 0.8s infinite" }} />
                  <div className="relative rounded-full flex items-center justify-center" style={{ width: 60, height: 60, background: "var(--journal-accent)" }}>
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--journal-on-accent)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><path d="M12 19v3" /></svg>
                  </div>
                </div>
                <div role="status" style={{ fontFamily: "var(--font-heading)", fontSize: 20, color: "var(--foreground)" }}>{isRecording ? "Listening\u2026" : voiceProblem ? "Not listening" : "Paused"}</div>
                <div className="text-[12px] text-center" style={{ color: "var(--foreground-muted)" }}>
                  {isRecording ? "Speak naturally, and tap stop when you\u2019re done." : voiceProblem || "It stops by itself after a silence. What you said is in your entry."}
                </div>
                {!isRecording && (
                  <button onClick={resumeListening} className="mt-1 px-4 min-h-[44px] rounded-full text-[12px] font-semibold" style={{ border: "0.5px solid var(--border-card)", color: "var(--foreground)" }}>
                    {voiceProblem ? "Try again" : "Keep talking"}
                  </button>
                )}
              </div>
              <div className="flex items-center justify-center gap-[5px] mb-[22px]" style={{ height: 44 }}>
                {Array.from({ length: 9 }).map((_, i) => {
                  const dur = (0.62 + (i % 4) * 0.13).toFixed(2);
                  const del = ((i % 5) * 0.09).toFixed(2);
                  const h = 16 + (i % 3) * 7;
                  return <span key={i} className="inline-block rounded-full" style={{ width: 4, height: h, background: "var(--journal-accent)", transformOrigin: "center", animation: `jt-bar ${dur}s ease-in-out ${del}s infinite` }} />;
                })}
              </div>
              <div className="flex gap-3">
                <button onClick={cancelListening} className="flex-1 py-3.5 rounded-full text-[12px] font-bold uppercase" style={{ letterSpacing: "0.08em", border: "0.5px solid var(--border-card)", background: "color-mix(in srgb, var(--foreground) 5%, transparent)", color: "var(--foreground)" }}>Cancel</button>
                <button onClick={stopListening} className="py-3.5 rounded-full text-[12px] font-extrabold uppercase" style={{ flex: "2 1 0", letterSpacing: "0.08em", border: "none", background: "var(--journal-accent)", color: "var(--journal-on-accent)" }}>Stop &amp; insert</button>
              </div>
            </div>
          </div>
        )}

        {/* Burn ceremony — the written page itself burns (components/journal/BurnCeremony) */}
        {burnStage === "burning" && (
          <BurnCeremony
            text={composeText}
            title={composeTitle}
            onBurnt={() => {
              // Gone from memory as well as the screen.
              setComposeText("");
              setComposeTitle("");
              setSelectedMoods([]);
              setBurnStage("gone");
            }}
            onCancel={() => setBurnStage("idle")}
          />
        )}

        {/* Release screen — "You are released." */}
        {burnStage === "gone" && (
          <div className="jt-overlay fixed inset-0 z-[80] flex flex-col items-center justify-center px-10 text-center" style={{ background: "#0a0604" }}>
            <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(110% 68% at 50% 46%, rgba(96,44,18,0.55), transparent 62%)", animation: "jt-glowfade 2.4s ease-out both" }} />
            <div className="relative" style={{ fontFamily: "var(--font-script)", fontSize: 40, lineHeight: 1.08, color: "#e8965a", marginBottom: 16, animation: "jt-fade-in 1.3s ease-out 0.45s both" }}>You are released.</div>
            <p className="relative m-0 mb-10" style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 17, lineHeight: 1.5, color: "#d8ceb6", maxWidth: 270, textWrap: "pretty", animation: "jt-fade-in 1.3s ease-out 0.85s both" }}>Carried off with the smoke. Nothing was kept, and nothing is owed.</p>
            <div className="relative flex flex-col gap-3 w-full" style={{ maxWidth: 260, animation: "jt-fade-in 1.2s ease-out 1.4s both" }}>
              <button onClick={resetBurn} className="w-full py-3.5 rounded-full text-[12px] font-bold uppercase" style={{ letterSpacing: "0.1em", border: "0.5px solid rgba(255,180,120,0.28)", background: "transparent", color: "#e8b48a" }}>Write another</button>
              <button onClick={closeCompose} className="w-full py-3.5 rounded-full text-[12px] font-bold uppercase" style={{ letterSpacing: "0.1em", border: "none", background: "rgba(255,240,220,0.08)", color: "#b78d63" }}>Done</button>
            </div>
          </div>
        )}

        {PaywallModal}
        </div>{/* close max-w-lg wrapper */}
      </main>
    );
  }

  // ─── Entry Detail View ─────────────────────────────────────────────────────
  if (view === "entry" && selectedEntry) {
    const entryText = selectedEntry.text || selectedEntry.content || "";
    const tags = selectedEntry.tags;

    const entryDate = new Date(selectedEntry.created_at || selectedEntry.date);
    const eMonth = entryDate.toLocaleDateString("en-US", { month: "long" });
    const eWeekday = entryDate.toLocaleDateString("en-US", { weekday: "long" });
    const planetDay = tags?.planetaryDay ? `${/^(Sun|Moon)$/.test(tags.planetaryDay) ? "the " : ""}${tags.planetaryDay}’s day` : "";
    // Entries brought in from elsewhere say "unknown"; the date still tells.
    const moonLabel = tags?.moonPhase && tags.moonPhase !== "unknown"
      ? tags.moonPhase.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
      : (getMoonPhase(entryDate)?.label || "");
    const moods = (selectedEntry.mood || "").split(",").map((m) => m.trim()).filter(Boolean);

    return (
      <main className="jr min-h-full flex flex-col">
        <div className="max-w-lg lg:max-w-2xl mx-auto w-full flex flex-col flex-1 px-5">
        {/* Header — back · Edit/Delete */}
        <div className="jr-bar-top">
          <button onClick={() => leaveEdit(() => { setConfirmingDelete(false); setView(cameFrom); })} aria-label="Back" className="jr-round">{BACK}</button>
          <div>
            {editingEntry ? (
              <>
                <button onClick={() => leaveEdit(() => {})} className="jr-pill">{leavingEdit ? "Leave without saving" : "Cancel"}</button>
                <button onClick={handleSaveEdit} disabled={!editText.trim()} className="jr-pill jr-solid">Save</button>
              </>
            ) : confirmingDelete ? (
              <>
                <button onClick={() => setConfirmingDelete(false)} className="jr-pill">Cancel</button>
                <button onClick={handleDeleteEntry} className="jr-pill" style={{ background: "#8a2c1c", borderColor: "#8a2c1c", color: "#fff5ee" }}>Delete for good?</button>
              </>
            ) : (
              <>
                <button onClick={() => { setEditText(entryText); setEditTitle(selectedEntry.title || ""); setLeavingEdit(false); setEditingEntry(true); }} className="jr-pill">Edit</button>
                <button onClick={() => setConfirmingDelete(true)} aria-label="Delete" className="jr-round">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /></svg>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="av pb-10">
          <Panel tone="hero">
            <Stars />
            <div className="jr-dated">
              <MoonOn date={entryDate} size={92} className="av-glow" />
              <div>
                <p className="av-kicker">{eWeekday}{planetDay && `, ${planetDay}`}</p>
                <p className="av-name av-big">{eMonth} {entryDate.getDate()}</p>
                <p className="av-soft">{entryDate.getFullYear()}{moonLabel && ` · ${moonLabel}`}</p>
              </div>
            </div>
          </Panel>

          {selectedEntry.prompt_text && (
            <Panel tone="foryou">
              <p className="av-kicker">You were asked</p>
              <p className="jr-prompt">{selectedEntry.prompt_text}</p>
            </Panel>
          )}

          <Panel tone="yourday">
            {editingEntry && (
              <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Add a title" aria-label="Entry title" className="jr-name mb-4" />
            )}
            {selectedEntry.title && !editingEntry && <h1 className="jr-name" style={{ marginBottom: 16 }}>{selectedEntry.title}</h1>}
            {selectedEntry.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selectedEntry.image} alt="Entry photo" style={{ width: "100%", borderRadius: 14, marginBottom: 16, display: "block" }} />
            )}
            {editingEntry && saveError && (
              <p role="alert" className="av-soft" style={{ color: "var(--foreground)", fontWeight: 600, marginBottom: 12 }}>{saveError}</p>
            )}
            {editingEntry ? (
              <textarea value={editText} onChange={(e) => setEditText(e.target.value)} aria-label="Edit journal entry" className="jr-words" style={{ minHeight: 240, marginTop: 0, fontSize: 16, lineHeight: 1.7 }} autoFocus />
            ) : (
              <p className="jr-read">{entryText}</p>
            )}
          </Panel>

          {moods.length > 0 && (
            <Panel tone="good">
              <h2 className="av-title" style={{ fontSize: 21 }}>How it felt</h2>
              <div className="jr-moods">{moods.map((mo) => <span key={mo}>{mo}</span>)}</div>
            </Panel>
          )}
        </div>
        </div>{/* close max-w-lg wrapper */}
      </main>
    );
  }

  const goTab = (t: JournalTab) => {
    if (t === "all") { setAllFilter("all"); setAllDay(null); }
    setView(t);
  };
  const paid = !tierLoading && tier !== "free";
  const row = (f: FeedItem) => (
    <EntryRow key={f.key} date={f.date} kind={TYPE_LABEL[f.type]} color={TYPE_COLOR[f.type]} title={f.entry?.title} excerpt={f.excerpt}
      onOpen={() => { if (f.entry) openEntry(f.entry); else router.push("/tarot#your-readings"); }} />
  );

  // ─── Patterns View ─────────────────────────────────────────────────────────
  if (view === "patterns") {
    return (
      <main className="jr min-h-full max-w-lg lg:max-w-5xl mx-auto w-full px-5 pt-4 pb-10">
        <JournalHeader tab="patterns" onTab={goTab} patterns={paid} />
        <PatternsPage
          shown={patterns.shown} hidden={patterns.hidden} written={entries.length}
          onOpen={(id) => { const e = entries.find((x) => x.id === id); if (e) openEntry(e); }}
          onHide={(id) => { hidePattern(id); setPatternsHidden((n) => n + 1); }}
          onShowHidden={() => { showHiddenPatterns(); setPatternsHidden((n) => n + 1); }}
        />
      </main>
    );
  }

  // ─── All Entries View — archive grouped by month, filterable by type ────────
  if (view === "all") {
    const allFiltered = feed.filter((f) => (allFilter === "all" || f.type === allFilter) && (!allDay || f.date.toDateString() === allDay));
    // Group by "Month Year", preserving the feed's newest-first order.
    const months = new Map<string, FeedItem[]>();
    allFiltered.forEach((f) => {
      const key = f.date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      months.set(key, [...(months.get(key) ?? []), f]);
    });
    const filterChips: ("all" | EntryType)[] = ["all", "ritual", "tarot", "prompt", "heavy"];
    const chipLabel: Record<string, string> = { all: "All", ritual: "Ritual", tarot: "Tarot", prompt: "Prompt", heavy: "Free" };
    const thisYear = ` ${new Date().getFullYear()}`;
    return (
      <main className="jr min-h-full max-w-lg lg:max-w-5xl mx-auto w-full px-5 pt-4 pb-10">
        <JournalHeader tab="all" onTab={goTab} patterns={paid} />
        <div className="av-chips" role="group" aria-label="Show">
          {allDay && (
            <button type="button" aria-pressed="true" aria-label="Show every day" onClick={() => setAllDay(null)}>
              {new Date(allDay).toLocaleDateString("en-US", { month: "long", day: "numeric" })} ×
            </button>
          )}
          {filterChips.map((k) => (
            <button key={k} type="button" aria-pressed={allFilter === k} onClick={() => setAllFilter(k)}>{chipLabel[k]}</button>
          ))}
        </div>
        <div className="av">
          {allFiltered.length === 0 ? (
            <Panel tone="yourday"><p className="av-body">{feed.length === 0 ? "Nothing here yet. Your first entry starts on Today." : "No entries of this kind yet."}</p></Panel>
          ) : [...months].map(([month, items], i) => (
            <Panel key={month} tone={(["yourday", "foryou", "good"] as const)[i % 3]}>
              <div className="jr-panel-head">
                <h2 className="av-title">{month.endsWith(thisYear) ? month.slice(0, -thisYear.length) : month}</h2>
                <span className="av-soft">{items.length} {items.length === 1 ? "entry" : "entries"}</span>
              </div>
              <ul className="jr-list">{items.map(row)}</ul>
            </Panel>
          ))}
        </div>
      </main>
    );
  }

  // ─── Today (default) ───────────────────────────────────────────────────────
  const nowD = new Date();
  const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  /** A day's one entry, or the list when it holds more than one thing. */
  const openDay = (day: Date, things: FeedItem[]) => {
    if (things.length === 1 && things[0].entry) { openEntry(things[0].entry); return; }
    setAllFilter("all"); setAllDay(day.toDateString()); setView("all");
  };

  // week strip — Sunday…Saturday of the current week
  const weekStart = new Date(nowD); weekStart.setDate(nowD.getDate() - nowD.getDay());
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weekStrip = DOW.map((dow, i) => {
    const d = new Date(weekStart); d.setDate(weekStart.getDate() + i);
    return { dow, d, things: feed.filter((f) => sameDay(f.date, d)) };
  });

  // month calendar — calOffset steps through months (0 = current, prev/next chevrons)
  const calDate = new Date(nowD.getFullYear(), nowD.getMonth() + calOffset, 1);
  const mYear = calDate.getFullYear(), mMonth = calDate.getMonth();
  const firstDow = new Date(mYear, mMonth, 1).getDay();
  const daysInMonth = new Date(mYear, mMonth + 1, 0).getDate();
  const byDay: Record<number, FeedItem[]> = {};
  feed.forEach((f) => { if (f.date.getFullYear() === mYear && f.date.getMonth() === mMonth) (byDay[f.date.getDate()] ??= []).push(f); });
  const daysKept = Object.keys(byDay).length;
  const monthName = calDate.toLocaleDateString("en-US", mYear === nowD.getFullYear() ? { month: "long" } : { month: "long", year: "numeric" });
  const isCurrentMonth = calOffset === 0;

  const counts: Record<EntryType, number> = { ritual: 0, tarot: 0, prompt: 0, heavy: 0 };
  feed.forEach((f) => { counts[f.type]++; });
  const kinds: EntryType[] = ["ritual", "tarot", "prompt", "heavy"];
  const kindsMany: Record<EntryType, string> = { ritual: "From your rituals", tarot: "From your Tarot pulls", prompt: "From prompts", heavy: "Free writing" };

  // Counts this month's entries. It says nothing about how they feel: it used
  // to call every one a "bright day", including the worst days someone had.
  const monthCount = feed.filter((f) => f.date.getFullYear() === nowD.getFullYear() && f.date.getMonth() === nowD.getMonth()).length;
  const recent = feed.slice(0, 4);
  const promptText = currentPrompt?.text || todayPrompt?.text || "What are you ready to set down before the new moon?";

  return (
    <main className="jr min-h-full max-w-lg lg:max-w-5xl mx-auto w-full px-5 pt-4 pb-10">
      <JournalHeader tab="home" onTab={goTab} patterns={paid} />

      {loadFailed && (
        <div role="alert" className="av" style={{ marginBottom: 14 }}>
          <Panel tone="yourday">
            <p className="av-body">Your journal did not load. What you&rsquo;ve written is still in your account.</p>
            <button onClick={() => { setLoading(true); setLoadTry((n) => n + 1); }} className="jr-pill" style={{ marginTop: 12 }}>Try again</button>
          </Panel>
        </div>
      )}

      {/* On a laptop: writing on the left, the month and the counts on the
          right. On a phone the order classes keep one column. */}
      <div className="av jr-home">
        <div className="contents lg:grid lg:gap-[18px]">
          <Panel tone="hero" className="order-1">
            <Stars />
            <div className="jr-hero-top">
              <MoonOn date={nowD} size={92} className="av-glow" />
              <div>
                <h2 className="av-kicker">Today&rsquo;s prompt</h2>
                <p className="av-name">{nowD.toLocaleDateString("en-US", { month: "long", day: "numeric" })}</p>
                <p className="av-soft">{composeMoonLabel}</p>
                {todayCard && <div className="jr-chips"><span>Today&rsquo;s card · {todayCard}</span></div>}
              </div>
            </div>
            <p className="jr-ask">{promptText}</p>
            <button onClick={startCompose} className="jr-main">Begin writing</button>
            {/* The Free limit, said where it stops them. The button used to do
                nothing at all once the month's entries were used up. */}
            {remaining === 0 && (
              <p role="status" className="av-soft" style={{ marginTop: 12 }}>
                You&rsquo;ve written all {FREE_MONTHLY_CAP} of this month&rsquo;s free entries. You can write again on {nextMonthStart},
                or keep going now with Mapped+.
              </p>
            )}
            <div className="jr-days">
              {weekStrip.map(({ dow, d, things }) => {
                const today = sameDay(d, nowD) ? "date" as const : undefined;
                const inside = (
                  <>
                    <span className="av-dow">{dow}</span>
                    <span className="av-num">{d.getDate()}</span>
                    <span className="jr-dot" style={{ background: things.length ? TYPE_COLOR[things[0].type] : "transparent" }} />
                  </>
                );
                return things.length
                  ? <button key={dow} type="button" aria-current={today} aria-label={`${d.toLocaleDateString("en-US", { weekday: "long" })}, ${things.length} ${things.length === 1 ? "entry" : "entries"}`} onClick={() => openDay(d, things)}>{inside}</button>
                  : <div key={dow} aria-current={today}>{inside}</div>;
              })}
            </div>
          </Panel>

          {/* MORNING / EVENING */}
          <div className="av-pair order-2">
            <button type="button" onClick={startCompose} data-panel="good" className="av-panel jr-half">
              <PlanetArt planet="Sun" size={58} />
              <span className="av-name block">Morning intention</span>
              <span className="av-soft block mt-1">Set the day</span>
            </button>
            <button type="button" onClick={startCompose} data-panel="foryou" className="av-panel jr-half">
              <PlanetArt planet="Moon" size={58} />
              <span className="av-name block">Evening reflection</span>
              <span className="av-soft block mt-1">Unwind and release</span>
            </button>
          </div>

          {/* RECENT */}
          {!(recent.length === 0 && loadFailed) && (
            <Panel tone="yourday" className="order-5">
              <div className="jr-panel-head">
                <h2 className="av-title">Recent</h2>
                {feed.length > 0 && <button type="button" onClick={() => goTab("all")} className="jr-link">All entries</button>}
              </div>
              {recent.length === 0
                ? <p className="av-body">No entries yet. Your first reflection starts above.</p>
                : <ul className="jr-list">{recent.map(row)}</ul>}
            </Panel>
          )}
        </div>

        <div className="contents lg:grid lg:gap-[18px]">
          {/* THE MONTH */}
          <Panel tone="week" className="av-calendar order-3">
            <div className="av-turn">
              <div className="min-w-0 pl-1.5">
                <h2 className="av-title">{monthName}</h2>
                <p className="av-soft">{daysKept} {daysKept === 1 ? "day" : "days"} kept</p>
              </div>
              <div className="jr-turns">
                <button onClick={() => setCalOffset((o) => o - 1)} aria-label="Previous month">‹</button>
                <button onClick={() => setCalOffset((o) => Math.min(0, o + 1))} aria-label="Next month" disabled={isCurrentMonth}>›</button>
              </div>
            </div>
            <div className="av-grid">
              {DOW.map((w) => <span key={w} className="av-dow">{w[0]}</span>)}
              {/* Blank squares before the 1st are spacing, not buttons. */}
              {Array.from({ length: firstDow }, (_, i) => <span key={`b${i}`} aria-hidden="true" />)}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const n = i + 1, things = byDay[n] ?? [];
                return (
                  <button key={n} type="button" className="av-day" disabled={!things.length} data-kept={things.length || undefined}
                    aria-current={isCurrentMonth && n === nowD.getDate() ? "date" : undefined}
                    aria-label={things.length ? `${monthName} ${n}, ${things.length} ${things.length === 1 ? "entry" : "entries"}` : undefined}
                    onClick={() => openDay(new Date(mYear, mMonth, n), things)}>
                    <span className="av-num">{n}</span>
                    <span className="jr-dot" style={{ background: things.length ? TYPE_COLOR[things[0].type] : "transparent" }} />
                  </button>
                );
              })}
            </div>
            <div className="jr-key">
              {([["Ritual", "ritual"], ["Tarot", "tarot"], ["Prompt", "prompt"], ["Free", "heavy"]] as [string, EntryType][]).map(([label, t]) => (
                <span key={t}><i className="jr-dot" style={{ background: TYPE_COLOR[t] }} />{label}</span>
              ))}
            </div>
          </Panel>

          {/* SO FAR */}
          <Panel tone="hold" className="order-4">
            <h2 className="av-kicker">Your journal, so far</h2>
            <p className="jr-total" style={{ marginTop: 8 }}><b>{feed.length}</b> <span className="av-name">{feed.length === 1 ? "entry" : "entries"} kept</span></p>
            {monthCount >= 5 && <p className="av-soft" style={{ marginTop: 6 }}>{monthCount} of them this month. You keep making room for this.</p>}
            <ul className="jr-kinds">
              {kinds.map((t) => (
                <li key={t}>
                  <span>{kindsMany[t]}</span>
                  <span className="jr-bar" aria-hidden="true"><i style={{ width: `${feed.length ? Math.round((counts[t] / feed.length) * 100) : 0}%`, background: TYPE_COLOR[t] }} /></span>
                  <b>{counts[t]}</b>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
      {/* Without this the paywall opened from here was never drawn. */}
      {PaywallModal}
    </main>
  );
  };

  return (
    <>
      <div ref={topRef} hidden />
      {renderView()}
      {crisisDialog}
    </>
  );
}
