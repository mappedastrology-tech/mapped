/**
 * /share/<kind>/<slug> — the picture shown when a page's link is shared, with
 * that page's own title on it (lib/share). Reads posts the public way, so a
 * draft has no picture. Anything it can't draw gets the site-wide picture
 * instead of an error. Website only, parked out of the app build.
 */
import { NextResponse, type NextRequest } from "next/server";
import { publishedExplainer } from "@/lib/blog/explainers";
import { publishedGuide } from "@/lib/blog/guides";
import { publishedMonth, publishedPost } from "@/lib/blog/posts";
import { termLabel } from "@/lib/blog/paper";
import { drawShare } from "@/lib/share/draw";
import { articlePlate, holidayPlate, lessonPlate, weekPlate, wordPlate, type Plate } from "@/lib/share/plates";
import { SHARE_PAGES } from "@/lib/share/pages";
import { SHARE_IMAGE } from "@/lib/shareImage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface Share { title: string; subject?: string; plate: Plate; draft?: boolean }

async function find(kind: string, slug: string): Promise<Share | null> {
  if (kind === "page") return Object.hasOwn(SHARE_PAGES, slug) ? SHARE_PAGES[slug] : null;
  if (kind === "word") {
    const e = await publishedExplainer(slug);
    return e && { title: e.title, subject: termLabel(e), plate: wordPlate(e), draft: e.status === "draft" };
  }
  if (kind === "lesson" || kind === "holiday") {
    const g = await publishedGuide(kind, slug);
    return g && { title: g.title, subject: g.term, plate: kind === "lesson" ? lessonPlate(g.term) : holidayPlate(g.slug), draft: g.status === "draft" };
  }
  if (kind === "week") {
    const p = await publishedPost(slug);
    return p && { title: p.title, plate: weekPlate(p.hero_image), draft: p.status === "draft" };
  }
  if (kind === "month") {
    const p = await publishedMonth(slug);
    return p && { title: p.title, subject: p.term ?? undefined, plate: weekPlate(p.hero_image), draft: p.status === "draft" };
  }
  if (kind === "article") {
    const g = await publishedGuide("article", slug);
    return g && { title: g.title, subject: g.term, plate: articlePlate(g.hero_image ?? null), draft: g.status === "draft" };
  }
  return null;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string; slug: string }> }) {
  const { kind, slug } = await params;
  try {
    const s = await find(kind, slug);
    if (s) {
      const picture = await drawShare(s.plate, s.title, s.subject);
      return new NextResponse(new Uint8Array(picture), {
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": s.draft ? "private, no-store" : "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
        },
      });
    }
  } catch (err) {
    console.error("[share] couldn't draw", kind, slug, err);
  }
  return NextResponse.redirect(new URL(SHARE_IMAGE.url, req.url), 302);
}
