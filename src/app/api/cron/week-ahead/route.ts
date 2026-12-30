/**
 * Drafts next week's week-ahead post (and, with ?job=, the next holiday
 * post or chart lesson). Was called by a Saturday Netlify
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
import { draftUpcomingHoliday, draftNextLesson } from "@/lib/blog/guides";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    // ?job=holiday drafts the next witch's holiday post if one is within three
    // weeks; ?job=lesson drafts the next chart lesson; anything else, the week.
    const job = new URL(request.url).searchParams.get("job");
    const db = serviceDb();
    const result = job === "holiday" ? await draftUpcomingHoliday(db)
      : job === "lesson" ? await draftNextLesson(db)
      : await draftNextWeek(db);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[week-ahead] draft failed:", err);
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
