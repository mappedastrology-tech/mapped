"use client";

/**
 * /admin/blog — read, edit and publish each week's week-ahead post.
 *
 * Only the accounts in src/lib/admin.ts can use it; the server enforces that
 * and answers everyone else with a plain "not found".
 *
 * The Saturday job leaves a draft here. Nothing is public, and nothing is
 * emailed, until Publish is pressed. The Sunday email goes out only for a
 * published post, and only once sending is switched on in Netlify.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { authedFetch } from "@/lib/authedFetch";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

interface Section { at: string; heading: string; plainName: string; body: string; who?: string; whoSigns?: string[] }
interface Post {
  id: string; slug: string; week_start: string; title: string; dek: string; intro: string;
  sections: Section[]; signs: Record<string, string>; dates_to_know: string[];
  status: "draft" | "published"; published_at: string | null; updated_at: string;
}
interface Data {
  posts: Post[]; subscribers: { active: number; pending: number }; email: { missing: string[]; sendingOn: boolean };
  sources: { name: string; total: number; confirmed: number }[]; weeks: { week: string; count: number }[];
}

const card = { background: "var(--background-card)", border: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" };
const input = "mt-1 w-full rounded-lg px-3 py-2.5 text-[15px] text-foreground outline-none";

export default function AdminBlogPage() {
  const [gate, setGate] = useState<"checking" | "denied" | "ok">("checking");
  const [data, setData] = useState<Data | null>(null);
  const [edit, setEdit] = useState<Post | null>(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [test, setTest] = useState({ sun: "Scorpio", moon: "Scorpio", rising: "Aries" });
  const [confirmPublish, setConfirmPublish] = useState(false);

  const load = useCallback(async () => {
    const res = await authedFetch("/api/admin/blog");
    if (!res.ok) { setGate("denied"); return; }
    const d = (await res.json()) as Data;
    setData(d);
    setGate("ok");
    setEdit((cur) => (cur ? d.posts.find((p) => p.id === cur.id) ?? null : d.posts[0] ?? null));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(action: string, extra: Record<string, unknown> = {}) {
    setBusy(action); setMsg("");
    try {
      const res = await authedFetch("/api/admin/blog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...extra }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) setMsg(j.error || "That didn't work.");
      else if (action === "test-email") setMsg(`Sent a test to ${j.to}.`);
      else if (action === "draft") setMsg(j.created ? "Next week's draft is ready below." : `Nothing new: ${j.reason}.`);
      else setMsg("Saved.");
      await load();
    } finally { setBusy(""); setConfirmPublish(false); }
  }

  if (gate === "checking") return <main className="min-h-screen" style={{ background: "var(--background)" }} />;
  if (gate === "denied") {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center" style={{ background: "var(--background)" }}>
        <p className="text-foreground text-[15px]">This page doesn&rsquo;t exist.</p>
        <Link href="/home" className="mt-3 text-[13px] underline underline-offset-2" style={{ color: "var(--brass)" }}>Go home</Link>
      </main>
    );
  }

  const set = (patch: Partial<Post>) => setEdit((p) => (p ? { ...p, ...patch } : p));
  const save = () => edit && act("save", {
    id: edit.id, title: edit.title, dek: edit.dek, intro: edit.intro,
    sections: edit.sections, signs: edit.signs, dates_to_know: edit.dates_to_know,
  });

  return (
    <main className="min-h-screen px-5 pt-10 pb-24" style={{ background: "var(--background)" }}>
      <div className="max-w-2xl mx-auto">
        <Link href="/account" className="text-[12px] underline underline-offset-2" style={{ color: "var(--foreground-muted)" }}>← Account</Link>
        <h1 className="mt-4 text-[30px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>The week ahead</h1>
        <p className="mt-1 text-[14px]" style={{ color: "var(--foreground-muted)" }}>
          A draft is written every Saturday morning. Read it, fix anything, and press Publish. The Sunday email only goes out for a published post.
        </p>
        <Link href="/admin/glossary" className="mt-2 inline-block text-[14px] underline underline-offset-2" style={{ color: "var(--brass)" }}>Glossary explainers →</Link>
        <Link href="/admin/guides" className="mt-2 ml-4 inline-block text-[14px] underline underline-offset-2" style={{ color: "var(--brass)" }}>Holidays and chart lessons →</Link>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl px-4 py-3" style={card}>
            <div className="text-[12px]" style={{ color: "var(--foreground-muted)" }}>Subscribers</div>
            <div className="text-[26px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{data?.subscribers.active ?? 0}</div>
            <div className="text-[12px]" style={{ color: "var(--foreground-faint)" }}>{data?.subscribers.pending ?? 0} haven&rsquo;t confirmed yet</div>
          </div>
          <div className="rounded-xl px-4 py-3" style={card}>
            <div className="text-[12px]" style={{ color: "var(--foreground-muted)" }}>Sunday email</div>
            <div className="text-[18px] mt-1 text-foreground">{data?.email.sendingOn ? "On" : "Off"}</div>
            <div className="text-[12px]" style={{ color: "var(--foreground-faint)" }}>
              {data?.email.missing.length ? `Still needs ${data.email.missing.join(", ")}.` : "Email is set up."}
            </div>
          </div>
        </div>

        {data && data.weeks.length > 0 && (
          <div className="mt-3 rounded-xl px-4 py-3" style={card}>
            <div className="text-[12px]" style={{ color: "var(--foreground-muted)" }}>New sign-ups each week</div>
            <div className="mt-2 flex items-end gap-1 h-20">
              {data.weeks.map((w) => {
                const max = Math.max(...data.weeks.map((x) => x.count), 1);
                return <div key={w.week} title={`Week of ${w.week}: ${w.count}`} className="flex-1 rounded-t" style={{ height: `${Math.max(4, (w.count / max) * 100)}%`, background: "var(--brass)" }} />;
              })}
            </div>
            <div className="mt-1 flex justify-between text-[11px]" style={{ color: "var(--foreground-faint)" }}>
              <span>Week of {data.weeks[0].week}</span><span>This week: {data.weeks[data.weeks.length - 1].count}</span>
            </div>
          </div>
        )}
        {data && data.sources.length > 0 && (
          <div className="mt-3 rounded-xl px-4 py-3" style={card}>
            <div className="text-[12px]" style={{ color: "var(--foreground-muted)" }}>Where sign-ups came from</div>
            <table className="mt-2 w-full text-[13px] text-foreground">
              <thead><tr style={{ color: "var(--foreground-faint)" }}><th className="text-left font-normal">Source and campaign</th><th className="text-right font-normal">Signed up</th><th className="text-right font-normal">Confirmed</th></tr></thead>
              <tbody>{data.sources.map((s) => (
                <tr key={s.name}><td className="py-1">{s.name}</td><td className="text-right">{s.total}</td><td className="text-right">{s.confirmed}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          {data?.posts.map((p) => (
            <button key={p.id} onClick={() => setEdit(p)} className="rounded-full px-3 py-1.5 text-[13px]"
              style={{ ...card, outline: edit?.id === p.id ? "2px solid var(--brass)" : "none", color: "var(--foreground)" }}>
              Week of {p.week_start} · {p.status === "published" ? "Published" : "Draft"}
            </button>
          ))}
          <button onClick={() => act("draft")} disabled={!!busy} className="rounded-full px-3 py-1.5 text-[13px]" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>
            {busy === "draft" ? "Writing… (about a minute)" : "Write next week's draft now"}
          </button>
        </div>
        {msg && <p className="mt-3 text-[13px]" style={{ color: "var(--brass)" }}>{msg}</p>}

        {edit && (
          <section className="mt-6 rounded-2xl p-4" style={card}>
            <label className="block"><span className="text-[12px]" style={{ color: "var(--foreground-secondary)" }}>Title</span>
              <input className={input} style={card} value={edit.title} onChange={(e) => set({ title: e.target.value })} /></label>
            <label className="block mt-3"><span className="text-[12px]" style={{ color: "var(--foreground-secondary)" }}>One-line summary</span>
              <textarea rows={2} className={input} style={card} value={edit.dek} onChange={(e) => set({ dek: e.target.value })} /></label>
            <label className="block mt-3"><span className="text-[12px]" style={{ color: "var(--foreground-secondary)" }}>Intro</span>
              <textarea rows={4} className={input} style={card} value={edit.intro} onChange={(e) => set({ intro: e.target.value })} /></label>

            {edit.sections.map((s, i) => (
              <div key={s.at + i} className="mt-4 pt-4" style={{ borderTop: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
                <div className="text-[12px]" style={{ color: "var(--brass)" }}>
                  {new Date(s.at).toLocaleString("en-US", { timeZone: "America/Chicago", weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} Central
                </div>
                <input className={input} style={card} value={s.heading} onChange={(e) => set({ sections: edit.sections.map((x, j) => j === i ? { ...x, heading: e.target.value } : x) })} />
                <input className={input} style={card} value={s.plainName} onChange={(e) => set({ sections: edit.sections.map((x, j) => j === i ? { ...x, plainName: e.target.value } : x) })} />
                <textarea rows={4} className={input} style={card} value={s.body} onChange={(e) => set({ sections: edit.sections.map((x, j) => j === i ? { ...x, body: e.target.value } : x) })} />
                {s.whoSigns?.length ? <p className="mt-2 text-[12px]" style={{ color: "var(--foreground-secondary)" }}>Who feels it most: {s.whoSigns.join(", ")}</p> : null}
                {s.who !== undefined && <textarea rows={2} className={input} style={card} value={s.who} onChange={(e) => set({ sections: edit.sections.map((x, j) => j === i ? { ...x, who: e.target.value } : x) })} />}
              </div>
            ))}

            <h2 className="mt-6 text-[20px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Each sign&rsquo;s week</h2>
            {SIGNS.map((sign) => (
              <label key={sign} className="block mt-3"><span className="text-[12px]" style={{ color: "var(--foreground-secondary)" }}>{sign}</span>
                <textarea rows={3} className={input} style={card} value={edit.signs[sign] ?? ""} onChange={(e) => set({ signs: { ...edit.signs, [sign]: e.target.value } })} /></label>
            ))}

            <h2 className="mt-6 text-[20px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Dates to know (for the email)</h2>
            <textarea rows={5} className={input} style={card} value={edit.dates_to_know.join("\n")}
              onChange={(e) => set({ dates_to_know: e.target.value.split("\n") })} />
            <p className="text-[12px] mt-1" style={{ color: "var(--foreground-faint)" }}>One per line.</p>

            <div className="mt-6 flex flex-wrap gap-2 items-center">
              <button onClick={save} disabled={!!busy} className="rounded-full px-4 py-2 text-[14px]" style={{ ...card, color: "var(--foreground)" }}>
                {busy === "save" ? "Saving…" : "Save changes"}
              </button>
              {edit.status === "draft" ? (
                <button onClick={() => (confirmPublish ? act("publish", { id: edit.id }) : setConfirmPublish(true))} disabled={!!busy}
                  className="rounded-full px-4 py-2 text-[14px]" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>
                  {confirmPublish ? "Tap again to publish it on the blog" : "Publish"}
                </button>
              ) : (
                <button onClick={() => act("unpublish", { id: edit.id })} disabled={!!busy} className="rounded-full px-4 py-2 text-[14px]" style={{ ...card, color: "var(--foreground)" }}>
                  Take it down
                </button>
              )}
              {edit.status === "published" && (
                <Link href={`/blog/${edit.slug}`} className="text-[13px] underline" style={{ color: "var(--brass)" }}>See it on the blog</Link>
              )}
            </div>
            <p className="mt-2 text-[12px]" style={{ color: "var(--foreground-faint)" }}>Save your edits before you publish.</p>

            <div className="mt-6 pt-4" style={{ borderTop: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
              <div className="text-[13px] text-foreground">Email yourself a test of this week&rsquo;s email</div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(["sun", "moon", "rising"] as const).map((k) => (
                  <label key={k} className="text-[12px]" style={{ color: "var(--foreground-secondary)" }}>{k[0].toUpperCase() + k.slice(1)}
                    <select className={input} style={card} value={test[k]} onChange={(e) => setTest({ ...test, [k]: e.target.value })}>
                      {SIGNS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </label>
                ))}
              </div>
              <button onClick={() => act("test-email", { id: edit.id, ...test })} disabled={!!busy} className="mt-3 rounded-full px-4 py-2 text-[14px]" style={{ ...card, color: "var(--foreground)" }}>
                {busy === "test-email" ? "Sending…" : "Send the test to my own email"}
              </button>
            </div>
          </section>
        )}
        {data && !data.posts.length && (
          <p className="mt-6 text-[14px]" style={{ color: "var(--foreground-muted)" }}>No posts yet. The first draft arrives on Saturday morning, or press the button above.</p>
        )}
      </div>
    </main>
  );
}
