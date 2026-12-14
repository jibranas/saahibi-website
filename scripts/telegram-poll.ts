/**
 * Local development bridge: long-polls Telegram and forwards each update to
 * the local webhook, so the bot works without a public URL.
 *
 * Usage (with `npm run dev` running):
 *   npm run telegram:webhook -- --delete   once, since polling and webhooks are exclusive
 *   npm run telegram:poll
 */
export {};

const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const target = process.env.TELEGRAM_LOCAL_WEBHOOK || "http://localhost:4008/api/telegram";
if (!token || !secret) {
  console.error("TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET must be set.");
  process.exit(1);
}

async function main() {
  let offset = 0;
  console.log(`[telegram] polling, forwarding to ${target}`);
  for (;;) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offset, timeout: 50, allowed_updates: ["message", "callback_query"] }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.description);
      for (const update of data.result as { update_id: number }[]) {
        offset = update.update_id + 1;
        const forwarded = await fetch(target, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": secret! },
          body: JSON.stringify(update),
        });
        console.log(`[telegram] update ${update.update_id} -> ${forwarded.status}`);
      }
    } catch (error) {
      console.error("[telegram]", error instanceof Error ? error.message : error);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

main();
