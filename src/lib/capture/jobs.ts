import { Capture, type CaptureDoc, type CaptureDraft, type CaptureItem } from "@/lib/models/capture";
import { countSubscribers } from "@/lib/resend";
import { sendMessage, sendPhoto, sendTyping } from "@/lib/telegram";
import { contentHashOf } from "./content";
import { generateCover } from "./cover";
import { generateDraft, reviseDraft, todayForPost } from "./draft";
import { actionKeyboard, draftUrl, errorText, postUrl, statusText } from "./messages";
import { deliverBroadcast, sendTestEmail } from "./newsletter";
import { itemsAsContext, normalizeItems } from "./normalize";
import { commitPost, waitForLive } from "./publish";
import { afterContentChange } from "./rules";
import { claim, db, loadCapture, release, type CaptureId } from "./store";

// Leaves headroom under the route's 300 s maxDuration.
const JOB_BUDGET_MS = 270_000;
const STALE_SENDING_MS = 5 * 60 * 1000;

async function reload(id: CaptureId) {
  const c = await loadCapture(id);
  if (!c) throw new Error("Capture not found");
  return c;
}

async function say(c: CaptureDoc, text: string, withButtons = true) {
  const fresh = withButtons ? await reload(c._id) : c;
  await sendMessage(c.chatId, text, withButtons ? actionKeyboard(fresh) : undefined);
}

function plainItems(c: CaptureDoc): CaptureItem[] {
  return JSON.parse(JSON.stringify(c.items)) as CaptureItem[];
}

function plainDraft(c: CaptureDoc): CaptureDraft {
  const { slug, title, description, coverScene, body, newsletterSubject, newsletterPreview, date } = c.draft!;
  return { slug, title, description, coverScene, body, newsletterSubject, newsletterPreview, date };
}

// ---------------------------------------------------------------- drafting

/** Runs after /done claimed the bundle as "drafting". */
export async function runDraft(id: CaptureId) {
  await db();
  const c = await reload(id);
  try {
    await sendMessage(c.chatId, `Got it. Drafting from ${c.items.length} item(s)…`);
    await sendTyping(c.chatId).catch(() => undefined);

    const items = await normalizeItems(plainItems(c));
    await Capture.updateOne({ _id: c._id }, { $set: { items } });
    const failed = items.filter((item) => item.error);
    if (failed.length) {
      await sendMessage(
        c.chatId,
        `Couldn't read ${failed.length} item(s):\n${failed.map((item) => `- ${item.kind}: ${item.error}`).join("\n")}`
      );
    }
    const context = itemsAsContext(items);
    if (!context.trim()) throw new Error("Nothing usable was left after reading the captures.");

    const { fields, note } = await generateDraft({ context, intent: c.intent });
    const draft: CaptureDraft = { ...fields, date: todayForPost() };
    await release(c._id, {
      draft,
      draftStatus: "drafted",
      contentHash: contentHashOf(draft),
      lastError: null,
    } as Partial<CaptureDoc>);

    const drafted = await reload(c._id);
    await say(
      drafted,
      `Draft ready: "${draft.title}"\n${await draftUrl(drafted)}\n\n${note ? `${note}\n\n` : ""}Reply with any edits, or tap Approve when it's right. A cover image is on its way.`
    );
    await runCover(c._id, {});
  } catch (error) {
    await release(c._id, { lastError: errorText(error) } as Partial<CaptureDoc>);
    await sendMessage(c.chatId, `Drafting failed: ${errorText(error)}`, [
      [{ text: "Retry draft", callback_data: `redraft:${c._id}` }],
    ]);
  }
}

