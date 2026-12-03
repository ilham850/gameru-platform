import { NextResponse } from "next/server";
import {
  ADMIN_CURRENCIES,
  flushAdminStoreToCloud,
  formatRuDateTime,
  hydrateAdminStoreFromCloud,
  upsertUser,
  writeAdminStore,
  type AdminCurrency,
} from "@/lib/adminStore";
import {
  sendDepositNotification,
  sendRegistrationNotification,
  sendWithdrawNotification,
} from "@/lib/telegramAdminBot";

function isAdminCurrency(val: unknown): val is AdminCurrency {
  return typeof val === "string" && (ADMIN_CURRENCIES as string[]).includes(val);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      type?: "registration" | "deposit" | "withdraw";
      eventId?: string;
      txId?: string;
      userId?: string;
      username?: string;
      email?: string;
      telegramId?: string;
      amount?: number;
      currency?: string;
      methodLabel?: string;
      destination?: string;
      balanceAfter?: number;
      status?: string;
      receiptDataUrl?: string;
      receiptFileName?: string;
    };

    const { type, eventId } = body;
    if (!type || !eventId) {
      return NextResponse.json(
        { ok: false, error: "Missing event type or eventId" },
        { status: 400 }
      );
    }

    const store = await hydrateAdminStoreFromCloud();

    // Idempotency check: never duplicate balance updates or Telegram notifications
    if (store.processedEventIds.includes(eventId)) {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    store.processedEventIds.push(eventId);

    const currency: AdminCurrency = isAdminCurrency(body.currency)
      ? body.currency
      : "RUB";
    const now = formatRuDateTime();

    if (type === "registration") {
      const { user } = upsertUser(store, {
        userId: body.userId,
        username: body.username || "Новый игрок",
        email: body.email,
        telegramId: body.telegramId,
        currency,
        balanceInCurrency: 0,
      });
      writeAdminStore(store);
      await flushAdminStoreToCloud(false);

      const telegram = await sendRegistrationNotification({
        userId: user.id,
        username: user.username,
        email: user.email,
        telegramId: user.telegramId,
        currency: user.currency,
        createdAt: now,
      });

      return NextResponse.json({ ok: true, userId: user.id, telegram });
    }

    if (type === "deposit") {
      const amount = Number(body.amount);
      if (Number.isNaN(amount) || amount <= 0) {
        return NextResponse.json(
          { ok: false, error: "Invalid deposit amount" },
          { status: 400 }
        );
      }

      const { user } = upsertUser(store, {
        userId: body.userId,
        username: body.username || "Гость",
        email: body.email,
        currency,
        balanceInCurrency:
          typeof body.balanceAfter === "number" ? body.balanceAfter : undefined,
      });

      const txId = body.txId || `DEP-${Date.now()}`;
      // Always start deposit in pending status until admin clicks "Təsdiq et"
      const status = "В обработке" as const;
      const balanceAfter = user.balances[currency];

      store.transactions.unshift({
        id: txId,
        eventId,
        userId: user.id,
        username: user.username,
        type: "deposit",
        amount,
        currency,
        methodLabel: body.methodLabel || `Касса (${currency})`,
        destination: body.destination,
        status,
        createdAt: now,
      });
      writeAdminStore(store);
      await flushAdminStoreToCloud(false);

      const telegram = await sendDepositNotification({
        txId,
        userId: user.id,
        username: user.username,
        amount,
        currency,
        methodLabel: body.methodLabel || `Касса (${currency})`,
        balanceAfter,
        status: "Ожидает подтверждения",
        createdAt: now,
        receiptDataUrl: currency !== "USD" ? body.receiptDataUrl : undefined,
        receiptFileName: currency !== "USD" ? body.receiptFileName : undefined,
      });

      return NextResponse.json({ ok: true, txId, telegram });
    }

    if (type === "withdraw") {
      const amount = Number(body.amount);
      if (Number.isNaN(amount) || amount <= 0) {
        return NextResponse.json(
          { ok: false, error: "Invalid withdraw amount" },
          { status: 400 }
        );
      }

      const { user } = upsertUser(store, {
        userId: body.userId,
        username: body.username || "Гость",
        email: body.email,
        currency,
        balanceInCurrency:
          typeof body.balanceAfter === "number" ? body.balanceAfter : undefined,
      });

      const txId = body.txId || `WDR-${Date.now()}`;
      const status = "В обработке" as const;

      store.transactions.unshift({
        id: txId,
        eventId,
        userId: user.id,
        username: user.username,
        type: "withdraw",
        amount,
        currency,
        methodLabel: body.methodLabel || `Вывод (${currency})`,
        destination: body.destination || "—",
        status,
        createdAt: now,
      });
      writeAdminStore(store);
      await flushAdminStoreToCloud(false);

      const telegram = await sendWithdrawNotification({
        txId,
        userId: user.id,
        username: user.username,
        amount,
        currency,
        methodLabel: body.methodLabel || `Вывод (${currency})`,
        destination: body.destination || "—",
        status,
        createdAt: now,
      });

      return NextResponse.json({ ok: true, txId, telegram });
    }

    return NextResponse.json(
      { ok: false, error: "Unsupported event type" },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to notify admin",
      },
      { status: 500 }
    );
  }
}
