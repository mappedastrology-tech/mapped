"use client";

import { useEffect } from "react";

/**
 * Nothing on the screen gets highlighted while you hold a card.
 *
 * On an iPhone, holding a spot that can't be selected doesn't stop there: the
 * phone reaches for the nearest words that can be, which on the drawing screen
 * are the heading, Back or the menu. So the cards refusing is not enough. While
 * someone is drawing, the whole page refuses (html.hold-still in globals.css).
 * Boxes you type in still work.
 */
let holders = 0;

export function holdStill(): () => void {
  let done = false;
  if (holders++ === 0) document.documentElement.classList.add("hold-still");
  return () => {
    if (done) return;
    done = true;
    if (--holders === 0) document.documentElement.classList.remove("hold-still");
  };
}

/** Keeps the page still for as long as `on` is true: the screens you draw on. */
export function useHoldStill(on: boolean) {
  useEffect(() => {
    if (!on) return;
    window.getSelection()?.removeAllRanges();
    return holdStill();
  }, [on]);
}

/**
 * Everywhere else a card or the menu can be held (Home, a finished reading),
 * the page only goes still while the finger is down.
 */
export function useHoldGuard() {
  useEffect(() => {
    let release: (() => void) | null = null;
    let timer = 0;
    const onCard = (e: Event) => e.target instanceof Element && !!e.target.closest(".card-touch");
    const down = (e: TouchEvent) => {
      if (!onCard(e)) return;
      window.clearTimeout(timer);
      release ??= holdStill();
    };
    const up = (e: TouchEvent) => {
      if (!release || e.touches.length) return;
      // A moment longer than the finger, so the phone's own hold has given up.
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { release?.(); release = null; }, 350);
    };
    // Android's "open image" menu on a held card. A mouse's right click stays.
    const menu = (e: Event) => {
      if (onCard(e) && (e as PointerEvent).pointerType === "touch") e.preventDefault();
    };
    const opts = { capture: true, passive: true } as const;
    document.addEventListener("touchstart", down, opts);
    document.addEventListener("touchend", up, opts);
    document.addEventListener("touchcancel", up, opts);
    document.addEventListener("contextmenu", menu, true);
    return () => {
      document.removeEventListener("touchstart", down, opts);
      document.removeEventListener("touchend", up, opts);
      document.removeEventListener("touchcancel", up, opts);
      document.removeEventListener("contextmenu", menu, true);
      window.clearTimeout(timer);
      release?.();
    };
  }, []);
}
