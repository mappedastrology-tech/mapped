"use client";

/**
 * Marks the jump link for the part of the page being read, in the pinned
 * contents row on holiday posts and the side list on chart lessons and
 * glossary pages. The links themselves are plain #anchors, so they work
 * without this.
 */
import { useEffect } from "react";

export default function JumpSpy() {
  useEffect(() => {
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".mw-toc a[href^='#'], .mw-aside nav a[href^='#']"));
    if (!links.length) return;
    // 0 is a real value now the header scrolls away, so only fall back when unset.
    const stick = () => {
      const v = parseFloat(getComputedStyle(document.querySelector(".mw") || document.body).getPropertyValue("--mw-stick"));
      return Number.isFinite(v) ? v : 64;
    };
    const onScroll = () => {
      let cur: HTMLAnchorElement | null = null;
      for (const a of links) {
        const t = document.getElementById(decodeURIComponent(a.hash.slice(1)));
        if (t && t.getBoundingClientRect().top < stick() + 90) cur = a;
      }
      links.forEach((a) => a.setAttribute("aria-current", String(a === cur)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return null;
}
