/**
 * Website analytics and ad tracking.
 *
 *   Google Analytics 4   visits, pages read, where visitors came from
 *   Meta pixel           Instagram and Facebook ads
 *   TikTok pixel         TikTok ads
 *   Google Ads tag       Google ads (shares the gtag loader with GA4)
 *
 * Each one is switched on by its ID in the environment and is simply absent
 * without it, so nothing loads until Taylor's accounts exist:
 *   NEXT_PUBLIC_GA4_ID                  G-XXXXXXX
 *   NEXT_PUBLIC_META_PIXEL_ID           digits
 *   NEXT_PUBLIC_TIKTOK_PIXEL_ID         letters and digits
 *   NEXT_PUBLIC_GOOGLE_ADS_ID           AW-XXXXXXX
 *   NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL   the conversion label for a sign-up
 *
 * WHERE IT NEVER RUNS
 *   - inside the iPhone and Android apps (Apple requires a tracking prompt for
 *     ad pixels, and the apps aren't sending anyone anywhere)
 *   - on /admin pages
 *   - for anyone whose browser sends Global Privacy Control, or who turned
 *     tracking off on the privacy page (Texas and California law treat ad
 *     pixels as sharing for targeted advertising, which people can refuse).
 *     Google Analytics alone still runs for them, with ad features off.
 */

import { isInstalledApp } from "@/lib/isNativeApp";

export const IDS = {
  ga4: process.env.NEXT_PUBLIC_GA4_ID || "",
  meta: process.env.NEXT_PUBLIC_META_PIXEL_ID || "",
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || "",
  googleAds: process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || "",
  googleAdsLead: process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL || "",
};

const OPT_OUT_KEY = "mapped:ads-opt-out";
const UTM_KEY = "mapped:first-touch";

type W = Window & {
  gtag?: (...a: unknown[]) => void;
  fbq?: (...a: unknown[]) => void;
  ttq?: { track: (e: string, p?: Record<string, unknown>) => void; page: () => void };
};

export function adsOptedOut(): boolean {
  if (typeof window === "undefined") return true;
  const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  let stored = false;
  try { stored = localStorage.getItem(OPT_OUT_KEY) === "1"; } catch { /* private mode */ }
  return gpc || stored;
}

export function setAdsOptOut(out: boolean) {
  try { if (out) localStorage.setItem(OPT_OUT_KEY, "1"); else localStorage.removeItem(OPT_OUT_KEY); } catch { /* fine */ }
}

/** Whether tracking may run on this page at all. */
export function trackingAllowedHere(pathname: string): boolean {
  if (typeof window === "undefined") return false;
  if (isInstalledApp()) return false;
  if (pathname.startsWith("/admin")) return false;
  return true;
}

/**
 * Where this visitor first came from, kept for the visit so a sign-up three
 * pages later is still credited to the ad that brought them.
 */
export interface FirstTouch { source?: string; medium?: string; campaign?: string; content?: string; referrer?: string; landing?: string }

export function rememberFirstTouch() {
  if (typeof window === "undefined") return;
  try {
    if (sessionStorage.getItem(UTM_KEY)) return;
    const q = new URLSearchParams(location.search);
    const clip = (s: string | null) => (s ? s.slice(0, 80) : undefined);
    const ref = document.referrer && !document.referrer.startsWith(location.origin) ? new URL(document.referrer).hostname : undefined;
    const t: FirstTouch = {
      source: clip(q.get("utm_source")) ?? (q.get("fbclid") ? "facebook" : q.get("ttclid") ? "tiktok" : q.get("gclid") ? "google" : ref),
      medium: clip(q.get("utm_medium")) ?? (q.get("fbclid") || q.get("ttclid") || q.get("gclid") ? "paid" : ref ? "referral" : undefined),
      campaign: clip(q.get("utm_campaign")),
      content: clip(q.get("utm_content")),
      referrer: ref,
      landing: location.pathname.slice(0, 120),
    };
    sessionStorage.setItem(UTM_KEY, JSON.stringify(t));
  } catch { /* fine */ }
}

export function firstTouch(): FirstTouch {
  try { return JSON.parse(sessionStorage.getItem(UTM_KEY) || "{}"); } catch { return {}; }
}

/**
 * A visitor became a lead: they signed up for the Sunday email ("newsletter")
 * or made an account ("signup"). Counted once in each tool.
 */
export function trackLead(where: string, method: "newsletter" | "signup" = "newsletter") {
  if (typeof window === "undefined") return;
  const w = window as W;
  try {
    w.gtag?.("event", "generate_lead", { method, form_location: where });
    if (IDS.googleAds && IDS.googleAdsLead && !adsOptedOut()) w.gtag?.("event", "conversion", { send_to: `${IDS.googleAds}/${IDS.googleAdsLead}` });
    if (!adsOptedOut()) {
      const content_name = method === "signup" ? "free-chart-account" : "week-ahead-email";
      w.fbq?.("track", "Lead", { content_name });
      w.ttq?.track("SubmitForm", { content_name });
    }
  } catch { /* tracking must never break the form */ }
}

/**
 * A visitor paid: a Mapped+ or Complete plan, or a tarot deck. Sent to Google
 * Analytics only, as its standard "purchase" event, which GA counts as a key
 * event on its own. Stripe sends people back to a page with a marker in the
 * address (see the checkout routes); Tracking reads it and calls this once.
 * The amount isn't known here, so none is sent; GA still counts each purchase.
 */
export function trackPurchase(kind: "plan" | "deck", item: string, id: string) {
  if (typeof window === "undefined") return;
  const w = window as W;
  try {
    const key = `mapped:purchase-tracked:${id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    w.gtag?.("event", "purchase", {
      transaction_id: id,
      currency: "USD",
      items: [{ item_id: item.slice(0, 60), item_name: item.slice(0, 60), item_category: kind }],
    });
  } catch { /* tracking must never break the page */ }
}

/* ── Consent for visitors in Europe, the UK and Switzerland ─────────────────
 *
 * Their law needs a yes before analytics cookies are set. Google's consent
 * mode holds GA's cookies off for those countries until the visitor answers
 * the CookieNotice; everywhere else GA runs as before. The notice itself is
 * shown when the browser's time zone is in Europe, since the page can't see
 * the country; Google's own country check stays in force either way.
 */
export const CONSENT_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT",
  "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
];
const CONSENT_KEY = "mapped:analytics-consent";

export function storedConsent(): "granted" | "denied" | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch { return null; }
}

export function saveConsent(v: "granted" | "denied") {
  try { localStorage.setItem(CONSENT_KEY, v); } catch { /* private mode */ }
  try { (window as W).gtag?.("consent", "update", { analytics_storage: v }); } catch { /* fine */ }
}

/** Whether this browser looks like it's in Europe, so the notice should ask. */
export function looksEuropean(): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    return tz.startsWith("Europe/") || ["Atlantic/Reykjavik", "Atlantic/Canary", "Atlantic/Madeira", "Atlantic/Faroe"].includes(tz);
  } catch { return false; }
}
