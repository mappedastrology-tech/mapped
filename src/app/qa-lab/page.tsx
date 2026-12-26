"use client";
/* eslint-disable */

// TEMPORARY, preview only. Dolly with a made-up person and a stand-in account,
// so no one has to sign in. Requests to the real database and to Dolly are
// answered here and none leaves the page. Removed before merge.

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";
import { TierProvider } from "@/components/TierProvider";
import { AI_CONSENT_KEY, consentValue } from "@/lib/aiConsentShared";

const DollyTab = dynamic(() => import("@/app/(tabs)/dolly/page"), { ssr: false });
const WebDolly = dynamic(() => import("@/components/web/WebDolly"), { ssr: false });
const USER = { id: "00000000-0000-4000-8000-000000000001", email: "sample@example.com", user_metadata: { name: "Jordan" }, app_metadata: {} };

function install() {
  const session = { user: USER, access_token: "sample", refresh_token: "sample", expires_at: 4102444800 };
  const auth = supabase.auth as any;
  auth.getSession = async () => ({ data: { session }, error: null });
  auth.getUser = async () => ({ data: { user: USER }, error: null });
  const load = (): Record<string, any[]> => JSON.parse(sessionStorage.getItem("qa-db") || "null") ?? {
    dolly_chats: [],
    dolly_conversations: [{ id: "99999999-9999-4999-8999-999999999999", user_id: USER.id, day: "2026-12-20", updated_at: "2026-12-20T10:00:00+00:00", messages: [
      { id: "u1", role: "user", content: "What should I plant this week?", timestamp: 1766224800000 },
      { id: "a1", role: "assistant", content: "Something slow. Garlic likes a long wait.", timestamp: 1766224860000 }] }],
  };
  const store = (db: Record<string, any[]>) => sessionStorage.setItem("qa-db", JSON.stringify(db));
  const real = window.fetch.bind(window);
  window.fetch = (async (input: any, init?: any) => {
    const url = String(input?.url ?? input);
    const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
    if (/\/api\/dolly(\?|$)/.test(url)) {
      const m = JSON.parse(init.body).message;
      return new Response(`data: ${JSON.stringify({ text: `A sample answer about "${m}"` })}\n\ndata: [DONE]\n\n`, { status: 200, headers: { "Content-Type": "text/event-stream" } });
    }
    if (/\/api\//.test(url)) return json({}, 503);
    if (!/supabase/.test(url)) return real(input, init);
    const method = (init?.method ?? input?.method ?? "GET").toUpperCase();
    const u = new URL(url), table = /\/rest\/v1\/([a-z_]+)/.exec(u.pathname)?.[1] ?? "";
    const db = load();
    if (table === "profiles") return json(/pgrst\.object/.test(new Headers(init?.headers).get("Accept") ?? "") ? { id: USER.id, tier: "mid", name: "Jordan" } : [{ id: USER.id, tier: "mid", name: "Jordan" }]);
    if (table === "user_settings" && method === "GET") return json([{ key: AI_CONSENT_KEY, value: consentValue(new Date()) }]);
    if (table !== "dolly_chats" && table !== "dolly_conversations") return json(method === "GET" ? [] : {}, 200);
    const inList = u.searchParams.get("id")?.replace(/^in\.\(|\)$|"/g, "").split(",");
    if (method === "POST") {
      const row = JSON.parse(init.body);
      db[table] = [...db[table].filter((r) => r.id !== row.id), row];
      store(db);
      return json(null, 201);
    }
    if (method === "DELETE") { db[table] = db[table].filter((r) => !inList?.includes(r.id)); store(db); return new Response(null, { status: 204 }); }
    return json(db[table]);
  }) as typeof fetch;
}

export default function QaLab() {
  const [wide, setWide] = useState<boolean | null>(null);
  useEffect(() => { install(); setWide(window.innerWidth >= 1024); }, []);
  if (wide === null) return null;
  return <TierProvider>{wide ? <WebDolly /> : <DollyTab />}</TierProvider>;
}
