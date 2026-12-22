/**
 * The frame for the blog and glossary index pages: the same header and page
 * background as the website's homepage (components/home/MarketingHome), so the
 * blog and glossary read as the same site, with the plain paper cards Taylor
 * picked on Dec 22 2026 inside it. She asked on Dec 22 for the pages to match
 * the rest of the site and for the moving band along the top to go.
 */
import Link from "next/link";
import "./paper.css";
import HomeLink from "@/components/HomeLink";

const NAV = [
  { key: "blog", label: "Weekly outlook", href: "/blog" },
  { key: "glossary", label: "Glossary", href: "/glossary" },
  { key: "tarot", label: "Pull a tarot card", href: "/tarot-pull" },
];

export default function PaperShell({ active, children }: { active: "blog" | "glossary"; children: React.ReactNode }) {
  return (
    <div className="pp">
      <div className="pp-bg" aria-hidden="true" />
      <header className="pp-top">
        <nav className="pp-top-in" aria-label="Main">
          <HomeLink className="pp-logo" aria-label="Mapped home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pp-logo-d" src="/logo-dark.webp" alt="mapped." width={108} height={30} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pp-logo-l" src="/logo-light.webp" alt="" width={108} height={30} />
          </HomeLink>
          {NAV.map((n) => (
            <Link key={n.key} href={n.href} className={`pp-lnk${n.key === active ? " on" : ""}`} aria-current={n.key === active ? "page" : undefined}>{n.label}</Link>
          ))}
          <Link className="pp-signin" href="/welcome?mode=signin">Sign in</Link>
          <Link className="pp-btn" href="/onboarding">Make your free chart</Link>
        </nav>
      </header>
      {children}
      <footer className="pp-foot">
        mapped. · <Link href="/blog">Weekly outlook</Link> · <Link href="/glossary">Glossary</Link> · <Link href="/tarot-pull">Pull a tarot card</Link> · <Link href="/newsletter">Mapped Weekly</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
      </footer>
    </div>
  );
}
