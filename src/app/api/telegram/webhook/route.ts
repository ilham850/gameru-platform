import { NextResponse } from "next/server";
import {
  flushAdminStoreToCloud,
  hydrateAdminStoreFromCloud,
} from "@/lib/adminStore";
import { getCloudDbProvider, isSupabaseConfigured } from "@/lib/persistentDb";
import {
  getAllowedAdminIds,
  getTelegramBotToken,
  handleTelegramUpdate,
  isAuthorizedAdmin,
  type TelegramUpdate,
} from "@/lib/telegramAdminBot";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    ok: true,
    mode: "webhook",
    botConfigured: Boolean(getTelegramBotToken()),
    adminsConfigured: getAllowedAdminIds().length,
    webhookSecretConfigured: Boolean((process.env.TELEGRAM_WEBHOOK_SECRET ?? "").trim()),
    cloudDbProvider: getCloudDbProvider(),
    supabaseConfigured: isSupabaseConfigured(),
    vercelEnv: process.env.VERCEL_ENV ?? "local",
  });
}

export async function POST(request: Request) {
  try {
    const expectedSecret = (process.env.TELEGRAM_WEBHOOK_SECRET ?? "").trim();
    const headerSecret = request.headers.get("x-telegram-bot-api-secret-token") ?? "";

    if (expectedSecret && headerSecret !== expectedSecret) {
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
      return NextResponse.json({ ok: true, ignored: true });
    }

    const fromId = update.message?.from?.id ?? update.callback_query?.from?.id;
    const chatId =
      update.message?.chat?.id ?? update.callback_query?.message?.chat?.id;

    // Strict owner/admin security check on both from.id and chat.id
    if (!isAuthorizedAdmin(fromId) && !isAuthorizedAdmin(chatId)) {
      console.warn(
        `[GAMERU Webhook] Blocked unauthorized access from=${fromId ?? "unknown"} chat=${chatId ?? "unknown"}`
      );
      return NextResponse.json({ ok: true, authorized: false });
    }

    // 1. Hydrate latest admin store & users from Supabase before handling command/callback
    await hydrateAdminStoreFromCloud();

    // 2. Process Telegram admin command / inline button callback
    const result = await handleTelegramUpdate(update);

    // 3. Flush updated admin store + apply any balance/point/FS mutations directly to Supabase user accounts
    await flushAdminStoreToCloud(true);

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook processing failed";
    console.error("[GAMERU Webhook] Unhandled error:", message, err);
    // Always return 200 OK to Telegram so it does not stall the webhook queue with retries
    return NextResponse.json({ ok: false, error: message }, { status: 200 });
  }
}
