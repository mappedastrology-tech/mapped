/**
 * The website's homepage: a marketing page for people who want astrology to
 * help with real life, and the first step of the funnel (homepage, then the
 * Sunday email, then the app once it launches).
 *
 * Rendered on the server with no data of its own, so search engines and AI
 * tools read the whole page. The two live parts (this week's outlook and the
 * newest glossary pages) load in the browser from LatestOutlook.
 *
 * Copy rules are Taylor's: written for someone who has never opened a chart,
 * meaning before mechanics, complete sentences, no setup-then-reversal, no
 * phrases that carry no information, no em dashes.
 *
 * HERO holds the headline options she is choosing between. Change HERO_PICK
 * to switch; nothing else needs to move.
 */

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import BlogShell from "@/components/blog/BlogShell";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { LatestOutlook, NewestTerms } from "./LatestOutlook";
import AppSections from "./AppSections";

export const HERO = [
  {
    eyebrow: "Astrology in plain words",
    title: "Know what’s coming, and what to do with it.",
    body: "Mapped explains the sky in plain words for people who are new to their chart. Every Sunday we send the week ahead: what is happening, which days it peaks, and how to work with it.",
  },
  {
    eyebrow: "For the hard weeks",
    title: "Astrology that helps when life gets bumpy.",
    body: "A one-line horoscope does not say much when something real is going on. Mapped explains what the sky is doing this week, why it may feel the way it does, and what tends to help.",
  },
  {
    eyebrow: "Start from zero",
    title: "Learn to read your own chart.",
    body: "Mapped explains every term the first time you see it. Each Sunday’s outlook shows you how the week’s sky works, so you can start reading it for yourself.",
  },
] as const;
export const HERO_PICK = 0;

const WANTS = [
  { title: "You want to know what’s coming.", body: "The weekly outlook lists the week’s main events in the sky with the day and time each one peaks, so you can plan around the busy days and rest on the quiet ones." },
  { title: "You want to know why a week feels the way it does.", body: "Each event comes with what it tends to bring, in plain words: what you might notice, what it is good for, and what to go easy on." },
  { title: "You want it to be about you.", body: "Add your Sun, Moon and Rising after you sign up, and each Sunday email includes a part written for your signs." },
  { title: "You want to understand it yourself.", body: "The glossary explains each term from the beginning, starting with what a birth chart is, so you never have to guess what a word means." },
];

const WHY = [
  { title: "It explains every term.", body: "The first time a post uses a word like transit, square or retrograde, it says what that word means in the same sentence." },
  { title: "It starts with what it means for you.", body: "We say what a week tends to bring before we say which planet moved where." },
  { title: "It uses the real sky.", body: "Every date and time is calculated from where the planets actually are, and each post gives the day and hour each event peaks." },
  { title: "It stays calm.", body: "We describe what a week tends to bring and leave the decisions to you. Nothing here is written to frighten you into reading more." },
];

const rule = "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)";
const eyebrow = "text-[11px] uppercase tracking-[0.24em]";

