/**
 * The support lines in the Almanac's "If today feels heavy" panel stay closed
 * until they're wanted, and always open: by tap, by keyboard and by screen
 * reader, in day and night.
 *
 * The Almanac needs an account, so this puts the real panel, with the site's
 * real styles, on a public page instead. Needs no secrets.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const ROW = "Need to talk to someone now?";
const HREFS = [
  "tel:988",
  "sms:988",
  "sms:741741",
  "tel:18007997233",
  "tel:18666621235",
  "https://findahelpline.com",
];

let markup = "";
test.beforeAll(() => {
  markup = execFileSync("npx", ["tsx", "e2e/render-heavy-day.tsx"], { encoding: "utf8" });
});

async function showPanel(page: Page, theme: "light" | "dark") {
  await page.goto("/privacy", { waitUntil: "networkidle" });
  await page.addStyleTag({ content: readFileSync("src/components/almanac/almanacPanels.css", "utf8") });
  await page.evaluate(
    ({ html, light }) => {
      document.documentElement.setAttribute("data-theme", light ? "light" : "dark");
      const main = document.createElement("main");
      main.style.padding = "16px";
      main.innerHTML = html;
      document.body.replaceChildren(main);
    },
    { html: markup, light: theme === "light" },
  );
}

/** What a screen reader is told about the row. */
async function spokenRow(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send("Accessibility.getFullAXTree");
  const node = nodes.find((n) => !n.ignored && n.name?.value === ROW && n.properties?.some((p) => p.name === "expanded"));
  await cdp.detach();
  return {
    expanded: node?.properties?.find((p) => p.name === "expanded")?.value.value,
    focusable: node?.properties?.find((p) => p.name === "focusable")?.value.value,
  };
}

for (const theme of ["dark", "light"] as const) {
  test(`heavy day support lines open and close (${theme})`, async ({ page }, testInfo) => {
    await showPanel(page, theme);
    const row = page.locator("summary", { hasText: ROW });
    const links = page.locator(".almanac-support a");
    const first = page.locator('.almanac-support a[href="tel:988"]');

    // Closed to start with, and easy to hit.
    await expect(row).toBeVisible();
    await expect(first).toBeHidden();
    expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await spokenRow(page)).toEqual({ expanded: false, focusable: true });

    // One tap opens every line.
    if (testInfo.project.name === "mobile") await row.tap();
    else await row.click();
    await expect(links).toHaveCount(HREFS.length);
    for (const [i, href] of HREFS.entries()) {
      await expect(links.nth(i)).toBeVisible();
      await expect(links.nth(i)).toHaveAttribute("href", href);
    }
    expect((await spokenRow(page)).expanded).toBe(true);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(wide).toBeLessThanOrEqual(0);
    if (testInfo.project.name === "mobile") await row.tap();
    else await row.click();
    await expect(first).toBeHidden();

    // By keyboard: it comes right after the Dolly button, shows a focus ring,
    // opens with Enter, leads to the first line, and closes with Space.
    await page.getByRole("link", { name: "Talk it through with Dolly" }).focus();
    await page.keyboard.press("Tab");
    await expect(row).toBeFocused();
    expect(await row.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
    await page.keyboard.press("Enter");
    await expect(first).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(first).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Space");
    await expect(first).toBeHidden();
  });
}
