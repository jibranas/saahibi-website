import type mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { Capture, type CaptureDoc } from "@/lib/models/capture";

const LOCK_STALE_MS = 6 * 60 * 1000;

export type CaptureId = mongoose.Types.ObjectId | string;

export async function db() {
  await connectToDatabase();
}

/** The bundle still accepting captures. A bundle is closed by /done while it drafts. */
export function openBundle(chatId: number) {
  return Capture.findOne({ chatId, draftStatus: "collecting", closed: false });
}

/** A closed bundle whose drafting failed, so /done can retry it. */
export function failedBundle(chatId: number) {
  return Capture.findOne({ chatId, draftStatus: "collecting", closed: true, archived: false }).sort({
    createdAt: -1,
  });
}

/** Returns the open bundle, creating one if needed. Safe against concurrent updates. */
export async function getOrCreateBundle(chatId: number) {
  const existing = await openBundle(chatId);
  if (existing) return existing;
  try {
    return await Capture.create({ chatId });
  } catch {
    const created = await openBundle(chatId);
    if (!created) throw new Error("Could not open a capture bundle");
    return created;
  }
}

/** The draft that chat replies and buttons act on: the newest one not archived. */
export function activeDraft(chatId: number) {
  return Capture.findOne({
    chatId,
    draftStatus: "drafted",
    archived: false,
    emailStatus: { $ne: "sent" },
  }).sort({ createdAt: -1 });
}

export function loadCapture(id: CaptureId, withCover = false) {
  const query = Capture.findById(id);
  return withCover ? query.select("+coverJpg") : query;
}

/**
 * Atomically claims a capture for a job. `extra` adds conditions and `set`
 * applies status changes in the same update. Returns null if it's already busy
 * or the conditions don't hold.
 */
export function claim(
  id: CaptureId,
  job: string,
  extra: Record<string, unknown> = {},
  set: Partial<CaptureDoc> = {}
) {
  return Capture.findOneAndUpdate(
    {
      _id: id,
      $and: [
        { $or: [{ busy: null }, { busyAt: { $lt: new Date(Date.now() - LOCK_STALE_MS) } }] },
        extra,
      ],
    },
    { $set: { busy: job, busyAt: new Date(), ...set } },
    { new: true }
  );
}

export function release(id: CaptureId, set: Partial<CaptureDoc> = {}) {
  return Capture.updateOne({ _id: id }, { $set: { busy: null, busyAt: null, ...set } });
}
