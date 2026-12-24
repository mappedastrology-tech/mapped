"use client";
// TEMPORARY, preview only: the phone menu in real phone-sized frames.
// Removed before this branch is offered for merge.
import { useEffect, useState } from "react";
type F = { src: string; theme: string; w: number; h: number; text: number; scroll: number };
export default function MenuLab() {
  const [frames, setFrames] = useState<F[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  useEffect(() => {
    // ?f=/library,light,390,844,100;/library,dark,390,844,100
    const raw = new URLSearchParams(window.location.search).get("f") ?? "/library,light,390,844,100";
    setFrames(raw.split(";").map((x) => { const [src, theme, w, h, text, scroll] = x.split(","); return { src: src.startsWith("/") ? src : "/library", theme, w: +w, h: +h, text: +text, scroll: +(scroll ?? 0) }; }));
  }, []);
  const open = (el: HTMLIFrameElement, f: F, i: number) => {
    const d = el.contentDocument!;
    let tries = 0;
    const t = setInterval(() => {
      d.documentElement.setAttribute("data-theme", f.theme);
      d.documentElement.style.fontSize = `${f.text}%`;
      const b = d.querySelector<HTMLButtonElement>('button[aria-label="Open menu"]');
      if (!d.querySelector(".tm")) b?.click();
      const list = d.querySelector<HTMLElement>(".tm-list");
      if (list || ++tries > 60) clearInterval(t);
      if (list) setTimeout(() => {
        const rows = [...d.querySelectorAll<HTMLElement>(".tm-row")];
        const wide = [...d.querySelectorAll<HTMLElement>(".tm *")].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && getComputedStyle(e).display !== "inline").length;
        const min = Math.min(...rows.map((r) => r.offsetHeight));
        const covers = d.elementFromPoint(20, d.documentElement.clientHeight - 8)?.closest(".tm") ? "yes" : "no";
        const save = list.scrollTop; list.scrollTop = 1e5;
        const last = rows[rows.length - 1].getBoundingClientRect().bottom <= list.getBoundingClientRect().bottom ? "yes" : "no"; list.scrollTop = f.scroll || save;
        setNotes((n) => ({ ...n, [i]: `${f.w}x${f.h} ${f.theme} ${f.text}% rows ${rows.length} min row ${min} list ${list.clientHeight}/${list.scrollHeight} too wide ${wide} covers bottom bar ${covers} last row reachable ${last} current ${d.querySelector('.tm [aria-current]')?.textContent ?? "none"}` }));
      }, 400);
    }, 300);
  };
  return (
    <div style={{ background: "#cfc7b8", padding: 12, display: "flex", gap: 14, alignItems: "flex-start", width: "max-content", minHeight: "100vh" }}>
      {frames.map((f, i) => (
        <div key={i}>
          <iframe title={`phone ${i + 1}`} src={f.src} width={f.w} height={f.h} style={{ border: 0, borderRadius: 24, display: "block" }} onLoad={(e) => open(e.currentTarget, f, i)} />
          <p style={{ font: "10px monospace", color: "#222", width: f.w }}>{notes[i]}</p>
        </div>
      ))}
    </div>
  );
}
