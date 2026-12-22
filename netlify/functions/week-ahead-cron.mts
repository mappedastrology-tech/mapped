/**
 * Saturday: draft next week's week-ahead post, the next witch's holiday post
 * if one falls within three weeks, and the next chart lesson (see
 * /api/cron/week-ahead). One request per job, so a slow write can't starve
 * the others. Everything is a draft; a person publishes it from /admin/blog.
 * Needs CRON_SECRET, like notifications-cron. Runs on production deploys only.
 */
import type { Config } from "@netlify/functions";

export default async () => {
  const base = process.env.URL, secret = process.env.CRON_SECRET;
  if (!base || !secret) return new Response("Missing URL or CRON_SECRET", { status: 500 });
  const results: string[] = [];
  let worst = 200;
  for (const job of ["week", "holiday", "lesson"]) {
    const res = await fetch(`${base}/api/cron/week-ahead?job=${job}`, { headers: { Authorization: `Bearer ${secret}` } });
    const body = await res.text();
    console.log(`[week-ahead-cron] ${job} ${res.status} ${body.slice(0, 500)}`);
    results.push(`${job}: ${res.status} ${body.slice(0, 300)}`);
    worst = Math.max(worst, res.status);
  }
  return new Response(results.join("\n"), { status: worst });
};

// 15:00 UTC Saturday = 9 or 10 AM Central, leaving the weekend to read it.
export const config: Config = { schedule: "0 15 * * 6" };
