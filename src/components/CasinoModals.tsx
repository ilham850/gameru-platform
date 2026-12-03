"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  X,
  CheckCircle2,
  User,
  LogOut,
  Trophy,
  Sparkles,
  LogIn,
  UserPlus,
  AlertCircle,
  Copy,
  Check,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Lock,
  Upload,
  ImageIcon,
  Trash2,
} from "lucide-react";
import {
  type CurrencyCode,
  type SocialAuthProvider,
  useCasino,
} from "@/context/CasinoContext";
import ProfileModal from "@/components/ProfileModal";

interface PaymentChannelConfig {
  currency: CurrencyCode;
  providerName: string;
  requisitLabel: string;
  requisitRaw: string;
  requisitDisplay: string;
  withdrawPlaceholder: string;
  withdrawFieldLabel: string;
  unitLabel: string;
  depositMin: number;
  depositMax: number;
  withdrawMin: number;
  withdrawMax: number;
  depositPresets: number[];
  withdrawPresets: number[];
  note?: string;
}

const PAYMENT_CHANNELS: Record<CurrencyCode, PaymentChannelConfig> = {
  RUB: {
    currency: "RUB",
    providerName: "Альфа-Банк (RUB)",
    requisitLabel: "Номер карты Альфа-Банк",
    requisitRaw: "2200153667506001",
    requisitDisplay: "2200 1536 6750 6001",
    withdrawFieldLabel: "Номер вашей карты (Альфа-Банк / РФ)",
    withdrawPlaceholder: "2200 0000 0000 0000",
    unitLabel: "₽",
    depositMin: 500,
    depositMax: 100000,
    withdrawMin: 2500,
    withdrawMax: 500000,
    depositPresets: [500, 1000, 2500, 5000, 10000, 25000],
    withdrawPresets: [2500, 5000, 10000, 25000, 50000, 100000],
  },
  AZN: {
    currency: "AZN",
    providerName: "Leobank (AZN)",
    requisitLabel: "Номер карты Leobank",
    requisitRaw: "5411249812397862",
    requisitDisplay: "5411 2498 1239 7862",
    withdrawFieldLabel: "Номер вашей карты Leobank (AZN)",
    withdrawPlaceholder: "5411 0000 0000 0000",
    unitLabel: "AZN",
    depositMin: 10,
    depositMax: 2000,
    withdrawMin: 30,
    withdrawMax: 5000,
    depositPresets: [10, 25, 50, 100, 250, 500],
    withdrawPresets: [30, 50, 100, 250, 500, 1000],
  },
  USD: {
    currency: "USD",
    providerName: "USDT (TON) → USD ($)",
    requisitLabel: "Адрес кошелька USDT (TON)",
    requisitRaw: "UQAXsCaDO3At81Znqqg4f3CX_RuC1dugbAy0hsJnvIMwVPFS",
    requisitDisplay: "UQAXsCaDO3At81Znqqg4f3CX_RuC1dugbAy0hsJnvIMwVPFS",
    withdrawFieldLabel: "Ваш адрес кошелька USDT (TON)",
    withdrawPlaceholder: "UQ... или EQ... (сеть TON)",
    unitLabel: "$",
    depositMin: 1,
    depositMax: 1000,
    withdrawMin: 10,
    withdrawMax: 5000,
    depositPresets: [1, 10, 25, 50, 100, 500],
    withdrawPresets: [10, 25, 50, 100, 250, 500],
    note: "Пополнение и вывод проходят через USDT (TON), а в балансе, ставках и играх сумма отображается в долларах ($ / USD).",
  },
};

function formatLimit(amount: number, cfg: PaymentChannelConfig): string {
  const formatted = amount.toLocaleString("ru-RU");
  if (cfg.currency === "USD") return `$${formatted}`;
  return `${formatted} ${cfg.unitLabel}`;
}

function getCurrencyMismatchMessage(depositCurr: CurrencyCode): string {
  const others = (["RUB", "AZN", "USD"] as CurrencyCode[])
    .filter((c) => c !== depositCurr)
    .join(" или ");
  return `Вывод доступен только в валюте пополнения (${depositCurr}). Вывод в ${others} недоступен для средств, внесённых в ${depositCurr}.`;
}

