"use client";

/**
 * /newsletter — the week-ahead email's own page.
 *
 *   no token                 the sign-up form
 *   ?state=confirm&token     confirms as it loads, then ?state=confirmed: "You're in" and their signs
 *   ?state=unsubscribe&token unsubscribes as it loads, then ?state=unsubscribed: "You're off the list", with a way back
 *   ?token                   change my signs (the link in every email)
 *   ?state=bad-link          the link didn't match anyone
 *
 * Everything here is fetched from the API, so it works in the static app
 * build as well as on the website.
 */

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import SubscribeForm, { SIGN_NAMES } from "@/components/newsletter/SubscribeForm";
import { apiUrl } from "@/lib/apiBase";

interface Me { email: string; sun: string | null; moon: string | null; rising: string | null; first_name: string | null; status: string }

export default function NewsletterPageWrapper() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-background" />}>
      <NewsletterPage />
    </Suspense>
  );
}

function NewsletterPage() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const asked = params.get("state");
  const [me, setMe] = useState<Me | null>(null);
  const [saved, setSaved] = useState("");
  // "bad-link" when the address matches no one, "offline" when we couldn't ask.
  const [load, setLoad] = useState<"loading" | "ready" | "bad-link" | "offline">("loading");
  const act = asked === "confirm" ? "confirm" : asked === "unsubscribe" ? "unsubscribe" : null;

  const open = useCallback(async () => {
    if (!token) return;
    const t = encodeURIComponent(token);
    setLoad("loading");
    try {
      if (act) {
        const r = await fetch(apiUrl(`/api/newsletter/${act}?token=${t}`), { method: "POST" });
        if (!r.ok) return setLoad(r.status === 404 ? "bad-link" : "offline");
        // The address changes to one that only shows the result, so Back or a
        // refresh can't confirm or unsubscribe a second time.
        return router.replace(`/newsletter?state=${act}${act === "confirm" ? "ed" : "d"}&token=${t}`);
      }
      const r = await fetch(apiUrl(`/api/newsletter/manage?token=${t}`));
      if (!r.ok) return setLoad(r.status === 404 ? "bad-link" : "offline");
      setMe(await r.json());
      setLoad("ready");
    } catch {
      setLoad("offline");
    }
  }, [act, token, router]);
  useEffect(() => { void open(); }, [open]);

  const state = token && load !== "ready" ? load
    : asked === "unsubscribed" && me?.status === "active" ? "back"
    : asked;

  async function save(resubscribe = false) {
    if (!me || !token) return;
    setSaved("");
    try {
      const res = await fetch(apiUrl("/api/newsletter/manage"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, sun: me.sun, moon: me.moon, rising: me.rising, first_name: me.first_name, resubscribe }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) return setSaved(res.status === 404 ? "That link didn't work, so nothing was saved." : "That didn't save. Please try again.");
      setMe({ ...me, status: j.status });
      setSaved(!resubscribe ? "Saved."
        : j.status === "active" ? "You're back on the list."
        : "This address was never confirmed. Sign up again on the weekly email page and we'll send a fresh link.");
    } catch {
      setSaved("That didn't save. Check your internet and try again.");
    }
  }

  const title =
    state === "confirmed" ? "You're in." :
    state === "unsubscribed" ? "You're off the list." :
    state === "bad-link" ? "That link didn't work." :
    state === "back" ? "You're back on the list." :
    state === "loading" ? "One moment" :
    state === "offline" ? "We couldn't reach the list." :
    token ? "Your week-ahead email" : "Mapped Weekly, in your inbox";
  const sub =
    state === "confirmed" ? "Your first week ahead arrives with the next issue. If you know your Sun, Moon or Rising, add them below and part of each email will be written for your signs. You can skip this." :
    state === "unsubscribed" ? "You won't get any more weekly emails. If that was a mistake, you can come back below." :
    state === "bad-link" ? "It may be old or cut off. You can sign up again below and we'll send a fresh link." :
    state === "back" ? "Your weekly email starts again with the next issue." :
    state === "loading" ? "Finding your weekly email settings." :
    state === "offline" ? "Nothing has changed yet. Check your internet and try again." :
    token ? "Change your signs or your name here. It takes effect from the next issue." :
    "Mapped Weekly is starting soon. Each issue covers what's happening in the sky, what it means, and which days it peaks.";

  return (
    <main className="min-h-dvh px-5 py-10" style={{ background: "var(--background)" }}>
      <div className="max-w-md mx-auto">
        <Link href="/blog" className="text-[13px] underline underline-offset-2" style={{ color: "var(--foreground-muted)" }}>← The weekly outlook</Link>
        <h1 className="mt-5 text-[40px] leading-[1.05] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{title}</h1>
        <p className="mt-2 text-[16px]" style={{ color: "var(--foreground-secondary)" }}>{sub}</p>

        {token && me ? (
          <section className="mt-6 rounded-2xl p-5" style={{ background: "var(--background-card)" }}>
            <p className="text-[13px]" style={{ color: "var(--foreground-muted)" }}>Sending to {me.email}</p>
            <label className="block mt-4 text-[12px]" style={{ color: "var(--foreground-secondary)" }}>First name (optional)
              <input value={me.first_name ?? ""} onChange={(e) => setMe({ ...me, first_name: e.target.value })} maxLength={60}
                className="mt-1 w-full rounded-xl px-3.5 py-3 text-[16px] text-foreground outline-none" style={{ background: "var(--background)" }} />
            </label>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(["sun", "moon", "rising"] as const).map((k) => (
                <label key={k} className="block text-[12px]" style={{ color: "var(--foreground-secondary)" }}>{k[0].toUpperCase() + k.slice(1)}
                  <select value={me[k] ?? ""} onChange={(e) => setMe({ ...me, [k]: e.target.value || null })}
                    className="mt-1 w-full rounded-xl px-2.5 py-3 text-[15px] text-foreground outline-none" style={{ background: "var(--background)" }}>
                    <option value="">Not sure</option>
                    {SIGN_NAMES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <button onClick={() => save(false)} className="mt-5 w-full rounded-full py-3.5 text-[16px] font-semibold" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>
              Save my signs
            </button>
            {me.status === "unsubscribed" && (
              <button onClick={() => save(true)} className="mt-3 w-full rounded-full py-3 text-[15px]" style={{ border: "1px solid var(--brass)", color: "var(--brass)" }}>
                Start my weekly email again
              </button>
            )}
            {me.status === "active" && token && (
              <Link href={`/newsletter?state=unsubscribe&token=${encodeURIComponent(token)}`} className="block mt-4 text-center text-[13px] underline" style={{ color: "var(--foreground-muted)" }}>
                Unsubscribe
              </Link>
            )}
            {saved && <p role="status" className="mt-3 text-center text-[14px]" style={{ color: "var(--brass)" }}>{saved}</p>}
          </section>
        ) : state === "loading" ? null : state === "offline" ? (
          <button onClick={() => void open()} className="mt-6 w-full rounded-full py-3.5 text-[16px] font-semibold" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>
            Try again
          </button>
        ) : (
          <div className="mt-6"><SubscribeForm tone="light" source="newsletter-page" heading={false} /></div>
        )}
      </div>
    </main>
  );
}
