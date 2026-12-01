"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Info,
  Minus,
  Plus,
  RotateCw,
  Sparkles,
  Zap,
  Play,
  Square,
  Trophy,
  Wallet,
} from "lucide-react";
import type { GameItem, SlotSymbol } from "@/data/games";
import { useCasino } from "@/context/CasinoContext";

const BET_STEPS = [0.5, 1, 2, 5, 10, 25, 50, 100];

// 10 classic 5x3 paylines: each entry is [rowForCol0, rowForCol1, rowForCol2, rowForCol3, rowForCol4]
const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1], // Middle straight
  [0, 0, 0, 0, 0], // Top straight
  [2, 2, 2, 2, 2], // Bottom straight
  [0, 1, 2, 1, 0], // V shape
  [2, 1, 0, 1, 2], // Inverted V
  [0, 0, 1, 2, 2], // Diagonal down
  [2, 2, 1, 0, 0], // Diagonal up
  [1, 0, 0, 0, 1], // Top arch
  [1, 2, 2, 2, 1], // Bottom arch
  [1, 0, 1, 2, 1], // Wave
];

interface SpinResult {
  grid: SlotSymbol[][]; // [col][row], 5 cols x 3 rows
  totalWin: number;
  winningCells: Set<string>;
  winningLinesCount: number;
  scatterCount: number;
  summary: string;
}

