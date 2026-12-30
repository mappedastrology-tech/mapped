"use client";

/**
 * Tarot Tab — full tarot & oracle deck experience.
 *
 * Flow:
 *  1. My Decks → deck grid (owned decks + store tab)
 *  2. Spread Selection → pick a spread or freestyle mode
 *  3. Card Pick → fanned deck, swipe to pick card for each spread position
 *  4. Card Detail → tap any placed card to see full reading
 *  5. Freestyle (Fanned) → swipe-to-select from fanned arc
 *  6. (removed — was Scattered freestyle mode)
 */

import { offerSupport } from "@/lib/supportCheck";
import { Fragment, useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useHoldStill } from "@/lib/holdStill";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  ALL_CARDS, SPREADS, ORACLE_DECKS, SUIT_INFO, TAROT_REFLECTION_NOTE,
  shuffleDeck, shuffleArray, drawCards, getCardImagePath, CARD_BACK_IMAGE,
  type TarotCard, type TarotSpread, type DrawnCard, type OracleDeck,
} from "@/lib/tarot";
import { tarotMeanings } from "@/lib/tarotMeanings";
import { type OracleCard, type OracleDeckInfo } from "@/lib/stitchedAnimalOracle";
import { ORACLE_DECKS as ORACLE_DECK_REGISTRY, getOracleDeck, deckHasReversals } from "@/lib/oracleDecks";
import { drawReversed, spreadAvailableForDeck, yesNoVerdict } from "@/lib/tarotDraw";
import { layoutSpread } from "@/lib/spreadLayout";
import { useInPageBack } from "@/lib/useInPageBack";
import DeckStore from "@/components/tarot/DeckStore";
import { fetchDeckEntitlements, NO_ENTITLEMENTS } from "@/lib/freeDeck";
import { shareReadingAsImage, SHARE_SAID, type ShareOutcome } from "@/lib/shareCard";
import Image from "next/image";
import { cardThumb, onCardThumbError } from "@/lib/cardThumb";
import FreeDeckPrompt from "@/components/firstVisit/FreeDeckPrompt";
import { usePaywall } from "@/hooks/usePaywall";
import { getPullUsageToday, incrementPullUsage, TAROT_TAB_PULL_KEY } from "@/lib/tier";
import { getDailyPull, claimDailyPull, sameDeck, type DailyPull } from "@/lib/tarotDailyPull";
import ReadingsHub from "@/components/tarot/ReadingsHub";
import PullBanner from "@/components/tarot/PullBanner";
import SavedPanel from "@/components/tarot/SavedPanel";
import { saveReading as saveToJournal } from "@/components/tarot/journalStore";
import { newReadingId, type JournalReading, type PullKind } from "@/lib/tarotJournal";
import { parseBirthday, isFreeSpecialId, isFreeSpecialKind, pullDone, type Birthday, type SpecialPull } from "@/lib/tarotSpecialDays";
import { loadReadings } from "@/components/tarot/journalStore";

/* ─── Types ─── */
type View = "decks" | "spreads" | "intention" | "picking" | "spread-view" | "card-detail" | "freestyle-fan";
type DeckTab = "my-decks" | "store";

const CARD_W = 74;
const CARD_H = Math.round(CARD_W * 1.6);

/* ─── Per-spread guide copy (design "About this spread" panel) ─── */
const SPREAD_GUIDES: Record<string, string> = {
  "yes-no": "Best for a single, well-framed question. Upright leans yes; reversed leans no — read the card’s meaning for the nuance behind the answer.",
  "relationship": "Maps a connection from both sides. Reach for it when you want to understand a dynamic — romantic, family, or work — rather than a yes/no verdict.",
  "horseshoe": "A gentle arc from where a situation came from to where it’s heading, with a card of advice in between. Good for a decision you’re sitting with.",
  "celtic-cross": "The classic deep-dive. Ten positions cover the heart of a matter, what crosses it, your inner world, outside forces, and the likely outcome. Give it time.",
  "freestyle": "No fixed positions — draw one card at a time and let the reading find its own shape. Best when you don’t have a set question yet.",
};

interface UserChart {
  planets?: { name: string; sign: string; signNum: number }[];
  bigThree?: { sun: string; moon: string; rising: string };
}

/* ═══════════════════════════════════════════
   Main Component
   ═══════════════════════════════════════════ */

// Solid panels for the phone card screens, so no background art shows behind
// the words. Colors follow the desktop reading row (cream, tan, light rose).
const PANEL = { backgroundColor: "var(--rd-panel)", border: "1px solid var(--rd-line)" } as const;
const TILE = { backgroundColor: "var(--rd-tile)", border: "1px solid var(--rd-line)" } as const;
const SHADOW_PANEL = { backgroundColor: "var(--rd-shadow)", border: "1px solid var(--rd-line)" } as const;

