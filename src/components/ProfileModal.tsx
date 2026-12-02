"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  User,
  Camera,
  Copy,
  Check,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  LogOut,
  LogIn,
} from "lucide-react";
import { useCasino } from "@/context/CasinoContext";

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
    updateAvatar,
    logout,
    setAuthModalOpen,
  } = useCasino();

  const [historyTab, setHistoryTab] = useState<ProfileHistoryTab>("all");
  const [copiedId, setCopiedId] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const initialLetter = (user.username.trim()[0] || "G").toUpperCase();

  return (
    <div
      onClick={() => setProfileModalOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-amber-400/30 bg-[#0a1226] shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
      >
        {/* Top Close Row */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#0d1730] px-5 py-3.5">
          <span className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">
            Профиль
          </span>
          <button
            type="button"
            onClick={() => setProfileModalOpen(false)}
            aria-label="Закрыть профиль"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Top Center: Avatar + Nick + Muted ID */}
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-amber-400/60 bg-gradient-to-br from-amber-400/20 via-[#152242] to-sky-500/20 shadow-[0_0_24px_rgba(251,191,36,0.25)]">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.username}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-2xl font-black text-amber-300">
                    {initialLetter}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Загрузить фото профиля"
                title="Загрузить фото профиля"
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-[#0a1226] bg-amber-400 text-slate-950 shadow transition hover:scale-105 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>

            <h2 className="mt-3 text-xl font-black tracking-tight text-white">
              {user.username}
            </h2>

            <button
              type="button"
              onClick={handleCopyId}
              title="Скопировать ID"
              className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-slate-400 transition hover:border-white/20 hover:text-slate-200 cursor-pointer"
            >
              <span>ID: {user.id}</span>
              {copiedId ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 text-slate-500" />
              )}
            </button>

            <div className="mt-2.5 rounded-xl border border-amber-400/20 bg-[#0e1934] px-3.5 py-1.5 text-xs font-bold text-slate-300">
              Баланс:{" "}
              <span className="font-black tabular-nums text-amber-300">
                {balance.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                {currencyInfo.symbol} ({currency})
              </span>
            </div>
          </div>

          {/* Two Action Buttons in a Row: Left = Депозит, Right = Вывод */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setProfileModalOpen(false);
                openCashier("deposit");
              }}
              className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-xs sm:text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.3)] transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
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
              className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-sky-400/45 bg-gradient-to-r from-sky-500/20 to-indigo-500/20 text-xs sm:text-sm font-black uppercase tracking-wider text-sky-200 transition hover:border-sky-300 hover:bg-sky-500/30 active:scale-[0.98] cursor-pointer"
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>Вывод</span>
            </button>
          </div>

          {/* History Section with 3 Working Tabs: Общие / Депозиты / Выводы */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-amber-300" />
                <h3 className="text-xs font-black uppercase tracking-wider text-white">
                  История
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">
                Операций: {filteredHistory.length}
              </span>
            </div>

            {/* 3 Tabs */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#070d1c] p-1">
              {(
                [
                  { id: "all", label: "Общие" },
                  { id: "deposit", label: "Депозиты" },
                  { id: "withdraw", label: "Выводы" },
                ] as { id: ProfileHistoryTab; label: string }[]
              ).map((tab) => {
                const active = historyTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHistoryTab(tab.id)}
                    className={`rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                      active
                        ? "bg-gradient-to-r from-amber-400 to-sky-400 text-slate-950 shadow"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* History List */}
            <div className="max-h-[260px] space-y-2 overflow-y-auto pr-0.5">
              {filteredHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-8 text-center">
                  <User className="h-7 w-7 text-slate-600 mb-2" />
                  <p className="text-xs font-bold text-slate-300">
                    {historyTab === "deposit"
                      ? "Депозитов пока нет"
                      : historyTab === "withdraw"
                      ? "Заявок на вывод пока нет"
                      : "История операций пока пуста"}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Все пополнения и выводы с указанием валюты будут отображаться здесь.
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

          {/* Account Auth Footer Action */}
          <div className="border-t border-white/10 pt-3">
            {user.isLoggedIn ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setProfileModalOpen(false);
                }}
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
        </div>
      </div>
    </div>
  );
}
