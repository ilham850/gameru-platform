"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, Sparkles, SearchX, Trophy, X, Zap } from "lucide-react";
import { GAMES, type GameItem } from "@/data/games";
import { useCasino } from "@/context/CasinoContext";
import GameCard from "@/components/GameCard";

type CatalogFilter = "all" | "live" | "casino" | "new";

const CATALOG_FILTERS: { id: CatalogFilter; label: string }[] = [
  { id: "all", label: "Все" },
  { id: "live", label: "Live Casino" },
  { id: "casino", label: "Казино" },
  { id: "new", label: "Новые игры" },
];

const RUSSIAN_ALIASES: Record<string, string[]> = {
  "book-of-gameru": ["книга", "книга геймеру", "бук", "book"],
  "neon-treasures": ["неон", "неоновые сокровища", "кибер"],
  "fruit-blaze-deluxe": ["фрукты", "фрут", "огонь", "вишня", "делюкс"],
  "cosmic-cubes": ["космические кубы", "космос", "кубы", "космик"],
  "dragons-fortune": ["дракон", "фортуна дракона", "удача"],
  "atlantis-slots": ["атлантида", "атлантис", "посейдон"],
  "pharaohs-riches": ["фараон", "пирамиды", "египет"],
  "wild-west-wonders": ["дикий запад", "ковбой", "вайлд вест"],
  "golden-olympus": ["олимп", "зевс", "золотой олимп", "голден олимпус", "гейтс"],
  "royal-roulette-live": ["рулетка", "лайв рулетка", "королевская рулетка"],
  "vip-blackjack-live": ["блэкджек", "вип блэкджек", "карты"],
  "crazy-wheel-live": ["колесо", "крейзи", "шоу"],
};

const CYR_TO_LAT: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "j",
  з: "z",
  и: "i",
  й: "y",
  к: "c",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "c",
  ч: "ch",
  ш: "sh",
  щ: "sh",
  ы: "y",
  э: "e",
  ю: "yu",
  я: "ya",
};

function translitRuToLat(input: string): string {
  return input
    .split("")
    .map((ch) => CYR_TO_LAT[ch] ?? ch)
    .join("");
}

