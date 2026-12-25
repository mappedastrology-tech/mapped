"use client";

/**
 * WebShell — the shared desktop/web chrome from design_handoff_mapped_web.
 * Sticky top-nav header, background texture + starfield, and footer
 * (full four-column on the marketing Home, compact one-row on feature pages).
 *
 * Theme (night|day) is unified with the app's single light/dark ThemeProvider:
 * app "dark" → web "night", "light" → "day". So the header toggle, the .mp-web
 * web tokens, and any wrapped mobile page (which reads the app's --background/
 * --foreground via the html data-theme) all stay in lockstep — one preference.
 */

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "@/components/ThemeProvider";
import { signedOutHref } from "@/lib/returnPath";
import HomeLink from "@/components/HomeLink";
import { useTonightMoon } from "./useTonightMoon";

export type WebNavKey =
  | "home" | "today" | "almanac" | "chart" | "maps" | "library" | "journal" | "tarot" | "dolly" | "blog";

const NAV: { label: string; href: string; key: WebNavKey }[] = [
  { label: "Today", href: "/home", key: "today" },
  { label: "Almanac", href: "/almanac", key: "almanac" },
  // Chart is one of the phone's six tabs, and Taylor asked for it in the
  // laptop menu (Dec 14 2026). "Connections" was "Maps"; the route stays
  // /maps. /library is the courses page, so it is "Learn" as on the phone.
  { label: "Your chart", href: "/you", key: "chart" },
  { label: "Connections", href: "/maps", key: "maps" },
  { label: "Learn", href: "/library", key: "library" },
  { label: "Journal", href: "/journal", key: "journal" },
  { label: "Tarot", href: "/tarot", key: "tarot" },
  { label: "Ask Dolly", href: "/dolly", key: "dolly" },
  // The public blog (weekly outlook, holidays, lessons, glossary). Taylor asked
  // for it to be reachable once signed in on a laptop (Dec 17 2026).
  { label: "Blog", href: "/blog", key: "blog" },
];


/** Web night/day derived from the app's single light/dark theme. */
export function useWebTheme() {
  const { theme: appTheme, toggleTheme } = useTheme();
  return { theme: appTheme === "light" ? ("day" as const) : ("night" as const), toggle: toggleTheme };
}

function ThemeToggle({ theme, onToggle }: { theme: "night" | "day"; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      aria-label={theme === "night" ? "Switch to the light theme" : "Switch to the dark theme"}
      title={theme === "night" ? "Light theme" : "Dark theme"}
      style={{
        width: 42, height: 42, borderRadius: "50%", border: "1px solid var(--hair)",
        background: "var(--soft)", cursor: "pointer", display: "flex", alignItems: "center",
        justifyContent: "center", color: "var(--brass)", flex: "0 0 auto",
      }}
    >
      {theme === "night" ? (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      )}
    </button>
  );
}

// The extra "self" tools that aren't part of the seven-item top nav live under
// the profile avatar's dropdown.
const PROFILE_LINKS = [
  { label: "Rituals", href: "/learn" },
  { label: "Library", href: "/library/reference" },
];

// Grouped the same way as the phone's menu.
const MORE_SYSTEM_LINKS = [
  { label: "Palmistry", href: "/palmistry" },
  { label: "Human Design", href: "/human-design" },
  { label: "Numerology", href: "/numerology" },
];

