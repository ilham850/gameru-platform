"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Sparkles, SearchX, Trophy, Zap } from "lucide-react";
import { GAMES, GAME_CATEGORIES, type GameCategory } from "@/data/games";
import { useCasino } from "@/context/CasinoContext";
import GameCard from "@/components/GameCard";

export default function GameCatalog() {
  const { searchQuery, setSearchQuery, activeNav, setDepositModalOpen } = useCasino();
  const [selectedCategory, setSelectedCategory] = useState<"Hamısı" | GameCategory>("Hamısı");

  // Sync top navbar selection with catalog category
  useEffect(() => {
    if (activeNav === "LIVE CASINO") {
      setSelectedCategory("Live Casino");
    } else if (activeNav === "SLOTS" && selectedCategory === "Live Casino") {
      setSelectedCategory("Hamısı");
    }
  }, [activeNav, selectedCategory]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAMES.filter((game) => {
      const matchesCategory =
        selectedCategory === "Hamısı" || game.categories.includes(selectedCategory);
      const matchesQuery =
        q.length === 0 ||
        game.title.toLowerCase().includes(q) ||
        game.provider.toLowerCase().includes(q) ||
        game.categories.some((c) => c.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="space-y-8">
      {/* Game Catalog Section */}
      <section id="game-catalog" className="space-y-5">
        {/* Header & Category Filter Pills */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/20 to-sky-500/20 border border-amber-400/30">
              <img
                src="/buttons/icon_slots.png"
                alt="Oyun Kataloqu"
                className="h-5 w-5 object-contain"
              />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight text-white sm:text-xl">
                Oyun Kataloqu
              </h2>
              <p className="text-xs text-slate-400">
                {filteredGames.length} oyun tapıldı • İstənilən oyuna kliklə və dərhal başla
              </p>
            </div>
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            {GAME_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-amber-400 to-sky-400 text-slate-950 shadow-[0_0_16px_rgba(56,189,248,0.28)]"
                      : "border border-white/10 bg-[#0d152a] text-slate-300 hover:border-sky-400/40 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* 6-Column Game Cards Grid */}
        {filteredGames.length > 0 ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filteredGames.map((game) => (
              <GameCard key={game.slug} game={game} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0c1427] py-14 text-center">
            <SearchX className="h-10 w-10 text-slate-500 mb-3" />
            <p className="text-sm font-bold text-white">
              &ldquo;{searchQuery}&rdquo; üzrə oyun tapılmadı
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Axtarış sözünü dəyişdirin və ya bütün kateqoriyalara baxın.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("Hamısı");
              }}
              className="mt-4 rounded-xl bg-sky-500/20 border border-sky-400/35 px-4 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/30 cursor-pointer"
            >
              Filtrləri sıfırla
            </button>
          </div>
        )}
      </section>

      {/* Promotions Strip */}
      <section id="promotions-section" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <img
            src="/buttons/icon_promo.png"
            alt="PROMOTIONS"
            className="h-9 w-9 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.3)]"
          />
          <div>
            <h2 className="text-lg font-black tracking-tight text-white">
              PROMOTIONS — Aktiv Aksiyalar &amp; Bonuslar
            </h2>
            <p className="text-xs text-slate-400">
              GAMERU oyunçuları üçün eksklüziv cashback və turnir təklifləri
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: <Sparkles className="h-5 w-5 text-amber-300" />,
              badge: "XOŞ GƏLDİN",
              title: "200% İlk Depozit Bonusu",
              desc: "2,500 AZN-ə qədər bonus + 100 Free Spin Book of Gameru slotunda.",
              border: "border-amber-400/25",
              bg: "from-amber-500/15 via-[#0e172d] to-[#0b1224]",
            },
            {
              icon: <Zap className="h-5 w-5 text-sky-300" />,
              badge: "HƏFTƏLİK CASHBACK",
              title: "15% Limitsiz Cashback",
              desc: "Hər bazar ertəsi itkilərin 15%-i birbaşa real AZN balansına qayıdır.",
              border: "border-sky-400/25",
              bg: "from-sky-500/15 via-[#0e172d] to-[#0b1224]",
            },
            {
              icon: <Trophy className="h-5 w-5 text-fuchsia-300" />,
              badge: "VIP TURNİR",
              title: "50,000 AZN Slot Liqası",
              desc: "Sevimli slotlarda fırlat, xal topla və Top 100 mükafat fondunu bölüş.",
              border: "border-fuchsia-400/25",
              bg: "from-fuchsia-500/15 via-[#0e172d] to-[#0b1224]",
            },
          ].map((promo) => (
            <div
              key={promo.title}
              className={`flex flex-col justify-between rounded-2xl border ${promo.border} bg-gradient-to-br ${promo.bg} p-5`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-black tracking-wider text-white">
                    {promo.badge}
                  </span>
                  {promo.icon}
                </div>
                <h3 className="text-base font-black text-white">{promo.title}</h3>
                <p className="text-xs leading-relaxed text-slate-300">{promo.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => setDepositModalOpen(true)}
                className="mt-4 w-full rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-extrabold text-amber-300 transition hover:border-amber-400/50 hover:bg-amber-400/15 cursor-pointer"
              >
                Bonusu Aktivləşdir
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
