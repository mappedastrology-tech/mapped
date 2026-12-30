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
    // On laptops several sections share a row, so a section only takes over
    // when it starts lower than the one before it, and a tapped link stays
    // marked while the page scrolls to it.
    const mark = (cur: HTMLAnchorElement | null) => {
      links.forEach((a) => a.setAttribute("aria-current", String(a === cur)));
      // A row that runs sideways (the twelve signs on a phone) keeps the marked link in the middle.
      if (cur && toc && toc.scrollWidth > toc.clientWidth + 4) toc.scrollTo({ left: cur.offsetLeft - (toc.clientWidth - cur.offsetWidth) / 2 });
    };
    let hold = 0;
    const onScroll = () => {
      if (Date.now() < hold) return;
      let cur: HTMLAnchorElement | null = null;
      let curTop = -Infinity;
      for (const a of links) {
        const t = document.getElementById(decodeURIComponent(a.hash.slice(1)));
        if (!t) continue;
        const top = t.getBoundingClientRect().top;
        if (top < line() && top > curTop + 4) { cur = a; curTop = top; }
      }
      mark(cur);
    };
    const onClick = (e: Event) => { hold = Date.now() + 900; mark(e.currentTarget as HTMLAnchorElement); };
    links.forEach((a) => a.addEventListener("click", onClick));
    measure();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      links.forEach((a) => a.removeEventListener("click", onClick));
    };
  }, []);
  return null;
}
