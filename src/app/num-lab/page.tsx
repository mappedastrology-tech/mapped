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
  long: { name: "Bartholomew Christopherson Featherstonehaugh", date: "1962-12-31" },
};

export default function NumLab() {
  const [q, setQ] = useState<URLSearchParams | null>(null);
  const [full, setFull] = useState("");
  const [married, setMarried] = useState("");
  const desktop = useIsDesktop();
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("theme")) document.documentElement.setAttribute("data-theme", p.get("theme")!);
    queueMicrotask(() => { setQ(p); if (!p.has("noname")) setFull(PEOPLE[p.get("who") ?? "juniper"].name); });
  }, []);
  if (!q) return null;
  const who = PEOPLE[q.get("who") ?? "juniper"];
  const first = who.name.split(" ")[0];
  const reading = <NumerologyReading birthDate={who.date} firstName={first} suggestedName={first} fullName={full} marriedName={married} system="pythagorean" now={new Date(2026, 11, 25)} onSaveName={setFull} onSaveMarriedName={setMarried} />;
  if (desktop) return <div className="h-dvh overflow-y-auto"><WebEmbed maxWidth={1000}>{reading}</WebEmbed></div>;
  return (
    <div className="flex flex-col h-dvh">
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain"><TopBar /><div className="pb-24">{reading}</div></div>
      <BottomNav />
    </div>
  );
}
