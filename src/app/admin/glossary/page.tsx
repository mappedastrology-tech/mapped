"use client";

/**
 * /admin/glossary — draft, edit and publish the public glossary explainers.
 *
 * The list of beginner questions comes from lib/blog/explainers. Tapping one
 * has Claude write a draft; nothing is public until Publish is tapped twice.
 * Only the accounts in src/lib/admin.ts can use it.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { authedFetch } from "@/lib/authedFetch";

interface Explainer {
  id: string; slug: string; term: string; title: string; answer: string; dek: string; category: string;
  explainer_sections: { heading: string; body: string }[]; faq: { q: string; a: string }[]; related: string[];
  status: "draft" | "published"; published_at: string | null;
}
interface Starter { term: string; question: string; category: string }
interface Data { explainers: Explainer[]; starters: Starter[]; categories: Record<string, string> }

const card = { background: "var(--background-card)", border: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" };
const input = "mt-1 w-full rounded-lg px-3 py-2.5 text-[15px] text-foreground outline-none";
const muted = { color: "var(--foreground-muted)" };

export default function AdminGlossaryPage() {
  const [gate, setGate] = useState<"checking" | "denied" | "ok">("checking");
  const [data, setData] = useState<Data | null>(null);
  const [edit, setEdit] = useState<Explainer | null>(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [custom, setCustom] = useState("");
  const [confirmPublish, setConfirmPublish] = useState(false);

  const load = useCallback(async (focusSlug?: string) => {
    const res = await authedFetch("/api/admin/blog");
    if (!res.ok) { setGate("denied"); return; }
    const d = (await res.json()) as Data;
    setData(d);
    setGate("ok");
    setEdit((cur) => d.explainers.find((e) => e.slug === (focusSlug ?? cur?.slug)) ?? null);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(action: string, extra: Record<string, unknown> = {}, label = action) {
    setBusy(label); setMsg("");
    try {
      const res = await authedFetch("/api/admin/blog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...extra }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) setMsg(j.error || "That didn't work.");
      else if (action === "draft-explainer") setMsg(j.created ? "The draft is ready below." : `Nothing new: ${j.reason}.`);
      else setMsg("Saved.");
      await load(action === "draft-explainer" ? j.slug : undefined);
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

  const set = (patch: Partial<Explainer>) => setEdit((e) => (e ? { ...e, ...patch } : e));
  const save = () => edit && act("save-explainer", {
    id: edit.id, title: edit.title, answer: edit.answer, dek: edit.dek,
    explainer_sections: edit.explainer_sections, faq: edit.faq, related: edit.related,
  }, "save");
  const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

  return (
    <main className="min-h-screen px-5 pt-10 pb-24" style={{ background: "var(--background)" }}>
      <div className="max-w-2xl mx-auto">
        <Link href="/admin/blog" className="text-[12px] underline underline-offset-2" style={muted}>← Weekly outlook</Link>
        <h1 className="mt-4 text-[30px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Glossary explainers</h1>
        <p className="mt-1 text-[14px]" style={muted}>
          Each explainer answers one beginner question and lives at /glossary, open to anyone. Tap a question to have a draft written, read it, fix anything, and publish.
        </p>
        {msg && <p className="mt-3 text-[14px]" style={{ color: "var(--brass)" }} role="status">{msg}</p>}

        {data && data.explainers.length > 0 && (
          <section className="mt-6">
            <h2 className="text-[18px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Written</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {data.explainers.map((e) => (
                <button key={e.id} onClick={() => setEdit(e)} className="rounded-full px-3 py-1.5 text-[13px]"
                  style={edit?.id === e.id ? { background: "var(--brass)", color: "var(--on-brass)" } : { ...card, color: "var(--foreground)" }}>
                  {e.term}{e.status === "draft" ? " · draft" : ""}
                </button>
              ))}
            </div>
          </section>
        )}

        {data && (
          <section className="mt-6">
            <h2 className="text-[18px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Write one</h2>
            {data.starters.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {data.starters.map((s) => (
                  <button key={s.term} onClick={() => act("draft-explainer", { term: s.term }, `draft:${s.term}`)} disabled={!!busy}
                    className="rounded-full px-3 py-1.5 text-[13px]" style={{ ...card, color: "var(--foreground)" }}>
                    {busy === `draft:${s.term}` ? "Writing…" : s.question}
                  </button>
                ))}
              </div>
            )}
            <div className="mt-3 flex gap-2">
              <input className={input + " !mt-0"} style={card} placeholder="Or type any term, e.g. Lilith" value={custom} onChange={(e) => setCustom(e.target.value)} />
              <button onClick={() => custom.trim() && act("draft-explainer", { term: custom.trim() }, "draft:custom")} disabled={!!busy || !custom.trim()}
                className="rounded-full px-4 text-[14px] whitespace-nowrap" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>
                {busy === "draft:custom" ? "Writing…" : "Write it"}
              </button>
            </div>
            <p className="mt-1 text-[12px]" style={{ color: "var(--foreground-faint)" }}>A draft takes about half a minute.</p>
          </section>
        )}

        {edit && (
          <section className="mt-8 pt-6" style={{ borderTop: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
            <p className="text-[12px]" style={muted}>{edit.status === "published" ? "Published" : "Draft, not public"} · /glossary/{edit.slug}</p>
            <label className="block mt-3"><span className="text-[12px]" style={{ color: "var(--foreground-secondary)" }}>Question (the page heading)</span>
              <input className={input} style={card} value={edit.title} onChange={(e) => set({ title: e.target.value })} /></label>
            <label className="block mt-3"><span className="text-[12px]" style={{ color: "var(--foreground-secondary)" }}>The short answer ({words(edit.answer)} words; 35 to 60 is what search and AI tools quote best)</span>
              <textarea rows={4} className={input} style={card} value={edit.answer} onChange={(e) => set({ answer: e.target.value })} /></label>
            <label className="block mt-3"><span className="text-[12px]" style={{ color: "var(--foreground-secondary)" }}>Search description ({edit.dek.length} of 155 characters)</span>
              <input className={input} style={card} value={edit.dek} onChange={(e) => set({ dek: e.target.value })} /></label>

            <h2 className="mt-6 text-[18px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Sections</h2>
            {edit.explainer_sections.map((s, i) => (
              <div key={i} className="mt-3">
                <input className={input} style={card} value={s.heading} onChange={(e) => set({ explainer_sections: edit.explainer_sections.map((x, j) => j === i ? { ...x, heading: e.target.value } : x) })} />
                <textarea rows={4} className={input} style={card} value={s.body} onChange={(e) => set({ explainer_sections: edit.explainer_sections.map((x, j) => j === i ? { ...x, body: e.target.value } : x) })} />
              </div>
            ))}

            <h2 className="mt-6 text-[18px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Common questions</h2>
            {edit.faq.map((f, i) => (
              <div key={i} className="mt-3">
                <input className={input} style={card} value={f.q} onChange={(e) => set({ faq: edit.faq.map((x, j) => j === i ? { ...x, q: e.target.value } : x) })} />
                <textarea rows={2} className={input} style={card} value={f.a} onChange={(e) => set({ faq: edit.faq.map((x, j) => j === i ? { ...x, a: e.target.value } : x) })} />
              </div>
            ))}

            <div className="mt-6 flex flex-wrap gap-2 items-center">
              <button onClick={save} disabled={!!busy} className="rounded-full px-4 py-2 text-[14px]" style={{ ...card, color: "var(--foreground)" }}>
                {busy === "save" ? "Saving…" : "Save changes"}
              </button>
              {edit.status === "draft" ? (
                <button onClick={() => (confirmPublish ? act("publish", { id: edit.id }) : setConfirmPublish(true))} disabled={!!busy}
                  className="rounded-full px-4 py-2 text-[14px]" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>
                  {confirmPublish ? "Tap again to publish it in the glossary" : "Publish"}
                </button>
              ) : (
                <button onClick={() => act("unpublish", { id: edit.id })} disabled={!!busy} className="rounded-full px-4 py-2 text-[14px]" style={{ ...card, color: "var(--foreground)" }}>
                  Take it down
                </button>
              )}
              <button onClick={() => act("draft-explainer", { term: edit.term }, "redraft")} disabled={!!busy || edit.status === "published"}
                className="rounded-full px-4 py-2 text-[14px]" style={{ ...card, color: "var(--foreground)" }}>
                {busy === "redraft" ? "Rewriting…" : "Write it again"}
              </button>
              {edit.status === "published" && (
                <Link href={`/glossary/${edit.slug}`} className="text-[13px] underline" style={{ color: "var(--brass)" }}>See it live</Link>
              )}
            </div>
            <p className="mt-2 text-[12px]" style={{ color: "var(--foreground-faint)" }}>Save your edits before you publish.</p>
          </section>
        )}
      </div>
    </main>
  );
}
