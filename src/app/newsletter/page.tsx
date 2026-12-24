"use client";

/**
 * /newsletter — the week-ahead email's own page.
 *
 *   no token                 the sign-up form
 *   ?state=confirmed&token   "You're in", and their signs to check
 *   ?state=unsubscribed&token "You're off the list", with a way back
 *   ?token                   change my signs (the link in every email)
 *   ?state=bad-link          the link didn't match anyone
 *
 * Everything here is fetched from the API, so it works in the static app
 * build as well as on the website.
 */

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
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
  const token = params.get("token");
  const state = params.get("state");
  const [me, setMe] = useState<Me | null>(null);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    if (!token) return;
    fetch(apiUrl(`/api/newsletter/manage?token=${encodeURIComponent(token)}`))
      .then((r) => (r.ok ? r.json() : null)).then((j) => setMe(j)).catch(() => setMe(null));
  }, [token]);

  async function save(resubscribe = false) {
    if (!me || !token) return;
    setSaved("");
    const res = await fetch(apiUrl("/api/newsletter/manage"), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, sun: me.sun, moon: me.moon, rising: me.rising, first_name: me.first_name, resubscribe }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { setMe({ ...me, status: j.status }); setSaved(resubscribe ? "You're back on the list." : "Saved."); }
    else setSaved(j.error || "That didn't save. Please try again.");
  }

  const title =
    state === "confirmed" ? "You're in." :
    state === "unsubscribed" ? "You're off the list." :
    state === "bad-link" ? "That link didn't work." :
    token ? "Your week-ahead email" : "Mapped Weekly, in your inbox";
  const sub =
    state === "confirmed" ? "Your first week ahead arrives with the next issue. If you know your Sun, Moon or Rising, add them below and part of each email will be written for your signs. You can skip this." :
    state === "unsubscribed" ? "You won't get any more weekly emails. If that was a mistake, you can come back below." :
    state === "bad-link" ? "It may be old or cut off. You can sign up again below and we'll send a fresh link." :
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
              <a href={apiUrl(`/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`)} className="block mt-4 text-center text-[13px] underline" style={{ color: "var(--foreground-muted)" }}>
                Unsubscribe
              </a>
            )}
            {saved && <p className="mt-3 text-center text-[14px]" style={{ color: "var(--brass)" }}>{saved}</p>}
          </section>
        ) : (
          <div className="mt-6"><SubscribeForm tone="light" source="newsletter-page" heading={false} /></div>
        )}
      </div>
    </main>
  );
}
