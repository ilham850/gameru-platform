import { NextResponse } from "next/server";
import {
  getAllowedAdminIds,
  getTelegramBotToken,
  handleTelegramUpdate,
  type TelegramUpdate,
} from "@/lib/telegramAdminBot";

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
      return NextResponse.json(
        { ok: false, error: "Invalid webhook secret" },
        { status: 403 }
      );
    }

    const update = (await request.json()) as TelegramUpdate;
    if (!update || typeof update.update_id !== "number") {
      return NextResponse.json(
        { ok: false, error: "Invalid Telegram update payload" },
        { status: 400 }
      );
    }

    const result = await handleTelegramUpdate(update);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Webhook processing failed",
      },
      { status: 500 }
    );
  }
}
