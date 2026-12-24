"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import WebEmbed from "@/components/web/WebEmbed";

const views: Record<string, React.ComponentType> = {
  new: dynamic(() => import("@/app/(tabs)/human-design/HumanDesignPageContent"), { ssr: false }),
  old: dynamic(() => import("./OldPage"), { ssr: false }),
  "1": dynamic(() => import("./Options").then((m) => m.Option1), { ssr: false }),
  "2": dynamic(() => import("./Options").then((m) => m.Option2), { ssr: false }),
  "4": dynamic(() => import("./Combo"), { ssr: false }),
  "3": dynamic(() => import("./Options").then((m) => m.Option3), { ssr: false }),
};

const PEOPLE: Record<string, object> = {
  mg: { name: "Juniper Hale", birthDate: "1994-04-16", birthTime: "23:40", latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago", cityName: "Chicago, Illinois" },
  projector: { name: "Maximiliana Reyes", birthDate: "1992-01-08", birthTime: "20:42", latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago", cityName: "Chicago, Illinois" },
  reflector: { name: "Bo Lin", birthDate: "1993-09-13", birthTime: "00:29", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York", cityName: "New York, New York" },
  notime: { name: "Juniper Hale", birthDate: "1994-04-16", birthTime: "12:00", unknownTime: true, latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago", cityName: "Chicago, Illinois" },
};

export default function Lab() {
  const [q, setQ] = useState<URLSearchParams | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    document.documentElement.setAttribute("data-theme", p.get("theme") ?? "light");
    localStorage.setItem("mapped:theme", p.get("theme") ?? "light");
    if (p.get("who") === "none") sessionStorage.removeItem("chartResult");
    else sessionStorage.setItem("chartResult", JSON.stringify(PEOPLE[p.get("who") ?? "mg"]));
    if (p.get("fail")) supabase.auth.getSession = (() => Promise.reject(new Error("offline"))) as never;
    const bars = document.createElement("style");
    bars.textContent = "*{scrollbar-width:none!important}*::-webkit-scrollbar{display:none!important}";
    document.head.appendChild(bars);
    if (p.get("y")) setTimeout(() => document.querySelector(".overscroll-contain")?.scrollTo(0, Number(p.get("y"))), 2500);
    setQ(p);
  }, []);
  if (!q) return null;

  // One tall page cut into side-by-side columns, so a whole page fits in a shot.
  const strip = Number(q.get("strip") ?? 0);
  if (strip) {
    const col = 960, n = 3;
    return (
      <div style={{ display: "flex", gap: 0, background: "#000" }}>
        {Array.from({ length: n }, (_, i) => (
          <div key={i} style={{ width: 390, height: col, overflow: "hidden", position: "relative", flexShrink: 0 }}>
            <iframe title={`part ${i}`} src={`/hd-lab?view=4&bare=1&tab=${q.get("tab") ?? "type"}&theme=${q.get("theme") ?? "light"}`} style={{ width: 390, height: strip, border: 0, position: "absolute", top: -i * col, left: 0 }} />
          </div>
        ))}
      </div>
    );
  }

  const frames = q.get("frames");
  if (frames) {
    const h = Number(q.get("h") ?? 844);
    return (
      <div style={{ display: "flex", gap: 24, padding: 16, background: "#8b8577" }}>
        {frames.split(",").map((f) => (
          <iframe key={f} title={f} src={`/hd-lab?view=${f}&who=${q.get("who") ?? "mg"}&theme=${q.get("theme") ?? "light"}${q.get("fail") ? "&fail=1" : ""}${q.get("y") ? `&y=${q.get("y")}` : ""}`} style={{ width: Number(q.get("w") ?? 390), height: h, border: 0, flexShrink: 0, borderRadius: 18 }} />
        ))}
      </div>
    );
  }

  const View = views[q.get("view") ?? "new"];
  if (q.get("bare")) return <div>{(q.get("tab") ?? "type") === "type" && <TopBar />}<View /></div>;
  if (q.get("desktop")) {
    return <div className="h-dvh overflow-y-auto overscroll-contain"><WebEmbed maxWidth={1000}><View /></WebEmbed></div>;
  }
  return (
    <div className="flex flex-col h-dvh">
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <TopBar />
          <div className="pb-24"><View /></div>
        </div>
        <BottomNav />
      </div>
    </div>
  );
}
