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
      depositTotal?: number;
      wageredAmount?: number;
    };

    const {
      amount,
      withdrawCurrency,
      depositCurrency,
      destination,
      username,
      depositTotal,
      wageredAmount,
    } = body;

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

    // 100% Turnover (1x Wager) & 1.70x Max Withdraw Limit enforcement
    const effectiveDeposit =
      typeof depositTotal === "number" && !Number.isNaN(depositTotal) && depositTotal > 0
        ? Number(depositTotal.toFixed(2))
        : 0;
    const effectiveWagered =
      typeof wageredAmount === "number" && !Number.isNaN(wageredAmount) && wageredAmount >= 0
        ? Number(wageredAmount.toFixed(2))
        : 0;

    if (effectiveDeposit > 0) {
      const requiredTurnover = effectiveDeposit; // 100% (1.0x)
      if (effectiveWagered + 0.001 < requiredTurnover) {
        const remaining = Math.max(
          0,
          Number((requiredTurnover - effectiveWagered).toFixed(2))
        );
        return NextResponse.json(
          {
            ok: false,
            code: "TURNOVER_NOT_MET",
            error: `Вывод недоступен до выполнения 100% оборота от депозита (${requiredTurnover.toLocaleString(
              "ru-RU",
              { minimumFractionDigits: 2, maximumFractionDigits: 2 }
            )} ${withdrawCurrency}). Выполнено: ${effectiveWagered.toLocaleString(
              "ru-RU",
              { minimumFractionDigits: 2, maximumFractionDigits: 2 }
            )} ${withdrawCurrency}, осталось: ${remaining.toLocaleString("ru-RU", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })} ${withdrawCurrency}.`,
          },
          { status: 400 }
        );
      }

      const maxWithdrawAllowed = Number((effectiveDeposit * 1.7).toFixed(2));
      if (amount > maxWithdrawAllowed + 0.001) {
        return NextResponse.json(
          {
            ok: false,
            code: "WITHDRAW_LIMIT_EXCEEDED",
            error: `Превышен лимит вывода 1.70x от депозита. Максимально доступная сумма вывода: ${maxWithdrawAllowed.toLocaleString(
              "ru-RU",
              { minimumFractionDigits: 2, maximumFractionDigits: 2 }
            )} ${withdrawCurrency} (для депозита ${effectiveDeposit.toLocaleString(
              "ru-RU",
              { minimumFractionDigits: 2, maximumFractionDigits: 2 }
            )} ${withdrawCurrency}).`,
          },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      withdrawCurrency,
      depositCurrency,
      amount,
      status: "Ожидает подтверждения",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Ошибка обработки заявки на вывод." },
      { status: 400 }
    );
  }
}
