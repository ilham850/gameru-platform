"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, X, Wallet, ChevronDown, Check } from "lucide-react";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";
import NotificationsModal from "./NotificationsModal";

const ONLINE_STORAGE_KEY = "gameru_online_players_v1";

function getOnlineBand(now: Date): { min: number; max: number; base: number } {
  const h = now.getHours();
  const frac = now.getMinutes() / 60;

  // 01:00 – 07:00: Night (150 – 240)
  if (h >= 1 && h < 7) {
    const progress = (h - 1 + frac) / 6;
    const base = Math.round(198 - 28 * Math.sin(progress * Math.PI));
    return { min: 150, max: 240, base };
  }
  // 07:00 – 12:00: Morning (350 – 650)
  if (h >= 7 && h < 12) {
    const progress = (h - 7 + frac) / 5;
    const base = Math.round(375 + progress * 250);
    return { min: 350, max: 650, base };
  }
  // 12:00 – 19:00: Daytime & Peak (920 – 1020, centered around 950–1000)
  if (h >= 12 && h < 19) {
    const progress = (h - 12 + frac) / 7;
    const base = Math.round(955 + 38 * Math.sin(progress * Math.PI));
    return { min: 920, max: 1020, base };
  }
  // 19:00 – 01:00: Evening (650 – 900)
  const eveningHour = h >= 19 ? h - 19 : 5;
  const progress = (eveningHour + frac) / 6;
  const base = Math.round(880 - progress * 210);
  return { min: 650, max: 900, base };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function useLiveOnlinePlayers(): number | null {
  const [onlineCount, setOnlineCount] = useState<number | null>(null);

  useEffect(() => {
    const now = new Date();
    const initialBand = getOnlineBand(now);
    let initial = clamp(
      initialBand.base + Math.floor(Math.random() * 25) - 12,
      initialBand.min,
      initialBand.max
    );

    try {
      const raw = window.localStorage.getItem(ONLINE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { count?: number; updatedAt?: number };
        if (
          typeof parsed.count === "number" &&
          typeof parsed.updatedAt === "number" &&
          Date.now() - parsed.updatedAt < 10 * 60 * 1000 &&
          parsed.count >= initialBand.min &&
          parsed.count <= initialBand.max
        ) {
          initial = Math.round(parsed.count);
        }
      }
      window.localStorage.setItem(
        ONLINE_STORAGE_KEY,
        JSON.stringify({ count: initial, updatedAt: Date.now() })
      );
    } catch {
      // ignore storage errors
    }

    setOnlineCount(initial);

    let timerId: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const scheduleTick = () => {
      const delayMs = 4000 + Math.floor(Math.random() * 4001); // 4–8 seconds
      timerId = setTimeout(() => {
        if (cancelled) return;
        setOnlineCount((prev) => {
          const band = getOnlineBand(new Date());
          const current = prev ?? band.base;
          const step = 1 + Math.floor(Math.random() * 5); // ±1..5

          let next: number;
          if (current < band.min) {
            next = Math.min(band.min, current + step);
          } else if (current > band.max) {
            next = Math.max(band.max, current - step);
          } else {
            // Slight mean reversion toward current hour's natural base
            const bias = (band.base - current) / Math.max(1, (band.max - band.min) * 0.5);
            const upProb = clamp(0.5 + bias * 0.22, 0.25, 0.75);
            const dir = Math.random() < upProb ? 1 : -1;
            next = clamp(current + dir * step, band.min, band.max);
          }

          try {
            window.localStorage.setItem(
              ONLINE_STORAGE_KEY,
              JSON.stringify({ count: next, updatedAt: Date.now() })
            );
          } catch {
            // ignore
          }
          return next;
        });
        scheduleTick();
      }, delayMs);
    };

    scheduleTick();

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, []);

  return onlineCount;
}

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
  const onlinePlayers = useLiveOnlinePlayers();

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
      <div className="mx-auto flex h-16 max-w-[1920px] items-center justify-between gap-1.5 px-2 sm:px-4 md:grid md:h-20 md:grid-cols-[1fr_auto_1fr] md:gap-2 md:px-5">
        {/* Left: Sidebar Toggle + Mobile Logo (< md) + Desktop Search Input (md+) */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 md:gap-3 min-w-0">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Открыть или закрыть меню"
            className="flex h-8 w-8 sm:h-9 sm:w-9 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:border-amber-400/40 hover:bg-amber-500/10 hover:text-amber-300 cursor-pointer"
          >
            <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          {/* Compact Mobile Logo (< md): cleanly sits right of menu toggle with zero overlap */}
          <Link
            href="/"
            onClick={() => setActiveNav("SLOTS")}
            aria-label="GAMERU VIP CASINO — Главная"
            className="group flex shrink-0 items-center justify-center select-none transition hover:scale-[1.03] md:hidden"
          >
            <img
              src="/buttons/gameru_logo.png"
              alt="GAMERU VIP CASINO"
              className="h-8 sm:h-11 w-auto object-contain drop-shadow-[0_0_12px_rgba(251,191,36,0.3)]"
            />
          </Link>

          {/* Desktop/Tablet Search Input */}
          <div className="relative hidden md:block w-44 lg:w-60 xl:w-72 shrink-0">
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

          {/* Desktop/Tablet Live Online Players Badge (Right of Search) */}
          {onlinePlayers !== null && (
            <div
              title={`Онлайн: ${onlinePlayers.toLocaleString("ru-RU")} игроков`}
              aria-label={`Онлайн: ${onlinePlayers} игроков`}
              className="hidden md:inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-amber-400/20 bg-white/5 px-3 backdrop-blur-md shadow-[0_0_16px_rgba(16,185,129,0.08)] select-none"
            >
              <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              </span>
              <span className="text-[11px] font-bold tracking-wide text-slate-300 whitespace-nowrap">
                <span className="hidden lg:inline text-slate-400">Онлайн: </span>
                <span className="font-extrabold tabular-nums text-amber-200">
                  {onlinePlayers.toLocaleString("ru-RU")}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* Center: Desktop GAMERU VIP CASINO PNG Logo (md+) */}
        <div className="hidden md:flex items-center justify-center px-2">
          <Link
            href="/"
            onClick={() => setActiveNav("SLOTS")}
            aria-label="GAMERU VIP CASINO — Главная"
            className="group flex items-center justify-center select-none transition hover:scale-[1.03]"
          >
            <img
              src="/buttons/gameru_logo.png"
              alt="GAMERU VIP CASINO"
              className="h-14 lg:h-16 w-auto object-contain drop-shadow-[0_0_16px_rgba(251,191,36,0.3)] transition group-hover:drop-shadow-[0_0_24px_rgba(251,191,36,0.55)]"
            />
          </Link>
        </div>

        {/* Right: Notifications + Balance + Currency Dropdown + Deposit + Auth PNG Button */}
        <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2 lg:gap-3">
          {/* Notifications Button (Left of Balance — Frameless Royal Gold Bell PNG) */}
          <button
            type="button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            aria-label="Уведомления"
            aria-expanded={notificationsOpen}
            title="Уведомления"
            className={`relative flex h-7 w-7 sm:h-9 sm:w-9 md:h-11 md:w-11 shrink-0 items-center justify-center bg-transparent border-0 transition-transform duration-200 hover:scale-110 active:scale-95 cursor-pointer ${
              notificationsOpen
                ? "scale-110 drop-shadow-[0_0_16px_rgba(251,191,36,0.85)]"
                : "drop-shadow-[0_0_10px_rgba(251,191,36,0.35)] hover:drop-shadow-[0_0_16px_rgba(251,191,36,0.7)]"
            }`}
          >
            <img
              src="/buttons/bell_icon.png"
              alt="Уведомления"
              className="h-6 w-6 sm:h-8 sm:w-8 md:h-10 md:w-10 object-contain pointer-events-none select-none"
            />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex min-w-[15px] h-[15px] sm:min-w-[18px] sm:h-[18px] items-center justify-center rounded-full border-2 border-[#080e1d] bg-gradient-to-r from-amber-400 to-rose-500 px-1 text-[8px] sm:text-[9px] font-black leading-none text-white shadow-[0_0_10px_rgba(244,63,94,0.75)]">
                {unreadNotificationsCount > 99 ? "99+" : unreadNotificationsCount}
              </span>
            )}
          </button>

          {/* Balance + Currency Selector (only shown for authenticated user) */}
          {user.isLoggedIn && (
            <div ref={dropdownRef} className="relative hidden sm:flex shrink-0 items-center">
            <div className="relative flex h-9 md:h-11 lg:h-12 min-w-[176px] md:min-w-[196px] lg:min-w-[214px] items-center justify-between px-4 lg:px-5 transition duration-200 hover:brightness-110">
              <img
                src="/buttons/balance_frame.png?v=1"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none drop-shadow-[0_0_14px_rgba(251,191,36,0.32)]"
              />
              <button
                type="button"
                onClick={() => setDepositModalOpen(true)}
                className="relative z-10 flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2 py-1 pr-2 cursor-pointer"
              >
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-300">
                  <Wallet className="h-3.5 w-3.5" />
                </div>
                <div className="flex min-w-0 flex-col items-start leading-none">
                  <span className="hidden lg:block text-[8px] font-bold uppercase tracking-wider text-amber-200/75 mb-0.5">
                    БАЛАНС
                  </span>
                  <span className="text-xs lg:text-[13px] font-extrabold tabular-nums text-amber-200 whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    {balance.toLocaleString("ru-RU", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    <span className="text-[11px] font-bold text-amber-400">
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
                className="relative z-10 flex h-7 shrink-0 items-center gap-1 border-l border-amber-300/25 pl-2 pr-0.5 text-[10px] sm:text-[11px] font-black text-amber-200 transition hover:text-amber-300 cursor-pointer"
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
                      <img
                        src="/buttons/icon_wheel.png"
                        alt="WHEEL"
                        className="h-7 w-7 shrink-0 object-contain drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]"
                      />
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

          {/* Deposit PNG CTA (RU) */}
          <button
            type="button"
            onClick={() => setDepositModalOpen(true)}
            aria-label="Депозит"
            title="Депозит"
            className="flex h-7 sm:h-9 md:h-11 lg:h-12 shrink-0 items-center justify-center bg-transparent border-0 transition-transform duration-200 hover:scale-[1.03] hover:brightness-110 active:scale-[0.97] cursor-pointer"
          >
            <img
              src="/buttons/deposit_btn.png?v=ru2"
              alt="Депозит"
              className="h-7 sm:h-9 md:h-11 lg:h-12 w-auto object-contain pointer-events-none select-none drop-shadow-[0_0_14px_rgba(251,191,36,0.38)]"
            />
          </button>

          {/* Auth PNG Button (RU) — hidden automatically once user is logged in */}
          {!user.isLoggedIn && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              aria-label="Вход / Регистрация"
              title="Вход / Регистрация"
              className="relative flex h-7 sm:h-9 md:h-11 lg:h-12 shrink-0 items-center justify-center bg-transparent border-0 transition hover:scale-[1.03] hover:brightness-110 active:scale-[0.97] cursor-pointer"
            >
              <img
                src="/buttons/auth_btn.png?v=ru2"
                alt="Вход / Регистрация"
                className="h-7 sm:h-9 md:h-11 lg:h-12 w-auto object-contain pointer-events-none select-none drop-shadow-[0_0_14px_rgba(251,191,36,0.32)]"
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

        {/* Compact Mobile Live Online Players Badge (Right of Search) */}
        {onlinePlayers !== null && (
          <div
            title={`Онлайн: ${onlinePlayers.toLocaleString("ru-RU")} игроков`}
            aria-label={`Онлайн: ${onlinePlayers} игроков`}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-amber-400/20 bg-white/5 px-2.5 backdrop-blur-md select-none"
          >
            <span className="relative flex h-2 w-2 shrink-0 items-center justify-center">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            </span>
            <span className="text-[11px] font-extrabold tabular-nums text-amber-200 whitespace-nowrap">
              {onlinePlayers.toLocaleString("ru-RU")}
            </span>
          </div>
        )}

        {/* Compact Mobile Balance Frame (logged in) or Currency Selector */}
        {user.isLoggedIn ? (
          <div className="relative flex h-10 shrink-0 items-center gap-1.5 px-3.5 sm:hidden">
            <img
              src="/buttons/balance_frame.png?v=1"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none drop-shadow-[0_0_10px_rgba(251,191,36,0.28)]"
            />
            <button
              type="button"
              onClick={() => setDepositModalOpen(true)}
              className="relative z-10 flex items-center gap-1 text-[11px] font-extrabold tabular-nums text-amber-200 whitespace-nowrap cursor-pointer"
            >
              <Wallet className="h-3 w-3 text-amber-300 shrink-0" />
              <span>
                {balance.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                {currencyInfo.symbol}
              </span>
            </button>
            <select
              aria-label="Валюта"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as "RUB" | "USD" | "AZN")}
              className="relative z-10 border-l border-amber-300/25 bg-transparent pl-1.5 text-[10px] font-black text-amber-300 outline-none cursor-pointer"
            >
              {CURRENCY_LIST.map((item) => (
                <option key={item.code} value={item.code} className="bg-[#0b1326] text-white">
                  {item.code}
                </option>
              ))}
            </select>
          </div>
        ) : (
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
        )}
      </div>
    </header>
    <NotificationsModal />
    </>
  );
}
