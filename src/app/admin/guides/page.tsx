"use client";

/**
 * /admin/guides — draft, edit and publish the witch's holiday posts and the
 * chart lessons (lib/blog/guides). Tapping a holiday or a topic has Claude
 * write a draft; nothing is public until Publish is tapped twice. The
 * Saturday job also drafts the next holiday (three weeks ahead) and the next
 * lesson by itself. Only the accounts in src/lib/admin.ts can use it.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { authedFetch } from "@/lib/authedFetch";

interface Ritual { name: string; time: string; when?: string; needs: string[]; steps: string[]; note?: string }
interface Guide {
  id: string; slug: string; kind: "holiday" | "lesson"; term: string; title: string; answer: string; dek: string;
  explainer_sections: { heading: string; body: string }[]; rituals: Ritual[]; faq: { q: string; a: string }[]; related: string[];
  occurs_on: string | null; status: "draft" | "published";
}
interface Data {
  guides: Guide[];
  holidays: { key: string; name: string; year: number; date: string; slug: string; written: boolean }[];
  lessonTopics: { topic: string; question: string }[];
}

const card = { background: "var(--background-card)", border: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" };
const input = "mt-1 w-full rounded-lg px-3 py-2.5 text-[15px] text-foreground outline-none";
const muted = { color: "var(--foreground-muted)" };
const label = { color: "var(--foreground-secondary)" };
const PATH = { holiday: "/holidays", lesson: "/astrology" } as const;

export default function AdminGuidesPage() {
  const [gate, setGate] = useState<"checking" | "denied" | "ok">("checking");
  const [data, setData] = useState<Data | null>(null);
  const [edit, setEdit] = useState<Guide | null>(null);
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
    setEdit((cur) => d.guides.find((g) => g.slug === (focusSlug ?? cur?.slug)) ?? null);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(action: string, extra: Record<string, unknown> = {}, tag = action) {
    setBusy(tag); setMsg("");
    try {
      const res = await authedFetch("/api/admin/blog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...extra }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) setMsg(j.error || "That didn't work.");
      else if (action.startsWith("draft-")) setMsg(j.created ? "The draft is ready below." : `Nothing new: ${j.reason}.`);
      else setMsg("Saved.");
      await load(action.startsWith("draft-") ? j.slug : undefined);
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

  const set = (patch: Partial<Guide>) => setEdit((e) => (e ? { ...e, ...patch } : e));
  const setRitual = (i: number, patch: Partial<Ritual>) => edit && set({ rituals: edit.rituals.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const save = () => edit && act("save-guide", {
    id: edit.id, title: edit.title, answer: edit.answer, dek: edit.dek,
    explainer_sections: edit.explainer_sections, faq: edit.faq, related: edit.related, rituals: edit.rituals,
  }, "save");
  const redraft = () => edit && (edit.kind === "holiday"
    ? act("draft-holiday", { key: edit.slug.replace(/-\d{4}$/, ""), year: Number(edit.slug.slice(-4)) }, "redraft")
    : act("draft-lesson", { topic: edit.term }, "redraft"));
  const chip = (g: Guide) => (
    <button key={g.id} onClick={() => setEdit(g)} className="rounded-full px-3 py-1.5 text-[13px]"
      style={edit?.id === g.id ? { background: "var(--brass)", color: "var(--on-brass)" } : { ...card, color: "var(--foreground)" }}>
      {g.kind === "holiday" ? `${g.term} ${g.slug.slice(-4)}` : g.term}{g.status === "draft" ? " · draft" : ""}
    </button>
  );
  const holidays = data?.guides.filter((g) => g.kind === "holiday") ?? [];
  const lessons = data?.guides.filter((g) => g.kind === "lesson") ?? [];

  return (
    <main className="min-h-screen px-5 pt-10 pb-24" style={{ background: "var(--background)" }}>
      <div className="max-w-2xl mx-auto">
        <Link href="/admin/blog" className="text-[12px] underline underline-offset-2" style={muted}>← Weekly outlook</Link>
        <h1 className="mt-4 text-[30px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Holidays and chart lessons</h1>
        <p className="mt-1 text-[14px]" style={muted}>
          Holiday posts live at /holidays and chart lessons at /astrology, open to anyone. Tap one to have a draft written, read it, fix anything, and publish.
        </p>
        {msg && <p className="mt-3 text-[14px]" style={{ color: "var(--brass)" }} role="status">{msg}</p>}

        {data && (
          <section className="mt-6">
            <h2 className="text-[18px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Witch&rsquo;s holidays</h2>
            <div className="mt-2 flex flex-wrap gap-2">{holidays.map(chip)}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {data.holidays.filter((h) => !h.written).map((h) => (
                <button key={h.slug} onClick={() => act("draft-holiday", { key: h.key, year: h.year }, `h:${h.slug}`)} disabled={!!busy}
                  className="rounded-full px-3 py-1.5 text-[13px]" style={{ ...card, color: "var(--foreground)" }}>
                  {busy === `h:${h.slug}` ? "Writing…" : `Write ${h.name} ${h.year} (${h.date.slice(5)})`}
                </button>
              ))}
            </div>
          </section>
        )}

        {data && (
          <section className="mt-6">
            <h2 className="text-[18px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Chart lessons</h2>
            <div className="mt-2 flex flex-wrap gap-2">{lessons.map(chip)}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {data.lessonTopics.map((t) => (
                <button key={t.topic} onClick={() => act("draft-lesson", { topic: t.topic }, `l:${t.topic}`)} disabled={!!busy}
                  className="rounded-full px-3 py-1.5 text-[13px]" style={{ ...card, color: "var(--foreground)" }}>
                  {busy === `l:${t.topic}` ? "Writing…" : t.question}
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input className={input + " !mt-0"} style={card} placeholder="Or type a topic, e.g. Children" value={custom} onChange={(e) => setCustom(e.target.value)} />
              <button onClick={() => custom.trim() && act("draft-lesson", { topic: custom.trim() }, "l:custom")} disabled={!!busy || !custom.trim()}
                className="rounded-full px-4 text-[14px] whitespace-nowrap" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>
                {busy === "l:custom" ? "Writing…" : "Write it"}
              </button>
            </div>
            <p className="mt-1 text-[12px]" style={{ color: "var(--foreground-faint)" }}>A draft takes about half a minute.</p>
          </section>
        )}

        {edit && (
          <section className="mt-8 pt-6" style={{ borderTop: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
            <p className="text-[12px]" style={muted}>{edit.status === "published" ? "Published" : "Draft, not public"} · {PATH[edit.kind]}/{edit.slug}</p>
            <label className="block mt-3"><span className="text-[12px]" style={label}>Title (the page heading)</span>
              <input className={input} style={card} value={edit.title} onChange={(e) => set({ title: e.target.value })} /></label>
            <label className="block mt-3"><span className="text-[12px]" style={label}>The short answer</span>
              <textarea rows={4} className={input} style={card} value={edit.answer} onChange={(e) => set({ answer: e.target.value })} /></label>
            <label className="block mt-3"><span className="text-[12px]" style={label}>Search description ({edit.dek.length} of 155 characters)</span>
              <input className={input} style={card} value={edit.dek} onChange={(e) => set({ dek: e.target.value })} /></label>

            <h2 className="mt-6 text-[18px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Sections</h2>
            {edit.explainer_sections.map((s, i) => (
              <div key={i} className="mt-3">
                <input className={input} style={card} value={s.heading} onChange={(e) => set({ explainer_sections: edit.explainer_sections.map((x, j) => j === i ? { ...x, heading: e.target.value } : x) })} />
                <textarea rows={4} className={input} style={card} value={s.body} onChange={(e) => set({ explainer_sections: edit.explainer_sections.map((x, j) => j === i ? { ...x, body: e.target.value } : x) })} />
              </div>
            ))}

            {edit.kind === "holiday" && (
              <>
                <h2 className="mt-6 text-[18px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Rituals</h2>
                {edit.rituals.map((r, i) => (
                  <div key={i} className="mt-3 rounded-xl p-3" style={card}>
                    <input className={input} style={card} value={r.name} onChange={(e) => setRitual(i, { name: e.target.value })} />
                    <input className={input} style={card} value={r.time} onChange={(e) => setRitual(i, { time: e.target.value })} />
                    <label className="block mt-2"><span className="text-[12px]" style={label}>When (e.g. At sunset, After dark)</span>
                      <input className={input} style={card} value={r.when ?? ""} onChange={(e) => setRitual(i, { when: e.target.value })} /></label>
                    <label className="block mt-2"><span className="text-[12px]" style={label}>You need (one per line)</span>
                      <textarea rows={3} className={input} style={card} value={r.needs.join("\n")} onChange={(e) => setRitual(i, { needs: e.target.value.split("\n") })} /></label>
                    <label className="block mt-2"><span className="text-[12px]" style={label}>Steps (one per line)</span>
                      <textarea rows={6} className={input} style={card} value={r.steps.join("\n")} onChange={(e) => setRitual(i, { steps: e.target.value.split("\n") })} /></label>
                    <label className="block mt-2"><span className="text-[12px]" style={label}>Note (optional)</span>
                      <input className={input} style={card} value={r.note ?? ""} onChange={(e) => setRitual(i, { note: e.target.value })} /></label>
                  </div>
                ))}
              </>
            )}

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
                  {confirmPublish ? "Tap again to publish it" : "Publish"}
                </button>
              ) : (
                <button onClick={() => act("unpublish", { id: edit.id })} disabled={!!busy} className="rounded-full px-4 py-2 text-[14px]" style={{ ...card, color: "var(--foreground)" }}>
                  Take it down
                </button>
              )}
              <button onClick={redraft} disabled={!!busy || edit.status === "published"}
                className="rounded-full px-4 py-2 text-[14px]" style={{ ...card, color: "var(--foreground)" }}>
                {busy === "redraft" ? "Rewriting…" : "Write it again"}
              </button>
              {edit.status === "published" && (
                <Link href={`${PATH[edit.kind]}/${edit.slug}`} className="text-[13px] underline" style={{ color: "var(--brass)" }}>See it live</Link>
              )}
            </div>
            <p className="mt-2 text-[12px]" style={{ color: "var(--foreground-faint)" }}>Save your edits before you publish.</p>
          </section>
        )}
      </div>
    </main>
  );
}
