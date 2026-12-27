"use client";

/**
 * FreeDeckPrompt — "pick your free deck", the first time someone opens Tarot.
 *
 * This was onboarding screen 7. It asked people to choose a deck before they
 * had ever pulled a card; now it waits until they are on the Tarot tab, where
 * the choice means something. It grants the deck the same way the old screen
 * and the Deck Store do (lib/freeDeck → /api/decks/claim-free), so the claim
 * lands in purchased_decks exactly as before.
 *
 * Shown only while the free pick is unspent and the person has not said "not
 * now". After either, it never comes back; the Deck Store still offers the
 * pick for as long as it is unspent.
 */

import { isNativeApp } from "@/lib/isNativeApp";
import { useEffect, useState } from "react";
import { STORE_DECKS, formatPrice } from "@/lib/deckStore";
import { fetchDeckEntitlements, claimFreeDeck } from "@/lib/freeDeck";
import DeckStack from "@/components/tarot/DeckStack";

export const FREE_DECK_PROMPT_KEY = "mapped:free-deck-prompt-seen";

export default function FreeDeckPrompt() {
  const [show, setShow] = useState(false);
  const [choice, setChoice] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    try {
      if (localStorage.getItem(FREE_DECK_PROMPT_KEY) === "1") return;
    } catch { return; }
    fetchDeckEntitlements()
      .then((ent) => { if (!cancelled && ent.hasFreePick) setShow(true); })
      .catch(() => { /* offline: offer nothing rather than something that fails */ });
    return () => { cancelled = true; };
  }, []);

  function retire() {
    try { localStorage.setItem(FREE_DECK_PROMPT_KEY, "1"); } catch { /* ignore */ }
  }

  async function claim() {
    if (!choice || claiming) return;
    setError("");
    setClaiming(true);
    const res = await claimFreeDeck(choice);
    setClaiming(false);
    if (!res.ok) {
      setError(res.error ?? "Could not add that deck. You can pick one later in the Deck Store.");
      return;
    }
    retire();
    setDone(STORE_DECKS.find((d) => d.id === choice)?.name ?? "Your deck");
  }

  if (!show) return null;

  if (done) {
    return (
      <section className="rounded-2xl p-4 mb-6" style={{ background: "var(--background-card)", border: "0.5px solid var(--border-card)" }}>
        <p role="status" className="text-[13px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>
          {done} is yours. You&rsquo;ll find it in My Decks.
        </p>
        <button type="button" onClick={() => setShow(false)} className="text-[12px] font-semibold min-h-[44px]" style={{ color: "var(--brass)" }}>
          Close
        </button>
      </section>
    );
  }

  const decks = STORE_DECKS.filter((d) => d.status === "available");

  return (
    <section
      aria-labelledby="free-deck-heading"
      className="rounded-2xl p-4 mb-6"
      style={{ background: "var(--background-card)", border: "0.5px solid var(--border-card)" }}
    >
      <h2 id="free-deck-heading" className="text-[20px] mb-1" style={{ fontFamily: "var(--font-display)", color: "var(--foreground)" }}>
        Pick your free deck
      </h2>
      <p className="text-[12.5px] leading-relaxed mb-4" style={{ color: "var(--foreground-secondary)" }}>
        One oracle deck is on us, and it&rsquo;s yours to keep. You can buy the others any time
        {/* In the apps each store sets its own price, in the reader's currency. */}
        {isNativeApp() ? "" : ` for ${formatPrice(STORE_DECKS[0]?.priceCents ?? 555)} each`}.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
        {decks.map((deck) => {
          const picked = choice === deck.id;
          return (
            <button
              key={deck.id}
              type="button"
              onClick={() => { setChoice(deck.id); setError(""); }}
              aria-pressed={picked}
              className={`rounded-2xl border-2 overflow-hidden text-left transition-all ${picked ? "border-terracotta" : "border-foreground/15"}`}
            >
              <div className="w-full" style={{ aspectRatio: "20 / 23", background: "var(--background)" }}>
                <DeckStack deckId={deck.id} fallbackImage={deck.coverImage} alt={deck.name} />
              </div>
              <div className="px-2.5 py-2">
                <p className="font-bold text-[12.5px] leading-snug line-clamp-2" style={{ color: "var(--foreground)" }}>{deck.name}</p>
                <p className="text-[11px] mt-0.5" style={{ color: "var(--foreground-muted)" }}>{deck.cardCount} cards</p>
              </div>
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-[12px] mb-3" style={{ color: "var(--danger-text)" }}>{error}</p>
      )}

      <div className="flex items-center gap-3 flex-wrap">
        <button
          type="button"
          onClick={claim}
          aria-disabled={!choice || claiming}
          className="text-[13px] font-bold min-h-[44px] px-5 rounded-full transition-opacity"
          style={{ background: "var(--brass)", color: "var(--on-brass)", opacity: choice && !claiming ? 1 : 0.5 }}
        >
          {claiming ? "Adding it to your decks…" : choice ? "This one, please" : "Choose a deck above"}
        </button>
        <button
          type="button"
          onClick={() => { retire(); setShow(false); }}
          className="text-[13px] min-h-[44px] px-2"
          style={{ color: "var(--foreground-muted)" }}
        >
          Not now
        </button>
      </div>
    </section>
  );
}
