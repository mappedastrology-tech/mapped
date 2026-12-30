import type { Guide } from "@/lib/blog/guides";

/** Full web addresses for structured data. Google asks for whole addresses there, and ours were only the part after the domain. */
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mapped-astrology.netlify.app";
export const abs = (path: string) => (/^https?:/.test(path) ? path : `${SITE_URL}${path}`);
/** JSON-LD, safe inside a script tag. */
export const jsonLdText = (x: unknown) => JSON.stringify(x).replace(/</g, "\\u003c");

/** What a day's post tells search engines: the article, its questions and where it sits. It says the same as the page. */
export function articleData(g: Guide, related: { slug: string; term: string }[]) {
  const url = `/blog/${g.slug}`;
  const faq = g.faq ?? [];
  const org = { "@type": "Organization", name: "Mapped", url: abs("/") };
  return [
    {
      "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.dek || g.answer, abstract: g.answer,
      datePublished: g.published_at, dateModified: g.updated_at, mainEntityOfPage: abs(url), url: abs(url), inLanguage: "en-US", isAccessibleForFree: true,
      image: [abs(`/share/article/${g.slug}`), ...(g.hero_image ? [abs(g.hero_image)] : [])], author: org, publisher: { ...org, logo: { "@type": "ImageObject", url: abs("/icon-512.png") } },
      about: related.map((r) => ({ "@type": "DefinedTerm", name: r.term, url: abs(`/glossary/${r.slug}`) })),
    },
    {
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: [{ q: g.title, a: g.answer }, ...faq].map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Blog", item: abs("/blog") },
        { "@type": "ListItem", position: 2, name: g.term, item: abs(url) },
      ],
    },
  ];
}
