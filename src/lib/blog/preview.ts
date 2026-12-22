/**
 * Drafts on a preview link.
 *
 * A Netlify deploy preview (deploy-preview-<n>--<site>.netlify.app) shows
 * draft posts as well as published ones, read with the server's own access,
 * so Taylor can read a post on the real page before she publishes it. The
 * live site never does: Netlify only sends that host name to a preview, and
 * everywhere else posts are read the public way, published only. The build
 * also has to be a deploy-preview build, so a production deploy never shows a
 * draft whatever host name a request claims.
 */
import { headers } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const PREVIEW_HOST = /^deploy-preview-\d+--[a-z0-9-]+\.netlify\.app$/i;

export async function draftsVisible(): Promise<boolean> {
  try {
    const host = (await headers()).get("host") ?? "";
    return (
      process.env.MAPPED_DEPLOY_CONTEXT === "deploy-preview" &&
      PREVIEW_HOST.test(host) &&
      !!process.env.SUPABASE_SERVICE_ROLE_KEY
    );
  } catch {
    return false; // outside a request, e.g. at build time
  }
}

/** The client to read posts with, and whether drafts count. */
export async function postReader(): Promise<{ db: SupabaseClient | null; drafts: boolean }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return { db: null, drafts: false };
  if (await draftsVisible()) {
    return { db: createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } }), drafts: true };
  }
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return { db: anon ? createClient(url, anon, { auth: { persistSession: false } }) : null, drafts: false };
}

export const isPreviewHost = (host: string) => PREVIEW_HOST.test(host);
