"use client";

/* eslint-disable @next/next/no-img-element */

/**
 * WebTarot — desktop tarot and oracle spreads.
 * Drag the deck onto a slot to draw the next card from a shuffled order; the
 * card flips up and a plain-language reading builds below. State persists to
 * localStorage['mapped:web-tarot'].
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { useTier } from "@/components/TierProvider";
import { fetchDeckEntitlements, NO_ENTITLEMENTS } from "@/lib/freeDeck";
import DeckStore from "@/components/tarot/DeckStore";
import WebShell, { useWebTheme } from "./WebShell";
import { supabase } from "@/lib/supabase";
import { ORACLE_DECKS } from "@/lib/oracleDecks";
import { ALL_CARDS, getCardImagePath, CARD_BACK_IMAGE, TAROT_REFLECTION_NOTE } from "@/lib/tarot";
import FreeDeckPrompt from "@/components/firstVisit/FreeDeckPrompt";
import ReadingRow from "./ReadingRow";
import ReadingsHub from "@/components/tarot/ReadingsHub";
import PullBanner from "@/components/tarot/PullBanner";
import SavedPanel from "@/components/tarot/SavedPanel";
import { getDailyPull, claimDailyPull, sameDeck } from "@/lib/tarotDailyPull";
import { saveReading as saveToJournal } from "@/components/tarot/journalStore";
import { newReadingId, type JournalReading, type PullKind } from "@/lib/tarotJournal";
import { parseBirthday, isFreeSpecialKind, type Birthday, type SpecialPull } from "@/lib/tarotSpecialDays";
import { TAROT_EXTRAS } from "@/lib/tarotExtras";

import { getCardSalt, mixDailySeed } from "@/lib/dailyCardSeed";
const past = ["Where you've been", "Where you are", "Where you're headed"];
const cross = ["The heart", "The challenge", "The root", "The guidance", "The resolution"];
function months(start: Date) {
  return Array.from({ length: 12 }, (_, i) => new Date(start.getFullYear(), start.getMonth() + i, 1)
    .toLocaleDateString("en-US", { month: "short", year: "numeric" }));
}

// Unified card model so the classic tarot deck and the oracle decks share one
// draw/render path.
type UCard = {
  name: string; keyword: string; meaning: string; image: string;
  shadow?: string; suit?: string; reversed?: boolean;
  message?: string; onCard?: string; question?: string; shadowLabel?: string; shadowNote?: string;
  extras?: { label: string; value: string }[];
};
type WebDeck = { id: string; label: string; back: string; cards: UCard[] };
// The full 78-card deck the mobile page draws from — majors and all four suits.
const REVERSED_LABEL = { shadowLabel: "Reversed", shadowNote: "What it means if it comes up upside down:" };
const CLASSIC_CARDS: UCard[] = ALL_CARDS.map((c) => {
  const x = TAROT_EXTRAS[c.id];
  return {
    name: c.name, keyword: c.uprightKeywords[0], meaning: c.uprightMeaning, image: getCardImagePath(c.id) ?? CARD_BACK_IMAGE,
    shadow: c.reversedMeaning, ...REVERSED_LABEL,
    extras: x ? [{ label: "Read", value: x.book }, { label: "Watch", value: x.film }, { label: "Listen", value: x.song }, { label: "Try", value: x.try }] : undefined,
  };
});
const WEB_DECKS: WebDeck[] = [
  { id: "classic", label: "Classic Tarot", back: CARD_BACK_IMAGE, cards: CLASSIC_CARDS },
  ...ORACLE_DECKS.map((d) => ({
    id: d.id,
    label: d.name,
    back: d.backImage,
    cards: d.cards.map((c) => ({
      name: c.animal, keyword: c.keyword, meaning: c.meaning, image: c.image,
      shadow: c.shadow ?? c.reversed, suit: c.suit, message: c.message, onCard: c.onCard, question: c.question,
      ...(!c.shadow && c.reversed ? REVERSED_LABEL : {}),
      extras: c.media
        ? ([["Read", c.media.book], ["Watch", c.media.film], ["Listen", c.media.song], ["Try", c.media.try]] as const)
            .filter(([, v]) => !!v)
            .map(([label, value]) => ({ label, value: value as string }))
        : undefined,
    })),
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

const SPREADS = [
  { glyph: "☽", title: "Past · Present · Future", desc: "Three cards to trace where you’ve been, where you are and what lies ahead." },
  { glyph: "✧", title: "Card of the Day", desc: "One card, every morning — a single image to carry with you through the hours ahead." },
  { glyph: "✣", title: "The Cross", desc: "A five-card spread for a real question: the heart of it, what crosses it, and what resolves it." },
  { glyph: "✦", title: "Year Ahead", desc: "Twelve cards, one per month — a season-by-season look at the road in front of you." },
];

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

/** Index of a special pull (full moon, monthly pull...) among the spreads. */
const SPECIAL = 4;

