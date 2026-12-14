import type { PublishTarget } from "@/components/admin/PublishButton";
import { formatPostDate, getAllPosts, type Post } from "@/lib/blog";
import { canApprove } from "@/lib/capture/rules";
import { connectToDatabase } from "@/lib/mongodb";
import { Capture } from "@/lib/models/capture";
import { NewsletterSend } from "@/lib/models/newsletterSend";
import { countSubscribers, isResendConfigured } from "@/lib/resend";
import PostsDashboard, { type AdminPost, type NewsletterState, type SiteState } from "./PostsDashboard";

export const dynamic = "force-dynamic";

type SendRecord = { slug: string; status: string; sentAt: Date; captureId?: string };

type CaptureRecord = {
  _id: { toString(): string };
  draft?: { slug: string; title: string; date: string };
  siteStatus: string;
  emailStatus: string;
  contentHash?: string;
  publishedHash?: string;
  commitSha?: string;
  archived?: boolean;
  busy?: string | null;
  createdAt: Date;
};

function publishTarget(capture: CaptureRecord | undefined): PublishTarget | null {
  if (!capture?.contentHash || capture.busy) return null;
  if (!canApprove({ ...capture, draftStatus: "drafted" })) return null;
  return { id: capture._id.toString(), hash: capture.contentHash, republish: capture.siteStatus === "live" };
}

async function loadRecords() {
  try {
    await connectToDatabase();
    const [sends, captures] = await Promise.all([
      NewsletterSend.find().lean<SendRecord[]>(),
      Capture.find({ draftStatus: "drafted" })
        .select("draft.slug draft.title draft.date siteStatus emailStatus contentHash publishedHash commitSha archived busy createdAt")
        .sort({ createdAt: -1 })
        .lean<CaptureRecord[]>(),
    ]);
    return { sends: new Map(sends.map((send) => [send.slug, send])), captures, dbError: null };
  } catch (error) {
    return {
      sends: new Map<string, SendRecord>(),
      captures: [] as CaptureRecord[],
      dbError: `Couldn't load bot drafts and send history: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

function captureSite(capture: CaptureRecord): SiteState {
  switch (capture.siteStatus) {
    case "publishing":
      return "publishing";
    case "publish_failed":
      return capture.publishedHash ? "edited" : "publish_failed";
    case "live":
      return capture.contentHash === capture.publishedHash ? "published" : "edited";
    default:
      return "draft";
  }
}

function newsletterState(send: SendRecord | undefined, capture: CaptureRecord | undefined) {
  if (send?.status === "sent") {
    return { state: "sent" as NewsletterState, sentAt: formatPostDate(new Date(send.sentAt).toISOString()) };
  }
  if (send?.status === "sending") return { state: "sending" as NewsletterState, sentAt: null };
  const fromCapture = capture?.emailStatus;
  if (fromCapture === "test_sent" || fromCapture === "send_failed" || fromCapture === "sending") {
    return { state: fromCapture as NewsletterState, sentAt: null };
  }
  return { state: "not_sent" as NewsletterState, sentAt: null };
}

export default async function AdminPostsPage() {
  const [{ sends, captures, dbError }, subscribers] = await Promise.all([loadRecords(), countSubscribers()]);
  const files = getAllPosts({ includeDrafts: true });
  const fileSlugs = new Set(files.map((post) => post.slug));

  // A capture owns a post file once it has committed it; captures are newest first.
  const committedBySlug = new Map<string, CaptureRecord>();
  for (const capture of captures) {
    const slug = capture.draft?.slug;
    if (slug && capture.commitSha && !committedBySlug.has(slug)) committedBySlug.set(slug, capture);
  }

  const fileRow = (post: Post): AdminPost => {
    const capture = committedBySlug.get(post.slug);
    const send = sends.get(post.slug);
    const botMade = Boolean(capture || send?.captureId);
    const site: SiteState = post.draft ? "draft" : capture ? captureSite(capture) : "published";
    const id = capture?._id.toString();
    return {
      key: `file:${post.slug}`,
      title: post.title,
      date: formatPostDate(post.date),
      sortDate: post.date,
      site,
      newsletter: newsletterState(send, capture),
      botMade,
      draftUrl: id ? `/admin/drafts/${id}` : null,
      liveUrl: post.draft ? null : `/blog/${post.slug}`,
      previewUrl: id ? `/api/admin/drafts/${id}/preview` : `/api/admin/preview/${post.slug}`,
      slug: post.slug,
      canEmailHere: !botMade && !post.draft,
      publish: publishTarget(capture),
    };
  };

  const captureRow = (capture: CaptureRecord): AdminPost => {
    const id = capture._id.toString();
    const slug = capture.draft!.slug;
    const site = captureSite(capture);
    return {
      key: `capture:${id}`,
      title: capture.draft!.title,
      date: formatPostDate(capture.draft!.date),
      sortDate: capture.draft!.date,
      site,
      newsletter: newsletterState(sends.get(slug), capture),
      botMade: true,
      draftUrl: `/admin/drafts/${id}`,
      liveUrl: site === "published" || site === "edited" ? `/blog/${slug}` : null,
      previewUrl: `/api/admin/drafts/${id}/preview`,
      slug,
      canEmailHere: false,
      publish: publishTarget(capture),
    };
  };

  const rows: AdminPost[] = [
    ...files.map(fileRow),
    ...captures
      .filter((capture) => capture.draft?.slug)
      // Committed captures already appear as their post file, and archived drafts were discarded.
      .filter((capture) => !(capture.commitSha && fileSlugs.has(capture.draft!.slug)))
      .filter((capture) => !capture.archived || capture.commitSha)
      .map(captureRow),
  ].sort((a, b) => b.sortDate.localeCompare(a.sortDate));

  const configError = !isResendConfigured()
    ? "Resend is not configured. Set RESEND_API_KEY, RESEND_FROM and RESEND_SEGMENT_ID."
    : subscribers.ok
      ? null
      : subscribers.error;

  return (
    <PostsDashboard
      posts={rows}
      subscriberCount={subscribers.ok ? subscribers.data : null}
      configError={configError}
      dbError={dbError}
      testEmail={process.env.NEWSLETTER_TEST_EMAIL ?? null}
    />
  );
}
