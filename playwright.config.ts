import { defineConfig } from "@playwright/test";

/**
 * Click-through tests (e2e/). They drive a real production build of the web
 * app — `next build` then `next start` — at a phone width and a desktop width.
 *
 *   npm run build && npm run e2e
 *
 * In CI this runs on every pull request (.github/workflows/e2e.yml).
 *
 * Two "projects" = two screen sizes. Every test runs once in each:
 *  - mobile  (390px) → the (tabs) phone layout
 *  - desktop (1280px) → the Web*.tsx screens, which switch on at lg (1024px+)
 *
 * PLAYWRIGHT_CHANNEL=chrome uses an installed Google Chrome instead of
 * Playwright's own Chromium (handy where Playwright's download is blocked).
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
const channel = process.env.PLAYWRIGHT_CHANNEL || undefined;

export default defineConfig({
  testDir: "./e2e",
  // One slow page should not hide the rest; every lesson is its own test.
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  timeout: 45_000,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    channel,
  },
  projects: [
    // Signs in once (skips without MAPPED_TEST_EMAIL / MAPPED_TEST_PASSWORD).
    { name: "setup", testMatch: /auth\.setup\.ts/, use: { viewport: { width: 1280, height: 800 } } },
    {
      name: "mobile",
      dependencies: ["setup"],
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
    {
      name: "desktop",
      dependencies: ["setup"],
      use: { viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: `npx next start -p ${PORT} -H 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}/privacy`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
