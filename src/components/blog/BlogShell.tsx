/**
 * The blog's frame: a slim top bar with the wordmark, Blog and Get started,
 * and a footer. Server component with no data of its own.
 */
import Link from "next/link";

export default function BlogShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh" style={{ background: "var(--background)" }}>
      <header className="sticky top-0 z-10 backdrop-blur" style={{ background: "color-mix(in srgb, var(--background) 88%, transparent)", borderBottom: "1px solid color-mix(in srgb, var(--foreground) 10%, transparent)" }}>
        <div className="max-w-3xl mx-auto px-5 h-14 flex items-center justify-between">
          <Link href="/" className="text-[24px] text-foreground" style={{ fontFamily: "var(--font-almanac)" }}>
            <i>mapp</i><b style={{ fontFamily: "var(--font-body)" }}>ed.</b>
          </Link>
          <nav className="flex items-center gap-4 text-[14px]">
            <Link href="/blog" style={{ color: "var(--foreground-secondary)" }}>The week ahead</Link>
            <Link href="/onboarding" className="rounded-full px-3.5 py-1.5 font-semibold" style={{ background: "var(--brass)", color: "var(--on-brass)" }}>Get my chart</Link>
          </nav>
        </div>
      </header>
      {children}
      <footer className="mt-16 py-8 text-center text-[13px]" style={{ color: "var(--foreground-muted)", borderTop: "1px solid color-mix(in srgb, var(--foreground) 10%, transparent)" }}>
        <Link href="/privacy" className="underline underline-offset-2">Privacy</Link> · <Link href="/terms" className="underline underline-offset-2">Terms</Link> · <Link href="/newsletter" className="underline underline-offset-2">The weekly email</Link>
      </footer>
    </div>
  );
}
