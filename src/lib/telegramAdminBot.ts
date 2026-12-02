import {
  ADMIN_CURRENCIES,
  computePlatformStats,
  findUserByQuery,
  formatCurrencyAmount,
  formatRuDateTime,
  readAdminStore,
  writeAdminStore,
  type AdminCurrency,
  type AdminUserRecord,
} from "@/lib/adminStore";

const MENU_BTN_USERS = "👥 Пользователи (İstifadəçilər)";
const MENU_BTN_STATS = "📊 Статистика (Statistika)";
const MENU_BTN_BALANCE = "💳 Управление балансом (Balans idarə etmə)";
const MENU_BTN_BLOCK = "🚫 Блокировка (Blocklamaq)";

export function getTelegramBotToken(): string {
  return (
    process.env.TELEGRAM_BOT_TOKEN ??
    process.env.TG_BOT_TOKEN ??
    process.env.BOT_TOKEN ??
    ""
  ).trim();
}

export function getAllowedAdminIds(): string[] {
  const combined = [
    process.env.TELEGRAM_ADMIN_IDS ?? "",
    process.env.TELEGRAM_CHAT_ID ?? "",
    process.env.TELEGRAM_ADMIN_CHAT_ID ?? "",
    process.env.ADMIN_CHAT_ID ?? "",
  ]
    .join(",")
    .trim();
  if (!combined) return [];
  return Array.from(
    new Set(
      combined
        .split(/[,\s]+/)
        .map((id) => id.trim())
        .filter(Boolean)
    )
  );
}

