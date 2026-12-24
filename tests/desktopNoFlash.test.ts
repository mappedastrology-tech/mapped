import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Comments stripped, so an old explanation that quotes code can't pass for it.
function source(path: string): string {
  return readFileSync(join(process.cwd(), path), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

// Dec 17 2026: signed in on a laptop, pages flashed other pages first — the
// marketing homepage, the tabs spinner, Today's spinner, the phone frame.

test("homepage: a stored session hides the marketing page before the first paint", () => {
  const page = source("src/app/page.tsx");
  assert.match(page, /sb-\.\+-auth-token/);
  assert.match(page, /classList\.add\("mh-signed-in"\)/);
  assert.ok(page.indexOf("SIGNED_IN_MARK") < page.indexOf("<MarketingHome"), "the mark must run before the page is drawn");
  const css = readFileSync(join(process.cwd(), "src/components/home/home.css"), "utf8");
  assert.match(css, /html\.mh-signed-in \.mh-page\{visibility:hidden;animation:mh-reveal 0s 4s forwards\}/);
});

test("homepage: a signed-in visitor goes straight to Today, and anyone staying gets the page back", () => {
  const redirect = source("src/components/home/HomeRedirect.tsx");
  assert.doesNotMatch(redirect, /from\("profiles"\)/, "no profile round trip while the page waits");
  assert.match(redirect, /router\.replace\("\/home"\)/);
  assert.match(redirect, /classList\.remove\("mh-signed-in"\)/);
});

test("tabs layout: a check that already passed in this tab skips the spinner", () => {
  const layout = source("src/app/(tabs)/layout.tsx");
  assert.match(layout, /useState\(\(\) => tabsGatePassed\(\)\)/);
  assert.match(layout, /tabsGatePassedFor\(session\.user\.id\)/);
  assert.match(layout, /markTabsGatePassed\(session\.user\.id\)/);
  assert.match(layout, /resetSessionGate\(\)/);
});

test("session gate forgets everything when the account changes or signs out", () => {
  const gate = source("src/lib/sessionGate.ts");
  assert.match(gate, /onAuthStateChange/);
  assert.match(gate, /if \(uid === null \|\| \(passedFor !== null && uid !== passedFor\)\) forget\(\);/);
  assert.match(gate, /home\.userId !== passedFor/);
});

test("Today starts from what this tab already loaded", () => {
  const home = source("src/app/(tabs)/home/page.tsx");
  assert.match(home, /useState\(\(\) => rememberedHome\(\)\)/);
  assert.match(home, /useState\(!remembered\)/);
  assert.match(home, /rememberHome\(session\.user\.id,/);
});

test("laptop-or-phone pages keep the phone view hidden on wide screens until the layout is known", () => {
  const route = source("src/components/web/DesktopWebRoute.tsx");
  assert.match(route, /known \? "contents" : "contents lg:hidden"/);
  const lib = source("src/app/library/layout.tsx");
  assert.match(lib, /lg:invisible/);
});

// Dec 23 2026: Taylor signed in with Google and saw the marketing homepage for
// a while before the app, and the phone layout flickered on laptop reloads.

test("homepage: a sign-in coming back with its session in the address is hidden too", () => {
  const page = source("src/app/page.tsx");
  assert.match(page, /access_token=/);
  assert.match(page, /\[\?&\]code=/);
});

test("tabs layout: a laptop page never draws the phone layout before the width is known", () => {
  const layout = source("src/app/(tabs)/layout.tsx");
  assert.match(layout, /const layoutKnown = useLayoutKnown\(\);/);
  assert.match(layout, /if \(ready && WebPage && !layoutKnown\)/);
});

test("loading spinners wait a moment before they show, so quick screen changes don't flash", () => {
  const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
  assert.match(css, /\[role="status"\]\.animate-spin \{\s*opacity: 0;\s*animation: spin 1s linear infinite, mapped-spinner-in 0s linear 0\.4s forwards;/);
});