export async function runRefine(id: CaptureId, instruction: string) {
  await db();
  const c = await claim(id, "refining", {
    draftStatus: "drafted",
    archived: false,
    siteStatus: { $ne: "publishing" },
    emailStatus: { $nin: ["sending", "sent", "send_failed"] },
  });
  if (!c) {
    const current = await reload(id);
    await sendMessage(current.chatId, "I'm still working on the previous step. Send that edit again in a moment.");
    return;
  }
  try {
    await sendTyping(c.chatId).catch(() => undefined);
    const before = plainDraft(c);
    const { fields, note } = await reviseDraft({
      draft: before,
      instruction,
      context: itemsAsContext(plainItems(c)),
      lockSlug: Boolean(c.commitSha),
    });
    const draft: CaptureDraft = { ...fields, date: before.date };
    const contentHash = contentHashOf(draft);
    const changed = contentHash !== c.contentHash;
    await Capture.updateOne(
      { _id: c._id },
      {
        $set: {
          draft,
          contentHash,
          busy: null,
          busyAt: null,
          lastError: null,
          ...(changed ? afterContentChange(c) : {}),
        },
        $push: { revisions: { instruction, contentHash } },
      }
    );

    const updated = await reload(c._id);
    const link = await draftUrl(updated);
    if (!changed) {
      await say(updated, `No change to "${draft.title}". ${note || "The edit didn't change the draft."}\n${link}`);
    } else {
      const next =
        updated.siteStatus === "live"
          ? "The live post is now behind this version. Tap Republish to update it (the newsletter test resets)."
          : "Reply with more edits, or tap Approve.";
      await say(
        updated,
        `Updated "${draft.title}" (revision ${updated.revisions.length}). ${note}\n${link}\n\n${next}`
      );
    }

    if (draft.coverScene !== before.coverScene) await runCover(c._id, {});
  } catch (error) {
    await release(c._id, { lastError: errorText(error) } as Partial<CaptureDoc>);
    await sendMessage(c.chatId, `Couldn't apply that edit: ${errorText(error)}\nThe draft is unchanged; try rephrasing.`);
  }
}

// ---------------------------------------------------------------- cover

/** Generates the cover if it's missing or was made for an older scene. Not locked: it only writes the cover. */
async function ensureCover(id: CaptureId, force: boolean) {
  const c = await loadCapture(id, true);
  if (!c?.draft) throw new Error("No draft to make a cover for");
  const scene = c.draft.coverScene;
  if (!force && c.coverJpg && c.coverForScene === scene) return { cover: c.coverJpg as Buffer, made: false };

  const cover = await generateCover(plainDraft(c));
  await Capture.updateOne({ _id: c._id }, { $set: { coverJpg: cover, coverForScene: scene } });
  return { cover, made: true };
}

export async function runCover(id: CaptureId, { force = false }: { force?: boolean }) {
  await db();
  const c = await reload(id);
  try {
    const { cover, made } = await ensureCover(id, force);
    if (made) {
      const latest = await reload(id);
      const note = latest.siteStatus === "live" && force ? " Tap Republish after an edit, or send /cover again." : "";
      await sendPhoto(c.chatId, cover, `Cover for "${c.draft?.title}". Send /cover for a different one.${note}`);
    }
  } catch (error) {
    await sendMessage(c.chatId, `Cover generation failed: ${errorText(error)}\nSend /cover to try again. Approve also makes one if it's missing.`);
  }
}

// ---------------------------------------------------------------- publishing

async function finishPublish(id: CaptureId, hash: string, deadline: number) {
  const c = await reload(id);
  await sendMessage(c.chatId, "Waiting for Vercel to deploy and the post to go live…");
  const result = await waitForLive(c.draft!.slug, hash, deadline);
  if (!result.live) {
    await release(id, { siteStatus: "publish_failed", lastError: result.reason } as Partial<CaptureDoc>);
    await say(c, `Publish didn't finish: ${result.reason}\nNothing was emailed. Check the Vercel dashboard, then tap Check again (no new commit) or Retry publish.`);
    return;
  }

  await Capture.updateOne(
    { _id: id },
    {
      $set: {
        siteStatus: "live",
        publishedHash: hash,
        busy: null,
        busyAt: null,
        lastError: null,
        ...(c.testedHash !== hash && c.emailStatus === "test_sent" ? { emailStatus: "untested" } : {}),
      },
    }
  );
  await sendMessage(c.chatId, `Live: ${result.url}`);
  await runSendTest(id);
}

export async function runApprove(id: CaptureId, hash: string) {
  await db();
  const started = Date.now();
  const c = await claim(
    id,
    "publishing",
    {
      contentHash: hash,
      draftStatus: "drafted",
      archived: false,
      emailStatus: { $nin: ["sending", "sent", "send_failed"] },
      $or: [
        { siteStatus: { $in: ["unpublished", "publish_failed"] } },
        { siteStatus: "live", publishedHash: { $ne: hash } },
      ],
    },
    { siteStatus: "publishing", publishingHash: hash } as Partial<CaptureDoc>
  );
  if (!c) {
    const current = await reload(id);
    const reason =
      current.contentHash !== hash
        ? "The draft changed after that button was sent, so here's the current state."
        : current.busy
          ? `Busy with ${current.busy}. Try again in a moment.`
          : "Nothing to publish.";
    await say(current, `${reason}\n\n${await statusText(current)}`);
    return;
  }

  try {
    const { cover, made } = await ensureCover(id, false);
    if (made) await sendPhoto(c.chatId, cover, `Made the cover for "${c.draft?.title}".`).catch(() => undefined);

    const commitSha = await commitPost(plainDraft(c), cover, Boolean(c.commitSha));
    await Capture.updateOne({ _id: id }, { $set: { commitSha } });
    await sendMessage(c.chatId, `Committed ${commitSha.slice(0, 7)} to ${process.env.GITHUB_BRANCH || "main"}.`);
    await finishPublish(id, hash, started + JOB_BUDGET_MS);
  } catch (error) {
    await release(id, { siteStatus: "publish_failed", lastError: errorText(error) } as Partial<CaptureDoc>);
    await say(c, `Publish failed: ${errorText(error)}\nNothing was emailed.`);
  }
}

