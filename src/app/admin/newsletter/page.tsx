import { formatPostDate, getAllPosts } from "@/lib/blog";
import { connectToDatabase } from "@/lib/mongodb";
import { NewsletterSend } from "@/lib/models/newsletterSend";
import { countSubscribers, isResendConfigured } from "@/lib/resend";
import NewsletterDashboard, { type AdminPost } from "./NewsletterDashboard";

export const dynamic = "force-dynamic";

type SendRecord = { slug: string; status: string; sentAt: Date };

async function getSendRecords(): Promise<Map<string, SendRecord>> {
  try {
    await connectToDatabase();
    const records = await NewsletterSend.find().lean<SendRecord[]>();
    return new Map(records.map((record) => [record.slug, record]));
  } catch {
    return new Map();
  }
}

export default async function AdminNewsletterPage() {
  const [sends, subscribers] = await Promise.all([
    getSendRecords(),
    countSubscribers(),
  ]);

  const posts: AdminPost[] = getAllPosts().map((post) => {
    const send = sends.get(post.slug);
    return {
      slug: post.slug,
      title: post.title,
      date: formatPostDate(post.date),
      draft: post.draft,
      sendStatus: (send?.status as AdminPost["sendStatus"]) ?? null,
      sentAt: send ? formatPostDate(new Date(send.sentAt).toISOString()) : null,
    };
  });

  return (
    <NewsletterDashboard
      posts={posts}
      subscriberCount={subscribers.ok ? subscribers.data : null}
      configError={
        isResendConfigured()
          ? subscribers.ok
            ? null
            : subscribers.error
          : "Resend is not configured. Set RESEND_API_KEY, RESEND_FROM and RESEND_SEGMENT_ID."
      }
      testEmail={process.env.NEWSLETTER_TEST_EMAIL ?? null}
    />
  );
}
