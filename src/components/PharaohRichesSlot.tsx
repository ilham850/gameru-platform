"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Info,
  Minus,
  Plus,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

const COLS = 5;
const ROWS = 3;

// Jackpot multipliers of total bet
const JACKPOT_MULTS = {
  GRAND: 1000,
  MAJOR: 200,
  MINOR: 50,
  MINI: 16,
} as const;

type JackpotTier = keyof typeof JACKPOT_MULTS;

interface PharaohSymbol {
  id: string;
  label: string;
  imageSrc: string;
  kind: "regular" | "wild" | "scatter" | "orb";
  pay2?: number;
  pay3?: number;
  pay4?: number;
  pay5?: number;
  weight: number;
}

interface OrbPrize {
  multiplier: number;
  jackpot?: "MINI" | "MINOR" | "MAJOR";
  label: string;
}

interface PharaohCell {
  uid: string;
  symbol: PharaohSymbol;
  orbPrize?: OrbPrize;
  locked?: boolean;
}

const PHARAOH_SYMBOLS: PharaohSymbol[] = [
  {
    id: "wild",
    label: "WILD (Фараон)",
    imageSrc: "/symbols/pharaoh-riches/wild.png",
    kind: "wild",
    weight: 6,
  },
  {
    id: "scatter",
    label: "SCATTER (Пирамида)",
    imageSrc: "/symbols/pharaoh-riches/scatter.png",
    kind: "scatter",
    pay3: 60,
    pay4: 120,
    pay5: 480,
    weight: 3,
  },
  {
    id: "orb",
    label: "ORB (Сфера)",
    imageSrc: "/symbols/pharaoh-riches/orb.png",
    kind: "orb",
    weight: 7,
  },
  {
    id: "anubis",
    label: "Анубис",
    imageSrc: "/symbols/pharaoh-riches/anubis.png",
    kind: "regular",
    pay2: 0.2,
    pay3: 1,
    pay4: 5,
    pay5: 15,
    weight: 8,
  },
  {
    id: "bastet",
    label: "Бастет",
    imageSrc: "/symbols/pharaoh-riches/bastet.png",
    kind: "regular",
    pay3: 0.5,
    pay4: 3,
    pay5: 10,
    weight: 9,
  },
  {
    id: "scarab",
    label: "Скарабей",
    imageSrc: "/symbols/pharaoh-riches/scarab.png",
    kind: "regular",
    pay3: 0.5,
    pay4: 2.5,
    pay5: 10,
    weight: 10,
  },
  {
    id: "ankh",
    label: "Анкх",
    imageSrc: "/symbols/pharaoh-riches/ankh.png",
    kind: "regular",
    pay3: 0.5,
    pay4: 2.5,
    pay5: 10,
    weight: 10,
  },
  {
    id: "eye_horus",
    label: "Око Гора",
    imageSrc: "/symbols/pharaoh-riches/eye_horus.png",
    kind: "regular",
    pay3: 0.5,
    pay4: 2,
    pay5: 7.5,
    weight: 11,
  },
  {
    id: "k",
    label: "Король (K)",
    imageSrc: "/symbols/pharaoh-riches/k.png",
    kind: "regular",
    pay3: 0.5,
    pay4: 1,
    pay5: 5,
    weight: 14,
  },
  {
    id: "q",
    label: "Дама (Q)",
    imageSrc: "/symbols/pharaoh-riches/q.png",
    kind: "regular",
    pay3: 0.5,
    pay4: 1,
    pay5: 5,
    weight: 14,
  },
  {
    id: "j",
    label: "Валет (J)",
    imageSrc: "/symbols/pharaoh-riches/j.png",
    kind: "regular",
    pay3: 0.5,
    pay4: 1,
    pay5: 5,
    weight: 15,
  },
  {
    id: "10",
    label: "Десятка (10)",
    imageSrc: "/symbols/pharaoh-riches/10.png",
    kind: "regular",
    pay3: 0.5,
    pay4: 1,
    pay5: 5,
    weight: 15,
  },
];

const SYMBOL_MAP = new Map(PHARAOH_SYMBOLS.map((s) => [s.id, s]));
const SCATTER_SYM = SYMBOL_MAP.get("scatter")!;
const ORB_SYM = SYMBOL_MAP.get("orb")!;
const REGULAR_SYMS = PHARAOH_SYMBOLS.filter((s) => s.kind === "regular");

// 50 classic left-to-right 5x3 paylines (row index 0=top, 1=middle, 2=bottom)
const PAYLINES_50: [number, number, number, number, number][] = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 0, 0],
  [2, 2, 1, 2, 2],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
  [0, 1, 1, 1, 0],
  [2, 1, 1, 1, 2],
  [1, 0, 1, 0, 1],
  [1, 2, 1, 2, 1],
  [0, 1, 0, 1, 0],
  [2, 1, 2, 1, 2],
  [1, 1, 0, 1, 1],
  [1, 1, 2, 1, 1],
  [0, 0, 2, 0, 0],
  [2, 2, 0, 2, 2],
  [0, 2, 2, 2, 0],
  [2, 0, 0, 0, 2],
  [1, 0, 2, 0, 1],
  [1, 2, 0, 2, 1],
  [0, 2, 0, 2, 0],
  [2, 0, 2, 0, 2],
  [0, 2, 1, 2, 0],
  [2, 0, 1, 0, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 1, 2, 1],
  [1, 2, 1, 0, 1],
  [0, 1, 2, 2, 2],
  [2, 1, 0, 0, 0],
  [0, 0, 0, 1, 2],
  [2, 2, 2, 1, 0],
  [0, 1, 1, 2, 2],
  [2, 1, 1, 0, 0],
  [1, 1, 0, 0, 1],
  [1, 1, 2, 2, 1],
  [0, 1, 0, 1, 2],
  [2, 1, 2, 1, 0],
  [1, 0, 0, 1, 2],
  [1, 2, 2, 1, 0],
  [0, 2, 1, 0, 2],
  [2, 0, 1, 2, 0],
  [0, 1, 2, 1, 2],
  [2, 1, 0, 1, 0],
  [1, 0, 2, 2, 1],
  [1, 2, 0, 0, 1],
  [0, 2, 2, 1, 0],
];

const FREE_GAMES_OPTIONS = [
  {
    id: "fg-6",
    spins: 6,
    bonusWildBoost: 2.3,
    bonusOrbBoost: 1.6,
    title: "6 БЕСПЛАТНЫХ ИГР",
    subtitle: "Максимум WILD и ORB • Высокая волатильность",
    accent: "from-amber-400 via-orange-500 to-rose-600",
  },
  {
    id: "fg-9",
    spins: 9,
    bonusWildBoost: 1.75,
    bonusOrbBoost: 1.35,
    title: "9 БЕСПЛАТНЫХ ИГР",
    subtitle: "Усиленные WILD и ORB • Сбалансированный риск",
    accent: "from-sky-400 via-blue-500 to-indigo-600",
  },
  {
    id: "fg-12",
    spins: 12,
    bonusWildBoost: 1.35,
    bonusOrbBoost: 1.15,
    title: "12 БЕСПЛАТНЫХ ИГР",
    subtitle: "Больше вращений • Классический режим",
    accent: "from-emerald-400 via-teal-500 to-cyan-600",
  },
] as const;

type FreeGameOption = (typeof FREE_GAMES_OPTIONS)[number];

let uidSeq = 1;
function nextUid() {
  uidSeq += 1;
  return `pr-${uidSeq}`;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function formatMoney(value: number, symbol: string): string {
  return `${value.toLocaleString("ru-RU", {
    minimumFractionDigits: value < 1000 ? 2 : 0,
    maximumFractionDigits: 2,
  })} ${symbol}`;
}

function playTone(
  freq: number,
  duration = 0.14,
  type: OscillatorType = "triangle",
  gainPeak = 0.06
) {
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
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
    setTimeout(() => ctx.close().catch(() => {}), (duration + 0.1) * 1000);
  } catch {
    // ignore
  }
}

