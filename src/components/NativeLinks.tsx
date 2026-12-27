"use client";

/**
 * Links, inside the iPhone and Android apps.
 *
 * Two kinds of link that work on the website did nothing, or the wrong thing,
 * in the apps:
 *
 *  - Terms and Privacy open in a new tab on the web. The iPhone app hands a
 *    new-tab address to the system, which can't open an address inside our
 *    app, so the tap did nothing. Android loaded it over the app and landed on
 *    the front door, losing a half-filled sign-up form.
 *  - The blog, glossary, holidays, lessons and free tarot pull are pages of
 *    the website only (scripts/build-app.mjs leaves them out of the app), so
 *    "Blog" in the menu went Home.
 *
 * Both now open the website's page in the app's browser sheet, with Done to
 * come straight back. Any other plain link inside the app moves between
 * screens without starting the app again. On the website this does nothing.
 */

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isNativeApp } from "@/lib/isNativeApp";
import { sitePageFor } from "@/lib/siteUrl";

export default function NativeLinks() {
  const router = useRouter();
  useEffect(() => {
    if (!isNativeApp()) return;
    const linkOf = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.hasAttribute("download")) return null;
      const url = new URL(a.href, window.location.href);
      return url.origin === window.location.origin ? url : null;
    };
    // Before the page's own link handling, which would go looking for the page here.
    const early = (e: MouseEvent) => {
      const url = linkOf(e);
      const page = url && sitePageFor(url);
      if (!page) return;
      e.preventDefault();
      e.stopPropagation();
      void import("@capacitor/browser").then(({ Browser }) => Browser.open({ url: page }));
    };
    // After it: a plain link nobody handled.
    const late = (e: MouseEvent) => {
      if (e.defaultPrevented) return;
      const url = linkOf(e);
      if (!url || (url.hash && url.pathname === window.location.pathname)) return;
      e.preventDefault();
      router.push(`${url.pathname}${url.search}${url.hash}`);
    };
    document.addEventListener("click", early, true);
    window.addEventListener("click", late);
    return () => {
      document.removeEventListener("click", early, true);
      window.removeEventListener("click", late);
    };
  }, [router]);
  return null;
}
