/**
 * Sunday mornings: send the weekly email in batches (see /api/cron/newsletter).
 * Sends nothing unless NEWSLETTER_SENDING is "on" in Netlify's environment and
 * this week's post is published. Needs CRON_SECRET. Production deploys only.
 */
import type { Config } from "@netlify/functions";

export default async () => {
  const base = process.env.URL, secret = process.env.CRON_SECRET;
  if (!base || !secret) return new Response("Missing URL or CRON_SECRET", { status: 500 });
  const res = await fetch(`${base}/api/cron/newsletter`, { headers: { Authorization: `Bearer ${secret}` } });
  const body = await res.text();
  console.log(`[newsletter-cron] ${res.status} ${body.slice(0, 500)}`);
  return new Response(body, { status: res.status });
};

// Every hour from 13:00 to 17:00 UTC on Sunday: about 7 to 11 AM Central.
export const config: Config = { schedule: "0 13-17 * * 0" };
