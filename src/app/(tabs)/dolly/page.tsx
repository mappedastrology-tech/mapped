"use client";

/**
 * Dolly Tab — AI life coach powered by Claude + your full chart.
 *
 * Streaming chat interface. Dolly knows your birth chart, current transits,
 * and the people in your Maps. Every chat auto-saves to Supabase on its own.
 */

import { useEffect, useState, useRef, useCallback } from "react";
import { readEvents } from "@/lib/eventStream";
import { localDay } from "@/lib/localDay";
import { supabase } from "@/lib/supabase";
import { greetingFor, firstNameOf, dayPart } from "@/lib/greeting";
import { authedFetch } from "@/lib/authedFetch";
import { usePaywall } from "@/hooks/usePaywall";
import { useTier } from "@/components/TierProvider";
import TrialNote from "@/components/TrialNote";
import AiConsentScreen from "@/components/AiConsentScreen";
import { readAiConsent, type AiConsentState } from "@/lib/aiConsent";
import { incrementDollyUsage } from "@/lib/tier";
import { getCachedLocation, fetchUserLocation } from "@/lib/userLocation";
import DollyAvatar from "@/components/DollyAvatar";
import { STARTER_PROMPTS } from "@/lib/dollyStarters";
import { gatherCrossFeatureContext } from "@/lib/dollyCrossFeature";
import { useStickToBottom } from "@/lib/useStickToBottom";
import { AI_UPGRADE_MESSAGE } from "@/lib/ai/messages";
import { detectCrisis, mightNeedSupport, crisisAnnouncement } from "@/lib/crisis";
import CrisisCard from "@/components/CrisisCard";
import ReportReplyButton from "@/components/ReportReplyButton";
import { useDialogKeys } from "@/lib/useDialogKeys";
import { useKeyboardInset } from "@/lib/useKeyboardInset";
import { parseDollyReply, dollyBody, type DollyTagKind } from "@/lib/dollyReply";
import { getMoonPhaseLabel, getCurrentMoonSign } from "@/lib/astro/currentSky";
import { chartSystemFromRow, transitParams } from "@/lib/astro/vedic/system";
import { dollyChartFromRow, eitherSignsFromRow } from "@/lib/dollyChart";
import { localDayKey } from "@/lib/tarotJournal";
import {
  DOLLY_CHATS_TABLE, DOLLY_OLD_TABLE, isChatId, mergeChats, newChatId, putLocalChat, removeLocalChats,
  type DollyChat, type LocalChats,
} from "@/lib/dollyChats";
import type { ChartContext, ConnectionContext, TransitContext } from "@/lib/dollyContext";
import { certainChart } from "@/lib/dollyUntimed";
import { PROMPT_LIMITS } from "@/lib/ai/promptLimits";

/* ═══════════════════════════════════════════
   Types
   ═══════════════════════════════════════════ */

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  /**
   * A rule, not a reply.
   *
   * Hitting the daily limit, running out of this month's AI time, or not
   * being on a paid plan are all deliberate business rules — but they used to
   * arrive as `Something went wrong: <the server's message>` inside Dolly's
   * own plum speech bubble. So "Dolly comes with Mapped+" was delivered as a
   * malfunction spoken by the character, and a subscriber who hit their limit
   * was told the app was broken rather than that they had reached a limit.
   * That generates refund requests, not upgrades.
   *
   * Notices render as a plain system line instead, and never get a prefix.
   */
  notice?: boolean;
  /** Renders the local support card instead of any text. See lib/crisis.ts. */
  crisis?: boolean;
}

/* ═══════════════════════════════════════════
   Suggested prompts
   ═══════════════════════════════════════════ */



/**
 * Messages between memory folds. Three exchanges — enough to be worth a call,
 * and under the eight-message cap the memory route applies server-side.
 */
const FOLD_EVERY = 6;

/** Tallest the composer grows before it scrolls internally, in px. */
const COMPOSER_MAX_H = 180;

/** Long enough that a divider means "you came back", not "you paused". */
const GAP_MS = 60 * 60 * 1000;