export default function WebTarot() {
  const [spread, setSpread] = useState(0);
  const [deck, setDeck] = useState("classic");
  const [special, setSpecial] = useState<SpecialPull | null>(null);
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
    setSpread(next);
    setDeck(id);
    if (next === SPECIAL) return;
    try { localStorage.setItem("mapped:web-tarot-view", JSON.stringify({ spread: next, deckId: id })); } catch { /* optional */ }
  }
  /** The pull banner and the calendar start a special pull here. */
  function startSpecial(pull: SpecialPull) {
    // Full and new moon pulls are free (her call, Dec 2026); the rest are Mapped+.
    if (!unlimited && !isFreeSpecialKind(pull.kind)) {
      show(`The ${pull.pullName.replace(/^Your /, "")} is part of Mapped+, along with unlimited pulls and full spreads. Your daily card and the moon pulls are always free.`);
      return;
    }
    setSpecial(pull);
    setSpread(SPECIAL);
    window.scrollTo(0, 0);
  }
  if (store) return <WebShell current="tarot" theme={theme} onToggleTheme={toggle} footerTagline="Your decks">
    <div style={{ maxWidth: 780, margin: "32px auto", padding: 20 }}>
      <button onClick={() => { setReady(false); setStore(false); setPurchase(null); window.history.replaceState({}, "", window.location.pathname); }}>← Back to Tarot</button>
      <DeckStore justPurchased={purchase} />
    </div>
  </WebShell>;
  if (!ready || loading) return <p role="status" style={{ padding: 40 }}>Loading your decks…</p>;
  const freeMoon = spread === SPECIAL && !!special && isFreeSpecialKind(special.kind);
  const active = !unlimited ? (freeMoon ? SPECIAL : 1) : spread === SPECIAL && !special ? 0 : spread;
  const current = canOpenDeck(deck, all, ent.owned) ? deck : "classic";
  const specialKey = active === SPECIAL && special ? `-${special.kind}-${special.key}` : "";
  return <>
    <Table key={active + "-" + current + "-" + unlimited + specialKey} spread={active} deckId={current} select={select}
      unlimited={unlimited} owned={ent.owned} all={all} openStore={openStore} show={show}
      special={active === SPECIAL ? special : null} startSpecial={startSpecial} />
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

