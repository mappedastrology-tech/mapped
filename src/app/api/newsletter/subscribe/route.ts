/**
 * POST /api/newsletter/subscribe
 *   { email, sun?, moon?, rising?, first_name?, source?, website?, touch? }
 *
 * Saves the person as 'pending' and emails them a confirm link (double
 * opt-in): nobody gets the weekly email until they tap it, so a typo or a
 * stranger's address never ends up on the list.
 *
 * The answer is the same whether or not the address was already on the list,
 * so the form can't be used to find out who subscribes. Someone already
 * confirmed just has their signs updated.
 *
 * `website` is a honeypot: a hidden field people never fill in and bots do.
 */

import { NextResponse } from "next/server";
import { serviceDb, cleanEmail, cleanName } from "@/lib/newsletter/db";
import { normalizeSign } from "@/lib/newsletter/personalize";
import { confirmEmail } from "@/lib/newsletter/email";
import { newsletterConfig, tokenLinks } from "@/lib/newsletter/config";
import { sendEmail } from "@/lib/newsletter/send";
import { checkRateLimitDurable, getClientIP } from "@/lib/rateLimit";
import { withCors, corsPreflight } from "@/lib/cors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OK = { ok: true, message: "Check your email for a link to confirm." };
const CONFIRM_RESEND_GAP_MS = 10 * 60 * 1000;

async function handlePOST(request: Request) {
  const ip = getClientIP(request);
  const rl = await checkRateLimitDurable(`newsletter-sub:${ip}`, 5, 10 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Bad request" }, { status: 400 }); }
  if (typeof body.website === "string" && body.website.trim()) return NextResponse.json(OK);

  const email = cleanEmail(body.email);
  if (!email) return NextResponse.json({ error: "That email address doesn't look right." }, { status: 400 });
  // Signs are optional here: the sign-up asks only for an email, and readers
  // add their Sun, Moon and Rising after they confirm (app/newsletter).
  const sun = normalizeSign(body.sun);
  const moon = normalizeSign(body.moon);
  const rising = normalizeSign(body.rising);
  const first_name = cleanName(body.first_name);
  const source = typeof body.source === "string" ? body.source.slice(0, 60) : "website";
  // Where they came from, as the page recorded it (lib/tracking). Kept only on
  // the first sign-up, so a later visit doesn't overwrite the ad that found them.
  const t = (body.touch && typeof body.touch === "object" ? body.touch : {}) as Record<string, unknown>;
  const clip = (x: unknown, n: number) => (typeof x === "string" && x.trim() ? x.trim().slice(0, n) : null);
  const touch = {
    utm_source: clip(t.source, 80), utm_medium: clip(t.medium, 80), utm_campaign: clip(t.campaign, 80),
    utm_content: clip(t.content, 80), referrer: clip(t.referrer, 120), landing_page: clip(t.landing, 120),
  };

  const db = serviceDb();
  const { data: existing } = await db.from("newsletter_subscribers")
    .select("id, status, token, confirm_sent_at").eq("email", email).maybeSingle();

  let token: string;
  let needsConfirm = true;
  let lastConfirm: string | null = null;
  if (existing) {
    token = existing.token;
    lastConfirm = existing.confirm_sent_at;
    needsConfirm = existing.status !== "active";
    await db.from("newsletter_subscribers").update({
      // Only what this form actually gave: an email-only sign-up must not
      // wipe signs the reader saved earlier.
      ...(sun ? { sun } : {}), ...(moon ? { moon } : {}), ...(rising ? { rising } : {}),
      ...(first_name ? { first_name } : {}),
      ...(existing.status === "unsubscribed" ? { status: "pending", unsubscribed_at: null } : {}),
    }).eq("id", existing.id);
  } else {
    const { data, error } = await db.from("newsletter_subscribers")
      .insert({ email, sun, moon, rising, first_name, source, status: "pending", ...touch })
      .select("token").single();
    if (error || !data) return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    token = data.token;
  }

  if (needsConfirm) {
    const recently = lastConfirm && Date.now() - new Date(lastConfirm).getTime() < CONFIRM_RESEND_GAP_MS;
    const cfg = newsletterConfig();
    if (!recently && cfg.postalAddress) {
      const m = confirmEmail(tokenLinks(token).confirm, cfg.postalAddress);
      const sent = await sendEmail({ to: email, subject: m.subject, html: m.html, text: m.text });
      if (sent.ok) await db.from("newsletter_subscribers").update({ confirm_sent_at: new Date().toISOString() }).eq("email", email);
      else console.error("[newsletter] confirm email failed:", sent.error);
    }
  }
  return NextResponse.json(OK);
}

export const POST = withCors(handlePOST);
export const OPTIONS = corsPreflight;
