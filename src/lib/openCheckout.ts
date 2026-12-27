"use client";

/**
 * Sending someone to Stripe, in a way the App Store allows.
 *
 * Apple's Guideline 3.1.1 says that to unlock features in your app you must
 * use in-app purchase, and that apps "may not use their own mechanisms to
 * unlock content or functionality". Since May 2025 there is one carve-out:
 *
 *   "In all other storefronts, except for the United States storefront,
 *    where this prohibition does not apply, apps and their metadata may not
 *    include buttons, external links, or other calls to action that direct
 *    customers to purchasing mechanisms other than in-app purchase."
 *
 * So on the US storefront you may LINK OUT to your own checkout, with no
 * entitlement and (currently) no commission. Everywhere else, IAP or nothing.
 *
 * The distinction that matters here is between linking out and taking the
 * payment inside the app, which is the most common reason a subscription app
 * is rejected under 3.1.1. In the apps the address goes to the phone's own
 * browser: the person pays in Safari or Chrome and comes back, and the plan
 * refreshes when the app resumes (see TierProvider). On the web it is a plain
 * redirect, which is what a browser should do.
 *
 * This does NOT make the app compliant outside the United States. There the
 * apps sell through the App Store and Google Play only (lib/iap.ts,
 * STORE-PURCHASES.md), and lib/payOptions never offers Stripe. It is also how
 * a store's own subscriptions page is opened.
 */

import { isNativeApp } from "@/lib/isNativeApp";
import { checkoutAvailabilityNow } from "@/lib/checkoutAvailability";

/** Stripe's hosted checkout and billing portal, as opposed to a store's own page. */
function isStripeUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return host === "stripe.com" || host.endsWith(".stripe.com");
  } catch {
    return false;
  }
}

/** Set when the app hands someone to Stripe, so the next return is checked at once. */
let leftForStripe = false;

/** True once after a trip to Stripe: TierProvider then skips its once-a-minute limit. */
export function takeLeftForStripe(): boolean {
  const was = leftForStripe;
  leftForStripe = false;
  return was;
}

/**
 * Open a Stripe Checkout or Billing Portal URL.
 *
 * Returns false when there was nowhere to go, or when this phone may not be
 * sent to Stripe.
 */
export function openCheckout(url: string): boolean {
  if (!url) return false;

  if (!isNativeApp()) {
    window.location.href = url;
    return true;
  }

  // Backstop for the safety net in lib/checkoutAvailability: inside the app,
  // never leave for Stripe unless the storefront check has said yes. The
  // screens hide those buttons first; this only matters if one is missed. A
  // store's own subscriptions page is not Stripe and is never blocked.
  if (isStripeUrl(url) && checkoutAvailabilityNow() !== "allowed") return false;

  if (isStripeUrl(url)) leftForStripe = true;

  // Going to another site's address never loads it inside the app: Capacitor
  // cancels the move and hands the address to the phone's browser, because
  // no outside host is in server.allowNavigation (tests/payments.test.ts holds
  // the config to that). A new window did the same, except that an iPhone
  // blocks one opened more than about a second after the tap, and Stripe often
  // takes longer than that to answer: the button did nothing.
  window.location.assign(url);
  return true;
}
