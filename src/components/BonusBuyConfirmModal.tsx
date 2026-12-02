"use client";

import React, { useEffect } from "react";
import { X, Sparkles } from "lucide-react";

interface BonusBuyConfirmModalProps {
  open: boolean;
  gameTitle: string;
  scatterImageSrc?: string;
  scatterGlyph?: string;
  betFormatted: string;
  costFormatted: string;
  fsLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function BonusBuyConfirmModal({
  open,
  gameTitle,
  scatterImageSrc,
  scatterGlyph = "⭐",
  betFormatted,
  costFormatted,
  fsLabel = "Раунд фриспинов (FS)",
  onConfirm,
  onCancel,
}: BonusBuyConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-3xl border-2 border-amber-400/55 bg-gradient-to-b from-[#131d3b] via-[#0c1327] to-[#080d1b] p-5 sm:p-6 text-center shadow-[0_24px_75px_rgba(0,0,0,0.85),0_0_38px_rgba(251,191,36,0.22)]"
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Закрыть"
          className="absolute top-3.5 right-3.5 rounded-xl border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:border-amber-400/45 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Top Badge */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
          <Sparkles className="h-3 w-3" />
          <span>ПОКУПКА БОНУСА • 100x</span>
        </div>

        {/* Game Title */}
        <h3 className="mt-2.5 text-base sm:text-lg font-black uppercase tracking-wider text-white">
          {gameTitle}
        </h3>
        <p className="text-xs font-semibold text-slate-400">{fsLabel}</p>

        {/* Game SCATTER Icon (frameless with golden glow) */}
        <div className="my-4 flex items-center justify-center">
          {scatterImageSrc ? (
            <img
              src={scatterImageSrc}
              alt="SCATTER"
              className="h-20 w-20 sm:h-24 sm:w-24 object-contain drop-shadow-[0_0_22px_rgba(251,191,36,0.75)]"
            />
          ) : (
            <span className="text-6xl drop-shadow-[0_0_22px_rgba(251,191,36,0.75)]">
              {scatterGlyph}
            </span>
          )}
        </div>

        {/* Price Summary */}
        <div className="space-y-1.5 rounded-2xl border border-white/10 bg-[#070c1a]/85 px-4 py-3 text-xs">
          <div className="flex items-center justify-between text-slate-300">
            <span>Текущая ставка:</span>
            <span className="font-black tabular-nums text-white">{betFormatted}</span>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 pt-1.5 text-sm">
            <span className="font-bold text-amber-200">Стоимость (100x):</span>
            <span className="text-base font-black tabular-nums text-amber-300">
              {costFormatted}
            </span>
          </div>
        </div>

        <p className="mt-3 text-xs font-semibold text-slate-300">
          Подтвердить покупку бонусного раунда за{" "}
          <span className="font-black text-amber-300">{costFormatted}</span>?
        </p>

        {/* YES / NO Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-11 rounded-2xl border border-white/15 bg-white/5 text-xs sm:text-sm font-black uppercase tracking-wider text-slate-200 transition hover:border-white/30 hover:bg-white/10 active:scale-[0.98] cursor-pointer"
          >
            НЕТ
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="glow-gold h-11 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 text-xs sm:text-sm font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
          >
            ДА
          </button>
        </div>
      </div>
    </div>
  );
}
