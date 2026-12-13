/**
 * Signed-out click-through: everything a visitor can reach without an account.
 * Needs no secrets, so it runs on every pull request.
 *
 * Every lesson in the library is visited (the list comes from the same
 * registry the pages are generated from), so a broken lesson anywhere fails
 * the run with its course and lesson id in the test name.
 */
import { expect, test } from "@playwright/test";
import { ALL_COURSES, DOMAINS, courseLessons } from "../src/lib/learn/registry";
import { expectHealthy, visitAndCheck, watch } from "./health";

test.describe("public pages", () => {
  for (const path of ["/welcome", "/privacy", "/terms", "/delete-account", "/library", "/library/reference"]) {
    test(`${path} loads cleanly`, async ({ page }) => {
      await visitAndCheck(page, path);
    });
  }

  test("/learn sends a signed-out visitor to sign in, cleanly", async ({ page }) => {
    const w = watch(page);
    await page.goto("/learn");
    await page.waitForURL(/\/welcome/);
    expect(new URL(page.url()).searchParams.get("next")).toBe("/learn");
    await expect(page.getByRole("button", { name: "Create my chart" })).toBeVisible();
    await expectHealthy(page, w, "/learn → /welcome");
  });

  test("an unknown address shows the not-found page", async ({ page }) => {
    const w = watch(page);
    const res = await page.goto("/this-page-does-not-exist");
    expect(res?.status()).toBe(404);
    // The 404 response itself is the point of this test, not a problem.
    w.problems = w.problems.filter((p) => !p.includes("/this-page-does-not-exist"));
    await expect(page.locator("body")).toContainText(/not found|can.t find|doesn.t exist|lost/i);
    await expectHealthy(page, w, "404 page");
  });
});

test.describe("welcome and onboarding", () => {
  test("welcome → sign-in view opens", async ({ page }) => {
    const w = watch(page);
    await page.goto("/welcome");
    await page.getByRole("button", { name: "I already have an account" }).click();
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expectHealthy(page, w, "welcome sign-in view");
  });

  test("welcome → Create my chart → birth data form", async ({ page }) => {
    // KNOWN BUG: the welcome screen saves the step under
    // "mapped:onboarding-step" but onboarding reads "mapped:onboarding-step-v2",
    // so "Create my chart" lands on a second greeting instead of the form.
    // Delete this line with the fix; Playwright fails the run if it starts passing.
    test.fail(true, "welcome and onboarding use different step keys");
    const w = watch(page);
    await page.goto("/welcome");
    await page.getByRole("button", { name: "Create my chart" }).click();
    await page.waitForURL(/\/onboarding/);
    await expect(page.getByRole("heading", { name: "Your birth data" })).toBeVisible();
    await expectHealthy(page, w, "onboarding birth data");
  });

  test("onboarding first steps: Begin, then fill the first fields", async ({ page }) => {
    const w = watch(page);
    await page.goto("/onboarding");
    await page.getByRole("button", { name: "Begin" }).click();
    await expect(page.getByRole("heading", { name: "Your birth data" })).toBeVisible();
    await page.getByLabel("Full name").fill("Test Visitor");
    await page.getByLabel("Birth date").fill("1990-04-15");
    await page.getByRole("radio", { name: /Don.t know/ }).click();
    await expect(page.getByRole("radio", { name: /Don.t know/ })).toHaveAttribute("aria-checked", "true");
    // Stops here on purpose: going further creates a real account.
    await expectHealthy(page, w, "onboarding step 1");
  });
});

test.describe("library domains", () => {
  for (const d of DOMAINS) {
    test(`domain hub: ${d.id}`, async ({ page }) => {
      await visitAndCheck(page, `/library/d/${d.id}`);
    });
  }
});

test.describe("library courses", () => {
  for (const course of ALL_COURSES) {
    test(`course: ${course.id}`, async ({ page }) => {
      await visitAndCheck(page, `/library/${course.id}`);
    });
    test(`course test: ${course.id}`, async ({ page }) => {
      await visitAndCheck(page, `/library/${course.id}/test`);
    });
  }
});

test.describe("every library lesson", () => {
  for (const course of ALL_COURSES) {
    for (const lesson of courseLessons(course)) {
      test(`lesson: ${course.id}/${lesson.id}`, async ({ page }) => {
        await visitAndCheck(page, `/library/${course.id}/${lesson.id}`);
      });
    }
  }
});
