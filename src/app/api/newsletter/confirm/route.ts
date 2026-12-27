/**
 * Confirming a weekly-email sign-up, by the token in the confirm email.
 *
 * GET is the link itself. It changes nothing: it opens the newsletter page,
 * which confirms (POST) as it loads. Mail scanners open every link in an email
 * to check it, and a GET that confirmed would sign up someone who never asked
 * and never opened the email.
 */
import { NextResponse } from "next/server";
import { serviceDb, isToken } from "@/lib/newsletter/db";
import { siteOrigin } from "@/lib/newsletter/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!isToken(token)) return NextResponse.json({ ok: false }, { status: 404 });
  const db = serviceDb();
  const { data, error } = await db.from("newsletter_subscribers").select("id, status").eq("token", token).maybeSingle();
  if (error) return NextResponse.json({ ok: false }, { status: 503 });
  if (!data) return NextResponse.json({ ok: false }, { status: 404 });
  if (data.status !== "active") {
    const { error: failed } = await db.from("newsletter_subscribers")
      .update({ status: "active", confirmed_at: new Date().toISOString(), unsubscribed_at: null })
      .eq("id", data.id);
    if (failed) return NextResponse.json({ ok: false }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const origin = siteOrigin();
  return NextResponse.redirect(
    isToken(token) ? `${origin}/newsletter?state=confirm&token=${encodeURIComponent(token)}` : `${origin}/newsletter?state=bad-link`, 303);
}