export default function CasinoModals() {
  const {
    balance,
    currency,
    setCurrency,
    depositCurrency,
    wagerState,
    remainingTurnover,
    isTurnoverMet,
    minWithdrawByDeposit,
    currencyInfo,
    convertFromRub,
    addBalance,
    deductBalance,
    transactions,
    addTransaction,
    user,
    isAccountBlocked,
    accountBlockReason,
    login,
    register,
    logout,
    depositModalOpen,
    setDepositModalOpen,
    cashierTab,
    setCashierTab,
    authModalOpen,
    setAuthModalOpen,
  } = useCasino();

  const [amountInput, setAmountInput] = useState<string>("");
  const [withdrawTarget, setWithdrawTarget] = useState<string>("");
  const [cashierError, setCashierError] = useState<string | null>(null);
  const [cashierSuccess, setCashierSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [lastCardCurrency, setLastCardCurrency] = useState<"RUB" | "AZN">("RUB");
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState<boolean>(false);
  const [receiptDataUrl, setReceiptDataUrl] = useState<string | null>(null);
  const [receiptFileName, setReceiptFileName] = useState<string>("");
  const receiptInputRef = useRef<HTMLInputElement | null>(null);

  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const isQrSelected = currency === "USD";
  const channel = PAYMENT_CHANNELS[currency];

  // Track last selected card currency (RUB or AZN)
  useEffect(() => {
    if (currency === "RUB" || currency === "AZN") {
      setLastCardCurrency(currency);
    }
  }, [currency]);

  // Automatically align withdraw currency to depositCurrency when opening Withdraw tab
  useEffect(() => {
    if (depositModalOpen && cashierTab === "withdraw" && currency !== depositCurrency) {
      setCurrency(depositCurrency);
    }
  }, [depositModalOpen, cashierTab, currency, depositCurrency, setCurrency]);

  // Keep amount field & receipt clean when switching currency or tab
  useEffect(() => {
    setCashierError(null);
    setCopied(false);
    setAmountInput("");
    setReceiptDataUrl(null);
    setReceiptFileName("");
    if (receiptInputRef.current) {
      receiptInputRef.current.value = "";
    }
  }, [currency, cashierTab, depositModalOpen]);

  const isCardDeposit = cashierTab === "deposit" && !isQrSelected;

  const handleReceiptFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setCashierError("Пожалуйста, выберите изображение чека (JPG, PNG, WEBP).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setCashierError("Размер файла чека не должен превышать 8 МБ.");
      return;
    }
    setCashierError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setReceiptDataUrl(reader.result);
        setReceiptFileName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearReceiptFile = () => {
    setReceiptDataUrl(null);
    setReceiptFileName("");
    if (receiptInputRef.current) {
      receiptInputRef.current.value = "";
    }
  };

  const handleSelectCardMethod = () => {
    if (cashierTab === "withdraw" && depositCurrency === "USD") {
      setCashierError(getCurrencyMismatchMessage(depositCurrency));
      return;
    }
    setCashierError(null);
    if (cashierTab === "withdraw") {
      setCurrency(depositCurrency);
      return;
    }
    if (currency === "USD") {
      setCurrency(lastCardCurrency);
    }
  };

  const handleSelectQrMethod = () => {
    if (cashierTab === "withdraw" && depositCurrency !== "USD") {
      setCashierError(getCurrencyMismatchMessage(depositCurrency));
      return;
    }
    setCashierError(null);
    setCurrency("USD");
  };

  const handleSelectWithdrawOrDepositCurrency = (targetCurrency: CurrencyCode) => {
    if (cashierTab === "withdraw" && targetCurrency !== depositCurrency) {
      setCashierError(getCurrencyMismatchMessage(depositCurrency));
      return;
    }
    setCashierError(null);
    setCurrency(targetCurrency);
  };

  const handleCopyRequisit = async () => {
    try {
      await navigator.clipboard.writeText(channel.requisitRaw);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = channel.requisitRaw;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCashierError(null);

    const numeric = parseFloat(amountInput);
    if (Number.isNaN(numeric) || numeric <= 0) {
      setCashierError("Введите сумму пополнения.");
      return;
    }

    if (numeric < channel.depositMin) {
      setCashierError(
        `Минимальная сумма депозита для ${channel.providerName}: ${formatLimit(
          channel.depositMin,
          channel
        )}.`
      );
      return;
    }

    if (numeric > channel.depositMax) {
      setCashierError(
        `Максимальная сумма депозита для ${channel.providerName}: ${formatLimit(
          channel.depositMax,
          channel
        )}.`
      );
      return;
    }

    // Mandatory receipt photo ONLY for card deposits (RUB / AZN), never for USD
    if (isCardDeposit && !receiptDataUrl) {
      setCashierError("Пожалуйста, прикрепите фото чека/квитанции об оплате картой.");
      return;
    }

    // Do NOT auto-credit balance — deposit stays pending until admin confirms in Telegram ("Təsdiq et")
    addTransaction({
      type: "deposit",
      amount: numeric,
      currency,
      symbol: currencyInfo.symbol,
      methodLabel: channel.providerName,
      destination: channel.requisitDisplay,
      status: "Ожидает подтверждения",
      receiptDataUrl: isCardDeposit ? receiptDataUrl ?? undefined : undefined,
      receiptFileName: isCardDeposit ? receiptFileName || undefined : undefined,
    });

    setAmountInput("");
    clearReceiptFile();
    setCashierSuccess(
      `Заявка на депозит ${formatLimit(numeric, channel)} отправлена на проверку администратору!`
    );
    setTimeout(() => {
      setCashierSuccess(null);
      setCashierTab("history");
    }, 1500);
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingWithdraw) return;
    setCashierError(null);

    // Strict client-side currency match guard
    if (currency !== depositCurrency) {
      setCashierError(getCurrencyMismatchMessage(depositCurrency));
      return;
    }

    // Strict 100% turnover (1x wager) guard before allowing any withdrawal
    if (wagerState.depositTotal > 0 && !isTurnoverMet) {
      setCashierError(
        `Для вывода необходимо выполнить 100% оборот от депозита (${wagerState.requiredTurnover.toLocaleString(
          "ru-RU",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        )} ${wagerState.currency}). Выполнено: ${wagerState.wageredAmount.toLocaleString(
          "ru-RU",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        )} ${wagerState.currency}, осталось: ${remainingTurnover.toLocaleString("ru-RU", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} ${wagerState.currency}.`
      );
      return;
    }

    const numeric = parseFloat(amountInput);
    if (Number.isNaN(numeric) || numeric <= 0) {
      setCashierError("Введите сумму вывода.");
      return;
    }

    // Strict 1.70x minimum withdraw threshold from deposit amount
    if (minWithdrawByDeposit !== null && numeric + 0.001 < minWithdrawByDeposit) {
      setCashierError(
        `Минимальная сумма вывода составляет 1.70x от депозита: ${minWithdrawByDeposit.toLocaleString(
          "ru-RU",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        )} ${wagerState.currency} (для депозита ${wagerState.depositTotal.toLocaleString(
          "ru-RU",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        )} ${wagerState.currency}).`
      );
      return;
    }

    if (numeric < channel.withdrawMin) {
      setCashierError(
        `Минимальная сумма вывода для ${channel.providerName}: ${formatLimit(
          channel.withdrawMin,
          channel
        )}.`
      );
      return;
    }

    if (numeric > channel.withdrawMax) {
      setCashierError(
        `Максимальная сумма вывода для ${channel.providerName}: ${formatLimit(
          channel.withdrawMax,
          channel
        )}.`
      );
      return;
    }

    if (numeric > balance) {
      setCashierError(
        `Недостаточно средств на балансе. Доступно: ${balance.toLocaleString("ru-RU", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} ${currencyInfo.symbol}.`
      );
      return;
    }

    const cleanTarget = withdrawTarget.trim();
    if (cleanTarget.length < 8) {
      setCashierError(
        isQrSelected
          ? "Введите корректный адрес кошелька USDT (TON)."
          : "Введите корректный номер банковской карты."
      );
      return;
    }

    // Server / API validation of depositCurrency === withdrawCurrency
    setIsSubmittingWithdraw(true);
    try {
      const response = await fetch("/api/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numeric,
          withdrawCurrency: currency,
          depositCurrency,
          destination: cleanTarget,
          username: user.username,
          depositTotal: wagerState.depositTotal,
          wageredAmount: wagerState.wageredAmount,
        }),
      });
      const result = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setCashierError(
          result.error ?? getCurrencyMismatchMessage(depositCurrency)
        );
        setIsSubmittingWithdraw(false);
        return;
      }
    } catch {
      setCashierError("Ошибка проверки заявки на сервере. Попробуйте ещё раз.");
      setIsSubmittingWithdraw(false);
      return;
    }

    const ok = deductBalance(numeric, "withdraw");
    setIsSubmittingWithdraw(false);
    if (!ok) {
      setCashierError("Не удалось списать средства. Проверьте баланс.");
      return;
    }

    addTransaction({
      type: "withdraw",
      amount: numeric,
      currency,
      symbol: currencyInfo.symbol,
      methodLabel: channel.providerName,
      destination: cleanTarget,
      status: "Ожидает подтверждения",
    });

    setAmountInput("");
    setWithdrawTarget("");
    setCashierSuccess(
      `Заявка на вывод ${formatLimit(numeric, channel)} отправлена на подтверждение администратору!`
    );
    setTimeout(() => {
      setCashierSuccess(null);
      setCashierTab("history");
    }, 1300);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = login(loginIdentifier, loginPassword);
    if (!res.ok) {
      setAuthError(res.error ?? "Ошибка при входе в аккаунт.");
      return;
    }
    setLoginPassword("");
    setAuthModalOpen(false);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (regPassword.length < 8) {
      setAuthError("Пароль должен содержать минимум 8 символов.");
      return;
    }
    if (regPassword !== regConfirm) {
      setAuthError("Пароли не совпадают.");
      return;
    }
    const res = register(regUsername, regEmail, regPassword);
    if (!res.ok) {
      setAuthError(res.error ?? "Ошибка при регистрации.");
      return;
    }
    setRegPassword("");
    setRegConfirm("");
    setAuthModalOpen(false);
  };

  const handleSocialQuickAuth = (provider: SocialAuthProvider) => {
    setAuthError(null);
    // Real redirect to external provider authorization (Google / Steam / Telegram / Facebook)
    // No fake/local account is created on click
    window.location.href = `/api/auth/oauth/${provider}`;
  };

  const totalWonInCurrency = convertFromRub(user.totalWonRub);

  return (
    <>
      <ProfileModal />

      {/* Account Blocked Overlay (controlled via Telegram Admin Bot) */}
      {isAccountBlocked && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-rose-500/50 bg-[#120b18] p-6 text-center shadow-[0_0_60px_rgba(244,63,94,0.3)] space-y-3">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/40">
              <Lock className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-black uppercase tracking-wider text-white">
              Аккаунт ограничен
            </h3>
            <p className="text-xs leading-relaxed text-slate-300">
              Доступ к операциям и играм временно ограничен администратором GAMERU.
              {accountBlockReason ? (
                <>
                  <br />
                  <strong className="text-rose-300">Причина: {accountBlockReason}</strong>
                </>
              ) : null}
            </p>
          </div>
        </div>
      )}

      {/* Cashier Modal: Пополнение / Вывод / История */}
      {depositModalOpen && (
        <div
          onClick={() => {
            setCashierError(null);
            setDepositModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl border border-amber-400/30 bg-[#0c1428] p-5 sm:p-6 shadow-[0_0_55px_rgba(251,191,36,0.18)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-3">
                <img
                  src="/icons/wallet.png"
                  alt="Кошелёк"
                  className="h-10 w-10 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.35)]"
                />
                <div>
                  <h3 className="text-base font-black text-white">
                    {cashierTab === "withdraw"
                      ? "Вывод средств"
                      : cashierTab === "history"
                      ? "История операций"
                      : "Пополнение баланса"}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Текущий баланс:{" "}
                    <span className="font-bold text-amber-300">
                      {balance.toLocaleString("ru-RU", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      {currencyInfo.symbol} ({currency})
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCashierError(null);
                  setDepositModalOpen(false);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Cashier Tabs */}
            <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#080d1c] p-1">
              {[
                {
                  id: "deposit" as const,
                  label: "Пополнение",
                  icon: <ArrowDownLeft className="h-3.5 w-3.5" />,
                },
                {
                  id: "withdraw" as const,
                  label: "Вывод",
                  icon: <ArrowUpRight className="h-3.5 w-3.5" />,
                },
                {
                  id: "history" as const,
                  label: `История (${transactions.length})`,
                  icon: <History className="h-3.5 w-3.5" />,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCashierTab(tab.id);
                    setCashierError(null);
                    setCashierSuccess(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] sm:text-xs font-extrabold transition cursor-pointer ${
                    cashierTab === tab.id
                      ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {tab.icon}
                  <span className="truncate">{tab.label}</span>
                </button>
              ))}
            </div>

            {cashierSuccess ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <CheckCircle2 className="h-14 w-14 text-emerald-400 mb-3" />
                <p className="text-base font-extrabold text-white">{cashierSuccess}</p>
              </div>
            ) : cashierTab === "history" ? (
              <div className="mt-4 space-y-2.5 max-h-[52dvh] overflow-y-auto pr-1">
                {transactions.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-white/5 py-10 text-center">
                    <History className="mx-auto h-8 w-8 text-slate-500 mb-2" />
                    <p className="text-xs font-bold text-slate-300">
                      История операций пока пуста
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Ваши депозиты и заявки на вывод будут отображаться здесь.
                    </p>
                  </div>
                ) : (
                  transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0f1830] p-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            tx.type === "deposit"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-sky-500/15 text-sky-400"
                          }`}
                        >
                          {tx.type === "deposit" ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-white">
                            {tx.type === "deposit" ? "Пополнение" : "Вывод"} • {tx.methodLabel}
                          </p>
                          <p className="truncate text-[10px] text-slate-400">
                            {tx.createdAt}
                            {tx.destination ? ` • ${tx.destination}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p
                          className={`text-xs font-black tabular-nums ${
                            tx.type === "deposit" ? "text-emerald-400" : "text-amber-300"
                          }`}
                        >
                          {tx.type === "deposit" ? "+" : "-"}
                          {tx.amount.toLocaleString("ru-RU", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          {tx.symbol}
                        </p>
                        <p className="text-[10px] font-semibold text-slate-400">{tx.status}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <form
                onSubmit={cashierTab === "deposit" ? handleDepositSubmit : handleWithdrawSubmit}
                className="mt-4 space-y-4"
              >
                {/* Withdraw Currency Lock Notice + 100% Turnover & 1.70x Limit Card */}
                {cashierTab === "withdraw" && (
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-2.5 text-[11px] leading-relaxed text-amber-100">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                      <div>
                        <span className="font-extrabold text-amber-300">
                          Валюта вывода зафиксирована: {depositCurrency}.
                        </span>{" "}
                        Вывод средств доступен строго в валюте пополнения ({depositCurrency}) без кросс-валютного обмена.
                      </div>
                    </div>

                    {/* 100% Turnover & 1.70x Max Withdraw Limit Status */}
                    <div className="rounded-xl border border-white/10 bg-[#080f20] p-3 space-y-2 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold uppercase tracking-wider text-slate-300">
                          Оборот 100% (1x от депозита)
                        </span>
                        {wagerState.depositTotal <= 0 ? (
                          <span className="font-bold text-slate-400">Нет депозита</span>
                        ) : isTurnoverMet ? (
                          <span className="font-black text-emerald-400">
                            Выполнено 100%
                          </span>
                        ) : (
                          <span className="font-black text-amber-300">
                            {Math.min(
                              100,
                              Math.floor(
                                (wagerState.wageredAmount / wagerState.requiredTurnover) * 100
                              )
                            )}
                            %
                          </span>
                        )}
                      </div>

                      {wagerState.depositTotal > 0 && (
                        <>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isTurnoverMet
                                  ? "bg-gradient-to-r from-emerald-400 to-teal-400"
                                  : "bg-gradient-to-r from-amber-400 to-sky-400"
                              }`}
                              style={{
                                width: `${Math.min(
                                  100,
                                  (wagerState.wageredAmount / wagerState.requiredTurnover) * 100
                                )}%`,
                              }}
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-300">
                            <span>
                              Проставлено:{" "}
                              <strong className="text-white tabular-nums">
                                {wagerState.wageredAmount.toLocaleString("ru-RU", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}{" "}
                                /{" "}
                                {wagerState.requiredTurnover.toLocaleString("ru-RU", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}{" "}
                                {wagerState.currency}
                              </strong>
                            </span>
                            {!isTurnoverMet && (
                              <span className="text-amber-300 font-bold tabular-nums">
                                Осталось:{" "}
                                {remainingTurnover.toLocaleString("ru-RU", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}{" "}
                                {wagerState.currency}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px]">
                            <span className="text-slate-400">
                              Минимум для вывода (1.70x от депозита):
                            </span>
                            <strong className="font-black tabular-nums text-sky-300">
                              {minWithdrawByDeposit?.toLocaleString("ru-RU", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}{" "}
                              {wagerState.currency}
                            </strong>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Exactly 2 Payment Method Buttons: КАРТА and QR */}
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    Способ оплаты
                  </label>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    {/* Button 1: КАРТА (PNG asset) */}
                    <button
                      type="button"
                      onClick={handleSelectCardMethod}
                      aria-label="КАРТА"
                      className={`relative flex h-14 items-center justify-center rounded-xl px-2 transition cursor-pointer ${
                        cashierTab === "withdraw" && depositCurrency === "USD"
                          ? "opacity-40 grayscale"
                          : !isQrSelected
                          ? "scale-[1.02] drop-shadow-[0_0_16px_rgba(251,191,36,0.45)]"
                          : "opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src="/buttons/pay_card.png"
                        alt="КАРТА"
                        className="h-12 w-auto max-w-full object-contain"
                      />
                    </button>

                    {/* Button 2: QR-КОД (PNG asset) */}
                    <button
                      type="button"
                      onClick={handleSelectQrMethod}
                      aria-label="QR-КОД"
                      className={`relative flex h-14 items-center justify-center rounded-xl px-2 transition cursor-pointer ${
                        cashierTab === "withdraw" && depositCurrency !== "USD"
                          ? "opacity-40 grayscale"
                          : isQrSelected
                          ? "scale-[1.02] drop-shadow-[0_0_16px_rgba(251,191,36,0.45)]"
                          : "opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src="/buttons/pay_qr.png"
                        alt="QR-КОД"
                        className="h-12 w-auto max-w-full object-contain"
                      />
                    </button>
                  </div>

                  {/* When КАРТА is selected, allow switching RUB (Альфа-Банк) / AZN (Leobank) */}
                  {!isQrSelected && (
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectWithdrawOrDepositCurrency("RUB")}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-extrabold transition cursor-pointer ${
                          currency === "RUB"
                            ? "border-amber-400/70 bg-amber-400/15 text-amber-300"
                            : cashierTab === "withdraw" && depositCurrency !== "RUB"
                            ? "border-white/5 bg-white/[0.02] text-slate-500"
                            : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25"
                        }`}
                      >
                        {cashierTab === "withdraw" && depositCurrency !== "RUB" && (
                          <Lock className="h-3 w-3 shrink-0 text-slate-500" />
                        )}
                        <span>RUB (₽)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectWithdrawOrDepositCurrency("AZN")}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-extrabold transition cursor-pointer ${
                          currency === "AZN"
                            ? "border-amber-400/70 bg-amber-400/15 text-amber-300"
                            : cashierTab === "withdraw" && depositCurrency !== "AZN"
                            ? "border-white/5 bg-white/[0.02] text-slate-500"
                            : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25"
                        }`}
                      >
                        {cashierTab === "withdraw" && depositCurrency !== "AZN" && (
                          <Lock className="h-3 w-3 shrink-0 text-slate-500" />
                        )}
                        <span>AZN (₼)</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Deposit Requisites Box with QR Code (when QR selected) & Copy Button */}
                {cashierTab === "deposit" && (
                  <div className="rounded-xl border border-amber-400/25 bg-[#080f20] p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-300">
                        {channel.requisitLabel}
                      </span>
                      <span className="rounded-md bg-amber-400/15 px-2 py-0.5 text-[10px] font-black text-amber-300">
                        {channel.providerName}
                      </span>
                    </div>

                    {isQrSelected && (
                      <div className="flex flex-col items-center justify-center gap-2 py-1">
                        <div className="overflow-hidden rounded-2xl border-2 border-amber-400/45 bg-[#1b2938] p-2 shadow-[0_0_25px_rgba(251,191,36,0.18)]">
                          <img
                            src="/buttons/usdt_ton_qr.png?v=2"
                            alt="QR-код USDT (TON)"
                            className="h-44 w-44 object-contain rounded-xl"
                          />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Сканируйте QR-код для перевода USDT (TON)
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0d162c] px-3 py-2.5">
                      <code className="break-all font-mono text-xs sm:text-sm font-bold text-amber-200 select-all">
                        {channel.requisitDisplay}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyRequisit}
                        className={`flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-extrabold transition cursor-pointer ${
                          copied
                            ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-300"
                            : "border-amber-400/35 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25"
                        }`}
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Скопировано
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Копировать
                          </>
                        )}
                      </button>
                    </div>

                    {channel.note && (
                      <p className="text-[11px] leading-relaxed text-sky-300/90">
                        {channel.note}
                      </p>
                    )}

                    {/* Card-only Receipt / Check Upload Block (strictly RUB / AZN, hidden for USD) */}
                    {isCardDeposit && (
                      <div className="pt-1 border-t border-white/10 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-200">
                            Квитанция / чек об оплате картой{" "}
                            <span className="text-amber-300">*</span>
                          </span>
                          <span className="text-[10px] text-slate-400">
                            JPG / PNG до 8 МБ
                          </span>
                        </div>

                        <input
                          ref={receiptInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleReceiptFileChange}
                          className="hidden"
                        />

                        {receiptDataUrl ? (
                          <div className="flex items-center gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-2.5">
                            <img
                              src={receiptDataUrl}
                              alt="Предпросмотр чека"
                              className="h-12 w-12 shrink-0 rounded-lg border border-white/15 object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-extrabold text-emerald-200">
                                {receiptFileName || "Чек прикреплён"}
                              </p>
                              <p className="text-[10px] text-emerald-300/80">
                                Фото чека будет отправлено на проверку
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={clearReceiptFile}
                              aria-label="Удалить чек"
                              title="Удалить чек"
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-400/30 bg-rose-500/15 text-rose-300 transition hover:bg-rose-500/25 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => receiptInputRef.current?.click()}
                            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-amber-400/45 bg-amber-400/5 px-3 py-3 text-xs font-extrabold text-amber-200 transition hover:border-amber-300 hover:bg-amber-400/12 cursor-pointer"
                          >
                            <Upload className="h-4 w-4 text-amber-300 shrink-0" />
                            <span>Прикрепить фото чека / квитанции</span>
                            <ImageIcon className="h-3.5 w-3.5 text-amber-300/75 shrink-0" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Withdraw Recipient Field */}
                {cashierTab === "withdraw" && (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      {channel.withdrawFieldLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={withdrawTarget}
                      onChange={(e) => {
                        setWithdrawTarget(e.target.value);
                        setCashierError(null);
                      }}
                      placeholder={channel.withdrawPlaceholder}
                      className="h-11 w-full rounded-xl border border-white/15 bg-[#090f20] px-3.5 font-mono text-xs sm:text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                    />
                    {channel.note && (
                      <p className="text-[11px] leading-relaxed text-sky-300/90">
                        {channel.note}
                      </p>
                    )}
                  </div>
                )}

                {/* Quick Presets & Clean Empty Amount Input */}
                <div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold uppercase tracking-wider text-slate-300">
                      Сумма ({currency === "USD" ? "USD / $" : currency})
                    </span>
                    <span className="text-slate-400">
                      Лимит:{" "}
                      <strong className="text-amber-300">
                        {formatLimit(
                          cashierTab === "deposit" ? channel.depositMin : channel.withdrawMin,
                          channel
                        )}{" "}
                        –{" "}
                        {formatLimit(
                          cashierTab === "deposit" ? channel.depositMax : channel.withdrawMax,
                          channel
                        )}
                      </strong>
                    </span>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(cashierTab === "deposit"
                      ? channel.depositPresets
                      : channel.withdrawPresets
                    ).map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setAmountInput(String(amt));
                          setCashierError(null);
                        }}
                        className={`rounded-xl border py-2 text-xs font-extrabold transition cursor-pointer ${
                          amountInput !== "" && Number(amountInput) === amt
                            ? "border-sky-400 bg-sky-500/20 text-sky-200"
                            : "border-white/10 bg-[#121d38] text-slate-300 hover:border-white/25"
                        }`}
                      >
                        {formatLimit(amt, channel)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Amount Input (starts clean/empty) */}
                <div>
                  <input
                    type="number"
                    step="any"
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      setCashierError(null);
                    }}
                    placeholder={`Введите сумму (${formatLimit(
                      cashierTab === "deposit" ? channel.depositMin : channel.withdrawMin,
                      channel
                    )} – ${formatLimit(
                      cashierTab === "deposit" ? channel.depositMax : channel.withdrawMax,
                      channel
                    )})`}
                    className="h-11 w-full rounded-xl border border-white/15 bg-[#090f20] px-3.5 text-sm font-bold text-white placeholder-slate-500 outline-none focus:border-amber-400"
                  />
                </div>

                {/* Validation Error */}
                {cashierError && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2.5 text-xs font-semibold text-rose-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                    <span>{cashierError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={cashierTab === "withdraw" && isSubmittingWithdraw}
                  className="glow-gold h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {cashierTab === "deposit"
                    ? amountInput
                      ? `Подтвердить пополнение (${amountInput} ${currencyInfo.symbol})`
                      : "Подтвердить пополнение"
                    : amountInput
                    ? `Оформить вывод (${amountInput} ${currencyInfo.symbol})`
                    : "Оформить вывод"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Auth (Login / Register) & Profile Modal */}
      {authModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setAuthError(null);
              setAuthModalOpen(false);
            }
          }}
          className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-black/80 px-3 py-4 sm:flex sm:items-center sm:justify-center sm:p-4 sm:backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto my-2 sm:my-0 w-full max-w-md rounded-2xl border border-amber-400/30 bg-[#0c1428] p-5 sm:p-6 shadow-[0_0_50px_rgba(251,191,36,0.16)] sm:max-h-[92dvh] sm:overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
                  <User className="h-5 w-5" />
                </div>
                <h3 className="text-base font-black text-white">
                  {user.isLoggedIn ? "Профиль игрока" : "Вход / Регистрация"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setAuthModalOpen(false);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {user.isLoggedIn ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-[#111c36] p-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-sky-500 text-lg font-black text-slate-950">
                    {user.username.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-black text-white">
                        {user.username}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-300">
                        <Sparkles className="h-3 w-3" />
                        {user.vipLevel}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-400">{user.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
                    <p className="text-[10px] uppercase text-slate-400">Баланс</p>
                    <p className="mt-1 text-xs font-black text-amber-300">
                      {balance.toLocaleString("ru-RU", { maximumFractionDigits: 2 })}{" "}
                      {currencyInfo.symbol}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
                    <p className="text-[10px] uppercase text-slate-400">Спины</p>
                    <p className="mt-1 text-xs font-black text-sky-300">{user.totalSpins}</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
                    <p className="text-[10px] uppercase text-slate-400">Выигрыш</p>
                    <p className="mt-1 text-xs font-black text-emerald-400 flex items-center justify-center gap-1">
                      <Trophy className="h-3 w-3" />
                      {totalWonInCurrency.toLocaleString("ru-RU", {
                        maximumFractionDigits: 0,
                      })}{" "}
                      {currencyInfo.symbol}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalOpen(false);
                      setCashierTab("deposit");
                      setDepositModalOpen(true);
                    }}
                    className="flex-1 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950 hover:brightness-110 cursor-pointer"
                  >
                    Касса
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setAuthTab("login");
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Выйти
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#080d1c] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab("login");
                      setAuthError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                      authTab === "login"
                        ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Вход
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab("register");
                      setAuthError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                      authTab === "register"
                        ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Регистрация
                  </button>
                </div>

                {authError && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    <span>{authError}</span>
                  </div>
                )}

                {authTab === "login" ? (
                  <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="gameru-login-identifier"
                        className="text-xs font-bold text-slate-300"
                      >
                        Логин / Email / Телефон
                      </label>
                      <input
                        id="gameru-login-identifier"
                        name="username"
                        type="text"
                        inputMode="text"
                        autoComplete="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        required
                        placeholder="напр.: Alex_777 или player@gameru.ru"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        className="mt-1.5 h-11 sm:h-10 w-full select-text touch-manipulation rounded-xl border border-white/15 bg-[#090f20] px-3 text-base sm:text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="gameru-login-password"
                        className="text-xs font-bold text-slate-300"
                      >
                        Пароль
                      </label>
                      <input
                        id="gameru-login-password"
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        required
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="mt-1.5 h-11 sm:h-10 w-full select-text touch-manipulation rounded-xl border border-white/15 bg-[#090f20] px-3 text-base sm:text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                    <button
                      type="submit"
                      className="glow-gold h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 cursor-pointer"
                    >
                      Войти
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegisterSubmit} className="space-y-3">
                    <div>
                      <label
                        htmlFor="gameru-reg-username"
                        className="text-xs font-bold text-slate-300"
                      >
                        Имя пользователя (Ник)
                      </label>
                      <input
                        id="gameru-reg-username"
                        name="username"
                        type="text"
                        inputMode="text"
                        autoComplete="username"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        required
                        placeholder="напр.: GameruVIP"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        className="mt-1 h-11 sm:h-10 w-full select-text touch-manipulation rounded-xl border border-white/15 bg-[#090f20] px-3 text-base sm:text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="gameru-reg-email"
                        className="text-xs font-bold text-slate-300"
                      >
                        Email
                      </label>
                      <input
                        id="gameru-reg-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        required
                        placeholder="player@gameru.ru"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="mt-1 h-11 sm:h-10 w-full select-text touch-manipulation rounded-xl border border-white/15 bg-[#090f20] px-3 text-base sm:text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="gameru-reg-password"
                          className="text-xs font-bold text-slate-300"
                        >
                          Пароль (мин. 8)
                        </label>
                        <input
                          id="gameru-reg-password"
                          name="new-password"
                          type="password"
                          autoComplete="new-password"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          required
                          minLength={8}
                          placeholder="Минимум 8 символов"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="mt-1 h-11 sm:h-10 w-full select-text touch-manipulation rounded-xl border border-white/15 bg-[#090f20] px-3 text-base sm:text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="gameru-reg-confirm"
                          className="text-xs font-bold text-slate-300"
                        >
                          Повторите пароль
                        </label>
                        <input
                          id="gameru-reg-confirm"
                          name="confirm-password"
                          type="password"
                          autoComplete="new-password"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          required
                          minLength={8}
                          placeholder="••••••••"
                          value={regConfirm}
                          onChange={(e) => setRegConfirm(e.target.value)}
                          className="mt-1 h-11 sm:h-10 w-full select-text touch-manipulation rounded-xl border border-white/15 bg-[#090f20] px-3 text-base sm:text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="glow-gold mt-1 h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 cursor-pointer"
                    >
                      Создать аккаунт
                    </button>
                  </form>
                )}

                {/* Quick OAuth / Social Auth Buttons (Google, Steam, Telegram, Facebook) on BOTH tabs */}
                <div className="pt-1 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="h-px flex-1 bg-white/10" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {authTab === "login"
                        ? "Быстрый вход без пароля"
                        : "Быстрая регистрация без пароля"}
                    </span>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Google */}
                    <button
                      type="button"
                      onClick={() => handleSocialQuickAuth("google")}
                      className="flex h-10 items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#111b35] px-3 text-xs font-extrabold text-white transition hover:border-amber-400/50 hover:bg-[#162344] cursor-pointer"
                    >
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#EA4335"
                          d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                        />
                      </svg>
                      <span>Google</span>
                    </button>

                    {/* Steam */}
                    <button
                      type="button"
                      onClick={() => handleSocialQuickAuth("steam")}
                      className="flex h-10 items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#111b35] px-3 text-xs font-extrabold text-white transition hover:border-amber-400/50 hover:bg-[#162344] cursor-pointer"
                    >
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="#cbd5e1" aria-hidden="true">
                        <path d="M12 2a10 10 0 0 0-9.9 8.6l5.3 2.2a2.9 2.9 0 0 1 1.6-.5l2.4-3.5a3.8 3.8 0 1 1 3.8 3.9h-.1l-3.4 2.4a2.9 2.9 0 0 1-5.8.3L2.2 13.8A10 10 0 1 0 12 2zm3.2 4.6a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z" />
                      </svg>
                      <span>Steam</span>
                    </button>

                    {/* Telegram */}
                    <button
                      type="button"
                      onClick={() => handleSocialQuickAuth("telegram")}
                      className="flex h-10 items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#111b35] px-3 text-xs font-extrabold text-white transition hover:border-sky-400/55 hover:bg-[#162344] cursor-pointer"
                    >
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="#38bdf8" aria-hidden="true">
                        <path d="M21.9 4.3c.3-1.2-.5-1.7-1.5-1.3L2.7 9.8c-1.2.5-1.2 1.2-.2 1.5l4.5 1.4 10.5-6.6c.5-.3.9-.1.6.2L9.6 14l-.3 4.7c.5 0 .7-.2 1-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l2.9-14.4z" />
                      </svg>
                      <span>Telegram</span>
                    </button>

                    {/* Facebook */}
                    <button
                      type="button"
                      onClick={() => handleSocialQuickAuth("facebook")}
                      className="flex h-10 items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#111b35] px-3 text-xs font-extrabold text-white transition hover:border-blue-400/55 hover:bg-[#162344] cursor-pointer"
                    >
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="#60a5fa" aria-hidden="true">
                        <path d="M13.5 21.5v-8.2h2.8l.4-3.2h-3.2V8c0-.9.3-1.6 1.6-1.6h1.7V3.5c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7v8.2h3.3z" />
                      </svg>
                      <span>Facebook</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
