/**
 * Signs in once with the test account and saves the session for the
 * signed-in tests (e2e/signed-in.spec.ts).
 *
 * Needs MAPPED_TEST_EMAIL and MAPPED_TEST_PASSWORD in the environment (GitHub
 * secrets in CI). Without them this skips, and so do the signed-in tests.
 * The session file is written to e2e/.auth/, which is git-ignored.
 */
import { expect, test as setup } from "@playwright/test";

import { AUTH_FILE } from "./health";

const email = process.env.MAPPED_TEST_EMAIL;
const password = process.env.MAPPED_TEST_PASSWORD;

setup("sign in with the test account", async ({ page }) => {
  setup.skip(!email || !password, "MAPPED_TEST_EMAIL / MAPPED_TEST_PASSWORD not set");
  setup.skip(
    process.env.E2E_SUPABASE_CONFIGURED === "false",
    "site was built without NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY, so it cannot sign in",
  );

  await page.goto("/welcome?next=/home");
  await page.getByRole("button", { name: "I already have an account" }).click();
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();

  // A wrong password shows an alert and stays put; say so plainly.
  const alert = page.getByRole("alert").filter({ hasText: /\S/ });
  await expect(async () => {
    if (await alert.isVisible()) throw new Error(`sign-in refused: ${await alert.innerText()}`);
    expect(page.url()).not.toContain("/welcome");
  }).toPass({ timeout: 20_000 });

  await page.context().storageState({ path: AUTH_FILE });
});
