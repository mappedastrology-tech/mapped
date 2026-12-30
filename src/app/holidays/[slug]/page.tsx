/**
 * /holidays/[slug] — one published holiday post (lib/blog/guides). Website only,
 * parked out of the app build. A draft or a wrong slug is a plain 404.
 */
import type { Metadata } from "next";
import { shareAs } from "@/lib/shareImage";
import { notFound } from "next/navigation";
import GuideArticle from "@/components/blog/GuideArticle";
import { publishedGuide } from "@/lib/blog/guides";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const g = await publishedGuide("holiday", slug);
  if (!g) return { title: "Not found — Mapped" };
  return {
    title: `${g.title} — Mapped`,
    description: g.dek || g.answer.slice(0, 155),
    alternates: { canonical: `/holidays/${g.slug}` },
    ...shareAs("holiday", g.slug, g.title, g.dek || g.answer, g.updated_at),
  };
}

export default async function Page({ params }: Params) {
  const { slug } = await params;
  const g = await publishedGuide("holiday", slug);
  if (!g) notFound();
  return <GuideArticle g={g} />;
}
