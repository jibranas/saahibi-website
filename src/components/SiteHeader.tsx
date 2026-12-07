import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export default function SiteHeader({ action }: { action?: ReactNode }) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-border bg-[rgba(18,20,31,0.9)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6 md:h-[4.5rem] md:px-10">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <Image
            src="/logo.png"
            alt="Saahibi"
            width={512}
            height={313}
            priority
            className="h-auto w-8 sm:w-9 md:w-11"
          />
          <span
            aria-hidden
            className={`${action ? "hidden min-[360px]:inline" : ""} font-display text-2xl font-extrabold uppercase tracking-wide text-primary sm:text-3xl md:text-[2rem]`}
          >
            Saahibi
          </span>
        </Link>

        <nav className="flex items-center gap-4 md:gap-7">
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
