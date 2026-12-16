/**
 * /blog — the week ahead, newest first, with the email sign-up under the
 * current week. Website only (parked out of the app build, see
 * scripts/build-app.mjs), rendered on request so a post shows up the moment
 * it is published.
 */
import type { Metadata } from "next";
import Link from "next/link";
import BlogShell from "@/components/blog/BlogShell";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { publishedPosts } from "@/lib/blog/posts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Weekly astrology outlook — Mapped",
  description: "Every Sunday, the week's sky in plain words: what is happening, which days it peaks, and what it means for you.",
  alternates: { canonical: "/blog" },
};

export default async function BlogIndex() {
  const posts = await publishedPosts();
  const [latest, ...rest] = posts;
  return (
    <BlogShell>
      <main className="max-w-3xl mx-auto px-5 pt-8">
        <h1 className="text-[44px] leading-[1.05] text-foreground" style={{ fontFamily: "var(--font-display)" }}>The weekly outlook</h1>
        <p className="mt-2 text-[17px]" style={{ color: "var(--foreground-secondary)" }}>Every Sunday, the week&rsquo;s sky in plain words and what it means for you. New to a term? The <Link href="/glossary" className="underline underline-offset-2" style={{ color: "var(--brass)" }}>glossary</Link> explains it.</p>

        {latest ? (
          <Link href={`/blog/${latest.slug}`} className="block mt-6 rounded-[20px] overflow-hidden" style={{ background: "#14110E", color: "#EDE6D6" }}>
            <div className="grid place-items-center py-8" style={{ background: "url(/night-sky.webp) center/cover" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={latest.hero_image || "/moons/full-moon.webp"} alt="" width={140} height={140} className="w-[140px] h-[140px] rounded-full" />
            </div>
            <div className="p-5">
              <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: "#c9a961", fontFamily: "var(--font-editorial)" }}>This week</p>
              <h2 className="mt-2 text-[30px] leading-[1.05]" style={{ fontFamily: "var(--font-display)" }}>{latest.title}</h2>
              <p className="mt-2 text-[15px]" style={{ color: "#c4b8a0" }}>{latest.dek}</p>
            </div>
          </Link>
        ) : (
          <p className="mt-8 text-[16px]" style={{ color: "var(--foreground-muted)" }}>The first week ahead is on its way. Sign up below and it&rsquo;ll be in your inbox on Sunday.</p>
        )}

        <div className="mt-8"><SubscribeForm tone="dark" source="blog-index" /></div>

        {rest.length > 0 && (
          <section className="mt-10">
            <h2 className="text-[24px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Past weeks</h2>
            {rest.map((p) => (
              <Link key={p.id} href={`/blog/${p.slug}`} className="flex gap-4 py-4" style={{ borderTop: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.hero_image || "/moons/full-moon.webp"} alt="" width={64} height={64} className="w-16 h-16 rounded-xl object-cover flex-none" style={{ background: "#14110E" }} loading="lazy" />
                <div>
                  <p className="text-[19px] leading-tight text-foreground" style={{ fontFamily: "var(--font-display)" }}>{p.title}</p>
                  <p className="mt-1 text-[14px]" style={{ color: "var(--foreground-muted)" }}>{p.dek}</p>
                </div>
              </Link>
            ))}
          </section>
        )}
      </main>
    </BlogShell>
  );
}
