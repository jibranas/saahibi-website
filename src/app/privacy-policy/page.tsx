import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Metadata } from "next";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { formatPostDate } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Privacy Policy — Saahibi",
  description:
    "How Saahibi collects, uses and shares information on the Saahibi website and app.",
};

function getPolicy() {
  const raw = fs.readFileSync(
    path.join(process.cwd(), "content", "privacy-policy.md"),
    "utf8"
  );
  const { data, content } = matter(raw);
  return {
    title: String(data.title ?? "Privacy Policy"),
    updated: new Date(data.updated).toISOString(),
    content,
  };
}

export default function PrivacyPolicyPage() {
  const policy = getPolicy();

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <SiteHeader />

      <main className="mx-auto max-w-3xl px-6 pb-24 pt-28 md:px-10 md:pt-36">
        <h1 className="font-display text-5xl font-extrabold uppercase leading-[1.05] tracking-wide text-text-primary md:text-6xl">
          {policy.title}
        </h1>
        <p className="mt-4 text-sm text-text-muted">
          Last updated: {formatPostDate(policy.updated)}
        </p>

        <article className="prose prose-saahibi mt-10 max-w-none">
          <MDXRemote
            source={policy.content}
            options={{
              mdxOptions: { format: "md", remarkPlugins: [remarkGfm] },
            }}
          />
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
