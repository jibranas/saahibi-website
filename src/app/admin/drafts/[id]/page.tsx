import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import PublishButton from "@/components/admin/PublishButton";
import { mdxComponents } from "@/components/blog/MdxComponents";
import { ADMIN_COOKIE, isValidAdminToken } from "@/lib/adminAuth";
import { draftToPost } from "@/lib/capture/content";
import { canApprove, needsRepublish } from "@/lib/capture/rules";
import { db, loadCapture } from "@/lib/capture/store";
import { formatPostDate } from "@/lib/blog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Draft — Saahibi",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string; view?: string }>;
};

const SITE_LABEL: Record<string, string> = {
  unpublished: "Not published",
  publishing: "Publishing",
  live: "Live",
  publish_failed: "Publish failed",
};

const EMAIL_LABEL: Record<string, string> = {
  untested: "Newsletter not tested",
  test_sent: "Test sent",
  sending: "Sending",
  sent: "Newsletter sent",
  send_failed: "Send failed",
};

export default async function DraftPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { t, view } = await searchParams;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();

  await db();
  const capture = await loadCapture(id);
  if (!capture?.draft) notFound();

  const post = draftToPost(capture.draft);
  const isAdmin = await isValidAdminToken((await cookies()).get(ADMIN_COOKIE)?.value);
  const publish =
    isAdmin && capture.contentHash && !capture.busy && canApprove(capture)
      ? { id, hash: capture.contentHash, republish: capture.siteStatus === "live" }
      : null;
  const token = t ? `t=${encodeURIComponent(t)}` : "";
  const withToken = (path: string, extra = "") => {
    const query = [token, extra].filter(Boolean).join("&");
    return query ? `${path}?${query}` : path;
  };
  const showEmail = view === "email";

  const tabClass = (active: boolean) =>
    `rounded-full px-4 py-2 text-sm transition-colors ${
      active
        ? "bg-primary text-on-primary"
        : "border border-border-strong text-text-secondary hover:text-text-primary"
    }`;

  return (
    <main className="mx-auto max-w-3xl px-5 py-8 md:px-10">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-surface-alt px-3 py-1 text-text-secondary">
          {SITE_LABEL[capture.siteStatus] ?? capture.siteStatus}
          {needsRepublish(capture) ? " · edited since publish" : ""}
        </span>
        <span className="rounded-full bg-surface-alt px-3 py-1 text-text-secondary">
          {EMAIL_LABEL[capture.emailStatus] ?? capture.emailStatus}
        </span>
        <span className="rounded-full bg-surface-alt px-3 py-1 text-text-muted">
          Revision {capture.revisions.length} · {capture.contentHash}
        </span>
      </div>

      {publish && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <PublishButton target={publish} title={capture.draft.title} />
        </div>
      )}

      <nav className="mt-5 flex gap-2">
        <Link href={withToken(`/admin/drafts/${id}`)} className={tabClass(!showEmail)}>
          Blog post
        </Link>
        <Link href={withToken(`/admin/drafts/${id}`, "view=email")} className={tabClass(showEmail)}>
          Email
        </Link>
      </nav>

      {showEmail ? (
        <section className="mt-6">
          <p className="text-sm text-text-secondary">
            <span className="text-text-muted">Subject:</span> {capture.draft.newsletterSubject}
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            <span className="text-text-muted">Preview:</span> {capture.draft.newsletterPreview}
          </p>
          <iframe
            title="Email preview"
            src={withToken(`/api/admin/drafts/${id}/preview`)}
            className="mt-4 h-[80vh] w-full rounded-2xl border border-border bg-background"
          />
        </section>
      ) : (
        <>
          <header className="mt-8">
            <p className="text-sm text-text-muted">
              {formatPostDate(post.date)} · {post.readingTime} · /blog/{post.slug}
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold uppercase leading-[1.05] tracking-wide text-text-primary md:text-5xl">
              {post.title}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-text-secondary">{post.description}</p>
          </header>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withToken(`/api/admin/drafts/${id}/cover`)}
            alt="Cover (appears once generated)"
            className="mt-8 w-full rounded-3xl border border-border"
          />

          <article className="prose prose-saahibi mt-10 max-w-none md:prose-lg">
            <MDXRemote
              source={post.content}
              components={mdxComponents}
              options={{ mdxOptions: { format: "mdx", remarkPlugins: [remarkGfm] } }}
            />
          </article>
        </>
      )}

      <p className="mt-12 text-center text-xs text-text-muted">
        {isAdmin
          ? "Edit and send the newsletter from Telegram."
          : "Read-only preview. Edit, approve and send from Telegram."}
      </p>
    </main>
  );
}
