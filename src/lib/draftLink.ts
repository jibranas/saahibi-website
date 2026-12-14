const LINK_TTL_SECONDS = 14 * 24 * 60 * 60;

function base64url(bytes: ArrayBuffer) {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(payload: string) {
  const secret = process.env.DRAFT_LINK_SECRET;
  if (!secret) return null;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return base64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
}

export async function createDraftToken(id: string) {
  const exp = Math.floor(Date.now() / 1000) + LINK_TTL_SECONDS;
  const signature = await sign(`${id}.${exp}`);
  if (!signature) throw new Error("DRAFT_LINK_SECRET is not set");
  return `${exp}.${signature}`;
}

export async function isValidDraftToken(id: string, token: string | null | undefined) {
  if (!token) return false;
  const [exp, signature] = token.split(".");
  if (!exp || !signature || Number(exp) < Date.now() / 1000) return false;
  const expected = await sign(`${id}.${exp}`);
  if (!expected || expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

/** Matches the draft page and its API routes, returning the capture id. */
export function draftIdFromPath(pathname: string) {
  return pathname.match(/^\/(?:api\/)?admin\/drafts\/([a-f0-9]{24})(?:\/|$)/)?.[1] ?? null;
}
