import { gemini, geminiModel } from "@/lib/gemini";
import type { CaptureItem } from "@/lib/models/capture";
import { downloadFile } from "@/lib/telegram";

const AUDIO_MIME_BY_EXTENSION: Record<string, string> = {
  oga: "audio/ogg",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  m4a: "audio/m4a",
  mp4: "audio/m4a",
  aac: "audio/aac",
  mp3: "audio/mp3",
  mpga: "audio/mpeg",
  mpeg: "audio/mpeg",
  wav: "audio/wav",
  webm: "audio/webm",
  flac: "audio/flac",
  aiff: "audio/aiff",
};

const AUDIO_MIME_ALIASES: Record<string, string> = {
  "audio/x-m4a": "audio/m4a",
  "audio/mp4": "audio/m4a",
  "audio/x-wav": "audio/wav",
  "audio/opus": "audio/ogg",
};

/** Telegram voice notes arrive as OGG/Opus (.oga); iPhone audio files are usually m4a. */
function audioMime(filePath: string, mimeType?: string | null) {
  if (mimeType) {
    const mime = AUDIO_MIME_ALIASES[mimeType] ?? mimeType;
    if (Object.values(AUDIO_MIME_BY_EXTENSION).includes(mime)) return mime;
  }
  const ext = filePath.split(".").pop()?.toLowerCase() ?? "";
  return AUDIO_MIME_BY_EXTENSION[ext] ?? null;
}

const TRANSCRIBE_INSTRUCTIONS = `Transcribe this voice note word for word. It's a personal note for a blog about learning Quranic Arabic, and the speaker mixes English with Arabic words, ayat and the names of scholars.
- Write English as spoken, without filler words like "um" and "uh".
- Write Arabic words and ayat in Arabic script, with full diacritics when the recitation makes them clear.
- Don't summarise, translate, correct or add anything. If a part is unclear, write [unclear].
Return only the transcript.`;

const DESCRIBE_INSTRUCTIONS = `Describe this image for a writer who can't see it and will use it as source material for a blog post.
- Transcribe any visible text exactly, including Arabic with all its diacritics.
- Note the source if it's visible (book title, page, poster, screen).
- Be factual; don't speculate.
Return only the description.`;

async function transcribe(item: CaptureItem) {
  const { buffer, filePath } = await downloadFile(item.fileId!);
  const mime = audioMime(filePath, item.mimeType);
  if (!mime) {
    throw new Error(
      `Unsupported audio format (${item.mimeType ?? filePath}). Send it as a Telegram voice note or an m4a/mp3 file.`
    );
  }
  const interaction = await gemini().interactions.create({
    model: geminiModel(),
    system_instruction: TRANSCRIBE_INSTRUCTIONS,
    input: [{ type: "audio", data: buffer.toString("base64"), mime_type: mime }],
  });
  return String(interaction.output_text ?? "").trim();
}

async function describe(item: CaptureItem) {
  const { buffer } = await downloadFile(item.fileId!);
  const mime = item.mimeType?.startsWith("image/") ? item.mimeType : "image/jpeg";
  const interaction = await gemini().interactions.create({
    model: geminiModel(),
    system_instruction: DESCRIBE_INSTRUCTIONS,
    input: [{ type: "image", data: buffer.toString("base64"), mime_type: mime }],
  });
  return String(interaction.output_text ?? "").trim();
}

/**
 * Fills in `result` (transcript or description) for every media item that
 * doesn't have one yet. Failures are recorded on the item, not thrown.
 */
export async function normalizeItems(items: CaptureItem[]) {
  return Promise.all(
    items.map(async (item) => {
      if (item.kind === "text" || item.result) return item;
      try {
        const result =
          item.kind === "voice" || item.kind === "audio" ? await transcribe(item) : await describe(item);
        if (!result) throw new Error("The model returned nothing");
        return { ...item, result, error: undefined };
      } catch (error) {
        return { ...item, error: error instanceof Error ? error.message : String(error) };
      }
    })
  );
}

/** The bundle as plain text context for the drafting model. */
export function itemsAsContext(items: CaptureItem[]) {
  return items
    .map((item, index) => {
      const n = index + 1;
      const caption = item.text ? `\nCaption: ${item.text}` : "";
      switch (item.kind) {
        case "text":
          return `[${n}] Note:\n${item.text}`;
        case "voice":
        case "audio":
          return item.result ? `[${n}] Voice note transcript:\n${item.result}${caption}` : null;
        default:
          return item.result ? `[${n}] Photo description:\n${item.result}${caption}` : null;
      }
    })
    .filter(Boolean)
    .join("\n\n");
}
