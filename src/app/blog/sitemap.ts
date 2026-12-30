import type { MetadataRoute } from "next";
import { publishedMonths, publishedPosts } from "@/lib/blog/posts";
import { publishedExplainers } from "@/lib/blog/explainers";
import { publishedGuides } from "@/lib/blog/guides";

/**
 * /blog/sitemap.xml — every published day, week and month post, glossary page,
 * holiday post and chart lesson, read
 * on request so a page is listed the moment it is published. Website only:
 * the blog folder is parked out of the app build, so this can be dynamic.
 */
export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mapped-astrology.netlify.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, terms, holidays, lessons, months, articles] = await Promise.all([
    publishedPosts(200), publishedExplainers(), publishedGuides("holiday"), publishedGuides("lesson"), publishedMonths(60), publishedGuides("article"),
  ]);
  return [
    ...[...months, ...articles].map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: new Date(p.updated_at), changeFrequency: "monthly" as const, priority: 0.8 })),
    ...posts.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: new Date(p.updated_at), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...terms.map((t) => ({ url: `${SITE_URL}/glossary/${t.slug}`, lastModified: new Date(t.updated_at), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...holidays.map((h) => ({ url: `${SITE_URL}/holidays/${h.slug}`, lastModified: new Date(h.updated_at), changeFrequency: "yearly" as const, priority: 0.7 })),
    ...lessons.map((l) => ({ url: `${SITE_URL}/astrology/${l.slug}`, lastModified: new Date(l.updated_at), changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
