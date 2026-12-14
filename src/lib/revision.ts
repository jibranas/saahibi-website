import { createHash } from "node:crypto";

/** Short hash of a post file's raw text; the blog page exposes it so deploys can be verified. */
export function revisionOf(raw: string) {
  return createHash("sha256").update(raw, "utf8").digest("hex").slice(0, 12);
}
