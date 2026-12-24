/**
 * The public website's header, the same one the homepage uses: the logo, three
 * links, Sign in and Make your free chart. Taylor asked on Dec 22 2026 for the
 * website pages to share the homepage's header, and the Dec 22 launch check
 * found the holiday posts, chart lessons, glossary words and the tarot pull
 * still on an older bar with no Sign in. Every public page uses this now.
 *
 * `dark` pins the dark colours for pages that are always dark (the tarot
 * pull); everywhere else it follows the reader's theme.
 */
import Link from "next/link";
import "./SiteHeader.css";
import HomeLink from "@/components/HomeLink";

export type SiteNavKey = "blog" | "glossary" | "tarot";

const NAV: { key: SiteNavKey; label: string; href: string }[] = [
  { key: "blog", label: "Weekly outlook", href: "/blog" },
  { key: "glossary", label: "Glossary", href: "/glossary" },
  { key: "tarot", label: "Pull a tarot card", href: "/tarot-pull" },
];

export default function SiteHeader({ active, dark = false }: { active?: SiteNavKey; dark?: boolean }) {
  return (
    <header className={`sh${dark ? " sh-dark" : ""}`}>
      <nav className="sh-in" aria-label="Main">
        <HomeLink className="sh-logo" aria-label="Mapped home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="sh-logo-d" src="/logo-dark.webp" alt="mapped." width={108} height={30} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="sh-logo-l" src="/logo-light.webp" alt="" width={108} height={30} />
        </HomeLink>
        {NAV.map((n) => (
          <Link key={n.key} href={n.href} className={`sh-lnk${n.key === active ? " on" : ""}`} aria-current={n.key === active ? "page" : undefined}>{n.label}</Link>
        ))}
        <Link className="sh-signin" href="/welcome?mode=signin">Sign in</Link>
        <Link className="sh-btn" href="/onboarding">Make your free chart</Link>
      </nav>
    </header>
  );
}
