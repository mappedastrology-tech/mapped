/**
 * /api/admin/blog — review, edit and publish week-ahead posts. Admins only;
 * everyone else gets the same 404 as an unknown URL (see lib/admin).
 *
 * GET  → { posts, subscribers: { active, pending }, email: { missing, sendingOn } }
 * POST { action: "draft", force? }                  write next week's draft now
 *      { action: "save", id, title, dek, intro, sections, signs, dates_to_know }
 *      { action: "publish" | "unpublish", id }
 *      { action: "test-email", id, sun, moon, rising }  sends the email to the
 *                                                    admin's own address only
 *      { action: "draft-explainer", term, question?, category? }  a glossary draft
 *      { action: "save-explainer", id, title, answer, dek, explainer_sections, faq, related }
 *      { action: "draft-holiday", key, year }            a witch's holiday post
 *      { action: "draft-lesson", topic }                  a chart lesson
 *      { action: "save-guide", id, title, answer, dek, explainer_sections, faq, related, rituals }
 */
import { NextResponse } from "next/server";
import { getAuthedUserId } from "@/lib/apiAuth";
import { isAdmin } from "@/lib/admin";
import { serviceDb } from "@/lib/newsletter/db";
import { draftNextWeek, type BlogPost } from "@/lib/blog/posts";
import { draftExplainer, STARTER_TERMS, CATEGORY_NAMES, termSlug, type ExplainerCategory } from "@/lib/blog/explainers";
import { normalizeSign } from "@/lib/newsletter/personalize";
import { draftHoliday, draftLesson, upcomingHolidays, holidaySlug, LESSON_TOPICS, lessonSlug } from "@/lib/blog/guides";
import { weeklyEmail, weeklySubject } from "@/lib/newsletter/email";
import { missingForSending, newsletterConfig, siteOrigin } from "@/lib/newsletter/config";
import { sendEmail } from "@/lib/newsletter/send";
import { weekLabel } from "@/lib/weekAhead/sky";
import { withCors, corsPreflight } from "@/lib/cors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NOT_FOUND = () => NextResponse.json({ error: "Not found" }, { status: 404 });
const str = (x: unknown, max: number) => (typeof x === "string" ? x.slice(0, max) : "");

async function handleGET(request: Request) {
  if (!isAdmin(await getAuthedUserId(request))) return NOT_FOUND();
  const db = serviceDb();
  const [{ data: posts }, active, pending, { data: rows }] = await Promise.all([
    db.from("blog_posts").select("*").eq("kind", "week-ahead").order("week_start", { ascending: false }).limit(12),
    db.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("status", "active"),
    db.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("newsletter_subscribers").select("status, utm_source, utm_campaign, source, created_at").limit(10000),
  ]);
  // Where sign-ups came from, and how many arrived each week: the numbers
  // that say whether an ad is working.
  const bySource = new Map<string, { total: number; confirmed: number }>();
  const byWeek = new Map<string, number>();
  for (const r of (rows ?? []) as { status: string; utm_source: string | null; utm_campaign: string | null; created_at: string }[]) {
    const key = [r.utm_source || "direct or unknown", r.utm_campaign].filter(Boolean).join(" · ");
    const b = bySource.get(key) ?? { total: 0, confirmed: 0 };
    b.total++;
    if (r.status === "active") b.confirmed++;
    bySource.set(key, b);
    const d = new Date(r.created_at);
    const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)));
    const wk = monday.toISOString().slice(0, 10);
    byWeek.set(wk, (byWeek.get(wk) ?? 0) + 1);
  }
  const { data: explainers } = await db.from("blog_posts")
    .select("id, slug, term, title, answer, dek, explainer_sections, faq, related, category, status, published_at, updated_at")
    .eq("kind", "explainer").order("term");
  const have = new Set((explainers ?? []).map((e) => e.slug));
  const { data: guides } = await db.from("blog_posts")
    .select("id, slug, kind, term, title, answer, dek, explainer_sections, rituals, faq, related, occurs_on, status, published_at, updated_at")
    .in("kind", ["holiday", "lesson"]).order("updated_at", { ascending: false });
  const guideSlugs = new Set((guides ?? []).map((g) => g.slug));
  return NextResponse.json({
    admin: true,
    guides: guides ?? [],
    // The next holidays, each with whether its post exists yet.
    holidays: upcomingHolidays(new Date(), 366).slice(0, 8).map((h) => ({
      key: h.holiday.key, name: h.holiday.name, year: h.year, date: h.date, slug: holidaySlug(h.holiday, h.year),
      written: guideSlugs.has(holidaySlug(h.holiday, h.year)),
    })),
    // Chart lessons not yet drafted, in the order worth writing them.
    lessonTopics: LESSON_TOPICS.filter((t) => !guideSlugs.has(lessonSlug(t.topic))),
    explainers: explainers ?? [],
    // The beginner questions not yet drafted, in the order worth writing them.
    starters: STARTER_TERMS.filter((t) => !have.has(termSlug(t.term))),
    categories: CATEGORY_NAMES,
    posts: posts ?? [],
    subscribers: { active: active.count ?? 0, pending: pending.count ?? 0 },
    sources: [...bySource].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.total - a.total).slice(0, 20),
    weeks: [...byWeek].map(([week, count]) => ({ week, count })).sort((a, b) => a.week.localeCompare(b.week)).slice(-26),
    email: { missing: missingForSending(), sendingOn: newsletterConfig().sendingOn },
  });
}

