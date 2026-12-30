/**
 * POST /api/stripe/webhook — Handle Stripe webhook events.
 *
 * Events handled:
 *   - checkout.session.completed → set tier = "mid", save Stripe IDs
 *   - customer.subscription.updated → sync tier based on subscription status
 *   - customer.subscription.deleted → set tier = "free"
 *   - charge.refunded → lock a deck again once its payment is fully returned
 *
 * IMPORTANT: This route reads the raw request body for signature verification.
 */

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { ENTITLED_STATUSES, tierOfSubscription } from "@/lib/stripeCustomer";
import { deckPaymentRefunded, lockRefundedDeck } from "@/lib/deckRefund";
import { readStoreTier, stripeTierWithStore } from "@/lib/storeEntitlements";

/**
 * Supabase returns a failed write instead of throwing it, so a write that did
 * not happen still answered Stripe "received" and was never tried again:
 * someone could pay and stay on the free plan. Throwing gives Stripe a 500, and
 * Stripe sends the event again.
 */
async function saved(write: PromiseLike<{ error: { message: string } | null }>): Promise<void> {
  const { error } = await write;
  if (error) throw new Error(`profile/deck write failed: ${error.message}`);
}

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

/**
 * Extract a string customer ID from a Stripe customer field
 * (can be string | Customer | DeletedCustomer).
 */
/**
 * Accepts null because an Invoice's customer can be null, unlike a
 * Subscription's. Returns "" rather than null so every call site's existing
 * truthiness check keeps working.
 */
function getCustomerId(
  customer: string | Stripe.Customer | Stripe.DeletedCustomer | null | undefined,
): string {
  if (!customer) return "";
  return typeof customer === "string" ? customer : customer.id;
}

/**
 * Which subscription statuses still entitle someone to what they paid for.
 *
 * `past_due` is the important one, and it used to be missing. When a renewal
 * payment fails, Stripe sets the subscription to past_due and then spends
 * about three weeks retrying the card — that is what dunning IS. The
 * subscriber is still a customer the whole time, and most failures are a
 * card that expired or a bank that declined once.
 *
 * Treating anything outside active/trialing as "free" therefore cut off
 * paying customers the instant a card blipped: Dolly gone, the map gone,
 * everything gone, with no explanation anywhere, while Stripe was still
 * trying to charge them. A person who opens the app to find they have been
 * silently demoted does not go and fix their card; they conclude the app took
 * their money and broke, and they leave. Involuntary churn like that is a
 * large share of consumer subscription churn, and it is the cheapest kind to
 * prevent.
 *
 * `unpaid` is NOT here: Stripe sets it once retries are exhausted and it has
 * given up, which is a genuine end of the relationship.
 */
function isEntitled(status: Stripe.Subscription.Status): boolean {
  return ENTITLED_STATUSES.has(status);
}

/**
 * What the subscriber is actually paying, for the account screen.
 *
 * Read off the price rather than the mapped_interval metadata we stamp at
 * checkout: a plan changed later in the billing portal updates the price and
 * leaves that metadata behind, so metadata would drift into quoting a figure
 * nobody is being charged.
 */
function billingShape(sub: Stripe.Subscription): {
  subscription_interval: "month" | "year" | null;
  subscription_period_end: string | null;
  subscription_cancel_at_period_end: boolean;
} {
  const item = sub.items?.data?.[0];
  const raw = item?.price?.recurring?.interval;
  return {
    subscription_interval: raw === "year" ? "year" : raw === "month" ? "month" : null,
    subscription_period_end:
      typeof item?.current_period_end === "number"
        ? new Date(item.current_period_end * 1000).toISOString()
        : null,
    /**
     * Cancelled, but not over yet.
     *
     * The portal's Cancel does not delete the subscription — it flips this and
     * leaves the status "active" for the rest of the paid period. Without it,
     * "active plus a future period end" is indistinguishable from a renewal,
     * and account settings promised one to somebody who had just cancelled.
     */
    subscription_cancel_at_period_end: sub.cancel_at_period_end === true,
  };
}

