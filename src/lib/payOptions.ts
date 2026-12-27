"use client";

/**
 * Which ways to pay this copy of Mapped may offer: Stripe, the phone's own
 * store, or both.
 *
 *   - The website: Stripe.
 *   - iPhone, United States App Store account: Stripe first, App Store second.
 *     Apple allows a button that opens our own checkout there (Guideline
 *     3.1.1(a)), and still wants plans and decks sold in the app as well.
 *   - iPhone, any other country: the App Store only. Stripe is never mentioned.
 *   - Android: Google Play only, until Mapped is in Google's program for links
 *     to an outside checkout (ANDROID_LINK_OUT_ENROLLED in lib/checkoutPolicy).
 *
 * `waiting` is the moment before the iPhone says which country it is in.
 * Nothing is sold in it: a price that changed under someone's thumb would be
 * worse than a short pause.
 */

import { useCheckoutAvailability } from "@/lib/checkoutAvailability";
import { storeBillingAvailable, storePlatform } from "@/lib/iap";

export interface PayOptions {
  /** A Stripe button may be shown. */
  stripe: boolean;
  /** The App Store or Google Play sells here. */
  store: boolean;
  /** Not known yet. */
  waiting: boolean;
  /** "the App Store" | "Google Play". */
  storeName: string;
}

export function usePayOptions(): PayOptions {
  const checkout = useCheckoutAvailability();
  return {
    stripe: checkout === "allowed",
    store: storeBillingAvailable(),
    waiting: checkout === "checking",
    storeName: storePlatform() === "android" ? "Google Play" : "the App Store",
  };
}

export type PayWay = "stripe" | "store";

/**
 * The ways one person may buy or change a plan, best first. A plan is changed
 * where it is billed, so nobody ends up paying in two places.
 */
export function planPayWays(
  pay: Pick<PayOptions, "stripe" | "store" | "waiting">,
  billed: { stripe: boolean; store: boolean },
): PayWay[] {
  if (pay.waiting) return [];
  const ways: PayWay[] = [];
  // On the website a store plan still shows the button: the server answers it
  // with where that plan is billed.
  if (pay.stripe && !(pay.store && billed.store)) ways.push("stripe");
  if (pay.store && !billed.stripe) ways.push("store");
  return ways;
}