function rollOrbPrize(): OrbPrize {
  const table: { weight: number; prize: OrbPrize }[] = [
    { weight: 28, prize: { multiplier: 1, label: "1x" } },
    { weight: 24, prize: { multiplier: 2, label: "2x" } },
    { weight: 18, prize: { multiplier: 3, label: "3x" } },
    { weight: 12, prize: { multiplier: 5, label: "5x" } },
    { weight: 7, prize: { multiplier: 8, label: "8x" } },
    { weight: 4.5, prize: { multiplier: 10, label: "10x" } },
    { weight: 3.2, prize: { multiplier: JACKPOT_MULTS.MINI, jackpot: "MINI", label: "MINI" } },
    { weight: 1.8, prize: { multiplier: 25, label: "25x" } },
    { weight: 1.0, prize: { multiplier: JACKPOT_MULTS.MINOR, jackpot: "MINOR", label: "MINOR" } },
    { weight: 0.35, prize: { multiplier: 100, label: "100x" } },
    { weight: 0.15, prize: { multiplier: JACKPOT_MULTS.MAJOR, jackpot: "MAJOR", label: "MAJOR" } },
  ];
  const total = table.reduce((acc, item) => acc + item.weight, 0);
  let r = Math.random() * total;
  for (const item of table) {
    r -= item.weight;
    if (r <= 0) return item.prize;
  }
  return table[0].prize;
}

function pickCellSymbol(
  colIdx: number,
  colHasScatter: boolean,
  wildBoost = 1,
  orbBoost = 1
): PharaohCell {
  const pool: { sym: PharaohSymbol; weight: number }[] = [];
  for (const sym of PHARAOH_SYMBOLS) {
    // WILD only appears on reels 2, 3, 4, 5 (colIdx 1..4)
    if (sym.kind === "wild" && colIdx === 0) continue;
    // Max 1 Scatter per column
    if (sym.kind === "scatter" && colHasScatter) continue;
    let w = sym.weight;
    if (sym.kind === "wild") w *= wildBoost;
    if (sym.kind === "orb") w *= orbBoost;
    pool.push({ sym, weight: w });
  }
  const total = pool.reduce((acc, item) => acc + item.weight, 0);
  let r = Math.random() * total;
  let chosen = REGULAR_SYMS[0];
  for (const item of pool) {
    r -= item.weight;
    if (r <= 0) {
      chosen = item.sym;
      break;
    }
  }
  return {
    uid: nextUid(),
    symbol: chosen,
    orbPrize: chosen.kind === "orb" ? rollOrbPrize() : undefined,
  };
}

function generateBoard(wildBoost = 1, orbBoost = 1): PharaohCell[][] {
  return Array.from({ length: COLS }, (_, colIdx) => {
    let hasScatter = false;
    return Array.from({ length: ROWS }, () => {
      const cell = pickCellSymbol(colIdx, hasScatter, wildBoost, orbBoost);
      if (cell.symbol.kind === "scatter") hasScatter = true;
      return cell;
    });
  });
}

function generateSpinBuffer(): PharaohSymbol[][] {
  return Array.from({ length: COLS }, (_, colIdx) =>
    Array.from({ length: ROWS }, (_, rowIdx) => {
      const idx =
        (colIdx * 2 + rowIdx * 3 + Math.floor(Math.random() * REGULAR_SYMS.length)) %
        REGULAR_SYMS.length;
      return REGULAR_SYMS[idx];
    })
  );
}

function evaluateBoard(board: PharaohCell[][], bet: number) {
  const winningCells = new Set<string>();
  const winningLines: number[] = [];
  let lineWinTotal = 0;

  // 1. Evaluate all 50 paylines left-to-right starting at reel 0
  for (let lineIdx = 0; lineIdx < PAYLINES_50.length; lineIdx++) {
    const pattern = PAYLINES_50[lineIdx];
    const firstCell = board[0][pattern[0]];
    const target = firstCell.symbol;
    // Reel 0 never has WILD, and Orb/Scatter don't form regular paylines
    if (target.kind !== "regular") continue;

    let matchCount = 1;
    for (let c = 1; c < COLS; c++) {
      const sym = board[c][pattern[c]].symbol;
      if (sym.id === target.id || sym.kind === "wild") {
        matchCount += 1;
      } else {
        break;
      }
    }

    let mult = 0;
    if (matchCount === 5) mult = target.pay5 ?? 0;
    else if (matchCount === 4) mult = target.pay4 ?? 0;
    else if (matchCount === 3) mult = target.pay3 ?? 0;
    else if (matchCount === 2) mult = target.pay2 ?? 0;

    if (mult > 0) {
      // Scale line win relative to bet (50-line distribution: per-line payout = bet * mult / 50?
      // Wait: user specified Anubis 5x = 15x of bet (base €4.50 at €0.30 bet), so mult is directly of total bet!
      // Dividing by 50 would give 0.3x instead of 15x. Using bet * mult directly matches €4.50 / €0.30 = 15x!)
      lineWinTotal = round2(lineWinTotal + (bet * mult) / 5);
      // Note: to keep 50-line totals realistic while honoring the paytable display, if 1 line hits Anubis 5x
      // let's pay exact bet * mult for the best line per symbol or direct bet * mult / 5?
      // Wait — user explicitly wrote: "Анубис: 5x = 15x от ставки (база €4.50 при ставке €0.30)".
      // So a single winning line of 5 Anubis MUST pay exactly bet * 15!
      winningLines.push(lineIdx + 1);
      for (let c = 0; c < matchCount; c++) {
        winningCells.add(`${c}-${pattern[c]}`);
      }
    }
  }

  // Recompute exact paytable lineWinTotal (bet * mult per winning line)
  lineWinTotal = 0;
  for (const lineNum of winningLines) {
    const pattern = PAYLINES_50[lineNum - 1];
    const target = board[0][pattern[0]].symbol;
    let matchCount = 1;
    for (let c = 1; c < COLS; c++) {
      const sym = board[c][pattern[c]].symbol;
      if (sym.id === target.id || sym.kind === "wild") matchCount += 1;
      else break;
    }
    const mult =
      matchCount === 5
        ? target.pay5 ?? 0
        : matchCount === 4
        ? target.pay4 ?? 0
        : matchCount === 3
        ? target.pay3 ?? 0
        : matchCount === 2
        ? target.pay2 ?? 0
        : 0;
    lineWinTotal = round2(lineWinTotal + bet * mult);
  }

  // 2. Count Scatters anywhere on board
  const scatterCells: string[] = [];
  const orbCells: string[] = [];
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const sym = board[c][r].symbol;
      if (sym.kind === "scatter") scatterCells.push(`${c}-${r}`);
      if (sym.kind === "orb") orbCells.push(`${c}-${r}`);
    }
  }

  const scatterCount = scatterCells.length;
  const scatterMult =
    scatterCount >= 5
      ? SCATTER_SYM.pay5 ?? 480
      : scatterCount === 4
      ? SCATTER_SYM.pay4 ?? 120
      : scatterCount === 3
      ? SCATTER_SYM.pay3 ?? 60
      : 0;
  const scatterWin = round2(bet * scatterMult);
  if (scatterCount >= 3) {
    scatterCells.forEach((k) => winningCells.add(k));
  }

  return {
    totalWin: round2(lineWinTotal + scatterWin),
    lineWinTotal,
    scatterWin,
    scatterCount,
    orbCount: orbCells.length,
    winningCells,
    winningLines,
  };
}

