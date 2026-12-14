import { Capture, type CaptureDoc } from "@/lib/models/capture";
import { NewsletterSend } from "@/lib/models/newsletterSend";
import { buildPostEmail } from "@/lib/postEmail";
import { createBroadcast, getBroadcastStatus, sendBroadcast, sendEmail } from "@/lib/resend";
import { draftToPost } from "./content";

export async function renderNewsletter(c: CaptureDoc, coverUrl?: string) {
  if (!c.draft) throw new Error("This capture has no draft");
  const post = draftToPost(c.draft);
  return {
    subject: c.draft.newsletterSubject.trim() || post.title,
    previewText: c.draft.newsletterPreview.trim() || post.description,
    react: await buildPostEmail(post, { coverUrl, preview: c.draft.newsletterPreview || undefined }),
  };
}

export async function sendTestEmail(c: CaptureDoc) {
  const to = process.env.NEWSLETTER_TEST_EMAIL;
  if (!to) throw new Error("NEWSLETTER_TEST_EMAIL is not set");
  const { subject, react } = await renderNewsletter(c);
  const result = await sendEmail({ to, subject: `[TEST] ${subject}`, react });
  if (!result.ok) throw new Error(`Test email failed: ${result.error}`);
  return to;
}

/** Claims the slug in NewsletterSend so the admin dashboard can't send the same post too. */
async function claimSlug(c: CaptureDoc) {
  const slug = c.draft!.slug;
  const captureId = c._id.toString();
  try {
    await NewsletterSend.create({ slug, status: "sending", captureId });
  } catch {
    const existing = await NewsletterSend.findOne({ slug });
    if (existing?.captureId !== captureId) {
      throw new Error(`"${slug}" was already emailed from the admin dashboard, so it won't be sent again.`);
    }
  }
}

/**
 * Sends the broadcast for a capture already claimed as `sending`. The
 * broadcast id is stored before the send call, and a retry checks that
 * broadcast's status first, so it can't go out twice.
 */
export async function deliverBroadcast(c: CaptureDoc) {
  await claimSlug(c);

  let broadcastId = c.broadcastId;
  if (broadcastId) {
    const status = await getBroadcastStatus(broadcastId);
    if (!status.ok) throw new Error(`Couldn't check broadcast ${broadcastId}: ${status.error}`);
    if (status.data !== "draft") return markSent(c, broadcastId);
  } else {
    const { subject, previewText, react } = await renderNewsletter(c);
    const created = await createBroadcast({
      name: `Blog: ${c.draft!.title}`,
      subject,
      previewText,
      react,
    });
    if (!created.ok) throw new Error(`Couldn't create the broadcast: ${created.error}`);
    broadcastId = created.data.id;
    await Capture.updateOne({ _id: c._id }, { $set: { broadcastId } });
  }

  const sent = await sendBroadcast(broadcastId);
  if (!sent.ok) throw new Error(`Resend refused the send: ${sent.error}`);
  return markSent(c, broadcastId);
}

async function markSent(c: CaptureDoc, broadcastId: string) {
  const sentAt = new Date();
  await Capture.updateOne(
    { _id: c._id },
    { $set: { emailStatus: "sent", broadcastId, sentAt, lastError: null } }
  );
  await NewsletterSend.updateOne(
    { slug: c.draft!.slug },
    { $set: { status: "sent", broadcastId, sentAt } }
  );
  return broadcastId;
}
