/** Service-role Supabase client for the blog and newsletter routes. Server only. */
import { createClient } from "@supabase/supabase-js";

export function serviceDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase service access is not configured");
  return createClient(url, key, { auth: { persistSession: false } });
}

/** A careful email check: one @, a dot after it, no spaces, sane length. */
export function cleanEmail(x: unknown): string | null {
  if (typeof x !== "string") return null;
  const e = x.trim().toLowerCase();
  if (e.length < 6 || e.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return null;
  return e;
}

export function cleanName(x: unknown): string | null {
  if (typeof x !== "string") return null;
  const n = x.replace(/[<>\r\n]/g, "").trim().slice(0, 60);
  return n || null;
}

export function isToken(x: unknown): x is string {
  return typeof x === "string" && /^[a-f0-9]{48}$/.test(x);
}
