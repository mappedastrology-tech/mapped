/**
 * Saturday: draft next week's week-ahead post (see /api/cron/week-ahead).
 * It only writes a draft; a person publishes it from /admin/blog.
 * Needs CRON_SECRET, like notifications-cron. Runs on production deploys only.
 */
import type { Config } from "@netlify/functions";

export default async () => {
  const base = process.env.URL, secret = process.env.CRON_SECRET;
  if (!base || !secret) return new Response("Missing URL or CRON_SECRET", { status: 500 });
  const res = await fetch(`${base}/api/cron/week-ahead`, { headers: { Authorization: `Bearer ${secret}` } });
  const body = await res.text();
  console.log(`[week-ahead-cron] ${res.status} ${body.slice(0, 500)}`);
  return new Response(body, { status: res.status });
};

// 15:00 UTC Saturday = 9 or 10 AM Central, leaving the weekend to read it.
export const config: Config = { schedule: "0 15 * * 6" };
