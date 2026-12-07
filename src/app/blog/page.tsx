import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { formatPostDate, getAllPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog — Saahibi",
  description:
    "Notes on learning Quranic Arabic: roots, patterns, vocabulary, and building Saahibi.",
  alternates: { types: { "application/rss+xml": "/blog/rss.xml" } },
};

export default function BlogIndexPage() {
  const posts = getAllPosts();

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,_rgba(255,178,36,0.08)_0%,_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(214,58,249,0.08)_0%,_transparent_45%)]"
      />
      <SiteHeader />

      <main className="mx-auto max-w-4xl px-6 pb-24 pt-28 md:px-10 md:pt-36">
        <p className="font-display text-base font-semibold uppercase tracking-[0.12em] text-accent">
          The Saahibi Blog
        </p>
        <h1 className="mt-3 font-display text-5xl font-extrabold uppercase leading-[1.05] tracking-wide text-text-primary md:text-6xl">
          Learning the Quran&apos;s Arabic
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-text-secondary md:text-lg">
          Roots, patterns, vocabulary, and what we&apos;re learning while
          building Saahibi.
        </p>

        <div className="mt-14 grid gap-6">
          {posts.length === 0 && (
            <p className="text-text-muted">No posts yet. Check back soon.</p>
          )}
          {posts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group grid gap-6 rounded-3xl border border-border bg-surface p-5 transition-colors hover:border-border-strong md:grid-cols-[220px_1fr] md:p-6"
            >
              {post.cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={post.cover}
                  alt=""
                  className="aspect-[16/10] w-full rounded-2xl object-cover"
                />
              )}
              <div className={post.cover ? "" : "md:col-span-2"}>
                <p className="text-sm text-text-muted">
                  {formatPostDate(post.date)} · {post.readingTime}
                  {post.draft && (
                    <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">
                      Draft
                    </span>
                  )}
                </p>
                <h2 className="mt-2 font-display text-3xl font-extrabold uppercase leading-[1.1] tracking-wide text-text-primary transition-colors group-hover:text-primary">
                  {post.title}
                </h2>
                {post.description && (
                  <p className="mt-3 leading-relaxed text-text-secondary">
                    {post.description}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
