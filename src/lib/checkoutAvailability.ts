"use client";

/**
 * Asks the phone which App Store storefront it belongs to, and turns that into
 * a yes or no for showing Stripe buttons. The rule itself is in
 * lib/checkoutPolicy, with the store guidelines it rests on.
 *
 * iOS: a small native plugin, "Storefront", registered in
 * ios/App/App/SceneDelegate.swift, returns StoreKit's Storefront.current
 * country code. Android has no such plugin yet, and does not need one while
 * Mapped is outside Google's link-out program (Android is blocked either way).
 *
 * The answer is cached for the session and re-checked whenever the app comes
 * back to the foreground, because someone can switch their Apple account's
 * country in Settings without restarting the app.
 */

import { useEffect, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { isNativeApp } from "@/lib/isNativeApp";
import {
  decideCheckout,
  type AppPlatform,
  type CheckoutAvailability,
} from "@/lib/checkoutPolicy";

interface StorefrontPlugin {
  getCountry(): Promise<{ countryCode?: string | null }>;
}

const Storefront = registerPlugin<StorefrontPlugin>("Storefront");

/** StoreKit answers from a local cache almost always; this only catches a hang. */
const LOOKUP_TIMEOUT_MS = 4000;

let cached: Exclude<CheckoutAvailability, "checking"> | null = null;
let inflight: Promise<Exclude<CheckoutAvailability, "checking">> | null = null;
const listeners = new Set<(a: CheckoutAvailability) => void>();

function currentPlatform(): AppPlatform {
  if (!isNativeApp()) return "web";
  const p = Capacitor.getPlatform();
  return p === "ios" || p === "android" ? p : "unknown";
}

async function lookupStoreCountry(platform: AppPlatform): Promise<string | null> {
  if (platform !== "ios") return null;
  try {
    const result = await Promise.race([
      Storefront.getCountry(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), LOOKUP_TIMEOUT_MS)),
    ]);
    return result?.countryCode ?? null;
  } catch {
    // "not implemented" on a build that predates the plugin, or StoreKit
    // refused. Unknown, and unknown means no.
    return null;
  }
}

/** Resolve the answer, asking the phone at most once at a time. */
export function resolveCheckoutAvailability(): Promise<Exclude<CheckoutAvailability, "checking">> {
  if (cached) return Promise.resolve(cached);
  if (inflight) return inflight;
  const platform = currentPlatform();
  inflight = lookupStoreCountry(platform)
    .then((storeCountry) => decideCheckout({ platform, storeCountry }))
    .then((answer) => {
      cached = answer;
      inflight = null;
      listeners.forEach((fn) => fn(answer));
      return answer;
    });
  return inflight;
}

/**
 * The last known answer, synchronously. "checking" until the first lookup
 * lands. On the web this is "allowed" straight away.
 */
export function checkoutAvailabilityNow(): CheckoutAvailability {
  if (cached) return cached;
  if (typeof window !== "undefined" && !isNativeApp()) return "allowed";
  return "checking";
}

let resumeHooked = false;
function hookResume() {
  if (resumeHooked || typeof document === "undefined") return;
  resumeHooked = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !isNativeApp()) return;
    cached = null;
    void resolveCheckoutAvailability();
  });
}

/**
 * For components: "allowed" shows buy buttons, "blocked" shows the
 * unavailable line, "checking" shows neither (a brief moment on launch).
 */
export function useCheckoutAvailability(): CheckoutAvailability {
  const [state, setState] = useState<CheckoutAvailability>(() => checkoutAvailabilityNow());
  useEffect(() => {
    hookResume();
    listeners.add(setState);
    let alive = true;
    void resolveCheckoutAvailability().then((a) => { if (alive) setState(a); });
    return () => { alive = false; listeners.delete(setState); };
  }, []);
  return state;
}
