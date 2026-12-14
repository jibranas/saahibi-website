import { db, loadCapture } from "@/lib/capture/store";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await db();
  const capture = await loadCapture(id, true);
  if (!capture?.coverJpg) return new Response("No cover yet", { status: 404 });

  return new Response(new Uint8Array(capture.coverJpg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store" },
  });
}
