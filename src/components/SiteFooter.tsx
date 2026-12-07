import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-text-muted md:flex-row md:px-10">
        <Link href="/" className="flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-2 w-2 rounded-full bg-accent"
          />
          <span className="font-display text-xl font-extrabold uppercase tracking-wide text-primary">
            Saahibi
          </span>
        </Link>
        <nav className="flex items-center gap-6">
          <Link href="/" className="transition-colors hover:text-primary">
            Home
          </Link>
          <Link href="/blog" className="transition-colors hover:text-primary">
            Blog
          </Link>
          <a
            href="/blog/rss.xml"
            className="transition-colors hover:text-primary"
          >
            RSS
          </a>
          <Link
            href="/privacy-policy"
            className="transition-colors hover:text-primary"
          >
            Privacy
          </Link>
        </nav>
        <p>&copy; {new Date().getFullYear()} Saahibi</p>
      </div>
    </footer>
  );
}