function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  /**
   * Where the open menu sits, measured from the button. The menu is drawn
   * outside the header: the header is sticky at z 35 with a blur behind it,
   * which caps everything inside it at z 35, so on Connections the map's
   * zoom buttons drew on top of the menu and the header's blur showed
   * through it. Drawn at the top of the page instead, it sits over all of
   * that, and it still picks up the page's colours.
   */
  const [spot, setSpot] = useState<{ top: number; right: number; host: Element } | null>(null);
  useEffect(() => {
    if (!open) { setSpot(null); return; }
    const place = () => {
      const b = btnRef.current;
      if (!b) return;
      const r = b.getBoundingClientRect();
      setSpot({ top: r.bottom + 8, right: Math.max(8, window.innerWidth - r.right), host: b.closest(".mp-web") ?? document.body });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);
  // Escape closes the menu and puts focus back on the button that opened it,
  // so a keyboard user is never stranded inside an open menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btnRef.current?.focus(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div style={{ position: "relative", flex: "0 0 auto" }}>
      <button
        ref={btnRef}
        onClick={() => setOpen((o) => !o)}
        aria-label="Your profile & tools"
        aria-expanded={open}
        style={{ width: 42, height: 42, borderRadius: "50%", border: "1px solid var(--hair)", background: "var(--soft)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--brass)" }}
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6" /></svg>
      </button>
      {open && spot && createPortal(
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 90 }} aria-hidden="true" />
          <div style={{ position: "fixed", right: spot.right, top: spot.top, zIndex: 91, minWidth: 200, maxHeight: `calc(100vh - ${spot.top + 16}px)`, overflowY: "auto", padding: 8, borderRadius: 14, background: "var(--bg)", backgroundImage: "linear-gradient(var(--card), var(--card))", border: "1px solid var(--hair)", boxShadow: "0 16px 40px var(--shadow)" }}>
            {PROFILE_LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} style={{ display: "block", padding: "10px 12px", borderRadius: 9, fontSize: 14, fontWeight: 500, color: "var(--fg2)" }}>
                {l.label}
              </Link>
            ))}
            <p style={{ margin: "8px 12px 2px", fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 700, color: "var(--faint)" }}>More systems</p>
            {MORE_SYSTEM_LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} style={{ display: "block", padding: "10px 12px", borderRadius: 9, fontSize: 14, fontWeight: 500, color: "var(--fg2)" }}>
                {l.label}
              </Link>
            ))}
            <div style={{ height: 1, background: "var(--line)", margin: "6px 4px" }} />
            <Link href="/profile" onClick={() => setOpen(false)} style={{ display: "block", padding: "10px 12px", borderRadius: 9, fontSize: 14, fontWeight: 600, color: "var(--fg)" }}>
              Profile
            </Link>
            <Link href="/account" onClick={() => setOpen(false)} style={{ display: "block", padding: "10px 12px", borderRadius: 9, fontSize: 14, fontWeight: 600, color: "var(--fg)" }}>
              Account &amp; Settings
            </Link>
          </div>
        </>,
        spot.host,
      )}
    </div>
  );
}

// Signed in, the logo opens Today; signed out, the website's front page.
// See components/HomeLink for why it no longer always points at "/".
function Wordmark({ size = 30, initial }: { size?: number; initial: "/" | "/home" }) {
  return (
    <HomeLink initial={initial} aria-label="Mapped home" style={{ fontFamily: "var(--wordmark)", fontSize: size, letterSpacing: "-0.01em", color: "var(--fg)", flex: "0 0 auto" }}>
      <span style={{ fontStyle: "italic", fontWeight: 400 }}>mapp</span>
      <span style={{ fontWeight: 700 }}>ed.</span>
    </HomeLink>
  );
}

