import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { formatPostMonth, getAllPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog — Saahibi",
  description:
    "Notes on learning Quranic Arabic: roots, patterns, vocabulary, and building Saahibi.",
  alternates: { types: { "application/rss+xml": "/blog/rss.xml" } },
};

const ARABIC_RUN = /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+)*)/;

function withArabic(text: string) {
  return text.split(ARABIC_RUN).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} lang="ar" dir="rtl" className="text-[1.25em]">
        {part}
      </span>
    ) : (
      part
    )
  );
}

export default function BlogIndexPage() {
  const posts = getAllPosts();

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,_rgba(255,178,36,0.08)_0%,_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(214,58,249,0.08)_0%,_transparent_45%)]"
      />
      <SiteHeader />

      <main className="mx-auto max-w-5xl px-6 pb-24 pt-28 md:px-10 md:pt-36">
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

        <div className="mt-14 grid gap-8 sm:grid-cols-2">
          {posts.length === 0 && (
            <p className="text-text-muted">No posts yet. Check back soon.</p>
          )}
          {posts.map((post, index) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className={`group flex flex-col overflow-hidden rounded-xl bg-white shadow-[0_10px_30px_-12px_rgba(0,0,0,0.7)] transition-all duration-300 ease-out hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6),0_0_50px_-20px_var(--primary-glow)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transform-none ${
                index % 2 === 0 ? "hover:-rotate-1" : "hover:rotate-1"
              }`}
            >
              <div className="aspect-[3/2] overflow-hidden bg-white">
                {post.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.cover}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transform-none"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/logo.png" alt="" className="h-16 w-16 opacity-80" />
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col border-t-2 border-primary bg-[#f4f4f6] px-6 pb-7 pt-5">
                {post.draft && (
                  <span className="mb-2 self-start rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-white">
                    Draft
                  </span>
                )}
                <h2 className="text-xl font-bold leading-snug text-[#2a2c3a] transition-colors group-hover:text-accent">
                  {withArabic(post.title)}
                </h2>
                <p className="mt-2 leading-relaxed text-[#4a4d5e]">
                  {post.description}{" "}
                  <span className="whitespace-nowrap text-[#6e7390]">
                    —{formatPostMonth(post.date)} | {post.wordCount.toLocaleString("en-US")} words.
                  </span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
