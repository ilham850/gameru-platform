"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  X,
  ChevronRight,
  Sparkles,
  Send,
  Gamepad2,
  Spade,
  Gift,
  Disc3,
} from "lucide-react";
import { useCasino, type NavSection } from "@/context/CasinoContext";
import { GAMES } from "@/data/games";

const SIDEBAR_ITEMS: {
  key: NavSection;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}[] = [
  {
    key: "SLOTS",
    label: "СЛОТЫ",
    subtitle: `${GAMES.filter((g) => !g.categories.includes("Live Казино")).length}+ Видеослотов`,
    icon: Gamepad2,
  },
  {
    key: "LIVE CASINO",
    label: "LIVE КАЗИНО",
    subtitle: "Столы с живыми дилерами",
    icon: Spade,
    badge: "LIVE",
  },
  {
    key: "PROMOTIONS",
    label: "АКЦИИ",
    subtitle: "Бонусы и турниры",
    icon: Gift,
    badge: "VIP",
  },
];

export default function SidebarNav() {
  const {
    user,
    activeNav,
    setActiveNav,
    sidebarOpen,
    setSidebarOpen,
    setDepositModalOpen,
    setProfileModalOpen,
    setAuthModalOpen,
    setNotificationsOpen,
    activeDepositBonusStage,
  } = useCasino();

  const pathname = usePathname();
  const router = useRouter();

  const handleNavClick = (section: NavSection) => {
    setActiveNav(section);
    setProfileModalOpen(false);
    setNotificationsOpen(false);

    if (section === "PROMOTIONS") {
      // Close left sidebar and open dedicated /bonuses screen instead of scrolling to bottom
      setSidebarOpen(false);
      router.push("/bonuses");
      return;
    }

    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }

    if (pathname !== "/") {
      router.push("/");
      return;
    }

    const el = document.getElementById("game-catalog");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/65 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed left-0 top-16 md:top-20 bottom-0 z-30 flex h-[calc(100dvh-4rem)] md:h-[calc(100dvh-5rem)] w-60 max-w-[82vw] flex-col border-r border-white/10 bg-[#090f1f]/95 backdrop-blur-xl transition-transform duration-200 lg:sticky lg:top-20 lg:h-[calc(100dvh-5rem)] lg:max-w-none lg:shrink-0 lg:transition-all ${
          sidebarOpen
            ? "translate-x-0 lg:w-60 lg:opacity-100"
            : "-translate-x-full lg:w-0 lg:overflow-hidden lg:border-r-0 lg:opacity-0"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
          <span className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-300/90">
            Разделы
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Закрыть меню"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Top Sidebar Account Area: Profile block when logged in, or «Войти» button when logged out */}
        <div className="border-b border-white/10 p-3">
          {user.isLoggedIn ? (
            <button
              type="button"
              onClick={() => {
                setProfileModalOpen(true);
                if (typeof window !== "undefined" && window.innerWidth < 1024) {
                  setSidebarOpen(false);
                }
              }}
              aria-label={`Профиль ${user.username}`}
              className="group relative flex w-full items-center justify-center bg-transparent border-0 text-left transition-all duration-200 hover:scale-[1.02] hover:brightness-110 active:scale-[0.97] cursor-pointer"
            >
              <img
                src="/buttons/nav_blank.png"
                alt=""
                aria-hidden="true"
                draggable={false}
                className="w-full h-auto object-contain pointer-events-none select-none drop-shadow-[0_4px_14px_rgba(251,191,36,0.32)]"
              />
              <span className="absolute inset-0 flex items-center gap-2.5 px-[11%] py-[15%]">
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-amber-300/65 bg-gradient-to-br from-amber-400/20 to-sky-500/20 shadow-[0_0_10px_rgba(251,191,36,0.25)]">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.username}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-sm font-black text-amber-300">
                      {(user.username.trim()[0] || "G").toUpperCase()}
                    </span>
                  )}
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border border-[#0b1326] bg-emerald-400" />
                </span>

                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-xs font-black text-amber-50 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] transition group-hover:text-amber-300">
                    {user.username}
                  </span>
                  <span className="block truncate text-[10px] font-semibold text-amber-200/75 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    ID: {user.id}
                  </span>
                </span>

                <ChevronRight className="h-4 w-4 shrink-0 text-amber-300/80 transition group-hover:translate-x-0.5 group-hover:text-amber-200" />
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthModalOpen(true);
                if (typeof window !== "undefined" && window.innerWidth < 1024) {
                  setSidebarOpen(false);
                }
              }}
              aria-label="Войти"
              className="group flex w-full items-center justify-center transition-all duration-200 hover:scale-[1.03] hover:brightness-110 active:scale-[0.97] cursor-pointer"
            >
              <img
                src="/buttons/login_btn.png"
                alt="ВОЙТИ"
                draggable={false}
                className="h-12 w-full object-contain drop-shadow-[0_4px_14px_rgba(251,191,36,0.35)] pointer-events-none select-none"
              />
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-2.5 overflow-y-auto px-3 py-4">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              (item.key === "PROMOTIONS" && pathname === "/bonuses") ||
              (pathname === "/" && activeNav === item.key && item.key !== "PROMOTIONS");
            return (
              <button
                key={item.key}
                type="button"
                aria-label={item.label}
                onClick={() => handleNavClick(item.key)}
                className={`group flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-left transition-all cursor-pointer ${
                  isActive
                    ? "border-amber-400/45 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-sky-500/15 shadow-[0_0_20px_rgba(251,191,36,0.16)]"
                    : "border-white/5 bg-[#0e172c]/75 hover:border-amber-400/30 hover:bg-[#14203b]"
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${
                    isActive
                      ? "border-amber-300/60 bg-amber-400/20 text-amber-300"
                      : "border-white/10 bg-white/5 text-slate-300 group-hover:border-amber-400/35 group-hover:text-amber-300"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`truncate text-xs font-black tracking-wider ${
                        isActive ? "text-amber-300" : "text-white group-hover:text-amber-200"
                      }`}
                    >
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-black text-amber-300">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[10px] font-medium text-slate-400">
                    {item.subtitle}
                  </p>
                </div>

                <ChevronRight
                  className={`h-4 w-4 shrink-0 transition ${
                    isActive
                      ? "text-amber-300 translate-x-0.5"
                      : "text-slate-500 group-hover:text-slate-300"
                  }`}
                />
              </button>
            );
          })}

          {/* WHEEL (ЧАРХ) Bonus Button -> opens dedicated /bonuses#wheel page */}
          <button
            type="button"
            aria-label="WHEEL"
            onClick={() => {
              setActiveNav("PROMOTIONS");
              setProfileModalOpen(false);
              setNotificationsOpen(false);
              setSidebarOpen(false);
              router.push("/bonuses#wheel");
            }}
            className="group flex w-full items-center gap-3 rounded-2xl border border-amber-400/45 bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-amber-600/20 px-3 py-3 text-left shadow-[0_0_18px_rgba(251,191,36,0.16)] transition-all hover:border-amber-300 hover:brightness-110 cursor-pointer"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/70 bg-gradient-to-b from-amber-300 via-yellow-400 to-amber-600 text-slate-950 shadow transition-transform duration-200 group-hover:rotate-45">
              <Disc3 className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-black tracking-wider text-amber-300">
                  WHEEL
                </span>
                <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[8px] font-black uppercase text-slate-950">
                  24Ч
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-300">
                Бонусы и колесо фортуны
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-amber-300 transition group-hover:translate-x-0.5" />
          </button>
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2.5">
          {/* VIP Бонус / Акции */}
          <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/15 via-[#0f1830] to-sky-500/10 p-3.5 text-center space-y-2">
            <div className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3 w-3" />
              VIP Бонус / Акции
            </div>
            <p className="text-xs font-extrabold text-white">
              {activeDepositBonusStage
                ? `${activeDepositBonusStage.percent}% + ${activeDepositBonusStage.freeSpins} FS`
                : "Персональные бонусы"}
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setDepositModalOpen(true);
                  if (typeof window !== "undefined" && window.innerWidth < 1024) {
                    setSidebarOpen(false);
                  }
                }}
                className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 py-2 text-[11px] font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 cursor-pointer"
              >
                Получить VIP-бонус
              </button>
              <button
                type="button"
                onClick={() => handleNavClick("PROMOTIONS")}
                className="w-full rounded-xl border border-amber-400/30 bg-white/5 py-1.5 text-[10px] font-bold text-amber-200 transition hover:bg-amber-400/15 hover:text-amber-100 cursor-pointer"
              >
                Все акции и турниры
              </button>
            </div>
          </div>

          {/* Telegram поддержка (@sharmtu) directly under VIP Бонус / Акции */}
          <a
            href="https://t.me/sharmtu"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex w-full items-center gap-2.5 rounded-2xl border border-sky-400/35 bg-gradient-to-r from-sky-500/20 via-[#0e1b36] to-cyan-500/15 px-3.5 py-2.5 text-left transition-all hover:border-sky-300/70 hover:shadow-[0_0_20px_rgba(56,189,248,0.28)]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-400/20 text-sky-300 transition group-hover:scale-105 group-hover:bg-sky-400/30">
              <Send className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-black text-white group-hover:text-sky-200">
                Telegram поддержка
              </p>
              <p className="truncate text-[10px] font-semibold text-sky-300/85">
                @sharmtu • 24/7
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-sky-300/70 transition group-hover:translate-x-0.5 group-hover:text-sky-200" />
          </a>
        </div>
      </aside>
    </>
  );
}
