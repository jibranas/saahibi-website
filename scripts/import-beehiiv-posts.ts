/**
 * One-time import of published Beehiiv posts into content/blog/*.md.
 *
 * Usage: npm run import:beehiiv [-- --force]
 */
import fs from "node:fs";
import path from "node:path";
import TurndownService from "turndown";

const API_BASE = "https://api.beehiiv.com/v2";
const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content", "blog");
const PUBLIC_DIR = path.join(ROOT, "public", "blog");
const force = process.argv.includes("--force");

type BeehiivPost = {
  id: string;
  title: string;
  subtitle?: string;
  slug: string;
  status: string;
  publish_date?: number;
  displayed_date?: number;
  thumbnail_url?: string;
  web_url?: string;
  content?: { free?: { web?: string } };
};

const apiKey = process.env.BEEHIIV_API_KEY;
const publicationId = process.env.BEEHIIV_PUBLICATION_ID;
if (!apiKey || !publicationId) {
  console.error("BEEHIIV_API_KEY and BEEHIIV_PUBLICATION_ID must be set.");
  process.exit(1);
}

async function fetchPosts(): Promise<BeehiivPost[]> {
  const posts: BeehiivPost[] = [];
  for (let page = 1; ; page++) {
    const url = new URL(`${API_BASE}/publications/${publicationId}/posts`);
    url.searchParams.append("expand[]", "free_web_content");
    url.searchParams.set("status", "confirmed");
    url.searchParams.set("limit", "50");
    url.searchParams.set("page", String(page));

    let res: Response;
    let body;
    // Beehiiv answers 202 while it prepares expanded content; poll until ready.
    for (let attempt = 0; ; attempt++) {
      res = await fetch(url, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      body = await res.json();
      if (res.status !== 202) break;
      if (attempt >= 30) throw new Error("Beehiiv kept returning 202 processing");
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    if (!res.ok) {
      throw new Error(`Beehiiv ${res.status}: ${JSON.stringify(body)}`);
    }
    posts.push(...body.data);
    if (page >= (body.total_pages ?? 1)) break;
  }
  return posts;
}

function extractBody(html: string) {
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  return (bodyMatch ? bodyMatch[1] : html)
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
}

function buildTurndown() {
  const td = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
  });

  td.remove(["style", "script", "noscript", "iframe", "form", "button"]);
  // Beehiiv wraps layout in tables; flatten them to their text content.
  td.addRule("layoutTables", {
    filter: ["table", "tbody", "thead", "tr", "td", "th"],
    replacement: (content) => `${content}\n`,
  });
  td.addRule("emptyLinks", {
    filter: (node) => node.nodeName === "A" && !node.textContent?.trim() && !node.querySelector("img"),
    replacement: () => "",
  });
  return td;
}

function stripBeehiivChrome(markdown: string) {
  return markdown
    .split("\n")
    .filter(
      (line) =>
        !/beehiiv|unsubscribe|update your email preferences|view online|powered by/i.test(
          line
        )
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function downloadImage(url: string, slug: string, index: number) {
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const type = res.headers.get("content-type") ?? "";
    const ext =
      type.split("/")[1]?.split(";")[0]?.replace("jpeg", "jpg") ||
      path.extname(new URL(url).pathname).slice(1) ||
      "jpg";
    const dir = path.join(PUBLIC_DIR, slug);
    fs.mkdirSync(dir, { recursive: true });
    const fileName = `image-${index}.${ext}`;
    fs.writeFileSync(path.join(dir, fileName), Buffer.from(await res.arrayBuffer()));
    return `/blog/${slug}/${fileName}`;
  } catch {
    return url;
  }
}

async function localizeImages(markdown: string, slug: string) {
  const urls = [...new Set([...markdown.matchAll(/!\[[^\]]*\]\((\S+?)\)/g)].map((m) => m[1]))];
  let result = markdown;
  for (const [i, url] of urls.entries()) {
    const local = await downloadImage(url, slug, i + 1);
    result = result.split(url).join(local);
  }
  return result;
}

function yamlString(value: string) {
  return JSON.stringify(value);
}

async function main() {
  fs.mkdirSync(CONTENT_DIR, { recursive: true });
  const posts = await fetchPosts();
  console.log(`Found ${posts.length} published post(s).`);

  const td = buildTurndown();

  for (const post of posts) {
    const slug = post.slug;
    const target = path.join(CONTENT_DIR, `${slug}.md`);
    if (!force && (fs.existsSync(target) || fs.existsSync(`${target}x`))) {
      console.log(`- skip ${slug} (exists; use --force to overwrite)`);
      continue;
    }

    const html = post.content?.free?.web;
    if (!html) {
      console.warn(`- ${slug}: no web content returned by the API, skipping`);
      continue;
    }

    let markdown = stripBeehiivChrome(td.turndown(extractBody(html)));
    markdown = await localizeImages(markdown, slug);

    // Drop a leading H1 that repeats the title (the page renders its own).
    markdown = markdown.replace(
      new RegExp(`^#\\s+${post.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\n`),
      ""
    );

    const cover = post.thumbnail_url
      ? await downloadImage(post.thumbnail_url, slug, 0)
      : undefined;
    const timestamp = post.publish_date ?? post.displayed_date;
    const date = timestamp
      ? new Date(timestamp * 1000).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);

    const frontmatter = [
      "---",
      `title: ${yamlString(post.title)}`,
      `description: ${yamlString(post.subtitle ?? "")}`,
      `date: ${date}`,
      cover ? `cover: ${yamlString(cover)}` : null,
      post.web_url ? `originalUrl: ${yamlString(post.web_url)}` : null,
      "draft: false",
      "---",
    ]
      .filter(Boolean)
      .join("\n");

    fs.writeFileSync(target, `${frontmatter}\n\n${markdown}\n`);
    console.log(`- wrote content/blog/${slug}.md`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