function getGameSearchScore(game: GameItem, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;

  const qLat = translitRuToLat(q);
  const title = game.title.toLowerCase();
  const titleWords = title.split(/[\s'\-:]+/).filter(Boolean);
  const aliases = RUSSIAN_ALIASES[game.slug] ?? [];
  const provider = game.provider.toLowerCase();

  // Priority 1: starts at beginning of title or Russian alias
  if (
    title.startsWith(q) ||
    title.startsWith(qLat) ||
    aliases.some((a) => a.startsWith(q))
  ) {
    return 3;
  }

  // Priority 2: starts any word in title or alias
  if (
    titleWords.some((w) => w.startsWith(q) || w.startsWith(qLat)) ||
    aliases.some((a) => a.split(/\s+/).some((w) => w.startsWith(q)))
  ) {
    return 2;
  }

  // Priority 3: similar / contains substring in title, alias, or provider
  if (
    title.includes(q) ||
    (qLat.length >= 2 && title.includes(qLat)) ||
    aliases.some((a) => a.includes(q)) ||
    (q.length >= 2 && provider.includes(q))
  ) {
    return 1;
  }

  return 0;
}

export default function GameCatalog() {
  const {
    searchQuery,
    setSearchQuery,
    searchActive,
    setSearchActive,
    activeNav,
    setDepositModalOpen,
  } = useCasino();
  const [selectedFilter, setSelectedFilter] = useState<CatalogFilter>("all");
  const prevActiveNavRef = useRef(activeNav);

  // Only sync catalog filter when user explicitly switches left sidebar navigation
  useEffect(() => {
    if (prevActiveNavRef.current === activeNav) return;
    prevActiveNavRef.current = activeNav;
    if (activeNav === "LIVE CASINO") {
      setSelectedFilter("live");
    } else if (activeNav === "SLOTS") {
      setSelectedFilter("all");
    }
  }, [activeNav]);

  const categoryFilteredGames = useMemo(() => {
    return GAMES.filter((game) => {
      if (selectedFilter === "all") return true;
      if (selectedFilter === "live") {
        return game.categories.includes("Live Казино");
      }
      if (selectedFilter === "casino") {
        return !game.categories.includes("Live Казино");
      }
      if (selectedFilter === "new") {
        return game.categories.includes("Новые") || game.tag === "NEW";
      }
      return true;
    });
  }, [selectedFilter]);

  const trimmedQuery = searchQuery.trim();
  const isEmptySearchPreview = searchActive && trimmedQuery.length === 0;

  const displayedGames = useMemo(() => {
    if (trimmedQuery.length === 0) {
      // When user focuses/opens search with empty query -> strictly show 3 games
      if (searchActive) {
        return categoryFilteredGames.slice(0, 3);
      }
      return categoryFilteredGames;
    }

    return categoryFilteredGames
      .map((game) => ({ game, score: getGameSearchScore(game, trimmedQuery) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.game);
  }, [categoryFilteredGames, searchActive, trimmedQuery]);

  return (
    <div className="space-y-8">
      {/* Game Catalog Section */}
      <section id="game-catalog" className="relative z-10 space-y-4">
        <div className="relative z-10 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Catalog Title */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/20 to-sky-500/20 border border-amber-400/30">
              <img
                src="/buttons/icon_slots.png"
                alt="Каталог игр"
                className="h-5 w-5 object-contain"
              />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight text-white sm:text-xl">
                Каталог игр
              </h2>
              <p className="text-xs text-slate-400">
                {isEmptySearchPreview
                  ? "Режим поиска • Показаны 3 игры (начните вводить название)"
                  : `Показано игр: ${displayedGames.length}`}
              </p>
            </div>
          </div>

          {/* 4 Main Filter Buttons + Catalog Search Input */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center xl:justify-end">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATALOG_FILTERS.map((filter) => {
                const active = selectedFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => {
                      setSelectedFilter(filter.id);
                      if (trimmedQuery.length === 0) {
                        setSearchActive(false);
                      }
                    }}
                    className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
                      active
                        ? "bg-gradient-to-r from-amber-400 to-sky-400 text-slate-950 shadow-[0_0_16px_rgba(56,189,248,0.3)]"
                        : "border border-white/10 bg-[#0d152a] text-slate-300 hover:border-amber-400/40 hover:text-white"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>

            {/* Catalog Search Field */}
            <div className="relative w-full sm:w-60 lg:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={searchQuery}
                onFocus={() => setSearchActive(true)}
                onClick={() => setSearchActive(true)}
                onChange={(e) => {
                  setSearchActive(true);
                  setSearchQuery(e.target.value);
                }}
                placeholder="Поиск игры..."
                className={`h-9 w-full rounded-xl border bg-[#0d152a] pl-9 pr-8 text-xs text-slate-100 placeholder-slate-400 outline-none transition ${
                  searchActive
                    ? "border-amber-400/60 ring-2 ring-amber-400/20"
                    : "border-white/10 focus:border-amber-400/50"
                }`}
              />
              {(searchActive || searchQuery.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchActive(false);
                  }}
                  aria-label="Закрыть поиск"
                  title="Закрыть поиск"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Active Search Hint Bar when focused with empty query (showing strictly 3 games) */}
        {isEmptySearchPreview && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3.5 py-2 text-xs">
            <span className="font-semibold text-amber-200">
              Введите первую букву названия игры (например, «Б», «G», «К», «N») — ниже показаны 3 популярные игры
            </span>
            <button
              type="button"
              onClick={() => setSearchActive(false)}
              className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-white/10 cursor-pointer"
            >
              Показать все игры
            </button>
          </div>
        )}

        {/* Responsive Game Cards Grid */}
        {displayedGames.length > 0 ? (
          <div
            className={`grid gap-3.5 ${
              isEmptySearchPreview
                ? "grid-cols-2 sm:grid-cols-3 max-w-3xl"
                : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            }`}
          >
            {displayedGames.map((game) => (
              <GameCard key={game.slug} game={game} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0c1427] py-14 text-center">
            <SearchX className="h-10 w-10 text-slate-500 mb-3" />
            <p className="text-sm font-bold text-white">
              По запросу &laquo;{searchQuery}&raquo; игры не найдены
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Попробуйте ввести другую первую букву или сбросьте фильтры.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSearchActive(false);
                setSelectedFilter("all");
              }}
              className="mt-4 rounded-xl bg-sky-500/20 border border-sky-400/35 px-4 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/30 cursor-pointer"
            >
              Сбросить поиск и фильтры
            </button>
          </div>
        )}
      </section>

      {/* Promotions Strip */}
      <section id="promotions-section" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <img
            src="/buttons/icon_promo.png"
            alt="Акции"
            className="h-9 w-9 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.3)]"
          />
          <div>
            <h2 className="text-lg font-black tracking-tight text-white">
              АКЦИИ — Активные бонусы и турниры
            </h2>
            <p className="text-xs text-slate-400">
              Эксклюзивный кэшбэк, приветственные бонусы и призовые фонды для игроков GAMERU
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: <Sparkles className="h-5 w-5 text-amber-300" />,
              badge: "ПРИВЕТСТВЕННЫЙ",
              title: "200% Бонус на первый депозит",
              desc: "До 250 000 ₽ на счёт + 100 фриспинов в популярном слоте Book of Gameru.",
              border: "border-amber-400/25",
              bg: "from-amber-500/15 via-[#0e172d] to-[#0b1224]",
            },
            {
              icon: <Zap className="h-5 w-5 text-sky-300" />,
              badge: "ЕЖЕНЕДЕЛЬНЫЙ КЭШБЭК",
              title: "15% Безлимитный кэшбэк",
              desc: "Каждый понедельник 15% возвращаются напрямую на ваш реальный баланс без скрытых условий.",
              border: "border-sky-400/25",
              bg: "from-sky-500/15 via-[#0e172d] to-[#0b1224]",
            },
            {
              icon: <Trophy className="h-5 w-5 text-fuchsia-300" />,
              badge: "VIP ТУРНИР",
              title: "5 000 000 ₽ Слот-лига",
              desc: "Вращайте любимые слоты, набирайте очки и делите призовой фонд среди Топ-100 игроков.",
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
                Активировать бонус
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
