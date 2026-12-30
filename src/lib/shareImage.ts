/**
 * What a page looks like when its link is shared: the title, the line under
 * it and the picture. Next.js replaces the site-wide openGraph block whole
 * when a page sets its own, and keeps the site-wide twitter block when a page
 * doesn't, so every page that shares as itself has to set both.
 */
import type { Metadata } from "next";

/** The site-wide picture: the home page's headline on torn paper. */
export const SHARE_IMAGE = { url: "/share.jpg", width: 1200, height: 630, alt: "Mapped: Your chart called. It has notes." };

type ShareKind = "page" | "word" | "lesson" | "holiday" | "week" | "month" | "article";

/** `edited` changes the picture's address when a post is edited, so a new title isn't stuck behind an old picture. */
export function shareAs(kind: ShareKind, slug: string, title: string, description: string, edited?: string): Pick<Metadata, "openGraph" | "twitter"> {
  const v = edited ? `?v=${Math.floor(Date.parse(edited) / 1000).toString(36)}` : "";
  const image = { url: `/share/${kind}/${slug}${v}`, width: 1200, height: 630, alt: title };
  return {
    openGraph: { siteName: "Mapped", title, description, type: kind === "page" ? "website" : "article", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
