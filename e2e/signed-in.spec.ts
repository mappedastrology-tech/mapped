/**
 * Signed-in click-through: every main screen, as the test account sees it.
 *
 * Runs only when MAPPED_TEST_EMAIL and MAPPED_TEST_PASSWORD are set; otherwise
 * every test here is skipped. It only opens screens — it never sends Dolly a
 * message, saves a journal entry, buys anything, or changes settings — so
 * running it does not change the test account's data beyond what opening the
 * app normally records.
 *
 * The local CI server has no server-side keys, so /api 5xx answers are not
 * counted here (see WatchOptions). Everything else — crashes, console errors,
 * blank screens, overflow, broken images — is.
 */
import { expect, test } from "@playwright/test";
import { AUTH_FILE, visitAndCheck } from "./health";

// Also off when CI built the site without the real Supabase variables.
const hasAccount =
  !!process.env.MAPPED_TEST_EMAIL &&
  !!process.env.MAPPED_TEST_PASSWORD &&
  process.env.E2E_SUPABASE_CONFIGURED !== "false";

test.describe("signed in", () => {
  test.skip(!hasAccount, "needs MAPPED_TEST_EMAIL / MAPPED_TEST_PASSWORD and the Supabase variables");
  test.use({ storageState: hasAccount ? AUTH_FILE : undefined });

  // Every (tabs) screen (these have desktop Web*.tsx versions at 1280px),
  // plus the signed-in library and account pages.
  const SCREENS = [
    "/home",
    "/you",
    "/almanac",
    "/tarot",
    "/journal",
    "/maps",
    "/dolly",
    "/numerology",
    "/human-design",
    "/palmistry",
    "/learn",
    "/profile",
    "/library",
    "/library/reference",
    "/library/progress",
    "/library/review",
    "/account",
  ];

  for (const path of SCREENS) {
    test(`${path} loads cleanly`, async ({ page }) => {
      await visitAndCheck(page, path, { ignoreApiServerErrors: true });
      // Still signed in, and not bounced to sign-in or onboarding.
      expect(new URL(page.url()).pathname).toBe(path);
    });
  }

  // The tab that opens /maps is called Connections on the phone tab bar and
  // in the desktop top menu. The address itself did not change.
  test("the /maps tab is labelled Connections", async ({ page }) => {
    await visitAndCheck(page, "/home", { ignoreApiServerErrors: true });
    await expect(page.locator('a[href="/maps"]').filter({ hasText: "Connections" }).first()).toBeVisible();
    await expect(page.locator('a[href="/maps"]').filter({ hasText: /^Maps$/ })).toHaveCount(0);
  });

  // Tarot looks different on each screen size and both have to work:
  // the phone page lists the spreads, the desktop page has its four readings.
  test("tarot offers its readings", async ({ page }, testInfo) => {
    await visitAndCheck(page, "/tarot", { ignoreApiServerErrors: true });
    if (testInfo.project.name === "desktop") {
      const spreads = page.getByRole("navigation", { name: "Choose a spread" });
      for (const name of ["Card of the Day", "The Cross", "Year Ahead"]) {
        await expect(spreads.getByRole("button", { name: new RegExp(name) })).toBeVisible();
      }
      // The pieces the phone page has: a place for the question, and the
      // saved readings. Nothing is drawn here, so nothing is written.
      await expect(page.getByLabel(/Your question or intention/)).toBeVisible();
      await expect(page.getByRole("heading", { name: "Past readings" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Save reading" })).toHaveCount(0);
    } else {
      await expect(page.locator("body")).toContainText(/Tarot/i);
    }
  });
});
