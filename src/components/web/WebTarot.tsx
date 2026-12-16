"use client";

/* eslint-disable @next/next/no-img-element */

/**
 * WebTarot — desktop tarot and oracle spreads.
 * Click the deck or an empty space (or drag the deck onto one) to draw the
 * next card from a shuffled order; the card flips up and a plain-language
 * reading builds below. The table persists to localStorage['mapped:web-tarot'].
 *
 * The reading rules are the phone page's own (lib/tarotDraw, lib/oracleDecks,
 * through lib/webTarotReading): cards can come up reversed in decks that have
 * reversed meanings, Yes or No is offered only by those decks, and a reading
 * goes into the person's history only when they press Save reading. Drawing a
 * card saves nothing to their history or their account.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTier } from "@/components/TierProvider";
import { fetchDeckEntitlements, NO_ENTITLEMENTS } from "@/lib/freeDeck";
import DeckStore from "@/components/tarot/DeckStore";
import WebShell, { useWebTheme } from "./WebShell";
import { supabase } from "@/lib/supabase";
import { getTarotHistoryKey } from "@/lib/completionSync";
import { ORACLE_DECKS } from "@/lib/oracleDecks";
import { ALL_CARDS, SPREADS as PHONE_SPREADS, getCardImagePath, CARD_BACK_IMAGE, TAROT_REFLECTION_NOTE } from "@/lib/tarot";
import ReadingHeader from "@/components/tarot/ReadingHeader";
import { QuestionBox, PastReadings } from "./WebTarotReading";
import {
  WEB_SPREADS, DAILY_SPREAD, YES_NO_SPREAD, webSpreadAvailable, resolveWebSpread, webDrawReversed,
  cardFace, buildSavedReading, addReadingToHistory, parseHistory,
  dollyContextForReading, dollyContextForPastReading,
  type ReadingCardText, type SavedReading,
} from "@/lib/webTarotReading";
import FreeDeckPrompt from "@/components/firstVisit/FreeDeckPrompt";

import { getCardSalt, mixDailySeed } from "@/lib/dailyCardSeed";
const past = ["Where you've been", "Where you are", "Where you're headed"];
const cross = ["The heart", "The challenge", "The root", "The guidance", "The resolution"];
// Yes or No uses the phone spread's own position names.
const yesNo = (PHONE_SPREADS.find((s) => s.id === "yes-no")?.positions ?? []).map((p) => p.name);
function months(start: Date) {
  return Array.from({ length: 12 }, (_, i) => new Date(start.getFullYear(), start.getMonth() + i, 1)
    .toLocaleDateString("en-US", { month: "short", year: "numeric" }));
}

// Unified card model so the classic tarot deck and the oracle decks share one
// draw/render path.
type UCard = ReadingCardText & { image: string };
type WebDeck = { id: string; label: string; back: string; cards: UCard[] };
// The full 78-card deck the mobile page draws from — majors and all four suits.
const CLASSIC_CARDS: UCard[] = ALL_CARDS.map((c) => ({
  name: c.name, keyword: c.uprightKeywords[0], meaning: c.uprightMeaning, keywords: c.uprightKeywords,
  reversedKeywords: c.reversedKeywords, reversedMeaning: c.reversedMeaning,
  image: getCardImagePath(c.id) ?? CARD_BACK_IMAGE,
}));
const WEB_DECKS: WebDeck[] = [
  { id: "classic", label: "Classic Tarot", back: CARD_BACK_IMAGE, cards: CLASSIC_CARDS },
  ...ORACLE_DECKS.map((d) => ({
    id: d.id,
    label: d.name,
    back: d.backImage,
    // `reversed` is the card's reversed meaning, present only in decks that have them.
    cards: d.cards.map((c) => ({ name: c.animal, keyword: c.keyword, meaning: c.meaning, keywords: [c.keyword], reversedMeaning: c.reversed, image: c.image })),
  })),
];

function shuffle(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SPREADS = WEB_SPREADS;

function panelStars(seed: number, n = 30): React.CSSProperties[] {
  let s = seed;
  const rand = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return Array.from({ length: n }, () => ({
    position: "absolute", left: `${(rand() * 100).toFixed(1)}%`, top: `${(rand() * 100).toFixed(1)}%`,
    width: `${(rand() * 1.6 + 0.5).toFixed(1)}px`, height: `${(rand() * 1.6 + 0.5).toFixed(1)}px`,
    borderRadius: "50%", background: "var(--brass-hi)", opacity: Number((rand() * 0.5 + 0.2).toFixed(2)),
    animation: `mp-tw ${(rand() * 3 + 2).toFixed(1)}s ease-in-out infinite`,
  }));
}

// Module-scope (outside the component) so the timestamp/id calls aren't caught
// by React's render-purity lint — these run only from user event handlers.
const newReadingId = (): string => `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const nowIso = (): string => new Date().toISOString();

function canOpenDeck(id: string, all: boolean, owned: Set<string>) {
  return id === "classic" || all || owned.has(id);
}

function dailyKey(date: Date) {
  return "desktop-tarot:" + [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
}

// The unique (user_id, key) pair lets simultaneous tabs agree on the first deck.
async function dailyDeck(uid: string, date: Date, claim?: string): Promise<string | null> {
  const key = dailyKey(date);
  if (claim) {
    const { error } = await supabase.from("user_settings").upsert(
      { user_id: uid, key, value: claim },
      { onConflict: "user_id,key", ignoreDuplicates: true }
    );
    if (error) throw error;
  }
  const { data, error } = await supabase.from("user_settings").select("value")
    .eq("user_id", uid).eq("key", key).maybeSingle();
  if (error || (claim && !data?.value)) throw error ?? new Error("Card not saved");
  return data?.value ?? null;
}

export default function WebTarot() {
  const [spread, setSpread] = useState(0);
  const [deck, setDeck] = useState("classic");
  const [ready, setReady] = useState(false);
  const { loading, hasAccess } = useTier();
  const unlimited = hasAccess("unlimited_pulls");
  const all = hasAccess("all_decks");
  const [ent, setEnt] = useState(NO_ENTITLEMENTS);
  const [store, setStore] = useState(false);
  const [purchase, setPurchase] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [offerStore, setOfferStore] = useState(false);
  const prompt = useRef<HTMLDialogElement>(null);
  const { theme, toggle } = useWebTheme();
  function show(message: string, decks = false) {
    setNotice(message); setOfferStore(decks);
    prompt.current?.showModal();
  }
  function openStore() {
    prompt.current?.close();
    setStore(true);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const bought = params.get("deck_purchased");
    if (params.has("store") || bought) { setStore(true); setPurchase(bought); }
  }, []);
  useEffect(() => {
    let live = true;
    if (!store) {
      void fetchDeckEntitlements().then(value => { if (live) setEnt(value); })
        .catch(() => { if (live) setEnt(NO_ENTITLEMENTS); })
        .finally(() => { if (live) setReady(true); });
    }
    return () => { live = false; };
  }, [store]);
  useEffect(() => {
    try {
      const last = JSON.parse(localStorage.getItem("mapped:web-tarot-view") || localStorage.getItem("mapped:web-tarot") || "{}");
      if (WEB_DECKS.some(d => d.id === last.deckId)) setDeck(last.deckId);
      if (Number.isInteger(last.spread) && SPREADS[last.spread]) setSpread(last.spread);
    } catch { /* start with the classic deck */ }
  }, []);
  function select(next: number, id: string) {
    if (!canOpenDeck(id, all, ent.owned)) {
      show(ent.hasFreePick ? "Choose your free oracle deck in the Deck Store. It’s yours to keep." : "This deck is available in the Deck Store. Mapped Complete includes every oracle deck while you’re subscribed.", true);
      return;
    }
    if (!unlimited && next !== 1) {
      show("Free includes one card a day. Mapped+ unlocks unlimited pulls and full spreads, including The Cross and Year Ahead.");
      return;
    }
    // A deck with no reversed meanings cannot offer Yes or No.
    const shown = resolveWebSpread(next, id);
    setSpread(shown);
    setDeck(id);
    try { localStorage.setItem("mapped:web-tarot-view", JSON.stringify({ spread: shown, deckId: id })); } catch { /* optional */ }
  }
  if (store) return <WebShell current="tarot" theme={theme} onToggleTheme={toggle} footerTagline="Your decks">
    <div style={{ maxWidth: 780, margin: "32px auto", padding: 20 }}>
      <button onClick={() => { setReady(false); setStore(false); setPurchase(null); window.history.replaceState({}, "", window.location.pathname); }}>← Back to Tarot</button>
      <DeckStore justPurchased={purchase} />
    </div>
  </WebShell>;
  if (!ready || loading) return <p role="status" style={{ padding: 40 }}>Loading your decks…</p>;
  const current = canOpenDeck(deck, all, ent.owned) ? deck : "classic";
  const active = unlimited ? resolveWebSpread(spread, current) : DAILY_SPREAD;
  return <>
    <Table key={active + "-" + current + "-" + unlimited} spread={active} deckId={current} select={select}
      unlimited={unlimited} owned={ent.owned} all={all} openStore={openStore} show={show} />
    <dialog ref={prompt} aria-labelledby="plan-title" style={{ background: "var(--background, #faf5ea)", color: "var(--foreground, #30271f)", padding: 32, width: "min(430px, 90vw)", margin: "auto", borderRadius: 22, border: "1px solid #aa8956" }}>
      <h2 id="plan-title" style={{ fontFamily: "Georgia, serif", fontSize: 27, marginBottom: 12 }}>{offerStore ? "Explore the decks" : "Your daily card"}</h2>
      <p style={{ lineHeight: 1.6 }}>{notice}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", marginTop: 22 }}>
        {offerStore && <button onClick={openStore} style={{ textDecoration: "underline" }}>Deck Store</button>}
        <a href="/account#your-plan" style={{ padding: "10px 16px", background: "#b99758", color: "#17130d", borderRadius: 24 }}>View plans</a>
        <button onClick={() => prompt.current?.close()}>Back to Tarot</button>
      </div>
    </dialog>
  </>;
}

