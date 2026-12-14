export const TELEGRAM_MAX_DOWNLOAD_BYTES = 20 * 1024 * 1024;

export type InlineButton = { text: string; callback_data?: string; url?: string };
export type InlineKeyboard = InlineButton[][];

type TelegramFileRef = {
  file_id: string;
  file_unique_id: string;
  file_size?: number;
};

export type TelegramMessage = {
  message_id: number;
  from?: { id: number };
  chat: { id: number };
  text?: string;
  caption?: string;
  voice?: TelegramFileRef & { mime_type?: string };
  audio?: TelegramFileRef & { mime_type?: string; file_name?: string };
  photo?: (TelegramFileRef & { width: number; height: number })[];
  document?: TelegramFileRef & { mime_type?: string; file_name?: string };
};

export type TelegramCallbackQuery = {
  id: string;
  from: { id: number };
  message?: { message_id: number; chat: { id: number } };
  data?: string;
};

export type TelegramUpdate = {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
};

function token() {
  const value = process.env.TELEGRAM_BOT_TOKEN;
  if (!value) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  return value;
}

export function ownerId() {
  const value = Number(process.env.TELEGRAM_OWNER_ID);
  return Number.isFinite(value) && value > 0 ? value : null;
}

async function call<T>(method: string, body: object | FormData): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
    method: "POST",
    headers: isForm ? undefined : { "Content-Type": "application/json" },
    body: isForm ? body : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!data?.ok) {
    throw new Error(`Telegram ${method} failed: ${data?.description ?? res.status}`);
  }
  return data.result as T;
}

export function sendMessage(chatId: number, text: string, keyboard?: InlineKeyboard) {
  return call("sendMessage", {
    chat_id: chatId,
    text,
    link_preview_options: { is_disabled: true },
    ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
}

export function sendPhoto(chatId: number, jpeg: Buffer, caption: string) {
  const form = new FormData();
  form.set("chat_id", String(chatId));
  form.set("caption", caption);
  form.set("photo", new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" }), "cover.jpg");
  return call("sendPhoto", form);
}

export function answerCallbackQuery(id: string, text?: string) {
  return call("answerCallbackQuery", { callback_query_id: id, text });
}

export function clearButtons(chatId: number, messageId: number) {
  return call("editMessageReplyMarkup", {
    chat_id: chatId,
    message_id: messageId,
    reply_markup: { inline_keyboard: [] },
  });
}

export function sendTyping(chatId: number) {
  return call("sendChatAction", { chat_id: chatId, action: "typing" });
}

/** Downloads a file by id. Telegram's Bot API refuses files over 20 MB. */
export async function downloadFile(fileId: string) {
  const file = await call<{ file_path?: string; file_size?: number }>("getFile", {
    file_id: fileId,
  });
  if (!file.file_path) throw new Error("Telegram returned no file path");
  if (file.file_size && file.file_size > TELEGRAM_MAX_DOWNLOAD_BYTES) {
    throw new Error("File is larger than Telegram's 20 MB download limit");
  }
  const res = await fetch(`https://api.telegram.org/file/bot${token()}/${file.file_path}`);
  if (!res.ok) throw new Error(`Telegram file download failed: ${res.status}`);
  return { buffer: Buffer.from(await res.arrayBuffer()), filePath: file.file_path };
}
