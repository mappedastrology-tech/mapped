/**
 * Sends the weekly email. Called hourly on Sunday mornings by
 * netlify/functions/newsletter-cron.mts; each call sends a batch and the next
 * call picks up where it stopped. Nothing goes out unless NEWSLETTER_SENDING
 * is "on" and this week's post has been published.
 *
 * Auth: CRON_SECRET as a bearer token; fails closed when unset.
 */
import { NextResponse } from "next/server";
import { serviceDb } from "@/lib/newsletter/db";
import { sendWeekly } from "@/lib/newsletter/weekly";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await sendWeekly(serviceDb()));
  } catch (err) {
    console.error("[newsletter] weekly send failed:", err);
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
