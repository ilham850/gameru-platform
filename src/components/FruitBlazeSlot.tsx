"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Info, Minus, Plus, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { type GameItem, type SlotSymbol } from "@/data/games";
import { useCasino } from "@/context/CasinoContext";

// 10 Classic Paylines (5 reels x 3 rows)
const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 2, 1, 0, 1],
];

const BET_STEPS_BY_CURRENCY: Record<string, number[]> = {
  USD: [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
  AZN: [0.35, 0.85, 1.7, 3.4, 8.5, 17, 34, 85, 170],
  RUB: [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000],
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// Balanced symbol roller (higher weight on lower-value fruit symbols for disciplined hit frequency)
function rollFruitSymbol(symbols: SlotSymbol[]): SlotSymbol {
  const weights = symbols.map((s, idx) => {
    if (s.isWild) return 5;
    if (idx <= 1) return 9;
    if (idx <= 3) return 14;
    return 24;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < symbols.length; i++) {
    r -= weights[i];
    if (r <= 0) return symbols[i];
  }
  return symbols[symbols.length - 1];
}

function generateFruitGrid(symbols: SlotSymbol[]): SlotSymbol[][] {
  return [0, 1, 2, 3, 4].map(() => [
    rollFruitSymbol(symbols),
    rollFruitSymbol(symbols),
    rollFruitSymbol(symbols),
  ]);
}

function evaluateFruitLines(
  grid: SlotSymbol[][],
  bet: number
): { totalWin: number; winningCells: Set<string> } {
  let totalWin = 0;
  const winningCells = new Set<string>();

  for (const line of PAYLINES) {
    const syms = line.map((row, col) => grid[col][row]);
    const target = syms.find((s) => !s.isWild) ?? syms[0];
    let count = 0;
    for (let c = 0; c < 5; c++) {
      if (syms[c].id === target.id || syms[c].isWild) count++;
      else break;
    }
    if (count >= 3) {
      const mult =
        count === 5
          ? target.multiplier5
          : count === 4
          ? target.multiplier4
          : target.multiplier3;
      const lineWin = round2((bet / PAYLINES.length) * mult);
      if (lineWin > 0) {
        totalWin = round2(totalWin + lineWin);
        for (let c = 0; c < count; c++) {
          winningCells.add(`${c}-${line[c]}`);
        }
      }
    }
  }

  return { totalWin, winningCells };
}

function playFruitTone(freq: number, dur = 0.08, vol = 0.04, type: OscillatorType = "triangle") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
    setTimeout(() => ctx.close().catch(() => {}), dur * 1000 + 80);
  } catch {
    // ignore
  }
}

export default function FruitBlazeSlot({ game }: { game: GameItem }) {
  const {
    balance,
    currency,
    currencyInfo,
    user,
    deductBalance,
    addBalance,
    recordSpinStats,
    promoFs,
    recordPromoFsSpin,
    setDepositModalOpen,
    setAuthModalOpen,
  } = useCasino();

  const symbols = game.symbols;
  const betSteps = useMemo(
    () => BET_STEPS_BY_CURRENCY[currency] ?? BET_STEPS_BY_CURRENCY.USD,
    [currency]
  );
  const [betIndex, setBetIndex] = useState(2);
  const currentBet = betSteps[Math.min(betIndex, betSteps.length - 1)] ?? betSteps[0];

  const isPromoFsSpinning =
    !!promoFs && promoFs.status === "spinning" && promoFs.remainingSpins > 0;

  const [grid, setGrid] = useState<SlotSymbol[][]>(() => generateFruitGrid(symbols));
  const [spinningReels, setSpinningReels] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [bouncingReels, setBouncingReels] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [lastWin, setLastWin] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [soundOn, setSoundOn] = useState(true);
  const [turbo, setTurbo] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  // Granted FS Welcome modal + auto sequence state
  const [promoFsWelcomeDismissed, setPromoFsWelcomeDismissed] = useState(false);
  const [promoFsAutoRunning, setPromoFsAutoRunning] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, []);

  const formatMoney = useCallback(
    (amount: number) =>
      `${amount.toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} ${currencyInfo.symbol}`,
    [currencyInfo.symbol]
  );

  const handleSpin = useCallback(() => {
    if (isSpinning) return;

    if (!user.isLoggedIn) {
      setAutoSpin(false);
      setAuthModalOpen(true);
      return;
    }

    const usingPromoFs = isPromoFsSpinning;

    if (!usingPromoFs) {
      const ok = deductBalance(currentBet, "bet");
      if (!ok) {
        setAutoSpin(false);
        setToastMsg("Недостаточно средств на балансе");
        setDepositModalOpen(true);
        return;
      }
    }

    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    setIsSpinning(true);
    setWinningCells(new Set());
    setLastWin(0);
    setToastMsg(null);
    setSpinningReels([true, true, true, true, true]);
    setBouncingReels([false, false, false, false, false]);
    if (soundOn) playFruitTone(280, 0.08, 0.04, "sine");

    const finalGrid = generateFruitGrid(symbols);
    const stepMs = turbo ? 85 : 175;
    const firstMs = turbo ? 130 : 300;
    const delays = [0, 1, 2, 3, 4].map((i) => firstMs + i * stepMs);

    [0, 1, 2, 3, 4].forEach((colIdx) => {
      const t = setTimeout(() => {
        setGrid((prev) => {
          const next = [...prev];
          next[colIdx] = finalGrid[colIdx];
          return next;
        });
        setSpinningReels((prev) => {
          const next = [...prev];
          next[colIdx] = false;
          return next;
        });
        setBouncingReels((prev) => {
          const next = [...prev];
          next[colIdx] = true;
          return next;
        });
        if (soundOn) playFruitTone(200 + colIdx * 50, 0.06, 0.045, "triangle");

        const clr = setTimeout(() => {
          setBouncingReels((prev) => {
            const next = [...prev];
            next[colIdx] = false;
            return next;
          });
        }, 250);
        timersRef.current.push(clr);

        if (colIdx === 4) {
          const effectiveBet = usingPromoFs ? betSteps[0] : currentBet;
          const evalRes = evaluateFruitLines(finalGrid, effectiveBet);
          const winAmt = evalRes.totalWin;

          if (winAmt > 0) {
            setLastWin(winAmt);
            setWinningCells(evalRes.winningCells);
            if (soundOn) {
              playFruitTone(523, 0.13, 0.055, "triangle");
              const t2 = setTimeout(() => playFruitTone(659, 0.18, 0.06, "triangle"), 110);
              timersRef.current.push(t2);
            }
          }

          if (usingPromoFs) {
            const fsRes = recordPromoFsSpin(winAmt);
            recordSpinStats(winAmt, game.title, game.slug);
            if (fsRes.finished) {
              setAutoSpin(false);
              setPromoFsAutoRunning(false);
              setPromoFsWelcomeDismissed(false);
              setToastMsg(
                fsRes.creditedUsd > 0
                  ? `FS завершены! Выигрыш $${fsRes.creditedUsd.toFixed(2)} • Вейджер ${
                      fsRes.wagerMultiplier
                    }x ($${fsRes.wagerRequiredUsd.toFixed(2)})`
                  : "Пакет фриспинов завершён."
              );
            }
          } else {
            if (winAmt > 0) {
              addBalance(winAmt);
              setToastMsg(`ВЫИГРЫШ +${formatMoney(winAmt)}`);
            }
            recordSpinStats(winAmt, game.title, game.slug);
          }

          setIsSpinning(false);
        }
      }, delays[colIdx]);
      timersRef.current.push(t);
    });
  }, [
    isSpinning,
    user.isLoggedIn,
    isPromoFsSpinning,
    currentBet,
    betSteps,
    symbols,
    turbo,
    soundOn,
    deductBalance,
    addBalance,
    recordPromoFsSpin,
    recordSpinStats,
    game.title,
    game.slug,
    formatMoney,
    setAuthModalOpen,
    setDepositModalOpen,
  ]);

  // Auto-spin & granted FS auto-sequence
  useEffect(() => {
    if (isSpinning) return;
    if (promoFsAutoRunning && isPromoFsSpinning) {
      const t = setTimeout(() => handleSpin(), turbo ? 280 : 620);
      return () => clearTimeout(t);
    }
    if (autoSpin) {
      const t = setTimeout(() => handleSpin(), turbo ? 320 : 750);
      return () => clearTimeout(t);
    }
  }, [autoSpin, promoFsAutoRunning, isPromoFsSpinning, isSpinning, turbo, handleSpin]);

  // Space / Enter shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (rulesOpen) {
        if (e.key === "Escape") setRulesOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (!isSpinning) handleSpin();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSpinning, handleSpin, rulesOpen]);

  return (
    <div className="relative flex h-dvh max-h-dvh w-full flex-col items-center justify-between md:justify-center overflow-hidden text-slate-100 select-none">
      {/* Crisp Full-Viewport Background Layer (zero blurred/empty bands) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-dvh w-full bg-cover bg-center bg-no-repeat brightness-90 md:brightness-75"
        style={{ backgroundImage: "url('/backgrounds/fruit-blaze-scene.webp')" }}
      />
      <div className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-black/55 via-transparent to-black/80 md:hidden" />

      {/* Desktop Floating Top-Left "← Каталог" + Optional Active FS / Win Toast */}
      <div className="pointer-events-none fixed inset-x-0 top-2 z-30 hidden md:flex items-center justify-between gap-2 px-4">
        <Link
          href="/"
          className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/45 bg-black/55 px-3 text-xs font-extrabold text-amber-200 transition hover:border-amber-300 hover:bg-black/75"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Каталог</span>
        </Link>

        <div className="flex items-center gap-2 min-w-0">
          {isPromoFsSpinning && promoFs && (
            <span className="truncate rounded-xl border border-amber-400/60 bg-black/70 px-3 py-1 text-[11px] font-black text-amber-200">
              FS: {promoFs.remainingSpins} • Выигрыш: ${promoFs.fsRawWinUsd.toFixed(2)}
            </span>
          )}
          {toastMsg && (
            <span className="truncate rounded-xl border border-amber-400/55 bg-black/75 px-3 py-1 text-xs font-black text-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.3)]">
              {toastMsg}
            </span>
          )}
        </div>
      </div>

      {/* ================= MOBILE FULL-SCREEN PORTRAIT LAYOUT (< 768px) ================= */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between gap-2 px-2.5 pt-2.5 pb-3 md:hidden">
        {/* Clean Single Top Bar */}
        <div className="shrink-0 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/55 bg-black/70 px-3 py-1.5 text-xs font-black text-amber-200 shadow-lg"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Каталог</span>
          </Link>

          <span className="truncate text-sm font-black uppercase tracking-wider text-amber-300 drop-shadow">
            FRUIT BLAZE
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              aria-label="Звук"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-400/45 bg-black/70 text-amber-200 cursor-pointer"
            >
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-rose-400" />}
            </button>
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              aria-label="Правила игры"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-400/45 bg-black/70 text-amber-200 cursor-pointer"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Active FS / Win Status Pill */}
        {(isPromoFsSpinning || toastMsg) && (
          <div className="shrink-0 flex flex-col items-center gap-1">
            {isPromoFsSpinning && promoFs && (
              <span className="truncate rounded-full border border-amber-400/70 bg-black/80 px-3 py-1 text-[11px] font-black text-amber-200">
                FS: {promoFs.remainingSpins} • Выигрыш: ${promoFs.fsRawWinUsd.toFixed(2)}
              </span>
            )}
            {toastMsg && (
              <span className="max-w-full truncate rounded-full border border-amber-400/70 bg-black/80 px-3 py-1 text-[11px] font-black text-amber-300">
                {toastMsg}
              </span>
            )}
          </div>
        )}

        {/* Full-Width 5x3 Reel Grid */}
        <div className="flex flex-1 min-h-0 w-full items-center justify-center">
          <div className="relative aspect-[5/3.4] max-h-full w-full overflow-hidden rounded-2xl border-2 border-orange-400/80 bg-gradient-to-b from-[#1d1433]/92 via-[#17112b]/92 to-[#120b21]/95 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.85),inset_0_0_26px_rgba(249,115,22,0.22)]">
            <div className="grid h-full w-full grid-cols-5 gap-1">
              {[0, 1, 2, 3, 4].map((colIdx) => {
                const isColSpinning = spinningReels[colIdx];
                const isColBouncing = bouncingReels[colIdx];
                return (
                  <div
                    key={`mob-fb-${colIdx}`}
                    className={`grid h-full grid-rows-3 items-center justify-items-center overflow-hidden rounded-lg bg-black/25 ${
                      isColSpinning
                        ? "animate-reel-spin"
                        : isColBouncing
                        ? "animate-reel-stop-bounce"
                        : ""
                    }`}
                  >
                    {[0, 1, 2].map((rowIdx) => {
                      const sym = grid[colIdx][rowIdx];
                      const isWin = winningCells.has(`${colIdx}-${rowIdx}`);
                      return (
                        <div
                          key={rowIdx}
                          className="flex h-full w-full items-center justify-center p-1"
                        >
                          {sym.imageSrc ? (
                            <img
                              src={sym.imageSrc}
                              alt={sym.label}
                              decoding="async"
                              draggable={false}
                              className={`h-[88%] w-[88%] object-contain pointer-events-none select-none transition-transform duration-200 ${
                                isWin
                                  ? "scale-110 drop-shadow-[0_0_16px_rgba(251,191,36,0.95)]"
                                  : "drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]"
                              }`}
                            />
                          ) : (
                            <span className="text-2xl">{sym.icon}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Unified Wild West Wonders Style Mobile Bottom Control Deck */}
        <div className="shrink-0 space-y-2 pb-0.5 pt-1">
          <div className="flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              aria-label="Автоигра"
              className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer ${
                autoSpin
                  ? "scale-105 drop-shadow-[0_0_20px_rgba(244,63,94,0.85)]"
                  : "opacity-90"
              }`}
            >
              <img
                src="/buttons/btn_auto.png"
                alt="AUTO"
                className="h-full w-full object-contain pointer-events-none select-none"
              />
              {autoSpin && (
                <span className="absolute -bottom-1.5 rounded-full border border-rose-300/70 bg-rose-600 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-white shadow">
                  STOP
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={isSpinning}
              onClick={handleSpin}
              aria-label="SPIN"
              className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-[0.95] disabled:opacity-65 cursor-pointer drop-shadow-[0_0_24px_rgba(251,191,36,0.55)]"
            >
              <img
                src="/buttons/btn_spin.png"
                alt="SPIN"
                className={`h-full w-full object-contain pointer-events-none select-none ${
                  isSpinning ? "scale-95 brightness-110" : ""
                }`}
              />
              {isPromoFsSpinning && promoFs && (
                <span className="absolute -bottom-1.5 rounded-full border border-amber-200/80 bg-gradient-to-r from-amber-400 to-orange-500 px-2 py-0.5 text-[9px] font-black uppercase text-slate-950 shadow-lg">
                  FS {promoFs.remainingSpins}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTurbo((v) => !v)}
              aria-label="Турбо-режим"
              className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer ${
                turbo
                  ? "scale-105 drop-shadow-[0_0_20px_rgba(56,189,248,0.85)]"
                  : "opacity-90"
              }`}
            >
              <img
                src="/buttons/btn_turbo.png"
                alt="TURBO"
                className="h-full w-full object-contain pointer-events-none select-none"
              />
              {turbo && (
                <span className="absolute -bottom-1.5 rounded-full border border-sky-200/70 bg-sky-500 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-slate-950 shadow">
                  ON
                </span>
              )}
            </button>
          </div>

          <div className="grid grid-cols-3 items-end gap-2 px-1">
            <div className="flex flex-col items-start">
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-200/75">
                БАЛАНС
              </p>
              <button
                type="button"
                onClick={() => setDepositModalOpen(true)}
                className="text-left text-sm font-black tabular-nums text-amber-300 cursor-pointer"
              >
                {formatMoney(balance)}
              </button>
            </div>

            <div className="flex flex-col items-center">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-amber-200/75">
                {isPromoFsSpinning ? "FREE SPIN" : "СТАВКА"}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isSpinning || isPromoFsSpinning || betIndex <= 0}
                  onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                  aria-label="Уменьшить ставку"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white disabled:opacity-30 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[68px] text-center text-sm font-black tabular-nums text-white">
                  {isPromoFsSpinning ? "0,00 (FS)" : formatMoney(currentBet)}
                </span>
                <button
                  type="button"
                  disabled={isSpinning || isPromoFsSpinning || betIndex >= betSteps.length - 1}
                  onClick={() => setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))}
                  aria-label="Увеличить ставку"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-200/75">
                ВЫИГРЫШ
              </p>
              <p
                className={`text-sm font-black tabular-nums ${
                  lastWin > 0 ? "text-emerald-400" : "text-slate-200"
                }`}
              >
                {formatMoney(lastWin)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP INTEGRATED CABINET (>= 768px) ================= */}
      <div className="relative z-10 hidden md:block aspect-[1024/571] w-full max-w-[min(100vw,calc(100dvh*1024/571))] overflow-hidden">
        {/* Full Custom Tropical Fiery Scene & Bottom Control Panel */}
        <img
          src="/backgrounds/fruit-blaze-scene.webp"
          alt="FRUIT BLAZE"
          decoding="async"
          draggable={false}
          className="h-full w-full object-fill pointer-events-none select-none"
        />

        {/* 5×3 Reel Window aligned cleanly to the wooden fiery grid */}
        <div
          className="absolute z-10 overflow-hidden"
          style={{
            left: "19.8%",
            top: "19.2%",
            width: "60.4%",
            height: "57.5%",
          }}
        >
          <div className="grid h-full w-full grid-cols-5">
            {[0, 1, 2, 3, 4].map((colIdx) => {
              const isColSpinning = spinningReels[colIdx];
              const isColBouncing = bouncingReels[colIdx];
              return (
                <div
                  key={colIdx}
                  className={`grid h-full grid-rows-3 items-center justify-items-center overflow-hidden ${
                    isColSpinning
                      ? "animate-reel-spin"
                      : isColBouncing
                      ? "animate-reel-stop-bounce"
                      : ""
                  }`}
                >
                  {[0, 1, 2].map((rowIdx) => {
                    const sym = grid[colIdx][rowIdx];
                    const isWin = winningCells.has(`${colIdx}-${rowIdx}`);
                    return (
                      <div
                        key={rowIdx}
                        className="flex h-full w-full items-center justify-center p-1 sm:p-2"
                      >
                        {sym.imageSrc ? (
                          <img
                            src={sym.imageSrc}
                            alt={sym.label}
                            decoding="async"
                            draggable={false}
                            className={`h-full w-full object-contain pointer-events-none select-none transition-transform duration-200 ${
                              isWin
                                ? "scale-110 drop-shadow-[0_0_20px_rgba(251,191,36,0.95)]"
                                : "drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]"
                            }`}
                          />
                        ) : (
                          <span className="text-2xl sm:text-4xl">{sym.icon}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* === ONLY THE 7 REQUESTED BOTTOM CONTROLS + LIVE BALANCE & BET OVERLAYS === */}

        {/* 1. Info / Rules Button (i) */}
        <button
          type="button"
          onClick={() => setRulesOpen(true)}
          aria-label="Правила игры"
          title="Информация / Правила игры"
          style={{ left: "5.4%", top: "85.8%", width: "5.4%", height: "10.2%" }}
          className="absolute z-20 rounded-lg transition hover:bg-amber-400/15 active:scale-95 cursor-pointer"
        />

        {/* 2. Sound Toggle Button */}
        <button
          type="button"
          onClick={() => setSoundOn((v) => !v)}
          aria-label={soundOn ? "Выключить звук" : "Включить звук"}
          title={soundOn ? "Выключить звук" : "Включить звук"}
          style={{ left: "11.4%", top: "85.8%", width: "5.4%", height: "10.2%" }}
          className="absolute z-20 flex items-center justify-center rounded-lg transition hover:bg-amber-400/15 active:scale-95 cursor-pointer"
        >
          {!soundOn && (
            <span className="flex h-full w-full items-center justify-center rounded-lg bg-black/65 text-rose-400">
              <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
          )}
        </button>

        {/* 3. TURBO Toggle Button */}
        <button
          type="button"
          onClick={() => setTurbo((v) => !v)}
          aria-label="Турбо режим"
          title="Турбо режим"
          style={{ left: "17.2%", top: "85.8%", width: "10.8%", height: "10.2%" }}
          className={`absolute z-20 rounded-lg transition active:scale-95 cursor-pointer ${
            turbo
              ? "ring-2 ring-amber-300 bg-amber-400/20 shadow-[0_0_18px_rgba(251,191,36,0.75)]"
              : "hover:bg-amber-400/10"
          }`}
        />

        {/* Live BALANCE Display inside left dark-navy box */}
        <div
          style={{ left: "28.8%", top: "85.5%", width: "14.8%", height: "10.6%" }}
          className="pointer-events-none absolute z-20 flex flex-col items-center justify-center px-1 text-center leading-tight"
        >
          <span className="text-[clamp(7px,0.9vw,10px)] font-extrabold uppercase tracking-wider text-amber-200/80">
            БАЛАНС
          </span>
          <span className="truncate max-w-full text-[clamp(9px,1.45vw,16px)] font-black tabular-nums text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            {formatMoney(balance)}
          </span>
        </div>

        {/* 4. SPIN Medallion Button */}
        <button
          type="button"
          disabled={isSpinning}
          onClick={handleSpin}
          aria-label="Крутить"
          title="SPIN (Пробел / Enter)"
          style={{ left: "44.0%", top: "78.2%", width: "12.0%", height: "21.0%" }}
          className={`absolute z-20 rounded-full transition-transform duration-150 ${
            isSpinning
              ? "scale-95 opacity-80 cursor-wait"
              : "hover:scale-105 hover:bg-amber-300/10 active:scale-95 cursor-pointer"
          }`}
        />

        {/* Live BET Display inside right dark-navy box */}
        <div
          style={{ left: "56.5%", top: "85.5%", width: "14.8%", height: "10.6%" }}
          className="pointer-events-none absolute z-20 flex flex-col items-center justify-center px-1 text-center leading-tight"
        >
          <span className="text-[clamp(7px,0.9vw,10px)] font-extrabold uppercase tracking-wider text-amber-200/80">
            СТАВКА
          </span>
          <span className="truncate max-w-full text-[clamp(9px,1.45vw,16px)] font-black tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            {isPromoFsSpinning ? "0,00 (FS)" : formatMoney(currentBet)}
          </span>
        </div>

        {/* 5. Decrease Bet (-) */}
        <button
          type="button"
          disabled={isSpinning || isPromoFsSpinning || betIndex <= 0}
          onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
          aria-label="Уменьшить ставку"
          title="Уменьшить ставку"
          style={{ left: "72.1%", top: "85.8%", width: "5.1%", height: "10.2%" }}
          className="absolute z-20 rounded-lg transition hover:bg-amber-400/15 active:scale-95 disabled:opacity-40 cursor-pointer"
        />

        {/* 6. Increase Bet (+) */}
        <button
          type="button"
          disabled={isSpinning || isPromoFsSpinning || betIndex >= betSteps.length - 1}
          onClick={() => setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))}
          aria-label="Увеличить ставку"
          title="Увеличить ставку"
          style={{ left: "77.7%", top: "85.8%", width: "5.1%", height: "10.2%" }}
          className="absolute z-20 rounded-lg transition hover:bg-amber-400/15 active:scale-95 disabled:opacity-40 cursor-pointer"
        />

        {/* 7. АВТОИГРА Toggle Button */}
        <button
          type="button"
          onClick={() => setAutoSpin((v) => !v)}
          aria-label="Автоигра"
          title={autoSpin ? "Остановить автоигру" : "Запустить автоигру"}
          style={{ left: "83.4%", top: "85.8%", width: "12.6%", height: "10.2%" }}
          className={`absolute z-20 rounded-lg transition active:scale-95 cursor-pointer ${
            autoSpin
              ? "ring-2 ring-rose-400 bg-rose-500/25 shadow-[0_0_18px_rgba(244,63,94,0.8)]"
              : "hover:bg-amber-400/10"
          }`}
        />
      </div>

      {/* Subtle Win Readout below cabinet on desktop */}
      {lastWin > 0 && (
        <p className="hidden md:block mt-2 text-xs sm:text-sm font-black text-amber-300">
          Последний выигрыш: +{formatMoney(lastWin)}
        </p>
      )}

      {/* Granted FS Welcome Modal ("50 FS qazandınız" + "КРУТИТЬ") */}
      {isPromoFsSpinning && promoFs && !promoFsWelcomeDismissed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="animate-bonus-pop flex w-full max-w-sm max-h-[90dvh] overflow-y-auto flex-col items-center rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#1a1333] via-[#0e152c] to-[#080c1a] p-5 sm:p-7 text-center shadow-[0_0_70px_rgba(251,191,36,0.38)]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-400/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>FRUIT BLAZE DELUXE</span>
            </span>

            <h2 className="mt-4 text-2xl sm:text-3xl font-black tracking-tight text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.45)]">
              {promoFs.remainingSpins} FS qazandınız
            </h2>

            <p className="mt-2 text-xs sm:text-sm font-semibold text-slate-300">
              Нажмите «КРУТИТЬ», чтобы запустить{" "}
              <strong className="text-white">{promoFs.remainingSpins} бесплатных вращений</strong>.
              Средства с баланса не списываются.
            </p>

            <p className="mt-2 text-[11px] font-bold text-slate-400">
              Вейджер выигрыша: {promoFs.wagerMultiplier}x • Макс. после вейджера: $
              {promoFs.maxPostWagerUsd} (лимит ${promoFs.maxTotalWinUsd})
            </p>

            <button
              type="button"
              onClick={() => {
                setPromoFsWelcomeDismissed(true);
                setPromoFsAutoRunning(true);
                handleSpin();
              }}
              className="glow-gold mt-5 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 px-6 text-sm font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
            >
              КРУТИТЬ
            </button>
          </div>
        </div>
      )}

      {/* Rules & Paytable Modal (opened via "i" button) */}
      {rulesOpen && (
        <div
          onClick={() => setRulesOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-amber-400/55 bg-gradient-to-b from-[#1e1218] via-[#120d1b] to-[#090812] shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
          >
            <div className="flex items-center justify-between border-b border-amber-400/20 px-5 py-4">
              <div>
                <h2 className="text-base font-black uppercase tracking-wider text-amber-300">
                  ПРАВИЛА ИГРЫ • FRUIT BLAZE
                </h2>
                <p className="text-[11px] text-slate-400">
                  5 барабанов × 3 ряда • 10 линий выплат • RTP {game.rtp}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                aria-label="Закрыть правила"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5 text-xs text-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {symbols.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2.5 rounded-2xl border border-amber-400/20 bg-black/35 px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {s.imageSrc ? (
                        <img
                          src={s.imageSrc}
                          alt={s.label}
                          className="h-9 w-9 shrink-0 object-contain"
                        />
                      ) : (
                        <span className="text-xl">{s.icon}</span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-black text-white">{s.label}</p>
                        <p className="text-[10px] text-slate-400">
                          3×:{s.multiplier3} • 4×:{s.multiplier4} • 5×:{s.multiplier5}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-amber-400/25 bg-black/35 p-3.5 space-y-1.5 text-slate-300 leading-relaxed">
                <p>
                  Выигрышные комбинации формируются слева направо по{" "}
                  <strong>10 активным линиям</strong>. Символ <strong>Огонь Wild</strong> заменяет
                  любые другие символы на линии.
                </p>
                <p>
                  Управление нижней панелью: <strong>i</strong> — правила, <strong>звук</strong> —
                  вкл/выкл аудио, <strong>TURBO</strong> — ускоренные вращения,{" "}
                  <strong>SPIN</strong> (или <strong>Пробел</strong>) — вращение,{" "}
                  <strong>− / +</strong> — размер ставки, <strong>АВТОИГРА</strong> — серия
                  автоспинов.
                </p>
                <p>
                  Выданные фриспины (FS) запускаются с экрана приветствия кнопкой{" "}
                  <strong>«КРУТИТЬ»</strong> без списания с баланса. Все ставки засчитываются в
                  100% оборот, а выигрышные спины приносят <strong>+1 point</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
