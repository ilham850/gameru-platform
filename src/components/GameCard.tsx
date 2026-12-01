"use client";

import React from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import type { GameItem } from "@/data/games";

interface GameCardProps {
  game: GameItem;
}

export default function GameCard({ game }: GameCardProps) {
  return (
    <Link
      href={`/game/${game.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#090f1f] transition-all duration-300 hover:-translate-y-1.5 hover:border-amber-400/55 hover:shadow-[0_14px_34px_rgba(0,0,0,0.65),0_0_24px_rgba(251,191,36,0.18)]"
    >
      {/* Full-bleed Game Cover Image */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#070b14]">
        <img
          src={`/games/${game.slug}.png`}
          alt={game.title}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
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
          <h3 className="truncate text-xs font-extrabold text-white group-hover:text-amber-300 transition">
            {game.title}
          </h3>
          <p className="truncate text-[10px] font-medium text-slate-400">
            {game.provider}
          </p>
        </div>

        <span className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-sky-400 py-2 text-[10px] font-black uppercase tracking-widest text-slate-950 shadow-sm transition group-hover:brightness-110 group-hover:shadow-[0_0_16px_rgba(251,191,36,0.35)]">
          <Play className="h-3 w-3 fill-slate-950" />
          PLAY NOW
        </span>
      </div>
    </Link>
  );
}
