import { test } from "node:test";
import assert from "node:assert/strict";

// A browser just enough for the tracking helpers.
const g = globalThis as unknown as Record<string, unknown>;
g.window = globalThis;
g.document = { referrer: "" };
g.location = { href: "https://mappedastrology.com/", origin: "https://mappedastrology.com", pathname: "/" };
let ua = "Mozilla/5.0";
Object.defineProperty(globalThis, "navigator", { get: () => ({ userAgent: ua }), configurable: true });
process.env.NEXT_PUBLIC_GA4_ID = "G-TEST1234";

test("page addresses keep campaign tags and drop everything else", async () => {
  const { addressForAnalytics } = await import("../src/lib/tracking");
  const out = addressForAnalytics("https://mappedastrology.com/maps?city=Austin&email=a@b.co&utm_source=tiktok&q=leo");
  assert.equal(out, "https://mappedastrology.com/maps?utm_source=tiktok");
});

test("a visit from TikTok's own browser with no referrer is counted as TikTok", async () => {
  const { addressForAnalytics, inAppBrowser } = await import("../src/lib/tracking");
  ua = "Mozilla/5.0 (iPhone) musical_ly_34.1.0 BytedanceWebview";
  assert.equal(inAppBrowser(), "tiktok");
  assert.equal(addressForAnalytics("https://mappedastrology.com/glossary", true), "https://mappedastrology.com/glossary?utm_source=tiktok&utm_medium=social");
  assert.equal(addressForAnalytics("https://mappedastrology.com/glossary", false), "https://mappedastrology.com/glossary");
  ua = "Mozilla/5.0 Instagram 300.0";
  assert.equal(inAppBrowser(), "instagram");
  ua = "Mozilla/5.0";
});

test("events never carry an email or long free text", async () => {
  const sent: unknown[][] = [];
  g.gtag = (...a: unknown[]) => { sent.push(a); };
  const { trackEvent } = await import("../src/lib/tracking");
  trackEvent("cta_click", { cta: "make_free_chart", who: "taylor@example.com", note: "I was born at 3am in Austin and my moon is in Pisces and I feel" + "x".repeat(80), n: 2 });
  assert.deepEqual(sent.at(-1), ["event", "cta_click", { cta: "make_free_chart", n: 2 }]);
});

test("app pages are marked private, public pages are not", async () => {
  const { isPublicPath } = await import("../src/lib/tracking");
  for (const p of ["/", "/blog", "/glossary/chiron", "/holidays/yule-2026", "/tarot-pull"]) assert.equal(isPublicPath(p), true, p);
  for (const p of ["/maps", "/journal", "/dolly", "/you", "/account"]) assert.equal(isPublicPath(p), false, p);
});
