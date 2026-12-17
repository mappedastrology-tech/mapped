"use client";

/**
 * DesktopWebRoute — renders the desktop `web` variant of a page on lg+ and the
 * existing mobile component below lg. Used for feature routes that live outside
 * the (tabs) group (e.g. /library), where the tabs layout's web branch can't
 * reach. SSR + first paint render the mobile component (no hydration mismatch);
 * the effect swaps to the web page on desktop.
 */

import { useIsDesktop, useLayoutKnown } from "@/lib/useIsDesktop";

export default function DesktopWebRoute({
  web,
  mobile,
}: {
  web: React.ReactNode;
  mobile: React.ReactNode;
}) {
  const isDesktop = useIsDesktop();
  const known = useLayoutKnown();
  if (isDesktop) return <>{web}</>;
  // First paint of a visit, before the browser has said what it is: the phone
  // view is drawn (it is what the server sent, and what search engines read)
  // but kept out of sight on wide screens, so a laptop no longer sees it flash
  // up before the laptop page. Phones show it at once; `contents` leaves the
  // page's own layout untouched.
  // The wrapper stays once the answer is in, so the phone page is not remounted.
  return <div className={known ? "contents" : "contents lg:hidden"}>{mobile}</div>;
}