export default function TarotTab() {
  const router = useRouter();

  /* ─── Auth — user ID for scoped localStorage ─── */
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  /* ─── Core State ─── */
  const [view, setView] = useState<View>("decks");
  const [deckTab, setDeckTab] = useState<DeckTab>("my-decks");
  const [justPurchasedDeck, setJustPurchasedDeck] = useState<string | null>(null);
  const [ownedStoreDecks, setOwnedStoreDecks] = useState<string[]>([]);
  // Until ownership has loaded, oracle decks show a neutral row, so a deck the
  // person owns never flashes as "In the Deck Store".
  const [decksLoaded, setDecksLoaded] = useState(false);

  // Store deep-links: ?deck_purchased=<id> (back from Stripe success) opens the
  // store with a success banner; ?store=1 (checkout cancelled) reopens the store.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const purchased = params.get("deck_purchased");
      if (purchased) { setDeckTab("store"); setJustPurchasedDeck(purchased); }
      else if (params.get("store")) setDeckTab("store");
      if (purchased || params.get("store")) {
        window.history.replaceState({}, "", window.location.pathname);
      }
    } catch { /* ignore */ }
  }, []);

  // Oracle decks this account can play — shown in My Decks alongside the free
  // decks. Read through fetchDeckEntitlements, the same function the desktop
  // tarot screen, the Deck Store and the daily card use. This used to read
  // purchased_decks alone, so on the phone a Mapped Complete account (which
  // is lent every deck, nothing written to purchased_decks) saw every oracle
  // deck as "Not in your collection yet", while desktop showed them open.
  useEffect(() => {
    let alive = true;
    (async () => {
      const { owned } = await fetchDeckEntitlements().catch(() => NO_ENTITLEMENTS);
      if (alive) { setOwnedStoreDecks([...owned]); setDecksLoaded(true); }
    })();
    return () => { alive = false; };
  }, [justPurchasedDeck]);
  const [selectedDeck, setSelectedDeck] = useState<string>("classic-tarot");
  const [selectedSpread, setSelectedSpread] = useState<TarotSpread | null>(null);
  const [shuffledDeck, setShuffledDeck] = useState<TarotCard[]>([]);
  const [userChart, setUserChart] = useState<UserChart | null>(null);
  const [oracleDecks, setOracleDecks] = useState<OracleDeck[]>(ORACLE_DECKS);

  /* ─── Oracle deck state ─── */
  const isOracleDeck = ORACLE_DECK_REGISTRY.some(d => d.id === selectedDeck);
  const activeOracleDeck: OracleDeckInfo | null = isOracleDeck ? (getOracleDeck(selectedDeck) ?? null) : null;
  const [shuffledOracleCards, setShuffledOracleCards] = useState<OracleCard[]>([]);
  const [pickedOracleCards, setPickedOracleCards] = useState<{ card: OracleCard; revealed: boolean; positionIndex: number; reversed: boolean }[]>([]);
  const [detailOracleCard, setDetailOracleCard] = useState<{ card: OracleCard; reversed: boolean } | null>(null);
  /**
   * Whether this deck reads reversed. Classic tarot does; an oracle deck only
   * when it has reversed meanings (Bird Oracle yes, Stitched Animal no).
   */
  const canReverse = deckHasReversals(selectedDeck);

  /* ─── Spread picking state ─── */
  const [pickedCards, setPickedCards] = useState<DrawnCard[]>([]); // cards placed in spread
  const [currentPickPos, setCurrentPickPos] = useState(0); // which spread position we're picking for
  const [fanRotation, setFanRotation] = useState(0); // fan angle controlled by touch

  /* ─── Freestyle state ─── */
  const [freestylePicks, setFreestylePicks] = useState<DrawnCard[]>([]);

  /* ─── Spread select-confirm state (design select → about → begin flow) ─── */
  const [pendingSpreadId, setPendingSpreadId] = useState<string | null>(null); // spread id, or "freestyle"
  const [question, setQuestion] = useState("");

  /* ─── Card detail state ─── */
  const [detailCard, setDetailCard] = useState<DrawnCard | null>(null);
  const [detailPosition, setDetailPosition] = useState<{ name: string; description: string } | undefined>();
  const [expandedReadingCard, setExpandedReadingCard] = useState<number | null>(null);

  /* ─── Share state ─── */
  const [copiedShare, setCopiedShare] = useState<{ key: string; said: string } | null>(null);
  const sayShared = useCallback((how: ShareOutcome, key: string) => {
    if (how === "cancelled") return;
    setCopiedShare({ key, said: SHARE_SAID[how] });
    setTimeout(() => setCopiedShare(null), 2500);
  }, []);

  /* ─── Fan touch state ─── */
  const fanRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; rotation: number } | null>(null);

  /* ─── Load user chart for AstroTarot ─── */
  useEffect(() => {
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;
        setCurrentUserId(session.user.id);
        const { data } = await supabase.from("charts").select("*")
          .eq("user_id", session.user.id).order("created_at", { ascending: false }).limit(1).single();
        if (data) setUserChart({ planets: data.planets || [], bigThree: data.big_three });
        if (data) setBirthday(parseBirthday(data.birth_date));
      } catch { /* ignore */ }
    })();
  }, []);

  /* ─── Saved readings ───
   * A reading saves itself once its last card is drawn (Dec 2026, replacing
   * the Save button). It goes to the same device key and account table as
   * before, now with which pull it was, so the calendar and the Readings list
   * can show it. Name, question, note and tags are set in the panel under the
   * reading (SavedPanel).
   */
  const [birthday, setBirthday] = useState<Birthday | null>(null);
  const [specialPull, setSpecialPull] = useState<SpecialPull | null>(null);
  /** The spread a special pull is drawn as: three cards (four for New Year) with their own positions. */
  const specialSpread = useMemo<TarotSpread | null>(() => {
    if (!specialPull) return null;
    return {
      id: `special-${specialPull.kind}`,
      name: specialPull.pullName,
      cardCount: specialPull.positions.length,
      description: specialPull.purpose,
      whenToUse: specialPull.purpose,
      positions: specialPull.positions.map((p, i, all) => ({ name: p.name, description: p.description, x: Math.round(((i + 1) / (all.length + 1)) * 100), y: 50 })),
    };
  }, [specialPull]);
  const spreadById = useCallback((id: string): TarotSpread | undefined => (
    specialSpread && specialSpread.id === id ? specialSpread : SPREADS.find((s) => s.id === id)
  ), [specialSpread]);

  const [savedReadingId, setSavedReadingId] = useState<string | null>(null);

  const saveReading = useCallback((savedAs?: string): string | null => {
    const special = !!(specialSpread && selectedSpread?.id === specialSpread.id && specialPull);
    const kind: PullKind = special ? specialPull!.kind : selectedSpread?.id === "single" ? "daily" : "spread";
    const reading: JournalReading = {
      id: savedAs ?? newReadingId(),
      date: new Date().toISOString(),
      deck: selectedDeck,
      spreadName: selectedSpread?.name || "Freestyle",
      cards: [],
      kind,
      ...(question.trim() ? { question: question.trim() } : {}),
    };

    if (isOracleDeck && pickedOracleCards.length > 0) {
      reading.cards = pickedOracleCards.map((p, i) => ({
        name: p.card.animal,
        keywords: [p.card.keyword],
        reversed: p.reversed,
        position: selectedSpread?.positions[i]?.name,
      }));
    } else if (pickedCards.length > 0) {
      reading.cards = pickedCards.map((dc, i) => ({
        name: dc.card.name,
        keywords: dc.reversed ? dc.card.reversedKeywords : dc.card.uprightKeywords,
        reversed: dc.reversed,
        position: selectedSpread?.positions[i]?.name,
      }));
    } else if (freestylePicks.length > 0) {
      reading.cards = freestylePicks.map((dc) => ({
        name: dc.card.name,
        keywords: dc.reversed ? dc.card.reversedKeywords : dc.card.uprightKeywords,
        reversed: dc.reversed,
      }));
    }

    if (reading.cards.length === 0) return null;
    if (savedAs) {
      // Keep the date, and any name, note and tags already given to it.
      const kept = loadReadings(currentUserId).find((r) => r.id === savedAs);
      if (!kept) return null;
      saveToJournal(currentUserId, { ...reading, ...kept, cards: reading.cards });
      return savedAs;
    }
    saveToJournal(currentUserId, reading);
    return reading.id;
  }, [selectedDeck, selectedSpread, isOracleDeck, pickedOracleCards, pickedCards, freestylePicks, currentUserId, question, specialSpread, specialPull]);

  const [readingSaved, setReadingSaved] = useState(false);

  const handleSaveReading = useCallback(() => {
    if (readingSaved) return;
    const id = saveReading();
    if (!id) return;
    setSavedReadingId(id);
    setReadingSaved(true);
  }, [saveReading, readingSaved]);

  // A fanned reading has no last card, so more can be drawn after it is saved.
  // Those join the saved reading instead of being left out of it.
  const fannedCount = isOracleDeck ? pickedOracleCards.length : freestylePicks.length;
  const fannedSaved = useRef(0);
  useEffect(() => {
    if (view !== "freestyle-fan") return;
    if (!savedReadingId) { fannedSaved.current = 0; return; }
    if (fannedSaved.current === 0) { fannedSaved.current = fannedCount; return; }
    if (fannedCount <= fannedSaved.current) return;
    fannedSaved.current = fannedCount;
    saveReading(savedReadingId);
  }, [view, savedReadingId, fannedCount, saveReading]);

  // Reset saved flag when starting a new reading
  useEffect(() => {
    setReadingSaved(false);
    setSavedReadingId(null);
  }, [selectedSpread]);
  useEffect(() => {
    if (pickedCards.length === 0 && pickedOracleCards.length === 0 && freestylePicks.length === 0) {
      setReadingSaved(false);
      setSavedReadingId(null);
    }
  }, [pickedCards.length, pickedOracleCards.length, freestylePicks.length]);

  // Save once the last card of a spread is drawn. A reading stopped halfway
  // is not saved.
  const spreadComplete = view === "spread-view" && !!selectedSpread
    && (isOracleDeck ? pickedOracleCards.length : pickedCards.length) === selectedSpread.cardCount;
  // A daily card shown again from the server (drawn earlier today, maybe on
  // another device) is already in Your readings, so it isn't saved twice.
  const restoredPull = useRef(false);
  useEffect(() => {
    if (spreadComplete && !readingSaved && !restoredPull.current) handleSaveReading();
  }, [spreadComplete, readingSaved, handleSaveReading]);

  // Bring readings made on another device onto this one.
  useEffect(() => {
    if (!currentUserId) return;
    import("@/lib/completionSync").then((m) => m.syncTarotReadings()).catch(() => {});
  }, [currentUserId]);

  /* ─── Free plan: one Daily Pull a day ───
   * The same rule desktop has always had ("Free includes one card a day").
   * Free accounts get the one-card Daily Pull once a day; every other spread,
   * Fanned, and a second pull wait for Mapped+. Without this the phone Tarot
   * tab let a Free account draw every spread as often as it liked.
   */
  const { gate, canAccess, PaywallModal } = usePaywall();
  const unlimitedPulls = canAccess("unlimited_pulls");
  /** Only for opening a spread: true when the spread is open to this plan. */
  const spreadOpen = useCallback((spreadId: string): boolean => {
    if (unlimitedPulls || spreadId === "single" || isFreeSpecialId(spreadId)) return true;
    return !gate("unlimited_pulls");
  }, [unlimitedPulls, gate]);
  /** For a draw itself: true when it may go ahead. Counts a Free pull. */
  const allowDraw = useCallback((spreadId: string): boolean => {
    if (unlimitedPulls) return true;
    // Full and new moon pulls are free, once per moon, and never touch the
    // free daily card's count.
    if (isFreeSpecialId(spreadId)) {
      const done = !!specialPull && pullDone(specialPull, loadReadings(currentUserId));
      return done ? !gate("unlimited_pulls") : true;
    }
    if (spreadId !== "single") return !gate("unlimited_pulls");
    if (getPullUsageToday(TAROT_TAB_PULL_KEY) >= 1) return !gate("unlimited_pulls");
    incrementPullUsage(TAROT_TAB_PULL_KEY);
    return true;
  }, [unlimitedPulls, gate, specialPull, currentUserId]);

  /** Scrolls the deck page down to Your readings. */
  const goToReadings = useCallback(() => {
    document.getElementById("your-readings")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  // Opened from the journal at the saved readings. The page lays itself out in
  // steps, so the browser's own jump lands before the list is there.
  useEffect(() => {
    if (window.location.hash !== "#your-readings") return;
    const t = window.setTimeout(() => document.getElementById("your-readings")?.scrollIntoView({ block: "start" }), 600);
    return () => window.clearTimeout(t);
  }, []);
  /** From a finished reading: back to the deck page, at Your readings. */
  const showReadings = useCallback(() => {
    setView("decks");
    setDeckTab("my-decks");
    window.setTimeout(() => document.getElementById("your-readings")?.scrollIntoView({ block: "start" }), 80);
  }, []);

  /** The pull banner and the calendar start a special pull here. */
  const startSpecialPull = useCallback((pull: SpecialPull) => {
    const id = `special-${pull.kind}`;
    if (!spreadOpen(id)) return;
    setSpecialPull(pull);
    setPendingSpreadId(id);
    setQuestion("");
    setView("intention");
  }, [spreadOpen]);

  /* ─── Start a spread reading ─── */
  const handleStartSpread = useCallback((spread: TarotSpread) => {
    restoredPull.current = false;
    setSelectedSpread(spread);
    if (isOracleDeck && activeOracleDeck) {
      const shuffled = shuffleArray(activeOracleDeck.cards);
      setShuffledOracleCards(shuffled);
      setPickedOracleCards([]);
    } else {
      const deck = shuffleDeck(ALL_CARDS);
      setShuffledDeck(deck);
    }
    setPickedCards([]);
    setCurrentPickPos(0);
    setFanRotation(0);
    setExpandedReadingCard(null);
    setView("picking");
  }, [isOracleDeck, activeOracleDeck]);

  /*
   * Free daily card, counted by the server (lib/tarotDailyPull). serverDaily
   * is true once the server has answered for this draw; when it can't, the
   * old browser count in allowDraw still applies, so a dropped connection
   * never costs anyone their card.
   */
  const serverDaily = useRef(false);
  const dailyBusy = useRef(false);

  /** Shows today's card again when it was drawn from this deck. False otherwise. */
  const showDrawnPull = useCallback((p: DailyPull): boolean => {
    const spread = spreadById("single");
    if (!spread || !p.card || !sameDeck(p.deck, selectedDeck)) return false;
    const reversed = !!p.reversed;
    if (isOracleDeck) {
      const card = activeOracleDeck?.cards.find(c => c.animal === p.card);
      if (!card) return false;
      restoredPull.current = true;
      setSelectedSpread(spread);
      setPickedCards([]);
      setPickedOracleCards([{ card, revealed: true, positionIndex: 0, reversed: canReverse && reversed }]);
    } else {
      const card = ALL_CARDS.find(c => c.name === p.card);
      if (!card) return false;
      restoredPull.current = true;
      setSelectedSpread(spread);
      setPickedOracleCards([]);
      setPickedCards([{ card, reversed, revealed: true, positionIndex: 0 }]);
    }
    setCurrentPickPos(0);
    setExpandedReadingCard(null);
    setView("spread-view");
    return true;
  }, [spreadById, selectedDeck, isOracleDeck, activeOracleDeck, canReverse]);

  /**
   * Before a Free account's daily card: "start" when it hasn't been drawn
   * today, "blocked" when it has (today's card is shown again, or the plans
   * page opens when it came from another deck), "fallback" when the server
   * can't say.
   */
  const beginFreeDaily = useCallback(async (): Promise<"start" | "blocked" | "fallback"> => {
    const p = currentUserId ? await getDailyPull() : null;
    if (!p) { serverDaily.current = false; return "fallback"; }
    serverDaily.current = true;
    if (p.card) {
      if (!showDrawnPull(p)) gate("unlimited_pulls");
      return "blocked";
    }
    // Keep the old browser count in step, for older parts of the app.
    incrementPullUsage(TAROT_TAB_PULL_KEY);
    return "start";
  }, [currentUserId, showDrawnPull, gate]);

  /* ─── Pick a card from the fan for current spread position ─── */
  const pickRef = useRef<(deckIndex: number, claimedReversed?: boolean) => void>(() => {});
  const pickCardForSpread = useCallback((deckIndex: number, claimedReversed?: boolean) => {
    if (!selectedSpread) return;

    // A Free daily card is recorded on the server before it's shown. If
    // another tab or device drew first, that card is shown instead.
    if (claimedReversed === undefined && !unlimitedPulls && selectedSpread.id === "single" && serverDaily.current) {
      if (dailyBusy.current) return;
      const name = isOracleDeck ? shuffledOracleCards[deckIndex]?.animal : shuffledDeck[deckIndex]?.name;
      if (!name) return;
      const reversed = drawReversed(selectedSpread.id, isOracleDeck ? canReverse : true);
      dailyBusy.current = true;
      void claimDailyPull(selectedDeck, name, reversed).then((r) => {
        dailyBusy.current = false;
        if (r && r.card && !(sameDeck(r.deck, selectedDeck) && r.card === name)) {
          if (!showDrawnPull(r)) { setView("spreads"); gate("unlimited_pulls"); }
          return;
        }
        pickRef.current(deckIndex, r ? !!r.reversed : reversed);
      });
      return;
    }

    if (isOracleDeck) {
      const oCard = shuffledOracleCards[deckIndex];
      if (!oCard || pickedOracleCards.some(p => p.card.id === oCard.id)) return;
      const newPicked = [...pickedOracleCards, { card: oCard, revealed: false, positionIndex: currentPickPos, reversed: claimedReversed ?? drawReversed(selectedSpread.id, canReverse) }];
      setPickedOracleCards(newPicked);
      if (currentPickPos + 1 < selectedSpread.cardCount) {
        setCurrentPickPos(currentPickPos + 1);
        setFanRotation(0);
      } else {
        setView("spread-view");
      }
      return;
    }

    const card = shuffledDeck[deckIndex];
    if (!card) return;
    if (pickedCards.some(p => p.card.id === card.id)) return;

    const drawn: DrawnCard = {
      card,
      reversed: claimedReversed ?? drawReversed(selectedSpread.id, true),
      revealed: false,
      positionIndex: currentPickPos,
    };

    const newPicked = [...pickedCards, drawn];
    setPickedCards(newPicked);

    if (currentPickPos + 1 < selectedSpread.cardCount) {
      setCurrentPickPos(currentPickPos + 1);
      setFanRotation(0);
    } else {
      setView("spread-view");
    }
  }, [shuffledDeck, pickedCards, currentPickPos, selectedSpread, isOracleDeck, shuffledOracleCards, pickedOracleCards, canReverse, unlimitedPulls, selectedDeck, showDrawnPull, gate]);
  pickRef.current = pickCardForSpread;

  /* ─── Reveal a placed card ─── */
  const revealCard = useCallback((index: number) => {
    setPickedCards(prev => prev.map((c, i) => i === index ? { ...c, revealed: true } : c));
  }, []);

  /* ─── Freestyle fan pick ─── */
  const handleStartFreestyle = useCallback(() => {
    if (isOracleDeck && activeOracleDeck) {
      const shuffled = shuffleArray(activeOracleDeck.cards);
      setShuffledOracleCards(shuffled);
      setPickedOracleCards([]);
    }
    const deck = shuffleDeck(ALL_CARDS);
    setShuffledDeck(deck);
    // Not a spread: clear the last one, or a card opened from the fan would
    // "go back" to that old spread.
    setSelectedSpread(null);
    // A finished spread left open ("See your readings") still held its cards,
    // and saving the fanned ones saved those instead.
    setPickedCards([]);
    setPickedOracleCards([]);
    setReadingSaved(false);
    setSavedReadingId(null);
    setFreestylePicks([]);
    setFanRotation(0);
    setView("freestyle-fan");
  }, [isOracleDeck, activeOracleDeck]);

  /* ─── Begin the reading (confirm step after selecting a spread) ─── */
  const supportOffered = useRef("");
  const handleBeginReading = useCallback(async () => {
    if (!pendingSpreadId) return;
    // Someone in trouble is offered help before any cards are turned, once for
    // each question. Pressing again goes on to the cards.
    if (supportOffered.current !== question) {
      supportOffered.current = question;
      if (offerSupport(question)) return;
    }
    if (!unlimitedPulls && pendingSpreadId === "single") {
      if (dailyBusy.current) return;
      dailyBusy.current = true;
      const r = await beginFreeDaily().finally(() => { dailyBusy.current = false; });
      if (r === "blocked") return;
      if (r === "start") {
        const spread = spreadById("single");
        if (spread) handleStartSpread(spread);
        return;
      }
    }
    if (!allowDraw(pendingSpreadId)) return;
    if (pendingSpreadId === "freestyle") {
      handleStartFreestyle();
      return;
    }
    const spread = spreadById(pendingSpreadId);
    if (spread) handleStartSpread(spread);
  }, [question, pendingSpreadId, handleStartFreestyle, handleStartSpread, allowDraw, spreadById, unlimitedPulls, beginFreeDaily]);

  /** Reshuffle on a finished reading: the same daily-card check as starting one. */
  const redraw = useCallback(async (spread: TarotSpread) => {
    if (!unlimitedPulls && spread.id === "single") {
      if (dailyBusy.current) return;
      dailyBusy.current = true;
      const r = await beginFreeDaily().finally(() => { dailyBusy.current = false; });
      if (r === "blocked") return;
      if (r === "start") { handleStartSpread(spread); return; }
    }
    if (allowDraw(spread.id)) handleStartSpread(spread);
  }, [unlimitedPulls, beginFreeDaily, allowDraw, handleStartSpread]);

  const pickFreestyleCard = useCallback((deckIndex: number) => {
    const card = shuffledDeck[deckIndex];
    if (!card || freestylePicks.some(p => p.card.id === card.id)) return;
    setFreestylePicks(prev => [...prev, {
      card, reversed: drawReversed(null, true), revealed: false, positionIndex: prev.length,
    }]);
  }, [shuffledDeck, freestylePicks]);

  const revealFreestyleCard = useCallback((index: number) => {
    setFreestylePicks(prev => prev.map((c, i) => i === index ? { ...c, revealed: true } : c));
  }, []);

  /* ─── Active deck length (for fan rotation limits) ─── */
  const activeDeckLength = isOracleDeck ? shuffledOracleCards.length : shuffledDeck.length;

  /* ─── Fan by click / keyboard ───
     The fan was drag-only (touch or mouse), so on desktop without a
     trackpad gesture, or from a keyboard, there was no way to draw. These
     turn it a step either way and draw the card nearest the middle. */
  const FAN_SPREAD = 140;
  const turnFan = useCallback((dir: 1 | -1) => {
    const maxRot = Math.max(0, (activeDeckLength - 15) * 3);
    setFanRotation((r) => Math.max(-maxRot, Math.min(maxRot, r + dir * 12)));
  }, [activeDeckLength]);
  const centreCardIndex = useCallback((ids: string[], pickedIds: string[]): number => {
    const n = Math.min(ids.length, 78);
    const ideal = n / 2 - (fanRotation * n) / FAN_SPREAD;
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < n; i++) {
      if (pickedIds.includes(ids[i])) continue;
      const d = Math.abs(i - ideal);
      if (d < bestD) { best = i; bestD = d; }
    }
    return best;
  }, [fanRotation]);

  /* ─── Fan touch handlers ─── */
  const onFanTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, rotation: fanRotation };
  }, [fanRotation]);

  const onFanTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const newRot = touchStartRef.current.rotation + dx * 0.5;
    const maxRot = Math.max(0, (activeDeckLength - 15) * 3);
    setFanRotation(Math.max(-maxRot, Math.min(maxRot, newRot)));
  }, [activeDeckLength]);

  const onFanTouchEnd = useCallback(() => {
    touchStartRef.current = null;
  }, []);

  /* ─── Fan mouse handlers (desktop) ─── */
  const onFanMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    touchStartRef.current = { x: e.clientX, rotation: fanRotation };
  }, [fanRotation]);

  const onFanMouseMove = useCallback((e: React.MouseEvent) => {
    if (!touchStartRef.current) return;
    const dx = e.clientX - touchStartRef.current.x;
    const newRot = touchStartRef.current.rotation + dx * 0.5;
    const maxRot = Math.max(0, (activeDeckLength - 15) * 3);
    setFanRotation(Math.max(-maxRot, Math.min(maxRot, newRot)));
  }, [activeDeckLength]);

  const onFanMouseUp = useCallback(() => {
    touchStartRef.current = null;
  }, []);

  const onFanMouseLeave = useCallback(() => {
    touchStartRef.current = null;
  }, []);

  /* ─── AstroTarot insight ─── */
  function getAstroTarotInsight(card: TarotCard, reversed: boolean): string | null {
    if (!userChart?.planets || !userChart?.bigThree) return null;
    const { sun, moon, rising } = userChart.bigThree;
    const elementSigns: Record<string, string[]> = {
      Fire: ["Aries", "Leo", "Sagittarius"], Water: ["Cancer", "Scorpio", "Pisces"],
      Air: ["Gemini", "Libra", "Aquarius"], Earth: ["Taurus", "Virgo", "Capricorn"],
    };
    const relatedSigns = card.element ? elementSigns[card.element] || [] : [];
    const matchingPlanets = userChart.planets.filter(p => relatedSigns.some(s => p.sign?.includes(s)));

    if (card.arcana === "major") {
      if (card.name === "The Moon" && moon) return reversed
        ? `With your Moon in ${moon}, clarity about your emotional patterns is arriving. The fears that usually run your inner world are losing their grip.`
        : `With your Moon in ${moon}, this card hits your emotional depth directly. Trust the instinct your ${moon} Moon gives you.`;
      if (card.name === "The Sun" && sun) return reversed
        ? `As a ${sun} Sun, your core vitality is temporarily dimmed. The joy is still there — your ${sun} nature just needs space to reignite.`
        : `As a ${sun} Sun, this card amplifies everything your sign is about. Confidence, warmth, and clarity are yours to claim.`;
      if (card.name === "The Empress" && moon) return `Your Moon in ${moon} shapes how you nurture and create. The Empress${reversed ? " reversed asks where you've stopped nurturing yourself" : " says creative, abundant energy is flowing through your emotional nature right now"}.`;
      if (card.name === "The Emperor" && sun) return `Your ${sun} Sun influences how you take authority. The Emperor${reversed ? " reversed suggests your leadership style needs flexibility" : " affirms your ability to build structure"}.`;
      if (card.name === "The Tower" && rising) return `With ${rising} Rising, how you present yourself is getting disrupted. The Tower${reversed ? " reversed means you're resisting a necessary breakdown" : " is breaking down the mask — what emerges will be more authentic"}.`;
      if (card.name === "Death" && sun) return `As a ${sun} Sun, transformation hits at the core of your identity. Death${reversed ? " reversed means you're holding onto a version of yourself that's already gone" : " is asking you to shed a skin"}.`;
      if (card.name === "The Lovers" && sun && moon) return `With Sun in ${sun} and Moon in ${moon}, your love nature has two layers. The Lovers${reversed ? " reversed suggests misalignment between what your head wants and your heart needs" : " says those parts are coming into alignment"}.`;
      if (card.name === "The Hermit" && moon) return `Your Moon in ${moon} shapes your inner world. The Hermit${reversed ? " reversed says solitude has gone too far" : " validates your need to withdraw — your ${moon} Moon does its best processing in quiet"}.`;
      if (card.name === "Strength" && sun) return `As a ${sun} Sun, Strength${reversed ? " reversed says self-doubt is undermining your confidence" : " says you already have what you need — lead with patience, not force"}.`;
    }
    if (card.arcana === "minor" && card.element && matchingPlanets.length > 0) {
      const names = matchingPlanets.slice(0, 2).map(p => p.name).join(" and ");
      return `With your ${names} in ${card.element.toLowerCase()} signs, this ${SUIT_INFO[card.suit]?.name} card resonates with energy you already carry. ${reversed ? "The reversal suggests this familiar energy is blocked right now." : "Trust your instincts here."}`;
    }
    if (card.arcana === "minor" && card.element && matchingPlanets.length === 0) {
      return `You don't have strong ${card.element.toLowerCase()} energy in your chart, making this a growth edge. ${reversed ? "The reversal asks you to stretch into unfamiliar territory." : "Pay extra attention — it's bringing something your chart doesn't naturally access."}`;
    }
    return null;
  }

  /* ─── Navigate to Dolly with reading context ─── */
  const navigateDolly = useCallback((card?: DrawnCard) => {
    let context = "";
    // The question typed before the draw goes to Dolly with the cards, so
    // she reads them against it rather than in the abstract.
    const asked = question.trim();
    const questionLine = asked ? `My question going in was: "${asked}"\n\n` : "";

    if (card) {
      // Single card context
      const c = card.card;
      const orientation = card.reversed ? "reversed" : "upright";
      const keywords = card.reversed ? c.reversedKeywords : c.uprightKeywords;
      const meaning = card.reversed ? c.reversedMeaning : c.uprightMeaning;
      context = `I pulled ${c.name} (${orientation}) in a tarot reading. Keywords: ${keywords.join(", ")}. Meaning: "${meaning}" — Help me understand what this card means for me right now and how I can work with its energy.`;
    } else if (isOracleDeck && pickedOracleCards.length > 0) {
      // Oracle spread context
      const cardDescriptions = pickedOracleCards.map((p, i) => {
        const pos = selectedSpread?.positions[i];
        const text = p.reversed && p.card.reversed ? p.card.reversed : p.card.meaning;
        return `${pos ? pos.name + ": " : ""}${p.card.animal}${p.reversed ? " (reversed)" : ""} (${p.card.keyword}) — "${text.slice(0, 120)}..."`;
      }).join("\n");
      context = `I just did a ${selectedSpread?.name || "freestyle"} oracle card reading with the ${activeOracleDeck?.name || "oracle deck"}. Here are my cards:\n\n${cardDescriptions}\n\nHelp me understand the story these cards are telling together and what they mean for my life right now.`;
    } else if (pickedCards.length > 0) {
      // Tarot spread context
      const cardDescriptions = pickedCards.map((dc, i) => {
        const pos = selectedSpread?.positions[i];
        const orientation = dc.reversed ? "reversed" : "upright";
        const keywords = dc.reversed ? dc.card.reversedKeywords : dc.card.uprightKeywords;
        return `${pos ? pos.name + ": " : ""}${dc.card.name} (${orientation}) — ${keywords.join(", ")}`;
      }).join("\n");
      context = `I just did a ${selectedSpread?.name || "freestyle"} tarot reading. Here are my cards:\n\n${cardDescriptions}\n\nHelp me understand the story these cards are telling together, how they relate to each other, and what guidance they offer for my life right now.`;
    } else if (freestylePicks.length > 0) {
      // Freestyle picks
      const cardDescriptions = freestylePicks.map((dc) => {
        const orientation = dc.reversed ? "reversed" : "upright";
        return `${dc.card.name} (${orientation})`;
      }).join(", ");
      context = `I pulled these tarot cards in a freestyle reading: ${cardDescriptions}. Help me understand what they mean together and what message they have for me.`;
    }

    if (context) {
      sessionStorage.setItem("dolly-context", questionLine + context);
    }
    router.push("/dolly");
  }, [router, isOracleDeck, pickedOracleCards, pickedCards, freestylePicks, selectedSpread, question, activeOracleDeck]);

  // Prompt to save the reading before handing it off to Dolly (the save is opt-in,
  // so without this the reading would be lost when you leave for Dolly).
  const [dollySave, setDollySave] = useState<{ card?: DrawnCard } | null>(null);
  const goToDolly = useCallback((card?: DrawnCard) => {
    const hasReading = pickedCards.length > 0 || pickedOracleCards.length > 0 || freestylePicks.length > 0;
    if (hasReading && !readingSaved) { setDollySave({ card }); return; }
    navigateDolly(card);
  }, [pickedCards, pickedOracleCards, freestylePicks, readingSaved, navigateDolly]);

  const dollySaveModal = dollySave ? (
    <div onClick={() => setDollySave(null)} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 440, margin: 12, borderRadius: 18, background: "var(--background-card)", border: "0.5px solid var(--border-card)", padding: 20, boxShadow: "0 12px 40px rgba(0,0,0,0.4)" }}>
        <p style={{ fontFamily: "var(--font-heading)", fontSize: 17, color: "var(--foreground)", margin: "0 0 6px" }}>Save this reading?</p>
        <p style={{ fontSize: 13, lineHeight: 1.5, color: "var(--foreground-muted)", margin: "0 0 16px" }}>Save it to your history before you take it to Dolly, so you can come back to it later.</p>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => { const c = dollySave.card; handleSaveReading(); setDollySave(null); navigateDolly(c); }} style={{ flex: 1, padding: "11px 0", borderRadius: 12, background: "var(--brass)", color: "#1D1813", border: "none", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Save &amp; continue</button>
          <button onClick={() => { const c = dollySave.card; setDollySave(null); navigateDolly(c); }} style={{ flex: 1, padding: "11px 0", borderRadius: 12, background: "transparent", color: "var(--foreground-muted)", border: "0.5px solid var(--border-card)", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Skip</button>
        </div>
      </div>
    </div>
  ) : null;

  /* ─── Phone Back steps back inside tarot ───
     Back (Android's button, the browser's) used to leave tarot entirely
     from an open card or reading, and the unsaved reading went with it.
     Now it does what the in-page "‹ Back" does at each step. */
  const goBackInTarot = useCallback(() => {
    switch (view) {
      case "card-detail":
        setDetailOracleCard(null);
        setView(selectedSpread ? "spread-view" : (freestylePicks.length > 0 || pickedOracleCards.length > 0) ? "freestyle-fan" : "decks");
        break;
      case "spread-view":
      case "picking":
        setView("spreads"); setPickedCards([]); setPickedOracleCards([]);
        break;
      case "freestyle-fan":
        setView("spreads"); setFreestylePicks([]); setPickedOracleCards([]);
        break;
      case "intention":
        setView("spreads");
        break;
      case "spreads":
        setView("decks");
        break;
    }
  }, [view, selectedSpread, freestylePicks.length, pickedOracleCards.length]);
  useInPageBack(view !== "decks", view, goBackInTarot);

  /* ═══════════════════════════════════════════
     RENDER: Oracle Card Detail View
     ═══════════════════════════════════════════ */
  // Choosing cards, and turning them over. Once they are all face up the page is
  // a reading, and its words can be selected again.
  useHoldStill(
    view === "picking" || view === "freestyle-fan" ||
    (view === "spread-view" && (isOracleDeck ? pickedOracleCards : pickedCards).some(c => !c.revealed)),
  );

  if (view === "card-detail" && isOracleDeck && detailOracleCard) {
    const oCard = detailOracleCard.card;
    const oReversed = detailOracleCard.reversed && !!oCard.reversed;
    const oMeaning = oReversed ? oCard.reversed! : oCard.meaning;
    return (
      <main className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full overflow-y-auto">
        <button
          onClick={goBackInTarot}
          className="flex items-center gap-2 text-muted text-sm mb-4 active:text-secondary"
        >
          <span className="text-lg">‹</span> Back
        </button>

        {/* Position context */}
        {detailPosition && (
          <div className="mb-4">
            <span className="text-[10px] tracking-widest uppercase text-muted">{detailPosition.name}</span>
            <p className="text-muted text-[10px] mt-0.5">{detailPosition.description}</p>
          </div>
        )}

        {/* Card image */}
        <div className="flex justify-center mb-5">
          <div className="w-40 rounded-xl overflow-hidden border border-foreground/18 shadow-lg" style={{ transform: oReversed ? "rotate(180deg)" : "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={oCard.image} alt={`${oCard.animal} — ${oCard.keyword}`} className="w-full h-auto" />
          </div>
        </div>

        {/* Card header */}
        <div className="text-center mb-2 rounded-xl px-4 py-3" style={PANEL}>
          <h1 className="text-xl text-foreground mb-1" style={{ fontFamily: "var(--font-heading)" }}>
            {oCard.animal}
            {oReversed && <span className="text-muted text-sm ml-2">(Reversed)</span>}
          </h1>
          <span className="text-xs tracking-widest uppercase text-terracotta/70">{oCard.keyword}</span>
          {oCard.suit && <p className="text-muted text-xs mt-1.5">{oCard.suit}</p>}
          {oCard.message && <p className="text-terracotta text-lg italic mt-2 leading-snug" style={{ fontFamily: "var(--deco)" }}>{oCard.message}</p>}
        </div>

        {/* What the picture shows */}
        {oCard.onCard && (
          <div className="mb-2 rounded-xl px-4 py-3" style={PANEL}>
            <p className="text-muted text-[9px] uppercase tracking-widest mb-1">On the card</p>
            <p className="text-muted text-sm leading-relaxed italic">{oCard.onCard}</p>
          </div>
        )}

        {/* Meaning */}
        <div className="mb-2 rounded-xl px-4 py-3" style={PANEL}>
          {oReversed
            ? <p className="text-muted text-[9px] uppercase tracking-widest mb-1">Reversed meaning</p>
            : <p className="text-muted text-[9px] uppercase tracking-widest mb-1">What it means</p>}
          <p className="text-secondary text-sm leading-relaxed">{oMeaning}</p>
          {oCard.question && (
            <p className="text-terracotta/90 text-sm leading-relaxed mt-3">
              <span className="text-[9px] uppercase tracking-widest font-semibold mr-2">Ask yourself</span>
              {oCard.question}
            </p>
          )}
        </div>

        {/* Decks that read reversals: show the reversed meaning under an upright card */}
        {!oCard.shadow && !oReversed && oCard.reversed && (
          <div className="mb-2 rounded-xl px-4 py-3" style={SHADOW_PANEL}>
            <p className="text-muted text-[9px] uppercase tracking-widest mb-1">Reversed</p>
            <p className="text-muted text-xs mb-1">What it means if it comes up upside down:</p>
            <p className="text-secondary text-sm leading-relaxed">{oCard.reversed}</p>
          </div>
        )}

        {/* Shadow: the same behaviour taken one step too far */}
        {oCard.shadow && (
          <div className="mb-2 rounded-xl px-4 py-3" style={SHADOW_PANEL}>
            <p className="text-muted text-[9px] uppercase tracking-widest mb-1">The shadow</p>
            <p className="text-muted text-xs mb-1">The same habit taken one step too far:</p>
            <p className="text-secondary text-sm leading-relaxed">{oCard.shadow}</p>
          </div>
        )}

        {/* Media recommendations */}
        {oCard.media && (
          <div className="grid grid-cols-2 gap-2 mb-4">
            {([
              ["Read", oCard.media.book],
              ["Watch", oCard.media.film],
              ["Listen", oCard.media.song],
              ["Try", oCard.media.try],
            ] as const).filter(([, v]) => !!v).map(([label, value]) => (
              <div key={label} className="rounded-xl px-3 py-2.5" style={TILE}>
                <span className="text-terracotta text-[9px] font-semibold uppercase tracking-widest block mb-1">{label}</span>
                <p className="text-secondary text-xs leading-snug">{value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Talk to Dolly */}
        <button
          onClick={() => goToDolly()}
          className="w-full py-3 rounded-xl text-muted text-sm flex items-center justify-center gap-2 active:opacity-80 transition-opacity mb-2"
          style={PANEL}
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="1.5" stroke="currentColor" strokeLinecap="round">
            <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
          </svg>
          Talk to Dolly about this card
        </button>
        {dollySaveModal}

        {/* Share */}
        <button
          onClick={async () => {
            const fallback = `I pulled the ${oCard.animal} oracle card${oReversed ? " (reversed)" : ""}.\n\n${oCard.keyword}\n\n${oMeaning}\n\n— Mapped Astrology`;
            setCopiedShare(null);
            const shared = await shareReadingAsImage(
              { spreadName: "Oracle Pull", date: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" }), cards: [{ name: oCard.animal, reversed: oReversed, keywords: [oCard.keyword] }] },
              fallback
            );
            sayShared(shared, "oracle-detail");
          }}
          className="w-full py-3 rounded-xl text-muted text-sm flex items-center justify-center gap-2 active:opacity-80 transition-opacity mb-4"
          style={PANEL}
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" />
          </svg>
          {copiedShare?.key === "oracle-detail" ? copiedShare.said : "Share this card"}
        </button>
      </main>
    );
  }

  /* ═══════════════════════════════════════════
     RENDER: Card Detail View (Tarot)
     ═══════════════════════════════════════════ */
  if (view === "card-detail" && detailCard) {
    const { card, reversed } = detailCard;
    const deep = tarotMeanings[card.id];
    const suitColor = SUIT_INFO[card.suit]?.color || "#888";
    const isAstro = selectedDeck === "astro-tarot";
    const astroInsight = isAstro ? getAstroTarotInsight(card, reversed) : null;

    return (
      <main className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full overflow-y-auto">
        <button
          onClick={goBackInTarot}
          className="flex items-center gap-2 text-muted text-sm mb-4 active:text-secondary"
        >
          <span className="text-lg">‹</span> Back
        </button>

        {/* Position context */}
        {detailPosition && (
          <div className="mb-4">
            <span className="text-[10px] tracking-widest uppercase text-muted">{detailPosition.name}</span>
            <p className="text-muted text-[10px] mt-0.5">{detailPosition.description}</p>
          </div>
        )}

        {/* Card image */}
        {getCardImagePath(card.id) && (
          <div className="flex justify-center mb-5">
            <div className="w-32 rounded-xl overflow-hidden border border-foreground/15 shadow-lg"
              style={{ transform: reversed ? "rotate(180deg)" : "none" }}>
              <Image src={getCardImagePath(card.id)!} alt={card.name} width={128} height={205}
                className="w-full h-auto" draggable={false} priority />
            </div>
          </div>
        )}

        {/* Card header */}
        <div className="mb-2 rounded-xl px-4 py-3" style={PANEL}>
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl text-foreground" style={{ fontFamily: "var(--font-heading)" }}>
            {card.name}
            {reversed && <span className="text-muted text-sm ml-2">(Reversed)</span>}
          </h1>
          <span className="text-[10px] text-muted">{SUIT_INFO[card.suit]?.name}{card.element && ` · ${card.element}`}</span>
        </div>

        {/* Keywords */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {(reversed ? card.reversedKeywords : card.uprightKeywords).map(kw => (
            <span key={kw} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: `${suitColor}15`, color: `${suitColor}cc` }}>{kw}</span>
          ))}
        </div>
        </div>

        {/* Main meaning */}
        <div className="mb-2 rounded-xl px-4 py-3" style={PANEL}>
          <p className="text-secondary text-sm leading-relaxed">
            {deep ? (reversed ? deep.reversed : deep.upright) : (reversed ? card.reversedMeaning : card.uprightMeaning)}
          </p>
        </div>

        {/* Advice */}
        {deep?.advice && (
          <div className="rounded-xl px-4 py-3 mb-2" style={TILE}>
            <span className="text-[9px] tracking-widest uppercase text-muted block mb-1">The Takeaway</span>
            <p className="text-muted text-xs leading-relaxed italic">{deep.advice}</p>
          </div>
        )}

        {/* Context meanings */}
        {deep && (
          <div className="space-y-2 mb-2">
            {[
              { key: "love", label: "Love & Relationships", icon: "♡", text: deep.love },
              { key: "career", label: "Career & Finances", icon: "◆", text: deep.career },
              { key: "spiritual", label: "Spiritual Growth", icon: "✦", text: deep.spiritual },
            ].map(ctx => (
              <div key={ctx.key} className="rounded-xl px-4 py-3" style={PANEL}>
                <span className="text-[9px] tracking-widest uppercase block mb-1" style={{ color: `${suitColor}88` }}>
                  {ctx.icon} {ctx.label}
                </span>
                <p className="text-muted text-xs leading-relaxed">{ctx.text}</p>
              </div>
            ))}
          </div>
        )}


        {/* AstroTarot insight */}
        {isAstro && astroInsight && (
          <div className="rounded-xl px-4 py-3 mb-2" style={{ ...PANEL, borderLeft: `3px solid ${suitColor}66` }}>
            <span className="text-[9px] tracking-widest uppercase block mb-1" style={{ color: suitColor }}>✦ Your Chart&apos;s Take</span>
            <p className="text-muted text-xs leading-relaxed italic">{astroInsight}</p>
          </div>
        )}

        {/* Talk to Dolly */}
        <button
          onClick={() => goToDolly(detailCard)}
          className="w-full py-3 rounded-xl text-muted text-sm flex items-center justify-center gap-2 active:opacity-80 transition-opacity mb-2"
          style={PANEL}
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="1.5" stroke="currentColor" strokeLinecap="round">
            <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
          </svg>
          Talk to Dolly about this card
        </button>
        {dollySaveModal}

        {/* Share */}
        <button
          onClick={async () => {
            const orientation = reversed ? "Reversed" : "Upright";
            const keywords = reversed ? card.reversedKeywords : card.uprightKeywords;
            const meaning = reversed ? (deep?.reversed || card.reversedMeaning) : (deep?.upright || card.uprightMeaning);
            const fallback = `I pulled ${card.name} (${orientation}) from the tarot.\n\n${keywords.slice(0, 3).join(" · ")}\n\n${meaning}\n\n— Mapped Astrology`;
            setCopiedShare(null);
            const shared = await shareReadingAsImage(
              { spreadName: "Tarot Pull", date: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" }), cards: [{ name: card.name, reversed, keywords: keywords.slice(0, 4) }] },
              fallback
            );
            sayShared(shared, "tarot-detail");
          }}
          className="w-full py-3 rounded-xl text-muted text-sm flex items-center justify-center gap-2 active:opacity-80 transition-opacity mb-4"
          style={PANEL}
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" />
          </svg>
          {copiedShare?.key === "tarot-detail" ? copiedShare.said : "Share this card"}
        </button>
      </main>
    );
  }

  /* ═══════════════════════════════════════════
     RENDER: My Decks
     ═══════════════════════════════════════════ */
  if (view === "decks") {
    return (
      // No overflow here: the page scroller owns scrolling, so the search bar
      // in Your readings can stay pinned under the top bar.
      <main className="flex-1 flex flex-col px-5 pt-5 pb-8 max-w-lg mx-auto w-full">
        <div className="text-center pt-1 pb-1">
          <p style={{ fontFamily: "var(--font-heading)", fontSize: 30, fontWeight: 400, letterSpacing: "0.16em", textTransform: "uppercase", lineHeight: 1.1, color: "var(--foreground)" }}>Tarot</p>
          <p style={{ fontFamily: "var(--font-script)", fontSize: 38, lineHeight: 1, marginTop: -2, color: "var(--brass)" }}>
            {deckTab === "store" ? "the deck store" : "choose your deck"}
          </p>
          {deckTab === "my-decks" && (
            <p className="text-[11.5px] leading-relaxed mx-auto mt-3" style={{ maxWidth: 300, color: "var(--foreground-muted)" }}>
              Pick a deck to read from. Each carries its own voice — then you&rsquo;ll choose how to lay the cards.
            </p>
          )}
        </div>

        {/* My Decks / Store tabs */}
        <div
          className="flex mx-auto mt-4 rounded-full p-1"
          style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)" }}
          role="tablist"
        >
          {(["my-decks", "store"] as const).map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={deckTab === tab}
              onClick={() => setDeckTab(tab)}
              className="px-5 rounded-full text-[12px] font-semibold tracking-[0.06em] transition-colors"
              // These set no font, so they inherited --font-body — Georgia, a
              // serif — while the store they switch to is entirely DM Sans. A
              // tab is a control, not prose, so it belongs on --font-ui.
              // minHeight 40 inside a 1px-padded pill clears the touch target;
              // it was py-1.5 (30px), small for the control that swaps between
              // the whole deck list and the whole store.
              // Text on brass is --on-brass. --btn-ink is only defined in the
              // desktop shell, so on phones it fell back to near-black on brass
              // (3.1:1 in light mode).
              style={deckTab === tab
                ? { fontFamily: "var(--font-ui)", minHeight: 40, backgroundColor: "var(--brass)", color: "var(--on-brass)" }
                : { fontFamily: "var(--font-ui)", minHeight: 40, color: "var(--foreground-muted)" }}
            >
              {tab === "my-decks" ? "My Decks" : "Deck Store"}
            </button>
          ))}
        </div>
        {deckTab === "my-decks" && (
          <button type="button" onClick={goToReadings}
            className="mx-auto mt-2 underline underline-offset-4"
            style={{ fontFamily: "var(--font-ui)", fontSize: 13, minHeight: 40, color: "var(--foreground-muted)" }}>
            Go to your saved readings ↓
          </button>
        )}

        {/* A full moon, the monthly pull and other special days. */}
        {deckTab === "my-decks" && (
          <div className="mt-5">
            <PullBanner userId={currentUserId} birthday={birthday} onStart={startSpecialPull} locked={(p) => !unlimitedPulls && !isFreeSpecialKind(p.kind)} />
          </div>
        )}

        {/* The free-deck pick, moved here from onboarding. Shows once. */}
        {deckTab === "my-decks" && (
          <div className="mt-6">
            <FreeDeckPrompt />
          </div>
        )}

        {deckTab === "store" && (
          <div className="mt-6">
            <DeckStore justPurchased={justPurchasedDeck} />
          </div>
        )}

        {/* Decks — plum horizontal cards with fanned cover */}
        <div className={deckTab === "store" ? "hidden" : "flex flex-col gap-4 mt-7"}>
          <DeckRow
            tag="Tarot · 78 cards"
            name="Classic Tarot"
            sub="The full Major & Minor Arcana — the traditional voice."
            count="78 cards"
            covers={["major-0", "major-8", "major-13"].map((id) => getCardImagePath(id)!).filter(Boolean)}
            onClick={() => { setSelectedDeck("classic-tarot"); setPendingSpreadId(null); setQuestion(""); setView("spreads"); }}
          />
          {oracleDecks.filter((d) => d.purchased).map((deck) => (
            <DeckRow
              key={deck.id}
              tag={`Oracle · ${deck.cardCount} cards`}
              name={deck.name}
              sub={deck.description || ""}
              count={`${deck.cardCount} cards`}
              covers={[]}
              gradient={deck.coverColor}
              onClick={() => { setSelectedDeck(deck.id); setPendingSpreadId(null); setQuestion(""); setView("spreads"); }}
            />
          ))}
          {/* Oracle decks are sold in the Deck Store — playable when owned,
              otherwise shown locked with a path to the store. */}
          {/* Owned decks first; decks they don't have yet sit under their own
              heading so "My Decks" doesn't read as if they already own them. */}
          {[...ORACLE_DECK_REGISTRY].sort((a, b) => Number(ownedStoreDecks.includes(b.id)) - Number(ownedStoreDecks.includes(a.id))).map((deck, i, arr) => {
            const isOwned = ownedStoreDecks.includes(deck.id);
            const firstUnowned = decksLoaded && !isOwned && (i === 0 || ownedStoreDecks.includes(arr[i - 1].id));
            if (!decksLoaded) {
              return (
                <div key={deck.id} className="flex flex-col gap-4" aria-busy="true" style={{ opacity: 0.6, pointerEvents: "none" }}>
                  <DeckRow
                    tag={`Oracle · ${deck.cardCount} cards`}
                    name={deck.name}
                    sub={deck.description}
                    count={`${deck.cardCount} cards`}
                    covers={[0, 1, 2].map((i) => deck.cards[Math.min(i, deck.cards.length - 1)]?.image || `/oracle/${deck.id}/${i + 1}.webp`)}
                    onClick={() => {}}
                  />
                </div>
              );
            }
            return (
              <div key={deck.id} className="flex flex-col gap-4">
              {firstUnowned && (
                <p className="mt-3 mb-0 text-[11px] uppercase font-semibold" style={{ letterSpacing: "0.14em", color: "var(--foreground-muted)" }}>
                  Not in your collection yet
                </p>
              )}
              <DeckRow
                tag={isOwned ? `Oracle · ${deck.cardCount} cards` : `Oracle · ${deck.cardCount} cards · In the Deck Store`}
                name={deck.name}
                sub={isOwned ? deck.description : `${deck.description.split(".")[0]}. Tap to see the cards and unlock it.`}
                count={`${deck.cardCount} cards`}
                covers={[0, 1, 2].map((i) => deck.cards[Math.min(i, deck.cards.length - 1)]?.image || `/oracle/${deck.id}/${i + 1}.webp`)}
                onClick={() => {
                  if (isOwned) { setSelectedDeck(deck.id); setPendingSpreadId(null); setQuestion(""); setView("spreads"); }
                  else setDeckTab("store");
                }}
              />
              </div>
            );
          })}
        </div>

        {/* ─── Your readings: calendar and list (hidden while browsing the store) ─── */}
        {deckTab === "my-decks" && (
          <ReadingsHub variant="phone" userId={currentUserId} birthday={birthday} onStartPull={startSpecialPull} locked={(p) => !unlimitedPulls && !isFreeSpecialKind(p.kind)} stickyTop="var(--rj-bar, 69px)" />
        )}
      </main>
    );
  }

  /* ═══════════════════════════════════════════
     RENDER: Spread Selection
     ═══════════════════════════════════════════ */
  if (view === "spreads") {
    const slotStyle = (extra?: React.CSSProperties): React.CSSProperties => ({
      width: 10, height: 15, borderRadius: 2.5, background: "rgba(201,169,97,0.2)", border: "0.5px solid rgba(201,169,97,0.4)", ...extra,
    });
    return (
      <main className="flex-1 flex flex-col px-5 pt-5 pb-8 max-w-lg mx-auto w-full overflow-y-auto">
        {PaywallModal}
        {/* Selected-deck hero */}
        <div className="flex flex-col items-center pt-2 pb-1">
          <span className="text-[8.5px] tracking-[0.2em] uppercase font-bold" style={{ color: "var(--brass)" }}>
            {isOracleDeck ? "Oracle" : "Tarot"} deck
          </span>
          <p className="mt-1.5" style={{ fontFamily: "var(--font-heading)", fontSize: 26, color: "var(--foreground)" }}>
            {isOracleDeck ? (activeOracleDeck?.name || getOracleDeck(selectedDeck)?.name || "Oracle") : "Classic Tarot"}
          </p>
          <button onClick={() => setView("decks")} className="mt-2 text-[11px] underline underline-offset-2" style={{ color: "var(--foreground-faint)" }}>
            Change deck
          </button>
        </div>

        <p className="text-[9px] tracking-[0.25em] uppercase font-bold mt-8 mb-4" style={{ color: "var(--brass)" }}>How would you like to read?</p>
        {!unlimitedPulls && (
          <p className="text-[12px] -mt-2 mb-4" style={{ lineHeight: 1.5, color: "var(--foreground-muted)" }}>
            Free includes one Daily Pull a day. Mapped+ unlocks unlimited pulls and every spread.
          </p>
        )}
        <div className="flex flex-col gap-3 mb-3">
          {/* Yes or No reads the answer off reversals, so an upright-only
              deck (Stitched Animal) can't answer it and doesn't offer it. */}
          {SPREADS.filter((spread) => spreadAvailableForDeck(spread.id, canReverse)).map((spread) => (
            <button
              key={spread.id}
              onClick={() => { if (!spreadOpen(spread.id)) return; setPendingSpreadId(spread.id); setQuestion(""); setView("intention"); }}
              className="w-full text-left flex items-center gap-4 active:scale-[0.99]"
              style={{ borderRadius: 18, background: "#2C2216", border: "1px solid rgba(201,169,97,0.16)", padding: "15px 16px", boxShadow: "0 6px 22px rgba(0,0,0,0.28)", transition: "border-color .18s, transform .15s" }}
            >
              {/* position diagram */}
              <span className="shrink-0 flex items-center justify-center gap-1" style={{ width: 62, height: 44 }}>
                {Array.from({ length: Math.min(spread.cardCount, 5) }).map((_, i) => (
                  <span key={i} style={slotStyle()} />
                ))}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block" style={{ fontFamily: "var(--font-heading)", fontSize: 17, lineHeight: 1.1, color: "#f0e6d2" }}>{spread.name}</span>
                <span className="block text-[11.5px] mt-0.5" style={{ lineHeight: 1.4, color: "rgba(240,230,210,0.58)" }}>{spread.cardCount} {spread.cardCount === 1 ? "card" : "cards"} · {spread.description}</span>
              </span>
              <span className="shrink-0" style={{ color: "rgba(240,230,210,0.4)", fontSize: 20 }}>›</span>
            </button>
          ))}

          {/* Freestyle */}
          <button
            onClick={() => { if (!spreadOpen("freestyle")) return; setPendingSpreadId("freestyle"); setQuestion(""); setView("intention"); }}
            className="w-full text-left flex items-center gap-4 active:scale-[0.99]"
            style={{ borderRadius: 18, background: "#2C2216", border: "1px solid rgba(201,169,97,0.16)", padding: "15px 16px", boxShadow: "0 6px 22px rgba(0,0,0,0.28)", transition: "border-color .18s, transform .15s" }}
          >
            <span className="shrink-0 flex items-center justify-center" style={{ width: 62, height: 44 }}>
              <span style={slotStyle({ transform: "rotate(-11deg)" })} />
              <span style={slotStyle({ transform: "rotate(5deg)", marginLeft: -6 })} />
              <span style={slotStyle({ transform: "rotate(-2deg)", marginLeft: -6 })} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block" style={{ fontFamily: "var(--font-heading)", fontSize: 17, lineHeight: 1.1, color: "#f0e6d2" }}>Fanned</span>
              <span className="block text-[11.5px] mt-0.5" style={{ lineHeight: 1.4, color: "rgba(240,230,210,0.58)" }}>No rules — swipe the arc and pick the cards that call to you.</span>
            </span>
            <span className="shrink-0" style={{ color: "rgba(240,230,210,0.4)", fontSize: 20 }}>›</span>
          </button>
        </div>
      </main>
    );
  }

  /* ═══════════════════════════════════════════
     RENDER: Intention (one tap from a spread → set an intention → draw)
     ═══════════════════════════════════════════ */
  if (view === "intention" && pendingSpreadId) {
    const isFree = pendingSpreadId === "freestyle";
    const spread = spreadById(pendingSpreadId);
    const name = isFree ? "Fanned" : (spread?.name || "");
    const cardCount = isFree ? "" : `${spread?.cardCount ?? ""} ${spread?.cardCount === 1 ? "card" : "cards"} · `;
    const guide = isFree ? SPREAD_GUIDES["freestyle"] : (SPREAD_GUIDES[pendingSpreadId] || spread?.description || "");
    const deckName = isOracleDeck ? (activeOracleDeck?.name || getOracleDeck(selectedDeck)?.name || "Oracle") : "Classic Tarot";
    return (
      <main className="flex-1 flex flex-col px-5 pt-5 pb-8 max-w-lg mx-auto w-full overflow-y-auto">
        {PaywallModal}
        <button onClick={() => setView("spreads")} className="self-start text-[12px] flex items-center gap-1.5 mb-4" style={{ color: "var(--foreground-faint)" }}>
          <span style={{ fontSize: 16 }}>‹</span> Spreads
        </button>

        <div className="flex flex-col items-center text-center pt-4 pb-2">
          <span className="text-[8.5px] tracking-[0.24em] uppercase font-bold" style={{ color: "var(--brass)" }}>Your reading</span>
          <p className="mt-1.5" style={{ fontFamily: "var(--font-heading)", fontSize: 30, color: "var(--foreground)" }}>{name}</p>
          <p className="text-[11.5px] mt-1" style={{ color: "var(--foreground-muted)" }}>{cardCount}{deckName}</p>
        </div>

        <div className="mt-4" style={{ padding: "13px 16px", borderRadius: 14, background: "#2C2216", border: "1px solid rgba(201,169,97,0.16)" }}>
          <p className="text-[8px] tracking-[0.22em] uppercase font-bold" style={{ color: "var(--brass-light)", margin: "0 0 6px" }}>About this spread</p>
          <p className="text-[12px]" style={{ lineHeight: 1.6, margin: 0, color: "rgba(240,230,210,0.7)" }}>{guide}</p>
        </div>

        <label className="block text-[9px] tracking-[0.25em] uppercase font-bold mt-6 mb-2.5" style={{ color: "var(--brass)" }}>
          Ask a question · set your intention <span style={{ color: "var(--foreground-faint)", letterSpacing: "0.04em", textTransform: "none", fontWeight: 500 }}>— optional</span>
        </label>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={3}
          autoFocus
          placeholder="What’s on your mind? Hold it as the cards turn…"
          className="w-full resize-none outline-none"
          /* 16px exactly: below it, tapping this field makes iOS zoom the whole
             page in and stay there — which is why opening a spread left the
             reading too big to see without pinching back out. */
          style={{ boxSizing: "border-box", padding: "14px 15px", borderRadius: 14, background: "#2C2216", border: "1px solid rgba(201,169,97,0.16)", color: "#f0e6d2", fontFamily: "inherit", fontSize: 16, lineHeight: 1.5 }}
        />

        <button
          onClick={handleBeginReading}
          className="w-full flex items-center justify-center gap-2 mt-6"
          style={{ padding: 16, borderRadius: 99, border: "none", background: "var(--brass)", color: "var(--on-brass)", cursor: "pointer" }}
        >
          <span style={{ fontFamily: "var(--font-ui)", fontSize: 19 }}>Draw your cards</span>
          <span style={{ fontSize: 15 }}>→</span>
        </button>
        <p className="text-center text-[10.5px] mt-3.5" style={{ lineHeight: 1.6, color: "var(--foreground-faint)" }}>
          {isFree ? "Swipe the fan and pick the cards that call to you" : `Drawing ${name} from ${deckName}`}
        </p>
      </main>
    );
  }

  /* ═══════════════════════════════════════════
     RENDER: Card Picking (fanned deck for each spread position)
     ═══════════════════════════════════════════ */
  if (view === "picking" && selectedSpread) {
    const pos = selectedSpread.positions[currentPickPos];
    const fanDeck = isOracleDeck ? shuffledOracleCards : shuffledDeck;
    const fanPickedIds = isOracleDeck ? pickedOracleCards.map(p => p.card.id) : pickedCards.map(p => p.card.id);
    const totalCards = fanDeck.length;
    const fanSpread = 140; // total degrees of the fan arc
    const cardsInFan = Math.min(totalCards, 78);

    return (
      <main className="flex-1 flex flex-col px-5 py-4 max-w-lg mx-auto w-full overflow-hidden">
        <button onClick={() => { setView("spreads"); setPickedCards([]); }}
          className="flex items-center gap-2 text-muted text-sm mb-2 active:text-secondary"
        >
          <span className="text-lg">‹</span> Back
        </button>

        {/* Position indicator */}
        <div className="card-touch text-center mb-3">
          <p className="text-foreground text-sm font-medium" style={{ fontFamily: "var(--font-heading)" }}>
            {pos?.name || `Card ${currentPickPos + 1}`}
          </p>
          <p className="text-muted text-[10px] mt-0.5">{pos?.description}</p>
          <p className="text-muted text-[10px] mt-1">
            {currentPickPos + 1} of {selectedSpread.cardCount} · Swipe and tap a card, or use Draw
          </p>
          {question && (
            <p className="mx-auto mt-1.5" style={{ fontFamily: "var(--font-ui)", fontSize: 16, lineHeight: 1.45, maxWidth: 280, color: "var(--brass)" }}>&ldquo;{question}&rdquo;</p>
          )}
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-1.5 mb-4">
          {Array.from({ length: selectedSpread.cardCount }).map((_, i) => (
            <div key={i} className={`w-2 h-2 rounded-full transition-all ${
              i < currentPickPos ? "bg-terracotta/60" : i === currentPickPos ? "bg-terracotta" : "bg-foreground/10"
            }`} />
          ))}
        </div>

        {/* Fanned card deck — touch/mouse to swipe */}
        <div
          ref={fanRef}
          className="card-touch relative flex-1 min-h-[280px] overflow-hidden"
          onTouchStart={onFanTouchStart}
          onTouchMove={onFanTouchMove}
          onTouchEnd={onFanTouchEnd}
          onMouseDown={onFanMouseDown}
          onMouseMove={onFanMouseMove}
          onMouseUp={onFanMouseUp}
          onMouseLeave={onFanMouseLeave}
          style={{ touchAction: "none" }}
        >
          <div className="absolute bottom-4 left-1/2" style={{ transform: "translateX(-50%)" }}>
            {fanDeck.slice(0, cardsInFan).map((card, i) => {
              const cardId = "id" in card ? (card as { id: string }).id : "";
              const isPicked = fanPickedIds.includes(cardId);
              const baseAngle = ((i - cardsInFan / 2) / cardsInFan) * fanSpread;
              const angle = baseAngle + fanRotation;

              if (angle < -90 || angle > 90) return null;

              return (
                <button
                  key={cardId}
                  onClick={() => !isPicked && pickCardForSpread(i)}
                  className="absolute transition-opacity duration-150"
                  style={{
                    width: CARD_W,
                    height: CARD_H,
                    left: -CARD_W / 2,
                    bottom: 0,
                    transform: `rotate(${angle}deg)`,
                    transformOrigin: `50% ${CARD_H + 80}px`,
                    opacity: isPicked ? 0.15 : Math.abs(angle) < 15 ? 1 : Math.abs(angle) < 40 ? 0.7 : 0.4,
                    zIndex: cardsInFan - Math.abs(Math.round(angle)),
                    pointerEvents: isPicked ? "none" : "auto",
                  }}
                >
                  <div
                    className="w-full h-full rounded-lg border border-foreground/20 overflow-hidden"
                    style={{
                      background: isOracleDeck
                        ? "linear-gradient(135deg, #f0e6d2, #e8dcc4)"
                        : "linear-gradient(135deg, #1A1612, #2C2216, #1A1612)",
                      boxShadow: Math.abs(angle) < 8 ? "0 0 12px rgba(201,168,76,0.1)" : "none",
                    }}
                  >
                    {isOracleDeck && activeOracleDeck ? (
                      <Image src={activeOracleDeck.backImage} alt="Card back" width={CARD_W} height={CARD_H}
                        className="w-full h-full object-cover" draggable={false} />
                    ) : (
                      <Image src={CARD_BACK_IMAGE} alt="Card back" width={CARD_W} height={CARD_H}
                        className="w-full h-full object-cover" draggable={false} />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <FanControls
          onTurn={turnFan}
          onDraw={() => {
            const ids = fanDeck.map((c) => (c as { id: string }).id);
            const idx = centreCardIndex(ids, fanPickedIds);
            if (idx >= 0) pickCardForSpread(idx);
          }}
        />
      </main>
    );
  }

  /* ═══════════════════════════════════════════
     RENDER: Spread View (all cards placed)
     ═══════════════════════════════════════════ */
  if (view === "spread-view" && selectedSpread) {
    // Oracle spread view
    if (isOracleDeck) {
      const allRevealed = pickedOracleCards.every(c => c.revealed);

      return (
        <main className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full overflow-y-auto">
          {PaywallModal}
          <button onClick={() => { setView("spreads"); setPickedOracleCards([]); }}
            className="flex items-center gap-2 text-muted text-sm mb-4 active:text-secondary"
          >
            <span className="text-lg">‹</span> Back to spreads
          </button>

          <p className="text-[8.5px] tracking-[0.2em] uppercase font-bold text-center" style={{ color: "var(--brass)" }}>
            {activeOracleDeck?.name || "Oracle"}
          </p>
          <h1 className="text-center mt-1 mb-1.5" style={{ fontFamily: "var(--font-heading)", fontSize: 24, color: "var(--foreground)" }}>
            {selectedSpread.name}
          </h1>
          <p className="text-muted text-xs text-center mb-4">
            {allRevealed ? "Tap any card to read its message" : "Tap each card to reveal it"}
          </p>
          {question && (
            <p className="text-center mx-auto -mt-2 mb-4" style={{ fontFamily: "var(--font-ui)", fontSize: 16, lineHeight: 1.45, maxWidth: 280, color: "var(--brass)" }}>&ldquo;{question}&rdquo;</p>
          )}

          <SpreadBoard
            spreadId={selectedSpread.id}
            cards={pickedOracleCards.map((oc, i) => {
              const pos = selectedSpread.positions[i];
              return {
                label: pos?.name || `Card ${i + 1}`,
                ariaLabel: oc.revealed ? `${pos?.name}: ${oc.card.animal}${oc.reversed ? ", reversed" : ""}. Open card` : `${pos?.name}: turn card over`,
                onTap: () => {
                  if (!oc.revealed) {
                    setPickedOracleCards(prev => prev.map((c, j) => j === i ? { ...c, revealed: true } : c));
                  } else {
                    setDetailOracleCard({ card: oc.card, reversed: oc.reversed });
                    setDetailPosition(pos);
                    setView("card-detail");
                  }
                },
                content: (
                  <div className="relative w-full h-full transition-transform duration-400"
                    style={{ transformStyle: "preserve-3d", transform: oc.revealed ? "rotateY(180deg)" : "rotateY(0deg)" }}
                  >
                    {/* Back — deck back image */}
                    <div className="absolute inset-0 rounded-lg border border-foreground/18 overflow-hidden"
                      style={{ backfaceVisibility: "hidden" }}
                    >
                      {activeOracleDeck ? (
                        <Image src={activeOracleDeck.backImage} alt="" fill className="object-cover" draggable={false} />
                      ) : (
                        <div className="w-full h-full" style={{ background: "linear-gradient(135deg, #f0e6d2, #e8dcc4, #f0e6d2)" }} />
                      )}
                    </div>
                    {/* Front — card art (upside down when reversed) */}
                    <div className="absolute inset-0 rounded-lg border border-foreground/18 overflow-hidden"
                      style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={oc.card.image} alt="" className="w-full h-full object-cover" style={{ transform: oc.reversed ? "rotate(180deg)" : "none" }} />
                    </div>
                  </div>
                ),
              };
            })}
          />
          {!allRevealed && (
            <button
              onClick={() => setPickedOracleCards(prev => prev.map((c) => ({ ...c, revealed: true })))}
              className="mx-auto mt-3 px-5 py-2.5 rounded-full text-[12px] font-medium"
              style={{ color: "var(--foreground-secondary)", border: "0.5px solid var(--border-card)", background: "var(--background-card)" }}
            >
              Turn them all over
            </button>
          )}

          {allRevealed && (
            <div className="mt-8 pt-6 border-t border-foreground/10">
              <h2 className="text-foreground text-base mb-4" style={{ fontFamily: "var(--font-heading)" }}>
                Your Reading
              </h2>
              <ReadingHeader question={question} spreadId={selectedSpread.id} reversed={pickedOracleCards.map((c) => c.reversed)} />
              <div className="space-y-4">
                {pickedOracleCards.map((oc, i) => {
                  const pos = selectedSpread.positions[i];
                  const isExpanded = expandedReadingCard === i;

                  return (
                    <button
                      key={i}
                      onClick={() => setExpandedReadingCard(isExpanded ? null : i)}
                      className="w-full text-left rounded-xl border border-foreground/12 bg-surface/40 overflow-hidden active:bg-foreground/[0.02] transition-all"
                    >
                      <div className="flex items-start gap-3 p-4">
                        <div className="w-10 h-14 rounded-lg border border-sage/30 flex-shrink-0 overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={oc.card.image} alt={oc.card.animal} className="w-full h-full object-cover" style={{ transform: oc.reversed ? "rotate(180deg)" : "none" }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-muted text-[9px] uppercase tracking-[0.2em] font-bold mb-0.5">
                            {pos?.name || `Card ${i + 1}`}
                          </p>
                          <p className="text-foreground text-sm font-medium" style={{ fontFamily: "var(--font-heading)" }}>
                            {oc.card.animal}{oc.reversed ? " (Reversed)" : ""}
                          </p>
                          <p className="text-muted text-[11px] mt-1">{oc.card.message ?? oc.card.keyword}</p>
                        </div>
                        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                          className={`text-muted mt-1 flex-shrink-0 transition-transform ${isExpanded ? "rotate-180" : ""}`}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                      {isExpanded && (
                        <div className="px-4 pb-4 space-y-3 border-t border-foreground/8 pt-3">
                          {pos?.description && (
                            <div>
                              <p className="text-muted text-[9px] uppercase tracking-widest mb-1">{pos.name}</p>
                              <p className="text-secondary text-[12px] leading-relaxed">{pos.description}</p>
                            </div>
                          )}
                          <div>
                            <p className="text-muted text-[9px] uppercase tracking-widest mb-1">{oc.reversed ? "Reversed message" : "Message"}</p>
                            <p className="text-secondary text-[13px] leading-relaxed">{oc.reversed && oc.card.reversed ? oc.card.reversed : oc.card.meaning}</p>
                          </div>
                          <div className="rounded-lg bg-sage/8 px-3 py-2.5">
                            <p className="text-muted text-[9px] uppercase tracking-widest mb-1">Reflection</p>
                            <p className="text-secondary text-[12px] leading-relaxed">
                              {oc.card.question ?? `What part of your life is asking for ${oc.card.keyword.toLowerCase()} right now?`}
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

          {allRevealed && (
            <div className="mt-8 space-y-3">
              {savedReadingId && <SavedPanel userId={currentUserId} readingId={savedReadingId} onDiscard={() => setReadingSaved(true)} onSeeReadings={showReadings} />}
              {/* Share row */}
              <div className="flex gap-3">
                <button
                  onClick={async () => {
                    const dateStr = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" });
                    const cards = pickedOracleCards.map((pc, i) => {
                      const posName = selectedSpread.positions[pc.positionIndex]?.name || `Position ${i + 1}`;
                      return { name: pc.card.animal, reversed: pc.reversed, position: posName, keywords: [pc.card.keyword] };
                    });
                    const cardLines = cards.map(c => `${c.position}: ${c.name}${c.reversed ? " (Reversed)" : ""} — ${c.keywords[0]}`).join("\n");
                    const fallback = `My ${selectedSpread.name} oracle reading:\n\n${question.trim() ? `"${question.trim()}"\n\n` : ""}${cardLines}\n\n— Mapped Astrology`;
                    setCopiedShare(null);
                    const shared = await shareReadingAsImage({ spreadName: selectedSpread.name, date: dateStr, cards }, fallback);
                    sayShared(shared, "oracle-spread");
                  }}
                  className="flex-1 py-3 rounded-full border border-foreground/18 text-muted text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.97] transition-all"
                >
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" />
                  </svg>
                  {copiedShare?.key === "oracle-spread" ? copiedShare.said : "Share"}
                </button>
              </div>
              {/* Dolly */}
              <button onClick={() => goToDolly()}
                className="w-full py-3 rounded-xl border border-foreground/15 bg-foreground/3 text-muted text-sm flex items-center justify-center gap-2 active:bg-foreground/6"
              >
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="1.5" stroke="currentColor" strokeLinecap="round">
                  <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
                </svg>
                Talk to Dolly about this reading
              </button>
              {dollySaveModal}
              {/* New / Reshuffle */}
              <div className="flex gap-3 mb-4">
                <button onClick={() => { setView("spreads"); setPickedOracleCards([]); }}
                  className="flex-1 py-3 rounded-full border border-foreground/18 text-muted text-sm active:bg-foreground/5"
                >New Reading</button>
                <button onClick={() => { void redraw(selectedSpread); }}
                  className="flex-1 py-3 rounded-full bg-foreground/5 border border-foreground/10 text-muted text-sm active:bg-foreground/10"
                >Reshuffle</button>
              </div>
              {/* Oracle readings carry the same reflection line as tarot ones. */}
              <p className="text-muted text-[11px] text-center leading-relaxed">{TAROT_REFLECTION_NOTE}</p>
            </div>
          )}
        </main>
      );
    }

    // Tarot spread view
    const allRevealed = pickedCards.every(c => c.revealed);

    return (
      <main className="flex-1 flex flex-col px-5 py-6 max-w-lg mx-auto w-full overflow-y-auto">
        {PaywallModal}
        <button onClick={() => { setView("spreads"); setPickedCards([]); }}
          className="flex items-center gap-2 text-muted text-sm mb-4 active:text-secondary"
        >
          <span className="text-lg">‹</span> Back to spreads
        </button>

        <p className="text-[8.5px] tracking-[0.2em] uppercase font-bold text-center" style={{ color: "var(--brass)" }}>
          Classic Tarot
        </p>
        <h1 className="text-center mt-1 mb-1.5" style={{ fontFamily: "var(--font-heading)", fontSize: 24, color: "var(--foreground)" }}>
          {selectedSpread.name}
        </h1>
        <p className="text-muted text-xs text-center mb-4">
          {allRevealed ? "Tap any card to read its full meaning" : "Tap each card to reveal it"}
        </p>
        {question && (
          <p className="text-center mx-auto -mt-2 mb-4" style={{ fontFamily: "var(--font-ui)", fontSize: 16, lineHeight: 1.45, maxWidth: 280, color: "var(--brass)" }}>&ldquo;{question}&rdquo;</p>
        )}

        <SpreadBoard
          spreadId={selectedSpread.id}
          cards={pickedCards.map((dc, i) => {
            const pos = selectedSpread.positions[i];
            const suitColor = SUIT_INFO[dc.card.suit]?.color || "#888";
            return {
              label: pos?.name || `Card ${i + 1}`,
              ariaLabel: dc.revealed ? `${pos?.name}: ${dc.card.name}${dc.reversed ? ", reversed" : ""}. Open card` : `${pos?.name}: turn card over`,
              onTap: () => {
                if (!dc.revealed) {
                  revealCard(i);
                } else {
                  setDetailCard(dc);
                  setDetailPosition(pos);
                  setView("card-detail");
                }
              },
              content: (
                <div className="relative w-full h-full transition-transform duration-400"
                  style={{ transformStyle: "preserve-3d", transform: dc.revealed ? "rotateY(180deg)" : "rotateY(0deg)" }}
                >
                  {/* Card back */}
                  <div className="absolute inset-0 rounded-lg border border-foreground/20 overflow-hidden"
                    style={{ backfaceVisibility: "hidden" }}
                  >
                    <Image src={CARD_BACK_IMAGE} alt="" fill className="object-cover" draggable={false} />
                  </div>
                  {/* Card face */}
                  <div className="absolute inset-0 rounded-lg border overflow-hidden"
                    style={{
                      backfaceVisibility: "hidden", transform: "rotateY(180deg)",
                      borderColor: suitColor,
                    }}
                  >
                    {getCardImagePath(dc.card.id) ? (
                      <div className="relative w-full h-full" style={{ transform: dc.reversed ? "rotate(180deg)" : "none" }}>
                        <Image src={getCardImagePath(dc.card.id)!} alt="" fill className="object-cover" draggable={false} />
                      </div>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-1"
                        style={{ background: `linear-gradient(145deg, ${suitColor}11, #14110E)` }}>
                        <span className="text-[7px] text-muted mb-0.5">{dc.card.arcana === "major" ? romanNumeral(dc.card.number) : dc.card.suit}</span>
                        <span className="text-[9px] text-foreground text-center leading-tight px-0.5"
                          style={{ transform: dc.reversed ? "rotate(180deg)" : "none" }}
                        >{dc.card.name.replace("The ", "")}</span>
                      </div>
                    )}
                  </div>
                </div>
              ),
            };
          })}
        />
        {!allRevealed && (
          <button
            onClick={() => setPickedCards(prev => prev.map((c) => ({ ...c, revealed: true })))}
            className="mx-auto mt-3 px-5 py-2.5 rounded-full text-[12px] font-medium"
            style={{ color: "var(--foreground-secondary)", border: "0.5px solid var(--border-card)", background: "var(--background-card)" }}
          >
            Turn them all over
          </button>
        )}

        {allRevealed && (
          <div className="mt-8 pt-6 border-t border-foreground/10">
            <h2 className="text-foreground text-base mb-4" style={{ fontFamily: "var(--font-heading)" }}>
              Your Reading
            </h2>
            <ReadingHeader question={question} spreadId={selectedSpread.id} reversed={pickedCards.map((c) => c.reversed)} />
            <div className="space-y-4">
              {pickedCards.map((dc, i) => {
                const pos = selectedSpread.positions[i];
                const suitColor = SUIT_INFO[dc.card.suit]?.color || "#888";
                const meanings = tarotMeanings[dc.card.id];
                const isExpanded = expandedReadingCard === i;

                return (
                  <button
                    key={i}
                    onClick={() => setExpandedReadingCard(isExpanded ? null : i)}
                    className="w-full text-left rounded-xl border border-foreground/12 bg-surface/40 overflow-hidden active:bg-foreground/[0.02] transition-all"
                  >
                    <div className="flex items-start gap-3 p-4">
                      {/* Card mini badge */}
                      <div className="w-10 h-14 rounded-lg border flex-shrink-0 overflow-hidden relative"
                        style={{ borderColor: suitColor, background: `linear-gradient(145deg, ${suitColor}15, transparent)` }}>
                        {getCardImagePath(dc.card.id) ? (
                          <div style={{ transform: dc.reversed ? "rotate(180deg)" : "none" }} className="w-full h-full relative">
                            <Image src={getCardImagePath(dc.card.id)!} alt={dc.card.name} fill className="object-cover" draggable={false} />
                          </div>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center">
                            {dc.reversed && <span className="text-[7px] text-muted">↓R</span>}
                            <span className="text-[8px] text-muted">{dc.card.arcana === "major" ? romanNumeral(dc.card.number) : dc.card.suit}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-muted text-[9px] uppercase tracking-[0.2em] font-bold mb-0.5">
                          {pos?.name || `Card ${i + 1}`}
                        </p>
                        <p className="text-foreground text-sm font-medium" style={{ fontFamily: "var(--font-heading)" }}>
                          {dc.card.name}{dc.reversed ? " (Reversed)" : ""}
                        </p>
                        <p className="text-muted text-[11px] mt-1">
                          {(dc.reversed ? dc.card.reversedKeywords : dc.card.uprightKeywords).slice(0, 3).join(" · ")}
                        </p>
                      </div>

                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                        className={`text-muted mt-1 flex-shrink-0 transition-transform ${isExpanded ? "rotate-180" : ""}`}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 space-y-3 border-t border-foreground/8 pt-3">
                        <div>
                          <p className="text-muted text-[9px] uppercase tracking-widest mb-1">
                            {pos?.description || "Position meaning"}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted text-[9px] uppercase tracking-widest mb-1">
                            {dc.reversed ? "Reversed meaning" : "Upright meaning"}
                          </p>
                          <p className="text-secondary text-[13px] leading-relaxed">
                            {dc.reversed ? dc.card.reversedMeaning : dc.card.uprightMeaning}
                          </p>
                        </div>
                        {meanings && (
                          <div className="space-y-2.5">
                            {meanings.love && (
                              <div>
                                <p className="text-muted text-[9px] uppercase tracking-widest mb-1">Love & Relationships</p>
                                <p className="text-secondary text-[12px] leading-relaxed">{meanings.love}</p>
                              </div>
                            )}
                            {meanings.career && (
                              <div>
                                <p className="text-muted text-[9px] uppercase tracking-widest mb-1">Career & Finances</p>
                                <p className="text-secondary text-[12px] leading-relaxed">{meanings.career}</p>
                              </div>
                            )}
                            {meanings.spiritual && (
                              <div>
                                <p className="text-muted text-[9px] uppercase tracking-widest mb-1">Spiritual Growth</p>
                                <p className="text-secondary text-[12px] leading-relaxed">{meanings.spiritual}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {allRevealed && (
          <div className="mt-8 space-y-3">
            {savedReadingId && <SavedPanel userId={currentUserId} readingId={savedReadingId} onDiscard={() => setReadingSaved(true)} onSeeReadings={showReadings} />}
            {/* Share row */}
            <div className="flex gap-3">
              <button
                onClick={async () => {
                  const dateStr = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric" });
                  const cards = pickedCards.map((dc, i) => ({
                    name: dc.card.name,
                    reversed: dc.reversed,
                    position: selectedSpread?.positions[i]?.name || `Position ${i + 1}`,
                    keywords: (dc.reversed ? dc.card.reversedKeywords : dc.card.uprightKeywords).slice(0, 4),
                  }));
                  const cardLines = cards.map(c => `${c.position}: ${c.name}${c.reversed ? " (Reversed)" : ""}`).join("\n");
                  const fallback = `My ${selectedSpread?.name || "tarot"} reading:\n\n${question.trim() ? `"${question.trim()}"\n\n` : ""}${cardLines}\n\n— Mapped Astrology`;
                  setCopiedShare(null);
                  const shared = await shareReadingAsImage({ spreadName: selectedSpread?.name || "Tarot Reading", date: dateStr, cards }, fallback);
                  sayShared(shared, "tarot-spread");
                }}
                className="flex-1 py-3 rounded-full border border-foreground/18 text-muted text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.97] transition-all"
              >
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" />
                </svg>
                {copiedShare?.key === "tarot-spread" ? copiedShare.said : "Share"}
              </button>
            </div>
            {/* Dolly */}
            <button onClick={() => goToDolly()}
              className="w-full py-3 rounded-xl border border-foreground/15 bg-foreground/3 text-muted text-sm flex items-center justify-center gap-2 active:bg-foreground/6"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="1.5" stroke="currentColor" strokeLinecap="round">
                <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
              </svg>
              Talk to Dolly about this reading
            </button>
            {dollySaveModal}
            {/* New / Reshuffle */}
            <div className="flex gap-3 mb-4">
              <button onClick={() => { setView("spreads"); setPickedCards([]); }}
                className="flex-1 py-3 rounded-full border border-foreground/18 text-muted text-sm active:bg-foreground/5"
              >New Reading</button>
              <button onClick={() => { void redraw(selectedSpread); }}
                className="flex-1 py-3 rounded-full bg-foreground/5 border border-foreground/10 text-muted text-sm active:bg-foreground/10"
              >Reshuffle</button>
            </div>
            <p className="text-muted text-[11px] text-center leading-relaxed">{TAROT_REFLECTION_NOTE}</p>
          </div>
        )}
      </main>
    );
  }

  /* ═══════════════════════════════════════════
     RENDER: Freestyle — Fanned (touch swipe)
     ═══════════════════════════════════════════ */
  if (view === "freestyle-fan") {
    const freeDeck = isOracleDeck ? shuffledOracleCards : shuffledDeck;
    const freePickedIds = isOracleDeck ? pickedOracleCards.map(p => p.card.id) : freestylePicks.map(p => p.card.id);
    const totalPicked = isOracleDeck ? pickedOracleCards.length : freestylePicks.length;
    const cardsInFan = Math.min(freeDeck.length, 78);
    const fanSpread = 140;

    const handleFreeFanPick = (idx: number) => {
      if (isOracleDeck) {
        const oCard = shuffledOracleCards[idx];
        if (!oCard || pickedOracleCards.some(p => p.card.id === oCard.id)) return;
        setPickedOracleCards(prev => [...prev, { card: oCard, revealed: false, positionIndex: prev.length, reversed: drawReversed(null, canReverse) }]);
      } else {
        pickFreestyleCard(idx);
      }
    };

    return (
      <main className="flex-1 flex flex-col px-5 py-4 max-w-lg mx-auto w-full overflow-hidden">
        <button onClick={() => { setView("spreads"); setFreestylePicks([]); setPickedOracleCards([]); }}
          className="flex items-center gap-2 text-muted text-sm mb-2 active:text-secondary"
        >
          <span className="text-lg">‹</span> Back
        </button>

        <h1 className="text-lg text-foreground text-center mb-1" style={{ fontFamily: "var(--font-heading)" }}>Fanned</h1>
        <p className="text-muted text-[10px] text-center mb-2">Swipe or drag through the deck · Tap cards that call to you · {totalPicked} picked</p>
        {question && (
          <p className="text-center mx-auto -mt-1 mb-2" style={{ fontFamily: "var(--font-ui)", fontSize: 16, lineHeight: 1.45, maxWidth: 280, color: "var(--brass)" }}>&ldquo;{question}&rdquo;</p>
        )}

        {/* Fan */}
        <div
          ref={fanRef}
          className="card-touch relative flex-1 min-h-[260px] overflow-hidden"
          onTouchStart={onFanTouchStart}
          onTouchMove={onFanTouchMove}
          onTouchEnd={onFanTouchEnd}
          onMouseDown={onFanMouseDown}
          onMouseMove={onFanMouseMove}
          onMouseUp={onFanMouseUp}
          onMouseLeave={onFanMouseLeave}
          style={{ touchAction: "none" }}
        >
          <div className="absolute bottom-4 left-1/2" style={{ transform: "translateX(-50%)" }}>
            {freeDeck.slice(0, cardsInFan).map((card, i) => {
              const cardId = (card as { id: string }).id;
              const isPicked = freePickedIds.includes(cardId);
              const baseAngle = ((i - cardsInFan / 2) / cardsInFan) * fanSpread;
              const angle = baseAngle + fanRotation;
              if (angle < -90 || angle > 90) return null;

              return (
                <button key={cardId} onClick={() => !isPicked && handleFreeFanPick(i)}
                  className="absolute transition-opacity duration-150"
                  style={{
                    width: CARD_W, height: CARD_H, left: -CARD_W / 2, bottom: 0,
                    transform: `rotate(${angle}deg)`, transformOrigin: `50% ${CARD_H + 80}px`,
                    opacity: isPicked ? 0.15 : Math.abs(angle) < 15 ? 1 : Math.abs(angle) < 40 ? 0.7 : 0.4,
                    zIndex: cardsInFan - Math.abs(Math.round(angle)),
                    pointerEvents: isPicked ? "none" : "auto",
                  }}
                >
                  <div className="w-full h-full rounded-lg border border-foreground/20 overflow-hidden"
                    style={{
                      background: isOracleDeck
                        ? "linear-gradient(135deg, #f0e6d2, #e8dcc4)"
                        : Math.abs(angle) < 8 ? "linear-gradient(135deg, #2C2216, #3A2E22, #2C2216)" : "linear-gradient(135deg, #1A1612, #2C2216, #1A1612)",
                      boxShadow: Math.abs(angle) < 8 ? "0 0 12px rgba(201,168,76,0.1)" : "none",
                    }}
                  >
                    <div className="w-full h-full flex items-center justify-center">
                      {isOracleDeck ? (
                        <span className="text-[#c9a961] text-[10px] font-medium opacity-40">✦</span>
                      ) : (
                        <div className="w-[55%] h-[65%] rounded border border-foreground/18" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <FanControls
          onTurn={turnFan}
          onDraw={() => {
            const ids = freeDeck.map((c) => (c as { id: string }).id);
            const idx = centreCardIndex(ids, freePickedIds);
            if (idx >= 0) handleFreeFanPick(idx);
          }}
        />

        {/* Picked cards — oracle */}
        {isOracleDeck && pickedOracleCards.length > 0 && (
          <div className="border-t border-foreground/15 pt-3">
            <div className="card-touch flex gap-2 flex-wrap">
              {pickedOracleCards.map((oc, i) => (
                <button key={i} onClick={() => {
                    if (!oc.revealed) setPickedOracleCards(prev => prev.map((c, j) => j === i ? { ...c, revealed: true } : c));
                    else { setDetailOracleCard({ card: oc.card, reversed: oc.reversed }); setDetailPosition(undefined); setView("card-detail"); }
                  }}
                  className="transition-all duration-300"
                  style={{ width: 64, height: 64 * 1.6, perspective: "600px" }}
                >
                  <div className="w-full h-full transition-transform duration-400"
                    style={{ transformStyle: "preserve-3d", transform: oc.revealed ? "rotateY(180deg)" : "rotateY(0deg)" }}
                  >
                    <div className="absolute inset-0 rounded-lg border border-foreground/18 flex items-center justify-center"
                      style={{ backfaceVisibility: "hidden", background: "linear-gradient(135deg, #f0e6d2, #e8dcc4)" }}
                    >
                      <span className="text-[#c9a961] text-[10px] opacity-30">✦</span>
                    </div>
                    <div className="absolute inset-0 rounded-lg border border-foreground/18 overflow-hidden"
                      style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={oc.card.image} alt={oc.card.animal} className="w-full h-full object-cover" style={{ transform: oc.reversed ? "rotate(180deg)" : "none" }} />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Picked cards — tarot */}
        {!isOracleDeck && freestylePicks.length > 0 && (
          <div className="border-t border-foreground/15 pt-3">
            <div className="card-touch flex gap-2 flex-wrap">
              {freestylePicks.map((dc, i) => (
                <SmallCard key={i} dc={dc}
                  onTap={() => {
                    if (!dc.revealed) revealFreestyleCard(i);
                    else { setDetailCard(dc); setView("card-detail"); }
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* A fanned reading has no last card, so it is saved when you say. */}
        {(isOracleDeck ? pickedOracleCards.length : freestylePicks.length) > 0 && (
          savedReadingId
            ? <SavedPanel userId={currentUserId} readingId={savedReadingId} onDiscard={() => setReadingSaved(true)} onSeeReadings={showReadings} />
            : !readingSaved && (
              <button onClick={() => handleSaveReading()} className="w-full mt-4 py-3 rounded-full text-sm font-medium"
                style={{ background: "#7A3028", color: "#fbf3e6", fontFamily: "var(--font-ui)" }}>
                Save these cards to your readings
              </button>
            )
        )}
      </main>
    );
  }

  return null;
}

/* ═══════════════════════════════════════════
   Spread board — lays cards out with lib/spreadLayout
   ═══════════════════════════════════════════ */
interface BoardCard {
  label: string;
  ariaLabel: string;
  onTap: () => void;
  /** Fills an upright card-sized box; the board rotates it when needed. */
  content: React.ReactNode;
}

/**
 * The cards of a spread, placed by layoutSpread for the width actually
 * available, so nothing overlaps and every label sits under its own card at
 * a phone's 390px as well as on desktop. See lib/spreadLayout.ts.
 */
function SpreadBoard({ spreadId, cards }: { spreadId: string; cards: BoardCard[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setWidth(Math.floor(entries[0].contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const layout = width > 0 ? layoutSpread(spreadId, cards.length, width) : null;

  return (
    <div ref={ref} className="card-touch relative w-full" style={{ height: layout?.height ?? 240 }}>
      {layout?.cards.map((lc) => {
        const c = cards[lc.index];
        if (!c) return null;
        return (
          <Fragment key={lc.index}>
            <button
              onClick={c.onTap}
              aria-label={c.ariaLabel}
              className="absolute"
              style={{ left: lc.rect.x, top: lc.rect.y, width: lc.rect.w, height: lc.rect.h, zIndex: lc.rotated ? 2 : 1, perspective: "600px" }}
            >
              <div
                className="absolute"
                style={{
                  left: (lc.rect.w - layout.cardW) / 2,
                  top: (lc.rect.h - layout.cardH) / 2,
                  width: layout.cardW,
                  height: layout.cardH,
                  transform: lc.rotated ? "rotate(90deg)" : "none",
                  boxShadow: lc.rotated ? "0 4px 14px rgba(0,0,0,0.35)" : undefined,
                  borderRadius: 8,
                }}
              >
                {c.content}
              </div>
            </button>
            <span
              aria-hidden="true"
              className="absolute text-center text-muted"
              style={{
                left: lc.label.x, top: lc.label.y, width: lc.label.w, height: lc.label.h,
                fontSize: 10, lineHeight: "13px", overflow: "hidden", pointerEvents: "none",
                display: "-webkit-box", WebkitLineClamp: lc.labelLines, WebkitBoxOrient: "vertical",
              }}
            >
              {c.label}
            </span>
          </Fragment>
        );
      })}
    </div>
  );
}

/**
 * Top of "Your Reading": the question the person typed (it used to appear
 * only as an echo above the cards), and for Yes or No, the answer the cards
 * lean toward — which the spread promised and never actually said.
 */
function ReadingHeader({ question, spreadId, reversed }: { question: string; spreadId: string; reversed: boolean[] }) {
  const asked = question.trim();
  const verdict = spreadId === "yes-no" && reversed.length > 0 ? yesNoVerdict(reversed) : null;
  if (!asked && !verdict) return null;
  return (
    <div className="mb-4 rounded-xl p-4" style={{ background: "var(--background-card)", border: "0.5px solid var(--border-card)" }}>
      {asked && (
        <>
          <p className="text-muted text-[9px] uppercase tracking-widest mb-1">You asked</p>
          <p style={{ fontFamily: "var(--font-ui)", fontSize: 15, lineHeight: 1.45, color: "var(--brass)" }}>&ldquo;{asked}&rdquo;</p>
        </>
      )}
      {verdict && (
        <div className={asked ? "mt-3" : ""}>
          <p className="text-muted text-[9px] uppercase tracking-widest mb-1">The cards lean</p>
          <p style={{ fontFamily: "var(--font-heading)", fontSize: 26, lineHeight: 1.1, color: "var(--foreground)" }}>{verdict.answer === "yes" ? "Yes" : "No"}</p>
          <p className="text-muted text-[12px] mt-1 leading-relaxed">
            {verdict.upright} of {verdict.total} upright. Upright leans yes and reversed leans no; each card below says why.
          </p>
        </div>
      )}
    </div>
  );
}

/** Turn the fan a step either way, or draw the card in the middle. */
function FanControls({ onTurn, onDraw }: { onTurn: (dir: 1 | -1) => void; onDraw: () => void }) {
  const btn = "flex items-center justify-center rounded-full text-[13px] font-medium";
  return (
    <div className="card-touch flex items-center justify-center gap-3 mt-2 mb-3">
      <button onClick={() => onTurn(1)} aria-label="Show earlier cards" className={btn}
        style={{ width: 44, height: 44, color: "var(--foreground-secondary)", border: "0.5px solid var(--border-card)", background: "var(--background-card)" }}>‹</button>
      <button onClick={onDraw} className={`${btn} px-6`}
        style={{ height: 44, background: "var(--brass)", color: "var(--on-brass)" }}>Draw this card</button>
      <button onClick={() => onTurn(-1)} aria-label="Show later cards" className={btn}
        style={{ width: 44, height: 44, color: "var(--foreground-secondary)", border: "0.5px solid var(--border-card)", background: "var(--background-card)" }}>›</button>
    </div>
  );
}

/* ═══════════════════════════════════════════
   Small Card (picked cards strip)
   ═══════════════════════════════════════════ */
function SmallCard({ dc, onTap }: { dc: DrawnCard; onTap: () => void }) {
  const suitColor = SUIT_INFO[dc.card.suit]?.color || "#888";
  return (
    <button onClick={onTap} className="transition-all duration-300"
      style={{ width: 64, height: 64 * 1.6, perspective: "600px" }}
    >
      <div className="w-full h-full transition-transform duration-400"
        style={{ transformStyle: "preserve-3d", transform: dc.revealed ? "rotateY(180deg)" : "rotateY(0deg)" }}
      >
        <div className="absolute inset-0 rounded-lg border border-foreground/20 flex items-center justify-center"
          style={{ backfaceVisibility: "hidden", background: "linear-gradient(135deg, #1A1612, #2C2216, #1A1612)" }}
        >
          <span className="text-muted text-[10px]">?</span>
        </div>
        <div className="absolute inset-0 rounded-lg border flex flex-col items-center justify-center p-1"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)", borderColor: suitColor, background: `linear-gradient(145deg, ${suitColor}11, #14110E)` }}
        >
          {dc.reversed && <span className="absolute top-0.5 right-0.5 text-[6px] text-muted">↓R</span>}
          <span className="text-[8px] text-foreground text-center leading-tight px-0.5"
            style={{ transform: dc.reversed ? "rotate(180deg)" : "none" }}
          >{dc.card.name.replace("The ", "")}</span>
        </div>
      </div>
    </button>
  );
}

/* ═══════════════════════════════════════════
   Deck Card Component (My Decks grid)
   ═══════════════════════════════════════════ */
function DeckCard({ title, subtitle, gradient, onClick }: {
  title: string; subtitle: string; gradient: string; onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="w-full text-left">
      <div className="rounded-2xl overflow-hidden border border-foreground/18 active:scale-[0.98] transition-transform">
        <div className="h-28 flex items-center justify-center relative" style={{ background: gradient }}>
          <div className="relative">
            <div className="w-14 h-20 rounded-lg border border-foreground/20 bg-foreground/5 absolute -left-1 -top-1 rotate-[-6deg]" />
            <div className="w-14 h-20 rounded-lg border border-foreground/20 bg-foreground/5 absolute left-1 -top-0.5 rotate-[-2deg]" />
            <div className="w-14 h-20 rounded-lg border border-foreground/25 bg-foreground/8 relative rotate-[3deg] flex items-center justify-center">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1" stroke="var(--terracotta)" strokeLinecap="round" className="opacity-50">
                <circle cx="12" cy="12" r="8" /><path d="M12 4l1.5 3.5L17 9l-3.5 1.5L12 14l-1.5-3.5L7 9l3.5-1.5L12 4z" />
              </svg>
            </div>
          </div>
        </div>
        <div className="p-4 bg-foreground/3">
          <h3 className="text-foreground text-sm font-medium mb-0.5">{title}</h3>
          <p className="text-muted text-xs">{subtitle}</p>
        </div>
      </div>
    </button>
  );
}

/* ─── Design deck row — plum card with fanned cover (Choose your deck) ─── */
function DeckRow({ tag, name, sub, count, covers, gradient, onClick }: {
  tag: string; name: string; sub: string; count: string; covers: string[]; gradient?: string; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left active:scale-[0.99] transition-transform"
      style={{ border: "0.5px solid rgba(201,169,97,0.16)", borderRadius: 22, background: "#2C2216", padding: "18px 18px 18px 16px", display: "flex", alignItems: "center", gap: 22, boxShadow: "0 6px 22px rgba(0,0,0,0.34)" }}
    >
      <span className="shrink-0 relative block" style={{ width: 132, height: 150 }}>
        {covers.length > 0 ? (
          covers.slice(0, 3).map((img, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={cardThumb(img)}
              onError={onCardThumbError}
              alt=""
              width={74}
              height={118}
              style={{ position: "absolute", top: 8, left: 12 + i * 20, width: 74, height: 118, objectFit: "cover", borderRadius: 8, transform: `rotate(${(i - 1) * 8}deg)`, boxShadow: "0 6px 14px -6px rgba(0,0,0,0.7)", border: "0.5px solid rgba(154,115,34,0.4)", zIndex: i }}
            />
          ))
        ) : (
          <span style={{ position: "absolute", inset: 8, borderRadius: 10, background: gradient || "#1E2740", border: "0.5px solid rgba(154,115,34,0.4)" }} />
        )}
      </span>
      <span className="flex-1 min-w-0">
        {/* The row is always dark (#2C2216), so its small labels use the light
            brass in both themes. Light mode's --brass is a dark brass meant for
            the cream page, and read 2.7:1 here. */}
        <span className="block text-[8.5px] tracking-[0.2em] uppercase font-bold" style={{ fontFamily: "var(--font-ui)", color: "var(--brass-light)" }}>{tag}</span>
        {/* Deck names read in the UI sans, not --font-heading. Le Jour Serif is
            an all-caps titling face, so "Stitched Animal Oracle" rendered as
            "STITCHED ANIMAL ORACLE" here while the store one tab away — the
            same deck, the same name — set it in DM Sans sentence case. */}
        <span className="block mt-1.5 font-semibold" style={{ fontFamily: 'var(--font-ui)', fontSize: 19, lineHeight: 1.15, color: "#f0e6d2" }}>{name}</span>
        <span className="block text-[12.5px] italic mt-1" style={{ lineHeight: 1.45, color: "rgba(240,230,210,0.6)" }}>{sub}</span>
        <span className="inline-flex items-center gap-1.5 mt-3 text-[9px] tracking-[0.14em] uppercase font-semibold" style={{ fontFamily: "var(--font-ui)", color: "var(--brass-light)" }}>{count} <span style={{ fontSize: 15 }}>→</span></span>
      </span>
    </button>
  );
}

/* ─── Roman numeral helper ─── */
function romanNumeral(n: number): string {
  const numerals: [number, string][] = [[21,"XXI"],[20,"XX"],[19,"XIX"],[18,"XVIII"],[17,"XVII"],[16,"XVI"],[15,"XV"],[14,"XIV"],[13,"XIII"],[12,"XII"],[11,"XI"],[10,"X"],[9,"IX"],[8,"VIII"],[7,"VII"],[6,"VI"],[5,"V"],[4,"IV"],[3,"III"],[2,"II"],[1,"I"],[0,"0"]];
  return numerals.find(([v]) => v === n)?.[1] || String(n);
}
