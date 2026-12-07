import { render } from "@react-email/render";
import { getPostBySlug } from "@/lib/blog";
import { buildPostEmail } from "@/lib/postEmail";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return new Response("Post not found", { status: 404 });

  const html = await render(await buildPostEmail(post));
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
