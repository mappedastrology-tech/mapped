/**
 * Puts approved posts on the site when their publish time comes (see
 * publishDue in lib/blog/posts). Called every 15 minutes by the Netlify
 * scheduled function netlify/functions/blog-publish-cron.mts. It writes
 * nothing itself and never publishes a draft that has no publish time.
 *
 * Auth: CRON_SECRET as a bearer token; fails closed when unset.
 */
import { NextResponse } from "next/server";
import { serviceDb } from "@/lib/newsletter/db";
import { publishDue } from "@/lib/blog/posts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await publishDue(serviceDb()));
  } catch (err) {
    console.error("[blog-publish] failed:", err);
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
