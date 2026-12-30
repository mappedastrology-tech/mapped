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
  for (const path of ["/", "/welcome", "/privacy", "/terms", "/delete-account", "/library", "/library/reference"]) {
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
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expectHealthy(page, w, "welcome sign-in view");
  });

  test("welcome → Create my chart → birth data form", async ({ page }) => {
    const w = watch(page);
    await page.goto("/welcome");
    await page.getByRole("button", { name: "Create my chart" }).click();
    await page.waitForURL(/\/onboarding/);
    await expect(page.getByRole("heading", { name: "Your birth data" })).toBeVisible();
    await expectHealthy(page, w, "onboarding birth data");
  });

  test("onboarding first steps: Begin, then fill the first fields", async ({ page }, info) => {
    const w = watch(page);
    await page.goto("/onboarding");
    // Laptops skip the phone welcome screen and open on the birth data form.
    if (info.project.name !== "desktop") await page.getByRole("button", { name: "Begin" }).click();
    await expect(page.getByRole("heading", { name: "Your birth data" })).toBeVisible();
    await page.getByLabel("Full name").fill("Test Visitor");
    await page.getByLabel("Birth date").fill("1990-04-15");
    await page.getByRole("radio", { name: /Don.t know/ }).click();
    await expect(page.getByRole("radio", { name: /Don.t know/ })).toHaveAttribute("aria-checked", "true");
    // Stops here on purpose: going further creates a real account.
    await expectHealthy(page, w, "onboarding step 1");
  });
});

test.describe("onboarding copy and the no-birth-time screens", () => {
  test("screen 0 says what Mapped does", async ({ page }, info) => {
    const w = watch(page);
    await page.goto("/onboarding");
    if (info.project.name === "desktop") {
      // On a laptop the panel beside the birth data form says it instead.
      await expect(page.getByRole("heading", { name: "Make your free chart." })).toBeVisible();
      await expect(page.getByText(/Mapped builds your whole birth chart/)).toBeVisible();
      await expect(page.getByRole("heading", { name: "Your birth data" })).toBeVisible();
    } else {
      await expect(page.getByText(/We build your whole birth chart, and Dolly, our AI guide, answers/)).toBeVisible();
      await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
    }
    await expectHealthy(page, w, "onboarding screen 0");
  });

  /**
   * The reveal for someone with no birth time, on a day the Moon changed sign.
   *
   * The chart is planted in the browser's storage the way onboarding leaves it
   * after building one, so this needs no network and makes no account. It is a
   * made-up person: Sun in Capricorn, Moon in Scorpio or Sagittarius.
   */
  test("untimed reveal shows both Moon signs, then a Sun and Moon reading", async ({ page }) => {
    await page.addInitScript(() => {
      const chart = {
        name: "Test Visitor",
        planets: [],
        houses: [],
        bigThree: { sun: "Cap", moon: "Sco" },
        unknownTime: true,
        previewMoon: { start: "Sco", end: "Sag", changesSign: true },
      };
      sessionStorage.setItem("mapped:chartData", JSON.stringify(chart));
      localStorage.setItem("mapped:onboarding-step-v3", "2");
    });
    const w = watch(page);
    await page.goto("/onboarding");
    await expect(page.getByText("Scorpio or Sagittarius").first()).toBeVisible();
    await expect(page.getByText(/The Moon changed sign on the day you were born/)).toBeVisible();
    // No birth time means no day or night chart, and the screen says so.
    await expect(page.getByText(/we can.t say yet/)).toBeVisible();
    await expectHealthy(page, w, "untimed reveal");

    await page.getByRole("button", { name: "Tell me more" }).click();
    await expect(page.getByRole("heading", { name: "What we can read without a time" })).toBeVisible();
    await expect(page.getByText("Your Sun", { exact: true })).toBeVisible();
    await expect(page.getByText("Your Moon", { exact: true })).toBeVisible();
    await expect(page.getByText(/read Scorpio\. If later, read Sagittarius/)).toBeVisible();
    // Stops here on purpose: the next screen is the account step.
    await expectHealthy(page, w, "no-time reading");
  });
});

test.describe("a chart without an account", () => {
  test("birth form → their own chart, from the top", async ({ page }) => {
    // The one outside service on the way: the city search.
    await page.route("**/api/geocode**", (route) =>
      route.fulfill({ json: { places: [{ display_name: "Galveston, Texas, United States", lat: "29.30", lon: "-94.79" }] } }));
    const w = watch(page);
    await page.goto("/chart/new");
    await page.getByLabel("Full name").fill("Test Visitor");
    await page.getByLabel("Birth date").fill("1990-03-03");
    await page.getByLabel("Birth time").fill("06:42");
    await page.getByRole("combobox", { name: "Search cities" }).pressSequentially("Galveston");
    await page.getByRole("option", { name: /Galveston/ }).click();
    await page.getByRole("button", { name: "Calculate my chart" }).click();

    // It used to end on /welcome, with the chart made and never shown.
    await page.waitForURL(/\/chart\/result/);
    await expect(page.getByRole("heading", { name: "Test Visitor" })).toBeInViewport();
    // A group, not an image: its slices and planets are buttons.
    await expect(page.getByRole("group", { name: /^Birth chart wheel/ })).toBeInViewport();
    await expect(page.getByRole("heading", { name: "Save your chart" })).toBeAttached();
    // The save form below took focus on load and dragged the page down to it.
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    // A slice opens up close, and the small wheel goes back.
    await page.getByRole("group", { name: /^Birth chart wheel/ }).getByRole("button").first().click();
    await expect(page.getByRole("group", { name: /^Close-up of/ })).toBeVisible();
    await page.getByRole("button", { name: /whole chart/i }).first().click();
    await expect(page.getByRole("group", { name: /^Birth chart wheel/ })).toBeVisible();
    // Stops here on purpose: saving creates a real account.
    await expectHealthy(page, w, "chart result, signed out");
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
