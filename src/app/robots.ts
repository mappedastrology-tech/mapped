import type { MetadataRoute } from "next";

// Fully static — both are derived from constants, and the app build
// (output: "export") requires metadata routes to declare it.
export const dynamic = "force-static";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mapped-astrology.netlify.app";

/**
 * Mapped is a personal, authenticated app — only the public marketing and legal
 * pages should be crawled. Everything behind sign-in (and all API routes) is
 * disallowed so private user areas never end up in search results.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/privacy", "/terms", "/delete-account"],
      disallow: [
        "/home",
        "/you",
        "/maps",
        "/journal",
        "/learn",
        "/almanac",
        "/tarot",
        "/dolly",
        "/palmistry",
        "/account",
        "/admin",
        "/welcome",
        "/onboarding",
        "/rectification",
        "/chart",
        "/auth",
        "/api",
      ],
    },
    // The second lists every published weekly outlook and glossary page. It is
    // read from the database on request, so it lives with the website-only blog.
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/blog/sitemap.xml`],
  };
}