/** Re-polls after a timeout without making a new commit. */
export async function runCheckLive(id: CaptureId) {
  await db();
  const started = Date.now();
  const current = await reload(id);
  const c = await claim(
    id,
    "publishing",
    {
      siteStatus: "publish_failed",
      commitSha: { $ne: null },
      publishingHash: current.contentHash,
    },
    { siteStatus: "publishing" } as Partial<CaptureDoc>
  );
  if (!c) {
    await say(current, `Nothing to check.\n\n${await statusText(current)}`);
    return;
  }
  try {
    await finishPublish(id, c.publishingHash!, started + JOB_BUDGET_MS);
  } catch (error) {
    await release(id, { siteStatus: "publish_failed", lastError: errorText(error) } as Partial<CaptureDoc>);
    await say(c, `Live check failed: ${errorText(error)}`);
  }
}

// ---------------------------------------------------------------- newsletter

export async function runSendTest(id: CaptureId) {
  await db();
  const c = await claim(id, "testing", {
    archived: false,
    siteStatus: "live",
    emailStatus: { $in: ["untested", "test_sent"] },
    $expr: { $eq: ["$contentHash", "$publishedHash"] },
  });
  if (!c) {
    const current = await reload(id);
    await say(current, `A test email isn't possible right now.\n\n${await statusText(current)}`);
    return;
  }
  try {
    const to = await sendTestEmail(c);
    await release(id, { emailStatus: "test_sent", testedHash: c.contentHash, lastError: null } as Partial<CaptureDoc>);
    const count = await countSubscribers().catch(() => null);
    const audience = count?.ok ? `${count.data} subscriber${count.data === 1 ? "" : "s"}` : "all subscribers";
    await say(c, `Test email sent to ${to}. Check it, then tap Send to email ${audience}.\nSend stays locked if the draft changes.`);
  } catch (error) {
    await release(id, { lastError: errorText(error) } as Partial<CaptureDoc>);
    await say(c, `Test email failed: ${errorText(error)}`);
  }
}

async function deliver(c: CaptureDoc) {
  try {
    const broadcastId = await deliverBroadcast(c);
    await release(c._id);
    await sendMessage(c.chatId, `Sent to subscribers. Broadcast ID: ${broadcastId}\n${postUrl(c)}`);
  } catch (error) {
    await release(c._id, { emailStatus: "send_failed", lastError: errorText(error) } as Partial<CaptureDoc>);
    await say(c, `Send failed: ${errorText(error)}\nRetry checks the stored broadcast first, so it can't send twice.`);
  }
}

/** The gated Send: requires the site live and the tested, published and current content to match. */
export async function runSend(id: CaptureId, hash: string) {
  await db();
  const c = await claim(
    id,
    "sending",
    {
      archived: false,
      contentHash: hash,
      siteStatus: "live",
      emailStatus: "test_sent",
      $expr: {
        $and: [
          { $eq: ["$contentHash", "$publishedHash"] },
          { $eq: ["$contentHash", "$testedHash"] },
        ],
      },
    },
    { emailStatus: "sending", sendingAt: new Date() } as Partial<CaptureDoc>
  );
  if (!c) {
    const current = await reload(id);
    await say(current, `Send isn't available: it needs the live post and a test email of this exact version.\n\n${await statusText(current)}`);
    return;
  }
  await deliver(c);
}

export async function runRetrySend(id: CaptureId) {
  await db();
  const c = await claim(
    id,
    "sending",
    {
      $or: [
        { emailStatus: "send_failed" },
        { emailStatus: "sending", sendingAt: { $lt: new Date(Date.now() - STALE_SENDING_MS) } },
      ],
    },
    { emailStatus: "sending", sendingAt: new Date() } as Partial<CaptureDoc>
  );
  if (!c) {
    const current = await reload(id);
    await say(current, `Nothing to retry.\n\n${await statusText(current)}`);
    return;
  }
  await deliver(c);
}
