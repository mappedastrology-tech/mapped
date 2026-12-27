/**
 * May this copy of Mapped show a button that sends someone to Stripe?
 *
 * Where the answer is yes, Stripe is offered first, with the App Store beside
 * it on the iPhone (lib/payOptions). Where it is no, the apps sell through the
 * App Store and Google Play only (lib/iap.ts) and never mention Stripe.
 *
 * Pure, with no React and no Capacitor import, so the rule can be tested on
 * its own (tests/checkoutPolicy.test.ts). The plumbing that asks the phone for
 * its store country lives in lib/checkoutAvailability.
 *
 * The rules, as checked on 18 November 2026:
 *
 * APPLE. App Review Guidelines 3.1.1(a) (last updated 16 October 2026): the
 * prohibition on "buttons, external links, or other calls to action that
 * direct customers to purchasing mechanisms other than in-app purchase" does
 * not apply on the United States storefront, and no entitlement is needed
 * there. Every other storefront is IAP only, unless the app holds a separate
 * StoreKit External Purchase Link Entitlement for that storefront — Mapped
 * holds none. The same guidelines still ask for the plan to be sold as in-app
 * purchase too, so the US app never drops the App Store button. What matters is the App Store account's storefront, not where
 * the phone physically is: an American on holiday in Mexico is still on the
 * US storefront, and a Canadian in Texas is not.
 *
 * GOOGLE. Play's Payments policy, section 4: "apps may not lead users to a
 * payment method other than Google Play's billing system." Sections 8 and 9
 * allow it in eligible countries, the US included, only "provided they enroll
 * in the applicable program" — and enrolled apps report each transaction and
 * pay Play a service fee (10% on auto-renewing subscriptions from 1 October
 * 2026). Mapped is not enrolled, so the Android app shows no Stripe button
 * anywhere. Turning it on is a business decision plus Play Console work, not a
 * code switch alone; see ANDROID_LINK_OUT_ENROLLED.
 *
 * Whenever the answer is unknown — the storefront lookup failed, timed out, or
 * this is an older app build without the native piece — the answer is no. A
 * missing buy button costs a sale; a buy button in the wrong storefront costs
 * the app's place in the store.
 */

export type CheckoutAvailability = "checking" | "allowed" | "blocked";

export type AppPlatform = "web" | "ios" | "android" | "unknown";

/**
 * Apple storefronts where linking out to our own checkout is allowed.
 * StoreKit reports storefronts as ISO 3166-1 alpha-3 codes ("USA").
 */
export const IOS_LINK_OUT_STOREFRONTS: ReadonlySet<string> = new Set(["USA"]);

/**
 * Has Mapped enrolled in Google Play's program for linking out of the app?
 *
 * Leave this false until it has. Flipping it is not enough by itself: the
 * program has its own requirements (Play Console enrollment, transaction
 * reporting, Play's in-app notice before someone leaves the app), and the
 * Android app also needs a way to read the Play billing country, which it
 * does not have yet. Until both exist, Android never links out.
 */
export const ANDROID_LINK_OUT_ENROLLED = false;

/** Play billing countries (ISO 3166-1 alpha-2) where linking out would be allowed once enrolled. */
export const ANDROID_LINK_OUT_COUNTRIES: ReadonlySet<string> = new Set(["US"]);

export interface CheckoutContext {
  platform: AppPlatform;
  /** The store country as the platform reports it, or null when unknown. */
  storeCountry: string | null;
}

export function decideCheckout({ platform, storeCountry }: CheckoutContext): Exclude<CheckoutAvailability, "checking"> {
  // A browser is not an app store. The website sells to everyone.
  if (platform === "web") return "allowed";

  const country = storeCountry?.trim().toUpperCase() || null;
  if (!country) return "blocked";

  if (platform === "ios") {
    return IOS_LINK_OUT_STOREFRONTS.has(country) ? "allowed" : "blocked";
  }

  if (platform === "android") {
    if (!ANDROID_LINK_OUT_ENROLLED) return "blocked";
    return ANDROID_LINK_OUT_COUNTRIES.has(country) ? "allowed" : "blocked";
  }

  // Native, but we could not tell which store it came from.
  return "blocked";
}

/**
 * What to say where a buy button would have been.
 *
 * Deliberately does not mention the website, a price elsewhere, or any other
 * way to pay. Outside the US storefront Apple forbids pointing people to
 * another way to buy, and that includes words, not just links.
 */
export const CHECKOUT_UNAVAILABLE_MESSAGE =
  "Plans can't be bought in the app here yet.";
