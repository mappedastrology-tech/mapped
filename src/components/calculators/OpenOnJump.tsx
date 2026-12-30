"use client";

/** Opens a folded part of the page when a link jumps to it. */
import { useEffect } from "react";

const openPart = (hash: string) => {
  const el = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  if (el instanceof HTMLDetailsElement) el.open = true;
};

export default function OpenOnJump() {
  useEffect(() => {
    openPart(location.hash);
    const onHash = () => openPart(location.hash);
    // A second tap on the same link doesn't change the address, so listen for the tap too.
    const onClick = (e: MouseEvent) => { const a = (e.target as Element | null)?.closest?.('a[href^="#"]'); if (a) openPart(a.getAttribute("href")!); };
    addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => { removeEventListener("hashchange", onHash); document.removeEventListener("click", onClick); };
  }, []);
  return null;
}
