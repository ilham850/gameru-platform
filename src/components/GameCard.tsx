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
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d1528] transition-all duration-300 hover:-translate-y-1.5 hover:border-amber-400/50 hover:shadow-[0_14px_34px_rgba(0,0,0,0.6),0_0_24px_rgba(251,191,36,0.16)]"
    >
      {/* Visual Cover Art */}
      <div
        className="relative aspect-[4/4.3] w-full overflow-hidden p-3 flex flex-col justify-between"
        style={{
          background: `linear-gradient(145deg, ${game.accentFrom} 0%, ${game.accentVia} 52%, ${game.accentTo} 100%)`,
        }}
      >
        {/* Subtle Decorative Rings & Sheen */}
        <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/15 blur-2xl transition duration-500 group-hover:scale-125" />
        <div className="pointer-events-none absolute -bottom-10 -left-8 h-28 w-28 rounded-full bg-black/45 blur-xl" />

        {/* Top Row: Tag + RTP */}
        <div className="relative z-10 flex items-center justify-between gap-1">
          {game.tag ? (
            <span
              className={`rounded-md bg-gradient-to-r ${game.badgeColor} px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-950 shadow`}
            >
              {game.tag}
            </span>
          ) : (
            <span />
          )}
          <span className="rounded-md bg-black/45 px-1.5 py-0.5 text-[9px] font-bold text-slate-200 backdrop-blur-sm">
            RTP {game.rtp}
          </span>
        </div>

        {/* Center Artwork Emblem */}
        <div className="relative z-10 flex items-center justify-center py-2">
          <span className="pointer-events-none absolute -left-1 top-1 text-xl opacity-55 transition duration-300 group-hover:-translate-y-1 group-hover:rotate-[-10deg]">
            {game.secondaryGlyphs[0]}
          </span>
          <span className="text-5xl sm:text-6xl drop-shadow-[0_10px_18px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-110 select-none">
            {game.heroGlyph}
          </span>
          <span className="pointer-events-none absolute -right-1 bottom-1 text-xl opacity-55 transition duration-300 group-hover:translate-y-1 group-hover:rotate-[10deg]">
            {game.secondaryGlyphs[1]}
          </span>
        </div>

        {/* Jackpot badge if present */}
        <div className="relative z-10 min-h-[18px] flex items-end justify-center">
          {game.jackpotPool && (
            <span className="rounded-full border border-amber-300/40 bg-black/55 px-2.5 py-0.5 text-[9px] font-extrabold text-amber-300 backdrop-blur-sm">
              🏆 {game.jackpotPool}
            </span>
          )}
        </div>

        {/* Hover Overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090f1f] via-[#090f1f]/20 to-transparent opacity-40 transition group-hover:opacity-65" />
      </div>

      {/* Bottom Info & PLAY NOW Button */}
      <div className="flex flex-1 flex-col justify-between gap-2.5 bg-[#0c1427] p-3">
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
