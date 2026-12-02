"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
  Zap,
  Trophy,
  Gift,
  Ticket,
  User,
  AlertCircle,
  CheckCircle2,
  Play,
} from "lucide-react";
import { useCasino } from "@/context/CasinoContext";

const BONUS_OFFERS = [
  {
    id: "welcome-200",
    badge: "ПРИВЕТСТВЕННЫЙ VIP",
    title: "200% Бонус на первый депозит",
    desc: "Пополните баланс в RUB, AZN или USD и получите до 200% бонуса + 100 фриспинов в популярном слоте Book of Gameru.",
    cta: "Активировать с депозитом",
    action: "deposit" as const,
    icon: Sparkles,
    iconColor: "text-amber-300",
    border: "border-amber-400/30",
    bg: "from-amber-500/18 via-[#0f1933] to-[#0a1224]",
  },
  {
    id: "cashback-15",
    badge: "ЕЖЕНЕДЕЛЬНЫЙ КЭШБЭК",
    title: "15% Безлимитный VIP-кэшбэк",
    desc: "Каждый понедельник до 15% возвращаются напрямую на ваш баланс в выбранной валюте без скрытых ограничений.",
    cta: "Пополнить баланс",
    action: "deposit" as const,
    icon: Zap,
    iconColor: "text-sky-300",
    border: "border-sky-400/30",
    bg: "from-sky-500/18 via-[#0f1933] to-[#0a1224]",
  },
  {
    id: "slot-league",
    badge: "VIP ТУРНИР",
    title: "5 000 000 ₽ Слот-лига GAMERU",
    desc: "Вращайте барабаны в слотах каталога, набирайте турнирные очки и делите призовой фонд среди Топ-100 игроков недели.",
    cta: "Перейти в Golden Olympus",
    action: "game" as const,
    href: "/game/golden-olympus",
    icon: Trophy,
    iconColor: "text-fuchsia-300",
    border: "border-fuchsia-400/30",
    bg: "from-fuchsia-500/18 via-[#0f1933] to-[#0a1224]",
  },
  {
    id: "olympus-fs",
    badge: "ФРИСПИНЫ",
    title: "15 Free Spins и молнии Зевса до 100x",
    desc: "Ловите 4+ символа Олимпа на сетке 6×5 в GOLDEN OLYMPUS и активируйте накопительный множитель молний.",
    cta: "Играть в Golden Olympus",
    action: "game" as const,
    href: "/game/golden-olympus",
    icon: Gift,
    iconColor: "text-emerald-300",
    border: "border-emerald-400/30",
    bg: "from-emerald-500/15 via-[#0f1933] to-[#0a1224]",
  },
];

export default function BonusesPage() {
  const { openCashier, setProfileModalOpen, user, setAuthModalOpen } = useCasino();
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
              VIP-предложения, фриспины, кэшбэк и турниры GAMERU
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

      {/* Bonus & VIP Offers Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {BONUS_OFFERS.map((offer) => {
          const IconComp = offer.icon;
          return (
            <div
              key={offer.id}
              className={`flex flex-col justify-between rounded-2xl border ${offer.border} bg-gradient-to-br ${offer.bg} p-5 shadow-[0_14px_38px_rgba(0,0,0,0.45)]`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white">
                    {offer.badge}
                  </span>
                  <IconComp className={`h-5 w-5 ${offer.iconColor}`} />
                </div>
                <h2 className="text-base sm:text-lg font-black text-white">
                  {offer.title}
                </h2>
                <p className="text-xs sm:text-[13px] leading-relaxed text-slate-300">
                  {offer.desc}
                </p>
              </div>

              <div className="mt-5">
                {offer.action === "game" && offer.href ? (
                  <Link
                    href={offer.href}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/15 text-xs font-extrabold text-amber-200 transition hover:border-amber-300 hover:bg-amber-400/25"
                  >
                    <Play className="h-3.5 w-3.5 fill-amber-200" />
                    <span>{offer.cta}</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => openCashier("deposit")}
                    className="h-10 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 cursor-pointer"
                  >
                    {offer.cta}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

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
