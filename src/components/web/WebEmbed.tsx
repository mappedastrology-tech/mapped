"use client";

/**
 * WebEmbed — wraps an existing mobile page component in the shared web shell
 * for the desktop experience. The wrapped content keeps its own real data and
 * logic; it themes correctly because the app's --background/--foreground tokens
 * follow the same html data-theme the web shell is unified with.
 *
 * Used for every signed-in desktop page except Learn's home, so the website
 * and the phone app run the same code.
 *
 * `fill` is for a page that owns its own scrolling (Dolly's chat: the thread
 * scrolls inside a fixed frame and the composer stays pinned). It gets
 * exactly the window's height under the header, and no footer, which is
 * what the phone's tabs layout gives it (see `ownsScroll` there). Left to grow,
 * the thread would push the composer off the bottom of the page.
 */

import WebShell, { useWebTheme, type WebNavKey } from "./WebShell";

/** WebShell's header: its 76px row plus the 1px border under it. */
export const WEB_HEADER_PX = 77;

export default function WebEmbed({
  current = "none",
  maxWidth = 900,
  footerTagline,
  fill = false,
  children,
}: {
  current?: WebNavKey | "none";
  maxWidth?: number;
  footerTagline?: string;
  fill?: boolean;
  children: React.ReactNode;
}) {
  const { theme, toggle } = useWebTheme();
  return (
    <WebShell current={current as WebNavKey} theme={theme} onToggleTheme={toggle} footerTagline={footerTagline} hideFooter={fill}>
      {fill ? (
        <div style={{ maxWidth, margin: "0 auto", padding: "0 20px", height: `calc(100dvh - ${WEB_HEADER_PX}px)`, display: "flex", flexDirection: "column" }}>
          {children}
        </div>
      ) : (
        <div style={{ maxWidth, margin: "0 auto", padding: "8px 20px 48px" }}>{children}</div>
      )}
    </WebShell>
  );
}
