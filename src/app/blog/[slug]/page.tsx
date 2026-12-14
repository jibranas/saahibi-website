import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { mdxComponents } from "@/components/blog/MdxComponents";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import {
  absoluteUrl,
  formatPostDate,
  getAllPosts,
  getPostBySlug,
} from "@/lib/blog";

type Params = Promise<{ slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  const url = absoluteUrl(`/blog/${post.slug}`);
  const image = absoluteUrl(post.cover ?? "/opengraph-image.png");
  return {
    title: `${post.title} — Saahibi`,
    description: post.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [image],
    },
    other: { "saahibi:revision": post.revision },
  };
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,_rgba(255,178,36,0.08)_0%,_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(214,58,249,0.08)_0%,_transparent_45%)]"
      />
      <SiteHeader />

      <main className="mx-auto max-w-3xl px-6 pb-24 pt-28 md:px-10 md:pt-36">
        <Link
          href="/blog"
          className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-text-muted transition-colors hover:text-primary"
        >
          ← All posts
        </Link>

        <header className="mt-6">
          <p className="text-sm text-text-muted">
            {formatPostDate(post.date)} · {post.readingTime}
          </p>
          <h1 className="mt-3 font-display text-4xl font-extrabold uppercase leading-[1.05] tracking-wide text-text-primary md:text-6xl">
            {post.title}
          </h1>
          {post.description && (
            <p className="mt-5 text-lg leading-relaxed text-text-secondary">
              {post.description}
            </p>
          )}
        </header>

        {post.cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.cover}
            alt=""
            className="mt-10 w-full rounded-3xl border border-border"
          />
        )}

        <article className="prose prose-saahibi mt-12 max-w-none md:prose-lg">
          <MDXRemote
            source={post.content}
            components={mdxComponents}
            options={{
              mdxOptions: { format: post.format, remarkPlugins: [remarkGfm] },
            }}
          />
        </article>

        <section className="mt-16 rounded-3xl border border-border bg-surface px-6 py-8 text-center md:px-10">
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-text-primary">
            Learn Arabic directly from the Quran
          </h2>
          <p className="mt-3 text-text-secondary">
            Get early access to Saahibi and new posts straight to your inbox.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-sm font-medium text-on-primary transition-opacity hover:opacity-90"
          >
            Get Early Access
          </Link>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