function Table({ spread, deckId, select, unlimited, owned, all, openStore, show, special, startSpecial }: {
  unlimited: boolean; owned: Set<string>; all: boolean; openStore: () => void; show: (message: string) => void;
  spread: number; deckId: string; select: (n: number, id: string) => void;
  special: SpecialPull | null; startSpecial: (pull: SpecialPull) => void }) {
  const daily = spread === 1;
  const [today, setToday] = useState(() => new Date());
  const specialLabels = useMemo(() => special?.positions.map((p) => p.name) ?? past, [special]);
  const labels = spread === SPECIAL ? specialLabels : [past, ["Today"], cross, months(today)][spread];
  const info = spread === SPECIAL && special ? { title: special.pullName, desc: special.purpose } : SPREADS[spread];
  const storage = spread === SPECIAL && special ? `mapped:web-tarot:${spread}:${special.kind}:${special.key}:${deckId}` : `mapped:web-tarot:${spread}:${deckId}`;
  // An unfinished spread starts fresh the next day instead of sitting on the
  // table for days. Year Ahead and special pulls keep their own period.
  const period = daily ? today.toDateString() : spread === 3 ? labels[0] : spread === SPECIAL ? special?.key ?? "" : today.toDateString();
  const [savedId, setSavedId] = useState<string | null>(null);
  // A free moon pull is drawn like a Mapped+ spread: it never claims or waits
  // on the free daily card.
  const freeMoon = spread === SPECIAL && !!special && isFreeSpecialKind(special.kind);
  const limited = !unlimited && !freeMoon;
  const [birthday, setBirthday] = useState<Birthday | null>(null);
  const [uid, setUid] = useState<string | null>(null);
  useEffect(() => {
    if (!uid) return;
    let live = true;
    void supabase.from("charts").select("birth_date").eq("user_id", uid)
      .order("created_at", { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => { if (live) setBirthday(parseBirthday((data as { birth_date?: string } | null)?.birth_date)); });
    return () => { live = false; };
  }, [uid]);
  const [ready, setReady] = useState(false);
  const { theme, toggle } = useWebTheme();

  const deck = WEB_DECKS.find((d) => d.id === deckId) ?? WEB_DECKS[0];
  const cards = deck.cards;
  const [slots, setSlots] = useState<(number | null)[]>(() => labels.map(() => null));
  const [order, setOrder] = useState<number[]>([]);
  // The laptop draws cards upright. Today's card may have been drawn upside
  // down on the phone, and it was shown here the right way up, with the
  // opposite meaning.
  const [upsideDown, setUpsideDown] = useState(false);
  const turned = (c: UCard): UCard => (upsideDown && c.shadow && c.shadowLabel === "Reversed" ? {
    ...c, reversed: true, meaning: c.shadow, shadow: c.meaning, shadowLabel: "Upright", shadowNote: "What it means the right way up:",
  } : c);
  const pending = useRef(false);
  // True once the server has answered for today's Free card
  // (lib/tarotDailyPull). Until then, or when it can't, the older per-device
  // record below is used, so a dropped connection never costs the card.
  const serverDaily = useRef(false);
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const stars = useMemo(() => panelStars(70417), []);
  // For sharing pulls with Dolly: the signed-in user, and the id of the
  // in-progress spread so drawing more cards updates one history entry.
  const userIdRef = useRef<string | null>(null);
  const readingIdRef = useRef<string | null>(null);

  useEffect(() => {
    let stopped = false;
    async function restore() {
      const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      const salt = daily ? await getCardSalt().catch(() => 0) : 0;
      if (stopped) return;
      userIdRef.current = data.session?.user.id ?? null;
      setUid(userIdRef.current);
      const first = mixDailySeed(today, salt) % cards.length;
      setOrder(daily ? [first] : shuffle(cards.length));
      if (limited) {
        const uid = userIdRef.current;
        if (!uid) { setProblem("Sign in again to load your daily card."); return; }
        const server = await getDailyPull();
        if (stopped) return;
        if (server) {
          serverDaily.current = true;
          const at = server.card && sameDeck(server.deck, deckId) ? cards.findIndex((c) => c.name === server.card) : -1;
          if (at >= 0) setOrder([at]);
          setUpsideDown(at >= 0 && server.reversed === true);
          setSlots([at >= 0 ? at : null]);
          setProblem("");
          setReady(true);
          return;
        }
        serverDaily.current = false;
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
          readingIdRef.current = st.readingId ?? null;
          if (st.readingId && st.slots.every((x: number | null) => x !== null)) setSavedId(st.readingId);
        }
      } catch { /* use the fresh order */ }
      setReady(true);
    }
    void restore();
    return () => { stopped = true; };
  }, [cards, daily, deckId, labels.length, period, storage, today, limited]);

  useEffect(() => {
    if (!daily && spread !== 3) return;
    const refresh = () => {
      const now = new Date();
      if (daily ? now.toDateString() !== today.toDateString() : now.getMonth() !== today.getMonth() || now.getFullYear() !== today.getFullYear()) {
        setReady(false); setSlots(prev => prev.map(() => null)); readingIdRef.current = null;
        setToday(now);
      }
    };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [daily, spread, today]);

  const drawn = slots.filter((x) => x != null).length;
  const remaining = cards.length - drawn;
  const save = (s: (number | null)[], o: number[]) => {
    try { localStorage.setItem(storage, JSON.stringify({ deckId, period, slots: s, order: o, readingId: readingIdRef.current })); } catch { /* optional */ }
  };

  // Save the finished spread to your readings (the same history Dolly reads,
  // and the account copy). A spread stopped halfway is not saved.
  const recordPull = (s: (number | null)[]) => {
    try {
      if (s.some((ci) => ci == null)) return;
      const picked = s.map((ci, idx) => ({ name: cards[ci as number].name, keywords: [cards[ci as number].keyword], reversed: false, position: labels[idx] }));
      if (!picked.length) return;
      if (!readingIdRef.current) readingIdRef.current = newReadingId();
      const spreadName = (deck.id === "classic" ? "" : deck.label + " — ") + info.title;
      const kind: PullKind = spread === SPECIAL && special ? special.kind : daily ? "daily" : "spread";
      const entry: JournalReading = { id: readingIdRef.current, date: nowIso(), deck: deck.id, spreadName, cards: picked, kind };
      saveToJournal(userIdRef.current, entry);
      setSavedId(entry.id);
    } catch { /* non-fatal — the reading just isn't saved */ }
  };

  const drawInto = async (idx: number) => {
    if (!ready || idx < 0 || idx >= slots.length || slots[idx] != null || drawn >= cards.length) { setOver(null); setDragging(false); return; }
    if (limited) {
      if (!daily || pending.current || !userIdRef.current || dailyKey(today) !== dailyKey(new Date())) return;
      pending.current = true;
      setDragging(false); setOver(null);
      if (serverDaily.current) {
        const r = await claimDailyPull(deckId, cards[order[drawn]].name, null);
        if (r && r.card) {
          pending.current = false;
          if (!sameDeck(r.deck, deckId)) {
            const original = WEB_DECKS.find(item => sameDeck(r.deck, item.id))?.label ?? "your original deck";
            show(`You’ve drawn today’s card from ${original}. Reopen that deck to read it again, come back tomorrow, or explore Mapped+ for unlimited pulls.`);
            return;
          }
          // Another tab or the phone may have drawn first: show that card.
          const at = cards.findIndex((c) => c.name === r.card);
          const pick = at >= 0 ? at : order[drawn];
          setProblem("");
          const next = slots.slice();
          next[idx] = pick;
          const o = [pick];
          setUpsideDown(at >= 0 && r.reversed === true);
          setOrder(o);
          setSlots(next); setOver(null); setDragging(false);
          // Already saved by whichever tab or device drew it first.
          if (r.claimed !== false) recordPull(next);
          save(next, o);
          return;
        }
        // The server couldn't answer: use the per-device record instead.
      }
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
    setSlots(next); setOver(null); setDragging(false);
    recordPull(next); save(next, order);
  };
  const reshuffle = () => {
    const o = shuffle(cards.length);
    const s = labels.map(() => null);
    readingIdRef.current = null;
    setSavedId(null);
    setSlots(s); setOrder(o); setOver(null); setDragging(false); save(s, o);
  };

  const reading = slots.map((ci, idx) => (ci == null ? null : { label: labels[idx], card: turned(cards[ci]) })).filter(Boolean) as { label: string; card: UCard }[];

  return (
    <WebShell current="tarot" theme={theme} onToggleTheme={toggle} footerTagline="The cards are a mirror, not a map.">
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "52px 32px 20px" }}>
        <div style={{ textAlign: "center", maxWidth: 640, margin: "0 auto 36px" }}>
          <p style={{ fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 25, color: "var(--brass)", margin: "0 0 4px" }}>draw your day</p>
          <h1 style={{ fontFamily: "var(--deco)", fontWeight: 400, fontSize: 54, lineHeight: 1.05, margin: "0 0 14px", color: "var(--fg)" }}>Tarot</h1>
          <p style={{ fontSize: 17, lineHeight: 1.6, color: "var(--fg2)", margin: 0 }}>{info.desc}</p>
        </div>

        {/* A full moon, the monthly pull and other special days. */}
        <div style={{ maxWidth: 980, margin: "0 auto 26px" }}>
          <PullBanner userId={uid} birthday={birthday} onStart={startSpecial} locked={(p) => !unlimited && !isFreeSpecialKind(p.kind)} />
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
          {SPREADS.map((sp, i) => <button key={sp.title} aria-pressed={spread === i} onClick={() => select(i, deckId)}
            style={{ padding: "9px 14px", borderRadius: 10, cursor: "pointer", color: spread === i ? "var(--btn-ink)" : "var(--fg)", background: spread === i ? "var(--brass)" : "transparent", border: "1px solid var(--hair)" }}>{sp.title}{!unlimited && i !== 1 && " · Mapped+"}</button>)}
        </nav>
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
                      className={`mp-deck card-touch${dragging ? " drag" : ""}`}
                      style={{ position: "absolute", inset: 0, borderRadius: 12, background: `url('${deck.back}') center/cover`, cursor: "grab", boxShadow: "0 12px 30px rgba(0,0,0,0.5)", border: "1px solid rgba(201,169,97,0.25)", animation: "mp-deckfloat 5s ease-in-out infinite" }}
                    />
                  </>
                ) : (
                  <div style={{ position: "absolute", inset: 0, borderRadius: 12, border: "1px dashed var(--hair)", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 20, fontFamily: "var(--font-ui)", fontSize: 13.5, color: "var(--faint)" }}>The deck is spent. Reshuffle to draw again.</div>
                )}
              </div>
              <p style={{ fontFamily: "var(--font-ui)", fontSize: 13, color: "var(--muted)", margin: "16px auto 0", maxWidth: 170 }}>{drawn === slots.length ? "Reading complete" : "Click the deck or choose an empty space."}</p>
              {limited && drawn === 1 && <button style={{ color: "#f3ecd8", marginTop: 14, textDecoration: "underline" }} onClick={() => show("You’ve drawn your card for today. Come back tomorrow or choose Mapped+ for unlimited pulls.")}>Draw more</button>}
              {!daily && !(freeMoon && !unlimited) && <button onClick={reshuffle} style={{ fontFamily: "var(--wbody)", fontSize: 13.5, fontWeight: 600, marginTop: 14, padding: "9px 18px", borderRadius: 999, cursor: "pointer", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.18)", color: "#f3ecd8" }}>Reshuffle</button>}
            </div>

            {/* slots */}
            <div aria-live="polite" style={{ flex: "1 1 560px", display: "grid", gridTemplateColumns: `repeat(${spread === SPECIAL ? labels.length : [3,1,3,4][spread]}, minmax(0, 190px))`, gap: 18, justifyContent: "center" }}>
              {slots.map((ci, idx) => {
                const filled = ci != null;
                const card = filled ? turned(cards[ci as number]) : null;
                return (
                  <div key={idx} style={{ flex: 1, maxWidth: 190, textAlign: "center" }}>
                    <p style={{ fontFamily: "var(--deco)", fontStyle: "italic", fontSize: 15, color: "var(--brass)", margin: "0 0 12px", minHeight: 20 }}>{labels[idx]}</p>
                    <button type="button" disabled={filled || !ready} aria-label={filled ? labels[idx] + ": " + card!.name + (card!.reversed ? ", reversed" : "") : "Draw for " + labels[idx]} onClick={() => drawInto(idx)}
                      onDragEnter={(e) => { e.preventDefault(); setOver(idx); }}
                      onDragOver={(e) => { e.preventDefault(); try { e.dataTransfer.dropEffect = "move"; } catch { /* */ } if (over !== idx) setOver(idx); }}
                      onDragLeave={() => { if (over === idx) setOver(null); }}
                      onDrop={(e) => { e.preventDefault(); drawInto(idx); }}
                      className={`mp-slot card-touch${over === idx ? " over" : ""}`}
                      style={{ cursor: filled ? "default" : "pointer", display: "block", padding: 0, position: "relative", width: "100%", aspectRatio: "0.57", borderRadius: 12, transition: "box-shadow .18s ease", ...(filled ? { background: "transparent" } : { background: "rgba(0,0,0,0.25)", border: "1px dashed var(--hair)" }) }}
                    >
                      {filled ? (
                        <img src={card!.image} alt={card!.name} className="mp-reveal" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", borderRadius: 12, boxShadow: "0 12px 30px rgba(0,0,0,0.5)", rotate: card!.reversed ? "180deg" : undefined }} />
                      ) : (
                        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--faint)", fontSize: 30 }}>✧</span>
                      )}
                    </button>
                    {filled && (
                      <>
                        <p style={{ fontFamily: "var(--deco)", fontSize: 17, fontWeight: 600, color: "#f3ecd8", margin: "12px 0 2px" }}>{card!.name}{card!.reversed ? " (reversed)" : ""}</p>
                        <p style={{ fontFamily: "var(--font-ui)", fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--brass)", margin: 0 }}>{card!.keyword}</p>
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
          <div className="mp-reveal" style={{ marginTop: 22 }}>
            <p style={{ fontFamily: "var(--font-ui)", fontSize: 11.5, letterSpacing: "0.18em", textTransform: "uppercase", fontWeight: 700, color: "var(--brass)", margin: "0 0 14px" }}>Your reading</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {reading.map((r, i) => <ReadingRow key={r.label} card={r.card} label={r.label} index={i} />)}
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.5, color: "var(--muted)", margin: "20px 0 0", textAlign: "center" }}>{TAROT_REFLECTION_NOTE}</p>
            {savedId && drawn === slots.length && <div style={{ maxWidth: 640, margin: "0 auto" }}><SavedPanel userId={uid} readingId={savedId} onSeeReadings={() => document.getElementById("your-readings")?.scrollIntoView({ behavior: "smooth", block: "start" })} /></div>}
          </div>
        )}

        {/* Your readings: the calendar and the list, side by side */}
        <ReadingsHub variant="desktop" userId={uid} birthday={birthday} onStartPull={startSpecial} locked={(p) => !unlimited && !isFreeSpecialKind(p.kind)} stickyTop={72} />

        {/* spreads */}
        <div style={{ margin: "64px 0 20px" }}>
          <div style={{ textAlign: "center", maxWidth: 600, margin: "0 auto 40px" }}>
            <h2 style={{ fontFamily: "var(--deco)", fontWeight: 400, fontSize: 40, margin: "0 0 12px", color: "var(--fg)" }}>More ways to read</h2>
            <p style={{ fontSize: 16, color: "var(--fg2)", margin: 0 }}>Choose a spread to begin or return to a reading.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 18 }}>
            {SPREADS.map((sp, i) => i === spread ? null : (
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
