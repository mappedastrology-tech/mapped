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

// Dec 17 2026: on a laptop, the logo pointed at "/" for everyone. Signed in,
// that painted the website's front page and then redirected, so the logo
// flashed a page the person never otherwise sees. The logos now go through
// HomeLink, which opens /home when signed in and "/" when signed out.

test("HomeLink sends signed-in people to Today and everyone else to the front page", () => {
  const src = source("src/components/HomeLink.tsx");
  assert.match(src, /signedIn \? "\/home" : "\/"/);
  assert.match(src, /getSession\(\)/);
  assert.match(src, /onAuthStateChange/);
});

for (const path of [
  "src/components/web/WebShell.tsx",
  "src/components/SiteHeader.tsx",
  "src/components/onboarding/DeskSignupPanel.tsx",
]) {
  test(`${path}: no logo or home link hard-codes "/"`, () => {
    const src = source(path);
    assert.doesNotMatch(src, /<Link\s+href="\/"/, "a Link to \"/\" is back; use HomeLink");
    assert.match(src, /<HomeLink\b/);
  });
}

test("the public pages use the shared header, so their logo is that HomeLink", () => {
  const src = source("src/components/blog/BlogShell.tsx");
  assert.match(src, /<SiteHeader \/>/);
  assert.doesNotMatch(src, /<Link\s+href="\/"/);
});

test("the laptop app's logo starts out pointing at Today", () => {
  const src = source("src/components/web/WebShell.tsx");
  assert.match(src, /<Wordmark initial=\{variant === "app" \? "\/home" : "\/"\} \/>/);
});

test("signing out shows a spinner, not the signed-out 'Create an account' form, until /welcome loads", () => {
  const src = source("src/app/account/page.tsx");
  const fn = src.slice(src.indexOf("async function handleSignOut()"));
  assert.ok(fn.indexOf("setSigningOut(true)") > 0, "handleSignOut must set signingOut");
  assert.ok(fn.indexOf("setSigningOut(true)") < fn.indexOf("supabase.auth.signOut()"), "set it before the session ends");
  assert.match(src, /if \(isLoading \|\| signingOut\) \{/);
});

test("signing out on a laptop browser lands on the front page, the app on its sign-in screen", () => {
  const lib = source("src/lib/signedOutLanding.ts");
  assert.match(lib, /isInstalledApp\(\)\) return "\/welcome"/);
  assert.match(lib, /matchMedia\("\(min-width: 1024px\)"\)\.matches \? "\/" : "\/welcome"/);
  const account = source("src/app/account/page.tsx");
  const fn = account.slice(account.indexOf("async function handleSignOut()"));
  assert.match(fn.slice(0, 2500), /router\.replace\(signedOutLanding\(\)\)/);
});
