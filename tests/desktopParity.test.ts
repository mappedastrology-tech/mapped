/**
 * The website does what the app does.
 *
 * On a laptop (lg and wider) the tabs layout swaps each page for a desktop
 * screen. Several of those were separate re-builds, and they fell behind the
 * phone: desktop Dolly saved no conversations and ignored "Ask Dolly"
 * hand-offs, desktop Journal could not open, edit or delete an entry and
 * skipped the free plan's limit and the crisis check, desktop Almanac had no
 * week or month view, desktop Today lacked most of Home, and nothing on the
 * desktop chrome led to Account (sign out, plan, notifications, delete).
 *
 * Every signed-in desktop page now renders the phone's own page inside the
 * web shell, so there is one implementation per page. These checks are
 * structural because the components cannot be rendered under node.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(p, "utf8");
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const WEB = "src/components/web";

// Desktop screen → the phone page it must render.
const EMBEDS: Record<string, RegExp> = {
  "WebToday.tsx": /import\("@\/app\/\(tabs\)\/home\/page"\)/,
  "WebAlmanac.tsx": /import\("@\/app\/\(tabs\)\/almanac\/AlmanacPageContent"\)/,
  "WebJournal.tsx": /import\("@\/app\/\(tabs\)\/journal\/JournalClient"\)/,
  "WebDolly.tsx": /import\("@\/app\/\(tabs\)\/dolly\/page"\)/,
  "WebMaps.tsx": /from "@\/app\/\(tabs\)\/maps\/page"/,
  "WebChart.tsx": /from "@\/app\/\(tabs\)\/you\/page"/,
  "WebNumerology.tsx": /from "@\/app\/\(tabs\)\/numerology\/NumerologyPageContent"/,
  "WebHumanDesign.tsx": /from "@\/app\/\(tabs\)\/human-design\/HumanDesignPageContent"/,
  "WebPalmistry.tsx": /from "@\/app\/\(tabs\)\/palmistry\/PalmistryPageContent"/,
  "WebRitual.tsx": /from "@\/app\/\(tabs\)\/learn\/RitualPageContent"/,
  "WebProfile.tsx": /from "@\/app\/\(tabs\)\/profile\/ProfilePageContent"/,
};

for (const [file, embed] of Object.entries(EMBEDS)) {
  test(`${file} renders the phone page`, () => {
    const src = code(`${WEB}/${file}`);
    assert.match(src, embed, `${file} no longer renders the phone page`);
    // A desktop screen with its own data calls is a second implementation.
    assert.doesNotMatch(src, /supabase|authedFetch|localStorage|sessionStorage/, `${file} has its own data logic again`);
  });
}

test("every desktop screen in the tabs layout is one of these", () => {
  const layout = read("src/app/(tabs)/layout.tsx");
  const used = [...layout.matchAll(/(?:import (Web\w+) from|const (Web\w+) = dynamic\(\(\) => import\() ?"@\/components\/web\/(Web\w+)"/g)].map((m) => `${m[3]}.tsx`);
  assert.ok(used.length >= 10, "the tabs layout's desktop screens weren't found");
  // WebLibrary is Learn's home: it shares its data with the phone through
  // useLearnHome and is checked below. WebTarot is its own desktop screen on
  // main (all four spreads, plan and deck checks); open PR #57 swaps it for the
  // phone page.
  for (const f of used.filter((f) => f !== "WebLibrary.tsx" && f !== "WebTarot.tsx")) {
    assert.ok(EMBEDS[f], `${f} is a desktop screen that doesn't render the phone page`);
  }
});

test("Dolly gets a full-height frame, so the composer stays on screen", () => {
  assert.match(code(`${WEB}/WebDolly.tsx`), /<WebEmbed[^>]*\bfill\b/);
  const embed = code(`${WEB}/WebEmbed.tsx`);
  assert.match(embed, /hideFooter=\{fill\}/);
  assert.match(embed, /calc\(100dvh - \$\{WEB_HEADER_PX\}px\)/);
});

test("the phone pages' sheets and modals cover the desktop header", () => {
  const shell = code(`${WEB}/WebShell.tsx`);
  const header = shell.match(/<header style=\{\{ position: "sticky", top: 0, zIndex: (\d+)/);
  assert.ok(header, "header z-index not found");
  // Phone overlays start at z 40 (WidgetSettingsPanel), sheets at 45–50.
  assert.ok(Number(header[1]) < 40, "the header sits above the phone pages' overlays");
  // A zIndex on <main> would trap every overlay beneath the header again.
  const main = shell.match(/<main style=\{\{([^}]*)\}\}>/);
  assert.ok(main, "main not found");
  assert.match(main[1], /position: "relative"/);
  assert.doesNotMatch(main[1], /zIndex/);
});

test("Account can be reached from the desktop chrome", () => {
  const shell = code(`${WEB}/WebShell.tsx`);
  assert.match(shell, /href="\/account"/);
  assert.doesNotMatch(shell, /Profile &amp; settings/, "/profile has no settings on it");
});

test("clicking the page you're on resets it, as the phone's tab bar does", () => {
  assert.match(code(`${WEB}/WebShell.tsx`), /new CustomEvent\("nav:tab-tap", \{ detail: n\.href \}\)/);
});

test("desktop Learn has Jump back in and opens one-course topics directly", () => {
  const src = code(`${WEB}/WebLibrary.tsx`);
  assert.match(src, /Jump back in/);
  assert.match(src, /inProgress/);
  assert.match(src, /const href = `\/library\/\$\{courses\[0\]\.id\}`/);
});

test("Your chart is in the laptop top menu, as Chart is a phone tab", () => {
  assert.match(code(`${WEB}/WebShell.tsx`), /\{ label: "Your chart", href: "\/you", key: "chart" \}/);
  assert.match(code(`${WEB}/WebChart.tsx`), /current="chart"/);
});

test("light mode on the laptop shows the app's light background graphic", () => {
  // The app lays parchment-bg.webp over the whole page in light mode
  // (cover, from the top). The laptop tiled it small and faded it out.
  assert.match(read("src/app/globals.css"), /\[data-theme="light"\] body \{\s*background-image: url\('\/backgrounds\/parchment-bg\.webp'\);\s*background-size: cover;/);
  assert.match(read("src/app/globals.css"), /\.mp-web\[data-theme="day"\] \{[^}]*--felt:url\('\/backgrounds\/parchment-bg\.webp'\)/);
  assert.match(code(`${WEB}/WebShell.tsx`), /theme === "day" \? \([\s\S]*?backgroundSize: "cover", backgroundPosition: "center top"/);
});

test("laptop dark mode sits on the app's starry night sky", () => {
  // Taylor, Dec 16 2026: "make sure black is the star background".
  const shell = code(`${WEB}/WebShell.tsx`);
  assert.match(shell, /url\('\/night-sky\.webp'\)/);
  assert.doesNotMatch(shell, /makeStars/);
});

test("laptop Today is a grid: greeting bar, reading, card pull, energy row, quote and horizon", () => {
  const home = code("src/app/(tabs)/home/page.tsx");
  assert.match(home, /className="desk-today /);
  assert.match(home, /lg:grid lg:grid-cols-3/);
  // The two phone columns dissolve into the grid on a laptop.
  assert.equal((home.match(/<div className="lg:contents">/g) || []).length, 2);
  // The check-in and Dolly buttons move into the greeting bar on a laptop,
  // through the same handlers the phone buttons use.
  assert.match(home, /onClick=\{beginCheckIn\}[\s\S]*onClick=\{goDeeperWithDolly\}/);
  assert.match(home, /<PersonalDayCard className="hidden lg:flex/);
  assert.match(home, /<DeskQuoteBackdrop moonPhase=\{moon\.label\} seasonSign=\{season\.sign\} \/>/);
  // Midnight and rose, laptop only.
  assert.match(read("src/app/globals.css"), /@media \(min-width: 1024px\) \{\s*\.desk-today \{/);
});

test("personal day number follows the app's numerology cycle", async () => {
  const { personalCycles } = await import("../src/lib/personalDay");
  // Born Nov 12; on Dec 16 2026: year 2+3+1 = 6, month 6+12 -> 9, day 9+16 -> 7.
  assert.deepEqual(personalCycles("1993-11-12", new Date(2026, 11, 16)), { year: 6, month: 9, day: 7 });
  assert.equal(personalCycles("not a date", new Date()), null);
});

test("the quote backdrop takes turns through five night-sky pictures", async () => {
  const { quoteBackdropIndex, moonFile } = await import("../src/lib/todayDesk");
  const seen = new Set<number>();
  for (let d = 1; d <= 5; d++) seen.add(quoteBackdropIndex(new Date(2026, 11, d)));
  assert.equal(seen.size, 5);
  assert.equal(moonFile("Waxing Crescent"), "waxing-crescent");
  assert.equal(moonFile("Last Quarter"), "third-quarter");
});

test("laptop Today: details pop out, the pulled card shows its meaning, headlines are readable", () => {
  const home = read("src/app/(tabs)/home/page.tsx");
  // Every unfolding card on Today opens in FolderPop, which is a window over the page on a laptop.
  const folders = home.match(/\{openFolder === [^&]+&& \(/g) ?? [];
  assert.ok(folders.length >= 6);
  for (const f of folders) assert.ok(home.includes(f + "<FolderPop"), f);
  const pop = read("src/components/home/FolderPop.tsx");
  assert.match(pop, /useIsDesktop\(\)/);
  assert.match(pop, /createPortal\(/);
  // The revealed card's meaning and an Explore with Dolly button sit in the pull on a laptop.
  assert.match(home, /desk-pull-meaning/);
  assert.match(home, /Explore with Dolly/);
  // Website headlines use Instrument Serif instead of the all-caps Le Jour Serif.
  assert.match(read("src/app/globals.css"), /\.mp-web, \.desk-pop \{ --font-heading: 'Instrument Serif'/);
});

test("laptop Today: a month calendar sits under the quote and the retrograde note is a slim bar", () => {
  const home = read("src/app/(tabs)/home/page.tsx");
  assert.match(home, /<DeskMonthCalendar today=\{today\} className="hidden lg:block" [^>]*onSelectDay=/);
  assert.match(home, /className="desk-sky relative/);
  const cal = read("src/components/home/DeskMonthCalendar.tsx");
  assert.match(cal, /getCelestialEvents\(year\)/);
  assert.match(read("src/app/globals.css"), /grid-template-areas: "head body cta" "head others cta"/);
});

test("laptop Today: a colored calendar date opens a window that says what happens that day", () => {
  const cal = read("src/components/home/DeskMonthCalendar.tsx");
  assert.match(cal, /onSelectDay \? onSelectDay\(new Date\(year, month, d\), dayEvents\) : setOpenDay\(d\)/);
  assert.match(cal, /<FolderPop/);
  assert.match(read("src/app/globals.css"), /\.desk-cal-day\.tint-fest \{/);
});

test("Almanac: Good for today, Hold off on and Your day sit on cards in readable text", () => {
  const a = read("src/app/(tabs)/almanac/AlmanacPageContent.tsx");
  assert.equal((a.match(/className="almanac-list-card"/g) ?? []).length, 3);
  assert.doesNotMatch(a, /text-\[14px\]" style=\{\{ color: "var\(--foreground-muted\)" \}\}>\{item\.activity\}/);
});
