export const ADMIN_COOKIE = "saahibi_admin";

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// Changing ADMIN_PASSWORD invalidates every existing session.
export async function expectedAdminToken() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  return sha256Hex(`saahibi-admin-session:${password}`);
}

export async function isValidAdminToken(token: string | undefined) {
  const expected = await expectedAdminToken();
  return Boolean(expected && token && token === expected);
}
