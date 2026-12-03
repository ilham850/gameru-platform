import { NextResponse } from "next/server";
import { getCloudDbProvider, isSupabaseConfigured } from "@/lib/persistentDb";
import {
  broadcastToAdmins,
  configureTelegramWebhook,
  getAllowedAdminIds,
  getTelegramBotDiagnostics,
  getTelegramBotToken,
} from "@/lib/telegramAdminBot";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function resolveDeploymentOrigin(request: Request): string {
  const prodUrl = (process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "").trim();
  if (prodUrl) {
    return prodUrl.startsWith("http") ? prodUrl : `https://${prodUrl}`;
  }
  const vercelUrl = (process.env.VERCEL_URL ?? "").trim();
  if (vercelUrl) {
    return vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`;
  }
  return new URL(request.url).origin;
}

async function handleSetup(request: Request) {
  const url = new URL(request.url);
  const action = (url.searchParams.get("action") ?? "status").toLowerCase();
  const token = getTelegramBotToken();
  const admins = getAllowedAdminIds();
  const secret = (process.env.TELEGRAM_WEBHOOK_SECRET ?? "").trim();
  const origin = resolveDeploymentOrigin(request);
  const webhookUrl = `${origin.replace(/\/+$/, "")}/api/telegram-webhook`;

  if (!token) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "TELEGRAM_BOT_TOKEN не задан в переменных окружения Vercel (Settings -> Environment Variables).",
        adminsConfigured: admins.length,
        detectedWebhookUrl: webhookUrl,
      },
      { status: 500 }
    );
  }

  if (action === "set") {
    const { setRes, cmdRes } = await configureTelegramWebhook(
      webhookUrl,
      secret || undefined
    );
    return NextResponse.json({
      ok: Boolean(setRes.ok),
      action: "set",
      webhookUrl,
      secretUsed: Boolean(secret),
      adminsConfigured: admins.length,
      setWebhook: setRes,
      setMyCommands: cmdRes,
    });
  }

  if (action === "test") {
    const delivery = await broadcastToAdmins(
      [
        "✅ <b>GAMERU — Тест Telegram Admin Bot</b>",
        "━━━━━━━━━━━━━━━━━━",
        `🌐 <b>Домен:</b> <code>${origin}</code>`,
        `📡 <b>Webhook:</b> <code>${webhookUrl}</code>`,
        "Уведомления о регистрациях, депозитах и выводах работают корректно.",
      ].join("\n")
    );
    return NextResponse.json({
      ok: delivery.sent > 0,
      action: "test",
      adminsConfigured: admins.length,
      delivery,
    });
  }

  const diagnostics = await getTelegramBotDiagnostics();
  return NextResponse.json({
    ok: Boolean(diagnostics.me.ok),
    action: "status",
    botConfigured: true,
    adminsConfigured: admins.length,
    webhookSecretConfigured: Boolean(secret),
    cloudDbProvider: getCloudDbProvider(),
    supabaseConfigured: isSupabaseConfigured(),
    detectedWebhookUrl: webhookUrl,
    bot: diagnostics.me.result ?? null,
    webhook: diagnostics.webhook.result ?? null,
    hint:
      "Для регистрации вебхука откройте ?action=set, для тестового сообщения — ?action=test",
  });
}

export async function GET(request: Request) {
  return handleSetup(request);
}

export async function POST(request: Request) {
  return handleSetup(request);
}