function Table({ spread, deckId, select, unlimited, owned, all, openStore, show }: {
  unlimited: boolean; owned: Set<string>; all: boolean; openStore: () => void; show: (message: string) => void;
  spread: number; deckId: string; select: (n: number, id: string) => void }) {
  const router = useRouter();
  const daily = spread === DAILY_SPREAD;
  const [today, setToday] = useState(() => new Date());
  const labels = [past, ["Today"], cross, months(today), yesNo][spread];
  const storage = `mapped:web-tarot:${spread}:${deckId}`;
  const period = daily ? today.toDateString() : spread === 3 ? labels[0] : "";
  const [ready, setReady] = useState(false);
  const { theme, toggle } = useWebTheme();

  const deck = WEB_DECKS.find((d) => d.id === deckId) ?? WEB_DECKS[0];
  const cards = deck.cards;
  const [slots, setSlots] = useState<(number | null)[]>(() => labels.map(() => null));
  // Which way up each card landed, slot by slot.
  const [flips, setFlips] = useState<boolean[]>(() => labels.map(() => false));
  const [question, setQuestion] = useState("");
  // True once this reading, as it stands, is in the person's saved history.
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<SavedReading[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const pending = useRef(false);
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const stars = useMemo(() => panelStars(70417), []);
  // The signed-in user (their history is stored under their id), and the id
  // of the reading on the table, so saving it twice updates one history entry.
  const userIdRef = useRef<string | null>(null);
  const readingIdRef = useRef<string | null>(null);

  useEffect(() => {
    let stopped = false;
    async function restore() {
      const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      const salt = daily ? await getCardSalt().catch(() => 0) : 0;
      if (stopped) return;
      userIdRef.current = data.session?.user.id ?? null;
      const historyKey = getTarotHistoryKey(userIdRef.current);
      setHistory(parseHistory(localStorage.getItem(historyKey)));
      // Readings saved on another device arrive with the account sync.
      if (userIdRef.current) {
        void import("@/lib/completionSync").then((m) => m.syncTarotReadings())
          .then(() => { if (!stopped) setHistory(parseHistory(localStorage.getItem(historyKey))); })
          .catch(() => { /* the copy on this device still shows */ });
      }
      const first = mixDailySeed(today, salt) % cards.length;
      setOrder(daily ? [first] : shuffle(cards.length));
      if (!unlimited) {
        const uid = userIdRef.current;
        if (!uid) { setProblem("Sign in again to load your daily card."); return; }
        try {
          const chosen = await dailyDeck(uid, today);
          if (stopped) return;
          setSlots([chosen === deckId ? first : null]);
          setProblem("");
          setReady(true);
        } catch { if (!stopped) setProblem("Couldn’t load your daily card. Refresh to try again."); }
        return;
      }
      try {
        const st = JSON.parse(localStorage.getItem(storage) || (spread === 0 && localStorage.getItem("mapped:web-tarot")) || "null");
        const valid = (x: number) => Number.isInteger(x) && x >= 0 && x < cards.length;
        if (st?.deckId === deckId && (st.period ?? "") === period &&
            Array.isArray(st.slots) && st.slots.length === labels.length &&
            st.slots.every((x: number | null) => x === null || valid(x)) &&
            Array.isArray(st.order) && st.order.length === (daily ? 1 : cards.length) &&
            st.order.every(valid) && new Set(st.order).size === st.order.length &&
            (!daily || st.order[0] === first)) {
          setSlots(st.slots);
          setOrder(st.order);
          // Tables stored before reversals existed have no flips: all upright.
          setFlips(st.slots.map((_: unknown, i: number) => Array.isArray(st.flips) && st.flips[i] === true));
          if (typeof st.question === "string") setQuestion(st.question);
          setSaved(st.saved === true);
          readingIdRef.current = st.readingId ?? null;
        }
      } catch { /* use the fresh order */ }
      setReady(true);
    }
    void restore();
    return () => { stopped = true; };
  }, [cards, daily, deckId, labels.length, period, storage, today, unlimited]);

  useEffect(() => {
    if (!daily && spread !== 3) return;
    const refresh = () => {
      const now = new Date();
      if (daily ? now.toDateString() !== today.toDateString() : now.getMonth() !== today.getMonth() || now.getFullYear() !== today.getFullYear()) {
        setReady(false); setSlots(prev => prev.map(() => null)); setFlips(prev => prev.map(() => false)); setSaved(false); readingIdRef.current = null;
        setToday(now);
      }
    };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [daily, spread, today]);

  const drawn = slots.filter((x) => x != null).length;
  const remaining = cards.length - drawn;
  // Keep the table (cards, which way up, the question) on this device so a
  // refresh does not lose it. This is not the person's reading history: that
  // is written only by saveReading below.
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(storage, JSON.stringify({ deckId, period, slots, flips, order, question, saved, readingId: readingIdRef.current })); } catch { /* optional */ }
  }, [ready, storage, deckId, period, slots, flips, order, question, saved]);

  /** The reading on the table in the shape history keeps, or null with no cards drawn. */
  const currentReading = (): SavedReading | null => {
    if (!readingIdRef.current) readingIdRef.current = newReadingId();
    return buildSavedReading({
      id: readingIdRef.current, date: nowIso(), deckId: deck.id, deckLabel: deck.label, spreadTitle: SPREADS[spread].title, question,
      drawn: slots.flatMap((ci, idx) => (ci == null ? [] : [{ card: cards[ci], reversed: flips[idx], position: labels[idx] }])),
    });
  };

  // Save reading: the only thing on this screen that writes to the person's
  // history (this device, then their account). Same storage as the phone.
  const saveReading = () => {
    const reading = currentReading();
    if (!reading || saved) return;
    const key = getTarotHistoryKey(userIdRef.current);
    const next = addReadingToHistory(parseHistory(localStorage.getItem(key)), reading);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { setProblem("Couldn’t save this reading on this device. Please try again."); return; }
    setHistory(next);
    setSaved(true);
    void import("@/lib/completionSync").then((m) => m.pushReadingToSupabase(reading)).catch(() => { /* kept on this device; the next sync sends it */ });
  };

  const deleteReading = (id: string) => {
    const key = getTarotHistoryKey(userIdRef.current);
    const next = parseHistory(localStorage.getItem(key)).filter((r) => r.id !== id);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* the list below still updates */ }
    setHistory(next);
    if (id === readingIdRef.current) setSaved(false);
    void import("@/lib/completionSync").then((m) => m.deleteReadingFromSupabase(id)).catch(() => { /* removed on this device */ });
  };

  // Hand a reading to Dolly the way the phone does: she opens with it.
  const askDolly = (context: string) => {
    try { sessionStorage.setItem("dolly-context", context); } catch { /* she opens without it */ }
    router.push("/dolly");
  };

  const drawInto = async (idx: number) => {
    if (!ready || idx < 0 || idx >= slots.length || slots[idx] != null || drawn >= cards.length) { setOver(null); setDragging(false); return; }
    if (!unlimited) {
      if (!daily || pending.current || !userIdRef.current || dailyKey(today) !== dailyKey(new Date())) return;
      pending.current = true;
      setDragging(false); setOver(null);
      try {
        const chosen = await dailyDeck(userIdRef.current, today, deckId);
        if (chosen !== deckId) {
          const original = WEB_DECKS.find(item => item.id === chosen)?.label ?? "your original deck";
          show(`You’ve drawn today’s card from ${original}. Reopen that deck to read it again, come back tomorrow, or explore Mapped+ for unlimited pulls.`);
          return;
        }
        setProblem("");
      } catch {
        setProblem("Couldn’t save your daily card. Please try again.");
        return;
      } finally { pending.current = false; }
    }
    const next = slots.slice();
    next[idx] = order[drawn];
    const nextFlips = flips.slice();
    nextFlips[idx] = webDrawReversed(spread, deckId);
    // A new card means the saved copy, if there is one, is out of date.
    setSlots(next); setFlips(nextFlips); setSaved(false); setOver(null); setDragging(false);
  };
  const reshuffle = () => {
    const o = shuffle(cards.length);
    const s = labels.map(() => null);
    readingIdRef.current = null;
    setSlots(s); setFlips(labels.map(() => false)); setSaved(false); setOrder(o); setOver(null); setDragging(false);
  };

  const reading = slots.flatMap((ci, idx) => (ci == null ? [] : [{ label: labels[idx], card: cards[ci], face: cardFace(cards[ci], flips[idx]) }]));
  const complete = drawn === slots.length;

  return (
    <WebShell current="tarot" theme={theme} onToggleTheme={toggle} footerTagline="The cards are a mirror, not a map.">
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "52px 32px 20px" }}>
        <div style={{ textAlign: "center", maxWidth: 640, margin: "0 auto 36px" }}>
          <p style={{ fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 25, color: "var(--brass)", margin: "0 0 4px" }}>draw your day</p>
          <h1 style={{ fontFamily: "var(--deco)", fontWeight: 400, fontSize: 54, lineHeight: 1.05, margin: "0 0 14px", color: "var(--fg)" }}>Tarot</h1>
          <p style={{ fontSize: 17, lineHeight: 1.6, color: "var(--fg2)", margin: 0 }}>{SPREADS[spread].desc}</p>
        </div>

        {/* The free-deck pick, moved here from onboarding. Shows once. */}
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          <FreeDeckPrompt />
        </div>

        {/* deck selector — classic tarot + oracle decks */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", margin: "0 auto 30px" }}>
          {WEB_DECKS.map((d) => {
            const active = d.id === deck.id;
            return (
              <button
                key={d.id}
                onClick={() => select(spread, d.id)}
                style={{
                  fontFamily: "var(--wbody)", fontSize: 13.5, fontWeight: 600, padding: "9px 18px", borderRadius: 999, cursor: "pointer",
                  background: active ? "var(--brass)" : "rgba(255,255,255,0.06)",
                  color: active ? "var(--btn-ink)" : "var(--fg2)",
                  border: `1px solid ${active ? "var(--brass)" : "var(--hair)"}`,
                }}
              >
                {d.label}{!canOpenDeck(d.id, all, owned) && " · Locked"}
              </button>
            );
          })}
        </div>

        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <button onClick={openStore} style={{ color: "var(--brass)", textDecoration: "underline" }}>Deck Store</button>
          {!unlimited && <p style={{ marginTop: 8 }}>One card a day across your decks. <button style={{ textDecoration: "underline" }} onClick={() => show("Mapped+ includes unlimited pulls and full spreads. Your daily card is always free.")}>Explore Mapped+</button></p>}
          {problem && <p role="alert">{problem}</p>}
        </div>
        <nav aria-label="Choose a spread" style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", margin: "0 0 22px" }}>
          {SPREADS.map((sp, i) => !webSpreadAvailable(i, deckId) ? null : <button key={sp.title} aria-pressed={spread === i} onClick={() => select(i, deckId)}
            style={{ padding: "9px 14px", borderRadius: 10, cursor: "pointer", color: spread === i ? "var(--btn-ink)" : "var(--fg)", background: spread === i ? "var(--brass)" : "transparent", border: "1px solid var(--hair)" }}>{sp.title}{!unlimited && i !== 1 && " · Mapped+"}</button>)}
        </nav>
        <QuestionBox value={question} onChange={setQuestion} />
        <div className="mp-night" style={{ position: "relative", borderRadius: 26, overflow: "hidden", border: "1px solid var(--hair)", background: "radial-gradient(120% 90% at 50% 0%, #24304A 0%, #100D0A 66%)", boxShadow: "0 20px 60px var(--shadow)", padding: "38px 40px 44px" }}>
          <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>{stars.map((st, i) => <span key={i} style={st} />)}</div>
          <div style={{ position: "relative", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 26, flexWrap: "wrap" }}>
            {/* deck */}
            <div style={{ flex: "0 0 auto", textAlign: "center" }}>
              <p style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, letterSpacing: "0.2em", textTransform: "uppercase", fontWeight: 700, color: "var(--brass-hi)", margin: "0 0 16px" }}>The deck · {remaining} left</p>
              <div style={{ position: "relative", width: 170, height: 290, margin: "0 auto" }}>
                {remaining > 0 ? (
                  <>
                    <span aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: 12, background: `url('${deck.back}') center/cover`, transform: "rotate(4deg)", boxShadow: "0 10px 24px rgba(0,0,0,0.45)" }} />
                    <span aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: 12, background: `url('${deck.back}') center/cover`, transform: "rotate(2deg)", boxShadow: "0 10px 24px rgba(0,0,0,0.45)" }} />
                  <button type="button" aria-label="Draw next card" disabled={!ready || drawn === slots.length} onClick={() => drawInto(slots.indexOf(null))}
                      draggable
                      onDragStart={(e) => { try { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", "deck"); } catch { /* */ } setDragging(true); }}
                      onDragEnd={() => { setDragging(false); setOver(null); }}
                      className={`mp-deck${dragging ? " drag" : ""}`}
                      style={{ position: "absolute", inset: 0, borderRadius: 12, background: `url('${deck.back}') center/cover`, cursor: "grab", boxShadow: "0 12px 30px rgba(0,0,0,0.5)", border: "1px solid rgba(201,169,97,0.25)", animation: "mp-deckfloat 5s ease-in-out infinite" }}
                    />
                  </>
                ) : (
                  <div style={{ position: "absolute", inset: 0, borderRadius: 12, border: "1px dashed var(--hair)", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 20, fontFamily: "var(--font-ui)", fontSize: 13.5, color: "var(--faint)" }}>The deck is spent. Reshuffle to draw again.</div>
                )}
              </div>
              <p style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--muted)", margin: "16px auto 0", maxWidth: 170 }}>{drawn === slots.length ? "Reading complete" : "Click the deck or choose an empty space."}</p>
              {!unlimited && drawn === 1 && <button style={{ color: "#f3ecd8", marginTop: 14, textDecoration: "underline" }} onClick={() => show("You’ve drawn your card for today. Come back tomorrow or choose Mapped+ for unlimited pulls.")}>Draw more</button>}
              {!daily && <button onClick={reshuffle} style={{ fontFamily: "var(--wbody)", fontSize: 13.5, fontWeight: 600, marginTop: 14, padding: "9px 18px", borderRadius: 999, cursor: "pointer", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.18)", color: "#f3ecd8" }}>Reshuffle</button>}
            </div>

            {/* slots */}
            <div aria-live="polite" style={{ flex: "1 1 560px", display: "grid", gridTemplateColumns: `repeat(${[3,1,3,4,3][spread]}, minmax(0, 190px))`, gap: 18, justifyContent: "center" }}>
              {slots.map((ci, idx) => {
                const filled = ci != null;
                const card = filled ? cards[ci as number] : null;
                const face = card ? cardFace(card, flips[idx]) : null;
                return (
                  <div key={idx} style={{ flex: 1, maxWidth: 190, textAlign: "center" }}>
                    <p style={{ fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 15, color: "var(--brass)", margin: "0 0 12px", minHeight: 20 }}>{labels[idx]}</p>
                    <button type="button" disabled={filled || !ready} aria-label={filled ? labels[idx] + ": " + card!.name + (face!.reversed ? ", reversed" : "") : "Draw for " + labels[idx]} onClick={() => drawInto(idx)}
                      onDragEnter={(e) => { e.preventDefault(); setOver(idx); }}
                      onDragOver={(e) => { e.preventDefault(); try { e.dataTransfer.dropEffect = "move"; } catch { /* */ } if (over !== idx) setOver(idx); }}
                      onDragLeave={() => { if (over === idx) setOver(null); }}
                      onDrop={(e) => { e.preventDefault(); drawInto(idx); }}
                      className={`mp-slot${over === idx ? " over" : ""}`}
                      style={{ cursor: filled ? "default" : "pointer", display: "block", padding: 0, position: "relative", width: "100%", aspectRatio: "0.57", borderRadius: 12, transition: "box-shadow .18s ease", ...(filled ? { background: "transparent" } : { background: "rgba(0,0,0,0.25)", border: "1px dashed var(--hair)" }) }}
                    >
                      {filled ? (
                        // The turn sits on a wrapper: the reveal animation sets its own transform on the image.
                        <span style={{ position: "absolute", inset: 0, transform: face!.reversed ? "rotate(180deg)" : "none" }}>
                          <img src={card!.image} alt={card!.name} className="mp-reveal" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", borderRadius: 12, boxShadow: "0 12px 30px rgba(0,0,0,0.5)" }} />
                        </span>
                      ) : (
                        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--faint)", fontSize: 30 }}>✧</span>
                      )}
                    </button>
                    {filled && (
                      <>
                        <p style={{ fontFamily: "var(--deco)", fontSize: 17, fontWeight: 600, color: "#f3ecd8", margin: "12px 0 2px" }}>{card!.name}</p>
                        {face!.reversed && <p style={{ fontFamily: "var(--font-ui)", fontSize: 12, color: "#f3ecd8", opacity: 0.75, margin: "0 0 2px" }}>Reversed</p>}
                        <p style={{ fontFamily: "var(--font-ui)", fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--brass)", margin: 0 }}>{face!.keyword}</p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* reading */}
        {reading.length > 0 && (
          <div className="mp-reveal" style={{ marginTop: 22, borderRadius: 20, padding: "28px 30px 30px", background: "var(--card)", border: "1px solid var(--hair)", boxShadow: "0 6px 22px var(--shadow)" }}>
            <p style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, letterSpacing: "0.18em", textTransform: "uppercase", fontWeight: 700, color: "var(--brass)", margin: "0 0 16px" }}>Your reading</p>
            {/* The question, and for Yes or No the answer once all three cards are down. */}
            <ReadingHeader question={question} spreadId={SPREADS[spread].id} reversed={spread === YES_NO_SPREAD && complete ? reading.map((r) => r.face.reversed) : []} />
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {reading.map((r) => (
                <div key={r.label} style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                  <span style={{ flex: "0 0 auto", width: 80, fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 14, color: "var(--brass)", paddingTop: 2 }}>{r.label}</span>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 15, fontWeight: 700, color: "var(--fg)", margin: "0 0 4px" }}>{r.card.name}{r.face.reversed ? " (Reversed)" : ""} · <span style={{ fontWeight: 500, color: "var(--muted)" }}>{r.face.keyword}</span></p>
                    <p style={{ fontSize: 14, lineHeight: 1.6, color: "var(--fg2)", margin: 0, textWrap: "pretty" }}>{r.face.meaning}</p>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "center", marginTop: 24 }}>
              <button type="button" onClick={saveReading} disabled={saved}
                style={{ fontFamily: "var(--wbody)", fontSize: 14, fontWeight: 700, padding: "11px 22px", borderRadius: 999, cursor: saved ? "default" : "pointer", background: saved ? "transparent" : "var(--brass)", color: saved ? "var(--fg2)" : "var(--btn-ink)", border: "1px solid var(--brass)" }}>
                {saved ? "Saved to your readings" : "Save reading"}
              </button>
              <button type="button" onClick={() => { const r = currentReading(); if (r) askDolly(dollyContextForReading(r)); }}
                style={{ fontFamily: "var(--wbody)", fontSize: 14, fontWeight: 600, padding: "11px 22px", borderRadius: 999, cursor: "pointer", background: "transparent", color: "var(--fg)", border: "1px solid var(--hair)" }}>
                Ask Dolly about this reading
              </button>
            </div>
            <p role="status" style={{ fontSize: 13, lineHeight: 1.5, color: "var(--muted)", margin: "10px 0 0", textAlign: "center" }}>
              {saved ? "This reading is in Past readings below." : "A reading is kept only when you save it."}
            </p>
            <p style={{ fontSize: 13, lineHeight: 1.5, color: "var(--muted)", margin: "20px 0 0", textAlign: "center" }}>{TAROT_REFLECTION_NOTE}</p>
          </div>
        )}

        <PastReadings readings={history} onAskDolly={(r) => askDolly(dollyContextForPastReading(r))} onDelete={deleteReading} />

        {/* spreads */}
        <div style={{ margin: "64px 0 20px" }}>
          <div style={{ textAlign: "center", maxWidth: 600, margin: "0 auto 40px" }}>
            <h2 style={{ fontFamily: "var(--deco)", fontWeight: 400, fontSize: 40, margin: "0 0 12px", color: "var(--fg)" }}>More ways to read</h2>
            <p style={{ fontSize: 16, color: "var(--fg2)", margin: 0 }}>Choose a spread to begin or return to a reading.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 18 }}>
            {SPREADS.map((sp, i) => i === spread || !webSpreadAvailable(i, deckId) ? null : (
              <button key={sp.title} onClick={() => { select(i, deckId); window.scrollTo(0, 0); }} style={{ color: "var(--fg)", textAlign: "left", cursor: "pointer", borderRadius: 18, padding: 24, background: "var(--card)", border: "1px solid var(--hair)", boxShadow: "0 4px 16px var(--shadow)" }}>
                <span style={{ fontSize: 24 }}>{sp.glyph}</span>
                <h3 style={{ fontFamily: "var(--deco)", fontSize: 22, fontWeight: 500, margin: "12px 0 6px", color: "var(--fg)" }}>{sp.title}</h3>
                <p style={{ fontSize: 14.5, lineHeight: 1.55, color: "var(--muted)", margin: 0, textWrap: "pretty" }}>{sp.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </WebShell>
  );
}
