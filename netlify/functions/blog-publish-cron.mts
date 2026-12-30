/**
 * Every 15 minutes: publish approved blog posts whose time has come (see
 * /api/cron/blog-publish). Needs CRON_SECRET, like notifications-cron.
 * Runs on production deploys only.
 */
import type { Config } from "@netlify/functions";

export default async () => {
  const base = process.env.URL, secret = process.env.CRON_SECRET;
  if (!base || !secret) return new Response("Missing URL or CRON_SECRET", { status: 500 });
  const res = await fetch(`${base}/api/cron/blog-publish`, { headers: { Authorization: `Bearer ${secret}` } });
  const body = await res.text();
  if (!res.ok || !body.includes('"published":[]')) console.log(`[blog-publish-cron] ${res.status} ${body.slice(0, 500)}`);
  return new Response(body, { status: res.status });
};

export const config: Config = { schedule: "*/15 * * * *" };
