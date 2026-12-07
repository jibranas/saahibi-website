import { NextResponse } from "next/server";
import { getPostBySlug } from "@/lib/blog";
import { connectToDatabase } from "@/lib/mongodb";
import { NewsletterSend } from "@/lib/models/newsletterSend";
import { buildPostEmail, postEmailSubject } from "@/lib/postEmail";
import { createAndSendBroadcast, sendEmail } from "@/lib/resend";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const slug = typeof body?.slug === "string" ? body.slug : "";
  const mode = body?.mode === "all" ? "all" : "test";

  const post = getPostBySlug(slug);
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  if (post.draft) {
    return NextResponse.json(
      { error: "Drafts can't be emailed. Set draft: false first." },
      { status: 400 }
    );
  }

  const subject = postEmailSubject(post);
  const email = await buildPostEmail(post);

  if (mode === "test") {
    const to = process.env.NEWSLETTER_TEST_EMAIL;
    if (!to) {
      return NextResponse.json(
        { error: "NEWSLETTER_TEST_EMAIL is not set" },
        { status: 500 }
      );
    }
    const result = await sendEmail({ to, subject: `[TEST] ${subject}`, react: email });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }
    return NextResponse.json({ message: `Test sent to ${to}` });
  }

  await connectToDatabase();

  // Claim the slug first so a double click can't send the same post twice.
  try {
    await NewsletterSend.create({ slug, status: "sending" });
  } catch {
    return NextResponse.json(
      { error: "This post has already been sent (or is sending)." },
      { status: 409 }
    );
  }

  const result = await createAndSendBroadcast({
    name: `Blog: ${post.title}`,
    subject,
    previewText: post.description || undefined,
    react: email,
  });

  if (!result.ok) {
    await NewsletterSend.deleteOne({ slug });
    return NextResponse.json({ error: result.error }, { status: 502 });
  }

  await NewsletterSend.updateOne(
    { slug },
    { status: "sent", broadcastId: result.data.id, sentAt: new Date() }
  );

  return NextResponse.json({
    message: "Broadcast sent to all subscribers",
    broadcastId: result.data.id,
  });
}
