/**
 * Where someone lands right after signing out.
 *
 * The phone app (installed, or a phone-sized browser) lands on its sign-in
 * screen, /welcome, as an app should. A laptop browser lands on the website's
 * front page instead: /welcome is drawn for a phone, so on a laptop signing out
 * dropped people on a narrow phone screen in the middle of a wide window
 * (Taylor, Dec 17 2026). The front page has "Log in" for coming back.
 */

import { isInstalledApp } from "@/lib/isNativeApp";

export function signedOutLanding(): "/" | "/welcome" {
  if (typeof window === "undefined" || isInstalledApp()) return "/welcome";
  try {
    return window.matchMedia("(min-width: 1024px)").matches ? "/" : "/welcome";
  } catch {
    return "/welcome";
  }
}