async function handlePOST(request: Request) {
  const userId = await getAuthedUserId(request);
  if (!isAdmin(userId)) return NOT_FOUND();
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Bad request" }, { status: 400 }); }
  const db = serviceDb();
  const id = str(body.id, 64);

  switch (body.action) {
    case "draft": {
      try { return NextResponse.json(await draftNextWeek(db, new Date(), body.force === true)); }
      catch (err) { return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 }); }
    }
    case "draft-explainer": {
      const cat = typeof body.category === "string" && body.category in CATEGORY_NAMES ? (body.category as ExplainerCategory) : undefined;
      try { return NextResponse.json(await draftExplainer(db, str(body.term, 80), str(body.question, 160) || undefined, cat)); }
      catch (err) { return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 }); }
    }
    case "save-explainer": {
      const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body.title === "string") update.title = str(body.title, 160);
      if (typeof body.answer === "string") update.answer = str(body.answer, 800);
      if (typeof body.dek === "string") update.dek = str(body.dek, 300);
      if (Array.isArray(body.explainer_sections)) update.explainer_sections = (body.explainer_sections as Record<string, unknown>[]).slice(0, 8)
        .map((s) => ({ heading: str(s.heading, 160), body: str(s.body, 2500) })).filter((s) => s.heading || s.body);
      if (Array.isArray(body.faq)) update.faq = (body.faq as Record<string, unknown>[]).slice(0, 8)
        .map((f) => ({ q: str(f.q, 200), a: str(f.a, 800) })).filter((f) => f.q && f.a);
      if (Array.isArray(body.related)) update.related = (body.related as unknown[]).slice(0, 8).map((r) => str(r, 80)).filter(Boolean);
      const { error } = await db.from("blog_posts").update(update).eq("id", id).eq("kind", "explainer");
      return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
    }
    case "draft-holiday": {
      const year = Number(body.year);
      if (!Number.isInteger(year) || year < 2026 || year > 2100) return NextResponse.json({ error: "Bad year" }, { status: 400 });
      try { return NextResponse.json(await draftHoliday(db, str(body.key, 40), year)); }
      catch (err) { return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 }); }
    }
    case "draft-lesson": {
      try { return NextResponse.json(await draftLesson(db, str(body.topic, 60))); }
      catch (err) { return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 }); }
    }
    case "save-guide": {
      const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body.title === "string") update.title = str(body.title, 160);
      if (typeof body.answer === "string") update.answer = str(body.answer, 800);
      if (typeof body.dek === "string") update.dek = str(body.dek, 300);
      if (Array.isArray(body.explainer_sections)) update.explainer_sections = (body.explainer_sections as Record<string, unknown>[]).slice(0, 8)
        .map((s) => ({ heading: str(s.heading, 160), body: str(s.body, 2500) })).filter((s) => s.heading || s.body);
      if (Array.isArray(body.faq)) update.faq = (body.faq as Record<string, unknown>[]).slice(0, 8)
        .map((f) => ({ q: str(f.q, 200), a: str(f.a, 800) })).filter((f) => f.q && f.a);
      if (Array.isArray(body.related)) update.related = (body.related as unknown[]).slice(0, 8).map((r) => str(r, 80)).filter(Boolean);
      if (Array.isArray(body.rituals)) update.rituals = (body.rituals as Record<string, unknown>[]).slice(0, 6).map((r) => ({
        name: str(r.name, 120), time: str(r.time, 40), when: str(r.when, 40) || undefined,
        needs: Array.isArray(r.needs) ? (r.needs as unknown[]).slice(0, 12).map((n) => str(n, 120)).filter(Boolean) : [],
        steps: Array.isArray(r.steps) ? (r.steps as unknown[]).slice(0, 12).map((n) => str(n, 600)).filter(Boolean) : [],
        note: str(r.note, 400) || undefined,
      })).filter((r) => r.name && r.steps.length);
      const { error } = await db.from("blog_posts").update(update).eq("id", id).in("kind", ["holiday", "lesson"]);
      return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
    }
    case "save": {
      const signs: Record<string, string> = {};
      if (body.signs && typeof body.signs === "object") {
        for (const [k, v] of Object.entries(body.signs as Record<string, unknown>)) {
          const s = normalizeSign(k);
          if (s) signs[s] = str(v, 1200);
        }
      }
      const sections = Array.isArray(body.sections) ? (body.sections as Record<string, unknown>[]).slice(0, 20).map((s) => ({
        at: str(s.at, 40), heading: str(s.heading, 140), plainName: str(s.plainName, 80), body: str(s.body, 2000),
        who: str(s.who, 600) || undefined,
        whoSigns: Array.isArray(s.whoSigns) ? (s.whoSigns as unknown[]).map((x) => normalizeSign(x)).filter((x): x is NonNullable<typeof x> => !!x) : undefined,
      })) : undefined;
      const dates = Array.isArray(body.dates_to_know) ? (body.dates_to_know as unknown[]).slice(0, 8).map((d) => str(d, 200)) : undefined;
      const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body.title === "string") update.title = str(body.title, 160);
      if (typeof body.dek === "string") update.dek = str(body.dek, 400);
      if (typeof body.intro === "string") update.intro = str(body.intro, 2000);
      if (sections) update.sections = sections;
      if (Object.keys(signs).length) update.signs = signs;
      if (dates) update.dates_to_know = dates;
      const { error } = await db.from("blog_posts").update(update).eq("id", id);
      return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
    }
    case "publish":
    case "unpublish": {
      const publish = body.action === "publish";
      const { error } = await db.from("blog_posts").update({
        status: publish ? "published" : "draft",
        published_at: publish ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      }).eq("id", id);
      return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
    }
    case "test-email": {
      const missing = missingForSending();
      if (missing.length) return NextResponse.json({ error: `Email isn't set up yet: missing ${missing.join(", ")}.` }, { status: 400 });
      const { data: post } = await db.from("blog_posts").select("*").eq("id", id).maybeSingle();
      if (!post) return NextResponse.json({ error: "No such post" }, { status: 404 });
      const { data: u } = await db.auth.admin.getUserById(userId!);
      const to = u?.user?.email;
      if (!to) return NextResponse.json({ error: "Your account has no email address" }, { status: 400 });
      const p = post as BlogPost;
      const sub = { sun: normalizeSign(body.sun), moon: normalizeSign(body.moon), rising: normalizeSign(body.rising), first_name: null };
      const monday = new Date(`${p.week_start}T12:00:00Z`);
      const forEmail = { slug: p.slug, title: p.title, intro: p.intro, signs: p.signs, dates_to_know: p.dates_to_know, week_label: weekLabel(monday) };
      const origin = siteOrigin();
      const { html, text } = weeklyEmail(sub, forEmail, { unsubscribe: `${origin}/newsletter`, manage: `${origin}/newsletter` }, newsletterConfig().postalAddress);
      const r = await sendEmail({ to, subject: `[Test] ${weeklySubject(sub, forEmail)}`, html, text });
      return r.ok ? NextResponse.json({ ok: true, to }) : NextResponse.json({ error: r.error }, { status: 502 });
    }
    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
}

export const GET = withCors(handleGET);
export const POST = withCors(handlePOST);
export const OPTIONS = corsPreflight;
