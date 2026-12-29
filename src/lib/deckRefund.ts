/**
 * Locking a deck again after its payment is refunded.
 *
 * Server only, called by the Stripe webhook. A deck counts as owned while it
 * has a row in purchased_decks, so locking it means removing that row. After
 * that the store offers the deck for sale again.
 *
 * What stays unlocked, on purpose:
 *   - a partly refunded deck: some of it is still paid for;
 *   - a deck the account also holds another way, as its free pick or from an
 *     app store;
 *   - a deck paid for twice (two tabs open at once) where only one payment was
 *     returned.
 */

import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import { stripe } from "@/lib/stripe";

const idOf = (x: string | { id: string } | null | undefined): string | null =>
  !x ? null : typeof x === "string" ? x : x.id;

function fullyRefunded(pi: Stripe.PaymentIntent): boolean {
  const charge = pi.latest_charge;
  return !!charge && typeof charge !== "string" && charge.refunded === true;
}

/**
 * Has this deck payment already been returned in full?
 *
 * Stripe repeats a failed message for days, so "they paid" can arrive after
 * the refund, and would hand the deck straight back. If Stripe can't be asked,
 * the answer is no: someone who paid must never be left without their deck.
 */
export async function deckPaymentRefunded(paymentIntentId: string): Promise<boolean> {
  try {
    return fullyRefunded(await stripe.paymentIntents.retrieve(paymentIntentId, { expand: ["latest_charge"] }));
  } catch (err) {
    console.error("[stripe] could not check a deck payment for a refund, unlocking it:", err);
    return false;
  }
}

/** Another payment for the same deck by the same account that was not returned. */
async function otherPayment(userId: string, deckId: string, refunded: string): Promise<string | null> {
  const found = await stripe.paymentIntents.search({
    query: `status:'succeeded' AND metadata['supabase_user_id']:'${userId}' AND metadata['deck_id']:'${deckId}'`,
    expand: ["data.latest_charge"],
    limit: 100,
  });
  return found.data.find((pi) => pi.id !== refunded && !fullyRefunded(pi))?.id ?? null;
}

/**
 * Handle charge.refunded. Refunds of plans, and of payments no deck is held
 * on, match no row and change nothing. Throws when a read or write fails, so
 * Stripe sends the message again.
 */
export async function lockRefundedDeck(admin: SupabaseClient, charge: Stripe.Charge): Promise<void> {
  // Sent for partial refunds too; `refunded` is true only once all of it is back.
  if (!charge.refunded) return;
  const payment = idOf(charge.payment_intent);
  if (!payment) return;

  const { data: row, error } = await admin
    .from("purchased_decks")
    .select("id, user_id, deck_id, source")
    .eq("stripe_payment_intent", payment)
    .maybeSingle();
  if (error) throw new Error(`deck read failed: ${error.message}`);
  if (!row || row.source !== "purchase") return;

  const other = await otherPayment(row.user_id, row.deck_id, payment);
  const { error: writeError } = other
    ? await admin.from("purchased_decks").update({ stripe_payment_intent: other }).eq("id", row.id)
    : await admin.from("purchased_decks").delete().eq("id", row.id).eq("stripe_payment_intent", payment);
  if (writeError) throw new Error(`deck lock failed: ${writeError.message}`);
}