export default function MarketingHome({ launched }: { launched: boolean }) {
  const hero = HERO[HERO_PICK];
  return (
    <BlogShell>
      {/* Hero: night sky, the promise, and the sign-up in one row. */}
      <section className="relative overflow-hidden" style={{ background: "#14110E", color: "#EDE6D6" }}>
        <div className="absolute inset-0 opacity-60" style={{ background: "url(/night-sky.webp) center/cover" }} aria-hidden />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(20,17,14,0.2) 0%, rgba(20,17,14,0.85) 100%)" }} aria-hidden />
        <div className="relative max-w-5xl mx-auto px-5 pt-16 pb-16 sm:pt-24 sm:pb-24 grid md:grid-cols-[1.25fr_0.75fr] gap-10 items-center">
          <div>
            <p className={eyebrow} style={{ color: "#c9a961", fontFamily: "var(--font-editorial)" }}>{hero.eyebrow}</p>
            <h1 className="mt-4 text-[44px] sm:text-[62px] leading-[1.02]" style={{ fontFamily: "var(--font-display)" }}>{hero.title}</h1>
            <p className="mt-5 text-[17px] sm:text-[19px] leading-relaxed max-w-[32em]" style={{ color: "#d8cdb6" }}>{hero.body}</p>
            <div className="mt-8 max-w-[34rem]">
              <SubscribeForm tone="dark" inline heading={false} source="home-hero" button="Get the week ahead" />
            </div>
          </div>
          <div className="hidden md:flex justify-center">
            <img src="/moons/full-moon.webp" alt="" width={600} height={600} className="w-[300px] h-[300px] rounded-full"
              style={{ filter: "drop-shadow(0 30px 60px rgba(0,0,0,0.55))" }} />
          </div>
        </div>
      </section>

      {/* The social videos send people here for a tarot pull, so it sits right under the hero. */}
      <section className="max-w-5xl mx-auto px-5 pt-12">
        <Link href="/tarot-pull" className="flex items-center justify-between gap-6 rounded-[20px] px-6 py-5" style={{ background: "var(--background-card)", border: "1px solid color-mix(in srgb, var(--brass) 35%, transparent)" }}>
          <span>
            <span className="block text-[24px] leading-tight text-foreground" style={{ fontFamily: "var(--font-display)" }}>Pull a free tarot card.</span>
            <span className="block mt-1 text-[15px]" style={{ color: "var(--foreground-secondary)" }}>Pick one of three cards and read what it means in plain words. You don&rsquo;t need an account.</span>
          </span>
          <span className="rounded-full px-5 py-2.5 text-[15px] font-semibold whitespace-nowrap" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>Pull a card</span>
        </Link>
      </section>

      {/* What people come to astrology for, and how Mapped answers each. */}
      <section className="max-w-5xl mx-auto px-5 pt-20">
        <p className={eyebrow} style={{ color: "var(--brass)", fontFamily: "var(--font-editorial)" }}>Why people come to Mapped</p>
        <h2 className="mt-3 text-[34px] sm:text-[44px] leading-[1.05] text-foreground max-w-[18em]" style={{ fontFamily: "var(--font-display)" }}>
          Mapped is for the moments when you want to understand what is going on.
        </h2>
        <div className="mt-10 grid sm:grid-cols-2 gap-x-12">
          {WANTS.map((w) => (
            <div key={w.title} className="py-6" style={{ borderTop: rule }}>
              <h3 className="text-[22px] leading-tight text-foreground" style={{ fontFamily: "var(--font-display)" }}>{w.title}</h3>
              <p className="mt-2 text-[16px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{w.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* A real week, straight from the blog. */}
      <section className="mt-20" style={{ background: "#14110E" }}>
        <div className="max-w-5xl mx-auto px-5 py-16 grid md:grid-cols-[0.8fr_1.2fr] gap-10">
          <div>
            <p className={eyebrow} style={{ color: "#c9a961", fontFamily: "var(--font-editorial)" }}>The weekly outlook</p>
            <h2 className="mt-3 text-[34px] leading-[1.05]" style={{ fontFamily: "var(--font-display)", color: "#EDE6D6" }}>This is what arrives every Sunday.</h2>
            <p className="mt-3 text-[16px] leading-relaxed" style={{ color: "#c4b8a0" }}>
              Each outlook goes through the week day by day. It names what is happening in the sky, says when it peaks, and explains what it tends to bring.
            </p>
            <Link href="/blog" className="inline-block mt-5 text-[15px] underline underline-offset-4" style={{ color: "#c9a961" }}>See every week</Link>
          </div>
          <LatestOutlook />
        </div>
      </section>

      {/* Why Mapped is the right fit for a beginner. */}
      <section className="max-w-5xl mx-auto px-5 pt-20">
        <p className={eyebrow} style={{ color: "var(--brass)", fontFamily: "var(--font-editorial)" }}>How Mapped is different</p>
        <h2 className="mt-3 text-[34px] sm:text-[44px] leading-[1.05] text-foreground max-w-[16em]" style={{ fontFamily: "var(--font-display)" }}>
          Mapped is written for people who are new to their chart.
        </h2>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {WHY.map((w, i) => (
            <div key={w.title}>
              <span className="text-[28px]" style={{ fontFamily: "var(--font-display)", color: "var(--brass)" }}>{["i", "ii", "iii", "iv"][i]}</span>
              <h3 className="mt-2 text-[20px] leading-tight text-foreground" style={{ fontFamily: "var(--font-display)" }}>{w.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{w.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* The glossary, for anyone who wants to start learning now. */}
      <section className="max-w-5xl mx-auto px-5 pt-20">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className={eyebrow} style={{ color: "var(--brass)", fontFamily: "var(--font-editorial)" }}>The glossary</p>
            <h2 className="mt-3 text-[34px] leading-[1.05] text-foreground" style={{ fontFamily: "var(--font-display)" }}>New to astrology? Start here.</h2>
            <p className="mt-2 text-[16px] max-w-[34em]" style={{ color: "var(--foreground-secondary)" }}>
              Every page answers one question in a few sentences, then explains how to use the answer. You don&rsquo;t need an account to read any of it.
            </p>
          </div>
          <Link href="/glossary" className="rounded-full px-5 py-2.5 text-[15px]" style={{ border: "1px solid var(--brass)", color: "var(--brass)" }}>Open the glossary</Link>
        </div>
        <NewestTerms />
      </section>

      {launched && <AppSections />}

      {/* Last call. */}
      <section className="max-w-3xl mx-auto px-5 pt-20">
        <SubscribeForm tone="dark" source="home-footer" />
      </section>
    </BlogShell>
  );
}
