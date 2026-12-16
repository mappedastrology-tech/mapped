/**
 * GET /api/newsletter/confirm?token=…  — the link in the confirm email.
 * Marks the person active and sends them to the newsletter page, which says so.
 */
import { NextResponse } from "next/server";
import { serviceDb, isToken } from "@/lib/newsletter/db";
import { siteOrigin } from "@/lib/newsletter/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const origin = siteOrigin();
  if (!isToken(token)) return NextResponse.redirect(`${origin}/newsletter?state=bad-link`, 303);
  const db = serviceDb();
  const { data } = await db.from("newsletter_subscribers").select("id, status").eq("token", token).maybeSingle();
  if (!data) return NextResponse.redirect(`${origin}/newsletter?state=bad-link`, 303);
  if (data.status !== "active") {
    await db.from("newsletter_subscribers")
      .update({ status: "active", confirmed_at: new Date().toISOString(), unsubscribed_at: null })
      .eq("id", data.id);
  }
  return NextResponse.redirect(`${origin}/newsletter?state=confirmed&token=${encodeURIComponent(token)}`, 303);
}
