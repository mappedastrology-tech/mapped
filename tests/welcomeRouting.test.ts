/**
 * Signed-out routing: an app never shows its own marketing website.
 *
 * The bug this pins: signing out of the Home Screen app landed on the
 * marketing page, because the only "are we an app?" check looked for the
 * Capacitor shell, and a Home Screen web app isn't one.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isInstalledApp } from "../src/lib/isNativeApp";

type G = { window?: unknown; navigator?: unknown };
const g = globalThis as unknown as G;

function withBrowser(opts: { standaloneMedia?: boolean; iosStandalone?: boolean }, fn: () => void) {
  const prevWindow = g.window;
  const prevNav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  g.window = {
    location: { protocol: "https:", hostname: "mapped-astrology.netlify.app", port: "" },
    matchMedia: (q: string) => ({ matches: q === "(display-mode: standalone)" && !!opts.standaloneMedia }),
  };
  Object.defineProperty(globalThis, "navigator", { value: { standalone: opts.iosStandalone }, configurable: true });
  try { fn(); } finally {
    g.window = prevWindow;
    if (prevNav) Object.defineProperty(globalThis, "navigator", prevNav);
  }
}

test("on the server there is no app", () => {
  assert.equal(isInstalledApp(), false);
});

test("a website tab in a browser is not the app", () => {
  withBrowser({}, () => assert.equal(isInstalledApp(), false));
});

test("opened from the Home Screen, it is the app", () => {
  withBrowser({ standaloneMedia: true }, () => assert.equal(isInstalledApp(), true));
});

test("iOS's own standalone flag counts too", () => {
  withBrowser({ iosStandalone: true }, () => assert.equal(isInstalledApp(), true));
});

// Dec 17 2026: the app (installed, or a phone) still signs out to its sign-in
// screen; a laptop browser now signs out to the website's front page, because
// /welcome is a phone screen and Taylor found it out of place on a laptop.
test("signing out: the app goes to the sign-in screen, a laptop browser to the front page", () => {
  const src = readFileSync("src/app/account/page.tsx", "utf8");
  const signOut = src.slice(src.indexOf("async function handleSignOut"), src.indexOf("const inputClass"));
  assert.match(signOut, /router\.replace\(signedOutLanding\(\)\)/);
  assert.doesNotMatch(signOut, /router\.(push|replace)\("\/"\)/);
  const landing = readFileSync("src/lib/signedOutLanding.ts", "utf8");
  assert.match(landing, /isInstalledApp\(\)\) return "\/welcome"/);
});

test("the app's signed-out routes never send people to the marketing page", () => {
  // "/" is two pages now (app/page.tsx): the app build renders the app's own
  // front door, and on the website the installed app is still sent to
  // /welcome before anything else. The front door keeps the phone rule: a
  // signed-out phone or installed app ends at /welcome, not at the website.
  const root = readFileSync("src/app/page.tsx", "utf8");
  assert.match(root, /if \(process\.env\.APP_BUILD === "1"\) return <AppFrontDoor \/>/);
  const door = readFileSync("src/components/home/AppFrontDoor.tsx", "utf8");
  assert.match(door, /isInstalledApp\(\) \|\| onAPhone\(\)\) \{?\s*(\/\/[^\n]*\n\s*)*/);
  assert.match(door, /router\.replace\("\/welcome"\)/);
  const redirect = readFileSync("src/components/home/HomeRedirect.tsx", "utf8");
  assert.match(redirect, /if \(isInstalledApp\(\)\) \{ router\.replace\("\/welcome"\)/);
  // The tabs gate: the app goes to /welcome; the website now goes to /welcome
  // too, carrying the page that was asked for (lib/returnPath) — it used to go
  // to "/", which from the landing page made every app link look dead.
  const tabs = readFileSync("src/app/(tabs)/layout.tsx", "utf8");
  assert.match(tabs, /router\.replace\(isInstalledApp\(\) \? "\/welcome" : signedOutHref\(pathname\)\)/);
  assert.doesNotMatch(tabs, /router\.replace\([^)]*"\/"\)/);
});

test("the website's homepage is the marketing page, and phones see it until launch", () => {
  // Taylor, Dec 14 2026: the website goes live to advertise before the app,
  // so "/" is a marketing page every visitor can read, phone or laptop.
  // After launch a signed-out phone goes to /welcome to start a chart again.
  const root = readFileSync("src/app/page.tsx", "utf8");
  assert.match(root, /<MarketingHome launched=\{launched\} \/>/);
  const redirect = readFileSync("src/components/home/HomeRedirect.tsx", "utf8");
  assert.match(redirect, /else if \(launched && onAPhone\(\)\)/);
  assert.match(redirect, /max-width: 1023px/);
});
