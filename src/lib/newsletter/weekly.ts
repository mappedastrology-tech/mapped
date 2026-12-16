/**
 * The Sunday send: this week's published week-ahead post, personalized for
 * every confirmed subscriber.
 *
 * Safe to run again and again. Each person gets at most one email per week
 * (newsletter_sends has a unique row per person per week, written before the
 * next person is tried), and each run sends at most BATCH, so an hourly job
 * on Sunday morning works through a long list without hitting a time limit.
 *
 * With NEWSLETTER_SENDING anything but "on", nothing is sent: the run only
 * reports how many people it would have emailed.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { weekStartCentral, weekLabel } from "@/lib/weekAhead/sky";
import { ymdCentral, type BlogPost } from "@/lib/blog/posts";
import { weeklyEmail, weeklySubject } from "@/lib/newsletter/email";
import { newsletterConfig, missingForSending, tokenLinks } from "@/lib/newsletter/config";
import { sendEmail } from "@/lib/newsletter/send";

const BATCH = 80;

export async function sendWeekly(db: SupabaseClient, now = new Date()) {
  // On Sunday, the coming week starts tomorrow.
  const monday = weekStartCentral(now);
  const week_start = ymdCentral(monday);
  const { data: post } = await db.from("blog_posts").select("*")
    .eq("kind", "week-ahead").eq("week_start", week_start).eq("status", "published").maybeSingle();
  if (!post) return { week_start, sent: 0, reason: "This week's post isn't published yet." };

  const { data: subs } = await db.from("newsletter_subscribers")
    .select("id, email, sun, moon, rising, first_name, token").eq("status", "active");
  const { data: done } = await db.from("newsletter_sends").select("subscriber_id").eq("week_start", week_start);
  const already = new Set((done ?? []).map((r) => r.subscriber_id));
  const todo = (subs ?? []).filter((s) => !already.has(s.id));

  const cfg = newsletterConfig();
  if (!cfg.sendingOn) return { week_start, sent: 0, waiting: todo.length, reason: "Sending is switched off." };
  const missing = missingForSending();
  if (missing.length) return { week_start, sent: 0, waiting: todo.length, reason: `Missing ${missing.join(", ")}.` };

  const p = post as BlogPost;
  const forEmail = {
    slug: p.slug, title: p.title, intro: p.intro, signs: p.signs, dates_to_know: p.dates_to_know,
    week_label: weekLabel(monday),
  };
  let sent = 0, failed = 0;
  for (const s of todo.slice(0, BATCH)) {
    const links = tokenLinks(s.token);
    const { html, text } = weeklyEmail(s, forEmail, links, cfg.postalAddress);
    // Claim the row first, so a crash after sending can't send it twice.
    const claim = await db.from("newsletter_sends").insert({ subscriber_id: s.id, week_start, post_id: p.id, status: "sent" }).select("id").single();
    if (claim.error) continue; // someone else's run already has this person
    const r = await sendEmail({ to: s.email, subject: weeklySubject(s, forEmail), html, text, unsubscribeUrl: links.unsubscribe });
    if (r.ok) { sent++; await db.from("newsletter_sends").update({ provider_id: r.id }).eq("id", claim.data.id); }
    else { failed++; await db.from("newsletter_sends").update({ status: "failed", error: r.error.slice(0, 500) }).eq("id", claim.data.id); }
  }
  return { week_start, sent, failed, remaining: Math.max(0, todo.length - BATCH) };
}
