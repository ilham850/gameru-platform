"use client";

import React from "react";
import Link from "next/link";
import { TrendingUp, X, Crown } from "lucide-react";
import { useCasino } from "@/context/CasinoContext";

export default function TopWinnersSidebar() {
  const { winners, sidebarOpen, setSidebarOpen } = useCasino();

  const totalDisplayed = winners.reduce((sum, w) => sum + w.amount, 0);

  return (
    <>
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/65 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed left-0 top-20 bottom-0 z-30 flex w-72 flex-col border-r border-white/10 bg-[#090f1f]/95 backdrop-blur-xl transition-all duration-300 lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] lg:shrink-0 ${
          sidebarOpen
            ? "translate-x-0 lg:w-72 lg:opacity-100"
            : "-translate-x-full lg:w-0 lg:overflow-hidden lg:border-r-0 lg:opacity-0"
        }`}
      >
        {/* Header with PNG Trophy Icon */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <img
              src="/buttons/icon_winners.png"
              alt="TOP WINNERS"
              className="h-9 w-9 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.35)]"
            />
            <div>
              <h2 className="text-xs font-black uppercase tracking-[0.14em] text-white">
                TOP WINNERS
              </h2>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-semibold">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                CANLI UDUŞLAR
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Paneli bağla"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Payout Summary */}
        <div className="mx-3 mt-3 rounded-xl border border-sky-400/20 bg-gradient-to-r from-sky-500/10 via-blue-600/10 to-amber-500/10 px-3 py-2.5">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-300">
            <span className="flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-sky-400" />
              Son uduş cəmi
            </span>
            <span className="text-amber-300 font-extrabold tabular-nums">
              {totalDisplayed.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              AZN
            </span>
          </div>
        </div>

        {/* Winners List */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
          {winners.map((winner, index) => (
            <Link
              key={winner.id}
              href={`/game/${winner.gameSlug}`}
              onClick={() => {
                if (window.innerWidth < 1024) setSidebarOpen(false);
              }}
              className={`animate-winner-in group flex items-center justify-between gap-2.5 rounded-xl border p-2.5 transition ${
                winner.isUser
                  ? "border-amber-400/50 bg-amber-500/10"
                  : "border-white/5 bg-[#0f172b]/80 hover:border-sky-400/35 hover:bg-[#14203b]"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${winner.avatarBg} text-xs font-black text-slate-950 shadow-md`}
                >
                  {winner.nickname.slice(0, 2).toUpperCase()}
                  {index === 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow">
                      <Crown className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-bold text-white group-hover:text-sky-300 transition">
                      {winner.nickname}
                    </span>
                    {winner.isUser && (
                      <span className="rounded bg-amber-400 px-1 py-0.5 text-[9px] font-black text-slate-950">
                        SƏN
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-slate-400">
                    {winner.gameTitle}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div className="text-xs font-black tabular-nums text-emerald-400">
                  +{winner.amount.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div className="text-[10px] font-semibold text-amber-300/80">
                  AZN • <span className="text-slate-500">{winner.timeAgo}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Bottom VIP Note */}
        <div className="border-t border-white/10 p-3">
          <div className="rounded-xl bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-sky-500/15 border border-amber-400/20 px-3 py-2 text-center">
            <p className="text-[11px] font-bold text-amber-300">
              İstənilən oyuna kliklə və şansını sına!
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Bütün uduşlar dərhal AZN balansına əlavə olunur
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
