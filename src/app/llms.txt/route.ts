/**
 * /llms.txt — a plain-text map of the public site for AI assistants, in the
 * llms.txt convention: what Mapped is, and links to every page worth citing.
 * Website only (parked out of the app build).
 */
import { publishedMonths, publishedPosts } from "@/lib/blog/posts";
import { publishedExplainers } from "@/lib/blog/explainers";
import { publishedGuides } from "@/lib/blog/guides";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mapped-astrology.netlify.app";

export async function GET() {
  const [posts, terms, holidays, lessons, months, articles] = await Promise.all([
    publishedPosts(12), publishedExplainers(), publishedGuides("holiday"), publishedGuides("lesson"), publishedMonths(12), publishedGuides("article"),
  ]);
  const lines = [
    "# Mapped",
    "",
    "> Mapped is an astrology app that reads the sky against a person's own birth chart and explains it for beginners. It covers Western and Vedic astrology, relationships, numerology and Human Design. Mapped publishes a free weekly astrology outlook, a beginner's astrology glossary, lessons on reading a birth chart, and posts on the witch's holidays with simple rituals.",
    "",
    "## Weekly outlook",
    `- [All weekly outlooks](${SITE_URL}/blog): the week's sky and what it means, published each week`,
    ...posts.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.dek}`),
    "",
    "## The month by sign",
    ...months.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.answer || p.dek}`),
    "",
    "## Daily posts",
    ...articles.slice(0, 60).map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.answer || p.dek}`),
    "",
    "## Glossary",
    `- [Astrology glossary](${SITE_URL}/glossary): beginner explanations of astrology terms`,
    ...terms.map((t) => `- [${t.title}](${SITE_URL}/glossary/${t.slug}): ${t.answer}`),
    "",
    "## Learn your chart",
    `- [Chart lessons](${SITE_URL}/astrology): where to look in a birth chart for love, marriage, career, creativity and more`,
    ...lessons.map((l) => `- [${l.title}](${SITE_URL}/astrology/${l.slug}): ${l.answer}`),
    "",
    "## Holidays and rituals",
    `- [The witch's holidays](${SITE_URL}/holidays): the eight sabbats of the Wheel of the Year, with simple rituals`,
    ...holidays.map((h) => `- [${h.title}](${SITE_URL}/holidays/${h.slug}): ${h.answer}`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