export async function POST(request: Request) {
  try {
    // Read raw body for signature verification
    const body = await request.text();
    const sig = request.headers.get("stripe-signature");

    if (!sig) {
      return NextResponse.json({ error: "Missing stripe-signature header" }, { status: 400 });
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
    } catch (err) {
      console.error("Webhook signature verification failed:", err);
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    // Admin client for writing to profiles
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.supabase_user_id;

        // ── One-time DECK purchase (store) ──────────────────────────────
        // mode=payment sessions with a deck_id are deck-store orders. They
        // must NOT fall through to the subscription branch below (which
        // would wrongly set tier="mid" for a $4.99 deck).
        const deckId = session.metadata?.deck_id;
        if (session.mode === "payment" && deckId) {
          const paymentIntent =
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.payment_intent?.id ?? null;
          // A repeat of this message can come after the refund.
          if (paymentIntent && (await deckPaymentRefunded(paymentIntent))) break;
          if (userId) {
            await saved(supabaseAdmin.from("purchased_decks").upsert(
              {
                user_id: userId,
                deck_id: deckId,
                stripe_session_id: session.id,
                stripe_payment_intent: paymentIntent,
                amount_cents: session.amount_total ?? null,
                currency: session.currency ?? "usd",
              },
              { onConflict: "user_id,deck_id" },
            ));
            // Remember the Stripe customer for future purchases.
            if (session.customer) {
              await saved(supabaseAdmin
                .from("profiles")
                .update({
                  stripe_customer_id: getCustomerId(
                    session.customer as string | Stripe.Customer | Stripe.DeletedCustomer,
                  ),
                })
                .eq("id", userId)
                .is("stripe_customer_id", null));
            }
          }
          break;
        }

        const subscriptionId = typeof session.subscription === "string"
          ? session.subscription
          : session.subscription?.id;
        if (!subscriptionId) break;

        /**
         * Ask Stripe for the subscription as it is now, not as it was sold.
         *
         * Stripe retries a failed message for days. One about a plan that has
         * since been cancelled used to switch that plan back on, over whatever
         * the person had bought meanwhile. This also records at once whether
         * they pay by the month or the year; the account screen used to quote
         * the monthly price to a yearly customer until a later message came.
         */
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const buyer = userId ?? subscription.metadata?.supabase_user_id;
        if (!buyer || !isEntitled(subscription.status)) break;

        await saved(supabaseAdmin
          .from("profiles")
          .update({
            tier: stripeTierWithStore(tierOfSubscription(subscription), await readStoreTier(supabaseAdmin, buyer)),
            stripe_customer_id: getCustomerId(subscription.customer),
            stripe_subscription_id: subscription.id,
            subscription_status: subscription.status,
            ...billingShape(subscription),
          })
          .eq("id", buyer));

        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const metadataUserId = subscription.metadata?.supabase_user_id;

        // Resolve the profile and, crucially, which subscription it holds.
        const { data: profile } = metadataUserId
          ? await supabaseAdmin
              .from("profiles")
              .select("id, stripe_subscription_id")
              .eq("id", metadataUserId)
              .single()
          : await supabaseAdmin
              .from("profiles")
              .select("id, stripe_subscription_id")
              .eq("stripe_customer_id", getCustomerId(subscription.customer))
              .single();

        if (!profile) break;

        /**
         * Only apply an update for the subscription actually on file.
         *
         * Stripe retries a failed webhook for days, and the retry carries the
         * payload as it was, not as things now are. Cancel, have this handler
         * throw once, let `deleted` land and null `stripe_subscription_id`,
         * and the retry then arrived still saying "active" and wrote the paid
         * tier back. Nothing ever undid it: /api/stripe/sync treats a profile
         * with no subscription id and no live Stripe subscription as "not
         * ours to touch", so the resurrected tier was free forever, burning
         * real model spend against the paid ceiling.
         *
         * Comparing ids closes that, and the reversed case too — a stale event
         * for an old subscription cannot overwrite a newer one. An `updated`
         * that genuinely arrives before checkout.session.completed is skipped
         * here, which is harmless: that handler sets the tier itself.
         */
        if (profile.stripe_subscription_id !== subscription.id) break;

        await saved(supabaseAdmin
          .from("profiles")
          .update({
            // A lapsed web plan falls back to an active App Store / Play plan.
            tier: stripeTierWithStore(
              isEntitled(subscription.status) ? tierOfSubscription(subscription) : "free",
              await readStoreTier(supabaseAdmin, profile.id),
            ),
            subscription_status: subscription.status,
            ...billingShape(subscription),
          })
          .eq("id", profile.id));

        break;
      }

      /**
       * A renewal failed. Stripe will keep retrying for about three weeks.
       *
       * Neither of these was handled at all, so the app had no idea a payment
       * had failed or later succeeded — subscription_status was written to
       * the profile and read nowhere. Recording it is what lets the account
       * screen say "your card needs attention" instead of the subscriber
       * finding out by things quietly not working.
       */
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = getCustomerId(invoice.customer);
        if (customerId) {
          await saved(supabaseAdmin
            .from("profiles")
            .update({ subscription_status: "past_due" })
            .eq("stripe_customer_id", customerId)
            // Only a plan they have. A card declined while buying one again
            // told someone on Free that their last payment failed and
            // everything still works.
            .not("stripe_subscription_id", "is", null));
          console.info(`[stripe] payment failed for customer ${customerId} — in dunning, access kept`);
        }
        break;
      }

      /**
       * A retry succeeded, or a normal renewal went through. Clears the
       * warning without waiting for a subscription.updated to arrive.
       */
      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = getCustomerId(invoice.customer);
        if (customerId) {
          await saved(supabaseAdmin
            .from("profiles")
            .update({ subscription_status: "active" })
            .eq("stripe_customer_id", customerId)
            .not("stripe_subscription_id", "is", null));
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        // The plan on file, and nothing else. Someone who cancelled and came
        // back was dropped to Free by a late message about the old plan, while
        // paying for the new one.
        const { data: holder, error: holderError } = await supabaseAdmin
          .from("profiles")
          .select("id")
          .eq("stripe_subscription_id", subscription.id)
          .maybeSingle();
        if (holderError) throw new Error(`profile read failed: ${holderError.message}`);
        if (!holder) break;
        await saved(supabaseAdmin
          .from("profiles")
          .update({
            // A lapsed web plan falls back to an active App Store / Play plan.
            tier: stripeTierWithStore("free", await readStoreTier(supabaseAdmin, holder.id)),
            subscription_status: "canceled",
            stripe_subscription_id: null,
            subscription_interval: null,
            subscription_period_end: null,
            subscription_cancel_at_period_end: false,
          })
          .eq("id", holder.id));
        break;
      }

      case "charge.refunded":
        await lockRefundedDeck(supabaseAdmin, event.data.object as Stripe.Charge);
        break;

      default:
        // Unhandled event type — acknowledge receipt
        break;
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook handler error:", err);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}
