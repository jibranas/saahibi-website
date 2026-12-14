import { after, NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, isValidAdminToken } from "@/lib/adminAuth";
import { runApprove } from "@/lib/capture/jobs";
import { canApprove } from "@/lib/capture/rules";
import { db, loadCapture } from "@/lib/capture/store";
import { sendMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";
// The commit and the deploy wait run after the response, like the Telegram button.
export const maxDuration = 300;

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  // Signed draft links can view a draft, but only a logged-in admin can publish it.
  if (!(await isValidAdminToken(req.cookies.get(ADMIN_COOKIE)?.value))) {
    return NextResponse.json({ error: "Log in to publish." }, { status: 401 });
  }

  const { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }
  const body = (await req.json().catch(() => null)) as { hash?: unknown } | null;
  const hash = typeof body?.hash === "string" ? body.hash : null;

  await db();
  const capture = await loadCapture(id);
  if (!capture?.draft) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }
  if (!hash || hash !== capture.contentHash) {
    return NextResponse.json(
      { error: "The draft changed since this page loaded. Reload and check it before publishing." },
      { status: 409 }
    );
  }
  if (capture.busy) {
    return NextResponse.json({ error: `Busy with ${capture.busy}. Try again in a moment.` }, { status: 409 });
  }
  if (!canApprove(capture)) {
    return NextResponse.json({ error: "Nothing to publish for this draft." }, { status: 409 });
  }

  const chatId = capture.chatId;
  after(async () => {
    await sendMessage(chatId, `Publishing "${capture.draft!.title}" from the website…`).catch(() => undefined);
    await runApprove(id, hash);
  });

  return NextResponse.json(
    {
      message: "Publishing started. Telegram will show the progress, the live link and the test email.",
    },
    { status: 202 }
  );
}
