import fs from "fs";
import path from "path";

// Load .env.local without extra dependencies
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const token = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
const localWebhookUrl =
  process.env.LOCAL_WEBHOOK_URL || "http://localhost:3000/api/telegram/webhook";

if (!token) {
  console.error("TELEGRAM_BOT_TOKEN is not set in .env.local");
  process.exit(1);
}

let offset = 0;

async function clearWebhookFirst() {
  try {
    await fetch(`https://api.telegram.org/bot${token}/deleteWebhook`, {
      method: "POST",
    });
  } catch {
    // ignore
  }
}

async function pollLoop() {
  await clearWebhookFirst();
  console.log("GAMERU Telegram Admin Bot local polling started ->", localWebhookUrl);

  while (true) {
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${token}/getUpdates?timeout=25&offset=${offset}`
      );
      const data = await res.json();
      if (data.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          offset = Math.max(offset, update.update_id + 1);
          try {
            await fetch(localWebhookUrl, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-gameru-local-poll": "1",
              },
              body: JSON.stringify(update),
            });
          } catch (err) {
            console.error("Forward to local webhook failed:", err.message);
          }
        }
      }
    } catch (err) {
      console.error("Polling error:", err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

pollLoop();
