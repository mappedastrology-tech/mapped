/**
 * Unsubscribe, by the token in every email.
 *
 * POST is the one-click unsubscribe mail apps send on their own (RFC 8058,
 * required by Gmail and Yahoo for bulk senders): it must work with no page and
 * no further click. GET is the footer link a person taps; it unsubscribes and
 * shows a page that says so, with a way back in.
 */
import { NextResponse } from "next/server";
import { serviceDb, isToken } from "@/lib/newsletter/db";
import { siteOrigin } from "@/lib/newsletter/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function unsubscribe(token: string | null): Promise<boolean> {
  if (!isToken(token)) return false;
  const { data } = await serviceDb().from("newsletter_subscribers")
    .update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() })
    .eq("token", token).select("id");
  return !!data?.length;
}

export async function POST(request: Request) {
  const ok = await unsubscribe(new URL(request.url).searchParams.get("token"));
  return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const ok = await unsubscribe(token);
  const origin = siteOrigin();
  return NextResponse.redirect(
    ok ? `${origin}/newsletter?state=unsubscribed&token=${encodeURIComponent(token!)}` : `${origin}/newsletter?state=bad-link`, 303);
}
