"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, X, Wallet, Plus } from "lucide-react";
import { useCasino, type NavSection } from "@/context/CasinoContext";

const NAV_ITEMS: { key: NavSection; label: string; iconSrc: string }[] = [
  { key: "SLOTS", label: "SLOTS", iconSrc: "/buttons/icon_slots.png" },
  { key: "LIVE CASINO", label: "LIVE CASINO", iconSrc: "/buttons/icon_live.png" },
  { key: "PROMOTIONS", label: "PROMOTIONS", iconSrc: "/buttons/icon_promo.png" },
];

export default function Header() {
  const {
    balance,
    user,
    searchQuery,
    setSearchQuery,
    activeNav,
    setActiveNav,
    toggleSidebar,
    setDepositModalOpen,
    setAuthModalOpen,
  } = useCasino();

  const pathname = usePathname();
  const router = useRouter();

  const handleNavClick = (section: NavSection) => {
    setActiveNav(section);
    if (pathname !== "/") {
      router.push("/");
    } else if (section === "PROMOTIONS") {
      const el = document.getElementById("promotions-section");
      el?.scrollIntoView({ behavior: "smooth" });
    } else {
      const el = document.getElementById("game-catalog");
      el?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (pathname !== "/" && value.trim().length > 0) {
      router.push("/");
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#080e1d]/95 backdrop-blur-xl">
      <div className="mx-auto grid h-20 max-w-[1920px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:px-5">
        {/* Left: Sidebar Toggle + Nav + Search */}
        <div className="flex items-center gap-2 lg:gap-3 min-w-0">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Yan menyunu aç/bağla"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:border-amber-400/40 hover:bg-amber-500/10 hover:text-amber-300 cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Desktop Navigation with PNG Icons */}
          <nav className="hidden xl:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === "/" && activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.key)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold tracking-wider transition cursor-pointer ${
                    isActive
                      ? "border border-amber-400/40 bg-gradient-to-r from-amber-500/15 to-sky-500/15 text-white shadow-[0_0_15px_rgba(251,191,36,0.18)]"
                      : "border border-transparent text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <img
                    src={item.iconSrc}
                    alt={item.label}
                    className="h-6 w-6 shrink-0 object-contain"
                  />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Search Input */}
          <div className="relative hidden md:block w-36 lg:w-48 2xl:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Oyun axtar..."
              className="h-9 w-full rounded-xl border border-white/10 bg-[#0d152a] pl-9 pr-8 text-xs text-slate-100 placeholder-slate-400 outline-none transition focus:border-amber-400/50 focus:ring-2 focus:ring-amber-500/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Axtarışı təmizlə"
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
            aria-label="GAMERU VIP CASINO Ana Səhifə"
            className="group flex items-center justify-center select-none transition hover:scale-[1.03]"
          >
            <img
              src="/buttons/gameru_logo.png"
              alt="GAMERU VIP CASINO"
              className="h-12 sm:h-14 md:h-16 w-auto object-contain drop-shadow-[0_0_16px_rgba(251,191,36,0.3)] transition group-hover:drop-shadow-[0_0_24px_rgba(251,191,36,0.55)]"
            />
          </Link>
        </div>

        {/* Right: Balance (AZN) + Deposit + Auth PNG Button */}
        <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-2.5">
          {/* Balance Pill */}
          <button
            type="button"
            onClick={() => setDepositModalOpen(true)}
            className="hidden sm:flex items-center gap-2 rounded-xl border border-amber-400/25 bg-[#0f1830] px-2.5 py-1.5 lg:px-3.5 lg:py-2 transition hover:border-amber-400/50 cursor-pointer"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-400/15 text-amber-400">
              <Wallet className="h-3.5 w-3.5" />
            </div>
            <div className="flex flex-col items-start leading-tight">
              <span className="hidden lg:block text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                Balans
              </span>
              <span className="text-xs lg:text-sm font-extrabold tabular-nums text-amber-300">
                {balance.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                <span className="text-[10px] font-bold text-amber-400/90">AZN</span>
              </span>
            </div>
          </button>

          {/* Deposit CTA */}
          <button
            type="button"
            onClick={() => setDepositModalOpen(true)}
            className="glow-gold flex h-9 sm:h-10 items-center gap-1 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.8]" />
            <span>Depozit</span>
          </button>

          {/* Daxil ol / Qeydiyyat PNG Button */}
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            aria-label={
              user.isLoggedIn
                ? `Profil: ${user.username}`
                : "Daxil ol / Qeydiyyat"
            }
            title={
              user.isLoggedIn
                ? `Profil (${user.username})`
                : "Daxil ol / Qeydiyyat"
            }
            className="relative flex h-10 sm:h-11 items-center justify-center rounded-xl transition hover:scale-[1.03] hover:brightness-110 active:scale-[0.98] cursor-pointer"
          >
            <img
              src="/buttons/auth_btn.png"
              alt="Daxil ol / Qeydiyyat"
              className="h-10 sm:h-11 w-auto object-contain drop-shadow-[0_0_12px_rgba(251,191,36,0.28)]"
            />
            {user.isLoggedIn && (
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-[#080e1d] bg-emerald-400 shadow" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Nav + Search Bar */}
      <div className="flex flex-wrap items-center gap-2 border-t border-white/5 px-3 py-2 xl:hidden">
        <div className="flex items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === "/" && activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.key)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold tracking-wider transition cursor-pointer ${
                  isActive
                    ? "bg-gradient-to-r from-amber-500/20 to-sky-500/20 text-white border border-amber-400/30"
                    : "bg-white/5 text-slate-300"
                }`}
              >
                <img
                  src={item.iconSrc}
                  alt={item.label}
                  className="h-4 w-4 shrink-0 object-contain"
                />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="relative flex-1 min-w-[150px] md:hidden">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Oyun axtar..."
            className="h-8 w-full rounded-lg border border-white/10 bg-[#0d152a] pl-8 pr-7 text-xs text-slate-100 placeholder-slate-400 outline-none focus:border-amber-400/50"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
