/**
 * The page health check every click-through test uses.
 *
 * `watch(page)` starts listening BEFORE navigation, then `expectHealthy`
 * fails the test if any of these happened on the page:
 *
 *  1. an uncaught JavaScript error
 *  2. a console.error
 *  3. a blank main area (no visible text and no picture)
 *  4. a page wider than the screen (sideways scrolling on a phone)
 *  5. a broken image (loaded, but 0 pixels wide)
 *  6. a failed request to our own site (4xx/5xx or a network failure)
 *
 * The failure message lists every problem found, so one run tells you
 * everything wrong with a page rather than the first thing.
 */
import { expect, type Page } from "@playwright/test";

export type Watcher = { problems: string[]; origin: string };

/**
 * Console noise that is not a bug in Mapped. Keep this list short, and say why
 * for each entry — every line here is a class of error the tests stop seeing.
 */
const IGNORED_CONSOLE: RegExp[] = [
  // Chrome prints this for a failed request; the request itself is reported
  // (with its URL) by the request checks below, so this would double-count.
  /^Failed to load resource:/,
];

/** Where auth.setup.ts saves the signed-in session (git-ignored). */
export const AUTH_FILE = "e2e/.auth/user.json";

/** Same value playwright.config.ts uses for baseURL. */
export const ORIGIN = `http://127.0.0.1:${process.env.E2E_PORT ?? 3100}`;

export type WatchOptions = {
  /**
   * Don't count 5xx answers from our own /api routes. Only for the signed-in
   * run against the local CI server, which has no server-side keys (Anthropic,
   * Stripe, Supabase service role) — so those routes cannot work there, and
   * that says nothing about the deployed site. Page errors still count.
   */
  ignoreApiServerErrors?: boolean;
};

export function watch(page: Page, opts: WatchOptions = {}): Watcher {
  const origin = ORIGIN;
  const w: Watcher = { problems: [], origin };

  page.on("pageerror", (err) => w.problems.push(`uncaught error: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (IGNORED_CONSOLE.some((re) => re.test(text))) return;
    w.problems.push(`console.error: ${text.slice(0, 300)}`);
  });
  page.on("response", (res) => {
    const url = res.url();
    if (!url.startsWith(origin)) return;
    if (opts.ignoreApiServerErrors && res.status() >= 500 && new URL(url).pathname.startsWith("/api/")) return;
    if (res.status() >= 400) w.problems.push(`HTTP ${res.status()} for ${url.slice(origin.length)}`);
  });
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (!url.startsWith(origin)) return;
    const why = req.failure()?.errorText ?? "failed";
    // Navigating away aborts in-flight prefetches; that is not a failure.
    if (why.includes("ERR_ABORTED")) return;
    w.problems.push(`request failed (${why}) for ${url.slice(origin.length)}`);
  });
  return w;
}

/** Wait for the page to settle: network quiet, or 5s, whichever comes first. */
export async function settle(page: Page) {
  await page.waitForLoadState("load");
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
}

export async function expectHealthy(page: Page, w: Watcher, label = page.url()) {
  await settle(page);
  // Several screens show an empty "checking your session" state for a moment.
  // Give real content up to 8s to arrive before calling the page blank.
  await page
    .waitForFunction(
      () => {
        const main = document.querySelector("main") ?? document.body;
        return (main as HTMLElement).innerText.trim().length >= 20 || main.querySelector("img, svg, canvas, video") !== null;
      },
      undefined,
      { timeout: 8_000 },
    )
    .catch(() => {});

  // The screen width we asked for. Not window.innerWidth: in mobile emulation
  // a page that overflows zooms out, which widens innerWidth to match it and
  // would hide exactly the bug this looks for.
  const vw = page.viewportSize()?.width ?? 0;
  const facts = await page.evaluate((vw) => {
    const main = document.querySelector("main") ?? document.body;
    const text = (main as HTMLElement).innerText.trim();
    const pictures = main.querySelectorAll("img, svg, canvas, video").length;
    const scrollWidth = document.documentElement.scrollWidth;
    // Find what sticks out, so the failure names the culprit.
    const wide: string[] = [];
    if (scrollWidth > vw + 1) {
      for (const el of Array.from(document.body.querySelectorAll<HTMLElement>("*"))) {
        const r = el.getBoundingClientRect();
        if (r.right > vw + 1 && r.width > 0 && getComputedStyle(el).position !== "fixed") {
          const cls = typeof el.className === "string" ? el.className.split(" ").slice(0, 3).join(".") : "";
          wide.push(`<${el.tagName.toLowerCase()}${cls ? "." + cls : ""}> right=${Math.round(r.right)}`);
          if (wide.length >= 3) break;
        }
      }
    }
    const broken = Array.from(document.images)
      .filter((img) => img.complete && img.naturalWidth === 0 && img.currentSrc)
      .map((img) => img.currentSrc);
    return { textLength: text.length, pictures, vw, scrollWidth, wide, broken };
  }, vw);

  const problems = [...w.problems];
  if (facts.textLength < 20 && facts.pictures === 0) problems.push("blank page: main area has no text or pictures");
  if (facts.scrollWidth > facts.vw + 1) {
    problems.push(`page is ${facts.scrollWidth}px wide on a ${facts.vw}px screen (${facts.wide.join(", ") || "culprit not found"})`);
  }
  for (const src of facts.broken) problems.push(`broken image: ${src.replace(w.origin, "")}`);

  expect(problems, `${label} has problems:\n  - ${problems.join("\n  - ")}`).toEqual([]);
}

/** Open a path, check it, and return the watcher (for tests that do more). */
export async function visitAndCheck(page: Page, path: string, opts: WatchOptions = {}) {
  const w = watch(page, opts);
  const res = await page.goto(path);
  expect(res?.status(), `${path} returned HTTP ${res?.status()}`).toBeLessThan(400);
  await expectHealthy(page, w, path);
  return w;
}
