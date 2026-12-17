"use client";

/**
 * The "go home" link behind the Mapped logo, for anyone signed in or not.
 *
 * Signed in, home is the app's Today page (/home). Signed out, it is the
 * website's front page (/).
 *
 * The desktop logo used to point at "/" for everyone. For a signed-in person
 * that meant the website's front page painted first, then HomeRedirect moved
 * them on to /home, so clicking the logo flashed a marketing page they never
 * otherwise see before landing somewhere else (Taylor, Dec 17 2026). Linking
 * straight to the right page skips that detour.
 *
 * `initial` is what the link points at until the session check answers, which
 * reads from this browser's own storage and takes a moment at most: "/home"
 * inside the app, "/" on the website.
 */

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export function homeHrefFor(signedIn: boolean): "/" | "/home" {
  return signedIn ? "/home" : "/";
}

export function useHomeHref(initial: "/" | "/home" = "/"): "/" | "/home" {
  const [href, setHref] = useState<"/" | "/home">(initial);
  useEffect(() => {
    let alive = true;
    let unsubscribe: (() => void) | undefined;
    try {
      supabase.auth
        .getSession()
        .then(({ data: { session } }) => { if (alive) setHref(homeHrefFor(!!session?.user)); })
        .catch(() => { /* can't tell: keep the initial link */ });
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (alive) setHref(homeHrefFor(!!session?.user));
      });
      unsubscribe = () => data.subscription.unsubscribe();
    } catch {
      // Supabase not configured (a preview without keys): keep the initial link.
    }
    return () => { alive = false; unsubscribe?.(); };
  }, []);
  return href;
}

export default function HomeLink({
  initial = "/",
  children,
  ...rest
}: { initial?: "/" | "/home"; children: React.ReactNode } & Omit<React.ComponentProps<typeof Link>, "href">) {
  const href = useHomeHref(initial);
  return <Link href={href} {...rest}>{children}</Link>;
}
