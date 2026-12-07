import Link from "next/link";
import type { ReactNode } from "react";

export default function SiteHeader({ action }: { action?: ReactNode }) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-border bg-[rgba(18,20,31,0.9)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 md:h-[4.5rem] md:px-10">
        <Link href="/" className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="inline-block h-2.5 w-2.5 rounded-full bg-accent"
          />
          <span className="font-display text-3xl font-extrabold uppercase tracking-wide text-primary md:text-[2rem]">
            Saahibi
          </span>
        </Link>

        <nav className="flex items-center gap-5 md:gap-7">
          <Link
            href="/blog"
            className="font-display text-lg font-semibold uppercase tracking-[0.08em] text-text-secondary transition-colors hover:text-primary"
          >
            Blog
          </Link>
          {action}
        </nav>
      </div>
    </header>
  );
}
