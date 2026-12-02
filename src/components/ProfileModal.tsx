"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Copy,
  Check,
  ArrowDownLeft,
  ArrowUpRight,
  Gift,
  Ticket,
  History,
  Settings,
  Send,
  ChevronRight,
  ChevronLeft,
  LogOut,
  LogIn,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useCasino } from "@/context/CasinoContext";

type ProfileView = "main" | "history" | "promocode" | "settings";
type ProfileHistoryTab = "all" | "deposit" | "withdraw";

export default function ProfileModal() {
  const {
    user,
    balance,
    currency,
    currencyInfo,
    transactions,
    profileModalOpen,
    setProfileModalOpen,
    openCashier,
    setActiveNav,
    updateProfile,
    logout,
    setAuthModalOpen,
  } = useCasino();

  const router = useRouter();
  const [activeView, setActiveView] = useState<ProfileView>("main");
  const [historyTab, setHistoryTab] = useState<ProfileHistoryTab>("all");
  const [copiedId, setCopiedId] = useState(false);

  // Bonus code state
  const [promoCode, setPromoCode] = useState("");
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Settings state
  const [editNick, setEditNick] = useState(user.username);
  const [editEmail, setEditEmail] = useState(user.email);
  const [settingsMsg, setSettingsMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (profileModalOpen) {
      setActiveView("main");
      setPromoMsg(null);
      setSettingsMsg(null);
      setEditNick(user.username);
      setEditEmail(user.email);
    }
  }, [profileModalOpen, user.username, user.email]);

  useEffect(() => {
    if (!profileModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [profileModalOpen, setProfileModalOpen]);

  const filteredHistory = useMemo(() => {
    if (historyTab === "deposit") {
      return transactions.filter((tx) => tx.type === "deposit");
    }
    if (historyTab === "withdraw") {
      return transactions.filter((tx) => tx.type === "withdraw");
    }
    return transactions;
  }, [transactions, historyTab]);

  if (!profileModalOpen) return null;

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(user.id);
    } catch {
      // ignore
    }
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleActivatePromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoCode.trim().toUpperCase();
    if (code.length < 3) {
      setPromoMsg({ ok: false, text: "Введите корректный бонус-код." });
      return;
    }
    setPromoMsg({
      ok: false,
      text: `Бонус-код «${code}» не найден или срок его действия истёк.`,
    });
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateProfile(editNick, editEmail);
    if (!res.ok) {
      setSettingsMsg({ ok: false, text: res.error ?? "Ошибка сохранения." });
      return;
    }
    setSettingsMsg({ ok: true, text: "Личные данные успешно обновлены!" });
  };

  return (
    <div
      onClick={() => setProfileModalOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-amber-400/30 bg-[#091124] shadow-[0_26px_80px_rgba(0,0,0,0.88)]"
      >
        {/* Header: Nick + ID with Copy + Close Button (NO avatar / photo upload) */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 bg-[#0d1730] px-5 py-4">
          <div className="min-w-0 flex-1">
            {activeView !== "main" ? (
              <button
                type="button"
                onClick={() => {
                  setActiveView("main");
                  setPromoMsg(null);
                  setSettingsMsg(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300 transition hover:text-amber-200 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Назад в профиль</span>
              </button>
            ) : (
              <>
                <h2 className="truncate text-lg font-black tracking-tight text-white">
                  {user.username}
                </h2>
                <button
                  type="button"
                  onClick={handleCopyId}
                  title="Скопировать ID"
                  className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-slate-400 transition hover:border-amber-400/35 hover:text-slate-200 cursor-pointer"
                >
                  <span>ID: {user.id}</span>
                  {copiedId ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3 text-slate-500" />
                  )}
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setProfileModalOpen(false)}
            aria-label="Закрыть профиль"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5 space-y-4">
          {activeView === "main" && (
            <>
              {/* Balance Card + Two Buttons (Депозит / Вывод) */}
              <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-[#121f40] via-[#0e1833] to-[#0a1226] p-4 shadow-[0_10px_30px_rgba(0,0,0,0.45)] space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Основной баланс
                  </span>
                  <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-black text-amber-300">
                    {currency}
                  </span>
                </div>

                <p className="text-2xl sm:text-3xl font-black tabular-nums text-amber-300">
                  {balance.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <span className="text-lg font-bold text-amber-400/90">
                    {currencyInfo.symbol}
                  </span>
                </p>

                <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileModalOpen(false);
                      openCashier("deposit");
                    }}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.28)] transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
                  >
                    <ArrowDownLeft className="h-4 w-4" />
                    <span>Депозит</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileModalOpen(false);
                      openCashier("withdraw");
                    }}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 text-xs font-black uppercase tracking-wider text-sky-200 transition hover:border-sky-300 hover:bg-sky-500/25 active:scale-[0.98] cursor-pointer"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                    <span>Вывод</span>
                  </button>
                </div>
              </div>

              {/* 5 Clean Menu Cards (NO Takas, NO VIP Loyalty Program, NO Bahis geçmişi) */}
              <div className="space-y-2">
                {/* 1. Бонусы */}
                <button
                  type="button"
                  onClick={() => {
                    setProfileModalOpen(false);
                    setActiveNav("PROMOTIONS");
                    router.push("/");
                    setTimeout(() => {
                      document
                        .getElementById("promotions-section")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }, 100);
                  }}
                  className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-[#0e1832] px-3.5 py-3 text-left transition hover:border-amber-400/45 hover:bg-[#132042] cursor-pointer"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                    <Gift className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-extrabold text-white group-hover:text-amber-300 transition">
                      Бонусы
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      Бесплатные вращения и предложения
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-amber-300" />
                </button>

                {/* 2. Бонус-коды */}
                <button
                  type="button"
                  onClick={() => setActiveView("promocode")}
                  className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-[#0e1832] px-3.5 py-3 text-left transition hover:border-amber-400/45 hover:bg-[#132042] cursor-pointer"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300">
                    <Ticket className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-extrabold text-white group-hover:text-amber-300 transition">
                      Бонус-коды
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      Активация промокода
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-amber-300" />
                </button>

                {/* 3. История платежей */}
                <button
                  type="button"
                  onClick={() => setActiveView("history")}
                  className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-[#0e1832] px-3.5 py-3 text-left transition hover:border-amber-400/45 hover:bg-[#132042] cursor-pointer"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                    <History className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-extrabold text-white group-hover:text-amber-300 transition">
                      История платежей
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      Статусы пополнений и выводов
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-amber-300" />
                </button>

                {/* 4. Настройки */}
                <button
                  type="button"
                  onClick={() => setActiveView("settings")}
                  className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-[#0e1832] px-3.5 py-3 text-left transition hover:border-amber-400/45 hover:bg-[#132042] cursor-pointer"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                    <Settings className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-extrabold text-white group-hover:text-amber-300 transition">
                      Настройки
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      Редактирование личных данных
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-amber-300" />
                </button>

                {/* 5. Поддержка 24/7 */}
                <a
                  href="https://t.me/sharmtu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex w-full items-center gap-3 rounded-2xl border border-sky-400/25 bg-gradient-to-r from-sky-500/12 via-[#0e1832] to-cyan-500/10 px-3.5 py-3 text-left transition hover:border-sky-300/60 hover:bg-[#132042]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-400/20 text-sky-300">
                    <Send className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-extrabold text-white group-hover:text-sky-200 transition">
                      Поддержка 24/7
                    </p>
                    <p className="truncate text-[11px] text-sky-300/80">
                      Telegram @sharmtu
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-sky-300/70 transition group-hover:translate-x-0.5 group-hover:text-sky-200" />
                </a>
              </div>

              {/* Logout / Login Button */}
              <div className="border-t border-white/10 pt-3">
                {user.isLoggedIn ? (
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-extrabold text-rose-300 transition hover:bg-rose-500/20 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Выйти из аккаунта</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileModalOpen(false);
                      setAuthModalOpen(true);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/15 py-2.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/25 cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Войти или зарегистрироваться</span>
                  </button>
                )}
              </div>
            </>
          )}

          {/* Sub-view: История платежей */}
          {activeView === "history" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-wider text-white">
                  История платежей
                </h3>
                <span className="text-[11px] font-semibold text-slate-400">
                  Всего: {filteredHistory.length}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#070d1c] p-1">
                {(
                  [
                    { id: "all", label: "Общие" },
                    { id: "deposit", label: "Депозиты" },
                    { id: "withdraw", label: "Выводы" },
                  ] as { id: ProfileHistoryTab; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHistoryTab(tab.id)}
                    className={`rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                      historyTab === tab.id
                        ? "bg-gradient-to-r from-amber-400 to-sky-400 text-slate-950 shadow"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2 max-h-[54dvh] overflow-y-auto pr-0.5">
                {filteredHistory.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-10 text-center">
                    <History className="mx-auto h-7 w-7 text-slate-600 mb-2" />
                    <p className="text-xs font-bold text-slate-300">
                      {historyTab === "deposit"
                        ? "Депозитов пока нет"
                        : historyTab === "withdraw"
                        ? "Заявок на вывод пока нет"
                        : "История платежей пока пуста"}
                    </p>
                  </div>
                ) : (
                  filteredHistory.map((tx) => {
                    const isDeposit = tx.type === "deposit";
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0e1730] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              isDeposit
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-sky-500/15 text-sky-400"
                            }`}
                          >
                            {isDeposit ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-white">
                              {isDeposit ? "Депозит" : "Вывод"} • {tx.methodLabel}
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
                              isDeposit ? "text-emerald-400" : "text-amber-300"
                            }`}
                          >
                            {isDeposit ? "+" : "-"}
                            {tx.amount.toLocaleString("ru-RU", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            {tx.currency}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-400">
                            {tx.status}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Sub-view: Бонус-коды */}
          {activeView === "promocode" && (
            <form onSubmit={handleActivatePromo} className="space-y-3.5">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-white">
                  Активация бонус-кода
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Введите промокод для получения фриспинов или бонуса на баланс.
                </p>
              </div>

              <input
                type="text"
                value={promoCode}
                onChange={(e) => {
                  setPromoCode(e.target.value);
                  setPromoMsg(null);
                }}
                placeholder="Например: GAMERU2026"
                className="h-11 w-full rounded-xl border border-white/15 bg-[#070d1c] px-3.5 text-sm font-bold uppercase tracking-wider text-white placeholder-slate-500 outline-none focus:border-amber-400"
              />

              {promoMsg && (
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    promoMsg.ok
                      ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                      : "border-rose-500/35 bg-rose-500/15 text-rose-200"
                  }`}
                >
                  {promoMsg.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                  <span>{promoMsg.text}</span>
                </div>
              )}

              <button
                type="submit"
                className="glow-gold h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 cursor-pointer"
              >
                Активировать код
              </button>
            </form>
          )}

          {/* Sub-view: Настройки */}
          {activeView === "settings" && (
            <form onSubmit={handleSaveSettings} className="space-y-3.5">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-white">
                  Настройки профиля
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Редактирование личных данных вашего аккаунта.
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300">
                  Имя пользователя (Ник)
                </label>
                <input
                  type="text"
                  required
                  value={editNick}
                  onChange={(e) => {
                    setEditNick(e.target.value);
                    setSettingsMsg(null);
                  }}
                  className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#070d1c] px-3 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300">Email</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => {
                    setEditEmail(e.target.value);
                    setSettingsMsg(null);
                  }}
                  className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#070d1c] px-3 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>

              {settingsMsg && (
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    settingsMsg.ok
                      ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                      : "border-rose-500/35 bg-rose-500/15 text-rose-200"
                  }`}
                >
                  {settingsMsg.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                  <span>{settingsMsg.text}</span>
                </div>
              )}

              <button
                type="submit"
                className="glow-gold h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 cursor-pointer"
              >
                Сохранить изменения
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
