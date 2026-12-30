/**
 * /holidays — the witch's holidays (the eight sabbats), with a post for each
 * one as it comes round. Public, no account needed, website only.
 */
import type { Metadata } from "next";
import { shareAs } from "@/lib/shareImage";
import Link from "next/link";
import BlogShell from "@/components/blog/BlogShell";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { longDate } from "@/components/blog/GuideArticle";
import { publishedGuides, upcomingHolidays } from "@/lib/blog/guides";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The witch's holidays and rituals to try — Mapped",
  description: "The eight sabbats of the Wheel of the Year: when each one falls, what people traditionally do, and simple rituals you can do at home.",
  alternates: { canonical: "/holidays" },
  ...shareAs("page", "holidays", "The witch's holidays and rituals to try", "The eight sabbats of the Wheel of the Year: when each one falls, what people traditionally do, and simple rituals you can do at home."),
};

const line = "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)";

export default async function HolidaysIndex() {
  const posts = await publishedGuides("holiday");
  const next = upcomingHolidays(new Date(), 366).slice(0, 8);
  return (
    <BlogShell>
      <main className="max-w-3xl mx-auto px-5 pt-10">
        <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: "var(--brass)", fontFamily: "var(--font-editorial)" }}>Holidays and rituals</p>
        <h1 className="mt-2 text-[44px] leading-[1.05] text-foreground" style={{ fontFamily: "var(--font-display)" }}>The witch&rsquo;s year</h1>
        <p className="mt-3 text-[17px] max-w-[36em]" style={{ color: "var(--foreground-secondary)" }}>
          Many witches and pagans mark eight seasonal holidays, called the Wheel of the Year. Each post says what the day is, when it falls, and gives simple rituals you can do at home.
        </p>

        {posts.length > 0 && (
          <ul className="mt-8">
            {posts.map((p) => (
              <li key={p.slug} style={{ borderTop: line }}>
                <Link href={`/holidays/${p.slug}`} className="block py-3.5">
                  <span className="text-[18px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{p.title}</span>
                  <span className="block mt-0.5 text-[14px]" style={{ color: "var(--foreground-muted)" }}>{p.dek}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <section className="mt-10">
          <h2 className="text-[24px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Coming up</h2>
          <ul className="mt-2">
            {next.map((n) => (
              <li key={`${n.holiday.key}-${n.year}`} className="flex justify-between gap-4 py-3 text-[16px]" style={{ borderTop: line }}>
                <span className="text-foreground">{n.holiday.name} <span style={{ color: "var(--foreground-muted)" }}>({n.holiday.also[0]})</span></span>
                <span style={{ color: "var(--foreground-secondary)" }}>{longDate(n.date)}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-12"><SubscribeForm tone="dark" source="holidays-index" /></div>
      </main>
    </BlogShell>
  );
}
