import { absoluteUrl } from "@/lib/blog";
import type { CaptureDraft } from "@/lib/models/capture";
import { buildPostFile, coverPath } from "./content";

function githubConfig() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO;
  const branch = process.env.GITHUB_BRANCH || "main";
  if (!token || !repo) throw new Error("GITHUB_TOKEN and GITHUB_REPO must be set to publish");
  return { token, repo, branch };
}

async function gh<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<{ status: number; data: T }> {
  const { token, repo } = githubConfig();
  const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = (await res.json().catch(() => null)) as T;
  return { status: res.status, data };
}

async function ghOk<T>(path: string, init: { method?: string; body?: unknown } = {}) {
  const { status, data } = await gh<T & { message?: string }>(path, init);
  if (status >= 300) throw new Error(`GitHub ${init.method ?? "GET"} ${path} failed (${status}): ${data?.message ?? "unknown error"}`);
  return data;
}

async function postExists(slug: string, branch: string) {
  for (const ext of ["mdx", "md"]) {
    const { status } = await gh(`/contents/content/blog/${slug}.${ext}?ref=${encodeURIComponent(branch)}`);
    if (status === 200) return true;
    if (status !== 404) throw new Error(`GitHub couldn't check whether ${slug} exists (${status})`);
  }
  return false;
}

/**
 * Commits the post's MDX and cover to the production branch in one commit.
 * `ownsSlug` is true once this capture has committed the slug before, so a
 * republish may overwrite it; otherwise an existing post with the slug is refused.
 */
export async function commitPost(draft: CaptureDraft, cover: Buffer, ownsSlug: boolean) {
  const { branch } = githubConfig();
  if (!ownsSlug && (await postExists(draft.slug, branch))) {
    throw new Error(`A post with the slug "${draft.slug}" already exists. Reply with an edit like "change the slug" or a new title.`);
  }

  const files = [
    { path: `content/blog/${draft.slug}.mdx`, content: buildPostFile(draft), encoding: "utf-8" },
    { path: `public${coverPath(draft.slug)}`, content: cover.toString("base64"), encoding: "base64" },
  ];
  const blobs = await Promise.all(
    files.map((file) =>
      ghOk<{ sha: string }>("/git/blobs", {
        method: "POST",
        body: { content: file.content, encoding: file.encoding },
      })
    )
  );

  // Retry once if main moved between reading the ref and updating it.
  for (let attempt = 0; attempt < 2; attempt++) {
    const ref = await ghOk<{ object: { sha: string } }>(`/git/ref/heads/${branch}`);
    const parent = await ghOk<{ tree: { sha: string } }>(`/git/commits/${ref.object.sha}`);
    const tree = await ghOk<{ sha: string }>("/git/trees", {
      method: "POST",
      body: {
        base_tree: parent.tree.sha,
        tree: files.map((file, i) => ({ path: file.path, mode: "100644", type: "blob", sha: blobs[i].sha })),
      },
    });
    const commit = await ghOk<{ sha: string }>("/git/commits", {
      method: "POST",
      body: {
        message: `${ownsSlug ? "Update" : "Publish"} "${draft.title}" from the capture bot.`,
        tree: tree.sha,
        parents: [ref.object.sha],
      },
    });
    const { status, data } = await gh<{ message?: string }>(`/git/refs/heads/${branch}`, {
      method: "PATCH",
      body: { sha: commit.sha, force: false },
    });
    if (status < 300) return commit.sha;
    if (status !== 422 || attempt === 1) {
      throw new Error(`GitHub couldn't update ${branch} (${status}): ${data?.message ?? "unknown error"}`);
    }
  }
  throw new Error("unreachable");
}

const POLL_INTERVAL_MS = 10_000;

async function liveRevision(url: string) {
  try {
    const res = await fetch(`${url}?r=${Date.now()}`, {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" },
    });
    if (res.status !== 200) return { status: res.status, revision: null };
    const html = await res.text();
    const match =
      html.match(/<meta[^>]*name="saahibi:revision"[^>]*content="([a-f0-9]+)"/) ??
      html.match(/<meta[^>]*content="([a-f0-9]+)"[^>]*name="saahibi:revision"/);
    return { status: 200, revision: match?.[1] ?? null };
  } catch {
    return { status: 0, revision: null };
  }
}

/**
 * Polls the post until it returns 200 and serves the expected revision, which
 * also catches a republish where the old version is still live.
 */
export async function waitForLive(slug: string, revision: string, deadline: number) {
  const url = absoluteUrl(`/blog/${slug}`);
  let last = { status: 0, revision: null as string | null };
  while (Date.now() < deadline) {
    last = await liveRevision(url);
    if (last.status === 200 && last.revision === revision) return { live: true as const, url };
    await new Promise((resolve) => setTimeout(resolve, Math.min(POLL_INTERVAL_MS, Math.max(0, deadline - Date.now()))));
  }
  const seen =
    last.status === 200
      ? last.revision
        ? `it still serves an older version (${last.revision})`
        : "it returns 200 but without the revision tag"
      : last.status
        ? `it returns ${last.status}`
        : "it couldn't be reached";
  return { live: false as const, url, reason: `Timed out waiting for ${url}: ${seen}.` };
}
