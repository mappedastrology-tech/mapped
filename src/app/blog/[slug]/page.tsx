/**
 * /blog/[slug] — one week-ahead post. Website only (parked out of the app
 * build). Reads the published post on request; a draft or a wrong slug is a
 * plain 404.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogShell from "@/components/blog/BlogShell";
import SignPicker from "@/components/blog/SignPicker";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import Link from "next/link";
import { publishedPost } from "@/lib/blog/posts";
import { publishedExplainers, termsMentioned } from "@/lib/blog/explainers";
import { centralWhen } from "@/lib/weekAhead/sky";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = await publishedPost(slug);
  if (!post) return { title: "Not found — Mapped" };
  return {
    title: `${post.title} — Mapped`,
    description: post.dek,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { title: post.title, description: post.dek, type: "article", images: post.hero_image ? [post.hero_image] : undefined },
  };
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function BlogPost({ params }: Params) {
  const { slug } = await params;
  const post = await publishedPost(slug);
  if (!post) notFound();
  // Glossary pages for the terms this week uses, so a beginner can look one up.
  const terms = termsMentioned([post.intro, ...post.sections.map((s) => `${s.heading} ${s.body}`)].join(" "), await publishedExplainers());

  // The Mon to Sun strip: which days have something worth reading about.
  const monday = post.week_start ? new Date(`${post.week_start}T12:00:00Z`) : null;
  const busy = new Set(post.sections.map((s) => centralWhen(s.at).date));
  const strip = monday ? DAYS.map((d, i) => {
    const day = new Date(monday.getTime() + i * 86400000).getUTCDate();
    return { d, day, busy: busy.has(day) };
  }) : [];

  const jsonLd = {
    "@context": "https://schema.org", "@type": "BlogPosting",
    headline: post.title, description: post.dek, datePublished: post.published_at, dateModified: post.updated_at,
    author: { "@type": "Organization", name: "Mapped" }, publisher: { "@type": "Organization", name: "Mapped" },
    mainEntityOfPage: `/blog/${post.slug}`, image: post.hero_image || undefined,
  };

  return (
    <BlogShell>
      <article>
        <header className="relative overflow-hidden px-5 pt-8 pb-8" style={{ background: "#14110E", color: "#EDE6D6" }}>
          <div className="max-w-3xl mx-auto relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.hero_image || "/moons/full-moon.webp"} alt="" width={180} height={180}
              className="absolute right-0 top-0 w-[120px] h-[120px] sm:w-[180px] sm:h-[180px] rounded-full opacity-95" />
            <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: "#c9a961", fontFamily: "var(--font-editorial)" }}>Weekly outlook</p>
            <h1 className="mt-3 max-w-[70%] text-[38px] sm:text-[48px] leading-[1.05]" style={{ fontFamily: "var(--font-display)" }}>{post.title.replace(/^The week ahead:\s*/i, "")}</h1>
            <p className="mt-3 max-w-[75%] text-[16px]" style={{ color: "#c4b8a0" }}>{post.dek}</p>
          </div>
        </header>

        {strip.length > 0 && (
          <div className="grid grid-cols-7" style={{ background: "var(--background-card)", borderBottom: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
            {strip.map((s) => (
              <div key={s.d} className="text-center py-2.5 text-[11px]" style={{ color: "var(--foreground-muted)" }}>
                {s.d}<b className="block text-[18px] font-medium text-foreground">{s.day}</b>
                <i className="block mx-auto mt-1 w-1.5 h-1.5 rounded-full" style={{ background: s.busy ? "var(--brass)" : "transparent" }} />
              </div>
            ))}
          </div>
        )}

        <div className="max-w-3xl mx-auto px-5">
          <p className="mt-6 text-[17px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{post.intro}</p>

          <div className="mt-6"><SignPicker signs={post.signs} /></div>

          {post.sections.map((s) => {
            const w = centralWhen(s.at);
            return (
              <section key={s.at} className="grid grid-cols-[54px_1fr] gap-3 py-5 mt-2" style={{ borderTop: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
                <div className="text-center">
                  <small className="block text-[11px] uppercase tracking-[0.06em]" style={{ color: "var(--foreground-muted)" }}>{w.weekday}</small>
                  <b className="text-[30px] font-normal text-foreground" style={{ fontFamily: "var(--font-display)" }}>{w.date}</b>
                </div>
                <div>
                  <h2 className="text-[24px] leading-[1.1] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{s.heading}</h2>
                  <p className="mt-1 text-[12.5px] font-semibold" style={{ color: "var(--brass)" }}>{w.time} Central · {s.plainName}</p>
                  <p className="mt-2 text-[16px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{s.body}</p>
                  {(s.whoSigns?.length || s.who) ? (
                    <div className="mt-3 rounded-xl px-4 py-3" style={{ background: "var(--background-card)" }}>
                      <p className="text-[11px] uppercase tracking-[0.16em]" style={{ color: "var(--brass)", fontFamily: "var(--font-editorial)" }}>Who feels it most</p>
                      {s.whoSigns?.length ? <p className="mt-1 text-[15px] font-semibold text-foreground">{s.whoSigns.join(", ")}</p> : null}
                      {s.who ? <p className="mt-1 text-[15px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{s.who}</p> : null}
                    </div>
                  ) : null}
                </div>
              </section>
            );
          })}

          {terms.length > 0 && (
            <section className="mt-8 rounded-2xl px-5 py-4" style={{ background: "var(--background-card)" }}>
              <h2 className="text-[19px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>New to these terms?</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {terms.map((t) => (
                  <Link key={t.slug} href={`/glossary/${t.slug}`} className="rounded-full px-3 py-1 text-[14px]" style={{ border: "1px solid var(--brass)", color: "var(--brass)" }}>{t.term}</Link>
                ))}
              </div>
            </section>
          )}

          <div className="mt-8"><SubscribeForm tone="dark" source={`post:${post.slug}`} /></div>
        </div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </BlogShell>
  );
}
