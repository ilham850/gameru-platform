"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { X, ChevronRight, Sparkles, Send } from "lucide-react";
import { useCasino, type NavSection } from "@/context/CasinoContext";

const SIDEBAR_ITEMS: {
  key: NavSection;
  label: string;
  buttonSrc: string;
  isBlankOverlay?: boolean;
}[] = [
  {
    key: "SLOTS",
    label: "СЛОТЫ",
    buttonSrc: "/buttons/nav_slots.png",
  },
  {
    key: "LIVE CASINO",
    label: "LIVE КАЗИНО",
    buttonSrc: "/buttons/nav_live.png",
  },
  {
    key: "PROMOTIONS",
    label: "АКЦИИ",
    buttonSrc: "/buttons/nav_blank.png",
    isBlankOverlay: true,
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
        className={`fixed left-0 top-20 bottom-0 z-30 flex w-60 flex-col border-r border-white/10 bg-[#090f1f]/95 backdrop-blur-xl transition-all duration-300 lg:sticky lg:top-20 lg:h-[calc(100dvh-5rem)] lg:shrink-0 ${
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
              <span className="absolute inset-0 flex items-center gap-2.5 px-5 py-3">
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
            const isActive =
              (item.key === "PROMOTIONS" && pathname === "/bonuses") ||
              (pathname === "/" && activeNav === item.key && item.key !== "PROMOTIONS");
            return (
              <button
                key={item.key}
                type="button"
                aria-label={item.label}
                onClick={() => handleNavClick(item.key)}
                className={`group relative flex w-full items-center justify-center transition-all duration-200 active:scale-[0.97] cursor-pointer ${
                  isActive
                    ? "scale-[1.02] drop-shadow-[0_0_18px_rgba(251,191,36,0.65)]"
                    : "opacity-92 hover:scale-[1.02] hover:opacity-100 hover:brightness-110 hover:drop-shadow-[0_0_14px_rgba(251,191,36,0.4)]"
                }`}
              >
                <img
                  src={item.buttonSrc}
                  alt={item.label}
                  draggable={false}
                  className="w-full h-auto object-contain pointer-events-none select-none"
                />
                {item.isBlankOverlay && (
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2.5 px-4">
                    <img
                      src="/buttons/icon_promo.png"
                      alt=""
                      draggable={false}
                      className="h-9 w-9 shrink-0 object-contain drop-shadow-[0_2px_8px_rgba(251,191,36,0.5)]"
                    />
                    <span className="bg-gradient-to-b from-[#fff7cc] via-[#fde047] to-[#ca8a04] bg-clip-text text-lg font-black uppercase tracking-wider text-transparent drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                      АКЦИИ
                    </span>
                  </span>
                )}
              </button>
            );
          })}

          {/* WHEEL (ЧАРХ) 3D Golden PNG Button -> opens dedicated /bonuses#wheel page */}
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
            className={`group relative flex w-full items-center justify-center transition-all duration-200 active:scale-[0.97] cursor-pointer ${
              pathname === "/bonuses"
                ? "scale-[1.02] drop-shadow-[0_0_18px_rgba(251,191,36,0.65)]"
                : "opacity-92 hover:scale-[1.02] hover:opacity-100 hover:brightness-110 hover:drop-shadow-[0_0_14px_rgba(251,191,36,0.4)]"
            }`}
          >
            <img
              src="/buttons/nav_wheel.png"
              alt="WHEEL"
              draggable={false}
              className="w-full h-auto object-contain pointer-events-none select-none"
            />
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
