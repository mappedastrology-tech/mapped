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
    // The pinned row wraps to several lines on phones, so measure it: jumps
    // land just below it and the marked link is the section under it.
    const root = document.querySelector<HTMLElement>(".mw");
    const toc = document.querySelector<HTMLElement>(".mw-toc");
    const line = () => {
      const r = toc?.getBoundingClientRect();
      return r && r.height > 0 ? r.bottom + 40 : stick() + 90;
    };
    const measure = () => {
      const h = toc?.getBoundingClientRect().height ?? 0;
      if (root && h > 0) root.style.setProperty("--mw-toc-h", `${Math.ceil(h) + 16}px`);
    };
    const onScroll = () => {
      let cur: HTMLAnchorElement | null = null;
      for (const a of links) {
        const t = document.getElementById(decodeURIComponent(a.hash.slice(1)));
        if (t && t.getBoundingClientRect().top < line()) cur = a;
      }
      links.forEach((a) => a.setAttribute("aria-current", String(a === cur)));
    };
    measure();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, []);
  return null;
}
