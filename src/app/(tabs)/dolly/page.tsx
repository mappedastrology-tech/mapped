"use client";

/**
 * Dolly Tab — AI life coach powered by Claude + your full chart.
 *
 * Streaming chat interface. Dolly knows your birth chart, current transits,
 * and the people in your Maps. Every chat auto-saves to Supabase on its own.
 */

import { historyStart } from "@/lib/ai/promptLimits";
import { useEffect, useState, useRef, useCallback } from "react";
import { readEvents } from "@/lib/eventStream";
import { localDay } from "@/lib/localDay";
import { supabase } from "@/lib/supabase";
import { firstNameOf, dayPart } from "@/lib/greeting";
import { authedFetch } from "@/lib/authedFetch";
import { usePaywall } from "@/hooks/usePaywall";
import { useTier } from "@/components/TierProvider";
import TrialNote from "@/components/TrialNote";
import AiConsentScreen from "@/components/AiConsentScreen";
import { readAiConsent, type AiConsentState } from "@/lib/aiConsent";
import { incrementDollyUsage } from "@/lib/tier";
import { getCachedLocation, fetchUserLocation } from "@/lib/userLocation";
import DollyHome from "@/components/dolly/DollyHome";
import DollyChatList, { type ListedChat } from "@/components/dolly/DollyChatList";
import FolderArt from "@/components/dolly/FolderArt";
import { Icon, IconButton } from "@/components/dolly/icons";
import {
  TOPIC_INFO, folderLabel, folderOf, isOwnFolder, monthName, moveTo, personIn, recapNotes, recapQuestion,
  type DollyTopic, type FolderId,
} from "@/lib/dollyTopics";
import { gatherCrossFeatureContext } from "@/lib/dollyCrossFeature";
import { useStickToBottom } from "@/lib/useStickToBottom";
import { AI_UPGRADE_MESSAGE } from "@/lib/ai/messages";
import { detectCrisis, mightNeedSupport, crisisAnnouncement } from "@/lib/crisis";
import CrisisCard from "@/components/CrisisCard";
import ReportReplyButton from "@/components/ReportReplyButton";
import { useDialogKeys } from "@/lib/useDialogKeys";
import { useKeyboardInset } from "@/lib/useKeyboardInset";
import { parseDollyReply, dollyBody, type DollyTagKind } from "@/lib/dollyReply";
import { getCurrentMoonSign } from "@/lib/astro/currentSky";
import { getMoonPhase } from "@/lib/celestialCalendar";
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
  /** First message only: the folder the reader chose. See lib/dollyTopics. */
  folder?: string;
  /** First message only: the month this recap is about, as YYYY-MM. */
  recap?: string;
}

/**
 * Messages between memory folds. Three exchanges — enough to be worth a call,
 * and under the eight-message cap the memory route applies server-side.
 */
const FOLD_EVERY = 6;

/** Tallest the composer grows before it scrolls internally, in px. */
const COMPOSER_MAX_H = 180;
/** How tall the empty text box is on the first page, where it is the point. */
const HERO_FIELD_H = 128;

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
 * Where a line of a reading came from: her chart, the live sky, or a card.
 * Three colors that read apart on the page in both themes (see globals.css).
 */
const TYPE_COLOR: Record<DollyTagKind, string> = {
  chart: "var(--dl-src-chart)",
  sky: "var(--dl-src-sky)",
  card: "var(--dl-src-card)",
};

/** The painted planet, Sun or Moon a tag names first, when it names one. */
function tagArt(tag: { label: string; kind: DollyTagKind }): string | null {
  if (tag.kind === "card") return null;
  const m = /\b(sun|moon|mercury|venus|mars|jupiter|saturn|uranus|neptune|pluto)\b/i.exec(tag.label)?.[1].toLowerCase();
  if (!m) return null;
  if (m === "sun") return TOPIC_INFO.chart.art;
  if (m === "moon") return "/moons/full-moon.webp";
  return `/planets/${m}.webp`;
}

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

/** The folder the title call named for each chat, beside the titles above. */
function getDollyTopicKey(uid?: string | null): string {
  const base = "mapped:dolly-topics:v1";
  return uid ? `${base}:${uid}` : base;
}

