"use client";
/* eslint-disable */

// TEMPORARY, preview only. Shows signed-in screens with made-up people and a
// stand-in for the database, so no one has to sign in. Every request to the
// real database is answered here and none leaves the page. Removed before merge.
//   ?show=journal [&seed=one|cap] [&full=1]   ?show=maps   ?show=result

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";
import { calculateChart } from "@/lib/astro/calculateChart";
import { moonSignRange, sunSignRange } from "@/lib/astro/moonRange";

const JournalClient = dynamic(() => import("@/app/(tabs)/journal/JournalClient"), { ssr: false });
const WebJournal = dynamic(() => import("@/components/web/WebJournal"), { ssr: false });
const Maps = dynamic(() => import("@/app/(tabs)/maps/page"), { ssr: false });
const WebMaps = dynamic(() => import("@/components/web/WebMaps"), { ssr: false });
const Result = dynamic(() => import("@/app/chart/result/page"), { ssr: false });

const LONDON = { latitude: 51.5074, longitude: -0.1278, cityName: "London, United Kingdom", timezone: "Europe/London" };
const USER = { id: "00000000-0000-4000-8000-000000000001", email: "sample@example.com", user_metadata: {}, app_metadata: {} };

function row(id: string, name: string, birthDate: string, birthTime: string, extra: any = {}) {
  const c = calculateChart({ name, birthDate, birthTime, ...LONDON }) as any;
  return {
    id, user_id: USER.id, name, birth_date: birthDate, birth_time: birthTime, unknown_time: false,
    city_name: LONDON.cityName, latitude: LONDON.latitude, longitude: LONDON.longitude, timezone: LONDON.timezone,
    big_three: c.bigThree, planets: c.planets, houses: c.houses, aspects: c.aspects,
    special_points: c.specialPoints ?? [], midheaven: c.midheaven ?? null, synastry: null,
    created_at: "2026-01-01T00:00:00Z", ...extra,
  };
}

function install(show: string, q: URLSearchParams) {
  const signedIn = show !== "journal";
  const session = signedIn ? { user: USER, access_token: "sample", refresh_token: "sample", expires_at: 4102444800 } : null;
  const auth = supabase.auth as any;
  auth.getSession = async () => ({ data: { session }, error: null });
  auth.getUser = async () => ({ data: { user: session?.user ?? null }, error: null });

  const tables: Record<string, any[]> = signedIn ? {
    charts: [row("c1", "Sample", "1991-05-04", "09:20")],
    connections: [row("p1", "Riley Stone", "1989-09-12", "14:05", { relationship: "partner", category: "partner" })],
    profiles: [{ id: USER.id, tier: "free", created_at: "2026-01-01T00:00:00Z", onboarding_completed: true }],
  } : {};
  const real = window.fetch.bind(window);
  window.fetch = (async (input: any, init?: any) => {
    const url = String(input?.url ?? input);
    if (!/supabase/.test(url)) return real(input, init);
    const method = (init?.method ?? input?.method ?? "GET").toUpperCase();
    const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
    if (method !== "GET" && method !== "HEAD") return json({ message: "connection lost", code: "QA", details: null, hint: null }, 400);
    const rows = tables[/\/rest\/v1\/([a-z_]+)/.exec(url)?.[1] ?? ""] ?? [];
    const one = /pgrst\.object/.test(new Headers(init?.headers ?? input?.headers).get("Accept") ?? "");
    if (one) return rows.length ? json(rows[0]) : json({ code: "PGRST116", message: "no rows", details: null, hint: null }, 406);
    return json(rows);
  }) as typeof fetch;

  if (show === "result") {
    const birth = { birthDate: "1990-03-20", latitude: LONDON.latitude, longitude: LONDON.longitude };
    const c = calculateChart({ name: "Jordan Vale", birthTime: "12:00", unknownTime: true, cityName: LONDON.cityName, timezone: LONDON.timezone, ...birth }) as any;
    sessionStorage.removeItem("otherChart");
    sessionStorage.setItem("chartResult", JSON.stringify({ ...c, ...birth, name: "Jordan Vale", birthTime: "12:00", unknownTime: true, previewSun: sunSignRange(birth), previewMoon: moonSignRange(birth) }));
  }
  if (show === "journal") {
    localStorage.removeItem("qa-fill");
    const seed = q.get("seed");
    if (seed) {
      const now = new Date();
      localStorage.setItem("mapped:journal-entries", JSON.stringify(Array.from({ length: seed === "cap" ? 8 : 1 }, (_, i) => ({
        id: `sample-${i}`, user_id: "local", date: now.toISOString().slice(0, 10), title: "Sample entry", text: "The porch was quiet this morning.", content: "The porch was quiet this morning.",
        prompt_id: null, prompt_text: null, is_burn: false, is_voice: false, created_at: now.toISOString(), updated_at: now.toISOString(),
      }))));
    }
    if (q.get("full")) {
      let fill = "", step = 1 << 20;
      while (step >= 1) { try { localStorage.setItem("qa-fill", fill + "x".repeat(step)); fill += "x".repeat(step); } catch { step = Math.floor(step / 2); } }
    }
  }
}

export default function QaLab() {
  const [view, setView] = useState<{ show: string; wide: boolean } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const show = q.get("show") ?? "journal";
    install(show, q);
    setView({ show, wide: window.innerWidth >= 1024 });
  }, []);
  if (!view) return null;
  if (view.show === "maps") return view.wide ? <WebMaps /> : <Maps />;
  if (view.show === "result") return <Result />;
  return view.wide ? <WebJournal /> : <JournalClient />;
}
