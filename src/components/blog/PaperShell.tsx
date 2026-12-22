/**
 * The frame for the blog and glossary index pages in the plain paper look
 * Taylor picked on Dec 22 2026: a lavender band that moves along the top, the
 * Mapped logo and five links, then the page, then the same footer as the
 * posts. Lavender and clay in light; deep navy and lavender in dark.
 */
import Link from "next/link";
import "./paper.css";
import HomeLink from "@/components/HomeLink";
import { upcomingHolidays } from "@/lib/blog/guides";

const NAV = [
  { key: "blog", label: "Blog", href: "/blog" },
  { key: "glossary", label: "Glossary", href: "/glossary" },
  { key: "weekly", label: "Mapped Weekly", href: "/newsletter" },
  { key: "rituals", label: "Rituals", href: "/holidays" },
  { key: "app", label: "The app", href: "/" },
];

function nextHolidayLine(): string | null {
  const next = upcomingHolidays(new Date(), 60)[0];
  if (!next) return null;
  const day = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(new Date(`${next.date}T12:00:00Z`));
  return `The next witch's holiday is ${next.holiday.name}, on ${day}`;
}

export default function PaperShell({ active, children }: { active: "blog" | "glossary"; children: React.ReactNode }) {
  const lines = ["Mapped Weekly comes out every Sunday", nextHolidayLine(), "New to astrology? Start with what a birth chart is"].filter(Boolean) as string[];
  const tick = lines.map((l) => <span key={l}>{l}<i aria-hidden="true">•</i></span>);
  return (
    <div className="pp">
      <div className="pp-bg" aria-hidden="true" />
      <div className="pp-tick" aria-label={lines.join(". ")}>
        <div className="pp-tick-run" aria-hidden="true">{tick}{tick}</div>
      </div>
      <header className="pp-top">
        <div className="pp-top-in">
          <HomeLink className="pp-logo" aria-label="Mapped home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pp-logo-l" src="/logo-light.webp" alt="mapped." width={115} height={32} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pp-logo-d" src="/logo-dark.webp" alt="mapped." width={115} height={32} />
          </HomeLink>
          <nav className="pp-nav" aria-label="Main">
            {NAV.map((n) => (
              <Link key={n.key} href={n.href} className={n.key === active ? "on" : undefined} aria-current={n.key === active ? "page" : undefined}>{n.label}</Link>
            ))}
          </nav>
        </div>
      </header>
      {children}
      <footer className="pp-foot">
        <Link href="/blog">Weekly outlook</Link> · <Link href="/holidays">Holidays and rituals</Link> · <Link href="/astrology">Learn your chart</Link> · <Link href="/glossary">Glossary</Link> · <Link href="/tarot-pull">Free tarot pull</Link> · <Link href="/newsletter">Mapped Weekly</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
      </footer>
    </div>
  );
}
