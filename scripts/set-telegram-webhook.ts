/**
 * Point the Telegram bot at this site's webhook and register its commands.
 *
 * Usage:
 *   npm run telegram:webhook                 uses NEXT_PUBLIC_SITE_URL
 *   npm run telegram:webhook -- <base-url>   e.g. a Vercel preview URL
 *   npm run telegram:webhook -- --delete     remove the webhook (needed for telegram:poll)
 */
export {};

const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
if (!token || !secret) {
  console.error("TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET must be set.");
  process.exit(1);
}

async function call(method: string, body: object) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`${method} failed: ${data.description}`);
  return data.result;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--delete")) {
    await call("deleteWebhook", {});
    console.log("Webhook removed.");
    return;
  }

  const base = (args[0] || process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  if (!base.startsWith("https://")) {
    console.error("Webhook URL must be https. Pass a base URL or set NEXT_PUBLIC_SITE_URL.");
    process.exit(1);
  }

  await call("setWebhook", {
    url: `${base}/api/telegram`,
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    max_connections: 1,
  });
  await call("setMyCommands", {
    commands: [
      { command: "done", description: "Close the capture and write the draft" },
      { command: "intent", description: "How to write it, e.g. newsletter, reflective tone" },
      { command: "status", description: "Where the current draft stands" },
      { command: "cover", description: "Make a new cover image" },
      { command: "new", description: "Start a fresh capture" },
      { command: "cancel", description: "Discard the capture or archive the draft" },
      { command: "help", description: "How this bot works" },
    ],
  });
  console.log(`Webhook set to ${base}/api/telegram`);
  console.log(await call("getWebhookInfo", {}));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
