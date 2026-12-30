/**
 * The structured data every free chart page carries, so search engines and AI
 * tools can tell what the page is, what it answers and that the tool is free.
 * Everything in it is also on the page. Addresses are whole ones, because
 * these readers don't work out a relative address.
 */
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://mapped-astrology.netlify.app";

export function chartPageData(p: { path: string; title: string; description: string; tool: string; term: string; otherNames?: string[]; answer: string; questions: { q: string; a: string }[] }) {
  const url = `${SITE}${p.path}`;
  const mapped = { "@type": "Organization", "@id": `${SITE}/#organization`, name: "Mapped", url: `${SITE}/`, logo: `${SITE}/icon-512.png` };
  return {
    "@context": "https://schema.org",
    "@graph": [
      mapped,
      {
        "@type": "WebPage", "@id": url, url, name: p.title, description: p.description, inLanguage: "en-US", publisher: { "@id": mapped["@id"] },
        about: { "@type": "DefinedTerm", name: p.term, ...(p.otherNames ? { alternateName: p.otherNames } : {}), description: p.answer },
        mainEntity: { "@id": `${url}#calculator` }, breadcrumb: { "@id": `${url}#breadcrumb` },
      },
      {
        "@type": "WebApplication", "@id": `${url}#calculator`, name: p.tool, url, description: p.description, applicationCategory: "LifestyleApplication", operatingSystem: "Any",
        browserRequirements: "Requires JavaScript", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, provider: { "@id": mapped["@id"] },
      },
      { "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`, itemListElement: [{ "@type": "ListItem", position: 1, name: "Mapped", item: `${SITE}/` }, { "@type": "ListItem", position: 2, name: p.term, item: url }] },
      { "@type": "FAQPage", "@id": `${url}#questions`, mainEntity: p.questions.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
    ],
  };
}
