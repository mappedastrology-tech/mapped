"use client";

/**
 * Library layout — wraps all /library/* screens (Learn + the lookup Library) in
 * the same app shell as the main tabs.
 *
 * The top bar lives here rather than in each page. It used to be rendered by
 * Library Home and the reference screen only, so a course, a lesson and the
 * final test each dropped it — you tapped into a lesson and the app's own
 * header vanished, leaving a bare close button on a page that no longer looked
 * like Mapped. The bottom navigation was always here; now both bars are, on
 * every screen under /library, the same as every other page in the app.
 *
 * Inside the scroll container, exactly as in (tabs)/layout: TopBar is
 * `sticky top-0` and stays put while the lesson scrolls under it.
 *
 * DESKTOP (lg+, not the native app): every page under /library except the
 * Library home is wrapped in the desktop web shell (WebEmbed), with its top
 * nav and footer. Those pages used to fall back to the phone layout on a
 * desktop browser — a narrow column, no desktop nav, a lesson progress bar
 * running the full 1440px. The home (/library) already renders its own
 * desktop page (WebLibrary, via DesktopWebRoute), so it is left alone here to
 * avoid a shell inside a shell. The reading width for these pages is set in
 * globals.css under `.mp-web .lib-felt`.
 */

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import WebEmbed from "@/components/web/WebEmbed";
import { flushUnsaved } from "@/lib/learn/progress";
import { useIsDesktop, useLayoutKnown } from "@/lib/useIsDesktop";

export default function LibraryLayout({ children }: { children: React.ReactNode }) {
  const isDesktop = useIsDesktop();
  const known = useLayoutKnown();
  const pathname = usePathname() ?? "";
  const isHome = pathname === "/library" || pathname === "/library/";

  // A lesson that couldn't be saved is tried again as soon as there is a
  // chance: on the next Learn screen, or when the connection returns.
  useEffect(() => {
    const flush = () => { void flushUnsaved(); };
    flush();
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, [pathname]);

  const scroller = useRef<HTMLDivElement>(null);
  const shownPath = useRef(pathname);

  // The top bar's height, for anything that sticks underneath it.
  useEffect(() => {
    const box = scroller.current;
    const bar = box?.querySelector("header");
    if (!box || !bar || typeof ResizeObserver === "undefined") return;
    const measure = () => box.style.setProperty("--lib-topbar", `${bar.offsetHeight}px`);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(bar);
    return () => watch.disconnect();
  }, [isDesktop]);

  /**
   * Start each new screen at its top, and put keyboard and screen-reader focus
   * on its heading.
   *
   * Next scrolls a new page into view, but here the page scrolls inside this
   * box with the top bar stuck over it, so "into view" left the first 60px —
   * a lesson's close button and progress bar — hidden behind the bar. And
   * focus was left on a button that no longer existed, which drops it back to
   * the top of the document on every "Next lesson".
   */
  useEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    scroller.current?.scrollTo({ top: 0 });
    const heading = document.querySelector<HTMLElement>("main h1, main h2");
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [pathname]);

  if (isDesktop && !isHome) {
    return (
      <WebEmbed current="library" maxWidth={760} footerTagline="Learn it plainly, at your own pace.">
        {children}
      </WebEmbed>
    );
  }

  if (isDesktop && isHome) return <>{children}</>;

  return (
    // On the first paint of a visit a laptop doesn't know it's a laptop yet;
    // keep the phone frame out of sight there instead of flashing it.
    <div className={known ? "flex flex-col h-dvh" : "flex flex-col h-dvh lg:invisible"}>
      <div ref={scroller} className="lib-scroll relative flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <TopBar />
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
