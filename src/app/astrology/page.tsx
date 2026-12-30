/**
 * /astrology — chart lessons: where in a birth chart astrologers look for
 * love, marriage, career, fame, creativity and the rest. Public, website only.
 */
import type { Metadata } from "next";
import { shareAs } from "@/lib/shareImage";
import Link from "next/link";
import BlogShell from "@/components/blog/BlogShell";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { publishedGuides } from "@/lib/blog/guides";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Learn to read your birth chart — Mapped",
  description: "Where to look in your birth chart for love, marriage, career, money, creativity and more, explained step by step for beginners.",
  alternates: { canonical: "/astrology" },
  ...shareAs("page", "astrology", "Learn to read your birth chart", "Where to look in your birth chart for love, marriage, career, money, creativity and more, explained step by step for beginners."),
};

export default async function LessonsIndex() {
  const posts = await publishedGuides("lesson");
  return (
    <BlogShell>
      <main className="max-w-3xl mx-auto px-5 pt-10">
        <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: "var(--brass)", fontFamily: "var(--font-editorial)" }}>Learn your chart</p>
        <h1 className="mt-2 text-[44px] leading-[1.05] text-foreground" style={{ fontFamily: "var(--font-display)" }}>What your birth chart says about your life</h1>
        <p className="mt-3 text-[17px] max-w-[36em]" style={{ color: "var(--foreground-secondary)" }}>
          Each lesson shows you where to look in your own chart, step by step, and what astrologers read it as saying about that part of your life.
        </p>
        {posts.length === 0 ? (
          <p className="mt-10 text-[16px]" style={{ color: "var(--foreground-muted)" }}>The first lessons are being written. Sign up below and we&rsquo;ll send the weekly outlook while they&rsquo;re on the way.</p>
        ) : (
          <ul className="mt-8">
            {posts.map((p) => (
              <li key={p.slug} style={{ borderTop: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
                <Link href={`/astrology/${p.slug}`} className="block py-3.5">
                  <span className="text-[18px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{p.title}</span>
                  <span className="block mt-0.5 text-[14px]" style={{ color: "var(--foreground-muted)" }}>{p.dek}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-12"><SubscribeForm tone="dark" source="lessons-index" /></div>
      </main>
    </BlogShell>
  );
}