function readMap(key: string): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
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
  /** The folder open on the Chats page, or null for all of them. */
  const [openFolder, setOpenFolder] = useState<FolderId | null>(null);
  /**
   * A chat about to start: set when "new chat" is tapped inside a folder. The
   * first message carries the folder, so the chat is filed there for good.
   */
  const [draftFolder, setDraftFolder] = useState<FolderId | null>(null);
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [named, setNamed] = useState<Record<string, string>>({});
  /** The newest saved chat, for "Pick up where you left off". */
  const [latest, setLatest] = useState<PastConversation | null>(null);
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
  const [pendingDelete, setPendingDelete] = useState<string[] | null>(null);

  /** How far through `messages` the stored memory is up to date. */
  const foldedUpToRef = useRef(0);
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
  const saveConversation = useCallback((msgs: Message[], chat: { id: string; day: string }, updatedAt?: string) => {
    if (!msgs.length || removedRef.current.has(chat.id)) return;
    const lsKey = getDollyLsKey(currentUserId);
    const row: PastConversation = { ...chat, messages: msgs, updated_at: updatedAt ?? new Date().toISOString() };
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
    void handleSend(messages[at].content, messages.slice(0, at), { folder: messages[at].folder, recap: messages[at].recap });
  }

  // Send message. `thread` is what comes before it, when that isn't everything
  // on screen (see askAgain). `filed` is where a new chat belongs, when the
  // reader said so by starting it in a folder or asking for a month recap.
  async function handleSend(
    text?: string,
    thread: Message[] = messages,
    filed: { folder?: string; recap?: string } = { folder: draftFolder ?? undefined },
  ) {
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
    setDraftFolder(null);
    if (!crisis) incrementDollyUsage();

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: msg,
      timestamp: Date.now(),
      ...(thread.length === 0 && filed.folder ? { folder: filed.folder } : {}),
      ...(thread.length === 0 && filed.recap ? { recap: filed.recap } : {}),
    };
    // A recap's question is short on screen. Dolly is also given the reader's
    // own notes of that month to look back over.
    const recapOf = thread.length === 0 ? filed.recap : undefined;
    const asked = recapOf ? recapNotes(recapOf, pastConversations) : msg;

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
          message: asked,
          // Notices and support cards are the app talking, not the
          // conversation. A crisis card carries no text at all, so sending it
          // would put an empty assistant turn in the history — which the API
          // rejects outright.
          history: thread
            .filter(m => !m.notice && !m.crisis && m.content.trim())
            .filter((_, i, all) => i >= historyStart(all.length))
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
      // And only where there is a real keyboard. Sending from the first page
      // always drops focus, because its box gives way to the docked one, so on
      // a phone this would summon the keyboard over every first answer.
      if (typeof document !== "undefined" && document.activeElement === document.body
        && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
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
  const onHome = messages.length === 0 && draftFolder === null;
  const sizeComposer = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    // The first page's box starts tall and only grows; it keeps its own shape.
    const hero = el.dataset.hero === "true";
    const least = hero ? HERO_FIELD_H : 24;
    el.style.height = `${least}px`;
    // 180, not 120. Enter writes a new line now, so a message of four or five
    // lines is the normal case rather than the exception, and a box that
    // stopped growing at two of them meant typing into a slot while the start
    // of your own sentence scrolled out of sight.
    const h = Math.min(Math.max(el.scrollHeight, least), COMPOSER_MAX_H);
    el.style.height = `${h}px`;
    if (composerRef.current) composerRef.current.style.borderRadius = hero || h > 52 ? "22px" : "99px";
  }, []);
  useEffect(() => {
    sizeComposer();
  // sizeComposer never changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input]);
  // The box is drawn afresh when the first page gives way to a chat.
  useEffect(() => { sizeComposer(); }, [sizeComposer, onHome, showHistory, isLoading, aiConsent]);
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
          {pendingDelete.length === 1 ? "Delete this chat?" : `Delete ${pendingDelete.length} chats?`}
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
              const ids = pendingDelete;
              setPendingDelete(null);
              deleteChats(ids);
            }}
            style={{ flex: 1, minHeight: 44, borderRadius: 12, background: "var(--oxblood-light)", color: "#fff", border: "none", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );

  /** Put the chat on screen away and start another. It is already saved. */
  function handleNewChat(folder: FolderId | null = null) {
    if (isStreaming) {
      abortRef.current?.abort();
    }
    // Flush whatever hasn't been folded yet. Batching would otherwise lose
    // the last one or two exchanges of every conversation — exactly the ones
    // most worth remembering.
    foldMemory(messages, true);
    foldedUpToRef.current = 0;
    if (chatRef.current && messages.length) {
      setLatest({ ...chatRef.current, messages, updated_at: new Date().toISOString() });
    }
    setMessages([]);
    setConversationId(null);
    chatRef.current = null;
    setIsStreaming(false);
    setViewingDay(null);
    setDraftFolder(folder);
  }

  /** From the pen: a clean start, with the cursor already in the box. */
  function startChat(folder: FolderId | null) {
    handleNewChat(folder);
    setShowHistory(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  /** Ask Dolly to look back over a month. One question, like any other. */
  function startRecap(month: string) {
    handleNewChat();
    setShowHistory(false);
    void handleSend(recapQuestion(month), [], { recap: month });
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
    setDraftFolder(null);
    setShowHistory(false);
  }

  /** Delete one chat or many, here and in the account. */
  function deleteChats(ids: string[]) {
    void removeChats(ids).then((gone) => { if (!gone) void loadHistory(); });
    setPastConversations((prev) => prev.filter((c) => !ids.includes(c.id)));
    setLatest((prev) => (prev && ids.includes(prev.id) ? null : prev));
    // If the chat on screen went, start clean.
    if (conversationId && ids.includes(conversationId)) {
      setMessages([]);
      setConversationId(null);
      chatRef.current = null;
      setViewingDay(null);
    }
  }

  /** File a chat somewhere else. Its place in the list stays the same. */
  function moveChat(id: string, folder: FolderId) {
    const convo = pastConversations.find((c) => c.id === id);
    if (!convo?.messages.length) return;
    const moved = moveTo(convo.messages, folder);
    setPastConversations((prev) => prev.map((c) => (c.id === id ? { ...c, messages: moved } : c)));
    if (id === conversationId) setMessages((prev) => moveTo(prev, folder));
    if (isChatId(id)) saveConversation(moved, { id, day: convo.day }, convo.updated_at);
    say(`Moved to ${folderLabel(folder)}.`);
  }

  // Load cached chat summaries for this user.
  useEffect(() => {
    setSummaries(readMap(getDollySummaryKey(currentUserId)));
    setNamed(readMap(getDollyTopicKey(currentUserId)));
  }, [currentUserId]);

  /**
   * The newest saved chat, for the first page. What this device knows shows at
   * once; the account is asked for one row from each table, not the whole list.
   */
  useEffect(() => {
    if (isLoading) return;
    let alive = true;
    const local = readLocalChats(getDollyLsKey(currentUserId));
    const show = (saved: PastConversation[] | null, old: PastConversation[] | null) => {
      // `saved` holds the account's newest, so a chat listed ahead of it that
      // the account once had was deleted on another device.
      const top = mergeChats<Message>({ saved, old, local })
        .find((c) => !saved || saved.some((r) => r.id === c.id) || !local[c.id]?.synced) ?? null;
      if (alive) setLatest(top);
    };
    show(null, null);
    if (currentUserId) {
      const newest = (table: string) => supabase.from(table).select("id, day, messages, updated_at")
        .eq("user_id", currentUserId).order("day", { ascending: false }).order("updated_at", { ascending: false }).limit(1);
      Promise.all([newest(DOLLY_CHATS_TABLE), newest(DOLLY_OLD_TABLE)]).then(([a, b]) => {
        if (a.error && b.error) return;
        // One row each isn't the whole account, so a chat only this device has
        // must not be read as deleted. It would be marked so if both were given.
        const rows = [...(a.data ?? []), ...(b.data ?? [])] as PastConversation[];
        show(rows, null);
      }).catch(() => { /* the device's own copy is already showing */ });
    }
    return () => { alive = false; };
  }, [currentUserId, isLoading]);

  // Generate a short summary for any chat that doesn't have one yet (cached).
  async function ensureSummaries(convos: PastConversation[]) {
    const cache = readMap(getDollySummaryKey(currentUserId));
    const folders = readMap(getDollyTopicKey(currentUserId));
    const todo = convos.filter(
      // A recap already has its name.
      (c) => c.messages.length >= 2 && !c.messages[0]?.recap && c.messages.some((m) => m.role === "assistant") && !cache[c.id]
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
          const { summary, topic } = await res.json();
          if (topic) {
            folders[c.id] = topic;
            setNamed((prev) => ({ ...prev, [c.id]: topic }));
          }
          if (summary) {
            updated[c.id] = summary;
            setSummaries((prev) => ({ ...prev, [c.id]: summary }));
          }
        }
      } catch { /* skip this one */ }
    }
    try { localStorage.setItem(getDollySummaryKey(currentUserId), JSON.stringify(updated)); } catch { /* */ }
    try { localStorage.setItem(getDollyTopicKey(currentUserId), JSON.stringify(folders)); } catch { /* */ }
  }

  // Open history drawer
  function openHistory(folder: FolderId | null = null) {
    setOpenFolder(folder);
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
    const year = d.getFullYear() === today.getFullYear() ? "" : `, ${d.getFullYear()}`;
    return `${dayOfWeek[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}${year}`;
  }

  const people = connections.map((c) => c.name).filter(Boolean);

  function titleOf(convo: PastConversation): string {
    const recap = convo.messages[0]?.recap;
    return recap ? `Your ${monthName(recap)} with Dolly` : summaries[convo.id] || getConvoPreview(convo);
  }

  /** Everything the Chats page shows about one chat. */
  function listed(convo: PastConversation): ListedChat {
    const folder = folderOf(convo.messages, named[convo.id], people);
    return {
      id: convo.id, day: convo.day, folder,
      title: titleOf(convo),
      preview: getLastDollyResponse(convo),
      when: formatConvoDate(convo.day),
      time: formatConvoTime(convo),
      messageCount: getConvoMessageCount(convo),
      person: folder === "connections" ? personIn(convo.messages, people) : null,
      messages: convo.messages,
    };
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

  const shell = "dl flex-1 min-h-0 flex flex-col relative w-full max-w-lg lg:max-w-3xl mx-auto";

  // ═══════════════════════════════════════════
  // VIEW: Chats, in their folders
  // ═══════════════════════════════════════════
  if (showHistory) {
    return (
      <main className={shell}>
        <div aria-hidden="true" className="dl-sky" />
        <DollyChatList
          chats={pastConversations.map(listed)}
          folder={openFolder}
          today={localDayKey(new Date())}
          activeId={conversationId}
          loading={historyLoading}
          failed={historyFailed}
          hasOlder={olderFrom !== null}
          note={transcriptNote}
          savingId={savingTranscript}
          bottomInset={keyboardInset}
          onFolder={setOpenFolder}
          onBack={() => setShowHistory(false)}
          onNew={startChat}
          onOpen={(id) => { const c = pastConversations.find((x) => x.id === id); if (c) loadConversation(c); }}
          onMove={moveChat}
          onSave={(id) => { const c = pastConversations.find((x) => x.id === id); if (c) void saveTranscript(c.messages, c.day, c.id); }}
          onDelete={setPendingDelete}
          onRecap={startRecap}
          onRetry={() => void loadHistory()}
          onOlder={() => void loadHistory((olderFrom ?? 0) + HISTORY_PAGE)}
        />
        {deleteSheet}
      </main>
    );
  }

  // ═══════════════════════════════════════════
  // VIEW: First page, and the chat
  // ═══════════════════════════════════════════

  // Real sky, not decoration: the divider above the thread reads from the same
  // ephemeris the almanac uses.
  const skyLine = (() => {
    const now = new Date();
    const part = dayPart(now);
    const when = part === "morning" ? "This morning" : part === "afternoon" ? "This afternoon" : "Tonight";
    try {
      // The same phase name Home and the Almanac show, from the same function.
      return `${when} · ${getMoonPhase(now).label} in ${getCurrentMoonSign(now).full}`;
    } catch {
      return when;
    }
  })();

  const lastMessage = messages[messages.length - 1];

  /** What a chat about to start is filed under, and what it offers to ask. */
  const draft = draftFolder ? TOPIC_INFO[isOwnFolder(draftFolder) ? "other" : (draftFolder as DollyTopic)] : null;
  const recapMonth = messages[0]?.recap;

  /** Said wherever someone is about to type a real thing about their life. */
  const finePrint = (
    <p className="text-center" style={{ fontFamily: "var(--font-ui)", fontSize: 11, lineHeight: 1.45, color: "var(--dl-soft)", margin: 0 }}>
      Dolly is an AI, not a person, and can be wrong. Astrology is a lens, not a prediction. You always have agency.
    </p>
  );

  /**
   * One text box, drawn in two places: tall inside the panel on the first
   * page, and docked under the thread once a chat is going.
   */
  const composer = (
    <>
      <div ref={composerRef} className="dl-composer flex items-end gap-2 transition-all"
        style={onHome
          ? { background: "var(--dl-field)", boxShadow: "0 0 0 1px var(--dl-field-edge)", borderRadius: 22, padding: "14px 16px" }
          : { background: "var(--dl-card)", border: "1px solid var(--dl-edge)", borderRadius: 99, padding: "5px 5px 5px 20px" }}>
        <textarea
          ref={inputRef}
          data-hero={onHome}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isStreaming ? "Dolly is reading your chart…" : onHome ? "Tell Dolly anything" : messages.length ? "Reply to Dolly" : draft?.placeholder ?? "Ask Dolly anything"}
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
          className={`flex-1 min-w-0 bg-transparent resize-none outline-none ${onHome ? "dl-field-text" : "dl-dock-text my-2.5"}`}
          /* 16px exactly. Below that, iOS zooms the page in when the field
             takes focus and leaves it zoomed — the usual "fix" for which is
             maximum-scale=1, which takes pinch-zoom away from everyone (see
             the viewport in layout.tsx). Sizing the input correctly solves
             it without costing anyone their magnification. */
          style={{ minHeight: onHome ? HERO_FIELD_H : 24, maxHeight: COMPOSER_MAX_H, fontSize: 16, lineHeight: 1.45, fontFamily: "var(--font-ui)", color: onHome ? "var(--dl-field-ink)" : "var(--dl-ink)" }}
        />
        {/* Send, or Stop while she is writing. There was no way to stop a
            reply at all: the only route to the abort controller was "New
            chat", which destroyed the conversation. */}
        {!onHome && (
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
            style={{ background: "var(--dl-send)", color: "var(--dl-send-ink)" }}
          >
            {isStreaming ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
            ) : <Icon name="up" size={18} width={2} />}
          </button>
        )}
      </div>
      {onHome && (
        <button
          type="button"
          /* With nothing typed yet it puts the cursor in the box, so the
             biggest button on the page always does something. */
          onClick={() => { if (input.trim()) handleSend(); else inputRef.current?.focus(); }}
          className="w-full flex items-center justify-center gap-2.5 mt-[11px] transition-transform active:scale-[0.99]"
          style={{ minHeight: 50, borderRadius: 25, background: "var(--dl-cta)", color: "var(--dl-cta-ink)", fontFamily: "var(--font-ui)", fontSize: 15, fontWeight: 600 }}
        >
          Talk to Dolly <Icon name="right" size={18} />
        </button>
      )}
      {input.trim().length > PROMPT_LIMITS.message && (
        <p role="status" className="text-center mt-2" style={{ fontFamily: "var(--font-ui)", fontSize: 12, color: onHome ? "var(--dl-hero-ink)" : "var(--dl-soft)" }}>
          This is a long one. Dolly reads the first {PROMPT_LIMITS.message.toLocaleString()} characters, and this is {input.trim().length.toLocaleString()}.
        </p>
      )}
    </>
  );

  /**
   * Free accounts are told the price before they spend a question on it, not
   * after they have typed something real and a paywall appears over it.
   */
  const planNote = (
    <>
      {/* Trial days left, or the plain end-of-trial state. */}
      <TrialNote onSeePlans={() => setShowPlans(true)} className="px-1 mt-2.5" />
      {/* Only when TrialNote has nothing to say (e.g. the trial state
          has not resolved), so the two never repeat each other. */}
      {tier === "free" && trial.state === "none" && (
        <div className="px-1 mt-1 flex flex-wrap items-center gap-x-2" style={{ fontFamily: "var(--font-ui)", fontSize: 12.5, color: "var(--dl-soft)" }}>
          <span>Talking with Dolly is part of Mapped+.</span>
          <button onClick={() => setShowPlans(true)} className="min-h-[44px] flex items-center font-semibold" style={{ color: "var(--dl-ink)", textDecoration: "underline", textUnderlineOffset: 3 }}>
            See what&rsquo;s included
          </button>
        </div>
      )}
    </>
  );

  /**
   * The paid boundary, said out loud, for the 24 hours after someone closes
   * the paywall. It used to be complete silence: the box, the button and every
   * starter did nothing, with nothing on screen to explain it.
   */
  const upgradeBox = upgradeNotice && (
    <div className="relative z-10 px-1 py-2 flex flex-col items-center gap-2.5">
      <p className="text-center" style={{ fontFamily: "var(--font-ui)", fontSize: 13, lineHeight: 1.6, color: "var(--dl-ink)", background: "var(--dl-card)", border: "1px solid var(--dl-edge)", borderRadius: 14, padding: "12px 16px", margin: 0 }}>
        {AI_UPGRADE_MESSAGE}
      </p>
      <button onClick={() => setShowPlans(true)} className="px-4 min-h-[44px] rounded-full font-semibold transition-transform active:scale-[0.98]" style={{ background: "var(--dl-send)", color: "var(--dl-send-ink)", fontFamily: "var(--font-ui)", fontSize: 13 }}>
        See plans
      </button>
    </div>
  );

  return (
    <main className={shell}>
      <style>{`
        /* The streaming reply grows every token; browser scroll anchoring
           would try to compensate and fight our own scrolling. */
        .dl-live{overflow-anchor:none}
        @media (prefers-reduced-motion: reduce){
          .dl-rise{animation:none}
          [class*="dl-"]{animation-duration:.001ms!important}
        }
      `}</style>
      <div aria-hidden="true" className="dl-sky" />

      {/* Her name, the chats, and a new one. The AI mark stays beside the name
          on every one of her screens: a portrait and a first name read as a
          person unless something says otherwise. */}
      <div className="relative z-10 shrink-0 flex items-center px-2" style={{ height: 52 }}>
        <div className="flex" style={{ width: 88 }}>
          <IconButton name="chats" label="Your chats" onClick={() => openHistory()} />
        </div>
        <div className="flex-1 min-w-0 flex items-center justify-center gap-2">
          <h1 className="truncate" style={{ fontFamily: "var(--font-heading)", fontSize: 21, letterSpacing: "0.07em", color: "var(--dl-ink)", margin: 0 }}>DOLLY</h1>
          <span
            aria-label="Dolly is an AI assistant"
            className="shrink-0"
            style={{ fontFamily: "var(--font-ui)", fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", padding: "2px 6px", borderRadius: 4, color: "var(--dl-soft)", border: "1px solid currentColor" }}
          >
            AI
          </span>
        </div>
        <div className="flex justify-end" style={{ width: 88 }}>
          {messages.length > 0 && (
            <IconButton
              name="save" label="Save this conversation as a PDF transcript" size={19}
              onClick={() => saveTranscript(messages, viewingDay ?? undefined)}
              disabled={savingTranscript !== null} busy={savingTranscript === "current"}
            />
          )}
          <IconButton name="pen" label="New chat" size={19} onClick={() => startChat(null)} />
        </div>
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
          style={{ fontFamily: "var(--font-ui)", fontSize: 12.5, color: "var(--dl-ink)", background: "var(--dl-card)" }}
        >
          {transcriptNote}
        </div>
      )}

      {onHome ? (
        <DollyHome
          name={firstNameOf(userName) ?? null}
          composer={composer}
          note={<>{planNote}{upgradeBox}</>}
          finePrint={finePrint}
          last={latest && { title: titleOf(latest), art: <FolderArt folder={folderOf(latest.messages, named[latest.id], people)} size={34} />, open: () => loadConversation(latest) }}
          bottomInset={keyboardInset}
          onAsk={(q) => handleSend(q)}
          onFolder={(t) => openHistory(t)}
          onAll={() => openHistory()}
        />
      ) : (
      <>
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
        className="dl-noscroll relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pt-2 pb-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
        style={{ ["--tw-ring-color" as string]: "var(--dl-acc)" }}
      >
        <div className="flex flex-col gap-[18px]">
          <div className="text-center" style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, color: "var(--dl-soft)" }}>
            {skyLine}
          </div>

          {/* A new chat inside a folder: its name, and something to ask. */}
          {messages.length === 0 && draft && draftFolder && (
            <div className="dl-rise flex flex-col items-center text-center pt-6">
              <FolderArt folder={draftFolder} size={84} />
              <p style={{ fontFamily: "var(--font-serif)", fontSize: 24, lineHeight: 1.15, margin: "14px 0 0" }}>{folderLabel(draftFolder)}</p>
              <p style={{ fontFamily: "var(--font-ui)", fontSize: 13.5, lineHeight: 1.5, color: "var(--dl-soft)", margin: "6px 0 18px", maxWidth: 300 }}>
                This chat will be saved in this folder.
              </p>
              {upgradeBox}
              <div className="w-full flex flex-col gap-2" style={{ maxWidth: 420 }}>
                {draft.starters.map((q) => (
                  <button key={q} onClick={() => handleSend(q)} className="w-full text-left flex items-center gap-3 transition-transform active:scale-[0.99]"
                    style={{ minHeight: 50, padding: "10px 16px", borderRadius: 18, background: "var(--dl-card)", border: "1px solid var(--dl-edge)", fontFamily: "var(--font-ui)", fontSize: 14, color: "var(--dl-ink)" }}>
                    <span className="flex-1">{q}</span>
                    <span style={{ color: "var(--dl-acc)" }}><Icon name="chevron" size={15} /></span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {recapMonth && (
            <div className="dl-rise pt-1">
              <FolderArt folder="recaps" size={64} />
              <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 27, lineHeight: 1.08, margin: "8px 0 0" }}>Your {monthName(recapMonth)} with Dolly</h2>
            </div>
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
                style={{ fontFamily: "var(--font-ui)", fontSize: 10.5, color: "var(--dl-soft)" }}
              >
                {formatThreadStamp(msg.timestamp)}
              </div>
            ) : null;

            const withDivider = (node: React.ReactNode) =>
              divider ? <div key={`g-${msg.id}`} className="contents">{divider}{node}</div> : node;

            if (msg.role === "user") {
              return withDivider(
                <div key={msg.id} role="article" className="dl-rise self-end max-w-[82%]" style={{ background: "var(--dl-me)", color: "var(--dl-me-ink)", borderRadius: 20, padding: "10px 16px" }}>
                  {/* Who is speaking. On screen the side of the thread and the
                      colour say it; read aloud, every turn ran together into
                      one voice and the conversation was unfollowable. */}
                  <span className="sr-only">You said: </span>
                  <p className="whitespace-pre-wrap break-words" style={{ fontFamily: "var(--font-ui)", fontSize: 15, lineHeight: 1.45, margin: 0 }}>{msg.content}</p>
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
                      color: "var(--dl-ink)",
                      background: "var(--dl-card)", border: "1px solid var(--dl-edge)",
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
                  className="dl-rise self-start flex items-center gap-1.5"
                  style={{ padding: "8px 0" }}
                  aria-label="Dolly is writing"
                >
                  {[0, 0.18, 0.36].map((d) => (
                    <span key={d} className="rounded-full" style={{ width: 7, height: 7, background: "var(--dl-acc)", animation: `dl-dot 1.1s ease-in-out ${d}s infinite` }} />
                  ))}
                </div>
              );
            }

            return withDivider(
              <div key={msg.id} role="article" className="flex flex-col gap-4">
                {/* Straight on the page, like any AI chat. Only the reader's
                    own messages sit in a bubble. */}
                <div className={`dl-rise ${live ? "dl-live" : ""}`}>
                  <span className="sr-only">Dolly said: </span>
                  {meta?.lead && (
                    <p style={{ fontFamily: "var(--font-serif)", fontSize: 21, lineHeight: 1.25, color: "var(--dl-ink)", margin: "0 0 10px" }}>
                      {meta.lead}
                    </p>
                  )}
                  <div className="whitespace-pre-wrap break-words" style={{ fontFamily: "var(--font-ui)", fontSize: 15, lineHeight: 1.62, color: "var(--dl-ink)" }}>
                    {body}
                    {live && (
                      <span className="inline-block w-1.5 h-4 animate-pulse ml-0.5 align-middle" style={{ background: "var(--dl-acc)" }} />
                    )}
                  </div>
                  {/* What the answer rests on, from the chart, the sky or a card. */}
                  {!!meta?.tags.length && (
                    <div className="flex flex-wrap gap-1.5 mt-3.5">
                      {meta.tags.map((tag) => {
                        const art = tagArt(tag);
                        return (
                          <span key={tag.label} className="inline-flex items-center gap-1.5"
                            style={{ minHeight: 30, padding: "3px 11px 3px 8px", borderRadius: 15, fontFamily: "var(--font-ui)", fontSize: 12, fontWeight: 500, background: "var(--dl-card)", border: "1px solid var(--dl-edge)", color: "var(--dl-ink)" }}>
                            {art
                              // eslint-disable-next-line @next/next/no-img-element
                              ? <img src={art} alt="" aria-hidden="true" width={20} height={20} style={{ width: 20, height: 20, objectFit: "contain" }} />
                              : <span className="rounded-full" style={{ width: 7, height: 7, margin: "0 3px", background: TYPE_COLOR[tag.kind] }} />}
                            {tag.label}
                          </span>
                        );
                      })}
                    </div>
                  )}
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
                    style={{ minHeight: 44, padding: "0 18px", borderRadius: 22, background: "var(--dl-cta)", color: "var(--dl-cta-ink)" }}
                  >
                    <span style={{ fontFamily: "var(--font-ui)", fontSize: 13.5, fontWeight: 600 }}>{meta.action.label}</span>
                    <Icon name="right" size={15} />
                  </a>
                )}
                {isLatest && !!meta?.follow.length && (
                  <div className="flex flex-wrap gap-2 self-start">
                    {meta.follow.map((f) => (
                      <button
                        key={f}
                        onClick={() => handleSend(f)}
                        disabled={isStreaming}
                        className="font-medium transition-transform active:scale-[0.98] disabled:opacity-40"
                        style={{ minHeight: 44, padding: "8px 16px", borderRadius: 22, background: "var(--dl-card)", border: "1px solid var(--dl-edge)", color: "var(--dl-ink)", fontFamily: "var(--font-ui)", fontSize: 13.5, textAlign: "left" }}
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
              <p className="text-center" style={{ fontFamily: "var(--font-body)", fontSize: 12.5, lineHeight: 1.6, color: "var(--dl-ink)", margin: 0 }}>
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
          /* Rides up with the composer. At a fixed height it sat UNDER the
             keyboard-cleared composer, so the one control that gets you back
             to the newest message was unreachable exactly when the keyboard
             was up. */
          style={{ bottom: 118 + keyboardInset, transform: "translateX(-50%)", padding: "8px 15px", borderRadius: 99, background: "var(--card)", border: "0.5px solid var(--border-card)", boxShadow: "0 6px 20px rgba(0,0,0,0.35)", color: "var(--foreground)", fontFamily: "var(--font-ui)", fontSize: 12, fontWeight: 600 }}
        >
          {isStreaming ? "Dolly is writing" : "Latest"}
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M5 12l7 7 7-7" />
          </svg>
        </button>
      )}

      {messages.length > 0 && upgradeBox && <div className="px-4">{upgradeBox}</div>}

      {/* The text box, docked. The tab for reporting a bug sits in the gutter
          beside it (see BugReportButton). */}
      <div
        className="relative z-10 shrink-0 px-4 pt-2"
        style={{
          // max(), so the gesture bar on a notched phone is cleared when no
          // keyboard is up, and the keyboard wins when one is. This screen
          // had neither: no safe-area padding anywhere, so the composer sat
          // in the home-indicator strip on an iPhone.
          paddingBottom: `max(0.8rem, env(safe-area-inset-bottom), ${keyboardInset}px)`,
        }}
      >
        {composer}
        {/* Said once, where someone about to type a real thing about their
            life will see it: who they are talking to. */}
        <div className="mt-2">{finePrint}</div>
      </div>
      </>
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

      {PaywallModal}
    </main>
  );
}