/** "Today, 9:14 PM" / "Tue 14 Oct, 9:14 PM". */
function formatThreadStamp(ts: number): string {
  const d = new Date(ts);
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  if (sameDay) return `Today, ${time}`;
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}, ${time}`;
}

/**
 * Where a line of a reading came from — her chart, the live sky, or a card
 * she pulled. Two sets, because the same three kinds are drawn on two very
 * different surfaces.
 *
 * The old single map did not work as either. `chart` was --journal-accent
 * (#C9A961) and `sky` was --lavender (#9AA6C8): the same colour to the eye,
 * so "Saturn square Moon" and "Moon in Scorpio" carried indistinguishable
 * dots. `card` pointed at --rose, which is defined nowhere in the codebase
 * and so always fell through to its hardcoded pink — a colour from no
 * palette in Mapped.
 */

/** On the page: starter-card dots, on cream or on near-black. Theme-aware. */
const TYPE_COLOR: Record<DollyTagKind, string> = {
  chart: "var(--dl-src-chart)",
  sky: "var(--dl-src-sky)",
  card: "var(--dl-src-card)",
};

/**
 * Inside Dolly's bubble. Fixed, not theme-aware, because her bubble is dark
 * plum in BOTH themes — the light-theme values would be dark-on-dark there.
 * Measured against the gradient's midpoint: 6.8, 6.5 and 6.5 to 1.
 */
const TYPE_COLOR_ON_PLUM: Record<DollyTagKind, string> = {
  chart: "#c9a961",
  sky: "#9AA6C8",
  card: "#d99b7a",
};

/* ═══════════════════════════════════════════
   Component
   ═══════════════════════════════════════════ */

type PastConversation = DollyChat<Message>;

/** How many chats the list reads at a time. */
const HISTORY_PAGE = 50;

const OFFLINE_NOTE = "You're offline, so Dolly can't answer right now. Your question is saved. Try again when you're back.";

interface Sky {
  failed: boolean;
  chart: ChartContext | null;
  transits: TransitContext | null;
  connections: ConnectionContext[];
}


function readLocalChats(key: string): LocalChats<Message> {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

function writeLocalChats(key: string, chats: LocalChats<Message>) {
  try { localStorage.setItem(key, JSON.stringify(chats)); } catch { /* full or unavailable */ }
}

/** Return user-scoped Dolly conversations localStorage key. */
function getDollyLsKey(uid?: string | null): string {
  const base = "mapped:dolly-conversations";
  return uid ? `${base}:${uid}` : base;
}

/**
 * Cache of AI-generated chat summaries, so we summarize each chat only once.
 *
 * The key carries a version. v2 retires every title generated before replies
 * were stripped of their meta line — those were written from raw JSON and read
 * like it, and a cached bad title would otherwise never be revisited.
 */
function getDollySummaryKey(uid?: string | null): string {
  const base = "mapped:dolly-summaries:v2";
  return uid ? `${base}:${uid}` : base;
}

export default function DollyTab() {
  const { gateWithReason, PaywallModal, setShowPlans } = usePaywall();
  // iOS Safari resizes neither the layout viewport nor the WebView, so the
  // composer would sit under the keyboard. See useKeyboardInset.
  const keyboardInset = useKeyboardInset();
  const { tier, trial } = useTier();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [chart, setChart] = useState<ChartContext | null>(null);
  const [transits, setTransits] = useState<TransitContext | null>(null);
  const [connections, setConnections] = useState<ConnectionContext[]>([]);
  const [userName, setUserName] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  /** Whether this account has agreed to Dolly talking to the AI provider. */
  const [aiConsent, setAiConsent] = useState<AiConsentState>("unknown");
  /** Distinguishes "still reading" from "read, and they have not been asked". */
  const [consentChecked, setConsentChecked] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  /** What the live region says once a reply lands. See the region itself. */
  const [announcement, setAnnouncement] = useState("");
  /** Shown when the paywall is in its 24h cooldown — see handleSend. */
  const [upgradeNotice, setUpgradeNotice] = useState(false);
  /**
   * Which conversation is being turned into a PDF right now, if any.
   *
   * A key rather than a boolean, because the history list offers the same
   * action on every row and a shared flag would spin all forty of them.
   */
  const [savingTranscript, setSavingTranscript] = useState<string | null>(null);
  /** What to say about the last save — success, or why it didn't happen. */
  const [transcriptNote, setTranscriptNote] = useState<string | null>(null);

  // History drawer state
  const [showHistory, setShowHistory] = useState(false);
  const [showLeavePrompt, setShowLeavePrompt] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [pastConversations, setPastConversations] = useState<PastConversation[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  /** The account could not be read, so the list may be missing chats. */
  const [historyFailed, setHistoryFailed] = useState(false);
  /** How many are listed when the account has older ones, else null. */
  const [olderFrom, setOlderFrom] = useState<number | null>(null);
  const [viewingDay, setViewingDay] = useState<string | null>(null); // which day's chat is loaded
  /**
   * The delete about to happen, pending confirmation.
   *
   * Single delete used the browser's confirm(), which inside Capacitor renders
   * the system alert titled "localhost says…" — the app's own name for itself
   * leaking into the most alarming dialog it shows. Bulk delete had no
   * confirmation at all: one tap destroyed every selected reading with no
   * undo. Both now go through the sheet pattern this screen already uses.
   */
  const [pendingDelete, setPendingDelete] = useState<
    { kind: "one"; convo: PastConversation } | { kind: "many"; count: number } | null
  >(null);

  /** How far through `messages` the stored memory is up to date. */
  const foldedUpToRef = useRef(0);
  const leaveRef = useRef<HTMLDivElement>(null);
  const deleteRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  /** True when the 90s safety net fired, so a timeout can be told apart from
   *  the user starting a new chat — one deserves an explanation, one doesn't. */
  const timedOutRef = useRef(false);
  /** Stop was pressed, so what is on screen stays there. */
  const stoppedRef = useRef(false);
  // The chat on screen: its id and the day it began, set at its first message.
  // A ref, because a send and the save after it must agree on which chat they
  // belong to even if the reader has started another one in between.
  const chatRef = useRef<{ id: string; day: string } | null>(null);
  /** Saves and deletes run one after another, so an early save can't land
   *  after a later one, or bring back a chat that was just deleted. */
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  /** Chats deleted here, so an answer still arriving can't save one again. */
  const removedRef = useRef<Set<string>>(new Set());
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The question was refused for want of permission; ask it once that's given. */
  const askAfterConsentRef = useRef(false);

  // The thread follows new content only while the reader is already at the
  // bottom. Scroll up mid-reply and the position holds while Dolly keeps
  // generating underneath — see useStickToBottom for why scrollIntoView, which
  // this replaces, could never do that.
  const { ref: threadRef, pinned, scrollToBottom } = useStickToBottom<HTMLDivElement>(messages, messages.length > 0);

  /**
   * The chart, today's sky and the people on their map: what Dolly answers
   * from. `failed` means it exists but could not be read, which is not the
   * same as having no chart. Dolly answering without the chart reads as her
   * having forgotten it, so a send tries again first (see handleSend).
   */
  const skyFailedRef = useRef(false);
  const loadSky = useCallback(async (userId: string): Promise<Sky> => {
    const sky: Sky = { failed: false, chart: null, transits: null, connections: [] };
    const [mine, theirs] = await Promise.all([
      supabase.from("charts").select("*").eq("user_id", userId)
        .order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("connections")
        .select("name, relationship, category, big_three, planets, houses, unknown_time, birth_date, latitude, longitude, timezone")
        .eq("user_id", userId),
    ]);
    if (mine.error || theirs.error) {
      console.warn("Dolly could not read the chart or connections:", mine.error ?? theirs.error);
      sky.failed = true;
    }
    const chartData = mine.data;
    const system = chartData ? chartSystemFromRow(chartData) : undefined;

    if (chartData && system) {
      sky.chart = dollyChartFromRow(chartData) as ChartContext;
      setChart(sky.chart);
      setUserName(chartData.name || "");
      try {
        const loc = getCachedLocation(userId) ?? (await fetchUserLocation(userId));
        const res = await fetch("/api/transits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            // Without a birth time the Moon's place is a guess, and so is
            // anything today's sky makes to it.
            natalPlanets: certainChart(sky.chart).planets || [],
            natalHouses: certainChart(sky.chart).houses || [],
            transitDate: localDay(),
            latitude: chartData.latitude ?? loc?.lat,
            longitude: chartData.longitude ?? loc?.lng,
            ...transitParams(system),
          }),
        });
        if (res.ok) {
          sky.transits = await res.json();
          setTransits(sky.transits);
        }
      } catch (err) {
        console.error("Transit fetch for Dolly:", err);
      }
    }

    sky.connections = (theirs.data ?? []).map((c) => ({
      name: c.name,
      relationship: c.relationship,
      category: c.category,
      bigThree: c.big_three,
      planets: c.planets,
      houses: c.houses,
      unknownTime: !!c.unknown_time,
      eitherSign: c.unknown_time ? eitherSignsFromRow(c, system) : null,
    }));
    setConnections(sky.connections);
    skyFailedRef.current = sky.failed;
    return sky;
  }, []);

  // Load chart data, transits, connections, and saved conversation
  useEffect(() => {
    async function loadContext() {
      let userId: string | null = null;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          userId = session.user.id;
          setCurrentUserId(userId);
        }
      } catch { /* continue without auth */ }

      if (!userId) {
        // Try loading from sessionStorage chart
        try {
          const saved = typeof window !== "undefined" ? sessionStorage.getItem("chartResult") : null;
          if (saved) {
            const parsed = JSON.parse(saved);
            setChart({
              bigThree: parsed.bigThree,
              planets: parsed.planets,
              houses: parsed.houses,
              specialPoints: parsed.specialPoints || parsed.special_points,
              birthDate: parsed.birthDate || parsed.birth_date,
              birthTime: parsed.birthTime || parsed.birth_time,
            });
            setUserName(parsed.name || "");
          }
        } catch { /* ignore */ }
        setIsLoading(false);

        // Check for "Go deeper" context even without auth
        try {
          const ctx = sessionStorage.getItem("dolly-context");
          if (ctx) {
            sessionStorage.removeItem("dolly-context");
            setPendingContext(ctx);
          }
        } catch { /* ignore */ }
        return;
      }

      await loadSky(userId);

      // Start fresh each time — don't auto-load previous conversations.
      // History is browsable via the chat list.
      setIsLoading(false);

      // Check if we were sent here with context (e.g., "Go deeper" from horoscope)
      try {
        const ctx = sessionStorage.getItem("dolly-context");
        if (ctx) {
          sessionStorage.removeItem("dolly-context");
          setPendingContext(ctx);
        }
      } catch { /* ignore */ }
    }

    loadContext();
  }, [loadSky]);

  // Auto-send pending context from horoscope "Go deeper"
  const [pendingContext, setPendingContext] = useState<string | null>(null);
  useEffect(() => {
    if (pendingContext && aiConsent === "granted" && !isLoading && !isStreaming && messages.length === 0) {
      handleSend(pendingContext);
      setPendingContext(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingContext, isLoading, aiConsent]);

  /**
   * Fold recent turns into Dolly's stored memory — every few exchanges, not
   * every reply.
   *
   * This used to fire after every single assistant message, which meant each
   * question the reader asked cost TWO model calls: the answer itself, and a
   * second one to re-summarise a conversation that had moved on by one turn.
   * On a typical message that second call was around a seventh of the cost,
   * bought over and over to re-learn almost exactly what was already known.
   *
   * Batching is lossless rather than merely less frequent: the window sent is
   * everything since the last fold, so nothing is skipped. FOLD_EVERY is 6 —
   * three exchanges — and stays under the eight-message cap the route applies
   * server-side, which is what would actually drop turns if the window grew
   * too large.
   */
  const foldMemory = useCallback((msgs: Message[], force = false) => {
    const unfolded = msgs.length - foldedUpToRef.current;
    if (unfolded <= 0) return;
    if (!force && unfolded < FOLD_EVERY) return;

    // Notices and support cards are the app talking, not the conversation.
    const window = msgs
      .slice(foldedUpToRef.current)
      .filter((m) => !m.notice && !m.crisis && m.content.trim());
    foldedUpToRef.current = msgs.length;
    if (!window.length) return;

    try {
      void authedFetch("/api/dolly/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recentMessages: window.slice(-FOLD_EVERY).map((m) => ({
            role: m.role,
            content: m.role === "assistant" ? dollyBody(m.content) : m.content,
          })),
        }),
        // The flush on leaving a conversation has to survive the navigation
        // that triggered it.
        keepalive: true,
      }).catch(() => {});
    } catch { /* memory is best-effort; never block the reader */ }
  }, []);

  /** The chat on screen, given an id the first time something is said in it. */
  function currentChat(): { id: string; day: string } {
    if (!chatRef.current) chatRef.current = { id: newChatId(), day: localDayKey(new Date()) };
    // An early chat reopened from this device. The account needs a real id.
    if (!isChatId(chatRef.current.id)) {
      const oldId = chatRef.current.id;
      chatRef.current = { ...chatRef.current, id: newChatId() };
      const lsKey = getDollyLsKey(currentUserId);
      writeLocalChats(lsKey, removeLocalChats(readLocalChats(lsKey), [oldId]));
    }
    setConversationId(chatRef.current.id);
    return chatRef.current;
  }

  // Save one chat: on this device straight away, then to the account. Each
  // chat has its own row, so starting another never replaces it.
  const saveConversation = useCallback((msgs: Message[], chat: { id: string; day: string }) => {
    if (!msgs.length || removedRef.current.has(chat.id)) return;
    const lsKey = getDollyLsKey(currentUserId);
    const row: PastConversation = { ...chat, messages: msgs, updated_at: new Date().toISOString() };
    writeLocalChats(lsKey, putLocalChat(readLocalChats(lsKey), row, false));

    saveQueueRef.current = saveQueueRef.current.then(async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;
        const { error } = await supabase
          .from(DOLLY_CHATS_TABLE)
          .upsert({ ...row, user_id: session.user.id }, { onConflict: "id" });
        if (error) throw error;
        const local = readLocalChats(lsKey);
        // Only if this is still the copy on the device: not newer, not deleted.
        if (local[row.id]?.updated_at === row.updated_at) {
          writeLocalChats(lsKey, putLocalChat(local, row, true));
        }
      } catch (err) {
        console.error("Save conversation error (Supabase):", err);
      }
    });
  }, [currentUserId]);

  /**
   * Delete chats from this device and the account, in both tables. False when
   * the account still has one: it is then put back, because a chat that looks
   * deleted and isn't is worse than one that wouldn't go.
   */
  async function removeChats(ids: string[]): Promise<boolean> {
    if (!ids.length) return true;
    const lsKey = getDollyLsKey(currentUserId);
    const before = readLocalChats(lsKey);
    ids.forEach((id) => removedRef.current.add(id));
    writeLocalChats(lsKey, removeLocalChats(before, ids));
    const inAccount = ids.filter(isChatId);
    if (!inAccount.length) return true;
    let gone = false;
    saveQueueRef.current = saveQueueRef.current.then(async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        // Signed out from the start: these chats were only ever on this device.
        if (!session?.user) { gone = !currentUserId; return; }
        for (const table of [DOLLY_CHATS_TABLE, DOLLY_OLD_TABLE]) {
          const { error } = await supabase.from(table).delete().in("id", inAccount).eq("user_id", session.user.id);
          if (error) throw error;
        }
        gone = true;
      } catch (err) {
        console.warn("Deleting a Dolly chat failed:", err);
      }
    });
    await saveQueueRef.current;
    if (!gone) {
      ids.forEach((id) => removedRef.current.delete(id));
      const kept = Object.fromEntries(Object.entries(before).filter(([id]) => ids.includes(id)));
      writeLocalChats(lsKey, { ...kept, ...readLocalChats(lsKey) });
      say(ids.length === 1
        ? "That chat could not be deleted, so it is still saved. Check your connection and try again."
        : "Those chats could not be deleted, so some may still be saved. Check your connection and try again.");
    }
    return gone;
  }

  /** One line under the header, gone after a few seconds. */
  function say(note: string) {
    setTranscriptNote(note);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setTranscriptNote(null), 8000);
  }

  /**
   * Ask the last question again. It replaces the turn that failed, so the
   * thread, the account and what Dolly is sent all hold the question once.
   */
  function askAgain() {
    const at = messages.map((m) => m.role).lastIndexOf("user");
    if (at < 0) return;
    void handleSend(messages[at].content, messages.slice(0, at));
  }

  // Send message. `thread` is what comes before it, when that isn't everything
  // on screen (see askAgain).
  async function handleSend(text?: string, thread: Message[] = messages) {
    const msg = (text || input).trim();
    if (!msg || isStreaming) return;

    /**
     * Before any gate, without exception.
     *
     * Everything below this — the paywall, the cooldown, the daily cap, the
     * monthly ceiling, the network itself — can refuse a message without it
     * ever reaching Dolly. So a free user writing "I don't want to be here
     * any more" was answered with an upgrade prompt, and a heavy user with
     * "You've reached the daily limit. Try again tomorrow." This runs first,
     * locally, and needs no quota, no account and no connection.
     */
    //
    // A free account is about to meet the paywall, so there the broader check
    // applies too: "I'm 15 and my mom hurts me" or "I can't do this any more"
    // gets the support card, never a subscription offer.
    const crisis = detectCrisis(msg) || (tier === "free" && mightNeedSupport(msg));

    // Tier gate. Dolly is the paid boundary, so the free tier gets the paywall
    // on the first message rather than after a handful — the server refuses
    // these calls outright, and letting someone type a question only to be told
    // no is a worse way to learn that than being told up front.
    // `!crisis`: the gate is skipped entirely rather than handled afterwards,
    // because gateWithReason SHOWS the paywall modal. Popping a subscription
    // offer over a message like this is the exact failure being fixed.
    if (tier === "free" && !crisis) {
      const reason = gateWithReason("ai_features");
      // Dismissing the paywall silences it for 24 hours. That used to silence
      // this whole screen with it: the composer, the send button and all six
      // starter prompts did nothing, with no paywall and no message, for a
      // full day. Say it inline instead, once, with somewhere to go — this is
      // the moment the free tier is supposed to convert, not the moment the
      // app looks broken.
      if (reason === "cooldown") {
        // Deliberately NOT a thread message. Pushing it into `messages` made
        // messages.length non-zero, which tore down the greeting and all six
        // starter prompts — so the one tap that was supposed to sell the plan
        // emptied the screen instead. It would also have been carried into
        // saved history the moment the reader subscribed and started talking.
        setUpgradeNotice(true);
        setAnnouncement(AI_UPGRADE_MESSAGE);
        return;
      }
      // The tier has not resolved yet, so this is not known to be a free
      // reader at all — quite possibly a subscriber who opened the app and
      // typed straight away. Say so and keep what they wrote, rather than
      // swallowing the tap.
      if (reason === "pending") {
        setAnnouncement("Just a moment — checking your plan.");
        return;
      }
      if (reason !== "allowed") return;
    }

    setInput("");
    if (!crisis) incrementDollyUsage();

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: msg,
      timestamp: Date.now(),
    };

    const crisisCard: Message | null = crisis
      ? { id: `crisis-${Date.now()}`, role: "assistant", content: "", timestamp: Date.now(), crisis: true }
      : null;

    const updatedMessages = crisisCard
      ? [...thread, userMsg, crisisCard]
      : [...thread, userMsg];
    setMessages(updatedMessages);
    // Saved as it's sent, not only once she has answered: leaving mid-answer,
    // or an answer that never came, used to lose the question.
    const chat = currentChat();
    saveConversation(updatedMessages, chat);
    if (crisisCard) setAnnouncement(crisisAnnouncement());
    // Sending is an explicit "take me to the bottom", even if they'd scrolled up.
    scrollToBottom("auto");

    // A paid account still gets Dolly's own reply under the card: her prompt
    // handles this carefully, and a human-sounding response matters here. A
    // free account stops at the card, having been shown the help without ever
    // being asked to pay for it.
    if (crisis && tier === "free") return;

    // Create placeholder for streaming response
    const assistantId = `a-${Date.now()}`;
    const assistantMsg: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      timestamp: Date.now(),
    };

    setMessages([...updatedMessages, assistantMsg]);
    setIsStreaming(true);

    let streamTimeout: ReturnType<typeof setTimeout> | undefined;
    let fullText = "";
    try {
      const controller = new AbortController();
      stoppedRef.current = false;
      abortRef.current = controller;
      // Safety net: abort a hung stream after 90s so it can never spin forever.
      streamTimeout = setTimeout(() => { timedOutRef.current = true; controller.abort(); }, 90000);

      // The chart or their people didn't load with the page. Try once more
      // before asking, and say so rather than let her answer without them.
      let sky: Omit<Sky, "failed"> = { chart, transits, connections };
      if (skyFailedRef.current && currentUserId && !crisis) {
        const again = await loadSky(currentUserId);
        if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
        if (again.failed) {
          const note = navigator.onLine === false ? OFFLINE_NOTE : "Your chart did not load, so Dolly can't read it yet. Check your connection and try again.";
          setMessages(prev => prev.map(m => (m.id === assistantId ? { ...m, content: note, notice: true } : m)));
          setAnnouncement(note);
          return;
        }
        sky = again;
      }

      const { journalContext, tarotContext } = gatherCrossFeatureContext(currentUserId);
      const res = await authedFetch("/api/dolly", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          // Notices and support cards are the app talking, not the
          // conversation. A crisis card carries no text at all, so sending it
          // would put an empty assistant turn in the history — which the API
          // rejects outright.
          history: thread
            .filter(m => !m.notice && !m.crisis && m.content.trim())
            .slice(-20)
            .map(m => ({
              role: m.role,
              content: m.role === "assistant" ? dollyBody(m.content) : m.content,
            })),
          chart: sky.chart,
          transits: sky.transits,
          connections: sky.connections,
          userName,
          journalContext,
          tarotContext,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({ error: "" }));
        /**
         * No consent on record: ask for it, rather than fail.
         *
         * This is the bug that made Dolly look broken. Consent is read ONCE,
         * when the tab mounts — but a "yes" stops counting the moment
         * AI_CONSENT_VERSION moves, which is exactly what is meant to happen
         * when the disclosure changes. So a tab that was already open kept
         * sending, the server kept refusing with 403, and 403 was not in the
         * list below: it fell through to the throw and came back as "Dolly
         * couldn't finish that answer. Try asking again?" Which is an
         * invitation to try again, so people did — three times in six seconds
         * — getting the same sentence each time, with nothing anywhere saying
         * the word permission, and no way back to the screen that would have
         * fixed it in one tap.
         *
         * Setting consent back to "unknown" puts that screen up, the same way
         * the desktop screen already did. Not while a support card is on
         * screen: swapping the whole view would hide it.
         */
        if (res.status === 403 && errBody.code === "ai_consent_required") {
          setMessages(prev => prev.filter(m => m.id !== assistantId));
          if (!crisis) {
            askAfterConsentRef.current = true;
            setAiConsent("unknown");
            setAnnouncement("Mapped needs your permission again before Dolly can answer.");
          }
          return;
        }
        /**
         * If the server said something, say it.
         *
         * This used to list the statuses whose message was worth showing —
         * 402, 429, 503 — and throw away everything else. But /api/dolly
         * answers an upstream failure with 500 and a sentence written for the
         * reader: "Dolly is unavailable right now — this one is on us, not
         * you." That sentence never reached anybody. It fell through to the
         * throw and came back as "Dolly couldn't finish that answer. Try
         * asking again?", which is an invitation to retry something that
         * cannot work.
         *
         * It cost a day. The AI key on one of the two deployments had expired,
         * every reply was failing with an authentication error, the route was
         * logging it correctly and wording it kindly — and the screen said the
         * one thing that sends you looking in the wrong place.
         *
         * So: any refusal that carries a readable sentence is shown as a
         * notice, whatever its number. The route owns that wording and has
         * been careful with it; the client's job is to deliver it, not to
         * second-guess which ones count.
         */
        const serverSaid = typeof errBody.error === "string" ? errBody.error.trim() : "";
        if (serverSaid) {
          // The support card is already on screen for this turn. A server
          // that refused without taking the crisis branch — an older build,
          // or an edge the route does not cover — must not be allowed to
          // stack "you've reached the daily limit" underneath it.
          if (crisis) {
            setMessages(prev => prev.filter(m => m.id !== assistantId));
            return;
          }
          setMessages(prev =>
            prev.map(m => (m.id === assistantId ? { ...m, content: serverSaid, notice: true } : m)),
          );
          return;
        }
        throw new Error(errBody.error || `API error: ${res.status}`);
      }

      // The server refused a gate but the message looked like crisis, so it
      // answered 200 with this instead of a limit. Not an error, and not a
      // stream: the support card is rendered locally.
      if (res.headers.get("content-type")?.includes("application/json")) {
        const ok = await res.json().catch(() => null);
        if (ok?.crisis) {
          setMessages(prev => {
            // The local check almost always fired first, so a card is already
            // on screen; drop the empty streaming bubble and leave it alone
            // rather than showing the same card twice.
            const withoutPlaceholder = prev.filter(m => m.id !== assistantId);
            if (withoutPlaceholder.some(m => m.crisis)) return withoutPlaceholder;
            return [...withoutPlaceholder, {
              id: `crisis-${Date.now()}`, role: "assistant", content: "", timestamp: Date.now(), crisis: true,
            }];
          });
          setAnnouncement(crisisAnnouncement());
          return;
        }
      }

      if (!res.body) throw new Error("No response stream");

      for await (const part of readEvents(res.body)) {
        // The server says so when a reply breaks off partway.
        if (part.error) {
          if (!fullText.trim()) throw new Error(part.error);
          fullText += `\n\n${part.error}`;
        }
        if (part.text) fullText += part.text;
        setMessages(prev => prev.map(m => (m.id === assistantId ? { ...m, content: fullText } : m)));
      }

      // Save final conversation
      const finalMessages = [...updatedMessages, { ...assistantMsg, content: fullText }];
      setMessages(finalMessages);
      saveConversation(finalMessages, chat);

      // Read the finished reply out. dollyBody, not the raw text, so the
      // follow-up chips aren't read as part of the sentence.
      setAnnouncement(fullText.trim() ? dollyBody(fullText) : "");

      // Fold the latest turns into Dolly's cross-session memory, but not on
      // every reply — see foldMemory.
      if (fullText.trim()) foldMemory(finalMessages);
    } catch (err) {
      const aborted = (err as Error).name === "AbortError";
      // A timeout is an abort too, and it used to return here silently —
      // leaving an empty bubble on screen after ninety seconds of waiting.
      // The reader's own abort says nothing. What she had written by then is
      // part of the chat, so it is kept and saved; if she hadn't started, the
      // empty bubble goes and the question can be asked again.
      if (aborted && !timedOutRef.current) {
        const kept = dollyBody(fullText).trim()
          ? [...updatedMessages, { ...assistantMsg, content: fullText }]
          : updatedMessages;
        if (kept !== updatedMessages) saveConversation(kept, chat);
        if (stoppedRef.current) {
          setMessages(kept);
          setAnnouncement("Stopped.");
        }
        return;
      }

      const errMsg = err instanceof Error ? err.message : "Unknown error";
      console.error("Dolly stream error:", errMsg);
      // navigator.onLine is only reliable in the negative — false really does
      // mean no connection — which is exactly the direction needed here.
      // Same reasoning as the refusal branch above: the card said the useful
      // thing already, and "Dolly couldn't finish that answer" under it is
      // both noise and slightly cruel.
      if (crisis) {
        setMessages(prev => prev.filter(m => m.id !== assistantId));
        return;
      }
      const offline = typeof navigator !== "undefined" && navigator.onLine === false;
      const failure = offline
        ? OFFLINE_NOTE
        : aborted
        ? "That one took too long and I lost the thread. Ask me again?"
        : "Dolly couldn't finish that answer. Try asking again?";
      setMessages(prev =>
        prev.map(m =>
          m.id === assistantId
            ? {
                ...m,
                // The exception text is our diagnostic, not the reader's.
                content: failure,
                // A failure is the app talking, not Dolly. Rendering it in her
                // bubble reads as her saying it, and — the reason this matters
                // more than tone — it skipped the announced path, so a screen
                // reader user waited out a silence that never resolved.
                notice: true,
              }
            : m
        )
      );
      setAnnouncement(failure);
    } finally {
      timedOutRef.current = false;
      if (streamTimeout) clearTimeout(streamTimeout);
      setIsStreaming(false);
      abortRef.current = null;
      // Put focus back ONLY if it fell on the floor.
      //
      // The problem being solved is real: focus used to land on <body> after
      // every send and stay there, so a keyboard user had to Tab in from the
      // top of the page to ask a second question. But focusing the composer
      // unconditionally is its own bug on a phone — it summons the keyboard
      // over the answer the moment Dolly finishes writing it, while the reader
      // is still on the first line. Restoring focus to <body> and nowhere else
      // keeps the keyboard fix and drops the ambush.
      if (typeof document !== "undefined" && document.activeElement === document.body) {
        inputRef.current?.focus();
      }
    }
  }

  /**
   * Enter sends; Shift+Enter writes a new line — like Claude (Dec 2026,
   * Taylor's call).
   *
   * Only where there's a real keyboard, though. On a phone there is no Shift
   * to hold, so the return key stays a new line there (as it is in Claude's
   * own apps) and the send button sends. "A real keyboard" is read from the
   * pointer: a fine, hovering pointer means a mouse or trackpad and so a
   * keyboard; a touch-only screen means the on-screen keyboard.
   *
   * Cmd/Ctrl+Enter still sends everywhere, for anyone used to it, and an IME's
   * Enter is never a send: it is committing a candidate word, and without the
   * isComposing check a Japanese, Chinese or Korean speaker could not finish
   * a sentence.
   */
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "Enter") return;
    if ((e.nativeEvent as KeyboardEvent).isComposing) return;
    if (e.metaKey || e.ctrlKey) {
      e.preventDefault();
      handleSend();
      return;
    }
    if (e.shiftKey || e.altKey) return; // a new line
    const hasKeyboard = typeof window !== "undefined"
      && typeof window.matchMedia === "function"
      && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (hasKeyboard) {
      e.preventDefault();
      handleSend();
    }
    // On a touch screen plain Enter is left alone, so the textarea writes a
    // new line.
  }

  // Declared up here, not beside the sheet's markup: the early returns for the
  // loading spinner and the history view sit between, and a hook after them
  // changes the hook count between renders.
  /**
   * Flush on the way out.
   *
   * Closing the tab, navigating away or backgrounding the app all end the
   * conversation without passing through "new chat", so without this the
   * tail of most conversations would never reach her memory. visibilitychange
   * rather than beforeunload: iOS Safari and a Capacitor WebView often do not
   * fire beforeunload at all, and backgrounding is how a phone user leaves.
   */
  const messagesRef = useRef<Message[]>([]);
  // In an effect, not during render: writing a ref while rendering is the
  // thing React tells you not to do, and it is not needed here.
  useEffect(() => { messagesRef.current = messages; }, [messages]);

  // One read on mount. "Read it again" resets to unknown without clearing
  // this flag, so it falls through to the consent screen rather than the
  // spinner.
  useEffect(() => {
    let alive = true;
    readAiConsent()
      .then((state) => { if (alive) setAiConsent(state); })
      .finally(() => { if (alive) setConsentChecked(true); });
    return () => { alive = false; };
  }, []);

  /**
   * The composer sizes itself to what is actually in it.
   *
   * This used to run from the textarea's onInput, which fires when a person
   * types but NOT when the value is set in code — so sending a long message
   * left an empty box still standing at its full 120px, and the starter
   * prompts filled a one-line box without growing it. Driving it off `input`
   * covers typing, sending, and anything that prefills, with one rule.
   *
   * The pill's radius follows. At 99px a one-line composer is the stadium it
   * is meant to be, but a six-line one is a giant lozenge with the text
   * pushed into the middle by its own curve. Past two lines it relaxes into a
   * rounded box, which is the shape a growing text field wants.
   *
   * Written straight to the DOM rather than held in state: it is a measurement
   * of something the browser has already laid out, and routing it through a
   * render would mean laying the page out twice for every keystroke.
   */
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "24px";
    // 180, not 120. Enter writes a new line now, so a message of four or five
    // lines is the normal case rather than the exception, and a box that
    // stopped growing at two of them meant typing into a slot while the start
    // of your own sentence scrolled out of sight.
    const h = Math.min(el.scrollHeight, COMPOSER_MAX_H);
    el.style.height = `${h}px`;
    if (composerRef.current) composerRef.current.style.borderRadius = h > 52 ? "22px" : "99px";
  }, [input]);
  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === "hidden") foldMemory(messagesRef.current, true);
    };
    document.addEventListener("visibilitychange", flush);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      foldMemory(messagesRef.current, true);
    };
  }, [foldMemory]);

  /**
   * Save a conversation as a PDF transcript.
   *
   * Everything heavy is behind a dynamic import: jsPDF is a third of a
   * megabyte and the overwhelming majority of sessions never save anything, so
   * it must not be in the bundle that has to parse before Dolly can say hello.
   *
   * `saveOrShareFile` rather than a synthetic `<a download>`, because the
   * anchor does nothing at all inside WKWebView — the click resolves, nothing
   * throws, and the person is left believing a file they never got was saved.
   * That is three of the four platforms this ships to.
   */
  useEffect(() => () => { if (noteTimer.current) clearTimeout(noteTimer.current); }, []);

  const saveTranscript = useCallback(
    async (msgs: Message[], day?: string, key = "current") => {
      if (!msgs.length || savingTranscript) return;
      setSavingTranscript(key);
      setTranscriptNote(null);
      try {
        const [transcript, files] = await Promise.all([
          import("@/lib/dollyTranscript"),
          import("@/lib/saveFile"),
        ]);
        const blob = await transcript.buildTranscriptPdf({ messages: msgs, userName, day });
        await files.saveOrShareFile(blob, transcript.transcriptFilename(day), {
          title: "Conversation with Dolly",
          text: "My conversation with Dolly, from Mapped.",
        });
        setTranscriptNote("Transcript saved.");
      } catch (err) {
        // FileSaveUnsupportedError already carries a sentence written for the
        // reader — repeating a generic failure over it would be worse, not
        // safer. Matched by name because the class is behind the same dynamic
        // import as the thing that threw it.
        setTranscriptNote(
          (err as Error)?.name === "FileSaveUnsupportedError"
            ? (err as Error).message
            : "Couldn't save that transcript. Try again?",
        );
      } finally {
        setSavingTranscript(null);
        if (noteTimer.current) clearTimeout(noteTimer.current);
        noteTimer.current = setTimeout(() => setTranscriptNote(null), 6000);
      }
    },
    [savingTranscript, userName],
  );

  const closeLeave = useCallback(() => setShowLeavePrompt(false), []);
  useDialogKeys(showLeavePrompt, leaveRef, closeLeave);
  const closeDelete = useCallback(() => setPendingDelete(null), []);
  useDialogKeys(pendingDelete !== null, deleteRef, closeDelete);

  /**
   * Confirmation for both deletes. Rendered inside the history view, which is
   * the only place either can be started.
   */
  const deleteSheet = pendingDelete && (
    <div
      onClick={closeDelete}
      style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}
    >
      <div
        ref={deleteRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dl-del-title"
        aria-describedby="dl-del-body"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 440, margin: 12, borderRadius: 18, background: "var(--card)", border: "1px solid var(--border-card)", padding: 20, boxShadow: "0 12px 40px rgba(0,0,0,0.4)" }}
      >
        <p id="dl-del-title" style={{ fontFamily: "var(--font-serif)", fontSize: 17, color: "var(--foreground)", margin: "0 0 6px" }}>
          {pendingDelete.kind === "one"
            ? "Delete this reading?"
            : `Delete ${pendingDelete.count} ${pendingDelete.count === 1 ? "reading" : "readings"}?`}
        </p>
        <p id="dl-del-body" style={{ fontSize: 13, lineHeight: 1.5, color: "var(--foreground-muted)", margin: "0 0 16px" }}>
          This can&rsquo;t be undone.
        </p>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={closeDelete}
            style={{ flex: 1, minHeight: 44, borderRadius: 12, background: "transparent", color: "var(--foreground-muted)", border: "1px solid var(--border-card)", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
          >
            Keep
          </button>
          <button
            onClick={() => {
              const target = pendingDelete;
              setPendingDelete(null);
              if (target.kind === "one") deleteConversation(target.convo);
              else void deleteSelected();
            }}
            style={{ flex: 1, minHeight: 44, borderRadius: 12, background: "var(--oxblood-light)", color: "#fff", border: "none", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );

  function handleNewChat() {
    if (isStreaming) {
      abortRef.current?.abort();
    }
    // Flush whatever hasn't been folded yet. Batching would otherwise lose
    // the last one or two exchanges of every conversation — exactly the ones
    // most worth remembering.
    foldMemory(messages, true);
    foldedUpToRef.current = 0;
    setMessages([]);
    setConversationId(null);
    chatRef.current = null;
    setIsStreaming(false);
    setViewingDay(null);
    setShowLeavePrompt(false);
  }

  // "Discard" from the leave prompt: remove the current reading, then start new.
  function discardCurrentAndNew() {
    const id = chatRef.current?.id;
    // First, so an answer still arriving can't be saved after the delete.
    handleNewChat();
    if (!id) return;
    setPastConversations((prev) => prev.filter((c) => c.id !== id));
    void removeChats([id]);
  }

  // Load conversation history list
  const loadHistory = useCallback(async (limit = HISTORY_PAGE) => {
    setHistoryLoading(true);
    setHistoryFailed(false);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { setHistoryLoading(false); return; }

      // Finish any save still on its way, so the list isn't a step behind.
      await saveQueueRef.current;
      const read = async (table: string): Promise<PastConversation[] | null> => {
        const { data, error } = await supabase
          .from(table)
          .select("id, day, messages, updated_at")
          .eq("user_id", session.user.id)
          .order("day", { ascending: false })
          .order("updated_at", { ascending: false })
          .limit(limit);
        return error ? null : ((data ?? []) as PastConversation[]);
      };
      const [saved, old] = await Promise.all([read(DOLLY_CHATS_TABLE), read(DOLLY_OLD_TABLE)]);

      setHistoryFailed(saved === null || old === null);
      setOlderFrom((saved?.length ?? 0) >= limit || (old?.length ?? 0) >= limit ? limit : null);
      const last = messages[messages.length - 1];
      const convos = mergeChats<Message>({
        saved,
        old,
        local: readLocalChats(getDollyLsKey(session.user.id)),
        current: chatRef.current && last
          ? { ...chatRef.current, messages, updated_at: new Date(last.timestamp || Date.now()).toISOString() }
          : null,
      });

      setPastConversations(convos);
      void ensureSummaries(convos);
    } catch (err) {
      console.error("Load history error:", err);
      setHistoryFailed(true);
    }
    setHistoryLoading(false);
  }, [messages]);

  // Load a specific past conversation
  function loadConversation(convo: PastConversation) {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    // Fold the chat being left, then count this one's turns as already known:
    // they were folded when it was live.
    foldMemory(messages, true);
    foldedUpToRef.current = convo.messages.length;
    setMessages(convo.messages);
    setConversationId(convo.id);
    chatRef.current = { id: convo.id, day: convo.day };
    setViewingDay(convo.day);
    setShowHistory(false);
  }

  // Delete a conversation
  async function deleteConversation(convo: PastConversation) {
    void removeChats([convo.id]).then((gone) => { if (!gone) void loadHistory(); });

    // Remove from state
    setPastConversations((prev) => prev.filter((c) => c.id !== convo.id));

    // If we deleted the active conversation, reset to new chat
    if (convo.id === conversationId) {
      setMessages([]);
      setConversationId(null);
      chatRef.current = null;
      setViewingDay(null);
    }
  }

  // Load cached chat summaries for this user.
  useEffect(() => {
    try {
      const c = JSON.parse(localStorage.getItem(getDollySummaryKey(currentUserId)) || "{}");
      if (c && typeof c === "object") setSummaries(c);
    } catch { /* ignore */ }
  }, [currentUserId]);

  // Generate a short summary for any chat that doesn't have one yet (cached).
  async function ensureSummaries(convos: PastConversation[]) {
    let cache: Record<string, string> = {};
    try { cache = JSON.parse(localStorage.getItem(getDollySummaryKey(currentUserId)) || "{}"); } catch { /* */ }
    const todo = convos.filter(
      (c) => c.messages.length >= 2 && c.messages.some((m) => m.role === "assistant") && !cache[c.id]
    ).slice(0, 20); // bound the number of calls per history open
    if (!todo.length) return;
    const updated = { ...cache };
    for (const c of todo) {
      try {
        const res = await authedFetch("/api/dolly/summarize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: c.messages.slice(0, 12).map((m) => ({
              role: m.role,
              content: m.role === "assistant" ? dollyBody(m.content) : m.content,
            })),
          }),
        });
        if (res.ok) {
          const { summary } = await res.json();
          if (summary) {
            updated[c.id] = summary;
            setSummaries((prev) => ({ ...prev, [c.id]: summary }));
          }
        }
      } catch { /* skip this one */ }
    }
    try { localStorage.setItem(getDollySummaryKey(currentUserId), JSON.stringify(updated)); } catch { /* */ }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }

  // Delete all selected conversations at once.
  async function deleteSelected() {
    const toDelete = pastConversations.filter((c) => selectedIds.has(c.id));
    if (!toDelete.length) { setSelectMode(false); return; }
    void removeChats(toDelete.map((c) => c.id)).then((gone) => { if (!gone) void loadHistory(); });
    const deletedActive = conversationId ? selectedIds.has(conversationId) : false;
    setPastConversations((prev) => prev.filter((c) => !selectedIds.has(c.id)));
    if (deletedActive) {
      setMessages([]);
      setConversationId(null);
      chatRef.current = null;
      setViewingDay(null);
    }
    setSelectedIds(new Set());
    setSelectMode(false);
  }

  // Open history drawer
  function openHistory() {
    setShowHistory(true);
    loadHistory();
  }

  // ─── Helpers ───

  function formatConvoDate(day: string): string {
    const d = new Date(day + "T12:00:00");
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const todayStr = localDayKey(today);
    const yesterdayStr = localDayKey(yesterday);

    if (day === todayStr) return "Today";
    if (day === yesterdayStr) return "Yesterday";

    const dayOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${dayOfWeek[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
  }

  function getConvoPreview(convo: PastConversation): string {
    // Get the first user message as preview
    const firstUser = convo.messages.find(m => m.role === "user");
    if (firstUser) {
      return firstUser.content.length > 60
        ? firstUser.content.slice(0, 60) + "..."
        : firstUser.content;
    }
    return "Empty conversation";
  }

  function getConvoMessageCount(convo: PastConversation): number {
    // Both sides. Counting only the user's turns labelled a question-and-answer
    // exchange "1 message", which reads as a bug in the list. System notices
    // are not part of the conversation and don't count.
    return convo.messages.filter(m => !m.notice).length;
  }

  // Get last Dolly response for a conversation (for chat list preview).
  // dollyBody, not .content: a reply is STORED with its leading meta line so a
  // reopened conversation still has its chips and follow-ups, but that line is
  // machinery. Sliced raw, the history list previewed a row of JSON.
  function getLastDollyResponse(convo: PastConversation): string {
    const lastAssistant = [...convo.messages].reverse().find(m => m.role === "assistant");
    if (lastAssistant) {
      const text = dollyBody(lastAssistant.content).trim();
      return text.length > 80 ? text.slice(0, 80) + "..." : text;
    }
    return "";
  }

  // Get formatted time from timestamp
  function formatConvoTime(convo: PastConversation): string {
    const lastMsg = convo.messages[convo.messages.length - 1];
    if (!lastMsg?.timestamp) return "";
    const d = new Date(lastMsg.timestamp);
    const h = d.getHours();
    const m = d.getMinutes();
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${m.toString().padStart(2, "0")} ${ampm}`;
  }

  // ─── Render ───

  /**
   * Permission comes before the screen Dolly lives on.
   *
   * Placed above the loading return deliberately: somebody who has not been
   * asked should never see the greeting and the starter prompts first and the
   * permission question second. The server refuses these calls anyway (see
   * lib/ai/consent.ts) — this is so the refusal is a question rather than an
   * error.
   *
   * `unknown` while the read is in flight shows the same spinner as any other
   * load; guessing either way would be wrong.
   */
  if (aiConsent === "unknown" && !consentChecked) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    );
  }

  /**
   * Said no. Not asked again — that was the promise the decline button made,
   * and re-showing the same screen on every visit would turn a choice into a
   * nag. A quiet off state with one way back in.
   */
  if (aiConsent === "declined") {
    return (
      <main className="flex-1 flex flex-col items-center justify-center text-center px-8 gap-3">
        <h1 style={{ fontFamily: "var(--font-heading)", fontSize: 22, color: "var(--foreground)" }}>
          Dolly is switched off
        </h1>
        <p className="text-[14px] leading-[1.6] max-w-xs" style={{ color: "var(--foreground-secondary)" }}>
          You chose not to send your chart and messages to an outside AI service. Everything else in
          Mapped still works.
        </p>
        <button
          onClick={() => setAiConsent("unknown")}
          className="mt-2 px-5 rounded-full text-[14px] font-semibold active:scale-[0.98] transition-all"
          style={{ minHeight: 46, background: "var(--brass)", color: "var(--btn-primary-text)" }}
        >
          Read it again
        </button>
      </main>
    );
  }

  if (aiConsent !== "granted") {
    return (
      <AiConsentScreen
        onGranted={() => {
          setAiConsent("granted");
          // They asked before this screen came up, and have now said yes.
          if (askAfterConsentRef.current) {
            askAfterConsentRef.current = false;
            askAgain();
          }
        }}
        onDeclined={() => setAiConsent("declined")}
      />
    );
  }

  if (isLoading) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    );
  }

  // ═══════════════════════════════════════════
  // VIEW: History / Chat List
  // ═══════════════════════════════════════════
  if (showHistory) {
    return (
      <main className="flex-1 flex flex-col max-w-lg lg:max-w-3xl mx-auto w-full">
        {/* History header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-foreground/15">
          <div className="flex items-center gap-1">
            {/* The only ways out of this screen were opening a chat or
                starting a new one — someone who came in to look had no way
                back to the conversation they were in the middle of. */}
            <button
              onClick={() => setShowHistory(false)}
              aria-label="Back to conversation"
              className="-ml-2 w-11 h-11 rounded-full flex items-center justify-center text-secondary hover:text-foreground hover:bg-foreground/5 transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <h1
              className="text-lg text-foreground"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Chats
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {pastConversations.length > 0 && (
              <button
                onClick={() => { setSelectMode((s) => !s); setSelectedIds(new Set()); }}
                aria-pressed={selectMode}
                className="text-xs px-3 py-1.5 rounded-lg transition-colors min-h-[44px]"
                style={{ color: "var(--foreground-muted)", border: "1px solid var(--border-card)" }}
              >
                {selectMode ? "Cancel" : "Select"}
              </button>
            )}
            {selectMode && selectedIds.size > 0 && (
              <button
                onClick={() => setPendingDelete({ kind: "many", count: selectedIds.size })}
                className="text-xs px-3 py-1.5 rounded-lg font-medium min-h-[44px]"
                style={{ background: "var(--oxblood-light)", color: "#fff", border: "none" }}
              >
                Delete ({selectedIds.size})
              </button>
            )}
            {!selectMode && (
              <button
                onClick={() => {
                  handleNewChat();
                  setShowHistory(false);
                }}
                className="w-11 h-11 rounded-full bg-terracotta/15 border border-terracotta/25 flex items-center justify-center text-terracotta hover:bg-terracotta/25 transition-colors active:scale-95"
                aria-label="New conversation"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Same status line as the chat view: saving leaves the app, and on
            some devices it cannot happen at all. See the chat view's copy. */}
        {transcriptNote && (
          <div
            role="status"
            className="px-5 py-2 text-center shrink-0"
            style={{ fontFamily: "var(--font-ui)", fontSize: 12, color: "var(--foreground-secondary)", background: "var(--lib-track)" }}
          >
            {transcriptNote}
          </div>
        )}

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto">
          {historyFailed && !historyLoading && (
            <div role="alert" className="flex flex-col items-center gap-3 px-8 py-6 text-center">
              <p className="text-sm" style={{ color: "var(--foreground-secondary)", margin: 0 }}>
                {pastConversations.length
                  ? "Your saved chats did not load, so some may be missing here."
                  : "Your saved chats did not load. They are still saved."}
              </p>
              <button
                onClick={() => void loadHistory()}
                className="px-4 min-h-[44px] rounded-full font-semibold transition-transform active:scale-[0.98]"
                style={{ background: "transparent", color: "var(--foreground)", border: "0.5px solid var(--border-card)", fontFamily: "var(--font-ui)", fontSize: 13 }}
              >
                Try again
              </button>
            </div>
          )}
          {historyLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-5 h-5 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
            </div>
          ) : pastConversations.length === 0 ? historyFailed ? null : (
            <div className="flex flex-col items-center justify-center py-20 px-8">
              <div className="w-16 h-16 rounded-full bg-terracotta/8 border border-terracotta/15 flex items-center justify-center mb-4">
                <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" strokeWidth="1" stroke="var(--terracotta)" strokeLinecap="round" strokeLinejoin="round" className="opacity-40">
                  <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
                </svg>
              </div>
              <p className="text-muted text-sm text-center mb-1">No readings yet</p>
              <p className="text-muted text-xs text-center max-w-[240px]">
                Start a conversation with Dolly and your past readings will show up here
              </p>
            </div>
          ) : (
            <div>
              {pastConversations.map((convo, idx) => {
                const isActive = convo.id === conversationId;
                const isToday = convo.day === localDayKey(new Date());
                const preview = getConvoPreview(convo);
                const lastResponse = getLastDollyResponse(convo);
                const msgCount = getConvoMessageCount(convo);

                // Group header: show date label before first item of each day
                const prevDay = idx > 0 ? pastConversations[idx - 1].day : null;
                const showDateHeader = convo.day !== prevDay;

                return (
                  <div key={convo.id}>
                    {showDateHeader && (
                      <div className="px-5 pt-4 pb-1.5">
                        {/* A heading, not a styled span: these are the only
                            structure this list has, and heading navigation is
                            how a screen reader user skips a month of chats. */}
                        <h2 className="text-muted text-[10px] uppercase tracking-widest font-medium">
                          {formatConvoDate(convo.day)}
                        </h2>
                      </div>
                    )}
                    <div className={`flex items-center gap-0 transition-colors ${
                      isActive ? "bg-terracotta/8" : ""
                    }`}>
                      <button
                        onClick={() => { if (selectMode) toggleSelect(convo.id); else loadConversation(convo); }}
                        {...(selectMode
                          // In select mode this button IS a checkbox — the tick
                          // is drawn with a coloured span, which says nothing
                          // aloud, so selected and unselected rows were
                          // indistinguishable.
                          ? { role: "checkbox" as const, "aria-checked": selectedIds.has(convo.id) }
                          : {})}
                        className="flex-1 text-left px-5 py-3.5 flex gap-3 items-start active:bg-foreground/5 min-w-0"
                      >
                        {selectMode && (
                          <span
                            className="mt-2.5 shrink-0 w-5 h-5 rounded-full flex items-center justify-center"
                            style={selectedIds.has(convo.id)
                              ? { background: "var(--terracotta)", border: "1px solid var(--terracotta)" }
                              : { border: "1.5px solid var(--border-card)" }}
                          >
                            {selectedIds.has(convo.id) && (
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
                            )}
                          </span>
                        )}
                        {/* The avatar used to sit here on every row — the
                            same 40px portrait, forty times down the list,
                            carrying no information and costing the summary
                            and preview the width they needed to be readable.
                            Every row in this list is a conversation with
                            Dolly; saying so once per row says nothing. */}

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-0.5">
                            <span className={`text-sm font-medium truncate ${
                              isActive ? "text-foreground" : "text-secondary"
                            }`}>
                              {summaries[convo.id] || preview}
                            </span>
                            <span className="text-muted text-[10px] ml-2 flex-shrink-0">
                              {formatConvoTime(convo)}
                            </span>
                          </div>
                          {lastResponse && (
                            <p className="text-muted text-xs leading-relaxed truncate">
                              {lastResponse}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-muted text-[10px]">
                              {msgCount} {msgCount === 1 ? "message" : "messages"}
                            </span>
                            {isToday && isActive && (
                              <span className="text-terracotta/50 text-[9px] uppercase tracking-widest">
                                active
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      {/* Save as PDF (hidden in multi-select mode). Beside
                          Delete on purpose: this list is where someone goes
                          when they are thinking about a reading as a KEPT
                          thing, and until now the only verb offered there was
                          destroy it. */}
                      {!selectMode && (
                        <button
                          onClick={() => saveTranscript(convo.messages, convo.day, convo.id)}
                          disabled={savingTranscript !== null}
                          className="pl-4 pr-1 py-3.5 flex-shrink-0 text-muted hover:text-foreground transition-colors self-stretch flex items-center disabled:opacity-45"
                          aria-label={`Save as PDF: ${summaries[convo.id] || preview}`}
                        >
                          {savingTranscript === convo.id ? (
                            <span
                              className="block rounded-full animate-spin"
                              style={{ width: 15, height: 15, border: "2px solid var(--border-card)", borderTopColor: "var(--terracotta)" }}
                              role="status"
                              aria-label="Saving"
                            />
                          ) : (
                            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                              <path d="M7 10l5 5 5-5M12 15V3" />
                            </svg>
                          )}
                        </button>
                      )}

                      {/* Delete button (hidden in multi-select mode) */}
                      {!selectMode && (
                        <button
                          onClick={() => {
                            setPendingDelete({ kind: "one", convo });
                          }}
                          // text-foreground/20 was a 20%-opacity icon: around
                          // 1.3:1 against the background, invisible to anyone
                          // who isn't looking for it.
                          className="px-4 py-3.5 flex-shrink-0 text-muted hover:text-foreground active:text-red-400/70 transition-colors self-stretch flex items-center"
                          // Named by its row. Every one of these said "Delete
                          // conversation", so a screen reader user heard the
                          // same button forty times with no way to tell which
                          // reading they were about to destroy.
                          aria-label={`Delete conversation: ${summaries[convo.id] || preview}`}
                        >
                          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                            <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6" />
                          </svg>
                        </button>
                      )}
                    </div>

                    {/* Divider */}
                    <div className="ml-5 border-b border-foreground/15" />
                  </div>
                );
              })}
              {olderFrom !== null && (
                <div className="flex justify-center py-5">
                  <button
                    onClick={() => void loadHistory(olderFrom + HISTORY_PAGE)}
                    className="px-4 min-h-[44px] rounded-full font-semibold transition-transform active:scale-[0.98]"
                    style={{ background: "transparent", color: "var(--foreground)", border: "0.5px solid var(--border-card)", fontFamily: "var(--font-ui)", fontSize: 13 }}
                  >
                    Show older chats
                  </button>
                </div>
              )}
              {/* Spacer so the last row's delete button clears the floating
                  "report a bug" button at the bottom-right. */}
              <div className="h-36" aria-hidden="true" />
            </div>
          )}
        </div>
        {deleteSheet}
      </main>
    );
  }

  // ═══════════════════════════════════════════
  // VIEW: Active Chat
  // ═══════════════════════════════════════════

  // Real sky, not decoration: the divider above the thread reads from the same
  // ephemeris the almanac uses.
  const skyLine = (() => {
    const now = new Date();
    const part = dayPart(now);
    const when = part === "morning" ? "This morning" : part === "afternoon" ? "This afternoon" : "Tonight";
    try {
      return `${when} · ${getMoonPhaseLabel(now)} in ${getCurrentMoonSign(now).full}`;
    } catch {
      return when;
    }
  })();

  const lastMessage = messages[messages.length - 1];

  return (
    <main className="flex-1 min-h-0 flex flex-col relative max-w-lg lg:max-w-3xl mx-auto w-full">
      <style>{`
        @keyframes dl-orb{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
        @keyframes dl-glow{0%,100%{opacity:.5;transform:scale(1)}50%{opacity:.85;transform:scale(1.06)}}
        @keyframes dl-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes dl-dot{0%,60%,100%{opacity:.25;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}
        .dl-thread::-webkit-scrollbar{width:0;height:0}
        .dl-thread{scrollbar-width:none}
        .dl-bubble{animation:dl-rise .3s ease both}
        /* The streaming bubble grows every token; browser scroll anchoring
           would try to compensate and fight our own scrolling. */
        .dl-live{overflow-anchor:none}
        @media (prefers-reduced-motion: reduce){
          .dl-bubble{animation:none}
          [class*="dl-"]{animation-duration:.001ms!important}
        }
      `}</style>

      {/* Backdrop — a soft glow from the top, behind everything, never tappable. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{ background: "radial-gradient(120% 70% at 50% 0%, color-mix(in srgb, var(--lavender) 16%, transparent) 0%, transparent 58%)" }}
      />

      {/* Header — moon-orb avatar + DOLLY */}
      {/* gap-2.5 and px-4, not gap-3 and px-5: the header carries a fourth
          control now (save), and at 320px the four 42px buttons plus the old
          gutters left the wordmark nowhere to go but off the edge. */}
      <div className="relative z-10 flex items-center gap-2.5 px-4 py-3 shrink-0" style={{ borderBottom: "1px solid var(--border-card)" }}>
        <button
          onClick={openHistory}
          aria-label="Conversations"
          className="shrink-0 rounded-full flex items-center justify-center transition-transform active:scale-95"
          /* Was rgba(255,255,255,0.05) — invisible on the cream page. */
          style={{ width: 42, height: 42, background: "var(--surface-mid)", border: "0.5px solid var(--border-card)", color: "var(--foreground-muted)" }}
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z" />
            <path d="M8 9h9M8 13h6" />
          </svg>
        </button>
        <div className="relative shrink-0" style={{ width: 44, height: 44 }}>
          <div aria-hidden="true" className="absolute rounded-full" style={{ inset: -5, background: "radial-gradient(circle, var(--lavender), transparent 68%)", opacity: 0.4, animation: "dl-glow 4s ease-in-out infinite" }} />
          <DollyAvatar size={44} float className="relative" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="truncate" style={{ fontFamily: "var(--font-heading)", fontSize: 24, fontWeight: 500, letterSpacing: "0.04em", color: "var(--foreground)" }}>DOLLY</h1>
            {/*
              This was a glowing green dot. A green dot beside a name, next to
              a portrait, means one thing to everyone who has used a messaging
              app: a person is online. Dolly is not a person and there is
              nobody to be online — it was decoration that happened to make a
              claim, and the claim was false in the direction that matters.
              An AI mark in its place, which is the thing actually worth
              saying about her.
            */}
            <span
              aria-label="Dolly is an AI assistant"
              className="shrink-0"
              style={{
                fontFamily: "var(--font-ui)", fontSize: 9.5, fontWeight: 700,
                letterSpacing: "0.12em", padding: "2px 6px", borderRadius: 4,
                background: "var(--surface-mid)", color: "var(--foreground-secondary)",
                border: "0.5px solid var(--border-card)",
              }}
            >
              AI
            </span>
          </div>
          {/* 11px uppercase, like every other subordinate line on this screen
              (the sky line, "TRY ASKING"). At 18px it was nearly the size of
              the wordmark above it and outweighed it. */}
          <p style={{ fontFamily: "var(--font-ui)", fontSize: 11, lineHeight: 1.3, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--foreground-muted)", marginTop: 3 }}>your cosmic guide</p>
        </div>
        {/*
          Take it with you.
          A conversation with Dolly is often the most personal thing in the
          app — and until now the only copy of it lived in localStorage and a
          Supabase row, behind an account, inside an app. No way to re-read it
          on a laptop, bring it to a therapist, or keep it if the subscription
          lapses. One tap, one PDF.
        */}
        {messages.length > 0 && (
          <button
            onClick={() => saveTranscript(messages, viewingDay ?? undefined)}
            disabled={savingTranscript !== null}
            aria-label="Save this conversation as a PDF transcript"
            title="Save as PDF"
            className="shrink-0 rounded-full flex items-center justify-center transition-transform active:scale-95 disabled:opacity-45"
            style={{ width: 42, height: 42, background: "var(--surface-mid)", border: "0.5px solid var(--border-card)" }}
          >
            {savingTranscript === "current" ? (
              <span
                className="block rounded-full animate-spin"
                style={{ width: 16, height: 16, border: "2px solid color-mix(in srgb, var(--lavender) 30%, transparent)", borderTopColor: "var(--lavender)" }}
                role="status"
                aria-label="Saving"
              />
            ) : (
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--lavender)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <path d="M7 10l5 5 5-5M12 15V3" />
              </svg>
            )}
          </button>
        )}
        {messages.length > 0 && (
          <button
            onClick={() => setShowLeavePrompt(true)}
            aria-label="New chat"
            className="shrink-0 rounded-full flex items-center justify-center transition-transform active:scale-95"
            style={{ width: 42, height: 42, background: "var(--surface-mid)", border: "0.5px solid var(--border-card)" }}
          >
            <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--lavender)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
            </svg>
          </button>
        )}
      </div>

      {/*
        How the transcript save went, said out loud.

        Saving leaves the app entirely — a share sheet, a Files picker, a
        downloads shelf — and on some devices it cannot happen at all. A button
        that spins and then returns to rest, with the file somewhere or nowhere,
        is the same silence that made the GDPR export feel broken. role="status"
        so it is announced once rather than hunted for.
      */}
      {transcriptNote && (
        <div
          role="status"
          className="relative z-10 px-5 py-2 text-center shrink-0"
          style={{ fontFamily: "var(--font-ui)", fontSize: 12, color: "var(--foreground-secondary)", background: "var(--lib-track)" }}
        >
          {transcriptNote}
        </div>
      )}

      {/* Leave prompt — offer to keep or discard the current reading.
          A real dialog: it was a bare div, so it had no role, Escape did
          nothing, and Tab left the panel for the thread and composer behind
          the scrim. See useDialogKeys. */}
      {showLeavePrompt && (
        <div
          onClick={() => setShowLeavePrompt(false)}
          style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}
        >
          <div
            ref={leaveRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dl-leave-title"
            aria-describedby="dl-leave-body"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "100%", maxWidth: 440, margin: 12, borderRadius: 18, background: "var(--card)", border: "1px solid var(--border-card)", padding: 20, boxShadow: "0 12px 40px rgba(0,0,0,0.4)" }}
          >
            <p id="dl-leave-title" style={{ fontFamily: "var(--font-serif)", fontSize: 17, color: "var(--foreground)", margin: "0 0 6px" }}>Save this reading?</p>
            <p id="dl-leave-body" style={{ fontSize: 13, lineHeight: 1.5, color: "var(--foreground-muted)", margin: "0 0 16px" }}>
              It&rsquo;s kept in your history so you can reopen it anytime. Save it, or discard it before starting fresh.
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              {/* Brass with its paired ink, like every other primary action.
                  This was a hardcoded #1D1813 on var(--lavender) — fine in
                  dark (7.9:1) but --lavender flips to #3A4A78 in light, making
                  it dark ink on dark purple at 2.63:1. The same trap as the
                  send button: a token that changes lightness between themes,
                  paired with a colour that doesn't. Now 8.01:1 / 4.88:1. */}
              <button
                onClick={() => { setShowLeavePrompt(false); handleNewChat(); }}
                style={{ flex: 1, minHeight: 44, borderRadius: 12, background: "var(--brass)", color: "var(--btn-primary-text)", border: "none", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
              >
                Save &amp; start new
              </button>
              {/* Discard throws the reading away, so it is coloured as the
                  destructive choice rather than as a twin of the safe one —
                  the two were indistinguishable outlined pills. */}
              <button
                onClick={discardCurrentAndNew}
                style={{ flex: 1, minHeight: 44, borderRadius: 12, background: "transparent", color: "var(--danger-text)", border: "1px solid var(--border-card)", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Thread ──────────────────────────────────────────────────────────
          The ONLY scroll region on this page. It follows new content while
          you're at the bottom and holds still the moment you scroll up. */}
      {/*
        tabIndex={0} because this is a scroll region: without it a keyboard-only
        user could not scroll back through the conversation at all — there is
        nothing focusable inside a reply, so Tab skipped the whole thread.

        role="log" for the semantics (a running list of messages) but
        aria-live="off" deliberately: a live log announces every DOM change,
        which during streaming is every few tokens, and the announcements
        interrupt each other so the reader hears fragments and never a
        sentence. The sr-only region below does the announcing instead, once,
        when the reply is finished.
      */}
      <div
        ref={threadRef}
        tabIndex={0}
        role="log"
        aria-live="off"
        aria-label="Conversation with Dolly"
        className="dl-thread relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
        style={{ ["--tw-ring-color" as string]: "var(--lavender)" }}
      >
        <div className="flex flex-col gap-[18px]">
          <div className="text-center" style={{ fontFamily: "var(--font-ui)", fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--foreground-muted)", opacity: 0.7 }}>
            {skyLine}
          </div>

          {/* Greeting + starters, until the first message */}
          {messages.length === 0 && (
            <>
              <div
                className="dl-bubble max-w-[88%] self-start px-[19px] py-[17px]"
                style={{ background: "linear-gradient(165deg, var(--plum), var(--plum-deep, #14110E))", border: "0.5px solid rgba(201,206,232,0.16)", borderRadius: "6px 20px 20px 20px" }}
              >
                <p
                  className="mb-2.5"
                  style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontWeight: 500, fontSize: 18, lineHeight: 1.45, color: "rgba(244,236,214,0.96)" }}
                >
                  {(() => {
                    return `${greetingFor()}, ${firstNameOf(userName) ?? "Seeker"}.`;
                  })()}
                </p>
                <p className="text-sm" style={{ lineHeight: 1.65, color: "rgba(240,230,210,0.9)" }}>
                  Your chart, your transits, your relationships — I know it all. What&rsquo;s sitting with you?
                </p>
              </div>

              {/*
                Free accounts are told the price before they spend a question
                on it.
                The screen offers a warm greeting by name, six tempting
                starters and a working composer, and said nothing about Dolly
                being paid until after the reader had typed something real —
                at which point a paywall appeared over their own words. Saying
                it here costs one quiet line and turns the surprise into a
                choice.
              */}
              {/* Trial days left, or the plain end-of-trial state. */}
              <TrialNote onSeePlans={() => setShowPlans(true)} className="self-start" />
              {/* Only when TrialNote has nothing to say (e.g. the trial state
                  has not resolved), so the two never repeat each other. */}
              {tier === "free" && trial.state === "none" && (
                <div
                  className="self-start flex flex-wrap items-center gap-x-2 gap-y-1"
                  style={{ fontFamily: "var(--font-ui)", fontSize: 12, color: "var(--foreground-muted)" }}
                >
                  <span>Talking with Dolly is part of Mapped+.</span>
                  <button
                    onClick={() => setShowPlans(true)}
                    className="min-h-[44px] flex items-center font-semibold"
                    style={{ color: "var(--foreground)", textDecoration: "underline", textUnderlineOffset: 3 }}
                  >
                    See what&rsquo;s included
                  </button>
                </div>
              )}

              <div style={{ fontFamily: "var(--font-ui)", fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 700, color: "var(--foreground-muted)", opacity: 0.75 }}>
                Try asking
              </div>
              <div className="flex flex-col gap-2.5">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt.text}
                    onClick={() => handleSend(prompt.text)}
                    className="flex items-center gap-3 w-full text-left transition-transform active:scale-[0.99]"
                    /* The card sits on the PAGE, not on a plum bubble, so its edge has to
                       be a theme token — the old rgba(201,206,232,0.16) was a pale blue
                       at 16% and left the light-mode cards with no edge at all. */
                    style={{ padding: "14px 15px", borderRadius: 16, background: "color-mix(in srgb, var(--lavender) 10%, var(--background-elevated))", border: "0.5px solid var(--border-card)" }}
                  >
                    <span
                      className="shrink-0 flex items-center justify-center"
                      style={{ width: 34, height: 34, borderRadius: 11, background: "var(--surface-mid)" }}
                    >
                      <span className="rounded-full" style={{ width: 7, height: 7, background: TYPE_COLOR[prompt.kind], boxShadow: `0 0 7px ${TYPE_COLOR[prompt.kind]}` }} />
                    </span>
                    <span className="flex-1 min-w-0 font-medium" style={{ fontSize: 13.5, lineHeight: 1.4, color: "var(--foreground-secondary, rgba(240,230,210,0.9))" }}>
                      {prompt.text}
                    </span>
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--foreground-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Message list */}
          {messages.map((msg, i) => {
            /**
             * A time divider when the conversation picks up after a gap.
             *
             * Every message carried a `timestamp` that nothing ever rendered,
             * so a thread resumed the next morning read as one unbroken
             * exchange — "what you said earlier" meaning something quite
             * different to the reader than to Dolly. Only on a real gap: a
             * time against every line would be noise.
             */
            const prev = i > 0 ? messages[i - 1] : null;
            const gap = prev && msg.timestamp - prev.timestamp > GAP_MS;
            const divider = (i === 0 || gap) && msg.timestamp ? (
              <div
                key={`t-${msg.id}`}
                className="text-center"
                style={{ fontFamily: "var(--font-ui)", fontSize: 10.5, letterSpacing: "0.08em", color: "var(--foreground-muted)", opacity: 0.8 }}
              >
                {formatThreadStamp(msg.timestamp)}
              </div>
            ) : null;

            const withDivider = (node: React.ReactNode) =>
              divider ? <div key={`g-${msg.id}`} className="contents">{divider}{node}</div> : node;

            if (msg.role === "user") {
              return withDivider(
                <div key={msg.id} role="article" className="dl-bubble self-end max-w-[82%] px-4 py-3" style={{ background: "var(--dl-you-bg)", border: "1px solid var(--dl-you-border)", borderRadius: "20px 6px 20px 20px" }}>
                  {/* Who is speaking. On screen the side of the thread and the
                      colour say it; read aloud, every turn ran together into
                      one voice and the conversation was unfollowable. */}
                  <span className="sr-only">You said: </span>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap font-medium" style={{ color: "var(--dl-you-ink)" }}>{msg.content}</p>
                </div>
              );
            }

            /**
             * A rule, not a reply.
             *
             * Rendered as a plain centred line rather than a plum bubble with
             * Dolly's avatar: a limit or a plan boundary is the product
             * speaking, not the character. Putting it in her voice made a
             * deliberate rule read as the app breaking.
             */
            // Before the notice branch: a crisis card has no text, so any
            // branch that renders msg.content would render nothing.
            if (msg.crisis) {
              return withDivider(
                <div key={msg.id} className="self-stretch w-full" style={{ padding: "4px 0" }}>
                  <CrisisCard />
                </div>
              );
            }

            if (msg.notice) {
              // A plan boundary needs somewhere to go, and a failure needs a
              // way to try again. This was a grey slab with neither: the
              // upgrade line — the most commercially important moment on the
              // screen — had no route to plans on mobile at all (desktop got
              // one), and a failed answer meant retyping the question.
              const isUpgrade = /Mapped\+|plan/i.test(msg.content);
              // Only the last turn, and never under a support card.
              const canAskAgain = msg === lastMessage && prev?.role === "user";
              return withDivider(
                <div key={msg.id} className="self-center w-full flex flex-col items-center gap-2.5" style={{ padding: "4px 8px" }}>
                  <p
                    className="text-center"
                    style={{
                      fontFamily: "var(--font-body)", fontSize: 12.5, lineHeight: 1.6,
                      color: "var(--foreground-secondary)",
                      background: "var(--lib-track)",
                      borderRadius: 14, padding: "12px 16px", margin: 0,
                    }}
                  >
                    {msg.content}
                  </p>
                  {isUpgrade && (
                    <button
                      onClick={() => setShowPlans(true)}
                      className="px-4 min-h-[44px] rounded-full font-semibold transition-transform active:scale-[0.98]"
                      style={{ background: "var(--brass)", color: "var(--btn-primary-text)", fontFamily: "var(--font-ui)", fontSize: 13 }}
                    >
                      See plans
                    </button>
                  )}
                  {canAskAgain && (
                    <button
                      onClick={askAgain}
                      disabled={isStreaming}
                      className="px-4 min-h-[44px] rounded-full font-semibold transition-transform active:scale-[0.98] disabled:opacity-45"
                      style={{ background: "transparent", color: "var(--foreground)", border: "0.5px solid var(--border-card)", fontFamily: "var(--font-ui)", fontSize: 13 }}
                    >
                      Try again
                    </button>
                  )}
                </div>
              );
            }

            const live = isStreaming && msg === lastMessage;
            // The newest reply, and finished: the only turn whose next-step
            // chips are still worth offering.
            const isLatest = !live && msg === lastMessage;
            const { meta, body, metaPending } = parseDollyReply(msg.content);

            // Nothing to show yet (empty placeholder, or the meta line still
            // arriving) — the dots stand in for the whole bubble.
            if (!body && !meta && (metaPending || live)) {
              return withDivider(
                <div
                  key={msg.id}
                  className="dl-bubble self-start flex items-center gap-1.5"
                  style={{ padding: "15px 20px", borderRadius: "6px 20px 20px 20px", background: "linear-gradient(165deg, var(--plum), var(--plum-deep, #14110E))", border: "0.5px solid rgba(201,206,232,0.16)" }}
                  aria-label="Dolly is writing"
                >
                  {[0, 0.18, 0.36].map((d) => (
                    <span key={d} className="rounded-full" style={{ width: 6, height: 6, background: "var(--lavender)", animation: `dl-dot 1.1s ease-in-out ${d}s infinite` }} />
                  ))}
                </div>
              );
            }

            return withDivider(
              <div key={msg.id} role="article" className="flex flex-col gap-[18px]">
                <div
                  className={`dl-bubble self-start max-w-[88%] px-[19px] py-[17px] ${live ? "dl-live" : ""}`}
                  style={{ background: "linear-gradient(165deg, var(--plum), var(--plum-deep, #14110E))", border: "0.5px solid rgba(201,206,232,0.16)", borderRadius: "6px 20px 20px 20px" }}
                >
                  <span className="sr-only">Dolly said: </span>
                  {!!meta?.tags.length && (
                    <div className="flex flex-wrap gap-[7px] mb-[13px]">
                      {meta.tags.map((tag) => (
                        <span
                          key={tag.label}
                          className="inline-flex items-center gap-1.5"
                          style={{ padding: "4px 10px", borderRadius: 99, fontSize: 11, fontWeight: 500, background: "rgba(255,255,255,0.05)", border: `0.5px solid color-mix(in srgb, ${TYPE_COLOR_ON_PLUM[tag.kind]} 34%, transparent)`, color: "rgba(240,230,210,0.9)" }}
                        >
                          <span className="rounded-full" style={{ width: 5, height: 5, background: TYPE_COLOR_ON_PLUM[tag.kind] }} />
                          {tag.label}
                        </span>
                      ))}
                    </div>
                  )}
                  {meta?.lead && (
                    <p style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontWeight: 500, fontSize: 17, lineHeight: 1.45, color: "rgba(244,236,214,0.96)", margin: "0 0 11px" }}>
                      {meta.lead}
                    </p>
                  )}
                  <div className="text-sm leading-[1.7] whitespace-pre-wrap" style={{ color: "rgba(240,230,210,0.9)" }}>
                    {body}
                    {live && (
                      <span className="inline-block w-1.5 h-4 animate-pulse ml-0.5 align-middle" style={{ background: "var(--lavender)" }} />
                    )}
                  </div>
                </div>

                {/* Report this reply — a store requirement for AI chat (see
                    lib/dollyReport). Only once the reply has finished: a
                    half-written answer is not what someone would report. */}
                {!live && body && (
                  <ReportReplyButton
                    replyText={meta?.lead ? `${meta.lead}\n\n${body}` : body}
                    conversationId={conversationId}
                    messageId={msg.id}
                  />
                )}

                {/* The action chip and follow-ups only once the reply has
                    landed — offering a next step mid-sentence reads as a bug —
                    and only on the LATEST reply. They used to render on every
                    assistant turn, so three exchanges left three stale "See
                    today's almanac" chips and six out-of-date follow-up
                    questions still sitting in the thread, all still tappable. */}
                {isLatest && meta?.action && (
                  <a
                    href={meta.action.href}
                    className="self-start inline-flex items-center gap-2"
                    style={{ padding: "12px 18px", borderRadius: 99, background: "color-mix(in srgb, var(--lavender) 8%, transparent)", border: "0.5px solid color-mix(in srgb, var(--lavender) 28%, transparent)" }}
                  >
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--lavender)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2c1 3-1 4-1 6 0 1.5 1 2.5 1 2.5s1.2-1 1.2-3c2 1.3 3.3 3.6 3.3 6.3A6.8 6.8 0 0 1 5.2 14C5.2 9 9 7 9 4c0 0 2 1 3-2z" />
                    </svg>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "var(--foreground)" }}>{meta.action.label}</span>
                  </a>
                )}
                {isLatest && !!meta?.follow.length && (
                  <div className="flex flex-wrap gap-[9px] self-start max-w-[92%]">
                    {meta.follow.map((f) => (
                      <button
                        key={f}
                        onClick={() => handleSend(f)}
                        disabled={isStreaming}
                        className="font-medium transition-transform active:scale-[0.98] disabled:opacity-40"
                        style={{ padding: "9px 15px", borderRadius: 99, background: "color-mix(in srgb, var(--lavender) 8%, transparent)", border: "0.5px solid color-mix(in srgb, var(--lavender) 28%, transparent)", color: "var(--lavender)", fontFamily: "var(--font-ui)", fontSize: 12.5 }}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* A question with nothing under it: stopped before she began, the
              app was closed, or it was asked on a bad connection. */}
          {!isStreaming && lastMessage?.role === "user" && (
            <div className="self-center w-full flex flex-col items-center gap-2.5" style={{ padding: "4px 8px" }}>
              <p className="text-center" style={{ fontFamily: "var(--font-body)", fontSize: 12.5, lineHeight: 1.6, color: "var(--foreground-secondary)", margin: 0 }}>
                Dolly has not answered this yet.
              </p>
              <button
                onClick={askAgain}
                className="px-4 min-h-[44px] rounded-full font-semibold transition-transform active:scale-[0.98]"
                style={{ background: "transparent", color: "var(--foreground)", border: "0.5px solid var(--border-card)", fontFamily: "var(--font-ui)", fontSize: 13 }}
              >
                Ask again
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Jump back to the newest message. Only offered when you've scrolled
          away — it is the way back, never something that grabs you. */}
      {!pinned && messages.length > 0 && (
        <button
          onClick={() => scrollToBottom()}
          className="absolute z-20 left-1/2 flex items-center gap-1.5 transition-transform active:scale-95"
          /* Rides up with the composer. At a fixed 92px it sat UNDER the
             keyboard-cleared composer, so the one control that gets you back
             to the newest message was unreachable exactly when the keyboard
             was up. */
          style={{ bottom: 92 + keyboardInset, transform: "translateX(-50%)", padding: "8px 15px", borderRadius: 99, background: "var(--card)", border: "0.5px solid var(--border-card)", boxShadow: "0 6px 20px rgba(0,0,0,0.35)", color: "var(--foreground)", fontFamily: "var(--font-ui)", fontSize: 12, fontWeight: 600 }}
        >
          {isStreaming ? "Dolly is writing" : "Latest"}
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M5 12l7 7 7-7" />
          </svg>
        </button>
      )}

      {/*
        What a screen reader hears.
        There was no live region anywhere on this screen: a blind user sent a
        message and heard silence, with no signal that a reply had started,
        finished, or what it said. The whole point of the screen was
        unreachable.

        Deliberately NOT streamed into. Announcing every token produces a
        torrent that interrupts itself; this says she has started, then reads
        the finished answer once. The region is always mounted and empty, and
        written into, because a live region that appears with its text already
        inside is unreliable on iOS VoiceOver — which is a Capacitor target.
      */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {isStreaming ? "Dolly is writing…" : announcement}
      </div>

      {/*
        The paid boundary, said out loud.
        This is the 24h window after someone dismisses the paywall. It used to
        be complete silence — composer, send button and every starter prompt
        inert, with nothing on screen to explain it. Sits above the composer
        rather than in the thread so the greeting and the starters stay put.
      */}
      {upgradeNotice && (
        <div className="relative z-10 px-5 pb-1 flex flex-col items-center gap-2.5">
          <p
            className="text-center"
            style={{
              fontFamily: "var(--font-body)", fontSize: 12.5, lineHeight: 1.6,
              color: "var(--foreground-secondary)", background: "var(--lib-track)",
              borderRadius: 14, padding: "12px 16px", margin: 0,
            }}
          >
            {AI_UPGRADE_MESSAGE}
          </p>
          <button
            onClick={() => setShowPlans(true)}
            className="px-4 min-h-[44px] rounded-full font-semibold transition-transform active:scale-[0.98]"
            style={{ background: "var(--brass)", color: "var(--btn-primary-text)", fontFamily: "var(--font-ui)", fontSize: 13 }}
          >
            See plans
          </button>
        </div>
      )}

      {/* Input area. dl-scrim: in light mode the parchment illustration runs
          straight under the composer — see globals.css. */}
      <div
        className="dl-scrim relative z-10 shrink-0 px-4 pt-2"
        style={{
          // max(), so the gesture bar on a notched phone is cleared when no
          // keyboard is up, and the keyboard wins when one is. This screen
          // had neither: no safe-area padding anywhere, so the composer sat
          // in the home-indicator strip on an iPhone.
          paddingBottom: `max(1rem, env(safe-area-inset-bottom), ${keyboardInset}px)`,
        }}
      >
        <div ref={composerRef} className="dl-composer flex items-end gap-2 ml-12 lg:ml-0 pl-[18px] pr-2 py-2 transition-all" /* No inline fallback: --soft is a real token now, and the fallback
               that used to cover for it (white at 5%) was itself the bug — on
               the cream page it meant the composer had no surface at all. */
            style={{ background: "var(--soft)", border: "0.5px solid var(--border-card)", borderRadius: 99 }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isStreaming ? "Dolly is reading your chart…" : "Ask Dolly anything…"}
            aria-label="Chat message"
            /*
             * NOT disabled while streaming.
             *
             * Disabling the focused textarea makes the browser drop focus to
             * the document, so after every single send the caret vanished and
             * a keyboard user had to Tab in from the top of the page again.
             * For a screen-reader user it also threw the reading cursor to the
             * top of the document mid-conversation. handleSend already refuses
             * to run while streaming, so the guard was never needed here —
             * and leaving it live means you can write your next question while
             * Dolly answers.
             */
            aria-busy={isStreaming}
            rows={1}
            /* enterKeyHint="enter": on a phone the return key writes a new
               line (the send button sends), so it should not be labelled
               "send". On a laptop the hint is ignored and Enter sends. */
            enterKeyHint="enter"
            className="flex-1 bg-transparent text-foreground placeholder:text-muted resize-none outline-none py-1.5"
            /* 16px exactly. Below that, iOS zooms the page in when the field
               takes focus and leaves it zoomed — the usual "fix" for which is
               maximum-scale=1, which takes pinch-zoom away from everyone (see
               the viewport in layout.tsx). Sizing the input correctly solves
               it without costing anyone their magnification. */
            style={{ minHeight: "24px", maxHeight: COMPOSER_MAX_H, fontSize: 16 }}
          />
          {/* Send, or Stop while she is writing. There was no way to stop a
              reply at all: the only route to the abort controller was "New
              chat", which is behind a prompt and destroys the conversation. */}
          <button
            onClick={() => {
              if (isStreaming) { stoppedRef.current = true; abortRef.current?.abort(); return; }
              handleSend();
            }}
            disabled={!isStreaming && !input.trim()}
            // disabled:opacity-30 was invisible; 45% still reads as "off"
            // without vanishing into the page.
            className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center transition-all disabled:opacity-45"
            aria-label={isStreaming ? "Stop generating" : "Send message"}
            /* Says how to send without reaching for the button. */
            title={isStreaming ? "Stop generating" : "Send (Enter) · New line (Shift + Enter)"}
            /* Brass, like every other primary action in the app. This was
               --journal-accent, borrowed from the Journal tab, which is
               lavender in dark but SLATE BLUE (#5b6180) in light — a colour
               from no palette in Mapped, reading as a greyed-out disc that
               looked disabled even when it wasn't. Measured: 8.01:1 dark,
               4.88:1 light against --btn-primary-text. */
            style={{ backgroundColor: "var(--brass)" }}
          >
            {isStreaming ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--btn-primary-text)" aria-hidden="true">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--btn-primary-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7 12h11M13 6l6 6-6 6" />
              </svg>
            )}
          </button>
        </div>
        {input.trim().length > PROMPT_LIMITS.message && (
          <p role="status" className="text-center mt-2" style={{ fontFamily: "var(--font-ui)", fontSize: 12, color: "var(--foreground-secondary)" }}>
            This is a long one. Dolly reads the first {PROMPT_LIMITS.message.toLocaleString()} characters, and this is {input.trim().length.toLocaleString()}.
          </p>
        )}
        {/* Said plainly and once, where someone about to type a real thing
            about their life will see it. 10px, not 9: this is the line that
            tells them who they are talking to. */}
        <p className="text-muted text-[10px] text-center mt-2 leading-relaxed">
          Dolly is an AI, not a person. She uses astrology as a lens, not a prediction &mdash; you always have agency.
        </p>
      </div>
      {PaywallModal}
    </main>
  );
}
