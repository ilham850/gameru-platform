"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { isGameLocked, type GameItem } from "@/data/games";

const TOP_ONLINE_SLUGS = new Set([
  "book-of-gameru",
  "neon-treasures",
  "fruit-blaze-deluxe",
  "golden-olympus",
]);

function getOnlineBounds(slug: string): { min: number; max: number } {
  if (TOP_ONLINE_SLUGS.has(slug)) {
    return { min: 105, max: 148 }; // strictly <= 150 for top 4 games
  }
  return { min: 24, max: 99 }; // strictly 24..99 for all other games
}

function getInitialOnline(slug: string): number {
  const { min, max } = getOnlineBounds(slug);
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return min + (hash % (max - min + 1));
}

interface GameCardProps {
  game: GameItem;
}

function GameCard({ game }: GameCardProps) {
  const locked = isGameLocked(game);
  const [lockedNotice, setLockedNotice] = useState<boolean>(false);
  const [onlineCount, setOnlineCount] = useState<number>(() =>
    getInitialOnline(game.slug)
  );

  useEffect(() => {
    const { min, max } = getOnlineBounds(game.slug);
    setOnlineCount(getInitialOnline(game.slug));

    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleNext = () => {
      // Natural infrequent updates every 15-45 seconds
      const delayMs = 15000 + Math.floor(Math.random() * 30001);
      timer = setTimeout(() => {
        setOnlineCount((prev) => {
          const step = Math.floor(Math.random() * 4) + 1; // 1..4
          const dir = Math.random() < 0.5 ? -1 : 1;
          const next = prev + dir * step;
          if (next < min) return min + Math.floor(Math.random() * 3);
          if (next > max) return max - Math.floor(Math.random() * 3);
          return next;
        });
        scheduleNext();
      }, delayMs);
    };

    scheduleNext();
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [game.slug]);

  if (locked) {
    return (
      <button
        type="button"
        onClick={() => {
          setLockedNotice(true);
          setTimeout(() => setLockedNotice(false), 2400);
        }}
        aria-disabled="true"
        className="game-card-perf group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#090f1f] text-left opacity-80 transition-transform duration-200 hover:border-amber-400/30 cursor-not-allowed"
      >
        {/* Dimmed Game Cover Image */}
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#070b14]">
          <img
            src={`/games/${game.slug}.png`}
            alt={game.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-center brightness-[0.45] grayscale-[35%]"
          />

          {/* Center Lock Overlay */}
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/25 p-3 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/50 bg-[#0b1326]/90 text-amber-300 shadow-[0_0_20px_rgba(0,0,0,0.75)]">
              <Lock className="h-5 w-5" />
            </div>
            {lockedNotice ? (
              <span className="rounded-xl border border-amber-400/60 bg-[#0b1326]/95 px-2.5 py-1 text-[10px] font-black text-amber-200 shadow-lg">
                Игра временно недоступна
              </span>
            ) : (
              <span className="rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-slate-300">
                Скоро
              </span>
            )}
          </div>
        </div>

        {/* Bottom Info & Locked Pill */}
        <div className="flex flex-1 flex-col justify-between gap-2 bg-[#0c1427] p-2.5 sm:p-3">
          <div className="min-w-0">
            <h3 className="truncate text-xs font-extrabold text-slate-300">
              {game.title}
            </h3>
            <p className="truncate text-[10px] font-medium text-slate-500">
              {game.provider}
            </p>
          </div>

          <div className="flex w-full items-center justify-center">
            <img
              src="/buttons/play_btn.png"
              alt="Недоступно"
              loading="lazy"
              decoding="async"
              draggable={false}
              className="h-9 sm:h-10 w-full object-contain opacity-35 grayscale pointer-events-none select-none"
            />
          </div>
        </div>
      </button>
    );
  }

  return (
    <Link
      href={`/game/${game.slug}`}
      className="game-card-perf group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#090f1f] transition-transform duration-200 sm:hover:-translate-y-1.5 hover:border-amber-400/55 sm:hover:shadow-[0_14px_34px_rgba(0,0,0,0.65),0_0_24px_rgba(251,191,36,0.18)]"
    >
      {/* Full-bleed Game Cover Image */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#070b14]">
        <img
          src={`/games/${game.slug}.png`}
          alt={game.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-center transition-transform duration-300 sm:group-hover:scale-105"
        />

        {/* Subtle Top/Bottom Readability Vignette */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/70 via-black/25 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#090f1f] via-[#090f1f]/35 to-transparent" />

        {/* Top Row: Tag + RTP */}
        <div className="absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-1">
          {game.tag ? (
            <span
              className={`rounded-md bg-gradient-to-r ${game.badgeColor} px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-950 shadow-md`}
            >
              {game.tag}
            </span>
          ) : (
            <span />
          )}
          <span className="rounded-md border border-white/10 bg-black/60 px-1.5 py-0.5 text-[9px] font-bold text-slate-100 backdrop-blur-sm">
            RTP {game.rtp}
          </span>
        </div>

        {/* Optional Jackpot Badge */}
        {game.jackpotPool && (
          <div className="absolute inset-x-2 bottom-2 z-10 flex justify-center">
            <span className="rounded-full border border-amber-300/45 bg-black/70 px-2.5 py-0.5 text-[9px] font-extrabold text-amber-300 backdrop-blur-sm shadow">
              🏆 {game.jackpotPool}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Info & PLAY NOW Button */}
      <div className="flex flex-1 flex-col justify-between gap-2 bg-[#0c1427] p-2.5 sm:p-3">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <h3 className="truncate text-xs font-extrabold text-white group-hover:text-amber-300 transition">
              {game.title}
            </h3>
            <span
              title={`Сейчас играют: ${onlineCount}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums leading-none text-emerald-300"
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-online-ping hidden sm:inline-flex absolute h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
              </span>
              <span>{onlineCount}</span>
            </span>
          </div>
          <p className="truncate text-[10px] font-medium text-slate-400">
            {game.provider}
          </p>
        </div>

        <div className="flex w-full items-center justify-center">
          <img
            src="/buttons/play_btn.png"
            alt="ИГРАТЬ"
            loading="lazy"
            decoding="async"
            draggable={false}
            className="h-9 sm:h-10 w-full object-contain sm:drop-shadow-[0_4px_10px_rgba(251,191,36,0.28)] transition-transform duration-200 group-hover:scale-[1.03] group-active:scale-[0.97] pointer-events-none select-none"
          />
        </div>
      </div>
    </Link>
  );
}

export default React.memo(GameCard);