export default function WebShell({
  current,
  variant = "app",
  theme,
  onToggleTheme,
  hideFooter = false,
  children,
}: {
  current: WebNavKey;
  variant?: "marketing" | "app";
  theme: "night" | "day";
  onToggleTheme: () => void;
  footerTagline?: string;
  /** For full-height screens (Dolly's chat) that end at the window's edge. */
  hideFooter?: boolean;
  children: React.ReactNode;
}) {
  // Today, Almanac, Journal and Ask Dolly load their content as a separate
  // download the first time they open, so their page stood empty for a
  // moment on every first visit. Fetch those downloads once the current
  // page has settled, so moving between pages shows the page straight away.
  useEffect(() => {
    if (variant !== "app") return;
    const warm = () => {
      import("@/app/(tabs)/home/page").catch(() => {});
      import("@/app/(tabs)/almanac/AlmanacPageContent").catch(() => {});
      import("@/app/(tabs)/journal/JournalClient").catch(() => {});
      import("@/app/(tabs)/dolly/page").catch(() => {});
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) { w.requestIdleCallback(warm); return; }
    const t = window.setTimeout(warm, 1500);
    return () => window.clearTimeout(t);
  }, [variant]);

  return (
    <div
      className="mp-web"
      data-theme={theme}
      style={{
        fontFamily: "var(--wbody)", background: "var(--bg)", color: "var(--fg)",
        // "clip", not "hidden": hidden made this box a scroll container, so the
        // sticky header and any pinned bar inside a page stopped sticking.
        minHeight: "100vh", position: "relative", overflowX: "clip",
      }}
    >
      {/* Background.
          Day is the app's own light-mode graphic, the painted parchment with
          the gold sunburst, planets and moon, laid exactly as the app lays it
          on the page body (globals.css, [data-theme="light"] body): one image
          covering the window from the top, fixed while the page scrolls. It
          used to be the same file tiled at 340px, half-faded and blended in
          as a texture, so none of the drawing showed.
          Night is the app's starry night sky (public/night-sky.webp), laid
          the same way: one picture covering the window, fixed while the page
          scrolls. Taylor asked for it on Dec 16 2026 ("make sure black is the
          star background"); it replaced the felt texture and the dotted
          starfield. */}
      {theme === "day" ? (
        <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", backgroundImage: "var(--felt)", backgroundSize: "cover", backgroundPosition: "center top", backgroundRepeat: "no-repeat" }} />
      ) : (
        <div className="web-sky" aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", backgroundColor: "#05070d", backgroundImage: "url('/night-sky.webp')", backgroundSize: "cover", backgroundPosition: "center top", backgroundRepeat: "no-repeat" }} />
      )}

      {/* Keep account actions visible when a desktop window narrows after load. */}
      <style>{`
        .mp-web .mp-top-row {
          max-width: 1240px; margin: 0 auto; padding: 0 32px; min-height: 76px;
          display: flex; align-items: center; gap: 28px; flex-wrap: wrap;
        }
        .mp-web .mp-top-row > nav {
          display: flex; align-items: center; gap: clamp(14px, 1.6vw, 26px); margin-left: 14px; flex: 1;
        }
        .mp-web .mp-top-row a { white-space: nowrap; }
        @media (max-width: 1023px) {
          .mp-web .mp-top-row { padding: 10px 18px; gap: 6px 16px; }
          .mp-web .mp-top-row > a:first-child { margin-right: auto; }
          .mp-web .mp-top-row > nav {
            order: 1; flex: 0 0 100%; margin: 0; justify-content: center;
            gap: 4px clamp(12px, 3vw, 26px); flex-wrap: wrap;
          }
          .mp-web .mp-top-row > nav a { padding-block: 6px; }
        }
        @media (max-width: 440px) {
          .mp-web .mp-top-row { padding-inline: 10px; column-gap: 8px; justify-content: center; }
        }
      `}</style>
      {/* zIndex 35, and no stacking context on <main>: the pages this shell
          wraps are mostly the phone's own pages, and their sheets, check-ins
          and paywalls are fixed overlays at z 40 and up. Inside a main with
          its own zIndex they all sat under this header, so its links stayed
          clickable through a modal and the top of every sheet (its Back or
          close button) was hidden. In-page sticky bars are z 30 or lower and
          still slide under the header. */}
      <header style={{ position: "sticky", top: 0, zIndex: 35, backdropFilter: "blur(14px)", background: "var(--topbar)", borderBottom: "1px solid var(--hair)" }} data-app-header>
        <div className="mp-top-row">
          <Wordmark initial={variant === "app" ? "/home" : "/"} />
          <nav aria-label="Main">
            {/* Signed out (the marketing page), app routes go via /welcome
                with a return path instead of bouncing back to "/". */}
            {NAV.map((n) => (
              <Link
                key={n.key}
                href={variant === "marketing" ? signedOutHref(n.href) : n.href}
                className="mp-nav-link"
                aria-current={n.key === current ? "page" : undefined}
                // Same reset signal the phone's tab bar sends, so clicking the
                // page you're on takes it back to its start (Connections
                // closes the open person or form, as it does on the phone).
                onClick={() => window.dispatchEvent(new CustomEvent("nav:tab-tap", { detail: n.href }))}
                style={{ fontSize: 14.5, fontWeight: 500, color: n.key === current ? "var(--fg)" : "var(--fg2)" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          {variant === "marketing" ? (
            <>
              <Link href="/welcome?mode=signin" style={{ fontSize: 14, fontWeight: 600, color: "var(--fg2)", flex: "0 0 auto" }}>Log in</Link>
              <Link href="/onboarding" style={{ flex: "0 0 auto", fontSize: 14, fontWeight: 700, letterSpacing: "0.01em", padding: "11px 20px", borderRadius: 999, background: "var(--brass)", color: "var(--btn-ink)" }}>Start free</Link>
            </>
          ) : (
            <ProfileMenu />
          )}
        </div>
      </header>

      {/* At least a window's height, so while a page is still loading its
          footer stays at the bottom instead of jumping up under the header
          and back down when the page arrives. That jump was the flicker
          on every page change. */}
      <main style={{ position: "relative", minHeight: "calc(100vh - 77px)" /* the header's height, WEB_HEADER_PX */ }}>{children}</main>

      {/* ===== FOOTER ===== */}
      {hideFooter ? null : <FullFooter signedIn={variant !== "marketing"} />}
    </div>
  );
}

/**
 * The support address, as published in Privacy and Terms.
 *
 * Kept here as one constant so the footer cannot drift from the two legal
 * pages that tell people where to write.
 */
const SUPPORT_EMAIL = "mappedastrology@gmail.com";

const FOOT_COLS = [
  { head: "Read", links: [ { label: "Blog", href: "/blog" }, { label: "Glossary", href: "/glossary" }, { label: "Holidays and rituals", href: "/holidays" }, { label: "Learn your chart", href: "/astrology" }, { label: "Mapped Weekly", href: "/newsletter" } ] },
  { head: "Explore", links: [ { label: "Almanac", href: "/almanac" }, { label: "Connections", href: "/maps" }, { label: "Learn", href: "/library" }, { label: "Tarot", href: "/tarot" } ] },
  { head: "Practice", links: [ { label: "Journal", href: "/journal" }, { label: "Ask Dolly", href: "/dolly" }, { label: "Rituals", href: "/learn" }, { label: "Numerology", href: "/numerology" } ] },
  // "About" was href="/" too — a self-link from the page it sits on. It points
  // at the section that actually explains what Mapped is. "Help" goes to the
  // same address as Contact rather than to Dolly, which is a paid feature a
  // signed-out visitor cannot reach and would not be help anyway.
  // "Log in" went to /onboarding, which is sign-up; it matches the header now.
  { head: "Company", links: [ { label: "About", href: "/#features" }, { label: "The app", href: "/home" }, { label: "Help", href: `mailto:${SUPPORT_EMAIL}` }, { label: "Log in", href: "/welcome?mode=signin" } ] },
];

function FullFooter({ signedIn = false }: { signedIn?: boolean }) {
  // "Made under a waxing gibbous moon" was printed whatever the Moon was doing.
  const moon = useTonightMoon();
  const phaseWords = moon ? moon.label.replace(/ Moon$/, "").toLowerCase() : null;
  return (
    <footer style={{ position: "relative", zIndex: 10, borderTop: "1px solid var(--hair)", background: "var(--bg2)" }}>
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "60px 32px 30px", display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr 1fr 1fr", gap: 32 }}>
        <div>
          <div style={{ fontFamily: "var(--wordmark)", fontSize: 28, color: "var(--fg)", marginBottom: 12 }}>
            <span style={{ fontStyle: "italic" }}>mapp</span><span style={{ fontWeight: 700 }}>ed.</span>
          </div>
          <p style={{ fontSize: 14.5, lineHeight: 1.6, color: "var(--muted)", maxWidth: 260, margin: 0 }}>
            An almanac for the modern sky-watcher. Read the sky, then trust yourself.
          </p>
        </div>
        {FOOT_COLS.map((fc) => ({
          ...fc,
          // Signed in, "Log in" makes no sense; Account takes its place.
          links: signedIn ? fc.links.map((l) => (l.label === "Log in" ? { label: "Account", href: "/account" } : l)) : fc.links,
        })).map((fc) => (
          <div key={fc.head}>
            <p style={{ fontFamily: "var(--font-ui)", fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 700, color: "var(--faint)", margin: "0 0 16px" }}>{fc.head}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
              {/* mailto: is not a route, so it goes through a plain anchor —
                  next/link would try to prefetch and client-navigate it. */}
              {fc.links.map((l) => (
                l.href.startsWith("mailto:")
                  ? <a key={l.label} href={l.href} style={{ fontSize: 14.5, color: "var(--fg2)" }}>{l.label}</a>
                  : <Link key={l.label} href={signedIn ? l.href : signedOutHref(l.href)} style={{ fontSize: 14.5, color: "var(--fg2)" }}>{l.label}</Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: signedIn ? "22px 32px 80px" : "22px 32px", borderTop: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <span style={{ fontFamily: "var(--font-ui)", fontSize: 13.5, color: "var(--faint)" }}>© 2026 Mapped.{phaseWords ? ` Made under a ${phaseWords} moon.` : ""}</span>
        <div style={{ display: "flex", gap: 22 }}>
          <Link href="/privacy" style={{ fontFamily: "var(--font-ui)", fontSize: 13.5, color: "var(--faint)" }}>Privacy</Link>
          <Link href="/terms" style={{ fontFamily: "var(--font-ui)", fontSize: 13.5, color: "var(--faint)" }}>Terms</Link>
          <Link href="/delete-account" style={{ fontFamily: "var(--font-ui)", fontSize: 13.5, color: "var(--faint)" }}>Delete account</Link>
          {/*
            A mailto, not href="/".
            Both "Contact" and "About" pointed at the homepage, so from the
            homepage — which is where the footer mostly gets read — clicking
            Contact did nothing at all. There is no contact route in the
            bundle, the sitemap or robots.txt, and never was. This is the
            address Privacy and Terms already publish, so it is the one people
            are told to use; inventing a second would be worse than the dead
            link.
          */}
          <a href={`mailto:${SUPPORT_EMAIL}`} style={{ fontFamily: "var(--font-ui)", fontSize: 13.5, color: "var(--faint)" }}>Contact</a>
        </div>
      </div>
    </footer>
  );
}

export function CompactFooter({ tagline = "Read the sky, then trust yourself." }: { tagline?: string }) {
  return (
    <footer style={{ position: "relative", zIndex: 10, borderTop: "1px solid var(--hair)", background: "var(--bg2)" }}>
      {/* The extra bottom padding keeps this line above the floating
          bug-report button (bottom-left, lg:bottom-6) on signed-in pages. */}
      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "34px 32px 80px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <span style={{ fontFamily: "var(--font-ui)", fontSize: 13.5, color: "var(--faint)" }}>© 2026 Mapped. {tagline}</span>
        <HomeLink initial="/home" style={{ fontSize: 14, fontWeight: 600, color: "var(--fg2)" }}>← Back to home</HomeLink>
      </div>
    </footer>
  );
}
