import { buildCoverPrompt } from "@/lib/coverPrompt";
import type { CaptureDraft } from "@/lib/models/capture";
import { COVER_MODEL, openai } from "@/lib/openai";

/** Same model, size and style as scripts/generate-covers.ts. */
export async function generateCover(draft: CaptureDraft) {
  const response = await openai().images.generate({
    model: COVER_MODEL,
    prompt: buildCoverPrompt(draft),
    n: 1,
    size: "1536x1024",
    quality: "medium",
    output_format: "jpeg",
  });
  const b64 = response.data?.[0]?.b64_json;
  if (!b64) throw new Error("The image model returned no cover");
  return Buffer.from(b64, "base64");
}
