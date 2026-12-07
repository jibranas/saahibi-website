/**
 * Import starting subscribers into MongoDB and the Resend segment.
 * Also syncs every email already in the Mongo waitlist to Resend.
 * Does NOT send welcome emails.
 *
 * Usage:
 *   npm run import:subscribers -- path/to/emails.json [--dry-run]
 *   npm run import:subscribers -- --dry-run        (only sync existing Mongo emails)
 *
 * Accepted JSON shapes:
 *   ["a@x.com", "b@y.com"]
 *   [{ "email": "a@x.com" }, ...]
 *   { "emails": [...] }  (either of the above inside)
 */
import fs from "node:fs";
import mongoose from "mongoose";
import { Resend } from "resend";
import { normalizeEmail } from "../src/lib/email";
import { Waitlist } from "../src/lib/models/waitlist";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const filePath = args.find((arg) => !arg.startsWith("--"));

// Stay under Resend's default API rate limit.
const REQUEST_GAP_MS = 600;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function readEmails(file: string): { valid: string[]; invalid: unknown[] } {
  const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.emails)
      ? parsed.emails
      : [];

  const valid = new Set<string>();
  const invalid: unknown[] = [];
  for (const item of list) {
    const raw =
      typeof item === "object" && item !== null && "email" in item
        ? (item as { email: unknown }).email
        : item;
    const email = normalizeEmail(raw);
    if (email) valid.add(email);
    else invalid.push(item);
  }
  return { valid: [...valid], invalid };
}

async function addToResend(resend: Resend, segmentId: string, email: string) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const created = await resend.contacts.create({
      email,
      segments: [{ id: segmentId }],
    });
    if (!created.error) return null;
    if (created.error.name === "rate_limit_exceeded") {
      await sleep(2000);
      continue;
    }

    await sleep(REQUEST_GAP_MS);
    const added = await resend.contacts.segments.add({ email, segmentId });
    if (!added.error) return null;
    if (added.error.name === "rate_limit_exceeded") {
      await sleep(2000);
      continue;
    }
    return `${created.error.message}; ${added.error.message}`;
  }
  return "rate limited too many times";
}

async function main() {
  const mongoUri = process.env.MONGODB_URI?.trim();
  const apiKey = process.env.RESEND_API_KEY;
  const segmentId = process.env.RESEND_SEGMENT_ID;
  if (!mongoUri) throw new Error("MONGODB_URI is not set");
  if (!dryRun && (!apiKey || !segmentId)) {
    throw new Error("RESEND_API_KEY and RESEND_SEGMENT_ID must be set");
  }

  const fromFile = filePath ? readEmails(filePath) : { valid: [], invalid: [] };
  if (filePath) {
    console.log(
      `${filePath}: ${fromFile.valid.length} valid unique email(s), ${fromFile.invalid.length} invalid`
    );
    for (const item of fromFile.invalid) console.log(`  invalid: ${JSON.stringify(item)}`);
  }

  await mongoose.connect(mongoUri);

  // Older waitlist rows were stored before emails were lowercased.
  const existing = new Set(
    (await Waitlist.find({}, { email: 1 }).lean<{ email: string }[]>())
      .map((doc) => normalizeEmail(doc.email))
      .filter((email): email is string => email !== null)
  );
  const newForMongo = fromFile.valid.filter((email) => !existing.has(email));
  const allEmails = [...new Set([...existing, ...fromFile.valid])];

  console.log(`Mongo waitlist: ${existing.size} existing, ${newForMongo.length} to add`);
  console.log(`Resend: ${allEmails.length} email(s) to sync`);

  if (dryRun) {
    console.log("Dry run, nothing written.");
    await mongoose.disconnect();
    return;
  }

  if (newForMongo.length > 0) {
    await Waitlist.insertMany(
      newForMongo.map((email) => ({ email })),
      { ordered: false }
    ).catch((error) => console.warn("Some Mongo inserts failed:", error.message));
  }

  const resend = new Resend(apiKey);
  const failures: { email: string; error: string }[] = [];
  for (const [i, email] of allEmails.entries()) {
    const error = await addToResend(resend, segmentId!, email);
    if (error) failures.push({ email, error });
    if ((i + 1) % 25 === 0) console.log(`  ${i + 1}/${allEmails.length}`);
    await sleep(REQUEST_GAP_MS);
  }

  console.log(
    `Done. ${allEmails.length - failures.length} synced to Resend, ${failures.length} failed.`
  );
  for (const failure of failures) console.log(`  failed: ${failure.email} (${failure.error})`);

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
