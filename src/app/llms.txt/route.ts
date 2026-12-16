/**
 * /llms.txt — a plain-text map of the public site for AI assistants, in the
 * llms.txt convention: what Mapped is, and links to every page worth citing.
 * Website only (parked out of the app build).
 */
import { publishedPosts } from "@/lib/blog/posts";
import { publishedExplainers } from "@/lib/blog/explainers";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mapped-astrology.netlify.app";

export async function GET() {
  const [posts, terms] = await Promise.all([publishedPosts(12), publishedExplainers()]);
  const lines = [
    "# Mapped",
    "",
    "> Mapped is an astrology app that reads the sky against a person's own birth chart and explains it in plain language for beginners. It covers Western and Vedic astrology, relationships, numerology and Human Design. Mapped publishes a free weekly astrology outlook and a beginner's astrology glossary.",
    "",
    "## Weekly outlook",
    `- [All weekly outlooks](${SITE_URL}/blog): the week's sky in plain words, published every Sunday`,
    ...posts.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.dek}`),
    "",
    "## Glossary",
    `- [Astrology glossary](${SITE_URL}/glossary): beginner explanations of astrology terms`,
    ...terms.map((t) => `- [${t.title}](${SITE_URL}/glossary/${t.slug}): ${t.answer}`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
