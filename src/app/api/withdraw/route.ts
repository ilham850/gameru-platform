import { NextResponse } from "next/server";
import { readAdminStore } from "@/lib/adminStore";

const SUPPORTED_CURRENCIES = ["RUB", "AZN", "USD"] as const;
type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

function isSupportedCurrency(value: unknown): value is SupportedCurrency {
  return (
    typeof value === "string" &&
    (SUPPORTED_CURRENCIES as readonly string[]).includes(value)
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      amount?: number;
      withdrawCurrency?: string;
      depositCurrency?: string;
      destination?: string;
      username?: string;
    };

    const { amount, withdrawCurrency, depositCurrency, destination, username } = body;

    if (username) {
      const store = readAdminStore();
      const user = store.users.find(
        (u) => u.username.toLowerCase() === username.trim().toLowerCase()
      );
      if (user?.isBlocked) {
        return NextResponse.json(
          {
            ok: false,
            code: "USER_BLOCKED",
            error: `Ваш аккаунт заблокирован администратором${
              user.blockReason ? ` (${user.blockReason})` : ""
            }. Вывод средств ограничен.`,
          },
          { status: 403 }
        );
      }
    }

    if (!isSupportedCurrency(withdrawCurrency) || !isSupportedCurrency(depositCurrency)) {
      return NextResponse.json(
        {
          ok: false,
          error: "Некорректная валюта операции. Поддерживаются RUB, AZN и USD.",
        },
        { status: 400 }
      );
    }

    // Strict cross-currency withdrawal block for ALL currencies
    if (withdrawCurrency !== depositCurrency) {
      const otherList = SUPPORTED_CURRENCIES.filter((c) => c !== depositCurrency).join(" или ");
      return NextResponse.json(
        {
          ok: false,
          code: "CURRENCY_MISMATCH",
          error: `Вывод доступен только в валюте пополнения (${depositCurrency}). Вывод в ${otherList} недоступен для средств, внесённых в ${depositCurrency}.`,
        },
        { status: 400 }
      );
    }

    if (typeof amount !== "number" || Number.isNaN(amount) || amount <= 0) {
      return NextResponse.json(
        { ok: false, error: "Укажите корректную сумму вывода." },
        { status: 400 }
      );
    }

    if (typeof destination !== "string" || destination.trim().length < 8) {
      return NextResponse.json(
        { ok: false, error: "Укажите корректные реквизиты для вывода." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      withdrawCurrency,
      depositCurrency,
      amount,
      status: "В обработке",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Ошибка обработки заявки на вывод." },
      { status: 400 }
    );
  }
}
