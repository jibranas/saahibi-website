/**
 * Generate an AI cover image for blog posts that don't have one yet.
 *
 * Usage:
 *   npm run covers                     every post without a cover
 *   npm run covers -- <slug> [<slug>]  only these posts
 *   npm run covers -- --force <slug>   regenerate even if a cover exists
 *   npm run covers -- --watch          keep watching content/blog (runs with npm run dev)
 *
 * Covers are saved to public/blog/<slug>/cover.jpg and linked from the post's
 * `cover` frontmatter. An optional `coverScene` frontmatter line steers the image.
 */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import OpenAI from "openai";
import { buildCoverPrompt } from "../src/lib/coverPrompt";

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content", "blog");
const PUBLIC_DIR = path.join(ROOT, "public", "blog");
const MODEL = "gpt-image-2.5-flare";
const WATCH_DEBOUNCE_MS = 3000;

const args = process.argv.slice(2);
const force = args.includes("--force");
const watch = args.includes("--watch");
const onlySlugs = args.filter((arg) => !arg.startsWith("--"));

type PostFile = { slug: string; file: string; raw: string; data: Record<string, unknown> };

function readPost(file: string): PostFile {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
  return { slug: file.replace(/\.mdx?$/, ""), file, raw, data: matter(raw).data };
}

function postFiles() {
  return fs.readdirSync(CONTENT_DIR).filter((file) => /\.mdx?$/.test(file));
}

function buildPrompt(post: PostFile) {
  return buildCoverPrompt({
    title: String(post.data.title ?? post.slug),
    description: String(post.data.description ?? ""),
    coverScene: post.data.coverScene ? String(post.data.coverScene) : undefined,
  });
}

function setCoverLine(raw: string, cover: string) {
  const line = `cover: "${cover}"`;
  if (/^cover:.*$/m.test(raw)) return raw.replace(/^cover:.*$/m, line);
  const end = raw.indexOf("\n---", 3);
  return `${raw.slice(0, end)}\n${line}${raw.slice(end)}`;
}

let client: OpenAI | null = null;
function openai() {
  client ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return client;
}

const inFlight = new Set<string>();

async function generateCover(post: PostFile) {
  if (inFlight.has(post.slug)) return;
  inFlight.add(post.slug);
  try {
    console.log(`[covers] generating ${post.slug}...`);
    const response = await openai().images.generate({
      model: MODEL,
      prompt: buildPrompt(post),
      n: 1,
      size: "1536x1024",
      quality: "medium",
      output_format: "jpeg",
    });
    const b64 = response.data?.[0]?.b64_json;
    if (!b64) throw new Error("no image returned");

    const dir = path.join(PUBLIC_DIR, post.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "cover.jpg"), Buffer.from(b64, "base64"));

    // Re-read so edits made while the image was generating aren't overwritten.
    const latest = readPost(post.file);
    const cover = `/blog/${post.slug}/cover.jpg`;
    fs.writeFileSync(path.join(CONTENT_DIR, post.file), setCoverLine(latest.raw, cover));
    console.log(`[covers] saved public${cover}`);
  } catch (error) {
    console.error(`[covers] failed for ${post.slug}:`, error instanceof Error ? error.message : error);
  } finally {
    inFlight.delete(post.slug);
  }
}

function needsCover(post: PostFile) {
  if (!String(post.data.title ?? "").trim() || !String(post.data.description ?? "").trim()) {
    return false;
  }
  return force || !post.data.cover;
}

async function runOnce() {
  const posts = postFiles()
    .map(readPost)
    .filter((post) => (onlySlugs.length ? onlySlugs.includes(post.slug) : true))
    .filter(needsCover);

  if (!posts.length && !watch) console.log("[covers] every post already has a cover");
  await Promise.all(posts.map(generateCover));
}

function startWatching() {
  const timers = new Map<string, NodeJS.Timeout>();
  fs.watch(CONTENT_DIR, (_event, file) => {
    if (!file || !/\.mdx?$/.test(file)) return;
    clearTimeout(timers.get(file));
    timers.set(
      file,
      setTimeout(() => {
        timers.delete(file);
        if (!fs.existsSync(path.join(CONTENT_DIR, file))) return;
        const post = readPost(file);
        if (!post.data.cover && needsCover(post)) void generateCover(post);
      }, WATCH_DEBOUNCE_MS)
    );
  });
  console.log("[covers] watching content/blog for posts without a cover");
}

if (!process.env.OPENAI_API_KEY) {
  console.warn("[covers] OPENAI_API_KEY is not set; skipping cover generation.");
  process.exit(0);
}

runOnce().then(() => {
  if (watch) startWatching();
});
