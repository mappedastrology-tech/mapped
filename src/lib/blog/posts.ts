/**
 * Reading and making blog posts.
 *
 * Public pages read through the anon key, so the database's own policy
 * (published only) is what keeps drafts private, not this code.
 */

import { createClient } from "@supabase/supabase-js";
import { skyEventsBetween, weekStartCentral, weekWindow, weekLabel } from "@/lib/weekAhead/sky";
import { writeWeekAhead } from "@/lib/weekAhead/write";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface BlogPost {
  id: string;
  slug: string;
  kind: "week-ahead" | "explainer" | "article" | "holiday" | "lesson";
  week_start: string | null;
  title: string;
  dek: string;
  intro: string;
  sections: { at: string; heading: string; plainName: string; body: string; who?: string; whoSigns?: string[] }[];
  signs: Record<string, string>;
  dates_to_know: string[];
  events: { kind: string; at: string; label: string; weight: string }[];
  hero_image: string | null;
  status: "draft" | "published";
  published_at: string | null;
  updated_at: string;
}

function anon(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

export async function publishedPosts(limit = 30): Promise<BlogPost[]> {
  const db = anon();
  if (!db) return [];
  const { data } = await db.from("blog_posts").select("*").eq("kind", "week-ahead").eq("status", "published")
    .order("published_at", { ascending: false }).limit(limit);
  return (data ?? []) as BlogPost[];
}

export async function publishedPost(slug: string): Promise<BlogPost | null> {
  const db = anon();
  if (!db) return null;
  const { data } = await db.from("blog_posts").select("*").eq("kind", "week-ahead").eq("slug", slug).eq("status", "published").maybeSingle();
  return (data as BlogPost) ?? null;
}

/** "2026-12-21" for the Central Monday instant. */
export function ymdCentral(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function weekAheadSlug(monday: Date): string {
  return `week-ahead-${ymdCentral(monday)}`;
}

/** The image a week-ahead post leads with: the week's lunation if it has one. */
export function heroFor(events: { kind: string }[]): string {
  if (events.some((e) => e.kind === "full-moon")) return "/moons/full-moon.webp";
  if (events.some((e) => e.kind === "new-moon")) return "/moons/new-moon.webp";
  if (events.some((e) => e.kind === "first-quarter")) return "/moons/first-quarter.webp";
  return "/moons/third-quarter.webp";
}

/**
 * Write the draft for the week starting at the next Central Monday, unless one
 * exists. Returns what happened, for the cron log and the admin page.
 */
export async function draftNextWeek(db: SupabaseClient, from = new Date(), force = false) {
  const monday = weekStartCentral(from);
  const week_start = ymdCentral(monday);
  const { data: existing } = await db.from("blog_posts").select("id, status").eq("kind", "week-ahead").eq("week_start", week_start).maybeSingle();
  if (existing && (!force || existing.status === "published")) return { week_start, created: false, reason: existing.status === "published" ? "already published" : "draft exists" };

  const { start, end } = weekWindow(monday);
  const events = skyEventsBetween(start, end);
  const draft = await writeWeekAhead(monday, events);
  const row = {
    slug: weekAheadSlug(monday), kind: "week-ahead", week_start,
    title: draft.title || `The week ahead: ${weekLabel(monday)}`,
    dek: draft.dek, intro: draft.intro, sections: draft.sections, signs: draft.signs,
    dates_to_know: draft.datesToKnow, events, hero_image: heroFor(events),
    status: "draft", updated_at: new Date().toISOString(),
  };
  const res = existing
    ? await db.from("blog_posts").update(row).eq("id", existing.id)
    : await db.from("blog_posts").insert(row);
  if (res.error) throw new Error(res.error.message);
  return { week_start, created: true, reason: existing ? "redrafted" : "drafted" };
}
