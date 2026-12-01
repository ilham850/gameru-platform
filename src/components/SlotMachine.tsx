"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Home,
  Info,
  Minus,
  Plus,
  RotateCw,
  Sparkles,
  Zap,
  Play,
  Square,
  Trophy,
  X,
  ChevronDown,
  Check,
} from "lucide-react";
import type { GameItem, SlotSymbol } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
  [1, 0, 1, 2, 1],
];

interface SpinResult {
  grid: SlotSymbol[][];
  totalWin: number;
  winningCells: Set<string>;
  winningLinesCount: number;
  scatterCount: number;
  summary: string;
}

function pickWeightedSymbol(symbols: SlotSymbol[]): SlotSymbol {
  const weights = symbols.map((sym, idx) => {
    if (sym.isWild) return 8;
    if (sym.isScatter) return 9;
    return 12 + idx * 3;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < symbols.length; i++) {
    r -= weights[i];
    if (r <= 0) return symbols[i];
  }
  return symbols[symbols.length - 1];
}

function generateGrid(symbols: SlotSymbol[]): SlotSymbol[][] {
  return Array.from({ length: 5 }, () =>
    Array.from({ length: 3 }, () => pickWeightedSymbol(symbols))
  );
}

function evaluateGrid(
  grid: SlotSymbol[][],
  bet: number,
  currencySymbol: string
): SpinResult {
  const winningCells = new Set<string>();
  let totalWin = 0;
  let winningLinesCount = 0;

  for (const line of PAYLINES) {
    const lineSymbols = line.map((row, col) => grid[col][row]);
    const baseSym = lineSymbols.find((s) => !s.isWild && !s.isScatter);
    const targetSym = baseSym ?? lineSymbols[0];
    if (targetSym.isScatter) continue;

    let matchCount = 0;
    for (let col = 0; col < 5; col++) {
      const cell = lineSymbols[col];
      if (cell.id === targetSym.id || cell.isWild) {
        matchCount++;
      } else {
        break;
      }
    }

    if (matchCount >= 3) {
      const mult =
        matchCount === 5
          ? targetSym.multiplier5
          : matchCount === 4
          ? targetSym.multiplier4
          : targetSym.multiplier3;
      const lineWin = Number(((bet / 5) * mult).toFixed(2));
      totalWin += lineWin;
      winningLinesCount++;
      for (let col = 0; col < matchCount; col++) {
        winningCells.add(`${col}-${line[col]}`);
      }
    }
  }

  const scatterPositions: string[] = [];
  let scatterSym: SlotSymbol | null = null;
  for (let col = 0; col < 5; col++) {
    for (let row = 0; row < 3; row++) {
      if (grid[col][row].isScatter) {
        scatterPositions.push(`${col}-${row}`);
        scatterSym = grid[col][row];
      }
    }
  }

  if (scatterPositions.length >= 3 && scatterSym) {
    const mult =
      scatterPositions.length >= 5
        ? scatterSym.multiplier5
        : scatterPositions.length === 4
        ? scatterSym.multiplier4
        : scatterSym.multiplier3;
    totalWin += Number((bet * mult).toFixed(2));
    scatterPositions.forEach((pos) => winningCells.add(pos));
  }

  totalWin = Number(totalWin.toFixed(2));
  const formattedWin = `${totalWin.toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currencySymbol}`;

  let summary = "";
  if (totalWin > 0) {
    if (totalWin >= bet * 15) {
      summary = `МЕГА ВЫИГРЫШ! +${formattedWin}`;
    } else if (totalWin >= bet * 6) {
      summary = `КРУПНЫЙ ВЫИГРЫШ! +${formattedWin}`;
    } else if (scatterPositions.length >= 3) {
      summary = `БОНУС SCATTER (${scatterPositions.length}x)! +${formattedWin}`;
    } else {
      summary = `Выигрыш (${winningLinesCount} лин.) • +${formattedWin}`;
    }
  }

  return {
    grid,
    totalWin,
    winningCells,
    winningLinesCount,
    scatterCount: scatterPositions.length,
    summary,
  };
}

export default function SlotMachine({ game }: { game: GameItem }) {
  const {
    balance,
    currency,
    setCurrency,
    currencyInfo,
    convertFromRub,
    deductBalance,
    addBalance,
    recordSpinStats,
    setDepositModalOpen,
  } = useCasino();

  const initialGrid = useMemo(
    () =>
      Array.from({ length: 5 }, (_, c) =>
        Array.from({ length: 3 }, (_, r) => game.symbols[(c + r) % game.symbols.length])
      ),
    [game.symbols]
  );

  // Loading splash screen state (0% -> 100% -> reveal)
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [splashFading, setSplashFading] = useState<boolean>(false);
  const [splashDone, setSplashDone] = useState<boolean>(false);

  const [grid, setGrid] = useState<SlotSymbol[][]>(initialGrid);
  const [betIndex, setBetIndex] = useState<number>(2);
  const [lastWinRub, setLastWinRub] = useState<number>(0);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [spinningReels, setSpinningReels] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [turboMode, setTurboMode] = useState<boolean>(false);
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [showPaytable, setShowPaytable] = useState<boolean>(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState<boolean>(false);

  const betSteps = currencyInfo.betSteps;
  const safeBetIndex = Math.min(betIndex, betSteps.length - 1);
  const bet = betSteps[safeBetIndex];
  const lastWin = convertFromRub(lastWinRub);

  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spinIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const currencyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Smooth 0% -> 100% loading screen animation
  useEffect(() => {
    setLoadProgress(0);
    setSplashFading(false);
    setSplashDone(false);

    let current = 0;
    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    let doneTimer: ReturnType<typeof setTimeout> | null = null;

    const progressTimer = setInterval(() => {
      const step = Math.floor(Math.random() * 11) + 7;
      current = Math.min(100, current + step);
      setLoadProgress(current);

      if (current >= 100) {
        clearInterval(progressTimer);
        fadeTimer = setTimeout(() => {
          setSplashFading(true);
          doneTimer = setTimeout(() => {
            setSplashDone(true);
          }, 520);
        }, 220);
      }
    }, 85);

    return () => {
      clearInterval(progressTimer);
      if (fadeTimer) clearTimeout(fadeTimer);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, [game.slug]);

  useEffect(() => {
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
      if (spinIntervalRef.current) clearInterval(spinIntervalRef.current);
      timeoutsRef.current.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    setGrid(initialGrid);
    setWinningCells(new Set());
    setLastWinRub(0);
    setAutoSpin(false);
    setStatusMessage("");
  }, [game.title, initialGrid]);

  const handleSpin = useCallback(() => {
    if (isSpinning || !splashDone) return;

    if (balance < bet) {
      setAutoSpin(false);
      setStatusMessage("Недостаточно средств на балансе!");
      setDepositModalOpen(true);
      return;
    }

    const ok = deductBalance(bet);
    if (!ok) return;

    setIsSpinning(true);
    setWinningCells(new Set());
    setLastWinRub(0);
    setStatusMessage("");
    setSpinningReels([true, true, true, true, true]);

    const finalGrid = generateGrid(game.symbols);
    const result = evaluateGrid(finalGrid, bet, currencyInfo.symbol);
    const rateSnapshot = currencyInfo.rateFromRub;

    const stoppedReels = [false, false, false, false, false];
    if (spinIntervalRef.current) clearInterval(spinIntervalRef.current);

    spinIntervalRef.current = setInterval(() => {
      setGrid((prev) =>
        prev.map((col, colIdx) =>
          stoppedReels[colIdx]
            ? finalGrid[colIdx]
            : Array.from(
                { length: 3 },
                () => game.symbols[Math.floor(Math.random() * game.symbols.length)]
              )
        )
      );
    }, 65);

    const baseDelay = turboMode ? 170 : 460;
    const stagger = turboMode ? 70 : 200;

    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];

    for (let col = 0; col < 5; col++) {
      const t = setTimeout(() => {
        stoppedReels[col] = true;
        setGrid((prev) => {
          const next = [...prev];
          next[col] = finalGrid[col];
          return next;
        });
        setSpinningReels((prev) => {
          const next = [...prev];
          next[col] = false;
          return next;
        });

        if (col === 4) {
          if (spinIntervalRef.current) {
            clearInterval(spinIntervalRef.current);
            spinIntervalRef.current = null;
          }
          setIsSpinning(false);
          setLastWinRub(
            result.totalWin > 0 ? Number((result.totalWin / rateSnapshot).toFixed(2)) : 0
          );
          setWinningCells(result.winningCells);
          setStatusMessage(result.totalWin > 0 ? result.summary : "");

          if (result.totalWin > 0) {
            addBalance(result.totalWin);
          }
          recordSpinStats(result.totalWin, game.title, game.slug);
        }
      }, baseDelay + col * stagger);

      timeoutsRef.current.push(t);
    }
  }, [
    isSpinning,
    splashDone,
    balance,
    bet,
    deductBalance,
    setDepositModalOpen,
    game.symbols,
    game.title,
    game.slug,
    currencyInfo.symbol,
    currencyInfo.rateFromRub,
    turboMode,
    addBalance,
    recordSpinStats,
  ]);

  useEffect(() => {
    if (!autoSpin || isSpinning || !splashDone) return;
    autoTimerRef.current = setTimeout(() => {
      handleSpin();
    }, turboMode ? 650 : 1200);

    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [autoSpin, isSpinning, splashDone, handleSpin, turboMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        splashDone &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSpin, splashDone]);

  const isBigWin = lastWin >= bet * 6;

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden px-3 py-3 sm:px-6 sm:py-4"
      style={{
        background: `radial-gradient(circle at 50% 18%, ${game.accentVia}60 0%, #070c1a 58%, #04060d 100%)`,
      }}
    >
      {/* Loading Splash Overlay (0% -> 100% -> Reveal) */}
      {!splashDone && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#03050a] px-6 transition-opacity duration-500 ${
            splashFading ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          <div className="flex w-full max-w-xs flex-col items-center space-y-6">
            <div className="relative h-[280px] w-[210px] sm:h-[320px] sm:w-[240px] overflow-hidden rounded-3xl border-2 border-amber-400/50 bg-[#070b14] shadow-[0_0_60px_rgba(251,191,36,0.28)]">
              <img
                src={`/games/${game.slug}.png`}
                alt={game.title}
                className="h-full w-full object-cover object-center"
              />
            </div>

            <div className="w-full space-y-2.5 text-center">
              <p className="text-sm font-black uppercase tracking-[0.2em] text-amber-300">
                {game.title}
              </p>

              <div className="h-2.5 w-full overflow-hidden rounded-full border border-amber-400/30 bg-white/10 p-[1px]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-sky-400 transition-all duration-100 ease-out shadow-[0_0_16px_rgba(251,191,36,0.6)]"
                  style={{ width: `${loadProgress}%` }}
                />
              </div>

              <p className="text-xs font-extrabold tabular-nums tracking-widest text-slate-300">
                Загрузка... {loadProgress}%
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Game Screen */}
      <div
        className={`mx-auto flex w-full max-w-[1100px] flex-1 flex-col justify-between transition-all duration-700 ease-out ${
          splashFading || splashDone
            ? "opacity-100 scale-100"
            : "opacity-0 scale-[0.97]"
        }`}
      >
        {/* Simplified Top Bar: Home Icon + Title + Info */}
        <div className="flex items-center justify-between gap-3 py-1">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="На главную"
              title="На главную"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/40 text-slate-200 backdrop-blur-md transition hover:border-amber-400/60 hover:bg-amber-400/15 hover:text-amber-300"
            >
              <Home className="h-5 w-5" />
            </Link>

            <h1 className="text-base font-black tracking-wide text-white sm:text-xl">
              {game.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {game.jackpotPool && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-[11px] font-black text-amber-300">
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                {game.jackpotPool}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowPaytable(true)}
              aria-label="Таблица выплат"
              title="Таблица выплат"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/40 text-slate-200 backdrop-blur-md transition hover:border-amber-400/60 hover:bg-amber-400/15 hover:text-amber-300 cursor-pointer"
            >
              <Info className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Center 5x3 Reel Matrix */}
        <div className="my-auto py-2 sm:py-3">
          <div className="relative mx-auto w-full max-w-[820px] rounded-3xl border-2 border-amber-400/40 bg-[#050812]/90 p-2.5 sm:p-4 shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_0_40px_rgba(0,0,0,0.85)]">
            {lastWin > 0 && !isSpinning && statusMessage && (
              <div className="pointer-events-none mb-2.5 flex items-center justify-center">
                <div
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs sm:text-sm font-black tracking-wide shadow-lg ${
                    isBigWin
                      ? "border-amber-300 bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 text-slate-950"
                      : "border-emerald-400/50 bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  {statusMessage}
                </div>
              </div>
            )}

            <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
              {grid.map((column, colIdx) => (
                <div
                  key={`reel-${colIdx}`}
                  className="flex flex-col gap-1.5 sm:gap-2.5 rounded-xl border border-white/10 bg-gradient-to-b from-[#0d152a] via-[#111c36] to-[#0a1021] p-1 sm:p-2 overflow-hidden"
                >
                  {column.map((sym, rowIdx) => {
                    const cellKey = `${colIdx}-${rowIdx}`;
                    const isWinning = !isSpinning && winningCells.has(cellKey);
                    const reelSpinning = spinningReels[colIdx];

                    return (
                      <div
                        key={cellKey}
                        className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border p-1 sm:p-1.5 transition-all duration-200 select-none ${
                          isWinning
                            ? "animate-win-cell border-amber-400 bg-gradient-to-br from-amber-500/30 via-yellow-500/15 to-sky-500/25 z-10"
                            : "border-white/5 bg-[#090f20]/85"
                        } ${reelSpinning ? "animate-reel-spin" : ""}`}
                      >
                        {sym.imageSrc ? (
                          <img
                            src={sym.imageSrc}
                            alt={sym.label}
                            className="h-[84%] w-[84%] object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)] pointer-events-none select-none"
                          />
                        ) : (
                          <span className="text-3xl sm:text-5xl drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]">
                            {sym.icon}
                          </span>
                        )}

                        {sym.isWild && (
                          <span className="absolute bottom-0.5 sm:bottom-1 rounded bg-gradient-to-r from-amber-400 to-yellow-500 px-1 sm:px-1.5 py-0.5 text-[7px] sm:text-[9px] font-black uppercase tracking-wider text-slate-950 shadow">
                            WILD
                          </span>
                        )}
                        {sym.isScatter && (
                          <span className="absolute bottom-0.5 sm:bottom-1 rounded bg-gradient-to-r from-fuchsia-500 to-sky-400 px-1 sm:px-1.5 py-0.5 text-[7px] sm:text-[9px] font-black uppercase tracking-wider text-slate-950 shadow">
                            SCATTER
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Clean Bottom Control Deck */}
        <div className="mx-auto w-full max-w-[820px] space-y-3 pb-1 pt-2">
          {/* AUTO (left) | ROUND SPIN (center) | TURBO (right) */}
          <div className="flex items-center justify-center gap-5 sm:gap-7">
            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              title="Автоигра"
              className={`flex h-12 w-12 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full border text-[9px] font-black uppercase tracking-wider transition cursor-pointer ${
                autoSpin
                  ? "border-rose-400 bg-rose-500/20 text-rose-300 shadow-[0_0_18px_rgba(244,63,94,0.3)]"
                  : "border-white/15 bg-black/45 text-slate-300 hover:border-amber-400/50 hover:text-white"
              }`}
            >
              {autoSpin ? (
                <Square className="h-4 w-4 mb-0.5 fill-rose-300" />
              ) : (
                <Play className="h-4 w-4 mb-0.5" />
              )}
              AUTO
            </button>

            <button
              type="button"
              disabled={isSpinning}
              onClick={handleSpin}
              aria-label="SPIN"
              className="glow-gold flex h-20 w-20 sm:h-24 sm:w-24 flex-col items-center justify-center rounded-full border-2 border-amber-200/70 bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 text-slate-950 shadow-[0_0_32px_rgba(251,191,36,0.45)] transition hover:scale-[1.05] hover:brightness-110 active:scale-[0.96] disabled:opacity-60 cursor-pointer"
            >
              <RotateCw
                className={`h-7 w-7 sm:h-8 sm:w-8 stroke-[2.6] ${
                  isSpinning ? "animate-spin" : ""
                }`}
              />
              <span className="mt-0.5 text-[10px] sm:text-xs font-black uppercase tracking-[0.16em]">
                SPIN
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTurboMode((v) => !v)}
              title="Турбо-режим"
              className={`flex h-12 w-12 sm:h-14 sm:w-14 flex-col items-center justify-center rounded-full border text-[9px] font-black uppercase tracking-wider transition cursor-pointer ${
                turboMode
                  ? "border-sky-400 bg-sky-500/20 text-sky-300 shadow-[0_0_18px_rgba(56,189,248,0.35)]"
                  : "border-white/15 bg-black/45 text-slate-300 hover:border-sky-400/50 hover:text-white"
              }`}
            >
              <Zap className="h-4 w-4 mb-0.5" />
              TURBO
            </button>
          </div>

          {/* Bottom Info Row: БАЛАНС + currency dropdown (left) | СТАВКА (center) | ВЫИГРЫШ (right) */}
          <div className="grid grid-cols-3 items-end gap-2 px-1 sm:px-2">
            {/* БАЛАНС + inline currency dropdown */}
            <div ref={currencyRef} className="relative flex flex-col items-start">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                БАЛАНС
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDepositModalOpen(true)}
                  className="text-left text-sm sm:text-lg font-black tabular-nums text-amber-300 transition hover:opacity-85 cursor-pointer"
                >
                  {balance.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <span className="text-[11px] font-bold text-amber-400/90">
                    {currencyInfo.symbol}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrencyMenuOpen((v) => !v)}
                  aria-label="Сменить валюту"
                  className="flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-black text-amber-200/90 transition hover:bg-white/10 hover:text-amber-300 cursor-pointer"
                >
                  <span>{currency}</span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform ${
                      currencyMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>

              {currencyMenuOpen && (
                <div className="absolute bottom-[calc(100%+8px)] left-0 z-40 w-44 overflow-hidden rounded-xl border border-amber-400/30 bg-[#0b1326]/95 p-1 shadow-2xl backdrop-blur-xl">
                  {CURRENCY_LIST.map((item) => {
                    const selected = item.code === currency;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => {
                          setCurrency(item.code);
                          setCurrencyMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                          selected
                            ? "bg-amber-400/15 text-amber-300"
                            : "text-slate-200 hover:bg-white/5"
                        }`}
                      >
                        <span>
                          {item.code} ({item.symbol})
                        </span>
                        {selected && <Check className="h-3.5 w-3.5 text-amber-400" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* СТАВКА (BET) */}
            <div className="flex flex-col items-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
                СТАВКА
              </p>
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={isSpinning || safeBetIndex === 0}
                  onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                  aria-label="Уменьшить ставку"
                  className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-amber-400/60 disabled:opacity-30 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[74px] text-center text-sm sm:text-base font-black tabular-nums text-white">
                  {bet.toLocaleString("ru-RU", {
                    minimumFractionDigits: bet < 10 ? 2 : 0,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <span className="text-[11px] font-bold text-sky-400">
                    {currencyInfo.symbol}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={isSpinning || safeBetIndex === betSteps.length - 1}
                  onClick={() =>
                    setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))
                  }
                  aria-label="Увеличить ставку"
                  className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-amber-400/60 disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* ВЫИГРЫШ (WIN) */}
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                ВЫИГРЫШ
              </p>
              <p
                className={`text-sm sm:text-lg font-black tabular-nums ${
                  lastWin > 0 ? "text-emerald-400" : "text-slate-200"
                }`}
              >
                {lastWin.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                <span className="text-[11px] font-bold text-emerald-400/80">
                  {currencyInfo.symbol}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Paytable Modal Overlay */}
      {showPaytable && (
        <div
          onClick={() => setShowPaytable(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[85dvh] overflow-y-auto rounded-2xl border border-amber-400/30 bg-[#0b1326] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                СИМВОЛЫ И ТАБЛИЦА ВЫПЛАТ ({game.title})
              </h2>
              <button
                type="button"
                onClick={() => setShowPaytable(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {game.symbols.map((sym) => (
                <div
                  key={sym.id}
                  className="flex flex-col items-center rounded-xl border border-white/10 bg-[#070d1d] p-3 text-center"
                >
                  {sym.imageSrc ? (
                    <img
                      src={sym.imageSrc}
                      alt={sym.label}
                      className="h-14 w-14 object-contain mb-2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]"
                    />
                  ) : (
                    <span className="text-3xl mb-1.5">{sym.icon}</span>
                  )}
                  <span className="text-[11px] font-bold text-white line-clamp-1">
                    {sym.label}
                  </span>
                  <div className="mt-2 w-full space-y-0.5 text-[10px] text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-500">3x</span>
                      <span className="font-bold text-amber-300">{sym.multiplier3}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">4x</span>
                      <span className="font-bold text-amber-300">{sym.multiplier4}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">5x</span>
                      <span className="font-bold text-sky-300">{sym.multiplier5}x</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
