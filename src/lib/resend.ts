import { createElement, type ReactElement } from "react";
import { Resend } from "resend";
import WelcomeEmail from "@/emails/Welcome";

type Result<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

let client: Resend | null = null;

function getClient() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  client ??= new Resend(apiKey);
  return client;
}

function getConfig() {
  return {
    from: process.env.RESEND_FROM,
    segmentId: process.env.RESEND_SEGMENT_ID,
    replyTo: process.env.RESEND_REPLY_TO || undefined,
  };
}

export function isResendConfigured() {
  const { from, segmentId } = getConfig();
  return Boolean(getClient() && from && segmentId);
}

export async function addContact(email: string): Promise<Result> {
  const resend = getClient();
  const { segmentId } = getConfig();
  if (!resend || !segmentId) {
    return { ok: false, error: "Resend is not configured" };
  }

  const created = await resend.contacts.create({
    email,
    segments: [{ id: segmentId }],
  });
  if (!created.error) return { ok: true, data: undefined };

  // The contact may already exist globally; make sure it's in the segment.
  const added = await resend.contacts.segments.add({ email, segmentId });
  if (added.error) {
    return {
      ok: false,
      error: `${created.error.message}; ${added.error.message}`,
    };
  }
  return { ok: true, data: undefined };
}

export async function sendEmail({
  to,
  subject,
  react,
}: {
  to: string;
  subject: string;
  react: ReactElement;
}): Promise<Result<{ id: string }>> {
  const resend = getClient();
  const { from, replyTo } = getConfig();
  if (!resend || !from) {
    return { ok: false, error: "Resend is not configured" };
  }

  const { data, error } = await resend.emails.send({
    from,
    to,
    subject,
    react,
    replyTo,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Send failed" };
  }
  return { ok: true, data: { id: data.id } };
}

export function sendWelcomeEmail(email: string) {
  return sendEmail({
    to: email,
    subject: "Welcome to Saahibi",
    react: createElement(WelcomeEmail),
  });
}

export async function createAndSendBroadcast({
  name,
  subject,
  previewText,
  react,
}: {
  name: string;
  subject: string;
  previewText?: string;
  react: ReactElement;
}): Promise<Result<{ id: string }>> {
  const resend = getClient();
  const { from, segmentId, replyTo } = getConfig();
  if (!resend || !from || !segmentId) {
    return { ok: false, error: "Resend is not configured" };
  }

  const { data, error } = await resend.broadcasts.create({
    name,
    subject,
    previewText,
    from,
    replyTo,
    segmentId,
    react,
    send: true,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Broadcast failed" };
  }
  return { ok: true, data: { id: data.id } };
}

/** Creates the broadcast without sending it, so its id can be stored first. */
export async function createBroadcast({
  name,
  subject,
  previewText,
  react,
}: {
  name: string;
  subject: string;
  previewText?: string;
  react: ReactElement;
}): Promise<Result<{ id: string }>> {
  const resend = getClient();
  const { from, segmentId, replyTo } = getConfig();
  if (!resend || !from || !segmentId) {
    return { ok: false, error: "Resend is not configured" };
  }

  const { data, error } = await resend.broadcasts.create({
    name,
    subject,
    previewText,
    from,
    replyTo,
    segmentId,
    react,
  });
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Broadcast create failed" };
  }
  return { ok: true, data: { id: data.id } };
}

export async function sendBroadcast(id: string): Promise<Result<{ id: string }>> {
  const resend = getClient();
  if (!resend) return { ok: false, error: "Resend is not configured" };

  const { data, error } = await resend.broadcasts.send(id);
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Broadcast send failed" };
  }
  return { ok: true, data: { id: data.id } };
}

export async function getBroadcastStatus(
  id: string
): Promise<Result<"draft" | "queued" | "sent">> {
  const resend = getClient();
  if (!resend) return { ok: false, error: "Resend is not configured" };

  const { data, error } = await resend.broadcasts.get(id);
  if (error || !data) {
    return { ok: false, error: error?.message ?? "Broadcast lookup failed" };
  }
  return { ok: true, data: data.status };
}

export async function countSubscribers(): Promise<Result<number>> {
  const resend = getClient();
  const { segmentId } = getConfig();
  if (!resend || !segmentId) {
    return { ok: false, error: "Resend is not configured" };
  }

  let count = 0;
  let after: string | undefined;
  for (;;) {
    const { data, error } = await resend.contacts.list({
      segmentId,
      limit: 100,
      ...(after ? { after } : {}),
    });
    if (error || !data) {
      return { ok: false, error: error?.message ?? "List failed" };
    }
    count += data.data.filter((contact) => !contact.unsubscribed).length;
    if (!data.has_more || data.data.length === 0) break;
    after = data.data[data.data.length - 1].id;
  }
  return { ok: true, data: count };
}
