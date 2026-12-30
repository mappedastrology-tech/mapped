/**
 * Reading and making blog posts.
 *
 * Public pages read through the anon key, so the database's own policy
 * (published only) is what keeps drafts private, not this code.
 */

import { skyEventsBetween, weekStartCentral, weekWindow, weekLabel } from "@/lib/weekAhead/sky";
import { writeWeekAhead } from "@/lib/weekAhead/write";
import type { SupabaseClient } from "@supabase/supabase-js";
import { postReader } from "@/lib/blog/preview";

export interface BlogPost {
  id: string;
  slug: string;
  kind: "week-ahead" | "explainer" | "article" | "holiday" | "lesson";
  week_start: string | null;
  title: string;
  dek: string;
  intro: string;
  sections: { at: string; heading: string; plainName: string; body: string; who?: string; whoSigns?: string[] }[];
  /** A weekly post keeps one paragraph per sign; a monthly one keeps a fuller reading (lib/blog/bySign). */
  signs: Record<string, string>;
  category?: string | null;
  occurs_on?: string | null;
  answer?: string;
  term?: string | null;
  explainer_sections?: { heading: string; body: string }[];
  faq?: { q: string; a: string }[];
  related?: string[];
  dates_to_know: string[];
  events: { kind: string; at: string; label: string; weight: string }[];
  hero_image: string | null;
  status: "draft" | "published";
  published_at: string | null;
  updated_at: string;
}


export async function publishedPosts(limit = 30): Promise<BlogPost[]> {
  const { db, drafts } = await postReader();
  if (!db) return [];
  const q = db.from("blog_posts").select("*").eq("kind", "week-ahead");
  const { data } = await (drafts ? q.order("week_start", { ascending: false }) : q.eq("status", "published").order("published_at", { ascending: false })).limit(limit);
  return (data ?? []) as BlogPost[];
}

export async function publishedPost(slug: string): Promise<BlogPost | null> {
  const { db, drafts } = await postReader();
  if (!db) return null;
  const q = db.from("blog_posts").select("*").eq("kind", "week-ahead").eq("slug", slug);
  const { data } = await (drafts ? q : q.eq("status", "published")).maybeSingle();
  return (data as BlogPost) ?? null;
}

/** The month-by-sign posts, newest month first. */
export async function publishedMonths(limit = 24): Promise<BlogPost[]> {
  const { db, drafts } = await postReader();
  if (!db) return [];
  const q = db.from("blog_posts").select("*").eq("kind", "article").eq("category", "month");
  const { data } = await (drafts ? q : q.eq("status", "published")).order("occurs_on", { ascending: false }).limit(limit);
  return (data ?? []) as BlogPost[];
}

export async function publishedMonth(slug: string): Promise<BlogPost | null> {
  const { db, drafts } = await postReader();
  if (!db) return null;
  const q = db.from("blog_posts").select("*").eq("kind", "article").eq("category", "month").eq("slug", slug);
  const { data } = await (drafts ? q : q.eq("status", "published")).maybeSingle();
  return (data as BlogPost) ?? null;
}

/**
 * Posts Taylor has approved are saved as drafts with a publish time in
 * published_at. This puts the ones whose time has come on the site. A draft
 * with no publish time is never touched, so nothing goes out unapproved.
 */
export async function publishDue(db: SupabaseClient, now = new Date()) {
  const { data, error } = await db.from("blog_posts")
    .update({ status: "published", updated_at: now.toISOString() })
    .eq("status", "draft").not("published_at", "is", null).lte("published_at", now.toISOString())
    .select("slug, kind");
  if (error) throw new Error(error.message);
  return { published: (data ?? []).map((r) => r.slug as string) };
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
