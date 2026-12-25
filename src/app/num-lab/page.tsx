"use client";
/** TEMPORARY preview-only page: the Numerology page with made-up people. Removed before merge. */
import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import WebEmbed from "@/components/web/WebEmbed";
import NumerologyReading from "@/components/numerology/NumerologyReading";
import { useIsDesktop } from "@/lib/useIsDesktop";

const PEOPLE: Record<string, { name: string; date: string }> = {
  juniper: { name: "Juniper Belle Lane", date: "1995-10-23" },
  odette: { name: "Odette Rose Quinn", date: "1994-04-16" },
  same: { name: "Mary Ann Sayer", date: "1979-11-11" },
  delphine: { name: "Delphine Grace Moore", date: "1984-08-21" },
  ana: { name: "Ana Lee", date: "1990-05-14" },
  bo: { name: "Bo Li", date: "1988-02-13" },
  long: { name: "Bartholomew Christopherson Featherstonehaugh", date: "1962-12-31" },
};

const STARS = '[data-theme="dark"] .nm-page { isolation: isolate; --background: #17152b; } [data-theme="dark"] .nm-page::before { content: ""; position: fixed; inset: 0; z-index: -1; background: #17152b url(/night-sky-stars.webp) top center / cover no-repeat; }';

export default function NumLab() {
  const [q, setQ] = useState<URLSearchParams | null>(null);
  const [full, setFull] = useState("");
  const [married, setMarried] = useState("");
  const desktop = useIsDesktop();
  const [go, setGo] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGo(true), 1500); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("theme")) document.documentElement.setAttribute("data-theme", p.get("theme")!);
    queueMicrotask(() => { setQ(p); if (!p.has("noname")) setFull(PEOPLE[p.get("who") ?? "juniper"].name); });
  }, []);
  // For pictures: press what `do` names, in order, then scroll to `y`.
  useEffect(() => {
    if (!q || q.has("frames") || (!full && !q.has("noname"))) return;
    const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
    (async () => {
      await wait(900);
      for (const what of (q.get("do") ?? "").split("|").filter(Boolean)) {
        const all = [...document.querySelectorAll<HTMLElement>('button, [role="button"], [role="tab"]')].filter((b) => b.getClientRects().length);
        const hit = all.find((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").toLowerCase().includes(what.toLowerCase()));
        hit?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        await wait(900);
      }
      if (q.get("y")) document.querySelector(".overflow-y-auto")?.scrollTo(0, Number(q.get("y")));
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  if (!q) return null;
  if (q.has("frames")) {
    return (
      <div style={{ height: "100dvh", overflow: "hidden", background: "#d0c8b6" }}>
        <style>{"body > iframe, netlify-drawer { display: none !important; }"}</style>
        <div style={{ display: "flex", gap: 24, padding: 24, width: "max-content", zoom: Number(q.get("z") ?? 1), marginTop: -Number(q.get("up") ?? 0) }}>
          {go && q.getAll("f").map((f, i) => <iframe key={i} title={`frame ${i}`} src={`/num-lab?${f}`} width={390} height={Number(q.get("h") ?? 844)} style={{ border: 0, borderRadius: 30, flex: "none" }} />)}
        </div>
      </div>
    );
  }
  const who = PEOPLE[q.get("who") ?? "juniper"];
  const first = who.name.split(" ")[0];
  const reading = <NumerologyReading birthDate={who.date} firstName={first} suggestedName={first} fullName={full} marriedName={married} system="pythagorean" now={new Date(2026, 11, 25)} onSaveName={setFull} onSaveMarriedName={setMarried} />;
  const clean = <style>{"*::-webkit-scrollbar { display: none; } * { scrollbar-width: none; } body > iframe, netlify-drawer { display: none !important; }" + (q.get("bg") === "stars" ? STARS : "")}</style>;
  if (desktop) return <div className="h-dvh overflow-y-auto">{clean}<WebEmbed maxWidth={1000}>{reading}</WebEmbed></div>;
  return (
    <div className="flex flex-col h-dvh">
      {clean}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain"><TopBar /><div className="pb-24">{reading}</div></div>
      <BottomNav />
    </div>
  );
}
