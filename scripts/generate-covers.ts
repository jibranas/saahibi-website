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

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content", "blog");
const PUBLIC_DIR = path.join(ROOT, "public", "blog");
const MODEL = "gpt-image-2.5-flare";
const WATCH_DEBOUNCE_MS = 3000;

const args = process.argv.slice(2);
const force = args.includes("--force");
const watch = args.includes("--watch");
const onlySlugs = args.filter((arg) => !arg.startsWith("--"));

const STYLE = `A single-panel editorial ink cartoon, in the style of a New Yorker / business-blog gag cartoon.
- Loose, confident, hand-drawn black ink linework with slightly wobbly strokes.
- Soft gray watercolour wash for shading. Plain white background, generous white space around the scene.
- STRICT PALETTE: the image uses exactly two accent colours, warm amber (#FFB224) and vivid magenta (#D63AF9). Both must appear, each on one or two key objects so they draw the eye.
- Everything else is grayscale ink and gray wash only, including plants, leaves, skies, sunsets, ground and skin. No green, coral, red, blue, brown or any other hue.
- Simple, witty, uncluttered composition with one clear visual idea. Landscape framing.
- No border, no frame, no caption, no speech bubbles, no signature.`;

const ISLAMIC_RULES = `ISLAMIC GUIDELINES (strict, these override everything else):
People:
- No human faces. Keep people simple and faceless: no eyes, nose, mouth or expression. This includes children.
- Adult men have a full, clearly visible beard and wear a cap, turban or keffiyeh.
- Women and older girls wear a hijab that fully covers the hair and neck, and a loose, ankle-length, non-form-fitting abaya or jilbab with long sleeves. No makeup, no jewellery, no visible hair.
- Everyone wears loose, modest clothing covering arms and legs. No tight or revealing clothing, no suggestive poses.
- Show only men or only women in an image, never a man and a woman together, unless they are clearly a family with a child.
Other living creatures (animals, birds, insects, fish):
- Strictly no facial features: no eyes, beak, snout, mouth or expression. Simple faceless shapes only.
Forbidden:
- No depiction of Allah, prophets, messengers, angels, holy figures or divine beings, in any form, including as light, silhouettes or symbols.
- No scenes of Paradise, Hell, the grave, the Day of Judgment, the scale of deeds or anything from the unseen.
- No Satan/devil imagery: no horns, pitchforks, red demons or serpent-devils.
- No text, words, letters, numbers, Arabic calligraphy, or written symbols anywhere in the image, including on screens, books, signs and papers.
- No crescent moon or star symbols. No crosses or other religious symbols.
- Never show a mosque, or any building with domes or minarets, being damaged, crumbling, mocked or used as a negative symbol.
- No music instruments, alcohol, or gambling.`;

type PostFile = { slug: string; file: string; raw: string; data: Record<string, unknown> };

function readPost(file: string): PostFile {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
  return { slug: file.replace(/\.mdx?$/, ""), file, raw, data: matter(raw).data };
}

function postFiles() {
  return fs.readdirSync(CONTENT_DIR).filter((file) => /\.mdx?$/.test(file));
}

function buildPrompt(post: PostFile) {
  const title = String(post.data.title ?? post.slug);
  const description = String(post.data.description ?? "");
  const scene = post.data.coverScene
    ? String(post.data.coverScene)
    : `A visual metaphor for a short reflection titled "${title}". ${description} Use an everyday scene or object rather than anything literal or religious.`;

  return `${STYLE}

${ISLAMIC_RULES}

SCENE:
${scene}`;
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
