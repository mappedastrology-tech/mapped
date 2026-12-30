"use client";

/**
 * Deck Store — the oracle-deck storefront inside the Tarot tab.
 *
 * Laid out as a conventional online store, because that is what it is: a
 * product grid of tiles (photo, name, price, buy button), and a product page
 * with a gallery, a price block, a sticky buy bar, and expandable detail
 * sections. People have bought things online before; borrowing that vocabulary
 * means nobody has to learn this screen.
 *
 * What it deliberately does NOT borrow: star ratings, review counts, "N people
 * bought this", strikethrough list prices. Those are the load-bearing parts of
 * a real storefront and there is no data behind any of them here — inventing
 * them would be fabricating social proof. Everything shown is a real fact about
 * the deck: card count, price, whether you own it.
 *
 * Sells the app's real oracle decks (one-time purchase, own forever) with real
 * card photos. Checkout via /api/stripe/checkout-deck; ownership from
 * purchased_decks.
 */

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { STORE_DECKS, formatPrice, type StoreDeck } from "@/lib/deckStore";
import { getOracleDeck, type OracleCard } from "@/lib/oracleDecks";
import { cardThumb, onCardThumbError } from "@/lib/cardThumb";
import DeckStack from "@/components/tarot/DeckStack";
import { fetchDeckEntitlements, claimFreeDeck, NO_ENTITLEMENTS, type DeckEntitlements } from "@/lib/freeDeck";
import { openCheckout } from "@/lib/openCheckout";
import { activeTierPreview, TIER_PREVIEW_CHECKOUT_MESSAGE } from "@/lib/tierPreview";
import { usePayOptions, type PayWay } from "@/lib/payOptions";
import { isNativeApp } from "@/lib/isNativeApp";
import { trackEvent } from "@/lib/tracking";
import { buyDeckInStore, getDeckPrices, NotSignedInError } from "@/lib/iap";

interface Props {
  /** Deck id from ?deck_purchased= — shows the success banner. */
  justPurchased?: string | null;
}

/* Product photos are drawn at 9:16. Fixing the ratio on every image box keeps
   the grid from reflowing as photos arrive. */
const CARD_RATIO = "9 / 16";

/* The store tile is squarer than a card: it holds a fanned stack, and a 9:16
   box would clip the rotated cards at the sides. */
const TILE_RATIO = "20 / 23";

