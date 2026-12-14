import { Capture, type CaptureItem } from "@/lib/models/capture";
import {
  answerCallbackQuery,
  clearButtons,
  ownerId,
  sendMessage,
  TELEGRAM_MAX_DOWNLOAD_BYTES,
  type TelegramCallbackQuery,
  type TelegramMessage,
  type TelegramUpdate,
} from "@/lib/telegram";
import {
  runApprove,
  runCheckLive,
  runCover,
  runDraft,
  runRefine,
  runRetrySend,
  runSend,
  runSendTest,
} from "./jobs";
import { actionKeyboard, HELP, statusText } from "./messages";
import { canRefine, isEmailFrozen } from "./rules";
import { activeDraft, claim, failedBundle, getOrCreateBundle, loadCapture, openBundle } from "./store";

type Defer = (job: () => Promise<void>) => void;

export async function handleUpdate(update: TelegramUpdate, defer: Defer) {
  const owner = ownerId();
  if (!owner) throw new Error("TELEGRAM_OWNER_ID is not set");

  if (update.message) {
    const msg = update.message;
    if (msg.from?.id !== owner || msg.chat.id !== owner) return;
    await handleMessage(msg, defer);
  } else if (update.callback_query) {
    const query = update.callback_query;
    if (query.from.id !== owner) return;
    await handleCallback(query, defer);
  }
}

function mediaItem(msg: TelegramMessage): CaptureItem | null {
  const caption = msg.caption?.trim() || undefined;
  const base = { messageId: msg.message_id, text: caption };
  if (msg.voice) {
    return { ...base, kind: "voice", fileId: msg.voice.file_id, fileUniqueId: msg.voice.file_unique_id, mimeType: msg.voice.mime_type, fileSize: msg.voice.file_size };
  }
  if (msg.audio) {
    return { ...base, kind: "audio", fileId: msg.audio.file_id, fileUniqueId: msg.audio.file_unique_id, mimeType: msg.audio.mime_type, fileName: msg.audio.file_name, fileSize: msg.audio.file_size };
  }
  if (msg.photo?.length) {
    const largest = msg.photo[msg.photo.length - 1];
    return { ...base, kind: "photo", fileId: largest.file_id, fileUniqueId: largest.file_unique_id, mimeType: "image/jpeg", fileSize: largest.file_size };
  }
  const doc = msg.document;
  if (doc?.mime_type?.startsWith("image/") || doc?.mime_type?.startsWith("audio/")) {
    return {
      ...base,
      kind: doc.mime_type.startsWith("image/") ? "image" : "audio",
      fileId: doc.file_id,
      fileUniqueId: doc.file_unique_id,
      mimeType: doc.mime_type,
      fileName: doc.file_name,
      fileSize: doc.file_size,
    };
  }
  return null;
}

async function addToBundle(chatId: number, item: CaptureItem) {
  const bundle = await getOrCreateBundle(chatId);
  const updated = await Capture.findOneAndUpdate(
    { _id: bundle._id },
    { $push: { items: item } },
    { new: true }
  );
  return updated?.items.length ?? 1;
}

async function handleMessage(msg: TelegramMessage, defer: Defer) {
  const chatId = msg.chat.id;
  const text = msg.text?.trim() ?? "";

  if (text.startsWith("/")) {
    const [rawCommand, ...rest] = text.split(/\s+/);
    const command = rawCommand.slice(1).split("@")[0].toLowerCase();
    await handleCommand(chatId, command, rest.join(" ").trim(), defer);
    return;
  }

  if (!text) {
    const tooBig = msg.voice ?? msg.audio ?? msg.document ?? msg.photo?.at(-1);
    if (tooBig?.file_size && tooBig.file_size > TELEGRAM_MAX_DOWNLOAD_BYTES) {
      await sendMessage(
        chatId,
        "That file is over Telegram's 20 MB bot limit, so I can't download it. Send a shorter voice note, split the recording, or type the key points instead."
      );
      return;
    }
    const item = mediaItem(msg);
    if (!item) {
      await sendMessage(chatId, "I can take voice notes, audio files, photos, images and text. That one isn't supported.");
      return;
    }
    const count = await addToBundle(chatId, item);
    const what = item.kind === "photo" || item.kind === "image" ? "Photo" : "Audio";
    await sendMessage(chatId, `${what} added (${count} item${count === 1 ? "" : "s"}). Send /done when you're finished.`);
    return;
  }

  // Text goes into an open capture first, then counts as an edit to the active draft.
  const bundle = await openBundle(chatId);
  if (!bundle) {
    const draft = await activeDraft(chatId);
    if (draft) {
      if (!canRefine(draft)) {
        const reason = isEmailFrozen(draft)
          ? "The newsletter for this draft is already sending or sent, so it's frozen."
          : "The draft is being published right now.";
        await sendMessage(chatId, `${reason} Send /new to start a fresh capture with this text.`);
        return;
      }
      defer(() => runRefine(draft._id, text));
      return;
    }
  }

  const count = await addToBundle(chatId, { kind: "text", messageId: msg.message_id, text });
  if (count === 1) {
    await sendMessage(chatId, "Started a new capture. Keep sending voice notes, photos or text, then /done.");
  }
}

