"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { X, ChevronRight, Sparkles } from "lucide-react";
import { useCasino, type NavSection } from "@/context/CasinoContext";
import { GAMES } from "@/data/games";

const SIDEBAR_ITEMS: {
  key: NavSection;
  label: string;
  subtitle: string;
  iconSrc: string;
  badge?: string;
}[] = [
  {
    key: "SLOTS",
    label: "SLOTS",
    subtitle: `${GAMES.filter((g) => !g.categories.includes("Live Casino")).length}+ Video Slot`,
    iconSrc: "/buttons/icon_slots.png",
  },
  {
    key: "LIVE CASINO",
    label: "LIVE CASINO",
    subtitle: "Canlı Diler Masaları",
    iconSrc: "/buttons/icon_live.png",
    badge: "LIVE",
  },
  {
    key: "PROMOTIONS",
    label: "PROMOTIONS",
    subtitle: "Bonuslar & Turnirlər",
    iconSrc: "/buttons/icon_promo.png",
    badge: "VIP",
  },
];

export default function SidebarNav() {
  const {
    activeNav,
    setActiveNav,
    sidebarOpen,
    setSidebarOpen,
    setDepositModalOpen,
  } = useCasino();

  const pathname = usePathname();
  const router = useRouter();

  const handleNavClick = (section: NavSection) => {
    setActiveNav(section);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }

    if (pathname !== "/") {
      router.push("/");
      return;
    }

    if (section === "PROMOTIONS") {
      const el = document.getElementById("promotions-section");
      el?.scrollIntoView({ behavior: "smooth" });
    } else {
      const el = document.getElementById("game-catalog");
      el?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/65 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed left-0 top-20 bottom-0 z-30 flex w-60 flex-col border-r border-white/10 bg-[#090f1f]/95 backdrop-blur-xl transition-all duration-300 lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] lg:shrink-0 ${
          sidebarOpen
            ? "translate-x-0 lg:w-60 lg:opacity-100"
            : "-translate-x-full lg:w-0 lg:overflow-hidden lg:border-r-0 lg:opacity-0"
        }`}
      >
        {/* Top Sidebar Header (especially handy on mobile drawer) */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
          <span className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-300/90">
            Bölmələr
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Menyunu bağla"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Vertical Navigation Links */}
        <nav className="flex-1 space-y-2.5 overflow-y-auto px-3 py-4">
          {SIDEBAR_ITEMS.map((item) => {
            const isActive = pathname === "/" && activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.key)}
                className={`group flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-left transition-all cursor-pointer ${
                  isActive
                    ? "border-amber-400/45 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-sky-500/15 shadow-[0_0_20px_rgba(251,191,36,0.16)]"
                    : "border-white/5 bg-[#0e172c]/75 hover:border-amber-400/30 hover:bg-[#14203b]"
                }`}
              >
                <img
                  src={item.iconSrc}
                  alt={item.label}
                  className="h-10 w-10 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.28)] transition-transform duration-200 group-hover:scale-105"
                />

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
        </nav>

        {/* Compact Bottom Promo Card */}
        <div className="border-t border-white/10 p-3">
          <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/15 via-[#0f1830] to-sky-500/10 p-3.5 text-center space-y-2">
            <div className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3 w-3" />
              VIP Bonus
            </div>
            <p className="text-xs font-extrabold text-white">
              200% İlk Depozit Bonusu
            </p>
            <button
              type="button"
              onClick={() => setDepositModalOpen(true)}
              className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 py-2 text-[11px] font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 cursor-pointer"
            >
              Bonusu Al
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
