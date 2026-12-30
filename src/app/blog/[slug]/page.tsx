/**
 * /blog/[slug] — the week ahead, the month by sign, or the day's post.
 * Website only (parked out of the app build). Reads the published post on
 * request; a draft or a wrong slug is a plain 404.
 */
import type { Metadata } from "next";
import { shareAs } from "@/lib/shareImage";
import { notFound } from "next/navigation";
import DailyArticle from "@/components/blog/DailyArticle";
import MoonArticle from "@/components/blog/MoonArticle";
import SignArticle from "@/components/blog/SignArticle";
import { publishedMonth, publishedMonths, publishedPost, publishedPosts } from "@/lib/blog/posts";
import { publishedGuide, publishedGuides } from "@/lib/blog/guides";
import { moonFacts } from "@/lib/blog/moon";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

/** A week, a month or a day's post; each has its own columns, so each has its own reader. */
async function find(slug: string) {
  const week = await publishedPost(slug);
  if (week) return { kind: "week" as const, post: week };
  const month = await publishedMonth(slug);
  if (month) return { kind: "month" as const, post: month };
  const guide = await publishedGuide("article", slug);
  return guide ? { kind: "article" as const, post: guide } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const hit = await find(slug);
  if (!hit) return { title: "Not found — Mapped" };
  const { title, dek, updated_at } = hit.post;
  return {
    title: `${title} — Mapped`,
    description: dek,
    alternates: { canonical: `/blog/${slug}` },
    // Lets Google show the sharing picture large and quote as much of the text as it needs.
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    ...shareAs(hit.kind, slug, title, dek, updated_at),
  };
}

export default async function BlogPost({ params }: Params) {
  const { slug } = await params;
  const hit = await find(slug);
  if (!hit) notFound();
  if (hit.kind === "article") {
    // Every day's post links to the newest month and week by sign and to two other days, so none of them is a dead end.
    const [month, week, days] = await Promise.all([publishedMonths(1), publishedPosts(1), publishedGuides("article")]);
    const more = [...month, ...week, ...days.filter((d) => d.slug !== slug).slice(0, 2)];
    const next = more.map((p) => ({ href: `/blog/${p.slug}`, title: p.title }));
    // A New Moon, Full Moon or quarter has its own look, which follows the Moon down the page.
    const moon = hit.post.category === "moon" ? moonFacts(hit.post) : null;
    return moon ? <MoonArticle g={hit.post} moon={moon} more={next} /> : <DailyArticle g={hit.post} more={next} />;
  }
  // A month points to the newest weeks, and a week points to its month.
  const next = hit.kind === "month" ? await publishedPosts(3) : (await publishedMonths(1));
  return <SignArticle post={hit.post} more={next.map((p) => ({ href: `/blog/${p.slug}`, title: p.title }))} />;
}
