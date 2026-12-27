/**
 * Unsubscribe, by the token in every email.
 *
 * POST is the one-click unsubscribe mail apps send on their own (RFC 8058,
 * required by Gmail and Yahoo for bulk senders): it must work with no page and
 * no further click. GET is the footer link a person taps. It changes nothing
 * itself: it opens the newsletter page, which unsubscribes as it loads and says
 * so, with a way back in. Mail scanners open every link in an email to check
 * it, and a GET that acted would quietly take those readers off the list.
 */
import { NextResponse } from "next/server";
import { serviceDb, isToken } from "@/lib/newsletter/db";
import { siteOrigin } from "@/lib/newsletter/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function unsubscribe(token: string | null): Promise<boolean | "try-again"> {
  if (!isToken(token)) return false;
  const { data, error } = await serviceDb().from("newsletter_subscribers")
    .update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() })
    .eq("token", token).select("id");
  return error ? "try-again" : !!data?.length;
}

export async function POST(request: Request) {
  const ok = await unsubscribe(new URL(request.url).searchParams.get("token"));
  if (ok === "try-again") return NextResponse.json({ ok: false }, { status: 503 });
  return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const origin = siteOrigin();
  return NextResponse.redirect(
    isToken(token) ? `${origin}/newsletter?state=unsubscribe&token=${encodeURIComponent(token)}` : `${origin}/newsletter?state=bad-link`, 303);
}