function pickWeightedSymbol(symbols: SlotSymbol[]): SlotSymbol {
  // Lower-tier symbols appear slightly more frequently than Wild/Scatter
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

function evaluateGrid(grid: SlotSymbol[][], bet: number): SpinResult {
  const winningCells = new Set<string>();
  let totalWin = 0;
  let winningLinesCount = 0;

  // Evaluate 10 paylines left-to-right
  for (const line of PAYLINES) {
    const lineSymbols = line.map((row, col) => grid[col][row]);

    // Find first non-wild symbol (excluding scatter)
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

      // Per-line bet is bet / 5 for balanced exciting payouts
      const lineWin = Number(((bet / 5) * mult).toFixed(2));
      totalWin += lineWin;
      winningLinesCount++;
      for (let col = 0; col < matchCount; col++) {
        winningCells.add(`${col}-${line[col]}`);
      }
    }
  }

  // Evaluate Scatter anywhere on the 5x3 grid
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

  let summary = "Şansını yenidən sına!";
  if (totalWin > 0) {
    if (totalWin >= bet * 15) {
      summary = `MEGA UDUŞ! +${totalWin.toFixed(2)} AZN`;
    } else if (totalWin >= bet * 6) {
      summary = `BÖYÜK UDUŞ! +${totalWin.toFixed(2)} AZN`;
    } else if (scatterPositions.length >= 3) {
      summary = `SCATTER BONUSU (${scatterPositions.length}x)! +${totalWin.toFixed(2)} AZN`;
    } else {
      summary = `${winningLinesCount} xəttdə uduş • +${totalWin.toFixed(2)} AZN`;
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

  const [grid, setGrid] = useState<SlotSymbol[][]>(initialGrid);
  const [betIndex, setBetIndex] = useState<number>(3); // Default 5.00 AZN
  const [lastWin, setLastWin] = useState<number>(0);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [statusMessage, setStatusMessage] = useState<string>(
    "5×3 çarx hazırdır — SPIN düyməsinə bas!"
  );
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
  const [recentHistory, setRecentHistory] = useState<
    { id: number; bet: number; win: number }[]
  >([]);

  const bet = BET_STEPS[betIndex];
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spinIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
      if (spinIntervalRef.current) clearInterval(spinIntervalRef.current);
      timeoutsRef.current.forEach(clearTimeout);
    };
  }, []);

  // Reset grid when switching game
  useEffect(() => {
    setGrid(initialGrid);
    setWinningCells(new Set());
    setLastWin(0);
    setAutoSpin(false);
    setStatusMessage(`${game.title} hazırdır — SPIN düyməsinə bas!`);
  }, [game.title, initialGrid]);

  const handleSpin = useCallback(() => {
    if (isSpinning) return;

    if (balance < bet) {
      setAutoSpin(false);
      setStatusMessage("Balans kifayət etmir! Davam etmək üçün Depozit edin.");
      setDepositModalOpen(true);
      return;
    }

    const ok = deductBalance(bet);
    if (!ok) return;

    setIsSpinning(true);
    setWinningCells(new Set());
    setLastWin(0);
    setStatusMessage("Çarxlar fırlanır...");
    setSpinningReels([true, true, true, true, true]);

    const finalGrid = generateGrid(game.symbols);
    const result = evaluateGrid(finalGrid, bet);

    // Visual cycling while reels spin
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

    const baseDelay = turboMode ? 180 : 480;
    const stagger = turboMode ? 75 : 210;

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

        // When last reel stops, finalize result
        if (col === 4) {
          if (spinIntervalRef.current) {
            clearInterval(spinIntervalRef.current);
            spinIntervalRef.current = null;
          }
          setIsSpinning(false);
          setLastWin(result.totalWin);
          setWinningCells(result.winningCells);
          setStatusMessage(result.summary);

          if (result.totalWin > 0) {
            addBalance(result.totalWin);
          }
          recordSpinStats(result.totalWin, game.title, game.slug);
          setRecentHistory((prev) => [
            { id: Date.now(), bet, win: result.totalWin },
            ...prev.slice(0, 5),
          ]);
        }
      }, baseDelay + col * stagger);

      timeoutsRef.current.push(t);
    }
  }, [
    isSpinning,
    balance,
    bet,
    deductBalance,
    setDepositModalOpen,
    game.symbols,
    game.title,
    game.slug,
    turboMode,
    addBalance,
    recordSpinStats,
  ]);

  // Auto-spin loop
  useEffect(() => {
    if (!autoSpin || isSpinning) return;
    autoTimerRef.current = setTimeout(() => {
      handleSpin();
    }, turboMode ? 650 : 1200);

    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [autoSpin, isSpinning, handleSpin, turboMode]);

  // Keyboard Spacebar to Spin
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSpin]);

  const isBigWin = lastWin >= bet * 6;

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb & Game Meta */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-[#0d152a] px-3.5 text-xs font-bold text-slate-200 transition hover:border-sky-400/40 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Lobbiyə qayıt
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black text-white sm:text-2xl">
                {game.title}
              </h1>
              <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-black text-amber-300">
                RTP {game.rtp}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {game.provider} • 5×3 Video Slot • 10 Ödəniş Xətti • Volatillik: {game.volatility}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowPaytable((v) => !v)}
          className={`flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition cursor-pointer ${
            showPaytable
              ? "border-amber-400/50 bg-amber-400/15 text-amber-300"
              : "border-white/10 bg-[#0d152a] text-slate-300 hover:border-white/25 hover:text-white"
          }`}
        >
          <Info className="h-4 w-4" />
          Ödəniş Cədvəli
        </button>
      </div>

      {/* Main Slot Cabinet */}
      <div
        className="relative overflow-hidden rounded-3xl border border-amber-400/25 p-4 sm:p-6 lg:p-7 shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
        style={{
          background: `radial-gradient(circle at 50% 0%, ${game.accentVia}66 0%, #090f20 62%, #060a14 100%)`,
        }}
      >
        {/* Cabinet Top Bar */}
        <div className="mb-3 sm:mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {game.symbols[0]?.imageSrc ? (
              <img
                src={game.symbols[0].imageSrc}
                alt={game.title}
                className="h-8 w-8 shrink-0 object-contain drop-shadow-[0_0_8px_rgba(251,191,36,0.4)]"
              />
            ) : (
              <span className="text-2xl">{game.heroGlyph}</span>
            )}
            <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-sky-300">
              10 PAYLINES • WILD &amp; SCATTER
            </span>
          </div>

          {game.jackpotPool && (
            <div className="flex items-center gap-2 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-500/20 to-yellow-500/10 px-4 py-1 text-xs font-black text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.2)]">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              JACKPOT: {game.jackpotPool}
            </div>
          )}
        </div>

        {/* 5x3 Reel Matrix Frame */}
        <div className="relative rounded-2xl border-2 border-amber-400/35 bg-[#050812]/90 p-2.5 sm:p-4 shadow-[inset_0_0_40px_rgba(0,0,0,0.85)]">
          {/* Win Banner Overlay */}
          {lastWin > 0 && !isSpinning && (
            <div className="pointer-events-none mb-3 flex items-center justify-center">
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs sm:text-sm font-black tracking-wide shadow-lg ${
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

          {/* 5 Columns x 3 Rows Grid */}
          <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
            {grid.map((column, colIdx) => (
              <div
                key={`reel-${colIdx}`}
                className="flex flex-col gap-1.5 sm:gap-2.5 rounded-xl border border-white/10 bg-gradient-to-b from-[#0d152a] via-[#111c36] to-[#0a1021] p-1.5 sm:p-2 overflow-hidden"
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
                          className="h-[82%] w-[82%] object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)] pointer-events-none select-none"
                        />
                      ) : (
                        <span className="text-3xl sm:text-5xl lg:text-[54px] drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]">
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

          {/* Status Ticker */}
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 px-1">
            <span>{lastWin > 0 && !isSpinning ? "Təbriklər! Uduş balansınıza köçürüldü." : statusMessage}</span>
            <span className="hidden sm:inline text-slate-500">
              Qısayol: <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-200">Space</kbd> = SPIN
            </span>
          </div>
        </div>

        {/* Control Deck: BALANS | BET | UDUŞ | SPIN */}
        <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-center">
          {/* BALANS */}
          <div className="lg:col-span-3 flex items-center justify-between rounded-2xl border border-white/10 bg-[#0b1326] px-4 py-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                BALANS
              </p>
              <p className="mt-0.5 text-lg font-black tabular-nums text-amber-300">
                {balance.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                <span className="text-xs text-amber-400/80">AZN</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDepositModalOpen(true)}
              aria-label="Balansı artır"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/15 text-amber-300 transition hover:bg-amber-400/25 cursor-pointer"
            >
              <Wallet className="h-4 w-4" />
            </button>
          </div>

          {/* BET Selector */}
          <div className="lg:col-span-3 flex items-center justify-between rounded-2xl border border-white/10 bg-[#0b1326] px-3.5 py-3">
            <button
              type="button"
              disabled={isSpinning || betIndex === 0}
              onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
              aria-label="Mərci azalt"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white transition hover:border-sky-400/50 disabled:opacity-35 cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>

            <div className="text-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                BET (MƏRC)
              </p>
              <p className="mt-0.5 text-lg font-black tabular-nums text-white">
                {bet.toFixed(2)} <span className="text-xs text-sky-400">AZN</span>
              </p>
            </div>

            <button
              type="button"
              disabled={isSpinning || betIndex === BET_STEPS.length - 1}
              onClick={() => setBetIndex((i) => Math.min(BET_STEPS.length - 1, i + 1))}
              aria-label="Mərci artır"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white transition hover:border-sky-400/50 disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* UDUŞ */}
          <div className="lg:col-span-3 flex items-center justify-between rounded-2xl border border-white/10 bg-[#0b1326] px-4 py-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                UDUŞ
              </p>
              <p
                className={`mt-0.5 text-lg font-black tabular-nums ${
                  lastWin > 0 ? "text-emerald-400" : "text-slate-300"
                }`}
              >
                {lastWin.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                <span className="text-xs text-emerald-400/80">AZN</span>
              </p>
            </div>
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => setBetIndex(BET_STEPS.length - 1)}
              className="rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-sky-300 hover:bg-sky-500/20 disabled:opacity-40 cursor-pointer"
            >
              MAX BET
            </button>
          </div>

          {/* Action Buttons: TURBO, AUTO, SPIN */}
          <div className="lg:col-span-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTurboMode((v) => !v)}
              title="Turbo rejim"
              className={`flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-2xl border text-[9px] font-black uppercase transition cursor-pointer ${
                turboMode
                  ? "border-sky-400 bg-sky-500/20 text-sky-300"
                  : "border-white/10 bg-[#0b1326] text-slate-400 hover:text-white"
              }`}
            >
              <Zap className="h-4 w-4 mb-0.5" />
              TURBO
            </button>

            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              title="Avto Spin"
              className={`flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-2xl border text-[9px] font-black uppercase transition cursor-pointer ${
                autoSpin
                  ? "border-rose-400 bg-rose-500/20 text-rose-300"
                  : "border-white/10 bg-[#0b1326] text-slate-400 hover:text-white"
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
              className="glow-gold flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-sky-400 px-5 text-base font-black uppercase tracking-[0.16em] text-slate-950 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              <RotateCw className={`h-5 w-5 stroke-[2.6] ${isSpinning ? "animate-spin" : ""}`} />
              SPIN
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Paytable & Recent Spin History */}
      {showPaytable && (
        <div className="rounded-2xl border border-white/10 bg-[#0c1427] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-wider text-white">
              Simvollar və Ödəniş Cədvəli ({game.title})
            </h2>
            <span className="text-xs text-slate-400">
              3, 4 və ya 5 eyni simvol soldan sağa
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
            {game.symbols.map((sym) => (
              <div
                key={sym.id}
                className="flex flex-col items-center rounded-xl border border-white/10 bg-[#090f20] p-3 text-center"
              >
                {sym.imageSrc ? (
                  <img
                    src={sym.imageSrc}
                    alt={sym.label}
                    className="h-12 w-12 sm:h-14 sm:w-14 object-contain mb-2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]"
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
      )}

      {/* Recent Spins Strip */}
      {recentHistory.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#0c1427] px-4 py-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            Son Fırlanmalar:
          </span>
          {recentHistory.map((item) => (
            <span
              key={item.id}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                item.win > 0
                  ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                  : "border-white/10 bg-white/5 text-slate-400"
              }`}
            >
              Mərc {item.bet.toFixed(2)} →{" "}
              {item.win > 0 ? `+${item.win.toFixed(2)} AZN` : "0.00 AZN"}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
