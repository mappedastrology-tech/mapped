"use client";

/**
 * Loads the website's analytics and ad pixels (see lib/tracking for what,
 * when and when never). Mounted once in the root layout; renders nothing.
 *
 * Page views: GA4 and the pixels count the first load themselves; client-side
 * navigation after that is counted here on every path change.
 */

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { CONSENT_REGIONS, IDS, addressForAnalytics, adsOptedOut, firstTouch, inAppBrowser, isPublicPath, rememberFirstTouch, storedConsent, trackEvent, trackPurchase, trackingAllowedHere } from "@/lib/tracking";

type W = Window & {
  dataLayer?: unknown[];
  gtag?: (...a: unknown[]) => void;
  fbq?: (...a: unknown[]) => void;
  ttq?: { page: () => void };
};

/** IDs come from our own environment, but check them before they go into script text. */
const SAFE_ID = /^[A-Za-z0-9-]{4,40}$/;

function addScript(src: string) {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function loadGtag(w: W, ads: boolean) {
  if (!IDS.ga4 && !(ads && IDS.googleAds)) return;
  if ((IDS.ga4 && !SAFE_ID.test(IDS.ga4)) || (IDS.googleAds && !SAFE_ID.test(IDS.googleAds))) return;
  w.dataLayer = w.dataLayer || [];
  // gtag.js reads the arguments object itself, so this must stay a plain function.
  // eslint-disable-next-line prefer-rest-params
  w.gtag = function gtag() { (w.dataLayer as unknown[]).push(arguments); };
  w.gtag("js", new Date());
  // Europe, the UK and Switzerland: no analytics or ad cookies until the visitor says yes (CookieNotice).
  w.gtag("consent", "default", {
    analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
    region: CONSENT_REGIONS, wait_for_update: 500,
  });
  const said = storedConsent();
  if (said) w.gtag("consent", "update", { analytics_storage: said });
  // Analytics only: Taylor isn't running ads, so Google's ad features stay off (Dec 17).
  if (IDS.ga4) {
    const app = inAppBrowser();
    if (app) w.gtag("set", "user_properties", { in_app_browser: app });
    w.gtag("config", IDS.ga4, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: addressForAnalytics(location.href, true),
      ...(isPublicPath(location.pathname) ? {} : { page_title: "Mapped app" }),
    });
  }
  if (ads && IDS.googleAds) w.gtag("config", IDS.googleAds);
  addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(IDS.ga4 || IDS.googleAds)}`);
}

function addInline(code: string) {
  const s = document.createElement("script");
  s.text = code;
  document.head.appendChild(s);
}

/** Meta's standard pixel base code, as Meta publishes it. */
function loadMeta(w: W) {
  if (!IDS.meta || !SAFE_ID.test(IDS.meta) || w.fbq) return;
  addInline(`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${IDS.meta}');fbq('track','PageView');`);
}

/** TikTok's standard pixel base code, as TikTok publishes it. */
function loadTikTok(w: W) {
  if (!IDS.tiktok || !SAFE_ID.test(IDS.tiktok) || w.ttq) return;
  addInline(`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=d.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=d.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};ttq.load('${IDS.tiktok}');ttq.page();}(window,document,'ttq');`);
}

/**
 * Stripe sends a buyer back with a marker in the address: ?upgraded=true&plan=…
 * after a plan, ?deck_purchased=<deck> after a deck. Count it once as a purchase.
 */
function countPurchaseFromReturn() {
  try {
    const q = new URLSearchParams(location.search);
    const day = new Date().toISOString().slice(0, 10);
    if (q.get("upgraded") === "true") {
      const plan = (q.get("plan") || "plan").replace(/[^a-z]/g, "");
      const interval = (q.get("interval") || "").replace(/[^a-z]/g, "");
      const item = interval ? `${plan}-${interval}` : plan;
      trackPurchase("plan", item, `plan-${item}-${day}`);
    }
    const deck = q.get("deck_purchased");
    if (deck) {
      const d = deck.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60);
      trackPurchase("deck", d, `deck-${d}-${day}`);
    }
  } catch { /* never break the page */ }
}

/**
 * Events read off the page address, so the pages themselves need no tracking
 * code: a post or glossary word read, and the first step of sign-up.
 */
const POST = /^\/(blog|glossary|holidays|astrology)\/([a-z0-9-]{1,80})$/;
const POST_KIND: Record<string, string> = { blog: "weekly", glossary: "glossary", holidays: "holiday", astrology: "lesson" };

function countPageEvents(pathname: string) {
  const m = POST.exec(pathname);
  if (m) trackEvent("read_post", { content_type: POST_KIND[m[1]], item_id: m[2] });
  if (pathname.startsWith("/onboarding")) {
    try {
      if (!sessionStorage.getItem("mapped:signup-start")) {
        sessionStorage.setItem("mapped:signup-start", "1");
        trackEvent("sign_up_start", { source: firstTouch().source });
      }
    } catch { /* fine */ }
  }
}

/**
 * The website's main buttons, counted wherever they sit: Make your free chart,
 * Sign in and Mapped Weekly. Only the button and the page section are sent.
 */
const CTA: [RegExp, string][] = [[/^\/onboarding/, "make_free_chart"], [/^\/welcome\?mode=signin/, "sign_in"], [/^\/newsletter/, "mapped_weekly"], [/^\/(birth-chart|humandesign|lifepath|zodiac|chinese-zodiac|compatibility-chart|composite-chart|vedic-birth-chart|solar-return|transit-chart|astrocartography|numerology-chart|birth-moon-phase|find-birth-time)$/, "calculator"]];

function onClick(e: MouseEvent) {
  try {
    const el = (e.target as Element | null)?.closest?.("a[href],[data-track]") as HTMLElement | null;
    if (!el || !isPublicPath(location.pathname)) return;
    const named = el.getAttribute("data-track");
    let cta = named || "";
    if (!cta && el instanceof HTMLAnchorElement) {
      const u = new URL(el.href, location.href);
      if (u.origin !== location.origin) return;
      cta = CTA.find(([re]) => re.test(u.pathname + u.search))?.[1] || "";
    }
    if (cta) trackEvent("cta_click", { cta, page: location.pathname.split("/")[1] || "home" });
  } catch { /* never break a click */ }
}

export default function Tracking() {
  const pathname = usePathname() || "/";
  const started = useRef(false);
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (!trackingAllowedHere(pathname)) return;
    const w = window as unknown as W;
    if (!started.current) {
      started.current = true;
      rememberFirstTouch();
      const ads = !adsOptedOut();
      loadGtag(w, ads);
      if (ads) { loadMeta(w); loadTikTok(w); }
      lastPath.current = pathname;
      countPurchaseFromReturn();
      countPageEvents(pathname);
      document.addEventListener("click", onClick, true);
      return;
    }
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    try {
      if (IDS.ga4) w.gtag?.("event", "page_view", { page_location: addressForAnalytics(location.href), ...(isPublicPath(pathname) ? {} : { page_title: "Mapped app" }) });
      if (!adsOptedOut()) { w.fbq?.("track", "PageView"); w.ttq?.page(); }
    } catch { /* never break navigation */ }
    countPageEvents(pathname);
  }, [pathname]);

  return null;
}
