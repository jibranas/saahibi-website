"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import PublishButton, { type PublishTarget } from "@/components/admin/PublishButton";

export type SiteState = "draft" | "publishing" | "publish_failed" | "published" | "edited";
export type NewsletterState = "not_sent" | "test_sent" | "sending" | "sent" | "send_failed";

export type AdminPost = {
  key: string;
  slug: string;
  title: string;
  date: string;
  sortDate: string;
  site: SiteState;
  newsletter: { state: NewsletterState; sentAt: string | null };
  /** Made by the Telegram bot, which owns its test-then-send flow. */
  botMade: boolean;
  draftUrl: string | null;
  liveUrl: string | null;
  previewUrl: string;
  canEmailHere: boolean;
  /** Set when a bot draft can be published or republished from here. */
  publish: PublishTarget | null;
};

type Notice = { kind: "success" | "error"; text: string };

const SITE_BADGE: Record<SiteState, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-accent-soft text-accent" },
  publishing: { label: "Publishing…", className: "bg-surface-alt text-text-secondary" },
  publish_failed: { label: "Publish failed", className: "bg-surface-alt text-danger" },
  published: { label: "Published", className: "bg-primary-soft text-primary" },
  edited: { label: "Published · edited since", className: "bg-primary-soft text-primary" },
};

function newsletterLabel({ state, sentAt }: AdminPost["newsletter"]) {
  switch (state) {
    case "sent":
      return sentAt ? `Newsletter sent ${sentAt}` : "Newsletter sent";
    case "sending":
      return "Newsletter sending…";
    case "test_sent":
      return "Test email sent";
    case "send_failed":
      return "Newsletter send failed";
    default:
      return "Newsletter not sent";
  }
}

const buttonClass =
  "rounded-full border border-border-strong px-4 py-2 text-sm text-text-secondary transition-colors hover:text-text-primary disabled:opacity-40";

export default function PostsDashboard({
  posts,
  subscriberCount,
  configError,
  dbError,
  testEmail,
}: {
  posts: AdminPost[];
  subscriberCount: number | null;
  configError: string | null;
  dbError: string | null;
  testEmail: string | null;
}) {
  const router = useRouter();
  const [previewKey, setPreviewKey] = useState<string | null>(posts[0]?.key ?? null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const previewPost = posts.find((post) => post.key === previewKey) ?? null;

  const send = async (post: AdminPost, mode: "test" | "all") => {
    if (mode === "all") {
      const audience =
        subscriberCount === null ? "all subscribers" : `${subscriberCount} subscribers`;
      const confirmed = window.confirm(
        `Send "${post.title}" to ${audience}? This can't be undone.`
      );
      if (!confirmed) return;
    }

    setBusy(`${post.key}:${mode}`);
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
            Posts
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {posts.length} post{posts.length === 1 ? "" : "s"}
            {" · "}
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

      {[configError, dbError].filter(Boolean).map((error) => (
        <p
          key={error}
          className="mt-6 rounded-2xl border border-danger bg-surface px-5 py-3 text-sm text-danger"
        >
          {error}
        </p>
      ))}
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
            <li className="text-text-muted">No posts or drafts yet.</li>
          )}
          {posts.map((post) => {
            const badge = SITE_BADGE[post.site];
            const sent = post.newsletter.state === "sent" || post.newsletter.state === "sending";
            return (
              <li
                key={post.key}
                className={`rounded-2xl border bg-surface p-5 ${
                  previewKey === post.key ? "border-primary" : "border-border"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-text-muted">
                      {post.date}
                      {post.botMade && " · from Telegram"}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-extrabold uppercase leading-tight tracking-wide">
                      {post.title}
                    </h2>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs ${badge.className}`}>
                    {badge.label}
                  </span>
                </div>

                <p
                  className={`mt-2 text-sm ${
                    post.newsletter.state === "sent" ? "text-particle" : "text-text-secondary"
                  }`}
                >
                  {newsletterLabel(post.newsletter)}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => setPreviewKey(post.key)} className={buttonClass}>
                    Preview email
                  </button>
                  {post.publish && <PublishButton target={post.publish} title={post.title} />}
                  {post.draftUrl && (
                    <a href={post.draftUrl} target="_blank" rel="noopener noreferrer" className={buttonClass}>
                      Open draft
                    </a>
                  )}
                  {post.liveUrl && (
                    <a href={post.liveUrl} target="_blank" rel="noopener noreferrer" className={buttonClass}>
                      View live
                    </a>
                  )}
                  {post.canEmailHere && (
                    <>
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => send(post, "test")}
                        className={buttonClass}
                      >
                        {busy === `${post.key}:test` ? "Sending…" : "Send test"}
                      </button>
                      <button
                        type="button"
                        disabled={sent || busy !== null || Boolean(configError)}
                        onClick={() => send(post, "all")}
                        className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-on-primary transition-opacity hover:opacity-90 disabled:opacity-40"
                      >
                        {busy === `${post.key}:all` ? "Sending…" : "Send to all"}
                      </button>
                    </>
                  )}
                  {post.botMade && !sent && (
                    <span className="text-xs text-text-muted">Send from Telegram</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <section className="lg:sticky lg:top-6 lg:self-start">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-text-muted">
            Email preview
          </h2>
          {previewPost ? (
            <iframe
              key={previewPost.key}
              title="Email preview"
              src={previewPost.previewUrl}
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
