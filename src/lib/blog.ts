import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import readingTime from "reading-time";
import { forArabicDisplay } from "@/lib/arabicDisplay";
import { revisionOf } from "@/lib/revision";

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export type PostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  cover?: string;
  draft: boolean;
  readingTime: string;
};

export type Post = PostMeta & { content: string; format: "md" | "mdx"; revision: string };

function parsePostFile(fileName: string): Post {
  const slug = fileName.replace(/\.mdx?$/, "");
  const format = fileName.endsWith(".mdx") ? "mdx" : "md";
  const raw = fs.readFileSync(path.join(BLOG_DIR, fileName), "utf8");
  const { data, content: rawContent } = matter(raw);
  const content = forArabicDisplay(rawContent);
  const stats = readingTime(content);

  return {
    slug,
    title: forArabicDisplay(String(data.title ?? slug)),
    description: forArabicDisplay(String(data.description ?? "")),
    date: new Date(data.date ?? Date.now()).toISOString(),
    cover: data.cover ? String(data.cover) : undefined,
    draft: Boolean(data.draft),
    readingTime: stats.text,
    content,
    format,
    revision: revisionOf(raw),
  };
}

function isVisible(post: Post) {
  return process.env.NODE_ENV !== "production" || !post.draft;
}

export function getAllPosts({ includeDrafts = false } = {}): Post[] {
  if (!fs.existsSync(BLOG_DIR)) return [];

  return fs
    .readdirSync(BLOG_DIR)
    .filter((file) => /\.mdx?$/.test(file))
    .map(parsePostFile)
    .filter((post) => includeDrafts || isVisible(post))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getPostBySlug(slug: string): Post | null {
  return getAllPosts().find((post) => post.slug === slug) ?? null;
}

export function formatPostDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatPostMonth(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

export function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://saahibi.com").replace(
    /\/$/,
    ""
  );
}

export function absoluteUrl(pathOrUrl: string) {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  return `${getSiteUrl()}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}