async function handleCommand(chatId: number, command: string, arg: string, defer: Defer) {
  switch (command) {
    case "start":
    case "help":
      await sendMessage(chatId, HELP);
      return;

    case "intent": {
      if (!arg) {
        await sendMessage(chatId, "Add the note after the command, e.g. /intent newsletter, reflective tone");
        return;
      }
      const bundle = await getOrCreateBundle(chatId);
      await Capture.updateOne({ _id: bundle._id }, { $set: { intent: arg } });
      await sendMessage(chatId, `Intent noted: ${arg}`);
      return;
    }

    case "done": {
      const bundle = (await openBundle(chatId)) ?? (await failedBundle(chatId));
      if (!bundle || bundle.items.length === 0) {
        await sendMessage(chatId, "Nothing captured yet. Send a voice note, photo or text first.");
        return;
      }
      const claimed = await claim(bundle._id, "drafting", {}, { closed: true });
      if (!claimed) {
        await sendMessage(chatId, "Already drafting this one. Hang on.");
        return;
      }
      defer(() => runDraft(bundle._id));
      return;
    }

    case "new": {
      const bundle = await openBundle(chatId);
      if (bundle?.items.length) {
        await sendMessage(chatId, `You already have an open capture with ${bundle.items.length} item(s). Send /done to draft it or /cancel to discard it.`);
        return;
      }
      await getOrCreateBundle(chatId);
      await sendMessage(chatId, "New capture started. Send voice notes, photos or text, then /done.");
      return;
    }

    case "cancel": {
      const bundle = await openBundle(chatId);
      if (bundle) {
        await Capture.deleteOne({ _id: bundle._id });
        await sendMessage(chatId, "Discarded the open capture.");
        return;
      }
      const draft = await activeDraft(chatId);
      if (!draft) {
        await sendMessage(chatId, "Nothing to cancel.");
        return;
      }
      if (draft.emailStatus === "sending" || draft.busy) {
        await sendMessage(chatId, "That draft is in the middle of a step, so it can't be archived right now.");
        return;
      }
      await Capture.updateOne({ _id: draft._id }, { $set: { archived: true } });
      await sendMessage(chatId, `Archived "${draft.draft?.title}". Anything already published stays on the site.`);
      return;
    }

    case "status": {
      const bundle = await openBundle(chatId);
      const draft = await activeDraft(chatId);
      const parts: string[] = [];
      if (bundle) parts.push(`Open capture: ${bundle.items.length} item(s)${bundle.intent ? `, intent: ${bundle.intent}` : ""}.`);
      if (draft) parts.push(await statusText(draft));
      await sendMessage(chatId, parts.join("\n\n") || "No open capture or active draft.", draft ? actionKeyboard(draft) : undefined);
      return;
    }

    case "cover": {
      const draft = await activeDraft(chatId);
      if (!draft) {
        await sendMessage(chatId, "No active draft to make a cover for.");
        return;
      }
      await sendMessage(chatId, "Making a new cover…");
      defer(() => runCover(draft._id, { force: true }));
      return;
    }

    default:
      await sendMessage(chatId, HELP);
  }
}

async function handleCallback(query: TelegramCallbackQuery, defer: Defer) {
  const [action, id, hash] = (query.data ?? "").split(":");
  await answerCallbackQuery(query.id).catch(() => undefined);
  if (!id || !/^[a-f0-9]{24}$/.test(id)) return;

  const capture = await loadCapture(id);
  if (!capture) return;

  // Remove the tapped buttons so a second tap can't queue the step again.
  if (query.message) {
    await clearButtons(query.message.chat.id, query.message.message_id).catch(() => undefined);
  }

  switch (action) {
    case "approve":
      defer(() => runApprove(id, hash));
      return;
    case "check":
      defer(() => runCheckLive(id));
      return;
    case "test":
      defer(() => runSendTest(id));
      return;
    case "send":
      defer(() => runSend(id, hash));
      return;
    case "retrysend":
      defer(() => runRetrySend(id));
      return;
    case "redraft": {
      const claimed = await claim(id, "drafting", { draftStatus: "collecting" }, { closed: true });
      if (claimed) defer(() => runDraft(id));
      return;
    }
  }
}