export function isAuthorizedAdmin(userId: number | string | undefined): boolean {
  if (userId === undefined || userId === null) return false;
  const allowed = getAllowedAdminIds();
  if (allowed.length === 0) return false;
  return allowed.includes(String(userId));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function sanitizeUserFacingText(text: string): string {
  return text
    .replace(/\s*\(\s*\/[a-zA-Z0-9_-]+\s*\)/g, "")
    .replace(/\b\/[a-zA-Z0-9_-]+\b/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function normalizeAdminCurrency(raw?: string): AdminCurrency | null {
  if (!raw) return null;
  const clean = raw.trim().toUpperCase().replace(/[.,;:!?()]/g, "");
  if (
    clean === "USD" ||
    clean === "USDT" ||
    clean === "$" ||
    clean === "ДОЛЛАР" ||
    clean === "ДОЛЛАРОВ" ||
    clean === "DOLLAR"
  ) {
    return "USD";
  }
  if (
    clean === "RUB" ||
    clean === "RUR" ||
    clean === "₽" ||
    clean === "РУБ" ||
    clean === "РУБЛЬ" ||
    clean === "РУБЛЕЙ"
  ) {
    return "RUB";
  }
  if (clean === "AZN" || clean === "₼" || clean === "MANAT" || clean === "МАНАТ") {
    return "AZN";
  }
  return null;
}

export const MAIN_ADMIN_KEYBOARD = {
  keyboard: [
    [{ text: MENU_BTN_USERS }, { text: MENU_BTN_STATS }],
    [{ text: MENU_BTN_BALANCE }, { text: MENU_BTN_BLOCK }],
  ],
  resize_keyboard: true,
  persistent: true,
};

async function callTelegramApi<T = unknown>(
  method: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; result?: T; description?: string }> {
  const token = getTelegramBotToken();
  if (!token) {
    const msg = "TELEGRAM_BOT_TOKEN is not configured";
    console.warn(`[GAMERU Telegram] ${method}: ${msg}`);
    return { ok: false, description: msg };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    const data = (await res.json()) as {
      ok: boolean;
      result?: T;
      description?: string;
    };
    if (!data.ok) {
      console.error(
        `[GAMERU Telegram] ${method} failed (HTTP ${res.status}):`,
        data.description || "Unknown Telegram API error"
      );
    }
    return data;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    console.error(`[GAMERU Telegram] ${method} network error:`, msg);
    return {
      ok: false,
      description: msg,
    };
  }
}

export async function getTelegramBotDiagnostics() {
  const me = await callTelegramApi<{ id: number; username?: string; first_name?: string }>(
    "getMe",
    {}
  );
  const webhook = await callTelegramApi<{
    url?: string;
    has_custom_certificate?: boolean;
    pending_update_count?: number;
    last_error_message?: string;
    last_error_date?: number;
  }>("getWebhookInfo", {});
  return { me, webhook };
}

export async function configureTelegramWebhook(webhookUrl: string, secretToken?: string) {
  const setRes = await callTelegramApi("setWebhook", {
    url: webhookUrl,
    allowed_updates: ["message", "callback_query"],
    ...(secretToken ? { secret_token: secretToken } : {}),
  });
  const cmdRes = await callTelegramApi("setMyCommands", {
    commands: [
      { command: "start", description: "Открыть панель администратора" },
      { command: "artir", description: "Пополнить баланс: /artir <ID> <сумма> <валюта>" },
      { command: "cixart", description: "Списать баланс: /cixart <ID> <сумма> <валюта>" },
      { command: "sifirla", description: "Обнулить все балансы: /sifirla <ID>" },
      { command: "point", description: "Изменить point: /point <ID> +N|-N" },
    ],
  });
  return { setRes, cmdRes };
}

export async function sendTelegramMessage(
  chatId: string | number,
  text: string,
  replyMarkup?: Record<string, unknown>
) {
  return callTelegramApi("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export async function sendTelegramPhoto(
  chatId: string | number,
  photoDataUrl: string,
  filename: string,
  caption: string,
  replyMarkup?: Record<string, unknown>
): Promise<{ ok: boolean; description?: string }> {
  const token = getTelegramBotToken();
  if (!token) {
    return { ok: false, description: "TELEGRAM_BOT_TOKEN is not configured" };
  }

  const match = photoDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    return { ok: false, description: "Invalid image data URL" };
  }

  try {
    const mimeType = match[1];
    const base64Data = match[2];
    const bytes = Buffer.from(base64Data, "base64");
    const blob = new Blob([bytes], { type: mimeType });

    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("photo", blob, filename || "receipt.jpg");
    form.append("caption", caption.slice(0, 1024));
    form.append("parse_mode", "HTML");
    if (replyMarkup) {
      form.append("reply_markup", JSON.stringify(replyMarkup));
    }

    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: "POST",
      body: form,
    });
    const data = (await res.json()) as { ok: boolean; description?: string };
    return data;
  } catch (err) {
    return {
      ok: false,
      description: err instanceof Error ? err.message : "sendPhoto network error",
    };
  }
}

export async function editTelegramMessage(
  chatId: string | number,
  messageId: number,
  text: string,
  replyMarkup?: Record<string, unknown>
) {
  return callTelegramApi("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export async function editTelegramCaption(
  chatId: string | number,
  messageId: number,
  caption: string,
  replyMarkup?: Record<string, unknown>
) {
  return callTelegramApi("editMessageCaption", {
    chat_id: chatId,
    message_id: messageId,
    caption: caption.slice(0, 1024),
    parse_mode: "HTML",
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export async function answerTelegramCallback(
  callbackQueryId: string,
  text?: string,
  showAlert = false
) {
  return callTelegramApi("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    ...(text ? { text } : {}),
    show_alert: showAlert,
  });
}

export interface TelegramDeliveryResult {
  sent: number;
  failed: number;
  errors: string[];
}

export async function broadcastToAdmins(
  text: string,
  replyMarkup?: Record<string, unknown>
): Promise<TelegramDeliveryResult> {
  const admins = getAllowedAdminIds();
  if (admins.length === 0) {
    const msg = "TELEGRAM_ADMIN_IDS / TELEGRAM_CHAT_ID is not configured";
    console.warn(`[GAMERU Telegram] broadcastToAdmins: ${msg}`);
    return { sent: 0, failed: 1, errors: [msg] };
  }

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  await Promise.all(
    admins.map(async (adminId) => {
      const res = await sendTelegramMessage(adminId, text, replyMarkup);
      if (res.ok) {
        sent += 1;
      } else {
        failed += 1;
        errors.push(`chat ${adminId}: ${res.description || "unknown error"}`);
      }
    })
  );

  return { sent, failed, errors };
}

// ---------- LIVE ADMIN NOTIFICATIONS ----------

export async function sendRegistrationNotification(payload: {
  userId: string;
  username: string;
  email?: string;
  telegramId?: string;
  currency: AdminCurrency;
  createdAt: string;
}) {
  const lines = [
    "🆕 <b>Новая регистрация (Yeni qeydiyyat)</b>",
    "━━━━━━━━━━━━━━━━━━",
    `🆔 <b>ID:</b> <code>${escapeHtml(payload.userId)}</code>`,
    `👤 <b>Пользователь:</b> ${escapeHtml(payload.username)}`,
    payload.email ? `📧 <b>Email:</b> ${escapeHtml(payload.email)}` : null,
    payload.telegramId
      ? `📱 <b>Telegram ID:</b> <code>${escapeHtml(payload.telegramId)}</code>`
      : null,
    `💱 <b>Валюта профиля:</b> <b>${payload.currency}</b>`,
    `🕒 <b>Дата и время:</b> ${escapeHtml(payload.createdAt)}`,
  ].filter(Boolean);

  return broadcastToAdmins(lines.join("\n"), {
    inline_keyboard: [
      [
        {
          text: "👤 Открыть профиль",
          callback_data: `user_view:${payload.userId}`,
        },
      ],
    ],
  });
}

export async function sendDepositNotification(payload: {
  txId: string;
  userId: string;
  username: string;
  amount: number;
  currency: AdminCurrency;
  methodLabel: string;
  balanceAfter: number;
  status: string;
  createdAt: string;
  receiptDataUrl?: string;
  receiptFileName?: string;
}) {
  const lines = [
    "💰 <b>Новая заявка на депозит (Depozit)</b>",
    "━━━━━━━━━━━━━━━━━━",
    `🆔 <b>Заявка:</b> <code>${escapeHtml(payload.txId)}</code>`,
    `👤 <b>Игрок:</b> ${escapeHtml(payload.username)} (<code>${escapeHtml(payload.userId)}</code>)`,
    `💵 <b>Сумма депозита:</b> <b>+${formatCurrencyAmount(payload.amount, payload.currency)}</b>`,
    `🏦 <b>Способ:</b> ${escapeHtml(payload.methodLabel)}`,
    `⏳ <b>Статус:</b> ${escapeHtml(payload.status)}`,
    `💼 <b>Текущий баланс (${payload.currency}):</b> <b>${formatCurrencyAmount(payload.balanceAfter, payload.currency)}</b>`,
    `🕒 <b>Время:</b> ${escapeHtml(payload.createdAt)}`,
  ];

  const caption = lines.join("\n");
  const markup = {
    inline_keyboard: [
      [
        {
          text: "✅ Təsdiq et",
          callback_data: `dep_approve:${payload.txId}`,
        },
        {
          text: "❌ Ləğv et",
          callback_data: `dep_reject:${payload.txId}`,
        },
      ],
      [
        {
          text: "👤 Профиль игрока",
          callback_data: `user_view:${payload.userId}`,
        },
      ],
    ],
  };

  // Send real receipt photo via Telegram sendPhoto for card deposits (RUB / AZN)
  if (payload.receiptDataUrl && payload.currency !== "USD") {
    const admins = getAllowedAdminIds();
    if (admins.length === 0) {
      const msg = "TELEGRAM_ADMIN_IDS / TELEGRAM_CHAT_ID is not configured";
      console.warn(`[GAMERU Telegram] sendDepositNotification: ${msg}`);
      return { sent: 0, failed: 1, errors: [msg] };
    }
    let sent = 0;
    let failed = 0;
    const errors: string[] = [];
    await Promise.all(
      admins.map(async (adminId) => {
        const photoRes = await sendTelegramPhoto(
          adminId,
          payload.receiptDataUrl!,
          payload.receiptFileName || `receipt_${payload.txId}.jpg`,
          caption,
          markup
        );
        if (photoRes.ok) {
          sent += 1;
        } else {
          console.warn(
            `[GAMERU Telegram] sendPhoto failed for ${adminId}, falling back to sendMessage:`,
            photoRes.description
          );
          const fallbackRes = await sendTelegramMessage(adminId, caption, markup);
          if (fallbackRes.ok) {
            sent += 1;
          } else {
            failed += 1;
            errors.push(`chat ${adminId}: ${fallbackRes.description || "unknown error"}`);
          }
        }
      })
    );
    return { sent, failed, errors };
  }

  return broadcastToAdmins(caption, markup);
}

export async function sendWithdrawNotification(payload: {
  txId: string;
  userId: string;
  username: string;
  amount: number;
  currency: AdminCurrency;
  methodLabel: string;
  destination: string;
  status: string;
  createdAt: string;
}) {
  const lines = [
    "💸 <b>Вывод средств (Çıxarış)</b>",
    "━━━━━━━━━━━━━━━━━━",
    `🆔 <b>Заявка:</b> <code>${escapeHtml(payload.txId)}</code>`,
    `👤 <b>Игрок:</b> ${escapeHtml(payload.username)} (<code>${escapeHtml(payload.userId)}</code>)`,
    `💵 <b>Сумма вывода:</b> <b>${formatCurrencyAmount(payload.amount, payload.currency)}</b>`,
    `🏦 <b>Метод:</b> ${escapeHtml(payload.methodLabel)}`,
    `💳 <b>Реквизиты:</b> <code>${escapeHtml(payload.destination)}</code>`,
    `⏳ <b>Статус:</b> ${escapeHtml(payload.status)}`,
    `🕒 <b>Время:</b> ${escapeHtml(payload.createdAt)}`,
  ];

  return broadcastToAdmins(lines.join("\n"), {
    inline_keyboard: [
      [
        {
          text: "✅ Təsdiq et",
          callback_data: `wd_approve:${payload.txId}`,
        },
        {
          text: "❌ Ləğv et",
          callback_data: `wd_reject:${payload.txId}`,
        },
      ],
      [
        {
          text: "👤 Профиль игрока",
          callback_data: `user_view:${payload.userId}`,
        },
      ],
    ],
  });
}

// ---------- UI CARD FORMATTERS ----------

function formatUserCard(user: AdminUserRecord): string {
  const statusLine = user.isBlocked
    ? `🚫 <b>Статус:</b> ЗАБЛОКИРОВАН${user.blockReason ? ` (${escapeHtml(user.blockReason)})` : ""}`
    : "✅ <b>Статус:</b> Активен";

  return [
    `👤 <b>Профиль пользователя</b>`,
    "━━━━━━━━━━━━━━━━━━",
    `📛 <b>Имя:</b> ${escapeHtml(user.username)}`,
    `🆔 <b>ID:</b> <code>${escapeHtml(user.id)}</code>`,
    `📧 <b>Gmail:</b> ${escapeHtml(user.email || "Не указан")}`,
    user.telegramId
      ? `📱 <b>Telegram ID:</b> <code>${escapeHtml(user.telegramId)}</code>`
      : null,
    `💱 <b>Основная валюта:</b> <b>${user.currency}</b>`,
    "",
    "💼 <b>Балансы по валютам:</b>",
    `  • RUB: <b>${formatCurrencyAmount(user.balances.RUB, "RUB")}</b>`,
    `  • AZN: <b>${formatCurrencyAmount(user.balances.AZN, "AZN")}</b>`,
    `  • USD: <b>${formatCurrencyAmount(user.balances.USD, "USD")}</b>`,
    `⭐ <b>Очки (Point):</b> <b>${(user.points ?? 0).toLocaleString("ru-RU")} / 1 200</b>`,
    "",
    statusLine,
    `🕒 <b>Регистрация:</b> ${escapeHtml(user.createdAt)}`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

function getUserCardInlineKeyboard(user: AdminUserRecord) {
  return {
    inline_keyboard: [
      [
        {
          text: "💳 Изменить баланс",
          callback_data: `bal_user:${user.id}`,
        },
        {
          text: "⭐ Изменить Point",
          callback_data: `pts_user:${user.id}`,
        },
      ],
      [
        user.isBlocked
          ? {
              text: "✅ Разблокировать",
              callback_data: `unblock_user:${user.id}`,
            }
          : {
              text: "🚫 Заблокировать",
              callback_data: `block_user:${user.id}`,
            },
      ],
      [
        {
          text: "⬅️ К списку пользователей",
          callback_data: "menu_users",
        },
      ],
    ],
  };
}

function formatStatsMessage(): string {
  const store = readAdminStore();
  const s = computePlatformStats(store);

  return [
    "📊 <b>Статистика платформы GAMERU (Statistika)</b>",
    "━━━━━━━━━━━━━━━━━━",
    `👥 <b>Всего пользователей:</b> ${s.totalUsers}`,
    `🆕 <b>Новых сегодня:</b> ${s.newToday}`,
    `🚫 <b>Заблокировано:</b> ${s.blockedUsers}`,
    `⏳ <b>Заявок на вывод в ожидании:</b> ${s.pendingWithdraws}`,
    "",
    "💰 <b>Депозиты по валютам:</b>",
    `  • RUB: <b>${formatCurrencyAmount(s.depositsByCurrency.RUB.total, "RUB")}</b> (${s.depositsByCurrency.RUB.count} шт.)`,
    `  • AZN: <b>${formatCurrencyAmount(s.depositsByCurrency.AZN.total, "AZN")}</b> (${s.depositsByCurrency.AZN.count} шт.)`,
    `  • USD: <b>${formatCurrencyAmount(s.depositsByCurrency.USD.total, "USD")}</b> (${s.depositsByCurrency.USD.count} шт.)`,
    "",
    "💸 <b>Выводы по валютам:</b>",
    `  • RUB: <b>${formatCurrencyAmount(s.withdrawsByCurrency.RUB.total, "RUB")}</b> (${s.withdrawsByCurrency.RUB.count} шт.)`,
    `  • AZN: <b>${formatCurrencyAmount(s.withdrawsByCurrency.AZN.total, "AZN")}</b> (${s.withdrawsByCurrency.AZN.count} шт.)`,
    `  • USD: <b>${formatCurrencyAmount(s.withdrawsByCurrency.USD.total, "USD")}</b> (${s.withdrawsByCurrency.USD.count} шт.)`,
  ].join("\n");
}

function buildUsersListPayload(
  actionPrefix: "user_view" | "bal_user" | "block_toggle",
  title: string
) {
  const store = readAdminStore();
  const list = store.users.slice(0, 12);

  const buttons = list.map((u) => {
    const statusIcon = u.isBlocked ? "🚫" : "✅";
    const cb =
      actionPrefix === "block_toggle"
        ? u.isBlocked
          ? `unblock_user:${u.id}`
          : `block_user:${u.id}`
        : `${actionPrefix}:${u.id}`;
    return [
      {
        text: `${statusIcon} ${u.username} (${u.id}) • ${u.currency}`,
        callback_data: cb,
      },
    ];
  });

  if (actionPrefix === "user_view") {
    buttons.push([
      { text: "🔍 Поиск пользователя (ID / имя / TG ID)", callback_data: "user_search" },
    ]);
  }

  return {
    text: `${title}\n\nВыберите игрока из списка (показано ${list.length} из ${store.users.length}):`,
    replyMarkup: { inline_keyboard: buttons },
  };
}

// ---------- INCOMING UPDATE PROCESSOR (WEBHOOK / POLLING) ----------

export interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    from?: { id: number; username?: string; first_name?: string };
    chat: { id: number };
    text?: string;
  };
  callback_query?: {
    id: string;
    from: { id: number; username?: string; first_name?: string };
    message?: {
      message_id: number;
      chat: { id: number };
      text?: string;
      caption?: string;
      photo?: unknown[];
    };
    data?: string;
  };
}

export async function handleTelegramUpdate(update: TelegramUpdate): Promise<{
  handled: boolean;
  reason?: string;
}> {
  const store = readAdminStore();

  // Idempotency guard for duplicate Telegram webhook retries
  if (store.processedUpdateIds.includes(update.update_id)) {
    return { handled: false, reason: "duplicate_update_id" };
  }
  store.processedUpdateIds.push(update.update_id);
  writeAdminStore(store);

  // 1. Callback Queries (Inline Buttons)
  if (update.callback_query) {
    const cq = update.callback_query;
    const fromId = cq.from.id;
    const chatId = cq.message?.chat.id ?? fromId;

    if (!isAuthorizedAdmin(fromId)) {
      await answerTelegramCallback(cq.id, "⛔ Доступ запрещён.", true);
      return { handled: false, reason: "unauthorized" };
    }

    const data = cq.data ?? "";
    const adminKey = String(fromId);

    if (data === "menu_users") {
      await answerTelegramCallback(cq.id);
      const { text, replyMarkup } = buildUsersListPayload(
        "user_view",
        "👥 <b>Пользователи (İstifadəçilər)</b>"
      );
      await sendTelegramMessage(chatId, text, replyMarkup);
      return { handled: true };
    }

    if (data === "user_search") {
      const fresh = readAdminStore();
      fresh.adminSessions[adminKey] = { step: "search_user", updatedAt: Date.now() };
      writeAdminStore(fresh);
      await answerTelegramCallback(cq.id);
      await sendTelegramMessage(
        chatId,
        "🔍 Введите <b>ID пользователя</b>, <b>username</b>, <b>email</b> или <b>Telegram ID</b> для поиска:"
      );
      return { handled: true };
    }

    if (data.startsWith("user_view:")) {
      const userId = data.slice("user_view:".length);
      const fresh = readAdminStore();
      const user = fresh.users.find((u) => u.id === userId);
      await answerTelegramCallback(cq.id);
      if (!user) {
        await sendTelegramMessage(chatId, "⚠️ Пользователь не найден.");
        return { handled: true };
      }
      await sendTelegramMessage(
        chatId,
        formatUserCard(user),
        getUserCardInlineKeyboard(user)
      );
      return { handled: true };
    }

    if (data.startsWith("bal_user:")) {
      const userId = data.slice("bal_user:".length);
      const fresh = readAdminStore();
      const user = fresh.users.find((u) => u.id === userId);
      await answerTelegramCallback(cq.id);
      if (!user) {
        await sendTelegramMessage(chatId, "⚠️ Пользователь не найден.");
        return { handled: true };
      }
      await sendTelegramMessage(
        chatId,
        `💳 <b>Управление балансом</b> — ${escapeHtml(user.username)} (<code>${escapeHtml(user.id)}</code>)\n\nВыберите валюту операции:`,
        {
          inline_keyboard: [
            ADMIN_CURRENCIES.map((cur) => ({
              text: `${cur} (${formatCurrencyAmount(user.balances[cur], cur)})`,
              callback_data: `bal_cur:${user.id}:${cur}`,
            })),
          ],
        }
      );
      return { handled: true };
    }

    if (data.startsWith("bal_cur:")) {
      const [, userId, rawCur] = data.split(":");
      const cur = rawCur as AdminCurrency;
      const fresh = readAdminStore();
      const user = fresh.users.find((u) => u.id === userId);
      await answerTelegramCallback(cq.id);
      if (!user || !ADMIN_CURRENCIES.includes(cur)) {
        await sendTelegramMessage(chatId, "⚠️ Ошибка выбора пользователя или валюты.");
        return { handled: true };
      }
      fresh.adminSessions[adminKey] = {
        step: "balance_amount",
        targetUserId: user.id,
        targetCurrency: cur,
        updatedAt: Date.now(),
      };
      writeAdminStore(fresh);
      await sendTelegramMessage(
        chatId,
        `💳 <b>Корректировка баланса (${cur})</b>\nИгрок: <b>${escapeHtml(user.username)}</b>\nТекущий баланс: <b>${formatCurrencyAmount(user.balances[cur], cur)}</b>\n\nОтправьте сумму со знаком и причину через пробел.\nПримеры:\n• <code>+500 VIP бонус</code>\n• <code>-250 Корректировка</code>`
      );
      return { handled: true };
    }

    if (data.startsWith("pts_user:")) {
      const userId = data.slice("pts_user:".length);
      const fresh = readAdminStore();
      const user = fresh.users.find((u) => u.id === userId);
      await answerTelegramCallback(cq.id);
      if (!user) {
        await sendTelegramMessage(chatId, "⚠️ Пользователь не найден.");
        return { handled: true };
      }
      fresh.adminSessions[adminKey] = {
        step: "points_amount",
        targetUserId: user.id,
        updatedAt: Date.now(),
      };
      writeAdminStore(fresh);
      await sendTelegramMessage(
        chatId,
        `⭐ <b>Изменение очков (Point)</b> — ${escapeHtml(user.username)} (<code>${escapeHtml(user.id)}</code>)\nТекущие очки: <b>${(user.points ?? 0).toLocaleString("ru-RU")} point</b>\n\nОтправьте изменение со знаком (тихое обновление без уведомления игроку):\n• <code>+1200</code> — начислить 1200 point\n• <code>-300</code> — списать 300 point`
      );
      return { handled: true };
    }

    if (data.startsWith("block_user:")) {
      const userId = data.slice("block_user:".length);
      const fresh = readAdminStore();
      const user = fresh.users.find((u) => u.id === userId);
      await answerTelegramCallback(cq.id);
      if (!user) {
        await sendTelegramMessage(chatId, "⚠️ Пользователь не найден.");
        return { handled: true };
      }
      fresh.adminSessions[adminKey] = {
        step: "block_reason",
        targetUserId: user.id,
        updatedAt: Date.now(),
      };
      writeAdminStore(fresh);
      await sendTelegramMessage(
        chatId,
        `🚫 Введите причину блокировки для игрока <b>${escapeHtml(user.username)}</b> (<code>${escapeHtml(user.id)}</code>):`
      );
      return { handled: true };
    }

    if (data.startsWith("unblock_user:")) {
      const userId = data.slice("unblock_user:".length);
      const fresh = readAdminStore();
      const user = fresh.users.find((u) => u.id === userId);
      if (!user) {
        await answerTelegramCallback(cq.id, "Пользователь не найден", true);
        return { handled: true };
      }
      user.isBlocked = false;
      user.blockReason = undefined;
      fresh.notices.push({
        id: `nt-${Date.now()}`,
        userId: user.id,
        username: user.username,
        title: "Аккаунт разблокирован",
        message: "Ограничения сняты администратором. Все функции платформы снова доступны.",
        status: "success",
        badgeText: "Активен",
        createdAt: formatRuDateTime(),
        consumed: false,
      });
      writeAdminStore(fresh);
      await answerTelegramCallback(cq.id, "✅ Пользователь разблокирован");
      await sendTelegramMessage(
        chatId,
        `✅ Игрок <b>${escapeHtml(user.username)}</b> (<code>${escapeHtml(user.id)}</code>) успешно разблокирован.`
      );
      return { handled: true };
    }

    // Deposit Approve / Reject ("Təsdiq et" / "Ləğv et")
    if (data.startsWith("dep_approve:") || data.startsWith("dep_reject:")) {
      const isApprove = data.startsWith("dep_approve:");
      const txId = data.split(":")[1];
      const fresh = readAdminStore();
      const tx = fresh.transactions.find((t) => t.id === txId && t.type === "deposit");

      if (!tx) {
        await answerTelegramCallback(cq.id, "Заявка на депозит не найдена", true);
        return { handled: true };
      }
      if (tx.status !== "В обработке") {
        await answerTelegramCallback(
          cq.id,
          `Заявка уже обработана (${tx.status})`,
          true
        );
        return { handled: true };
      }

      tx.status = isApprove ? "Одобрено" : "Отклонено";
      tx.updatedAt = formatRuDateTime();

      const user = fresh.users.find((u) => u.id === tx.userId);
      let nextBal = user ? user.balances[tx.currency] : 0;

      if (isApprove && user) {
        nextBal = Number((user.balances[tx.currency] + tx.amount).toFixed(2));
        user.balances[tx.currency] = nextBal;
        fresh.adjustments.push({
          id: `adj-dep-${Date.now()}`,
          userId: user.id,
          username: user.username,
          delta: tx.amount,
          currency: tx.currency,
          reason: "Депозит подтверждён администратором.",
          createdAt: formatRuDateTime(),
          consumed: false,
        });
      }

      fresh.txStatusUpdates.push({
        id: `txu-dep-${Date.now()}`,
        txId: tx.id,
        userId: tx.userId,
        status: isApprove ? "Подтверждено" : "Отменено",
        amount: tx.amount,
        currency: tx.currency,
        type: "deposit",
        consumed: false,
      });

      fresh.notices.push({
        id: `nt-dep-${Date.now()}`,
        userId: tx.userId,
        username: tx.username,
        title: isApprove
          ? `Депозит подтверждён • +${formatCurrencyAmount(tx.amount, tx.currency)}`
          : `Депозит отменён • ${formatCurrencyAmount(tx.amount, tx.currency)}`,
        message: isApprove
          ? "Təsdiq edildi — депозит подтверждён администратором и зачислен на ваш баланс."
          : "Ləğv edildi — заявка на депозит отклонена администратором.",
        status: isApprove ? "success" : "info",
        badgeText: isApprove ? "Təsdiq edildi" : "Ləğv edildi",
        createdAt: formatRuDateTime(),
        consumed: false,
      });

      writeAdminStore(fresh);

      await answerTelegramCallback(
        cq.id,
        isApprove ? "✅ Təsdiq edildi!" : "❌ Ləğv edildi!"
      );

      if (cq.message) {
        const updatedText = [
          isApprove
            ? "✅ <b>Təsdiq edildi — Депозит подтверждён</b>"
            : "❌ <b>Ləğv edildi — Депозит отменён</b>",
          "━━━━━━━━━━━━━━━━━━",
          `🆔 <b>Заявка:</b> <code>${escapeHtml(tx.id)}</code>`,
          `👤 <b>Игрок:</b> ${escapeHtml(tx.username)} (<code>${escapeHtml(tx.userId)}</code>)`,
          `💵 <b>Сумма:</b> <b>${isApprove ? "+" : ""}${formatCurrencyAmount(tx.amount, tx.currency)}</b>`,
          isApprove
            ? `💼 <b>Новый баланс (${tx.currency}):</b> <b>${formatCurrencyAmount(nextBal, tx.currency)}</b>`
            : null,
          `📌 <b>Статус:</b> ${isApprove ? "Təsdiq edildi" : "Ləğv edildi"} (${tx.updatedAt})`,
        ]
          .filter(Boolean)
          .join("\n");

        const isPhotoMsg = Boolean(cq.message.photo || cq.message.caption);
        if (isPhotoMsg) {
          await editTelegramCaption(chatId, cq.message.message_id, updatedText);
        } else {
          await editTelegramMessage(chatId, cq.message.message_id, updatedText);
        }
      }

      return { handled: true };
    }

    // Withdraw Approve / Reject ("Təsdiq et" / "Ləğv et")
    if (data.startsWith("wd_approve:") || data.startsWith("wd_reject:")) {
      const isApprove = data.startsWith("wd_approve:");
      const txId = data.split(":")[1];
      const fresh = readAdminStore();
      const tx = fresh.transactions.find((t) => t.id === txId && t.type === "withdraw");

      if (!tx) {
        await answerTelegramCallback(cq.id, "Заявка не найдена", true);
        return { handled: true };
      }
      if (tx.status !== "В обработке") {
        await answerTelegramCallback(
          cq.id,
          `Заявка уже обработана (${tx.status})`,
          true
        );
        return { handled: true };
      }

      tx.status = isApprove ? "Одобрено" : "Отклонено";
      tx.updatedAt = formatRuDateTime();

      const user = fresh.users.find((u) => u.id === tx.userId);
      if (!isApprove && user) {
        // Refund held withdrawal amount back to user's currency balance
        user.balances[tx.currency] = Number(
          (user.balances[tx.currency] + tx.amount).toFixed(2)
        );
        fresh.adjustments.push({
          id: `adj-refund-${Date.now()}`,
          userId: user.id,
          username: user.username,
          delta: tx.amount,
          currency: tx.currency,
          reason: "Возврат средств по отменённой заявке на вывод.",
          createdAt: formatRuDateTime(),
          consumed: false,
        });
      }

      fresh.txStatusUpdates.push({
        id: `txu-wd-${Date.now()}`,
        txId: tx.id,
        userId: tx.userId,
        status: isApprove ? "Подтверждено" : "Отменено",
        currency: tx.currency,
        type: "withdraw",
        consumed: false,
      });

      fresh.notices.push({
        id: `nt-wd-${Date.now()}`,
        userId: tx.userId,
        username: tx.username,
        title: isApprove
          ? `Вывод подтверждён • ${formatCurrencyAmount(tx.amount, tx.currency)}`
          : `Вывод отменён • ${formatCurrencyAmount(tx.amount, tx.currency)}`,
        message: isApprove
          ? "Təsdiq edildi — заявка на вывод подтверждена администратором и проведена."
          : "Ləğv edildi — заявка на вывод отменена. Удержанные средства возвращены на баланс.",
        status: isApprove ? "success" : "info",
        badgeText: isApprove ? "Təsdiq edildi" : "Ləğv edildi",
        createdAt: formatRuDateTime(),
        consumed: false,
      });

      writeAdminStore(fresh);

      await answerTelegramCallback(
        cq.id,
        isApprove ? "✅ Təsdiq edildi!" : "❌ Ləğv edildi (средства возвращены)"
      );

      if (cq.message) {
        const updatedText = [
          isApprove
            ? "✅ <b>Təsdiq edildi — Вывод подтверждён</b>"
            : "❌ <b>Ləğv edildi — Вывод отменён</b>",
          "━━━━━━━━━━━━━━━━━━",
          `🆔 <b>Заявка:</b> <code>${escapeHtml(tx.id)}</code>`,
          `👤 <b>Игрок:</b> ${escapeHtml(tx.username)} (<code>${escapeHtml(tx.userId)}</code>)`,
          `💵 <b>Сумма:</b> <b>${formatCurrencyAmount(tx.amount, tx.currency)}</b>`,
          `💳 <b>Реквизиты:</b> <code>${escapeHtml(tx.destination ?? "—")}</code>`,
          `📌 <b>Статус:</b> ${isApprove ? "Təsdiq edildi" : "Ləğv edildi"} (${tx.updatedAt})`,
        ].join("\n");

        await editTelegramMessage(chatId, cq.message.message_id, updatedText);
      }

      return { handled: true };
    }

    await answerTelegramCallback(cq.id);
    return { handled: true };
  }

  // 2. Text Messages & Commands
  if (update.message) {
    const msg = update.message;
    const fromId = msg.from?.id;
    const chatId = msg.chat.id;
    const text = (msg.text ?? "").trim();

    if (!isAuthorizedAdmin(fromId)) {
      console.warn(
        `[GAMERU Telegram] Unauthorized command attempt from userId=${fromId ?? "unknown"}. Allowed admins: [${getAllowedAdminIds().join(", ")}]`
      );
      await sendTelegramMessage(
        chatId,
        "⛔ <b>Доступ запрещён.</b> Этот бот предназначен только для администраторов GAMERU."
      );
      return { handled: false, reason: "unauthorized" };
    }

    const adminKey = String(fromId);

    // Normalize slash commands so /start@botname, /ARTIR, /start payload all work reliably
    const firstSpaceIdx = text.indexOf(" ");
    const rawFirstToken = firstSpaceIdx === -1 ? text : text.slice(0, firstSpaceIdx);
    const commandRest = firstSpaceIdx === -1 ? "" : text.slice(firstSpaceIdx + 1).trim();
    const normalizedCmd = rawFirstToken.startsWith("/")
      ? rawFirstToken.split("@")[0].toLowerCase()
      : "";

    // Main Menu commands / Reply Keyboard buttons
    if (
      normalizedCmd === "/start" ||
      normalizedCmd === "/menu" ||
      normalizedCmd === "/cancel"
    ) {
      const fresh = readAdminStore();
      fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
      writeAdminStore(fresh);
      await sendTelegramMessage(
        chatId,
        [
          "👑 <b>GAMERU — Панель администратора</b>",
          "━━━━━━━━━━━━━━━━━━",
          "Выберите нужный раздел в меню ниже или используйте команды:",
          "• 👥 <b>Пользователи</b> — список, поиск и профили",
          "• 📊 <b>Статистика</b> — сводка по валютам (RUB, AZN, USD)",
          "• 💳 <b>Управление балансом</b> — начисление и списание",
          "• 🚫 <b>Блокировка</b> — блокировка и разблокировка аккаунтов",
          "",
          "⚡ <b>Быстрые команды:</b>",
          "• <code>/artir ID сумма [RUB|AZN|USD]</code> — пополнить баланс",
          "• <code>/cixart ID сумма [RUB|AZN|USD]</code> — списать с баланса",
          "• <code>/point ID +кол-во|-кол-во</code> — тихо изменить point игрока",
          "• <code>/sifirla ID</code> — обнулить балансы во всех валютах",
          "• Отправьте <b>ID игрока</b> (например <code>100482</code>), чтобы увидеть Имя, ID и Gmail",
        ].join("\n"),
        MAIN_ADMIN_KEYBOARD
      );
      return { handled: true };
    }

    // Helper for /artir and /cixart commands (direct args or step-by-step)
    const runBalanceCommand = async (
      mode: "artir" | "cixart",
      argsRaw: string
    ) => {
      const tokens = argsRaw.trim().split(/\s+/).filter(Boolean);
      const freshStore = readAdminStore();

      if (tokens.length < 2) {
        freshStore.adminSessions[adminKey] = {
          step: mode === "artir" ? "artir_input" : "cixart_input",
          updatedAt: Date.now(),
        };
        writeAdminStore(freshStore);
        await sendTelegramMessage(
          chatId,
          mode === "artir"
            ? "💰 <b>Пополнение баланса (/artir)</b>\n\nОтправьте данные в формате:\n<code>ID сумма [RUB|AZN|USD]</code>\n\nПример: <code>100482 500 RUB</code>"
            : "💸 <b>Списание с баланса (/cixart)</b>\n\nОтправьте данные в формате:\n<code>ID сумма [RUB|AZN|USD]</code>\n\nПример: <code>100482 250 RUB</code>"
        );
        return;
      }

      const targetId = tokens[0];
      const amount = parseFloat(tokens[1].replace(",", "."));
      const parsedCur = normalizeAdminCurrency(tokens[2]);

      if (Number.isNaN(amount) || amount <= 0) {
        await sendTelegramMessage(
          chatId,
          "⚠️ Укажите положительную сумму. Пример: <code>/artir 100482 500 RUB</code> или <code>/cixart 100482 100 USDT</code>"
        );
        return;
      }

      const user = freshStore.users.find(
        (u) =>
          u.id.toLowerCase() === targetId.toLowerCase() ||
          u.username.toLowerCase() === targetId.toLowerCase()
      );
      if (!user) {
        await sendTelegramMessage(
          chatId,
          `⚠️ Пользователь с ID «${escapeHtml(targetId)}» не найден.`
        );
        return;
      }

      // Strictly use the specified currency (with USDT -> USD normalization), falling back to profile currency only when omitted
      const cur: AdminCurrency = parsedCur ?? user.currency;

      const reasonStartIdx = parsedCur ? 3 : 2;
      const rawReason = tokens.slice(reasonStartIdx).join(" ").trim();
      const cleanedReason = sanitizeUserFacingText(rawReason);
      const reason =
        cleanedReason ||
        (mode === "artir"
          ? "Средства начислены на ваш баланс администратором."
          : "Корректировка баланса выполнена администратором.");

      const currentWalletBalance = Number((user.balances[cur] ?? 0).toFixed(2));
      if (mode === "cixart" && currentWalletBalance < amount) {
        await sendTelegramMessage(
          chatId,
          [
            "⚠️ <b>Недостаточно средств на балансе!</b>",
            `👤 <b>Имя:</b> ${escapeHtml(user.username)} (<code>${escapeHtml(user.id)}</code>)`,
            `💼 <b>Доступно (${cur}):</b> <b>${formatCurrencyAmount(currentWalletBalance, cur)}</b>`,
            `💸 <b>Запрошено к списанию (${cur}):</b> <b>${formatCurrencyAmount(amount, cur)}</b>`,
          ].join("\n")
        );
        return;
      }

      const delta = mode === "artir" ? amount : -amount;
      const nextBal = Math.max(0, Number((currentWalletBalance + delta).toFixed(2)));
      user.balances[cur] = nextBal;

      freshStore.adjustments.push({
        id: `adj-${mode}-${Date.now()}`,
        userId: user.id,
        username: user.username,
        delta,
        currency: cur,
        reason,
        createdAt: formatRuDateTime(),
        consumed: false,
      });

      freshStore.notices.push({
        id: `nt-${mode}-${Date.now()}`,
        userId: user.id,
        username: user.username,
        title:
          mode === "artir"
            ? `Баланс пополнен • +${formatCurrencyAmount(amount, cur)}`
            : `Списание с баланса • -${formatCurrencyAmount(amount, cur)}`,
        message: reason,
        status: mode === "artir" ? "success" : "info",
        badgeText: mode === "artir" ? "Пополнение" : "Списание",
        createdAt: formatRuDateTime(),
        consumed: false,
      });

      freshStore.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
      writeAdminStore(freshStore);

      await sendTelegramMessage(
        chatId,
        [
          mode === "artir"
            ? "✅ <b>Баланс успешно пополнен</b>"
            : "✅ <b>Средства успешно списаны</b>",
          "━━━━━━━━━━━━━━━━━━",
          `📛 <b>Имя:</b> ${escapeHtml(user.username)}`,
          `🆔 <b>ID:</b> <code>${escapeHtml(user.id)}</code>`,
          `📧 <b>Gmail:</b> ${escapeHtml(user.email || "Не указан")}`,
          `💱 <b>Операция:</b> <b>${delta > 0 ? "+" : ""}${formatCurrencyAmount(delta, cur)}</b>`,
          `💼 <b>Обновлённый баланс (${cur}):</b> <b>${formatCurrencyAmount(nextBal, cur)}</b>`,
        ].join("\n"),
        MAIN_ADMIN_KEYBOARD
      );
    };

    if (normalizedCmd === "/artir") {
      await runBalanceCommand("artir", commandRest);
      return { handled: true };
    }

    if (normalizedCmd === "/cixart") {
      await runBalanceCommand("cixart", commandRest);
      return { handled: true };
    }

    if (normalizedCmd === "/point") {
      const tokens = commandRest.split(/\s+/).filter(Boolean);
      if (tokens.length < 2) {
        await sendTelegramMessage(
          chatId,
          "⭐ <b>Изменение очков (Point)</b>\nФормат: <code>/point ID +кол-во</code> или <code>/point ID -кол-во</code>\nПример: <code>/point 100482 +1200</code>"
        );
        return { handled: true };
      }
      const targetId = tokens[0];
      const delta = parseInt(tokens[1], 10);
      if (Number.isNaN(delta) || delta === 0) {
        await sendTelegramMessage(
          chatId,
          "⚠️ Укажите целое число очков, например: <code>/point 100482 +1200</code> или <code>/point 100482 -200</code>"
        );
        return { handled: true };
      }

      const freshStore = readAdminStore();
      const user = freshStore.users.find(
        (u) =>
          u.id.toLowerCase() === targetId.toLowerCase() ||
          u.username.toLowerCase() === targetId.toLowerCase()
      );
      if (!user) {
        await sendTelegramMessage(
          chatId,
          `⚠️ Пользователь с ID «${escapeHtml(targetId)}» не найден.`
        );
        return { handled: true };
      }

      const nextPoints = Math.max(0, (user.points ?? 0) + delta);
      user.points = nextPoints;

      // Silent point update: NO push/in-app notice added to freshStore.notices!
      freshStore.pointAdjustments.push({
        id: `pts-${Date.now()}`,
        userId: user.id,
        delta,
        consumed: false,
      });
      writeAdminStore(freshStore);

      await sendTelegramMessage(
        chatId,
        [
          "✅ <b>Очки (Point) обновлены тихо (без уведомления игроку)</b>",
          "━━━━━━━━━━━━━━━━━━",
          `📛 <b>Имя:</b> ${escapeHtml(user.username)}`,
          `🆔 <b>ID:</b> <code>${escapeHtml(user.id)}</code>`,
          `⭐ <b>Изменение:</b> <b>${delta > 0 ? "+" : ""}${delta} point</b>`,
          `🎯 <b>Текущие очки:</b> <b>${nextPoints.toLocaleString("ru-RU")} / 1 200 point</b>`,
        ].join("\n"),
        MAIN_ADMIN_KEYBOARD
      );
      return { handled: true };
    }

    if (normalizedCmd === "/sifirla") {
      const targetId = commandRest.split(/\s+/).filter(Boolean)[0] ?? "";
      if (!targetId) {
        await sendTelegramMessage(
          chatId,
          "⚠️ Укажите ID пользователя для обнуления баланса.\nПример: <code>/sifirla 100482</code>"
        );
        return { handled: true };
      }

      const freshStore = readAdminStore();
      const user = freshStore.users.find(
        (u) =>
          u.id.toLowerCase() === targetId.toLowerCase() ||
          u.username.toLowerCase() === targetId.toLowerCase()
      );
      if (!user) {
        await sendTelegramMessage(
          chatId,
          `⚠️ Пользователь с ID «${escapeHtml(targetId)}» не найден.`
        );
        return { handled: true };
      }

      // Zero out ALL currency balances immediately
      for (const cur of ADMIN_CURRENCIES) {
        user.balances[cur] = 0;
      }

      const nowStr = formatRuDateTime();
      freshStore.adjustments.push({
        id: `adj-zero-${Date.now()}`,
        userId: user.id,
        username: user.username,
        delta: 0,
        currency: user.currency,
        reason: "Баланс обновлён администратором.",
        resetToZero: true,
        createdAt: nowStr,
        consumed: false,
      });

      freshStore.notices.push({
        id: `nt-zero-${Date.now()}`,
        userId: user.id,
        username: user.username,
        title: "Баланс обнулён администратором",
        message: "Все валютные балансы вашего аккаунта были обнулены администратором.",
        status: "info",
        badgeText: "Обновление",
        createdAt: nowStr,
        consumed: false,
      });

      freshStore.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
      writeAdminStore(freshStore);

      await sendTelegramMessage(
        chatId,
        [
          "✅ <b>Все валютные балансы игрока обнулены</b>",
          "━━━━━━━━━━━━━━━━━━",
          `📛 <b>Имя:</b> ${escapeHtml(user.username)}`,
          `🆔 <b>ID:</b> <code>${escapeHtml(user.id)}</code>`,
          `📧 <b>Gmail:</b> ${escapeHtml(user.email || "Не указан")}`,
          "",
          "💼 <b>Актуальные балансы:</b>",
          "  • RUB: <b>0,00 RUB</b>",
          "  • AZN: <b>0,00 AZN</b>",
          "  • USD: <b>0,00 USD</b>",
        ].join("\n"),
        MAIN_ADMIN_KEYBOARD
      );
      return { handled: true };
    }

    if (text.startsWith("/user ")) {
      const lookupId = text.slice("/user ".length).trim();
      const freshStore = readAdminStore();
      const found = freshStore.users.find(
        (u) => u.id.toLowerCase() === lookupId.toLowerCase()
      );
      if (!found) {
        await sendTelegramMessage(
          chatId,
          `⚠️ Пользователь с ID «${escapeHtml(lookupId)}» не найден.`
        );
      } else {
        await sendTelegramMessage(
          chatId,
          formatUserCard(found),
          getUserCardInlineKeyboard(found)
        );
      }
      return { handled: true };
    }

    if (text === MENU_BTN_USERS || text === "/users") {
      const fresh = readAdminStore();
      fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
      writeAdminStore(fresh);
      const { text: msgText, replyMarkup } = buildUsersListPayload(
        "user_view",
        "👥 <b>Пользователи (İstifadəçilər)</b>"
      );
      await sendTelegramMessage(chatId, msgText, replyMarkup);
      return { handled: true };
    }

    if (text === MENU_BTN_STATS || text === "/stats") {
      const fresh = readAdminStore();
      fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
      writeAdminStore(fresh);
      await sendTelegramMessage(chatId, formatStatsMessage(), MAIN_ADMIN_KEYBOARD);
      return { handled: true };
    }

    if (text === MENU_BTN_BALANCE || text === "/balance") {
      const fresh = readAdminStore();
      fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
      writeAdminStore(fresh);
      const { text: msgText, replyMarkup } = buildUsersListPayload(
        "bal_user",
        "💳 <b>Управление балансом (Balans idarə etmə)</b>"
      );
      await sendTelegramMessage(chatId, msgText, replyMarkup);
      return { handled: true };
    }

    if (text === MENU_BTN_BLOCK || text === "/block") {
      const fresh = readAdminStore();
      fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
      writeAdminStore(fresh);
      const { text: msgText, replyMarkup } = buildUsersListPayload(
        "block_toggle",
        "🚫 <b>Блокировка / Разблокировка (Blocklamaq)</b>"
      );
      await sendTelegramMessage(chatId, msgText, replyMarkup);
      return { handled: true };
    }

    // Handle active multi-step session
    const fresh = readAdminStore();
    const session = fresh.adminSessions[adminKey];

    if (session && session.step === "search_user" && text.length > 0) {
      const matches = findUserByQuery(fresh, text).slice(0, 10);
      fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
      writeAdminStore(fresh);

      if (matches.length === 0) {
        await sendTelegramMessage(
          chatId,
          `🔍 По запросу «${escapeHtml(text)}» пользователи не найдены.`
        );
        return { handled: true };
      }

      if (matches.length === 1) {
        await sendTelegramMessage(
          chatId,
          formatUserCard(matches[0]),
          getUserCardInlineKeyboard(matches[0])
        );
        return { handled: true };
      }

      await sendTelegramMessage(
        chatId,
        `🔍 Найдено пользователей: ${matches.length}`,
        {
          inline_keyboard: matches.map((u) => [
            {
              text: `${u.isBlocked ? "🚫" : "✅"} ${u.username} (${u.id})`,
              callback_data: `user_view:${u.id}`,
            },
          ]),
        }
      );
      return { handled: true };
    }

    if (
      session &&
      session.step === "balance_amount" &&
      session.targetUserId &&
      session.targetCurrency
    ) {
      const parts = text.split(/\s+/);
      const rawAmount = parts[0].replace(",", ".");
      const delta = parseFloat(rawAmount);
      const reason =
        sanitizeUserFacingText(parts.slice(1).join(" ")) ||
        (delta > 0
          ? "Средства начислены на ваш баланс администратором."
          : "Корректировка баланса выполнена администратором.");

      if (Number.isNaN(delta) || delta === 0) {
        await sendTelegramMessage(
          chatId,
          "⚠️ Укажите корректную сумму, например: <code>+500 Бонус</code> или <code>-100 Списание</code>"
        );
        return { handled: true };
      }

      const user = fresh.users.find((u) => u.id === session.targetUserId);
      const cur = session.targetCurrency;
      if (!user) {
        fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
        writeAdminStore(fresh);
        await sendTelegramMessage(chatId, "⚠️ Пользователь не найден.");
        return { handled: true };
      }

      const nextBal = Math.max(0, Number((user.balances[cur] + delta).toFixed(2)));
      user.balances[cur] = nextBal;

      fresh.adjustments.push({
        id: `adj-${Date.now()}`,
        userId: user.id,
        username: user.username,
        delta,
        currency: cur,
        reason,
        createdAt: formatRuDateTime(),
        consumed: false,
      });

      fresh.notices.push({
        id: `nt-bal-${Date.now()}`,
        userId: user.id,
        username: user.username,
        title:
          delta > 0
            ? `Баланс пополнен администратором • +${formatCurrencyAmount(delta, cur)}`
            : `Корректировка баланса • ${formatCurrencyAmount(delta, cur)}`,
        message: `Причина: ${reason}`,
        status: delta > 0 ? "success" : "info",
        badgeText: delta > 0 ? "Начисление" : "Корректировка",
        createdAt: formatRuDateTime(),
        consumed: false,
      });

      fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
      writeAdminStore(fresh);

      await sendTelegramMessage(
        chatId,
        [
          "✅ <b>Баланс успешно обновлён!</b>",
          `👤 <b>Игрок:</b> ${escapeHtml(user.username)} (<code>${escapeHtml(user.id)}</code>)`,
          `💱 <b>Операция:</b> <b>${delta > 0 ? "+" : ""}${formatCurrencyAmount(delta, cur)}</b>`,
          `📝 <b>Причина:</b> ${escapeHtml(reason)}`,
          `💼 <b>Новый баланс (${cur}):</b> <b>${formatCurrencyAmount(nextBal, cur)}</b>`,
        ].join("\n"),
        MAIN_ADMIN_KEYBOARD
      );
      return { handled: true };
    }

    if (session && session.step === "points_amount" && session.targetUserId) {
      const delta = parseInt(text.trim(), 10);
      if (Number.isNaN(delta) || delta === 0) {
        await sendTelegramMessage(
          chatId,
          "⚠️ Укажите целое число очков со знаком, например <code>+1200</code> или <code>-300</code>."
        );
        return { handled: true };
      }

      const user = fresh.users.find((u) => u.id === session.targetUserId);
      if (!user) {
        fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
        writeAdminStore(fresh);
        await sendTelegramMessage(chatId, "⚠️ Пользователь не найден.");
        return { handled: true };
      }

      const nextPoints = Math.max(0, (user.points ?? 0) + delta);
      user.points = nextPoints;

      // Silent point update: NO notification sent to player
      fresh.pointAdjustments.push({
        id: `pts-${Date.now()}`,
        userId: user.id,
        delta,
        consumed: false,
      });
      fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
      writeAdminStore(fresh);

      await sendTelegramMessage(
        chatId,
        [
          "✅ <b>Очки (Point) обновлены тихо (без уведомления игроку)</b>",
          "━━━━━━━━━━━━━━━━━━",
          `📛 <b>Имя:</b> ${escapeHtml(user.username)}`,
          `🆔 <b>ID:</b> <code>${escapeHtml(user.id)}</code>`,
          `⭐ <b>Изменение:</b> <b>${delta > 0 ? "+" : ""}${delta} point</b>`,
          `🎯 <b>Текущие очки:</b> <b>${nextPoints.toLocaleString("ru-RU")} / 1 200 point</b>`,
        ].join("\n"),
        MAIN_ADMIN_KEYBOARD
      );
      return { handled: true };
    }

    if (session && session.step === "block_reason" && session.targetUserId) {
      const user = fresh.users.find((u) => u.id === session.targetUserId);
      if (!user) {
        fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
        writeAdminStore(fresh);
        await sendTelegramMessage(chatId, "⚠️ Пользователь не найден.");
        return { handled: true };
      }

      const reason = text || "Нарушение правил платформы";
      user.isBlocked = true;
      user.blockReason = reason;
      fresh.adminSessions[adminKey] = { step: "idle", updatedAt: Date.now() };
      writeAdminStore(fresh);

      await sendTelegramMessage(
        chatId,
        [
          "🚫 <b>Пользователь заблокирован!</b>",
          `👤 <b>Игрок:</b> ${escapeHtml(user.username)} (<code>${escapeHtml(user.id)}</code>)`,
          `📝 <b>Причина:</b> ${escapeHtml(reason)}`,
        ].join("\n"),
        MAIN_ADMIN_KEYBOARD
      );
      return { handled: true };
    }

    if (session && session.step === "artir_input" && text.length > 0) {
      await runBalanceCommand("artir", text);
      return { handled: true };
    }

    if (session && session.step === "cixart_input" && text.length > 0) {
      await runBalanceCommand("cixart", text);
      return { handled: true };
    }

    // Direct lookup when admin sends a User ID (e.g. "100482" or "USR-1001")
    const looksLikeId = /^(USR-\d+|\d{4,12})$/i.test(text);
    if (looksLikeId) {
      const found = fresh.users.find(
        (u) =>
          u.id.toLowerCase() === text.toLowerCase() ||
          (u.telegramId && u.telegramId === text)
      );
      if (!found) {
        await sendTelegramMessage(
          chatId,
          `⚠️ Пользователь с ID «${escapeHtml(text)}» не найден.`,
          MAIN_ADMIN_KEYBOARD
        );
      } else {
        await sendTelegramMessage(
          chatId,
          formatUserCard(found),
          getUserCardInlineKeyboard(found)
        );
      }
      return { handled: true };
    }

    // Fallback help
    await sendTelegramMessage(
      chatId,
      "Используйте кнопки меню ниже, команды /artir, /cixart или отправьте ID пользователя.",
      MAIN_ADMIN_KEYBOARD
    );
    return { handled: true };
  }

  return { handled: false, reason: "unsupported_update" };
}
