import { render } from "@react-email/render";
import { renderNewsletter } from "@/lib/capture/newsletter";
import { db, loadCapture } from "@/lib/capture/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await db();
  const capture = await loadCapture(id);
  if (!capture?.draft) return new Response("Draft not found", { status: 404 });

  // The cover may not be deployed yet, so serve it from the draft.
  const token = new URL(req.url).searchParams.get("t");
  const coverUrl = `/api/admin/drafts/${id}/cover${token ? `?t=${encodeURIComponent(token)}` : ""}`;
  const { react } = await renderNewsletter(capture, coverUrl);
  const html = await render(react);
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
