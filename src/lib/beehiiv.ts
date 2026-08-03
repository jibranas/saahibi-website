const BEEHIIV_API_BASE = "https://api.beehiiv.com/v2";

type BeehiivSubscriptionResult =
  | { ok: true; status: number; data: unknown }
  | { ok: false; status: number; error: string };

export async function createBeehiivSubscription(
  email: string
): Promise<BeehiivSubscriptionResult> {
  const apiKey = process.env.BEEHIIV_API_KEY;
  const publicationId = process.env.BEEHIIV_PUBLICATION_ID;

  if (!apiKey || !publicationId) {
    return {
      ok: false,
      status: 500,
      error: "Beehiiv is not configured",
    };
  }

  const response = await fetch(
    `${BEEHIIV_API_BASE}/publications/${publicationId}/subscriptions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        reactivate_existing: false,
        send_welcome_email: true,
        utm_source: "saahibi-website",
        utm_medium: "waitlist",
        referring_site: "saahibi.com",
      }),
    }
  );

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      payload?.errors?.[0]?.message ||
      payload?.statusText ||
      "Beehiiv subscription failed";

    return {
      ok: false,
      status: response.status,
      error: message,
    };
  }

  return {
    ok: true,
    status: response.status,
    data: payload?.data ?? payload,
  };
}
