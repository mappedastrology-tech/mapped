/**
 * The app's own homepage sections: what is inside Mapped, and the plans.
 * Built now and shown only once NEXT_PUBLIC_APP_LAUNCHED is "1" (lib/launch),
 * because before launch there is no app for a visitor to start.
 *
 * Prices come from TIERS, the same constants checkout uses.
 */

import Link from "next/link";
import { TIERS, TRIAL_DAYS } from "@/lib/tier";

const INSIDE = [
  { title: "Your relationships, in detail.", body: "Mapped reads your chart next to a partner’s, a friend’s or a parent’s and explains where you meet easily and where you tend to clash." },
  { title: "Ask Dolly anything.", body: "Dolly is Mapped’s guide. She knows your chart and can answer questions about your week, your relationships and what a placement means." },
  { title: "Your full birth chart.", body: "See every planet, sign and house in your chart, with Western and Vedic side by side and each placement explained for someone new to astrology." },
  { title: "Numerology, Human Design and more.", body: "Your numbers, your Human Design type, tarot and the almanac sit in the same app as your chart, so you don’t need five apps." },
  { title: "A library that teaches you.", body: "Short lessons take you from your first look at a chart to reading one on your own." },
  { title: "A journal for what you notice.", body: "Write about your days with prompts timed to the sky, and keep a private record of how each week went." },
];

export default function AppSections() {
  const plans = [
    { name: TIERS.free.name, price: "$0", per: "always", note: "Your chart, the daily almanac, the journal and the library." },
    { name: TIERS.mid.name, price: `$${TIERS.mid.price.toFixed(2)}`, per: "a month", note: `Dolly every day, horoscopes written for your chart, and your relationships read in full. Or $${TIERS.mid.annualPrice} a year.` },
    { name: TIERS.max.name, price: `$${TIERS.max.price.toFixed(2)}`, per: "a month", note: `Three times the time with Dolly, everyone in your life on your map, and every deck. Or $${TIERS.max.annualPrice} a year.` },
  ];
  return (
    <>
      <section className="max-w-5xl mx-auto px-5 pt-20">
        <p className="text-[11px] uppercase tracking-[0.24em]" style={{ color: "var(--brass)", fontFamily: "var(--font-editorial)" }}>Inside the app</p>
        <h2 className="mt-3 text-[34px] sm:text-[44px] leading-[1.05] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Everything you read about yourself, in one place.</h2>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10">
          {INSIDE.map((f) => (
            <div key={f.title} className="py-6" style={{ borderTop: "1px solid color-mix(in srgb, var(--foreground) 12%, transparent)" }}>
              <h3 className="text-[21px] leading-tight text-foreground" style={{ fontFamily: "var(--font-display)" }}>{f.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{f.body}</p>
            </div>
          ))}
        </div>
        <Link href="/welcome" className="inline-block mt-6 rounded-full px-6 py-3 text-[16px] font-semibold" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>Start free</Link>
      </section>

      <section className="max-w-5xl mx-auto px-5 pt-20">
        <h2 className="text-[34px] leading-[1.05] text-foreground" style={{ fontFamily: "var(--font-display)" }}>Plans</h2>
        <p className="mt-2 text-[16px]" style={{ color: "var(--foreground-secondary)" }}>New accounts get {TRIAL_DAYS} days of {TIERS.mid.name} free.</p>
        <div className="mt-8 grid md:grid-cols-3 gap-4">
          {plans.map((p) => (
            <div key={p.name} className="rounded-2xl p-6" style={{ background: "var(--background-card)" }}>
              <h3 className="text-[22px] text-foreground" style={{ fontFamily: "var(--font-display)" }}>{p.name}</h3>
              <p className="mt-2 text-[30px] text-foreground">{p.price} <span className="text-[14px]" style={{ color: "var(--foreground-muted)" }}>{p.per}</span></p>
              <p className="mt-3 text-[15px] leading-relaxed" style={{ color: "var(--foreground-secondary)" }}>{p.note}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
