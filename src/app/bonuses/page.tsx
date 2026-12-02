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
import {
  CURRENCIES,
  POINTS_REWARD_USD,
  POINTS_TARGET,
  useCasino,
} from "@/context/CasinoContext";
import BonusWheel from "@/components/BonusWheel";

export default function BonusesPage() {
  const {
    openCashier,
    setProfileModalOpen,
    user,
    setAuthModalOpen,
    activeDepositBonusStage,
    userBonuses,
    points,
    exchangePoints,
    promoFs,
    currency,
    currencyInfo,
  } = useCasino();

  const [exchangeFeedback, setExchangeFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const aznPerUsd = CURRENCIES.AZN.rateFromRub / CURRENCIES.USD.rateFromRub; // 1.70
  const targetAzn = Number((POINTS_REWARD_USD * aznPerUsd).toFixed(2));
  const currentUsdValue = Number(
    ((points / POINTS_TARGET) * POINTS_REWARD_USD).toFixed(2)
  );
  const currentAznValue = Number((currentUsdValue * aznPerUsd).toFixed(2));
  const currentSelectedValue = Number(
    (
      (currentUsdValue / CURRENCIES.USD.rateFromRub) *
      currencyInfo.rateFromRub
    ).toFixed(2)
  );
  const pointsPercent = Math.min(
    100,
    Math.floor((points / POINTS_TARGET) * 100)
  );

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

      {/* Wheel of Fortune (WHEEL / ЧАРХ) */}
      <BonusWheel />

      {/* Active Promo Free Spins (FS) Tracker: FRUIT BLAZE DELUXE Only, 15x/30x Wager, $5/$10 & $20/$30 Caps */}
      {promoFs && promoFs.status !== "completed" && (
        <section className="rounded-3xl border border-amber-400/40 bg-gradient-to-br from-[#162040] via-[#0e162e] to-[#090f20] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.5)] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-400/15 px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-amber-300">
                <Sparkles className="h-3 w-3" />
                <span>
                  {promoFs.status === "spinning"
                    ? `АКТИВНЫЕ ФРИСПИНЫ: ${promoFs.remainingSpins} / ${promoFs.packageSpins} FS`
                    : `ОТЫГРЫШ ВЕЙДЖЕРА FS (${promoFs.wagerMultiplier}x)`}
                </span>
              </span>
              <h2 className="mt-1.5 text-base sm:text-lg font-black text-white">
                Пакет {promoFs.packageSpins} FS — только в слоте FRUIT BLAZE DELUXE
              </h2>
              <p className="text-xs text-slate-300">
                Вейджер выигрыша: <b className="text-amber-300">{promoFs.wagerMultiplier}x</b> • Макс. после вейджера:{" "}
                <b className="text-emerald-300">${promoFs.maxPostWagerUsd}</b> • Макс. лимит выигрыша:{" "}
                <b className="text-sky-300">${promoFs.maxTotalWinUsd}</b> • Покупка бонуса (100x) за FS-выигрыш запрещена.
              </p>
            </div>

            <Link
              href="/game/fruit-blaze-deluxe"
              className="glow-gold inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 px-5 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110"
            >
              <span>Играть в FRUIT BLAZE DELUXE</span>
            </Link>
          </div>

          {promoFs.status === "wagering" && promoFs.wagerRequiredUsd > 0 && (
            <div className="space-y-1.5">
              <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-[#060b18]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.floor((promoFs.wagerCompletedUsd / promoFs.wagerRequiredUsd) * 100)
                    )}%`,
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-300">
                <span>
                  Выигрыш FS: <b className="text-amber-300">${promoFs.fsRawWinUsd.toFixed(2)}</b>
                </span>
                <span>
                  Отыграно вейджера:{" "}
                  <b className="text-emerald-300">
                    ${promoFs.wagerCompletedUsd.toFixed(2)} / ${promoFs.wagerRequiredUsd.toFixed(2)}
                  </b>
                </span>
              </div>
            </div>
          )}
        </section>
      )}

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
                  href="/game/fruit-blaze-deluxe"
                  className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-amber-400/35 bg-amber-400/10 text-xs font-extrabold text-amber-200 transition hover:bg-amber-400/20"
                >
                  Отыграть в FRUIT BLAZE DELUXE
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

      {/* Bottom Points Accumulation Progress Block (1200 point = 8 USD / AZN) */}
      <section className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-[#111c3a] via-[#0c152c] to-[#091022] p-5 shadow-[0_14px_38px_rgba(0,0,0,0.45)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src="/buttons/point_icon.png"
              alt="Point"
              className="h-10 w-10 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.55)]"
            />
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                Накопление очков (Point)
              </h2>
              <p className="text-xs text-slate-400">
                За каждую победу в играх начисляется +1 point
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-right">
            <img
              src="/buttons/point_icon.png"
              alt="Point"
              className="h-5 w-5 shrink-0 object-contain"
            />
            <span className="text-xs font-black tabular-nums text-amber-300">
              {points.toLocaleString("ru-RU")} / {POINTS_TARGET.toLocaleString("ru-RU")} point
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-[#070d1c]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-sky-400 shadow-[0_0_12px_rgba(251,191,36,0.65)] transition-all duration-300"
              style={{ width: `${pointsPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-slate-400">
              Прогресс: <strong className="text-white tabular-nums">{pointsPercent}%</strong>
            </span>
            <span className="text-amber-300 tabular-nums">
              Осталось: {Math.max(0, POINTS_TARGET - points).toLocaleString("ru-RU")} point
            </span>
          </div>
        </div>

        {/* Conversion Rate & Current Value (USD + AZN + Selected Currency) */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#070d1c]/80 px-3.5 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Курс обмена очков
            </p>
            <p className="mt-1 text-xs sm:text-sm font-black tabular-nums text-white">
              {POINTS_TARGET} point ={" "}
              <span className="text-amber-300">
                {POINTS_REWARD_USD.toFixed(2)} $ (USD)
              </span>{" "}
              ≈{" "}
              <span className="text-sky-300">
                {targetAzn.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                ₼ (AZN)
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#070d1c]/80 px-3.5 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Ваши накопленные очки в валюте
            </p>
            <p className="mt-1 text-xs sm:text-sm font-black tabular-nums text-emerald-300">
              {currentUsdValue.toLocaleString("ru-RU", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              $ •{" "}
              {currentAznValue.toLocaleString("ru-RU", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              ₼
              {currency !== "USD" && currency !== "AZN" && (
                <span className="text-amber-300">
                  {" "}
                  •{" "}
                  {currentSelectedValue.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  {currencyInfo.symbol}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Self-Exchange 1200 point -> Balance (with mandatory 100% turnover) */}
        <div className="pt-1 space-y-2.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-relaxed text-slate-400">
              Обмен доступен от <strong className="text-amber-300">{POINTS_TARGET} point</strong>.
              Конвертированные средства требуют обязательного 100% оборота ставок перед выводом.
            </p>
            <button
              type="button"
              disabled={points < POINTS_TARGET}
              onClick={() => {
                const res = exchangePoints();
                if (!res.ok) {
                  setExchangeFeedback({
                    ok: false,
                    text: res.error ?? "Не удалось выполнить обмен.",
                  });
                } else {
                  setExchangeFeedback({
                    ok: true,
                    text: `Обмен выполнен! На баланс зачислено +${res.credited?.toLocaleString(
                      "ru-RU",
                      { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                    )} ${res.symbol} (${res.currency}). Для вывода необходимо выполнить 100% оборот.`,
                  });
                }
              }}
              className="glow-gold h-11 shrink-0 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-sky-400 px-5 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              {points >= POINTS_TARGET
                ? `Обменять ${POINTS_TARGET} point`
                : `Нужно ${POINTS_TARGET} point`}
            </button>
          </div>

          {exchangeFeedback && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                exchangeFeedback.ok
                  ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                  : "border-rose-500/35 bg-rose-500/15 text-rose-200"
              }`}
            >
              {exchangeFeedback.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              )}
              <span>{exchangeFeedback.text}</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
