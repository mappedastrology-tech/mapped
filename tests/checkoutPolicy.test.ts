import test from "node:test";
import assert from "node:assert/strict";

import { decideCheckout, ANDROID_LINK_OUT_ENROLLED, CHECKOUT_UNAVAILABLE_MESSAGE } from "../src/lib/checkoutPolicy";

/**
 * Who may see a Stripe button. The web sells to everyone; the iOS app only on
 * the US App Store storefront; the Android app nowhere until Mapped enrolls in
 * Google's link-out program. Unknown always means no.
 */

test("the website always sells", () => {
  assert.equal(decideCheckout({ platform: "web", storeCountry: null }), "allowed");
  assert.equal(decideCheckout({ platform: "web", storeCountry: "CAN" }), "allowed");
});

test("iOS sells on the US storefront only", () => {
  assert.equal(decideCheckout({ platform: "ios", storeCountry: "USA" }), "allowed");
  assert.equal(decideCheckout({ platform: "ios", storeCountry: "usa" }), "allowed");
  for (const other of ["CAN", "GBR", "MEX", "DEU", "JPN", "AUS", "US"]) {
    assert.equal(decideCheckout({ platform: "ios", storeCountry: other }), "blocked", other);
  }
});

test("iOS with no storefront answer does not sell", () => {
  assert.equal(decideCheckout({ platform: "ios", storeCountry: null }), "blocked");
  assert.equal(decideCheckout({ platform: "ios", storeCountry: "" }), "blocked");
});

test("Android does not sell while Mapped is outside Google's program", () => {
  assert.equal(ANDROID_LINK_OUT_ENROLLED, false);
  assert.equal(decideCheckout({ platform: "android", storeCountry: "US" }), "blocked");
  assert.equal(decideCheckout({ platform: "android", storeCountry: null }), "blocked");
});

test("a native app of unknown platform does not sell", () => {
  assert.equal(decideCheckout({ platform: "unknown", storeCountry: "USA" }), "blocked");
});

test("the unavailable line points nowhere else to pay", () => {
  // Outside the US storefront Apple forbids steering in words as well as links.
  assert.doesNotMatch(CHECKOUT_UNAVAILABLE_MESSAGE, /web|site|\.com|online|browser|stripe|\$/i);
});
