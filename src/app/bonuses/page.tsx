"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
  Gift,
  Ticket,
  User,
  AlertCircle,
  CheckCircle2,
  ArrowDownLeft,
} from "lucide-react";
import { useCasino } from "@/context/CasinoContext";

export default function BonusesPage() {
  const {
    openCashier,
    setProfileModalOpen,
    user,
    setAuthModalOpen,
    activeDepositBonusStage,
    userBonuses,
  } = useCasino();

  const [promoCode, setPromoCode] = useState("");
  const [promoFeedback, setPromoFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = promoCode.trim().toUpperCase();
    if (clean.length < 3) {
      setPromoFeedback({ ok: false, text: "Введите корректный бонус-код." });
      return;
    }
    setPromoFeedback({
      ok: false,
      text: `Бонус-код «${clean}» не найден или срок его действия истёк.`,
    });
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Navigation & Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/25 bg-gradient-to-r from-[#101a36] via-[#0d162e] to-[#0a1124] p-4 sm:p-5">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-extrabold text-slate-200 transition hover:border-amber-400/50 hover:bg-amber-400/10 hover:text-amber-300"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>На главную</span>
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <img
                src="/buttons/icon_promo.png"
                alt="Бонусы"
                className="h-7 w-7 shrink-0 object-contain"
              />
              <h1 className="truncate text-lg sm:text-2xl font-black tracking-tight text-white">
                Бонусы и акции
              </h1>
            </div>
            <p className="text-xs text-slate-400">
              Депозитные бонусы по этапам и персональные награды от администратора
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user.isLoggedIn ? (
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-extrabold text-slate-200 transition hover:border-amber-400/45 hover:text-amber-300 cursor-pointer"
            >
              <User className="h-4 w-4" />
              <span>Профиль</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/25 cursor-pointer"
            >
              <span>Войти</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openCashier("deposit")}
            className="glow-gold inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-4 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 cursor-pointer"
          >
            <span>Депозит</span>
          </button>
        </div>
      </div>

      {/* Sequential Deposit Bonus Card (ONLY current unlocked stage is displayed: 1st -> 2nd -> 3rd) */}
      {activeDepositBonusStage && (
        <section className="space-y-3">
          <h2 className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">
            Доступный бонус на депозит
          </h2>
          <div className="rounded-3xl border border-amber-400/35 bg-gradient-to-br from-amber-500/18 via-[#101a36] to-[#0a1224] p-5 sm:p-6 shadow-[0_18px_50px_rgba(0,0,0,0.5)]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2.5 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{activeDepositBonusStage.badge}</span>
                </div>

                <h3 className="text-xl sm:text-2xl font-black text-white">
                  {activeDepositBonusStage.title}
                </h3>

                <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                  {activeDepositBonusStage.description}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-black text-amber-300">
                    +{activeDepositBonusStage.percent}% к депозиту
                  </span>
                  <span className="rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-black text-sky-300">
                    +{activeDepositBonusStage.freeSpins} FS
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => openCashier("deposit")}
                  className="glow-gold inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-6 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
                >
                  <ArrowDownLeft className="h-4 w-4" />
                  <span>Получить с депозитом</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Personal FS / Bonus Funds Granted by Administrator or Confirmed Deposit Stages */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-black uppercase tracking-[0.18em] text-sky-300">
            Ваши персональные бонусы и FS
          </h2>
          <span className="text-[11px] font-semibold text-slate-400">
            Начислено: {userBonuses.length}
          </span>
        </div>

        {userBonuses.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {userBonuses.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-sky-400/25 bg-gradient-to-br from-sky-500/12 via-[#0f1933] to-[#0a1224] p-4 space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                      {item.badge}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">
                      {item.createdAt}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-black text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {item.description}
                  </p>
                </div>

                <Link
                  href="/game/golden-olympus"
                  className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-amber-400/35 bg-amber-400/10 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/20"
                >
                  Перейти к играм
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#0b1326]/70 px-4 py-8 text-center">
            <Gift className="h-8 w-8 text-slate-500 mb-2" />
            <p className="text-xs sm:text-sm font-bold text-slate-200">
              Персональных бонусов и FS пока нет
            </p>
            <p className="mt-1 max-w-md text-[11px] text-slate-400">
              Назначенные администратором фриспины и бонусные средства, а также награды за подтверждённые депозиты появятся здесь автоматически.
            </p>
          </div>
        )}
      </section>

      {/* Promo Code Activation Card */}
      <div className="rounded-2xl border border-white/10 bg-[#0c1428] p-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-white">
              Активация бонус-кода
            </h2>
            <p className="text-xs text-slate-400">
              Есть промокод GAMERU? Введите его ниже для активации награды.
            </p>
          </div>
        </div>

        <form
          onSubmit={handlePromoSubmit}
          className="mt-4 flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="text"
            value={promoCode}
            onChange={(e) => {
              setPromoCode(e.target.value);
              setPromoFeedback(null);
            }}
            placeholder="Введите промокод..."
            className="h-11 flex-1 rounded-xl border border-white/15 bg-[#070d1c] px-3.5 text-sm font-bold uppercase tracking-wider text-white placeholder-slate-500 outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            className="h-11 rounded-xl bg-gradient-to-r from-amber-400 to-sky-400 px-6 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 cursor-pointer"
          >
            Активировать
          </button>
        </form>

        {promoFeedback && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
              promoFeedback.ok
                ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                : "border-rose-500/35 bg-rose-500/15 text-rose-200"
            }`}
          >
            {promoFeedback.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span>{promoFeedback.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}
