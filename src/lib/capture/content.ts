import readingTime from "reading-time";
import { forArabicDisplay } from "@/lib/arabicDisplay";
import type { Post } from "@/lib/blog";
import type { CaptureDraft } from "@/lib/models/capture";
import { revisionOf } from "@/lib/revision";

export function coverPath(slug: string) {
  return `/blog/${slug}/cover.jpg`;
}

/**
 * The exact text committed to content/blog/<slug>.mdx. The cover line is always
 * present because publishing generates the cover first if it is missing.
 */
export function buildPostFile(draft: CaptureDraft) {
  return [
    "---",
    `title: ${JSON.stringify(draft.title)}`,
    `description: ${JSON.stringify(draft.description)}`,
    `coverScene: ${JSON.stringify(draft.coverScene)}`,
    `date: ${draft.date}`,
    "draft: false",
    `cover: ${JSON.stringify(coverPath(draft.slug))}`,
    "---",
    "",
    draft.body.trim(),
    "",
  ].join("\n");
}

export function contentHashOf(draft: CaptureDraft) {
  return revisionOf(buildPostFile(draft));
}

/** A Post-shaped view of a draft so the blog and email renderers can show it. */
export function draftToPost(draft: CaptureDraft): Post {
  const content = forArabicDisplay(draft.body);
  return {
    slug: draft.slug,
    title: forArabicDisplay(draft.title),
    description: forArabicDisplay(draft.description),
    date: new Date(draft.date).toISOString(),
    cover: coverPath(draft.slug),
    draft: false,
    readingTime: readingTime(content).text,
    content,
    format: "mdx",
    revision: contentHashOf(draft),
  };
}
