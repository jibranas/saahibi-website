"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type AdminPost = {
  slug: string;
  title: string;
  date: string;
  draft: boolean;
  sendStatus: "sending" | "sent" | null;
  sentAt: string | null;
};

type Notice = { kind: "success" | "error"; text: string };

export default function NewsletterDashboard({
  posts,
  subscriberCount,
  configError,
  testEmail,
}: {
  posts: AdminPost[];
  subscriberCount: number | null;
  configError: string | null;
  testEmail: string | null;
}) {
  const router = useRouter();
  const [previewSlug, setPreviewSlug] = useState<string | null>(
    posts[0]?.slug ?? null
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  const send = async (post: AdminPost, mode: "test" | "all") => {
    if (mode === "all") {
      const audience =
        subscriberCount === null ? "all subscribers" : `${subscriberCount} subscribers`;
      const confirmed = window.confirm(
        `Send "${post.title}" to ${audience}? This can't be undone.`
      );
      if (!confirmed) return;
    }

    setBusy(`${post.slug}:${mode}`);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/send-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: post.slug, mode }),
      });
      const data = await res.json().catch(() => ({}));
      setNotice(
        res.ok
          ? { kind: "success", text: data.message }
          : { kind: "error", text: data.error || "Something went wrong" }
      );
      if (res.ok && mode === "all") router.refresh();
    } finally {
      setBusy(null);
    }
  };

  const logout = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.replace("/admin/login");
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-10 md:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold uppercase tracking-wide text-primary">
            Newsletter
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {subscriberCount === null
              ? "Subscriber count unavailable"
              : `${subscriberCount} active subscriber${subscriberCount === 1 ? "" : "s"}`}
            {testEmail && ` · Tests go to ${testEmail}`}
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="rounded-full border border-border-strong px-5 py-2 text-sm text-text-secondary transition-colors hover:text-text-primary"
        >
          Log out
        </button>
      </header>

      {configError && (
        <p className="mt-6 rounded-2xl border border-danger bg-surface px-5 py-3 text-sm text-danger">
          {configError}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className={`mt-6 rounded-2xl border bg-surface px-5 py-3 text-sm ${
            notice.kind === "success"
              ? "border-particle text-particle"
              : "border-danger text-danger"
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ul className="grid content-start gap-4">
          {posts.length === 0 && (
            <li className="text-text-muted">No posts in content/blog yet.</li>
          )}
          {posts.map((post) => {
            const sent = post.sendStatus !== null;
            return (
              <li
                key={post.slug}
                className={`rounded-2xl border bg-surface p-5 ${
                  previewSlug === post.slug ? "border-primary" : "border-border"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-text-muted">{post.date}</p>
                    <h2 className="mt-1 font-display text-2xl font-extrabold uppercase leading-tight tracking-wide">
                      {post.title}
                    </h2>
                  </div>
                  {post.draft ? (
                    <span className="shrink-0 rounded-full bg-accent-soft px-3 py-1 text-xs text-accent">
                      Draft
                    </span>
                  ) : sent ? (
                    <span className="shrink-0 rounded-full bg-surface-alt px-3 py-1 text-xs text-particle">
                      {post.sendStatus === "sent" ? `Sent ${post.sentAt}` : "Sending…"}
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-primary-soft px-3 py-1 text-xs text-primary">
                      Not sent
                    </span>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewSlug(post.slug)}
                    className="rounded-full border border-border-strong px-4 py-2 text-sm text-text-secondary transition-colors hover:text-text-primary"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    disabled={post.draft || busy !== null}
                    onClick={() => send(post, "test")}
                    className="rounded-full border border-border-strong px-4 py-2 text-sm text-text-secondary transition-colors hover:text-text-primary disabled:opacity-40"
                  >
                    {busy === `${post.slug}:test` ? "Sending…" : "Send test"}
                  </button>
                  <button
                    type="button"
                    disabled={post.draft || sent || busy !== null || Boolean(configError)}
                    onClick={() => send(post, "all")}
                    className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-on-primary transition-opacity hover:opacity-90 disabled:opacity-40"
                  >
                    {busy === `${post.slug}:all` ? "Sending…" : "Send to all"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <section className="lg:sticky lg:top-6 lg:self-start">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-text-muted">
            Email preview
          </h2>
          {previewSlug ? (
            <iframe
              key={previewSlug}
              title="Email preview"
              src={`/api/admin/preview/${previewSlug}`}
              className="mt-3 h-[75vh] w-full rounded-2xl border border-border bg-background"
            />
          ) : (
            <p className="mt-3 text-text-muted">Select a post to preview.</p>
          )}
        </section>
      </div>
    </main>
  );
}
