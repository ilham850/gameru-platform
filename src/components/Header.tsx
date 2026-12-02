"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, X, Wallet, ChevronDown, Check, Disc3 } from "lucide-react";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";
import NotificationsModal from "./NotificationsModal";

export default function Header() {
  const {
    balance,
    currency,
    setCurrency,
    currencyInfo,
    points,
    user,
    searchQuery,
    setSearchQuery,
    setSearchActive,
    setActiveNav,
    toggleSidebar,
    setDepositModalOpen,
    setAuthModalOpen,
    unreadNotificationsCount,
    notificationsOpen,
    setNotificationsOpen,
  } = useCasino();

  const pathname = usePathname();
  const router = useRouter();
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCurrencyOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (pathname !== "/" && value.trim().length > 0) {
      router.push("/");
    }
  };

  return (
    <>
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#080e1d]/95 backdrop-blur-xl">
      <div className="mx-auto grid h-20 max-w-[1920px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:px-5">
        {/* Left: Sidebar Toggle + Search Input */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Открыть или закрыть меню"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:border-amber-400/40 hover:bg-amber-500/10 hover:text-amber-300 cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Desktop/Tablet Search Input */}
          <div className="relative hidden md:block w-52 lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchActive(true)}
              onChange={(e) => {
                setSearchActive(true);
                handleSearchChange(e.target.value);
              }}
              placeholder="Поиск игр (Book of Gameru...)"
              className="h-10 w-full rounded-xl border border-white/10 bg-[#0d152a] pl-9 pr-8 text-xs text-slate-100 placeholder-slate-400 outline-none transition focus:border-amber-400/50 focus:ring-2 focus:ring-amber-500/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSearchActive(false);
                }}
                aria-label="Очистить поиск"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Center: GAMERU VIP CASINO PNG Logo */}
        <div className="flex items-center justify-center px-2">
          <Link
            href="/"
            onClick={() => setActiveNav("SLOTS")}
            aria-label="GAMERU VIP CASINO — Главная"
            className="group flex items-center justify-center select-none transition hover:scale-[1.03]"
          >
            <img
              src="/buttons/gameru_logo.png"
              alt="GAMERU VIP CASINO"
              className="h-12 sm:h-14 md:h-16 w-auto object-contain drop-shadow-[0_0_16px_rgba(251,191,36,0.3)] transition group-hover:drop-shadow-[0_0_24px_rgba(251,191,36,0.55)]"
            />
          </Link>
        </div>

        {/* Right: Notifications + Balance + Currency Dropdown + Deposit + Auth PNG Button */}
        <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-3">
          {/* Notifications Button (Left of Balance — Frameless Royal Gold Bell PNG) */}
          <button
            type="button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            aria-label="Уведомления"
            aria-expanded={notificationsOpen}
            title="Уведомления"
            className={`relative flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center bg-transparent border-0 transition-transform duration-200 hover:scale-110 active:scale-95 cursor-pointer ${
              notificationsOpen
                ? "scale-110 drop-shadow-[0_0_16px_rgba(251,191,36,0.85)]"
                : "drop-shadow-[0_0_10px_rgba(251,191,36,0.35)] hover:drop-shadow-[0_0_16px_rgba(251,191,36,0.7)]"
            }`}
          >
            <img
              src="/buttons/bell_icon.png"
              alt="Уведомления"
              className="h-9 w-9 sm:h-10 sm:w-10 object-contain pointer-events-none select-none"
            />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex min-w-[18px] h-[18px] items-center justify-center rounded-full border-2 border-[#080e1d] bg-gradient-to-r from-amber-400 to-rose-500 px-1 text-[9px] font-black leading-none text-white shadow-[0_0_10px_rgba(244,63,94,0.75)]">
                {unreadNotificationsCount > 99 ? "99+" : unreadNotificationsCount}
              </span>
            )}
          </button>

          {/* Balance + Currency Selector (only shown for authenticated user) */}
          {user.isLoggedIn && (
            <div ref={dropdownRef} className="relative hidden sm:flex shrink-0 items-center">
            <div className="flex items-center rounded-xl border border-amber-400/25 bg-[#0f1830] transition hover:border-amber-400/50">
              <button
                type="button"
                onClick={() => setDepositModalOpen(true)}
                className="flex items-center gap-2 py-2 pl-3 pr-2 cursor-pointer"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-400/15 text-amber-400">
                  <Wallet className="h-3.5 w-3.5" />
                </div>
                <div className="flex flex-col items-start leading-tight">
                  <span className="hidden lg:block text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                    Баланс
                  </span>
                  <span className="text-xs lg:text-sm font-extrabold tabular-nums text-amber-300 whitespace-nowrap">
                    {balance.toLocaleString("ru-RU", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    <span className="text-[11px] font-bold text-amber-400/90">
                      {currencyInfo.symbol}
                    </span>
                  </span>
                </div>
              </button>

              {/* Currency Dropdown Trigger */}
              <button
                type="button"
                onClick={() => setCurrencyOpen((v) => !v)}
                aria-label="Выбрать валюту"
                aria-expanded={currencyOpen}
                className="flex h-full items-center gap-1 border-l border-white/10 px-2.5 py-2.5 text-[11px] font-black text-amber-200 transition hover:bg-white/5 hover:text-amber-300 rounded-r-xl cursor-pointer"
              >
                <span>{currency}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-amber-300 transition-transform duration-200 ${
                    currencyOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            {/* Dropdown Menu: RUB, USD, AZN */}
            {currencyOpen && (
              <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-52 overflow-hidden rounded-2xl border border-amber-400/30 bg-[#0b1326]/95 p-1.5 shadow-[0_16px_45px_rgba(0,0,0,0.75)] backdrop-blur-xl">
                {CURRENCY_LIST.map((item) => {
                  const selected = item.code === currency;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        setCurrency(item.code);
                        setCurrencyOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition cursor-pointer ${
                        selected
                          ? "bg-amber-400/15 text-amber-300"
                          : "text-slate-200 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <div>
                        <p className="text-xs font-black tracking-wider">
                          {item.code}{" "}
                          <span className="text-amber-400">({item.symbol})</span>
                        </p>
                        <p className="text-[10px] text-slate-400">{item.name}</p>
                      </div>
                      {selected && <Check className="h-4 w-4 text-amber-400" />}
                    </button>
                  );
                })}

                {/* Live Points Row at the bottom of the Balance Dropdown */}
                <div className="mt-1 border-t border-white/10 px-3 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <img
                      src="/buttons/point_icon.png"
                      alt="Point"
                      className="h-5 w-5 shrink-0 object-contain drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]"
                    />
                    <span className="text-[11px] font-bold text-slate-300">
                      Очки (Point)
                    </span>
                  </div>
                  <span className="text-xs font-black tabular-nums text-amber-300">
                    {points.toLocaleString("ru-RU")}
                  </span>
                </div>

                {/* WHEEL (ЧАРХ) Bonus Button -> opens dedicated /bonuses page */}
                <div className="mt-1 border-t border-white/10 pt-1.5">
                  <Link
                    href="/bonuses#wheel"
                    onClick={() => {
                      setCurrencyOpen(false);
                      setActiveNav("PROMOTIONS");
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-400/45 bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-amber-600/20 px-3 py-2 text-left transition hover:border-amber-300 hover:brightness-110"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-300/60 bg-gradient-to-b from-amber-300 to-amber-600 text-slate-950 shadow">
                        <Disc3 className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 leading-tight">
                        <p className="truncate text-[11px] font-black tracking-wider text-amber-300">
                          WHEEL (ЧАРХ)
                        </p>
                        <p className="truncate text-[9px] font-bold text-slate-300">
                          Колесо бонусов
                        </p>
                      </div>
                    </div>
                    <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[8px] font-black uppercase text-slate-950">
                      24ч
                    </span>
                  </Link>
                </div>
              </div>
            )}
          </div>
          )}

          {/* Deposit PNG CTA */}
          <button
            type="button"
            onClick={() => setDepositModalOpen(true)}
            aria-label="Пополнить баланс"
            title="Пополнить баланс"
            className="flex min-h-[44px] h-11 sm:h-12 shrink-0 items-center justify-center rounded-xl transition hover:scale-[1.03] hover:brightness-110 active:scale-[0.98] cursor-pointer"
          >
            <img
              src="/buttons/deposit_btn.png"
              alt="Пополнить"
              className="h-11 sm:h-12 w-auto object-contain drop-shadow-[0_0_14px_rgba(251,191,36,0.35)]"
            />
          </button>

          {/* Auth PNG Button (RU) — hidden automatically once user is logged in */}
          {!user.isLoggedIn && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              aria-label="Вход / Регистрация"
              title="Вход / Регистрация"
              className="relative flex min-h-[44px] h-11 sm:h-12 shrink-0 items-center justify-center rounded-xl transition hover:scale-[1.03] hover:brightness-110 active:scale-[0.98] cursor-pointer"
            >
              <img
                src="/buttons/auth_btn.png?v=ru2"
                alt="Вход / Регистрация"
                className="h-11 sm:h-12 w-auto object-contain drop-shadow-[0_0_14px_rgba(251,191,36,0.32)]"
              />
            </button>
          )}
        </div>
      </div>

      {/* Mobile Search & Currency Row */}
      <div className="flex items-center gap-2 border-t border-white/5 px-3 py-2 md:hidden">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchActive(true)}
            onChange={(e) => {
              setSearchActive(true);
              handleSearchChange(e.target.value);
            }}
            placeholder="Поиск игр..."
            className="h-9 w-full rounded-xl border border-white/10 bg-[#0d152a] pl-9 pr-8 text-xs text-slate-100 placeholder-slate-400 outline-none focus:border-amber-400/50"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSearchActive(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Compact Mobile Currency Selector */}
        <select
          aria-label="Валюта"
          value={currency}
          onChange={(e) => setCurrency(e.target.value as "RUB" | "USD" | "AZN")}
          className="h-9 rounded-xl border border-amber-400/30 bg-[#0f1830] px-2.5 text-xs font-black text-amber-300 outline-none sm:hidden"
        >
          {CURRENCY_LIST.map((item) => (
            <option key={item.code} value={item.code} className="bg-[#0b1326] text-white">
              {item.code} ({item.symbol})
            </option>
          ))}
        </select>
      </div>
    </header>
    <NotificationsModal />
    </>
  );
}
