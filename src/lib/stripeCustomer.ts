/**
 * Finding what someone is really paying for in Stripe. Server only.
 *
 * A profile normally carries its Stripe customer id, but that id is written by
 * a webhook. When the webhook is late or lost, someone who has just paid looks
 * like someone who never did: checkout would sell them a second plan, and
 * deleting the account would leave the first one billing. So every route that
 * asks "do they have a plan?" asks Stripe itself, by the id on file and by the
 * account's email.
 */

import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";

/**
 * Statuses that still entitle someone to what they paid for. past_due is one:
 * Stripe spends about three weeks retrying a failed card, and the person is a
 * customer throughout.
 */
export const ENTITLED_STATUSES: ReadonlySet<Stripe.Subscription.Status> = new Set<Stripe.Subscription.Status>([
  "active", "trialing", "past_due",
]);

/** Which tier a subscription grants, read off the price it is billing. */
export function tierOfSubscription(sub: Stripe.Subscription): "mid" | "max" {
  const max = [process.env.STRIPE_PRICE_ID_MAX, process.env.STRIPE_PRICE_ID_MAX_ANNUAL].filter(Boolean);
  const mid = [process.env.STRIPE_PRICE_ID, process.env.STRIPE_PRICE_ID_ANNUAL].filter(Boolean);
  const priceId = sub.items?.data?.[0]?.price?.id;
  if (priceId && max.includes(priceId)) return "max";
  if (priceId && mid.includes(priceId)) return "mid";
  // Sold before the price ids existed. "mid", not "free", so an unrecognised
  // price can never cancel a paying customer.
  return sub.metadata?.mapped_tier === "max" ? "max" : "mid";
}

const customerIdOf = (sub: Stripe.Subscription) =>
  typeof sub.customer === "string" ? sub.customer : sub.customer.id;

export interface FoundSubscriptions {
  /** Every subscription of theirs, newest first within each customer. */
  all: Stripe.Subscription[];
  /** The ones that still entitle them to something. */
  live: Stripe.Subscription[];
  /** The live one that gives most, or null. */
  best: Stripe.Subscription | null;
  /** The customer to remember: the one behind `best`, or the one on file. */
  customerId: string | null;
}

/**
 * Everything Stripe holds for this account.
 *
 * A customer found only by email counts just for the subscriptions that were
 * sold to this account. One that names another account, or none, is left alone,
 * even with the same address on it.
 */
export async function findSubscriptions(user: {
  id: string;
  email?: string | null;
  customerId?: string | null;
}): Promise<FoundSubscriptions> {
  const customers = new Set<string>();
  if (user.customerId) customers.add(user.customerId);
  if (user.email) {
    const found = await stripe.customers.list({ email: user.email, limit: 10 });
    for (const c of found.data) customers.add(c.id);
  }

  const all: Stripe.Subscription[] = [];
  for (const customer of customers) {
    const subs = await stripe.subscriptions.list({ customer, status: "all", limit: 20 });
    for (const sub of subs.data) {
      // Checkout writes the account id on every plan it sells. An address alone
      // proves nothing: sign-up doesn't confirm it.
      if (customer !== user.customerId && sub.metadata?.supabase_user_id !== user.id) continue;
      all.push(sub);
    }
  }

  const live = all.filter((s) => ENTITLED_STATUSES.has(s.status));
  let best: Stripe.Subscription | null = null;
  for (const sub of live) {
    if (!best || (tierOfSubscription(sub) === "max" && tierOfSubscription(best) === "mid")) best = sub;
  }
  return { all, live, best, customerId: best ? customerIdOf(best) : user.customerId ?? null };
}
