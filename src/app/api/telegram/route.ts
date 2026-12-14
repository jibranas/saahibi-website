import { timingSafeEqual } from "node:crypto";
import { after, NextResponse } from "next/server";
import { handleUpdate } from "@/lib/capture/bot";
import { db } from "@/lib/capture/store";
import { TelegramUpdate as SeenUpdate } from "@/lib/models/telegramUpdate";
import type { TelegramUpdate } from "@/lib/telegram";

export const dynamic = "force-dynamic";
// Drafting, cover generation and the deploy wait run after the response.
export const maxDuration = 300;

function validSecret(header: string | null) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!expected || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!validSecret(req.headers.get("x-telegram-bot-api-secret-token"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const update = (await req.json().catch(() => null)) as TelegramUpdate | null;
  if (!update?.update_id) return NextResponse.json({ ok: true });

  await db();
  try {
    await SeenUpdate.create({ updateId: update.update_id });
  } catch {
    // Telegram redelivered an update we already handled.
    return NextResponse.json({ ok: true });
  }

  try {
    await handleUpdate(update, (job) => after(job));
  } catch (error) {
    console.error("[telegram] update failed:", error);
  }
  // Always 200 so Telegram doesn't redeliver; failures are reported in chat.
  return NextResponse.json({ ok: true });
}
