import { absoluteUrl, getSiteUrl } from "@/lib/blog";
import { createDraftToken } from "@/lib/draftLink";
import type { CaptureDoc } from "@/lib/models/capture";
import type { InlineKeyboard } from "@/lib/telegram";
import { canApprove, canSend, canSendTest, isEmailFrozen, needsRepublish } from "./rules";

export const HELP = [
  "Send me voice notes, photos and text. They all go into one capture.",
  "",
  "/intent <note>  how to write it, e.g. /intent newsletter, reflective tone",
  "/done  close the capture and write the draft",
  "/status  where the current capture and draft stand",
  "/cover  make a new cover image for the current draft",
  "/new  start a fresh capture (text then stops editing the old draft)",
  "/cancel  discard the open capture, or archive the current draft",
  "",
  "After the draft arrives, reply with edits like \"make it shorter\".",
].join("\n");

export async function draftUrl(c: CaptureDoc) {
  const id = c._id.toString();
  return `${getSiteUrl()}/admin/drafts/${id}?t=${await createDraftToken(id)}`;
}

export function postUrl(c: CaptureDoc) {
  return absoluteUrl(`/blog/${c.draft?.slug}`);
}

/** The buttons that are valid for the capture's current state. */
export function actionKeyboard(c: CaptureDoc): InlineKeyboard | undefined {
  const id = c._id.toString();
  const rows: InlineKeyboard = [];

  if (canApprove(c)) {
    const label = needsRepublish(c)
      ? "Republish"
      : c.siteStatus === "publish_failed"
        ? "Retry publish"
        : "Approve & publish";
    rows.push([{ text: label, callback_data: `approve:${id}:${c.contentHash}` }]);
  }
  if (c.siteStatus === "publish_failed" && c.commitSha && c.publishingHash === c.contentHash) {
    rows.push([{ text: "Check again", callback_data: `check:${id}` }]);
  }
  if (canSend(c)) {
    rows.push([
      { text: "Send to subscribers", callback_data: `send:${id}:${c.contentHash}` },
    ]);
  }
  if (canSendTest(c)) {
    rows.push([
      {
        text: c.emailStatus === "test_sent" ? "Send test again" : "Send test email",
        callback_data: `test:${id}`,
      },
    ]);
  }
  if (c.emailStatus === "send_failed") {
    rows.push([{ text: "Retry send", callback_data: `retrysend:${id}` }]);
  }
  return rows.length ? rows : undefined;
}

const SITE_LABEL: Record<string, string> = {
  unpublished: "not published",
  publishing: "publishing (waiting for deploy)",
  live: "live",
  publish_failed: "publish failed",
};

const EMAIL_LABEL: Record<string, string> = {
  untested: "no test sent for this version",
  test_sent: "test sent, ready to send",
  sending: "sending",
  sent: "sent",
  send_failed: "send failed",
};

export async function statusText(c: CaptureDoc) {
  if (!c.draft) return `Capture with ${c.items.length} item(s), no draft yet.`;
  const lines = [
    `"${c.draft.title}"`,
    `Draft: ${await draftUrl(c)}`,
    `Site: ${SITE_LABEL[c.siteStatus] ?? c.siteStatus}${needsRepublish(c) ? " (edited since publish, needs republish)" : ""}`,
  ];
  if (c.siteStatus === "live") lines.push(`Post: ${postUrl(c)}`);
  lines.push(`Newsletter: ${EMAIL_LABEL[c.emailStatus] ?? c.emailStatus}`);
  if (c.broadcastId) lines.push(`Broadcast: ${c.broadcastId}`);
  if (isEmailFrozen(c)) lines.push("The newsletter is frozen, so edits are closed. Use /new for the next one.");
  if (c.busy) lines.push(`Working on: ${c.busy}…`);
  if (c.lastError) lines.push(`Last error: ${c.lastError}`);
  return lines.join("\n");
}

export function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
