import { NextResponse } from "next/server";
import {
  getAllowedAdminIds,
  getTelegramBotToken,
  handleTelegramUpdate,
  type TelegramUpdate,
} from "@/lib/telegramAdminBot";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    ok: true,
    botConfigured: Boolean(getTelegramBotToken()),
    adminsConfigured: getAllowedAdminIds().length,
    webhookSecretConfigured: Boolean((process.env.TELEGRAM_WEBHOOK_SECRET ?? "").trim()),
    vercelEnv: process.env.VERCEL_ENV ?? "local",
  });
}

export async function POST(request: Request) {
  try {
    const expectedSecret = (process.env.TELEGRAM_WEBHOOK_SECRET ?? "").trim();
    const headerSecret = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
    const isLocalPoll = request.headers.get("x-gameru-local-poll") === "1";

    if (expectedSecret && !isLocalPoll && headerSecret !== expectedSecret) {
      console.warn(
        "[GAMERU Webhook] Invalid x-telegram-bot-api-secret-token header. Re-run /api/telegram/setup?action=set to sync webhook secret."
      );
      return NextResponse.json(
        { ok: false, error: "Invalid webhook secret" },
        { status: 403 }
      );
    }

    const update = (await request.json()) as TelegramUpdate;
    if (!update || typeof update.update_id !== "number") {
      console.warn("[GAMERU Webhook] Ignored non-update payload");
      return NextResponse.json({ ok: true, ignored: true });
    }

    const fromId = update.message?.from?.id ?? update.callback_query?.from?.id;
    const summary = update.message?.text
      ? `msg="${update.message.text.slice(0, 60)}"`
      : update.callback_query?.data
      ? `cb="${update.callback_query.data}"`
      : "other";
    console.log(
      `[GAMERU Webhook] update_id=${update.update_id} from=${fromId ?? "unknown"} ${summary}`
    );

    const result = await handleTelegramUpdate(update);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook processing failed";
    console.error("[GAMERU Webhook] Unhandled error:", message, err);
    // Always return 200 OK to Telegram so it does not stall the webhook queue with retries
    return NextResponse.json({ ok: false, error: message }, { status: 200 });
  }
}