export default function PharaohRichesSlot({ game }: { game: GameItem }) {
  const {
    balance,
    currency,
    setCurrency,
    currencyInfo,
    deductBalance,
    addBalance,
    recordSpinStats,
    setDepositModalOpen,
  } = useCasino();

  const [grid, setGrid] = useState<PharaohCell[][]>(() => generateBoard());
  const [spinBuffer, setSpinBuffer] = useState<PharaohSymbol[][]>(() =>
    generateSpinBuffer()
  );
  const [betIndex, setBetIndex] = useState(2);
  const [lastWin, setLastWin] = useState(0);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinningCols, setSpinningCols] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [bouncingCols, setBouncingCols] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [turboMode, setTurboMode] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showRules, setShowRules] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState("");

  // Free Games Selection & Active State
  const [freeGamesPickerOpen, setFreeGamesPickerOpen] = useState(false);
  const [freeGamesActive, setFreeGamesActive] = useState(false);
  const [freeGamesRemaining, setFreeGamesRemaining] = useState(0);
  const [freeGamesTotal, setFreeGamesTotal] = useState(0);
  const [freeGamesWin, setFreeGamesWin] = useState(0);
  const [selectedFgOption, setSelectedFgOption] = useState<FreeGameOption>(
    FREE_GAMES_OPTIONS[1]
  );
  const [fgSummaryWin, setFgSummaryWin] = useState<number | null>(null);

  // Jackpot Mania Ultra (Hold & Spin) State (6+ Orbs)
  const [holdSpinActive, setHoldSpinActive] = useState(false);
  const [holdRespinsLeft, setHoldRespinsLeft] = useState(0);
  const [holdTotalWin, setHoldTotalWin] = useState<number | null>(null);
  const [holdGrandAwarded, setHoldGrandAwarded] = useState(false);

  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currencyRef = useRef<HTMLDivElement | null>(null);

  const betSteps = currencyInfo.betSteps;
  const safeBetIndex = Math.min(betIndex, betSteps.length - 1);
  const bet = betSteps[safeBetIndex];

  const jackpots = useMemo(
    () => ({
      GRAND: round2(bet * JACKPOT_MULTS.GRAND),
      MAJOR: round2(bet * JACKPOT_MULTS.MAJOR),
      MINOR: round2(bet * JACKPOT_MULTS.MINOR),
      MINI: round2(bet * JACKPOT_MULTS.MINI),
    }),
    [bet]
  );

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  useEffect(() => {
    return () => {
      timeoutsRef.current.forEach(clearTimeout);
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, []);

  const clearTimers = () => {
    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];
  };

  const startHoldAndSpin = useCallback(
    (triggerBoard: PharaohCell[][]) => {
      const lockedBoard = triggerBoard.map((col) =>
        col.map((cell) =>
          cell.symbol.kind === "orb" ? { ...cell, locked: true } : cell
        )
      );
      setGrid(lockedBoard);
      setHoldSpinActive(true);
      setHoldRespinsLeft(3);
      setHoldGrandAwarded(false);
      setAutoSpin(false);
      setStatusBanner("JACKPOT MANIA ULTRA • 3 РЕСПИНА!");
      if (soundEnabled) {
        playTone(523.25, 0.2, "triangle", 0.07);
        setTimeout(() => playTone(659.25, 0.22, "triangle", 0.07), 110);
        setTimeout(() => playTone(783.99, 0.3, "sine", 0.08), 220);
      }
    },
    [soundEnabled]
  );

  const runHoldAndSpinStep = useCallback(() => {
    if (isSpinning || !holdSpinActive || holdRespinsLeft <= 0) return;

    clearTimers();
    setIsSpinning(true);
    setSpinBuffer(generateSpinBuffer());

    // Spin only unlocked columns
    const colsToSpin = grid.map((col) => col.some((c) => !c.locked));
    setSpinningCols(colsToSpin);

    let landedNewOrb = false;
    const nextBoard: PharaohCell[][] = grid.map((col) =>
      col.map((cell) => {
        if (cell.locked) return cell;
        // ~20% chance per open cell to land a new locked Orb
        if (Math.random() < 0.2) {
          landedNewOrb = true;
          return {
            uid: nextUid(),
            symbol: ORB_SYM,
            orbPrize: rollOrbPrize(),
            locked: true,
          };
        }
        const filler = REGULAR_SYMS[Math.floor(Math.random() * REGULAR_SYMS.length)];
        return { uid: nextUid(), symbol: filler, locked: false };
      })
    );

    const delay = turboMode ? 240 : 480;
    const t = setTimeout(() => {
      setGrid(nextBoard);
      setSpinningCols([false, false, false, false, false]);
      setIsSpinning(false);

      const lockedOrbs = nextBoard.flat().filter((c) => c.locked && c.symbol.kind === "orb");
      const allFilled = lockedOrbs.length >= COLS * ROWS;

      if (landedNewOrb && soundEnabled) {
        playTone(740, 0.16, "sine", 0.07);
      }

      const nextRespins = allFilled
        ? 0
        : landedNewOrb
        ? 3
        : Math.max(0, holdRespinsLeft - 1);
      setHoldRespinsLeft(nextRespins);

      if (allFilled || nextRespins <= 0) {
        const orbsWin = lockedOrbs.reduce(
          (acc, c) => round2(acc + bet * (c.orbPrize?.multiplier ?? 1)),
          0
        );
        const grandBonus = allFilled ? jackpots.GRAND : 0;
        const totalBonusWin = round2(orbsWin + grandBonus);

        setHoldSpinActive(false);
        setHoldGrandAwarded(allFilled);
        setHoldTotalWin(totalBonusWin);
        setLastWin(totalBonusWin);

        if (freeGamesActive) {
          setFreeGamesWin((prev) => round2(prev + totalBonusWin));
        } else if (totalBonusWin > 0) {
          addBalance(totalBonusWin);
          recordSpinStats(totalBonusWin, game.title, game.slug);
        }

        setStatusBanner(
          allFilled
            ? `GRAND ДЖЕКПОТ! +${formatMoney(totalBonusWin, currencyInfo.symbol)}`
            : `JACKPOT MANIA ULTRA • +${formatMoney(totalBonusWin, currencyInfo.symbol)}`
        );
        if (soundEnabled) {
          playTone(880, 0.35, "triangle", 0.08);
        }
      } else if (landedNewOrb) {
        setStatusBanner(`НОВАЯ СФЕРА! Респины сброшены до 3`);
      } else {
        setStatusBanner(`JACKPOT MANIA ULTRA • Осталось респинов: ${nextRespins}`);
      }
    }, delay);

    timeoutsRef.current.push(t);
  }, [
    isSpinning,
    holdSpinActive,
    holdRespinsLeft,
    grid,
    turboMode,
    soundEnabled,
    bet,
    jackpots.GRAND,
    freeGamesActive,
    addBalance,
    recordSpinStats,
    game.title,
    game.slug,
    currencyInfo.symbol,
  ]);

  const handleSelectFreeGames = (opt: FreeGameOption) => {
    setSelectedFgOption(opt);
    setFreeGamesPickerOpen(false);
    setFreeGamesActive(true);
    setFreeGamesTotal(opt.spins);
    setFreeGamesRemaining(opt.spins);
    setFreeGamesWin(0);
    setStatusBanner(`${opt.title} АКТИВИРОВАНЫ!`);
    if (soundEnabled) playTone(660, 0.25, "triangle", 0.07);
  };

  const handleSpin = useCallback(() => {
    if (
      isSpinning ||
      freeGamesPickerOpen ||
      fgSummaryWin !== null ||
      holdTotalWin !== null
    ) {
      return;
    }

    if (holdSpinActive) {
      runHoldAndSpinStep();
      return;
    }

    const inFreeGames = freeGamesActive && freeGamesRemaining > 0;
    let remainingAfterSpin = freeGamesRemaining;

    if (!inFreeGames) {
      if (balance < bet) {
        setAutoSpin(false);
        setStatusBanner("Недостаточно средств на балансе");
        setDepositModalOpen(true);
        return;
      }
      if (!deductBalance(bet, "bet")) return;
    } else {
      remainingAfterSpin = Math.max(0, freeGamesRemaining - 1);
      setFreeGamesRemaining(remainingAfterSpin);
    }

    clearTimers();
    setIsSpinning(true);
    setWinningCells(new Set());
    setLastWin(0);
    setStatusBanner("");
    setSpinBuffer(generateSpinBuffer());
    setSpinningCols([true, true, true, true, true]);
    setBouncingCols([false, false, false, false, false]);

    if (soundEnabled) playTone(210, 0.08, "triangle", 0.04);

    const wildBoost = inFreeGames ? selectedFgOption.bonusWildBoost : 1;
    const orbBoost = inFreeGames ? selectedFgOption.bonusOrbBoost : 1;
    const nextBoard = generateBoard(wildBoost, orbBoost);

    const baseDelay = turboMode ? 120 : 250;
    const stagger = turboMode ? 55 : 130;

    for (let c = 0; c < COLS; c++) {
      const tCol = setTimeout(() => {
        setGrid((prev) => {
          const copy = [...prev];
          copy[c] = nextBoard[c];
          return copy;
        });
        setSpinningCols((prev) => {
          const copy = [...prev];
          copy[c] = false;
          return copy;
        });
        setBouncingCols((prev) => {
          const copy = [...prev];
          copy[c] = true;
          return copy;
        });

        const tBounce = setTimeout(() => {
          setBouncingCols((prev) => {
            const copy = [...prev];
            copy[c] = false;
            return copy;
          });
        }, 220);
        timeoutsRef.current.push(tBounce);

        if (soundEnabled) {
          const hasSpecial = nextBoard[c].some(
            (cell) => cell.symbol.kind === "scatter" || cell.symbol.kind === "orb"
          );
          playTone(
            hasSpecial ? 580 + c * 40 : 200 + c * 20,
            hasSpecial ? 0.12 : 0.05,
            hasSpecial ? "triangle" : "sine",
            0.045
          );
        }

        if (c === COLS - 1) {
          const result = evaluateBoard(nextBoard, bet);
          setWinningCells(result.winningCells);
          setLastWin(result.totalWin);
          setIsSpinning(false);

          if (result.totalWin > 0) {
            if (soundEnabled) playTone(784, 0.22, "triangle", 0.07);
            setStatusBanner(
              result.winningLines.length > 0
                ? `ВЫИГРЫШ (${result.winningLines.length} лин.) • +${formatMoney(
                    result.totalWin,
                    currencyInfo.symbol
                  )}`
                : `ВЫИГРЫШ SCATTER • +${formatMoney(
                    result.totalWin,
                    currencyInfo.symbol
                  )}`
            );
          }

          // Check Jackpot Mania Ultra trigger (6+ Orbs)
          if (result.orbCount >= 6) {
            if (inFreeGames && result.totalWin > 0) {
              setFreeGamesWin((prev) => round2(prev + result.totalWin));
            } else if (!inFreeGames && result.totalWin > 0) {
              addBalance(result.totalWin);
              recordSpinStats(result.totalWin, game.title, game.slug);
            }
            const tHold = setTimeout(() => startHoldAndSpin(nextBoard), 450);
            timeoutsRef.current.push(tHold);
            return;
          }

          if (inFreeGames) {
            const updatedFgWin = round2(freeGamesWin + result.totalWin);
            setFreeGamesWin(updatedFgWin);

            if (result.scatterCount >= 3) {
              remainingAfterSpin += 5;
              setFreeGamesRemaining(remainingAfterSpin);
              setFreeGamesTotal((prev) => prev + 5);
              setStatusBanner("+5 БЕСПЛАТНЫХ ИГР!");
            }

            if (remainingAfterSpin <= 0) {
              setFreeGamesActive(false);
              if (updatedFgWin > 0) {
                addBalance(updatedFgWin);
                recordSpinStats(updatedFgWin, game.title, game.slug);
              }
              setFgSummaryWin(updatedFgWin);
            }
          } else {
            if (result.totalWin > 0) {
              addBalance(result.totalWin);
            }
            recordSpinStats(result.totalWin, game.title, game.slug);

            if (result.scatterCount >= 3) {
              setAutoSpin(false);
              const tPick = setTimeout(() => setFreeGamesPickerOpen(true), 450);
              timeoutsRef.current.push(tPick);
            }
          }
        }
      }, baseDelay + c * stagger);
      timeoutsRef.current.push(tCol);
    }
  }, [
    isSpinning,
    freeGamesPickerOpen,
    fgSummaryWin,
    holdTotalWin,
    holdSpinActive,
    runHoldAndSpinStep,
    freeGamesActive,
    freeGamesRemaining,
    freeGamesWin,
    balance,
    bet,
    deductBalance,
    setDepositModalOpen,
    soundEnabled,
    selectedFgOption,
    turboMode,
    currencyInfo.symbol,
    addBalance,
    recordSpinStats,
    game.title,
    game.slug,
    startHoldAndSpin,
  ]);

  // Auto-spin / Free Games / Hold & Spin auto progression
  useEffect(() => {
    const shouldAuto =
      (autoSpin ||
        (freeGamesActive && freeGamesRemaining > 0) ||
        (holdSpinActive && holdRespinsLeft > 0)) &&
      !isSpinning &&
      !freeGamesPickerOpen &&
      fgSummaryWin === null &&
      holdTotalWin === null;

    if (!shouldAuto) return;

    autoTimerRef.current = setTimeout(
      () => handleSpin(),
      turboMode ? 520 : 1050
    );
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [
    autoSpin,
    freeGamesActive,
    freeGamesRemaining,
    holdSpinActive,
    holdRespinsLeft,
    isSpinning,
    freeGamesPickerOpen,
    fgSummaryWin,
    holdTotalWin,
    turboMode,
    handleSpin,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        !showRules &&
        !freeGamesPickerOpen &&
        fgSummaryWin === null &&
        holdTotalWin === null &&
        document.activeElement?.tagName !== "INPUT"
      ) {
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSpin, showRules, freeGamesPickerOpen, fgSummaryWin, holdTotalWin]);

  const handleMainSpinButton = () => {
    if (autoSpin) {
      setAutoSpin(false);
      return;
    }
    handleSpin();
  };

  return (
    <div className="relative flex h-dvh max-h-dvh w-full flex-col justify-between overflow-hidden bg-[#1a0d05] select-none">
      {/* Crisp Full-Viewport Egyptian Desert Background (zero blurred/empty bands) */}
      <div
        className="pointer-events-none fixed inset-0 h-dvh w-full bg-cover bg-center brightness-[0.78] md:brightness-[0.72]"
        style={{ backgroundImage: "url('/backgrounds/pharaoh-riches-scene.webp')" }}
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/75 md:hidden" />

      {/* Top Floating Bar: Catalog + Balance / Currency / Sound (never overlaps cabinet) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-2.5 py-2 sm:px-4">
        <Link
          href="/"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-black/65 px-3 py-1.5 text-[11px] sm:text-xs font-black text-amber-200 shadow-lg backdrop-blur-md transition hover:border-amber-200 hover:bg-black/80"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Каталог</span>
        </Link>

        {/* Active Bonus Status Pill (Free Games or Jackpot Mania Ultra) */}
        {(freeGamesActive || holdSpinActive) && (
          <div className="pointer-events-none hidden md:inline-flex items-center gap-2 rounded-full border border-amber-300/75 bg-gradient-to-r from-[#2c1205]/95 via-[#431a08]/95 to-[#2c1205]/95 px-4 py-1 text-xs font-black text-amber-200 shadow-lg">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            {holdSpinActive ? (
              <span>JACKPOT MANIA ULTRA • РЕСПИНЫ: {holdRespinsLeft}</span>
            ) : (
              <span>
                FREE GAMES: {freeGamesRemaining} / {freeGamesTotal} • ВЫИГРЫШ:{" "}
                {formatMoney(freeGamesWin, currencyInfo.symbol)}
              </span>
            )}
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div
            ref={currencyRef}
            className="relative flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-black/70 px-3 py-1 shadow-lg backdrop-blur-md"
          >
            <span className="hidden sm:inline text-[9px] font-bold uppercase tracking-wider text-amber-200/80">
              БАЛАНС
            </span>
            <button
              type="button"
              onClick={() => setDepositModalOpen(true)}
              className="text-xs sm:text-sm font-black tabular-nums text-amber-300 hover:text-amber-200 cursor-pointer"
            >
              {balance.toLocaleString("ru-RU", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              {currencyInfo.symbol}
            </button>
            <button
              type="button"
              disabled={freeGamesActive || holdSpinActive}
              onClick={() => setCurrencyMenuOpen((v) => !v)}
              className="flex items-center gap-0.5 rounded-md px-1 py-0.5 text-[10px] font-black text-amber-100 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            >
              <span>{currency}</span>
              <ChevronDown className="h-3 w-3" />
            </button>

            {currencyMenuOpen && (
              <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-40 overflow-hidden rounded-xl border border-amber-400/40 bg-[#140b05]/95 p-1 shadow-2xl">
                {CURRENCY_LIST.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setCurrency(item.code);
                      setCurrencyMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                      item.code === currency
                        ? "bg-amber-400/20 text-amber-300"
                        : "text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    <span>
                      {item.code} ({item.symbol})
                    </span>
                    {item.code === currency && (
                      <Check className="h-3.5 w-3.5 text-amber-300" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowRules(true)}
            aria-label="Правила игры"
            className="flex md:hidden h-8 w-8 items-center justify-center rounded-full border border-amber-300/60 bg-black/70 text-amber-200 shadow-lg transition hover:border-amber-200 cursor-pointer"
          >
            <Info className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label="Звук"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-amber-300/60 bg-black/70 text-amber-200 shadow-lg transition hover:border-amber-200 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>
        </div>
      </div>

      {/* ================= MOBILE FULL-SCREEN PORTRAIT LAYOUT (< 768px) ================= */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between gap-2 px-2.5 pt-12 pb-3 md:hidden">
        {/* Live Jackpots Row (GRAND / MAJOR / MINOR / MINI) */}
        <div className="shrink-0 grid grid-cols-4 gap-1.5">
          {(
            [
              { tier: "GRAND", bg: "from-red-900/95 to-red-950/95 border-amber-400/70 text-amber-200" },
              { tier: "MAJOR", bg: "from-purple-900/95 to-purple-950/95 border-fuchsia-400/70 text-fuchsia-200" },
              { tier: "MINOR", bg: "from-blue-900/95 to-indigo-950/95 border-sky-400/70 text-sky-200" },
              { tier: "MINI", bg: "from-emerald-900/95 to-teal-950/95 border-emerald-400/70 text-emerald-200" },
            ] as { tier: JackpotTier; bg: string }[]
          ).map(({ tier, bg }) => (
            <div
              key={`mob-jp-${tier}`}
              className={`flex flex-col items-center justify-center rounded-xl border bg-gradient-to-b px-1 py-1 text-center shadow-md ${bg}`}
            >
              <span className="text-[8px] font-black uppercase tracking-wider opacity-90">
                {tier}
              </span>
              <span className="w-full truncate text-[10px] font-black tabular-nums leading-tight">
                {formatMoney(jackpots[tier], currencyInfo.symbol)}
              </span>
            </div>
          ))}
        </div>

        {/* Active Bonus / Status Banner */}
        {(freeGamesActive || holdSpinActive || statusBanner) && (
          <div className="shrink-0 flex justify-center">
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-300/80 bg-[#2c1204]/95 px-3 py-1 text-[11px] font-black text-amber-200 shadow-lg">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="truncate">
                {holdSpinActive
                  ? `JACKPOT MANIA • РЕСПИНЫ: ${holdRespinsLeft}`
                  : freeGamesActive
                  ? `FREE GAMES: ${freeGamesRemaining}/${freeGamesTotal} • ${formatMoney(freeGamesWin, currencyInfo.symbol)}`
                  : statusBanner}
              </span>
            </div>
          </div>
        )}

        {/* Center Full-Width 5x3 Reel Grid */}
        <div className="flex flex-1 min-h-0 w-full items-center justify-center">
          <div className="relative aspect-[5/3.35] max-h-full w-full overflow-hidden rounded-2xl border-2 border-amber-400/80 bg-gradient-to-b from-[#2a0f47]/95 via-[#1c0a33]/95 to-[#140726]/95 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.85),inset_0_0_30px_rgba(0,0,0,0.75)]">
            <div className="grid h-full w-full grid-cols-5 gap-1 overflow-hidden">
              {grid.map((column, colIdx) => {
                const isColSpinning = spinningCols[colIdx];
                const isColBouncing = bouncingCols[colIdx];
                const bufferSyms = spinBuffer[colIdx] ?? REGULAR_SYMS.slice(0, ROWS);
                const stripSyms = [...bufferSyms, ...bufferSyms];

                return (
                  <div
                    key={`mob-pr-col-${colIdx}`}
                    className="relative h-full w-full overflow-hidden rounded-lg bg-black/25"
                  >
                    {isColSpinning ? (
                      <div
                        className={`grid h-[200%] w-full grid-rows-6 will-change-transform ${
                          turboMode
                            ? "animate-olympus-strip-turbo"
                            : "animate-olympus-strip"
                        }`}
                      >
                        {stripSyms.map((sym, sIdx) => (
                          <div
                            key={`mob-pr-strip-${colIdx}-${sIdx}`}
                            className="flex h-full w-full items-center justify-center p-0.5"
                          >
                            <img
                              src={sym.imageSrc}
                              alt={sym.label}
                              draggable={false}
                              className="h-[88%] w-[88%] object-contain"
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        className={`grid h-full w-full grid-rows-3 ${
                          isColBouncing ? "animate-reel-stop-bounce" : ""
                        }`}
                      >
                        {column.slice(0, ROWS).map((cell, rowIdx) => {
                          const key = `${colIdx}-${rowIdx}`;
                          const isWin = winningCells.has(key);
                          const isOrb = cell.symbol.kind === "orb";

                          return (
                            <div
                              key={`mob-${cell.uid}`}
                              className={`relative flex h-full w-full items-center justify-center p-0.5 ${
                                isWin ? "animate-win-cell z-10" : ""
                              }`}
                            >
                              <img
                                src={cell.symbol.imageSrc}
                                alt={cell.symbol.label}
                                draggable={false}
                                className={`h-[88%] w-[88%] object-contain pointer-events-none select-none ${
                                  isWin
                                    ? "drop-shadow-[0_0_12px_rgba(251,191,36,0.95)]"
                                    : isOrb
                                    ? "drop-shadow-[0_0_10px_rgba(56,189,248,0.85)]"
                                    : ""
                                }`}
                              />
                              {isOrb && cell.orbPrize && (
                                <span className="pointer-events-none absolute rounded bg-black/80 px-1 py-0.5 text-[9px] font-black tabular-nums text-amber-300 border border-cyan-300/60 leading-none">
                                  {cell.orbPrize.jackpot
                                    ? cell.orbPrize.jackpot
                                    : formatMoney(
                                        round2(bet * cell.orbPrize.multiplier),
                                        currencyInfo.symbol
                                      )}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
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
              disabled={freeGamesActive || holdSpinActive}
              onClick={() => setAutoSpin((v) => !v)}
              aria-label="Автоигра"
              className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer disabled:opacity-40 ${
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
              disabled={
                (isSpinning && !autoSpin) ||
                freeGamesPickerOpen ||
                fgSummaryWin !== null ||
                holdTotalWin !== null
              }
              onClick={handleMainSpinButton}
              aria-label={autoSpin ? "Остановить автоигру" : "SPIN"}
              className={`relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-[0.95] disabled:opacity-65 cursor-pointer ${
                freeGamesActive || holdSpinActive
                  ? "drop-shadow-[0_0_26px_rgba(56,189,248,0.8)]"
                  : "drop-shadow-[0_0_24px_rgba(251,191,36,0.55)]"
              }`}
            >
              <img
                src="/buttons/btn_spin.png"
                alt="SPIN"
                className={`h-full w-full object-contain pointer-events-none select-none ${
                  isSpinning ? "scale-95 brightness-110" : ""
                }`}
              />
              {freeGamesActive && freeGamesRemaining > 0 && (
                <span className="absolute -bottom-1.5 rounded-full border border-amber-200/80 bg-gradient-to-r from-amber-500 to-orange-500 px-2 py-0.5 text-[9px] font-black uppercase text-slate-950 shadow-lg">
                  FS {freeGamesRemaining}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTurboMode((v) => !v)}
              aria-label="Турбо-режим"
              className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer ${
                turboMode
                  ? "scale-105 drop-shadow-[0_0_20px_rgba(56,189,248,0.85)]"
                  : "opacity-90"
              }`}
            >
              <img
                src="/buttons/btn_turbo.png"
                alt="TURBO"
                className="h-full w-full object-contain pointer-events-none select-none"
              />
              {turboMode && (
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
                {balance.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                {currencyInfo.symbol}
              </button>
            </div>

            <div className="flex flex-col items-center">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-amber-200/75">
                {freeGamesActive ? "FREE SPIN" : "СТАВКА"}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isSpinning || freeGamesActive || holdSpinActive || safeBetIndex === 0}
                  onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                  aria-label="Уменьшить ставку"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white disabled:opacity-30 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[68px] text-center text-sm font-black tabular-nums text-white">
                  {bet.toLocaleString("ru-RU", {
                    minimumFractionDigits: bet < 10 ? 2 : 0,
                    maximumFractionDigits: 2,
                  })}{" "}
                  {currencyInfo.symbol}
                </span>
                <button
                  type="button"
                  disabled={
                    isSpinning ||
                    freeGamesActive ||
                    holdSpinActive ||
                    safeBetIndex === betSteps.length - 1
                  }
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
                {lastWin.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                {currencyInfo.symbol}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP 16:9 INTEGRATED CABINET (>= 768px) ================= */}
      <div
        className="relative z-10 hidden md:flex h-full w-full items-center justify-center pt-9 pb-1 px-2"
        style={{ containerType: "size" }}
      >
        <div
          className="relative overflow-hidden rounded-xl sm:rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
          style={{
            width: "min(100cqw, calc(100cqh * 16 / 9))",
            height: "min(100cqh, calc(100cqw * 9 / 16))",
          }}
        >
          {/* Clean Cabinet Artwork */}
          <img
            src="/backgrounds/pharaoh-riches-scene.webp"
            alt="Pharaoh Riches"
            draggable={false}
            className="h-full w-full object-fill pointer-events-none select-none"
          />

          {/* Dynamic Jackpot Values Over Empty GRAND / MAJOR / MINOR / MINI Bars */}
          {(
            [
              { tier: "GRAND", left: "13.7%", color: "text-amber-200" },
              { tier: "MAJOR", left: "32.0%", color: "text-fuchsia-200" },
              { tier: "MINOR", left: "50.4%", color: "text-sky-200" },
              { tier: "MINI", left: "68.8%", color: "text-emerald-200" },
            ] as { tier: JackpotTier; left: string; color: string }[]
          ).map(({ tier, left, color }) => (
            <div
              key={tier}
              className="pointer-events-none absolute flex items-center justify-center px-1"
              style={{
                left,
                top: "5.2%",
                width: "17.5%",
                height: "6.4%",
              }}
            >
              <span
                className={`truncate font-black tabular-nums tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${color}`}
                style={{ fontSize: "clamp(10px, 1.85cqw, 20px)" }}
              >
                {formatMoney(jackpots[tier], currencyInfo.symbol)}
              </span>
            </div>
          ))}

          {/* Floating Status Banner inside top of reel frame */}
          {statusBanner && (
            <div
              className="pointer-events-none absolute z-30 flex justify-center px-2"
              style={{ left: "14%", right: "14%", top: "14.8%" }}
            >
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/85 bg-gradient-to-r from-[#2c1204]/95 via-[#5c2508]/95 to-[#2c1204]/95 px-3 py-0.5 text-[10px] sm:text-xs font-black text-amber-200 shadow-[0_4px_18px_rgba(0,0,0,0.8)] whitespace-nowrap truncate max-w-full">
                <Sparkles className="h-3 w-3 shrink-0 text-amber-300" />
                <span className="truncate">{statusBanner}</span>
              </div>
            </div>
          )}

          {/* 5x3 Reel Grid (Strictly clipped inside golden cabinet frame) */}
          <div
            className="absolute grid grid-cols-5 overflow-hidden"
            style={{
              left: "14.0%",
              top: "14.4%",
              width: "72.0%",
              height: "68.0%",
            }}
          >
            {grid.map((column, colIdx) => {
              const isColSpinning = spinningCols[colIdx];
              const isColBouncing = bouncingCols[colIdx];
              const bufferSyms = spinBuffer[colIdx] ?? REGULAR_SYMS.slice(0, ROWS);
              const stripSyms = [...bufferSyms, ...bufferSyms];

              return (
                <div
                  key={`pr-col-${colIdx}`}
                  className="relative h-full w-full overflow-hidden"
                >
                  {isColSpinning ? (
                    /* Seamless 6-row buffer strip (3 visible + 3 buffer, zero empty gaps) */
                    <div
                      className={`grid h-[200%] w-full grid-rows-6 will-change-transform ${
                        turboMode
                          ? "animate-olympus-strip-turbo"
                          : "animate-olympus-strip"
                      }`}
                    >
                      {stripSyms.map((sym, sIdx) => (
                        <div
                          key={`pr-strip-${colIdx}-${sIdx}`}
                          className="flex h-full w-full items-center justify-center overflow-hidden p-[4%]"
                        >
                          <img
                            src={sym.imageSrc}
                            alt={sym.label}
                            draggable={false}
                            className="h-[86%] w-[86%] object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    /* Settled 3-row reel */
                    <div
                      className={`grid h-full w-full grid-rows-3 ${
                        isColBouncing ? "animate-reel-stop-bounce" : ""
                      }`}
                    >
                      {column.slice(0, ROWS).map((cell, rowIdx) => {
                        const key = `${colIdx}-${rowIdx}`;
                        const isWin = winningCells.has(key);
                        const isOrb = cell.symbol.kind === "orb";
                        const isLocked = !!cell.locked;

                        return (
                          <div
                            key={cell.uid}
                            className={`relative flex h-full w-full items-center justify-center p-[4%] ${
                              isWin
                                ? "animate-win-cell z-10"
                                : isLocked
                                ? "z-10"
                                : ""
                            }`}
                          >
                            <img
                              src={cell.symbol.imageSrc}
                              alt={cell.symbol.label}
                              draggable={false}
                              className={`h-[86%] w-[86%] object-contain pointer-events-none select-none ${
                                isWin
                                  ? "drop-shadow-[0_0_16px_rgba(251,191,36,0.95)]"
                                  : isOrb
                                  ? "drop-shadow-[0_0_14px_rgba(56,189,248,0.85)]"
                                  : "drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
                              }`}
                            />

                            {/* Orb Cash / Jackpot Prize Label */}
                            {isOrb && cell.orbPrize && (
                              <span
                                className={`pointer-events-none absolute rounded-md px-1.5 py-0.5 font-black tabular-nums leading-none shadow-[0_2px_8px_rgba(0,0,0,0.95)] ${
                                  cell.orbPrize.jackpot === "MAJOR"
                                    ? "bg-gradient-to-r from-fuchsia-600 to-purple-700 text-amber-200 border border-amber-300/80"
                                    : cell.orbPrize.jackpot === "MINOR"
                                    ? "bg-gradient-to-r from-blue-600 to-indigo-700 text-sky-100 border border-sky-300/80"
                                    : cell.orbPrize.jackpot === "MINI"
                                    ? "bg-gradient-to-r from-emerald-600 to-teal-700 text-emerald-100 border border-emerald-300/80"
                                    : "bg-black/75 text-amber-300 border border-cyan-300/60"
                                }`}
                                style={{ fontSize: "clamp(9px, 1.35cqw, 15px)" }}
                              >
                                {cell.orbPrize.jackpot
                                  ? cell.orbPrize.jackpot
                                  : formatMoney(
                                      round2(bet * cell.orbPrize.multiplier),
                                      currencyInfo.symbol
                                    )}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ================= BOTTOM CONTROL PANEL HOTSPOTS ================= */}

          {/* 1. Info / Rules Button (i) */}
          <button
            type="button"
            onClick={() => setShowRules(true)}
            aria-label="Правила игры и таблица выплат"
            title="Правила игры (50 линий)"
            className="absolute rounded-lg transition hover:bg-amber-300/20 active:scale-95 cursor-pointer"
            style={{ left: "11.0%", top: "88.0%", width: "4.3%", height: "7.6%" }}
          />

          {/* 2. Bet Decrease (-) */}
          <button
            type="button"
            disabled={isSpinning || freeGamesActive || holdSpinActive || safeBetIndex === 0}
            onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
            aria-label="Уменьшить ставку"
            className="absolute rounded-l-lg transition hover:bg-amber-300/25 active:scale-95 disabled:opacity-35 cursor-pointer"
            style={{ left: "15.7%", top: "88.0%", width: "2.9%", height: "7.6%" }}
          />

          {/* 3. Dynamic Current Bet Display */}
          <div
            className="pointer-events-none absolute flex flex-col items-center justify-center leading-none"
            style={{ left: "18.6%", top: "88.0%", width: "14.3%", height: "7.6%" }}
          >
            <span
              className="font-black tabular-nums text-amber-200 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
              style={{ fontSize: "clamp(9px, 1.55cqw, 18px)" }}
            >
              {bet.toLocaleString("ru-RU", {
                minimumFractionDigits: bet < 10 ? 2 : 0,
                maximumFractionDigits: 2,
              })}{" "}
              {currencyInfo.symbol}
            </span>
          </div>

          {/* 4. Bet Increase (+) */}
          <button
            type="button"
            disabled={
              isSpinning ||
              freeGamesActive ||
              holdSpinActive ||
              safeBetIndex === betSteps.length - 1
            }
            onClick={() => setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))}
            aria-label="Увеличить ставку"
            className="absolute rounded-r-lg transition hover:bg-amber-300/25 active:scale-95 disabled:opacity-35 cursor-pointer"
            style={{ left: "32.9%", top: "88.0%", width: "2.9%", height: "7.6%" }}
          />

          {/* 5. Center Win Display (KAZANÇ) */}
          <div
            className="pointer-events-none absolute flex items-center justify-center pb-[1%]"
            style={{ left: "37.5%", top: "86.0%", width: "25.0%", height: "8.2%" }}
          >
            <span
              className={`font-black tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${
                lastWin > 0 ? "text-amber-300" : "text-amber-100/90"
              }`}
              style={{ fontSize: "clamp(11px, 2.0cqw, 22px)" }}
            >
              {lastWin.toLocaleString("ru-RU", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              {currencyInfo.symbol}
            </span>
          </div>

          {/* 6. TURBO Toggle */}
          <button
            type="button"
            onClick={() => setTurboMode((v) => !v)}
            aria-label="Турбо-режим"
            title={turboMode ? "Турбо включён" : "Включить турбо"}
            className={`absolute rounded-lg transition active:scale-95 cursor-pointer ${
              turboMode
                ? "ring-2 ring-amber-300 bg-amber-400/25 shadow-[0_0_16px_rgba(251,191,36,0.75)]"
                : "hover:bg-amber-300/20"
            }`}
            style={{ left: "64.5%", top: "88.0%", width: "6.8%", height: "7.6%" }}
          />

          {/* 7. OTO. (Auto-Spin Toggle) */}
          <button
            type="button"
            disabled={freeGamesActive || holdSpinActive}
            onClick={() => setAutoSpin((v) => !v)}
            aria-label="Автоигра"
            title={autoSpin ? "Остановить автоигру" : "Запустить автоигру"}
            className={`absolute rounded-lg transition active:scale-95 disabled:opacity-40 cursor-pointer ${
              autoSpin
                ? "ring-2 ring-rose-400 bg-rose-500/30 shadow-[0_0_16px_rgba(244,63,94,0.8)]"
                : "hover:bg-amber-300/20"
            }`}
            style={{ left: "71.8%", top: "88.0%", width: "6.8%", height: "7.6%" }}
          />

          {/* 8. Main Green Circular SPIN Button */}
          <button
            type="button"
            disabled={
              (isSpinning && !autoSpin) ||
              freeGamesPickerOpen ||
              fgSummaryWin !== null ||
              holdTotalWin !== null
            }
            onClick={handleMainSpinButton}
            aria-label={autoSpin ? "Остановить автоигру" : "Вращать"}
            title={autoSpin ? "Нажмите для остановки автоигры" : "Вращать (Пробел)"}
            className={`absolute rounded-full transition active:scale-95 cursor-pointer ${
              autoSpin
                ? "ring-2 ring-rose-300 shadow-[0_0_24px_rgba(244,63,94,0.75)]"
                : isSpinning
                ? "brightness-90"
                : "hover:brightness-110 hover:shadow-[0_0_24px_rgba(74,222,128,0.65)]"
            }`}
            style={{ left: "79.3%", top: "82.3%", width: "10.2%", height: "17.4%" }}
          />
        </div>
      </div>

      {/* ================= FREE GAMES SELECTION MODAL (3+ SCATTER) ================= */}
      {freeGamesPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="animate-bonus-pop w-full max-w-2xl rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#2b1307] via-[#1a0b05] to-[#0d0502] p-5 sm:p-7 text-center shadow-[0_0_80px_rgba(251,191,36,0.4)]">
            <img
              src={SCATTER_SYM.imageSrc}
              alt="SCATTER"
              className="mx-auto h-20 w-20 object-contain drop-shadow-[0_0_20px_rgba(251,191,36,0.8)]"
            />
            <h2 className="mt-2 text-xl sm:text-2xl font-black uppercase tracking-wider text-amber-300">
              ВЫБОР БЕСПЛАТНЫХ ИГР
            </h2>
            <p className="mt-1 text-xs text-amber-100/80">
              Выберите режим бесплатных вращений с дополнительными WILD и ORB:
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {FREE_GAMES_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectFreeGames(opt)}
                  className={`group flex flex-col items-center justify-between rounded-2xl border border-amber-300/60 bg-gradient-to-b ${opt.accent} p-4 text-center text-white shadow-xl transition hover:scale-[1.03] hover:brightness-110 active:scale-[0.98] cursor-pointer`}
                >
                  <span className="text-3xl font-black drop-shadow">{opt.spins}</span>
                  <span className="mt-1 text-xs font-black uppercase tracking-wider">
                    {opt.title}
                  </span>
                  <span className="mt-1.5 text-[11px] font-semibold text-white/90 leading-snug">
                    {opt.subtitle}
                  </span>
                  <span className="mt-3 rounded-full bg-black/35 px-3 py-1 text-[10px] font-black uppercase tracking-wider">
                    ВЫБРАТЬ
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= FREE GAMES SUMMARY MODAL ================= */}
      {fgSummaryWin !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="animate-bonus-pop flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#2b1307] to-[#0e0603] p-6 text-center shadow-[0_0_70px_rgba(251,191,36,0.45)]">
            <Trophy className="h-14 w-14 text-amber-300 mb-2" />
            <h2 className="text-2xl font-black uppercase text-amber-200">
              БЕСПЛАТНЫЕ ИГРЫ ЗАВЕРШЕНЫ
            </h2>
            <p className="mt-3 text-3xl font-black tabular-nums text-emerald-400">
              +{formatMoney(fgSummaryWin, currencyInfo.symbol)}
            </p>
            <button
              type="button"
              onClick={() => setFgSummaryWin(null)}
              className="mt-5 h-11 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-xs font-black uppercase tracking-widest text-slate-950 cursor-pointer hover:brightness-110"
            >
              ЗАБРАТЬ ВЫИГРЫШ
            </button>
          </div>
        </div>
      )}

      {/* ================= JACKPOT MANIA ULTRA SUMMARY MODAL ================= */}
      {holdTotalWin !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="animate-bonus-pop flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-cyan-400/75 bg-gradient-to-b from-[#0b1f3a] via-[#131036] to-[#070b18] p-6 text-center shadow-[0_0_75px_rgba(56,189,248,0.5)]">
            <img
              src={ORB_SYM.imageSrc}
              alt="ORB"
              className="h-20 w-20 object-contain mb-2 drop-shadow-[0_0_24px_rgba(56,189,248,0.9)]"
            />
            <h2 className="text-xl sm:text-2xl font-black uppercase text-cyan-200">
              {holdGrandAwarded ? "GRAND ДЖЕКПОТ!" : "JACKPOT MANIA ULTRA"}
            </h2>
            <p className="mt-3 text-3xl font-black tabular-nums text-amber-300">
              +{formatMoney(holdTotalWin, currencyInfo.symbol)}
            </p>
            <button
              type="button"
              onClick={() => {
                setHoldTotalWin(null);
                setGrid(generateBoard());
              }}
              className="mt-5 h-11 w-full rounded-2xl bg-gradient-to-r from-cyan-400 to-amber-400 text-xs font-black uppercase tracking-widest text-slate-950 cursor-pointer hover:brightness-110"
            >
              ЗАБРАТЬ ПРИЗ
            </button>
          </div>
        </div>
      )}

      {/* ================= RULES, PAYTABLE & 50 PAYLINES MODAL ================= */}
      {showRules && (
        <div
          onClick={() => setShowRules(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[88dvh] overflow-y-auto rounded-2xl border border-amber-400/45 bg-[#120904] p-4 sm:p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-amber-400/20 pb-3">
              <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-amber-300">
                ПРАВИЛА ИГРЫ И ТАБЛИЦА ВЫПЛАТ — {game.title} (5×3 • 50 ЛИНИЙ)
              </h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="rounded-lg p-1 text-amber-200/70 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Special Symbols & Jackpots */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs text-amber-100/90">
              <div className="rounded-xl border border-amber-400/30 bg-white/5 p-3 space-y-1">
                <p className="font-black text-amber-300">WILD (Фараон)</p>
                <p className="text-[11px] text-slate-300">
                  Заменяет все символы таблицы выплат, кроме ORB и SCATTER. Выпадает только на 2, 3, 4 и 5 барабанах.
                </p>
              </div>
              <div className="rounded-xl border border-amber-400/30 bg-white/5 p-3 space-y-1">
                <p className="font-black text-amber-300">SCATTER (Пирамида)</p>
                <p className="text-[11px] text-slate-300">
                  Оплачивается в любой позиции: 3× = 60x, 4× = 120x, 5× = 480x от ставки. 3+ запускают выбор бесплатных игр.
                </p>
              </div>
              <div className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-3 space-y-1">
                <p className="font-black text-cyan-300">ORB / Jackpot Mania Ultra</p>
                <p className="text-[11px] text-slate-300">
                  Содержит призы 1x–200x или джекпоты MINI (16x), MINOR (50x), MAJOR (200x). 6+ Сфер запускают 3 респина с шансом на GRAND (1000x).
                </p>
              </div>
            </div>

            {/* Paytable Grid (live currency amounts) */}
            <div>
              <h3 className="mb-2.5 text-xs font-black uppercase tracking-wider text-amber-300">
                Таблица выплат (при ставке {formatMoney(bet, currencyInfo.symbol)})
              </h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {PHARAOH_SYMBOLS.filter((s) => s.kind !== "wild" && s.kind !== "orb").map(
                  (sym) => (
                    <div
                      key={sym.id}
                      className="flex flex-col items-center rounded-xl border border-amber-400/20 bg-white/[0.04] p-2.5 text-center"
                    >
                      <img
                        src={sym.imageSrc}
                        alt={sym.label}
                        className="h-14 w-14 object-contain mb-1"
                      />
                      <span className="text-[11px] font-black text-white">
                        {sym.label}
                      </span>
                      <div className="mt-1.5 w-full space-y-0.5 text-[10px] text-slate-300">
                        {sym.pay5 !== undefined && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">5×</span>
                            <span className="font-bold text-amber-300">
                              {formatMoney(round2(bet * sym.pay5), currencyInfo.symbol)}
                            </span>
                          </div>
                        )}
                        {sym.pay4 !== undefined && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">4×</span>
                            <span className="font-bold text-amber-300">
                              {formatMoney(round2(bet * sym.pay4), currencyInfo.symbol)}
                            </span>
                          </div>
                        )}
                        {sym.pay3 !== undefined && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">3×</span>
                            <span className="font-bold text-amber-300">
                              {formatMoney(round2(bet * sym.pay3), currencyInfo.symbol)}
                            </span>
                          </div>
                        )}
                        {sym.pay2 !== undefined && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">2×</span>
                            <span className="font-bold text-emerald-300">
                              {formatMoney(round2(bet * sym.pay2), currencyInfo.symbol)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* All 50 Paylines Visual Diagrams */}
            <div>
              <h3 className="mb-2.5 text-xs font-black uppercase tracking-wider text-amber-300">
                Схемы всех 50 линий выплат (слева направо с 1-го барабана)
              </h3>
              <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                {PAYLINES_50.map((line, idx) => (
                  <div
                    key={`pl-${idx}`}
                    className="flex flex-col items-center rounded-lg border border-white/10 bg-black/45 p-1"
                  >
                    <span className="mb-0.5 text-[8px] font-bold text-amber-300/80">
                      #{idx + 1}
                    </span>
                    <div className="grid grid-cols-5 gap-[2px]">
                      {[0, 1, 2].map((r) =>
                        [0, 1, 2, 3, 4].map((c) => {
                          const active = line[c] === r;
                          return (
                            <span
                              key={`${r}-${c}`}
                              className={`h-1.5 w-1.5 rounded-[1px] ${
                                active ? "bg-amber-400" : "bg-white/15"
                              }`}
                            />
                          );
                        })
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
