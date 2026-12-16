/**
 * Drafts next week's week-ahead post. Called by the Saturday Netlify
 * scheduled function (netlify/functions/week-ahead-cron.mts).
 *
 * It only ever writes a DRAFT. Publishing is a person pressing Publish on
 * /admin/blog after reading it.
 *
 * Auth: CRON_SECRET as a bearer token; fails closed when unset.
 */
import { NextResponse } from "next/server";
import { serviceDb } from "@/lib/newsletter/db";
import { draftNextWeek } from "@/lib/blog/posts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await draftNextWeek(serviceDb());
    return NextResponse.json(result);
  } catch (err) {
    console.error("[week-ahead] draft failed:", err);
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