export default function DeckStore({ justPurchased }: Props) {
  const router = useRouter();
  const [ent, setEnt] = useState<DeckEntitlements>(NO_ENTITLEMENTS);
  const owned = ent.owned;
  const [buying, setBuying] = useState<string | null>(null);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [openDeck, setOpenDeck] = useState<StoreDeck | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const [openSection, setOpenSection] = useState<string | null>("about");

  const loadEntitlements = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    setSignedIn(!!session?.user);
    setEnt(await fetchDeckEntitlements());
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!alive) return;
      setSignedIn(!!session?.user);
      const e = await fetchDeckEntitlements();
      if (alive) setEnt(e);
    })();
    return () => { alive = false; };
  }, [justPurchased]);

  // In the app, paying with Stripe happens in the browser. Someone who comes
  // back by switching apps, not by the button there, should find their deck.
  useEffect(() => {
    if (!isNativeApp()) return;
    const back = () => { if (document.visibilityState === "visible") void loadEntitlements(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [loadEntitlements]);

  /**
   * Where a deck can be paid for, best first (lib/payOptions). On an iPhone in
   * the US that is Stripe, then the App Store. Elsewhere in the apps it is the
   * store alone, at the store's own price in local currency.
   */
  const pay = usePayOptions();
  const storeMode = pay.store;
  const primary: PayWay | null = pay.waiting ? null : pay.stripe ? "stripe" : pay.store ? "store" : null;
  const both = pay.stripe && pay.store;
  const [storePrices, setStorePrices] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!storeMode) return;
    let alive = true;
    void getDeckPrices().then((p) => { if (alive) setStorePrices(p); });
    return () => { alive = false; };
  }, [storeMode]);
  // The store's own price, or nothing until it answers: never ours, which nobody is charged there.
  const priceOf = (deck: StoreDeck, way: PayWay | null = primary) =>
    way === "stripe" ? formatPrice(deck.priceCents) : way === "store" ? storePrices[deck.id] ?? "" : "";
  // An app build without the store keys, where Stripe isn't allowed either,
  // sells nothing: paid decks say so with no price, and the free pick works.
  const canSell = primary !== null;

  async function buy(deck: StoreDeck, way: PayWay | null = primary) {
    if (!way) return;
    // Previewing a plan on a test account: no purchase (lib/tierPreview.ts).
    if (activeTierPreview()) { setError(TIER_PREVIEW_CHECKOUT_MESSAGE); return; }
    setError(null);
    setBuying(deck.id);
    if (way === "store") {
      try {
        // Just paid for with Stripe, in the browser? Then it is already theirs.
        if (pay.stripe && (await fetchDeckEntitlements()).owned.has(deck.id)) { await loadEntitlements(); return; }
        const outcome = await buyDeckInStore(deck.id);
        if (outcome === "purchased") await loadEntitlements();
      } catch (err) {
        setError(err instanceof NotSignedInError
          ? "Sign in to buy decks — your purchases are tied to your account."
          : "The store couldn't complete that. Nothing has been charged, so please try again.");
      } finally {
        setBuying(null);
      }
      return;
    }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setError("Sign in to buy decks — your purchases are tied to your account.");
        return;
      }
      trackEvent("begin_checkout", { item_category: "deck", item_id: deck.id });
      const res = await fetch("/api/stripe/checkout-deck", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ deckId: deck.id }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        openCheckout(data.url as string);
        return;
      }
      setError(data.error || "Could not start checkout. Please try again.");
    } catch {
      setError("Could not start checkout. Please try again.");
    } finally {
      setBuying(null);
    }
  }

  async function claim(deck: StoreDeck) {
    setError(null);
    setClaiming(deck.id);
    const res = await claimFreeDeck(deck.id);
    if (!res.ok) setError(res.error ?? "Could not claim the deck.");
    // Re-read either way: a 409 means our idea of what they own was stale, and
    // the fix for that is the same as the success path.
    await loadEntitlements();
    setClaiming(null);
    if (res.ok) {
      setOpenDeck(null);
      // Back to account settings, which is where the deck actually gets used:
      // the oracle chooser there is the only place a deck becomes the one on
      // the home screen, and it is where the "Choose your free deck" link that
      // sends most people here lives. Leaving them in the store after the one
      // free pick is spent just shows them things they cannot take.
      router.push("/account");
    }
  }

  function openProduct(deck: StoreDeck) {
    setError(null);
    setHeroIndex(0);
    setOpenSection("about");
    setOpenDeck(deck);
  }

  const errorBox = error && (
    <div className="rounded-lg px-4 py-3 text-[13px]" role="alert"
      style={{ backgroundColor: "color-mix(in srgb, var(--oxblood-light) 12%, transparent)", border: "1px solid var(--oxblood-light)", color: "var(--foreground)" }}>
      {error}
    </div>
  );

  /* ═══════════════════════ Product page ═══════════════════════ */
  if (openDeck) {
    const registry = getOracleDeck(openDeck.id);
    const cards: OracleCard[] = registry?.cards ?? [];
    const gallery = cards.slice(0, 6);
    const hero = gallery[heroIndex] ?? gallery[0];
    // Spread three sample cards across the deck so the preview shows its range.
    const samples = cards.length >= 3
      ? [cards[0], cards[Math.floor(cards.length / 2)], cards[cards.length - 1]]
      : cards;
    const isOwned = owned.has(openDeck.id);
    const soldOut = openDeck.status === "coming-soon";
    const freeHere = ent.hasFreePick && !isOwned && !soldOut;

    return (
      <div className="mp-store flex flex-col">
        {/* Breadcrumb back, the way every product page has one */}
        <button
          onClick={() => setOpenDeck(null)}
          className="self-start -ml-2 px-2 py-2.5 text-[13px] font-medium"
          style={{ color: "var(--foreground-secondary)" }}
        >
          ← All decks
        </button>

        {/* ─── Gallery ─── */}
        <div className="rounded-xl overflow-hidden" style={{ background: "var(--background-card)", border: "1px solid var(--border-card)" }}>
          {hero && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={hero.image}
              alt={`${openDeck.name} — ${hero.animal}`}
              className="w-full"
              style={{ aspectRatio: CARD_RATIO, objectFit: "contain", maxHeight: 380, padding: 14 }}
            />
          )}
        </div>

        {gallery.length > 1 && (
          <div className="flex gap-2 mt-2.5 overflow-x-auto pb-1">
            {gallery.map((c, i) => (
              <button
                key={c.id}
                onClick={() => setHeroIndex(i)}
                aria-label={`View ${c.animal}`}
                aria-current={i === heroIndex}
                className="shrink-0 rounded-lg overflow-hidden"
                style={{
                  width: 48, height: 68, minWidth: 44,
                  border: i === heroIndex ? "2px solid var(--brass)" : "1px solid var(--border-card)",
                  padding: 0, background: "var(--background-card)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cardThumb(c.image)} onError={onCardThumbError} alt="" loading="lazy"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </button>
            ))}
          </div>
        )}

        {/* ─── Title + price block ─── */}
        <div className="mt-5">
          {/* Deliberately NOT --font-heading. Le Jour Serif is an all-caps
              titling face, so it rendered this as "THE BIRD ORACLE" while the
              same product read "The Bird Oracle" in Georgia on the tile one tap
              earlier — the product named in two typefaces and two cases. The
              store's UI font (DM Sans, see .mp-store), one size up and bold,
              is what a product title looks like. The decorative face still
              carries the page header above, where it belongs. */}
          <h2 className="text-[22px] font-bold leading-tight" style={{ color: "var(--foreground)" }}>
            {openDeck.name}
          </h2>
          <p className="text-[13px] italic mt-1" style={{ color: "var(--brass)" }}>{openDeck.tagline}</p>

          <div className="flex items-baseline gap-2.5 mt-3.5">
            <span className="text-[26px] font-bold leading-none" style={{ color: "var(--foreground)" }}>
              {freeHere ? "Free" : canSell ? priceOf(openDeck) : null}
            </span>
            {freeHere && (
              <span className="text-[14px] line-through" style={{ color: "var(--foreground-muted)" }}>
                {priceOf(openDeck)}
              </span>
            )}
            <span className="text-[12px]" style={{ color: "var(--foreground-muted)" }}>
              {freeHere ? "free with your account · yours forever" : "one-time · yours forever"}
            </span>
          </div>
          {isOwned && (
            <p className="text-[13px] font-semibold mt-2.5" style={{ color: "var(--brass)" }}>
              ✓ In your library — open it from My Decks
            </p>
          )}
          {soldOut && !isOwned && (
            <p className="text-[13px] font-semibold mt-2.5" style={{ color: "var(--foreground-muted)" }}>
              Coming soon
            </p>
          )}
        </div>

        {/* ─── Expandable detail sections ─── */}
        <div className="mt-5 rounded-xl overflow-hidden" style={{ border: "1px solid var(--border-card)" }}>
          <Section
            id="about" label="Description"
            open={openSection === "about"}
            onToggle={(id) => setOpenSection(openSection === id ? null : id)}
          >
            <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>
              {openDeck.description}
            </p>
          </Section>

          <Section
            id="inside" label={`What's inside · ${openDeck.cardCount} cards`}
            open={openSection === "inside"}
            onToggle={(id) => setOpenSection(openSection === id ? null : id)}
          >
            <div className="flex flex-col gap-3">
              {samples.map((c) => (
                <div key={c.id} className="flex gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cardThumb(c.image)} onError={onCardThumbError} alt="" loading="lazy"
                    className="rounded-md shrink-0"
                    style={{ width: 44, height: 62, objectFit: "cover", border: "1px solid var(--border-card)" }} />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold" style={{ color: "var(--foreground)" }}>
                      {c.animal} <span className="font-normal italic" style={{ color: "var(--brass)" }}>· {c.keyword}</span>
                    </p>
                    <p className="text-[12px] leading-relaxed mt-0.5 line-clamp-3" style={{ color: "var(--foreground-secondary)" }}>
                      {c.meaning}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section
            id="details" label="Details"
            open={openSection === "details"}
            onToggle={(id) => setOpenSection(openSection === id ? null : id)}
            last
          >
            <dl className="text-[13px]" style={{ color: "var(--foreground-secondary)" }}>
              <Row term="Cards" value={String(openDeck.cardCount)} />
              <Row term="Format" value="Oracle deck — read inside the Tarot tab" />
              <Row term="Purchase" value="One-time. No subscription, no expiry." />
              <Row term="Delivery" value="Unlocks instantly after payment." />
              {canSell && <Row term="Payment" value={both ? `Stripe, in your browser, or ${pay.storeName}.` : primary === "store" ? "Paid through your app store account." : "Secure checkout by Stripe."} />}
            </dl>
          </Section>
        </div>

        {/* ─── Sticky buy bar, the way a product page always ends ─── */}
        <div className={`sticky bottom-3 mt-5 ${both && !isOwned && !freeHere && !soldOut ? "p-2.5 rounded-xl" : "pt-1"}`}
          style={both && !isOwned && !freeHere && !soldOut ? { backgroundColor: "var(--background-elevated)", border: "1px solid var(--border-card)" } : undefined}>
          {/* Beside the buttons: further up the page it was out of sight on a phone. */}
          {errorBox && <div className="mb-2 rounded-lg" style={{ backgroundColor: "var(--background-elevated)" }}>{errorBox}</div>}
          {isOwned ? (
            <div className="w-full text-center px-4 py-3.5 rounded-lg text-[14px] font-semibold"
              style={{ backgroundColor: "rgba(201,169,97,0.14)", color: "var(--brass)", border: "1px solid var(--brass)" }}>
              ✓ You own this deck
            </div>
          ) : (
            <button
              onClick={() => (freeHere ? claim(openDeck) : buy(openDeck))}
              disabled={buying === openDeck.id || claiming === openDeck.id || soldOut || (!freeHere && !canSell)}
              className="w-full px-5 py-3.5 rounded-lg text-[15px] font-bold active:scale-[0.99] transition-transform disabled:opacity-60"
              style={{ backgroundColor: "var(--brass)", color: "var(--on-brass)", boxShadow: "0 6px 22px color-mix(in srgb, var(--brass) 26%, transparent)" }}
            >
              {soldOut
                ? "Coming soon"
                : claiming === openDeck.id
                  ? "Adding it to your decks…"
                  : buying === openDeck.id
                    ? "Opening checkout…"
                    : freeHere
                      ? "Choose this one — free"
                      : !canSell
                        ? pay.waiting ? "Buy now" : "Not sold in the app"
                        : ["Buy now", priceOf(openDeck)].filter(Boolean).join(" · ")}
            </button>
          )}
          {!isOwned && !freeHere && !soldOut && both && (
            <button
              onClick={() => buy(openDeck, "store")}
              disabled={buying === openDeck.id}
              className="w-full mt-2 px-5 rounded-lg text-[13px] font-semibold active:scale-[0.99] transition-transform disabled:opacity-60"
              style={{ minHeight: 44, backgroundColor: "var(--background-card)", color: "var(--foreground-secondary)", border: "1px solid var(--border-card)" }}
            >
              {["Or pay with " + pay.storeName, priceOf(openDeck, "store")].filter(Boolean).join(" · ")}
            </button>
          )}
        </div>
      </div>
    );
  }

  /* ═══════════════════════ Store grid ═══════════════════════ */
  const available = STORE_DECKS.filter((d) => !owned.has(d.id));

  return (
    <div className="mp-store flex flex-col gap-4">
      {justPurchased && (
        <div className="rounded-lg px-4 py-3 text-[13px] leading-relaxed"
          style={{ backgroundColor: "rgba(201,169,97,0.14)", border: "1px solid var(--brass)", color: "var(--foreground)" }}>
          ✓ Order complete — your new deck is in My Decks, yours forever.
        </div>
      )}
      {errorBox}

      {/* A deck you own is not for sale, so it leaves the shelf entirely — it
          already lives in My Decks. Without this the store slowly turns into a
          list of things you cannot buy. */}
      {available.length > 0 && (
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-bold" style={{ color: "var(--foreground)" }}>
            {ent.hasFreePick ? "Choose your free deck" : "All decks"}
          </h2>
          <span className="text-[12px]" style={{ color: "var(--foreground-muted)" }}>
            {available.length} {available.length === 1 ? "item" : "items"}
          </span>
        </div>
      )}

      {ent.hasFreePick && available.length > 0 && (
        <div className="rounded-lg px-4 py-3" style={{ backgroundColor: "rgba(201,169,97,0.12)", border: "1px solid var(--brass)" }}>
          <p className="text-[13px] font-semibold" style={{ color: "var(--foreground)" }}>
            One deck is on us
          </p>
          <p className="text-[12px] leading-relaxed mt-0.5" style={{ color: "var(--foreground-secondary)" }}>
            Pick any deck below and it&rsquo;s yours — no card, yours forever. You can
            buy the others whenever you like.
          </p>
        </div>
      )}

      {available.length === 0 && (
        <div className="rounded-xl px-5 py-8 text-center" style={{ border: "1px solid var(--border-card)" }}>
          <p className="text-[15px] font-bold" style={{ color: "var(--foreground)" }}>
            You own every deck
          </p>
          <p className="text-[12.5px] leading-relaxed mt-1.5 mx-auto" style={{ color: "var(--foreground-secondary)", maxWidth: 260 }}>
            All of them are in My Decks, ready to read. New decks are on the way —
            they&rsquo;ll show up here.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {available.map((deck) => {
          const soldOut = deck.status === "coming-soon";
          const free = ent.hasFreePick && !soldOut;
          return (
            /* Two sibling buttons, never nested — the tile opens the product
               page, the CTA buys. A button inside a button is invalid HTML and
               the inner one swallows the outer's clicks. */
            <div key={deck.id} className="flex flex-col rounded-xl overflow-hidden"
              style={{ backgroundColor: "var(--background-card)", border: "1px solid var(--border-card)" }}>
              <button
                onClick={() => openProduct(deck)}
                className="text-left active:scale-[0.995] transition-transform"
              >
                {/* Shown as a stack, not one card — a single flat card reads as
                    "buying this card" rather than "buying this deck". The box is
                    squarer than a card so the fan has room without clipping. */}
                <div className="relative w-full" style={{ aspectRatio: TILE_RATIO, background: "var(--background)" }}>
                  <DeckStack deckId={deck.id} fallbackImage={deck.coverImage} alt={deck.name} />
                  {free && (
                    <span className="absolute top-2 left-2 px-2 py-1 rounded text-[9.5px] font-bold uppercase tracking-[0.1em]"
                      style={{ background: "var(--brass)", color: "var(--on-brass)", zIndex: 5 }}>
                      Free pick
                    </span>
                  )}
                </div>

                <div className="px-3 pt-2.5">
                  <h3 className="text-[13.5px] font-semibold leading-snug line-clamp-2" style={{ color: "var(--foreground)" }}>
                    {deck.name}
                  </h3>
                  <p className="text-[11.5px] mt-0.5" style={{ color: "var(--foreground-muted)" }}>
                    {deck.cardCount} cards
                  </p>
                  <p className="text-[16px] font-bold mt-1.5" style={{ color: "var(--foreground)" }}>
                    {free ? (
                      <>
                        Free{" "}
                        <span className="text-[12.5px] font-normal line-through" style={{ color: "var(--foreground-muted)" }}>
                          {priceOf(deck)}
                        </span>
                      </>
                    ) : (
                      priceOf(deck)
                    )}
                  </p>
                </div>
              </button>

              <div className="px-3 pb-3 pt-2 mt-auto">
                <button
                  // Two ways to pay need more room than a tile has, so there
                  // "Buy now" opens the deck's page, where both are.
                  onClick={() => (free ? claim(deck) : both ? openProduct(deck) : buy(deck))}
                  disabled={buying === deck.id || claiming === deck.id || soldOut || (!free && !canSell)}
                  className="w-full py-2.5 rounded-lg text-[12.5px] font-bold active:scale-[0.99] transition-transform disabled:opacity-60"
                  style={{ minHeight: 44, backgroundColor: "var(--brass)", color: "var(--on-brass)" }}
                >
                  {soldOut
                    ? "Coming soon"
                    : claiming === deck.id
                      ? "Claiming…"
                      : buying === deck.id
                        ? "Opening…"
                        : free
                          ? "Get it free"
                          : !canSell && !pay.waiting
                            ? "Not sold in the app"
                            : "Buy now"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {signedIn === false && (
        <p className="text-[11.5px] text-center leading-relaxed" style={{ color: "var(--foreground-faint)" }}>
          Sign in to purchase — decks are tied to your account and sync across devices.
        </p>
      )}

      {/* Reassurance strip — the row of guarantees a checkout page always
          carries. Hidden once there is nothing left to buy, where promising
          secure checkout reads as a leftover. */}
      {available.length > 0 && (
      <ul className="flex flex-col gap-1.5 rounded-xl px-4 py-3.5 text-[11.5px]"
        style={{ border: "1px solid var(--border-card)", color: "var(--foreground-muted)" }}>
        <li>✓ {ent.hasFreePick ? "Your first deck is free — no card needed" : "One-time purchase — no subscription"}</li>
        {canSell && <li>✓ Unlocks instantly after payment</li>}
        {canSell && <li>✓ {both ? `Pay with Stripe or ${pay.storeName}` : primary === "store" ? "Paid through your app store account" : "Secure checkout by Stripe"}</li>}
      </ul>
      )}
    </div>
  );
}

/* ─── Expandable product-page section ─── */
function Section({ id, label, open, onToggle, children, last }: {
  id: string; label: string; open: boolean;
  onToggle: (id: string) => void; children: React.ReactNode; last?: boolean;
}) {
  return (
    <div style={{ borderBottom: last ? "none" : "1px solid var(--border-card)" }}>
      <button
        onClick={() => onToggle(id)}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-4 py-3.5 text-left"
      >
        <span className="text-[13.5px] font-semibold" style={{ color: "var(--foreground)" }}>{label}</span>
        <span className="text-[13px] shrink-0" style={{ color: "var(--foreground-muted)", transform: open ? "rotate(180deg)" : undefined, transition: "transform 150ms" }}>⌄</span>
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

function Row({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex gap-3 py-1.5" style={{ borderTop: "1px solid var(--border-card)" }}>
      <dt className="shrink-0" style={{ width: 86, color: "var(--foreground-muted)" }}>{term}</dt>
      <dd className="min-w-0">{value}</dd>
    </div>
  );
}
