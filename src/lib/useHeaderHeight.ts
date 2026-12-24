"use client";

/**
 * The height of the bar pinned to the top of the page: TopBar on a phone, the
 * site header on a laptop. A row that should stay visible while you scroll has
 * to pin itself below that bar (`top: headerHeight`). At `top: 0` it slides
 * underneath and disappears.
 */

import { useEffect, useState } from "react";

export function useHeaderHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const headers = [...document.querySelectorAll<HTMLElement>("[data-app-header]")];
    // The one not on screen (TopBar on a laptop) measures 0.
    const measure = () => setHeight(Math.max(0, ...headers.map((h) => h.offsetHeight)));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    headers.forEach((h) => ro.observe(h));
    return () => ro.disconnect();
  }, []);
  return height;
}
