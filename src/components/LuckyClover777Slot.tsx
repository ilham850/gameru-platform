"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  Info,
  Minus,
  Plus,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

const COLS = 5;
const ROWS = 3;

type CloverSymId =
  | "CLOVER_WILD"
  | "SEVEN"
  | "HORSESHOE"
  | "BELL"
  | "COIN"
  | "DIAMOND"
  | "CHERRY"
  | "LEMON";

type ExpandDir = "down" | "both" | "up";

interface CloverSymbolDef {
  id: CloverSymId;
  label: string;
  isWild?: boolean;
  pay3: number;
  pay4: number;
  pay5: number;
  weight: number;
  cardBg: string;
  border: string;
}

const CLOVER_SYMBOLS: CloverSymbolDef[] = [
  {
    id: "CLOVER_WILD",
    label: "4-листый Клевер (WILD)",
    isWild: true,
    pay3: 0,
    pay4: 0,
    pay5: 0,
    weight: 6.5, // Only on reels 2, 3, 4 (colIdx 1, 2, 3)
    cardBg: "from-emerald-400/40 via-green-600/35 to-amber-500/30",
    border: "border-emerald-300",
  },
  {
    id: "SEVEN",
    label: "Счастливые 777",
    pay3: 4,
    pay4: 15,
    pay5: 50,
    weight: 7,
    cardBg: "from-red-600/35 via-amber-600/25 to-slate-950/80",
    border: "border-amber-400/80",
  },
  {
    id: "HORSESHOE",
    label: "Золотая подкова",
    pay3: 2.5,
    pay4: 8,
    pay5: 25,
    weight: 9,
    cardBg: "from-amber-500/30 via-yellow-800/35 to-slate-950/80",
    border: "border-amber-400/65",
  },
  {
    id: "BELL",
    label: "Золотой колокольчик",
    pay3: 2,
    pay4: 5,
    pay5: 15,
    weight: 10,
    cardBg: "from-yellow-500/28 via-amber-900/35 to-slate-950/80",
    border: "border-yellow-400/60",
  },
  {
    id: "COIN",
    label: "Золотая монета",
    pay3: 1.5,
    pay4: 4,
    pay5: 12,
    weight: 12,
    cardBg: "from-amber-400/25 via-emerald-950/50 to-slate-950/80",
    border: "border-amber-300/50",
  },
  {
    id: "DIAMOND",
    label: "Изумрудный алмаз",
    pay3: 1,
    pay4: 3,
    pay5: 10,
    weight: 13,
    cardBg: "from-emerald-500/25 via-teal-900/45 to-slate-950/80",
    border: "border-emerald-400/50",
  },
  {
    id: "CHERRY",
    label: "Вишня",
    pay3: 0.8,
    pay4: 2,
    pay5: 6,
    weight: 15,
    cardBg: "from-rose-600/25 via-emerald-950/50 to-slate-950/80",
    border: "border-rose-400/45",
  },
  {
    id: "LEMON",
    label: "Лимон",
    pay3: 0.6,
    pay4: 1.5,
    pay5: 5,
    weight: 16,
    cardBg: "from-lime-500/20 via-emerald-950/55 to-slate-950/80",
    border: "border-lime-400/40",
  },
];

const SYM_MAP = new Map<CloverSymId, CloverSymbolDef>(
  CLOVER_SYMBOLS.map((s) => [s.id, s])
);
const REGULAR_IDS: CloverSymId[] = CLOVER_SYMBOLS.filter((s) => !s.isWild).map(
  (s) => s.id
);

// 10 Classic 5x3 Paylines (left-to-right)
const PAYLINES_10: [number, number, number, number, number][] = [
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
];

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function playCloverTone(
  freq: number,
  dur = 0.12,
  type: OscillatorType = "triangle",
  vol = 0.055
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
    gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
    setTimeout(() => ctx.close().catch(() => {}), (dur + 0.1) * 1000);
  } catch {
    // ignore
  }
}

function pickSymbolForColumn(colIdx: number, colAlreadyHasClover: boolean): CloverSymId {
  // 4-Leaf Clover WILD can ONLY appear on columns 2, 3, 4 (indices 1, 2, 3)
  const allowWild = colIdx >= 1 && colIdx <= 3 && !colAlreadyHasClover;
  const pool = CLOVER_SYMBOLS.filter((s) => (s.isWild ? allowWild : true));
  const total = pool.reduce((acc, s) => acc + s.weight, 0);
  let r = Math.random() * total;
  for (const sym of pool) {
    r -= sym.weight;
    if (r <= 0) return sym.id;
  }
  return "LEMON";
}

function generateBoard(lockedWildCols: Set<number>): CloverSymId[][] {
  return Array.from({ length: COLS }, (_, colIdx) => {
    if (lockedWildCols.has(colIdx)) {
      return ["CLOVER_WILD", "CLOVER_WILD", "CLOVER_WILD"];
    }
    let hasClover = false;
    return Array.from({ length: ROWS }, () => {
      const id = pickSymbolForColumn(colIdx, hasClover);
      if (id === "CLOVER_WILD") hasClover = true;
      return id;
    });
  });
}

function generateSpinBuffer(): CloverSymId[][] {
  return Array.from({ length: COLS }, (_, c) =>
    Array.from({ length: ROWS }, (_, r) => {
      const idx = (c * 2 + r * 3 + Math.floor(Math.random() * REGULAR_IDS.length)) % REGULAR_IDS.length;
      return REGULAR_IDS[idx];
    })
  );
}

/**
 * Directional 4-leaf Clover expansion on 3-row reel:
 * - row 0 (top) -> expands downward (fills rows 0, 1, 2)
 * - row 1 (middle) -> expands both upward & downward (fills rows 0, 1, 2)
 * - row 2 (bottom) -> expands upward (fills rows 2, 1, 0)
 */
function detectAndExpandNewClovers(
  rawBoard: CloverSymId[][],
  alreadyLockedCols: Set<number>
): {
  expandedBoard: CloverSymId[][];
  newExpansions: Record<number, { originRow: number; dir: ExpandDir }>;
} {
  const expandedBoard = rawBoard.map((col) => [...col]);
  const newExpansions: Record<number, { originRow: number; dir: ExpandDir }> = {};

  for (let c = 1; c <= 3; c++) {
    if (alreadyLockedCols.has(c)) continue;
    const originRow = rawBoard[c].findIndex((id) => id === "CLOVER_WILD");
    if (originRow !== -1) {
      const dir: ExpandDir =
        originRow === 0 ? "down" : originRow === 1 ? "both" : "up";
      newExpansions[c] = { originRow, dir };
      if (dir === "down") {
        // Expand downward from row 0 -> 1 -> 2
        expandedBoard[c][0] = "CLOVER_WILD";
        expandedBoard[c][1] = "CLOVER_WILD";
        expandedBoard[c][2] = "CLOVER_WILD";
      } else if (dir === "both") {
        // Expand upward & downward from row 1 -> 0 & 2
        expandedBoard[c][0] = "CLOVER_WILD";
        expandedBoard[c][1] = "CLOVER_WILD";
        expandedBoard[c][2] = "CLOVER_WILD";
      } else {
        // Expand upward from row 2 -> 1 -> 0
        expandedBoard[c][2] = "CLOVER_WILD";
        expandedBoard[c][1] = "CLOVER_WILD";
        expandedBoard[c][0] = "CLOVER_WILD";
      }
    }
  }

  return { expandedBoard, newExpansions };
}

function evaluateCloverLines(board: CloverSymId[][], bet: number) {
  const winningCells = new Set<string>();
  let totalMult = 0;
  let winLinesCount = 0;

  for (const line of PAYLINES_10) {
    const syms = line.map((r, c) => board[c][r]);
    // Reel 0 never has CLOVER_WILD, so syms[0] is always the target regular symbol
    const target = syms[0];
    if (target === "CLOVER_WILD") continue;

    let count = 1;
    for (let c = 1; c < COLS; c++) {
      if (syms[c] === target || syms[c] === "CLOVER_WILD") {
        count += 1;
      } else {
        break;
      }
    }

    if (count >= 3) {
      const def = SYM_MAP.get(target)!;
      const mult = count === 5 ? def.pay5 : count === 4 ? def.pay4 : def.pay3;
      totalMult += mult / 3; // Balanced 10-line payout scale
      winLinesCount += 1;
      for (let c = 0; c < count; c++) {
        winningCells.add(`${c}-${line[c]}`);
      }
    }
  }

  return {
    winAmount: round2(bet * totalMult),
    winLinesCount,
    winningCells,
  };
}

/** High-contrast custom SVG symbol artwork for Lucky Clover 777 */
const CloverSymbolArt = React.memo(function CloverSymbolArt({
  id,
  isWin,
  expandDir,
}: {
  id: CloverSymId;
  isWin?: boolean;
  expandDir?: ExpandDir;
}) {
  const def = SYM_MAP.get(id)!;

  return (
    <div
      className={`relative flex h-[90%] w-[90%] flex-col items-center justify-center rounded-xl border bg-gradient-to-b p-1 transition-all duration-200 select-none ${
        def.cardBg
      } ${def.border} ${
        isWin
          ? "scale-[1.07] ring-2 ring-amber-300 shadow-[0_0_24px_rgba(16,185,129,0.95),0_0_14px_rgba(251,191,36,0.9)]"
          : id === "CLOVER_WILD"
          ? "shadow-[0_0_18px_rgba(16,185,129,0.65),inset_0_0_12px_rgba(52,211,153,0.3)]"
          : "shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_4px_10px_rgba(0,0,0,0.6)]"
      }`}
    >
      {id === "CLOVER_WILD" && (
        <>
          <svg viewBox="0 0 64 64" className="h-[72%] w-[72%] drop-shadow-[0_0_10px_rgba(52,211,153,0.95)]">
            {/* 4-Leaf Lucky Clover */}
            <circle cx="24" cy="22" r="11" fill="#10B981" stroke="#FEF08A" strokeWidth="2" />
            <circle cx="40" cy="22" r="11" fill="#059669" stroke="#FEF08A" strokeWidth="2" />
            <circle cx="24" cy="38" r="11" fill="#059669" stroke="#FEF08A" strokeWidth="2" />
            <circle cx="40" cy="38" r="11" fill="#10B981" stroke="#FEF08A" strokeWidth="2" />
            <circle cx="32" cy="30" r="6" fill="#34D399" />
            <path d="M32 36 C32 48, 28 54, 24 58" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </svg>
          <span className="mt-0.5 inline-flex items-center gap-0.5 rounded bg-gradient-to-r from-amber-300 to-emerald-300 px-1.5 py-[1px] text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-slate-950 leading-none">
            <span>WILD</span>
            {expandDir === "down" && <ArrowDown className="h-2.5 w-2.5" />}
            {expandDir === "up" && <ArrowUp className="h-2.5 w-2.5" />}
            {expandDir === "both" && <ArrowUpDown className="h-2.5 w-2.5" />}
          </span>
        </>
      )}

      {id === "SEVEN" && (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="bg-gradient-to-b from-yellow-200 via-amber-400 to-red-600 bg-clip-text text-2xl sm:text-4xl font-black tracking-tighter text-transparent drop-shadow-[0_3px_6px_rgba(0,0,0,0.95)]">
            777
          </span>
        </div>
      )}

      {id === "HORSESHOE" && (
        <svg viewBox="0 0 64 64" className="h-[78%] w-[78%] drop-shadow-[0_0_10px_rgba(251,191,36,0.8)]">
          <path
            d="M16 14 V34 C16 45 23 53 32 53 C41 53 48 45 48 34 V14 H39 V33 C39 39 36 44 32 44 C28 44 25 39 25 33 V14 Z"
            fill="#F59E0B"
            stroke="#FEF08A"
            strokeWidth="2.4"
          />
          <circle cx="20.5" cy="22" r="2" fill="#064E3B" />
          <circle cx="20.5" cy="31" r="2" fill="#064E3B" />
          <circle cx="43.5" cy="22" r="2" fill="#064E3B" />
          <circle cx="43.5" cy="31" r="2" fill="#064E3B" />
        </svg>
      )}

      {id === "BELL" && (
        <svg viewBox="0 0 64 64" className="h-[78%] w-[78%] drop-shadow-[0_2px_8px_rgba(251,191,36,0.75)]">
          <path
            d="M32 10 C22 10 17 19 17 31 L11 45 H53 L47 31 C47 19 42 10 32 10 Z"
            fill="#FBBF24"
            stroke="#FEF08A"
            strokeWidth="2.4"
          />
          <circle cx="32" cy="50" r="5" fill="#D97706" stroke="#FEF08A" strokeWidth="1.5" />
          <circle cx="32" cy="8" r="3" fill="#FEF08A" />
        </svg>
      )}

      {id === "COIN" && (
        <svg viewBox="0 0 64 64" className="h-[76%] w-[76%] drop-shadow-[0_2px_8px_rgba(245,158,11,0.7)]">
          <circle cx="32" cy="32" r="22" fill="#F59E0B" stroke="#FEF08A" strokeWidth="3" />
          <circle cx="32" cy="32" r="16" fill="#D97706" stroke="#FDE047" strokeWidth="1.5" />
          <text x="32" y="39" textAnchor="middle" fill="#FEF08A" fontSize="22" fontWeight="900">
            $
          </text>
        </svg>
      )}

      {id === "DIAMOND" && (
        <svg viewBox="0 0 64 64" className="h-[78%] w-[78%] drop-shadow-[0_0_10px_rgba(16,185,129,0.85)]">
          <polygon points="18,12 46,12 56,26 32,54 8,26" fill="#10B981" stroke="#A7F3D0" strokeWidth="2.4" />
          <polygon points="18,12 32,26 46,12" fill="#6EE7B7" opacity="0.65" />
          <polygon points="32,26 46,12 56,26 32,54" fill="#059669" opacity="0.7" />
        </svg>
      )}

      {id === "CHERRY" && (
        <svg viewBox="0 0 64 64" className="h-[78%] w-[78%] drop-shadow-[0_2px_8px_rgba(244,63,94,0.65)]">
          <path d="M22 36 C24 22 32 14 40 12 M42 38 C40 24 38 18 40 12" stroke="#34D399" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="21" cy="43" r="11" fill="#E11D48" stroke="#FDA4AF" strokeWidth="2" />
          <circle cx="42" cy="45" r="11" fill="#BE123C" stroke="#FDA4AF" strokeWidth="2" />
          <circle cx="17" cy="39" r="3" fill="#FFFFFF" opacity="0.55" />
          <circle cx="38" cy="41" r="3" fill="#FFFFFF" opacity="0.55" />
        </svg>
      )}

      {id === "LEMON" && (
        <svg viewBox="0 0 64 64" className="h-[76%] w-[76%] drop-shadow-[0_2px_8px_rgba(234,179,8,0.6)]">
          <ellipse cx="32" cy="34" rx="22" ry="16" fill="#FACC15" stroke="#FEF08A" strokeWidth="2.5" transform="rotate(-18 32 34)" />
          <ellipse cx="26" cy="28" rx="8" ry="4" fill="#FFFFFF" opacity="0.45" transform="rotate(-18 26 28)" />
        </svg>
      )}
    </div>
  );
});

export default function LuckyClover777Slot({ game }: { game: GameItem }) {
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

  const [grid, setGrid] = useState<CloverSymId[][]>(() =>
    generateBoard(new Set())
  );
  const [spinBuffer, setSpinBuffer] = useState<CloverSymId[][]>(() =>
    generateSpinBuffer()
  );
  const [betIndex, setBetIndex] = useState(2);
  const [isBusy, setIsBusy] = useState(false); // Locks bet & spin during spin AND entire respin chain!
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
  const [lockedWildCols, setLockedWildCols] = useState<Set<number>>(new Set());
  const [colExpandDirs, setColExpandDirs] = useState<Record<number, ExpandDir>>({});
  const [expandingCols, setExpandingCols] = useState<Set<number>>(new Set());
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [respinBanner, setRespinBanner] = useState<string | null>(null);
  const [respinCount, setRespinCount] = useState(0);
  const [lastWin, setLastWin] = useState(0);
  const [statusBanner, setStatusBanner] = useState("");
  const [turboMode, setTurboMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showRules, setShowRules] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const currencyRef = useRef<HTMLDivElement | null>(null);

  const betSteps = currencyInfo.betSteps;
  const safeBetIndex = Math.min(betIndex, betSteps.length - 1);
  const bet = betSteps[safeBetIndex];

  const formatMoney = useCallback(
    (val: number) =>
      `${val.toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} ${currencyInfo.symbol}`,
    [currencyInfo.symbol]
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
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const runReelCycle = useCallback(
    (
      activeLockedCols: Set<number>,
      activeDirs: Record<number, ExpandDir>,
      chainAccumulatedWin: number,
      currentRespinStep: number
    ) => {
      const rawBoard = generateBoard(activeLockedCols);
      setSpinBuffer(generateSpinBuffer());
      setWinningCells(new Set());
      setExpandingCols(new Set());
      setSpinningCols([0, 1, 2, 3, 4].map((c) => !activeLockedCols.has(c)));
      setBouncingCols([false, false, false, false, false]);

      if (soundEnabled) {
        playCloverTone(currentRespinStep > 0 ? 440 : 230, 0.08, "triangle", 0.045);
      }

      const baseDelay = turboMode ? 120 : 240;
      const stagger = turboMode ? 55 : 130;

      // Determine which columns actually spin so final stop index is accurate
      const unlockedCols = [0, 1, 2, 3, 4].filter((c) => !activeLockedCols.has(c));

      unlockedCols.forEach((colIdx, orderIdx) => {
        const tStop = setTimeout(() => {
          setGrid((prev) => {
            const copy = [...prev];
            copy[colIdx] = rawBoard[colIdx];
            return copy;
          });
          setSpinningCols((prev) => {
            const copy = [...prev];
            copy[colIdx] = false;
            return copy;
          });
          setBouncingCols((prev) => {
            const copy = [...prev];
            copy[colIdx] = true;
            return copy;
          });
          const tClr = setTimeout(() => {
            setBouncingCols((prev) => {
              const copy = [...prev];
              copy[colIdx] = false;
              return copy;
            });
          }, 210);
          timersRef.current.push(tClr);

          if (soundEnabled) {
            const hasClover = rawBoard[colIdx].includes("CLOVER_WILD");
            playCloverTone(
              hasClover ? 680 + colIdx * 45 : 210 + colIdx * 20,
              hasClover ? 0.14 : 0.05,
              "triangle",
              hasClover ? 0.07 : 0.04
            );
          }

          // Final unlocked column settled -> expand any newly landed Clovers!
          if (orderIdx === unlockedCols.length - 1) {
            const { expandedBoard, newExpansions } = detectAndExpandNewClovers(
              rawBoard,
              activeLockedCols
            );
            const newColIndices = Object.keys(newExpansions).map(Number);

            const finalizeEvaluation = () => {
              const evalRes = evaluateCloverLines(expandedBoard, bet);
              const nextChainTotal = round2(chainAccumulatedWin + evalRes.winAmount);

              setWinningCells(evalRes.winningCells);
              setLastWin(nextChainTotal);

              if (evalRes.winAmount > 0) {
                addBalance(evalRes.winAmount);
                recordSpinStats(evalRes.winAmount, game.title, game.slug);
                if (soundEnabled) {
                  playCloverTone(660, 0.14, "triangle", 0.07);
                  setTimeout(() => playCloverTone(880, 0.2, "sine", 0.075), 110);
                }
              } else if (currentRespinStep === 0 && newColIndices.length === 0) {
                recordSpinStats(0, game.title, game.slug);
              }

              // If at least 1 NEW Clover landed -> lock all expanded WILD columns and trigger automatic RESPIN!
              if (newColIndices.length > 0) {
                const nextLocked = new Set(activeLockedCols);
                const nextDirs = { ...activeDirs };
                for (const c of newColIndices) {
                  nextLocked.add(c);
                  nextDirs[c] = newExpansions[c].dir;
                }
                setLockedWildCols(nextLocked);
                setColExpandDirs(nextDirs);

                const nextStep = currentRespinStep + 1;
                setRespinCount(nextStep);
                setRespinBanner(`RESPIN #${nextStep}!`);
                setStatusBanner(
                  evalRes.winAmount > 0
                    ? `ВЫИГРЫШ +${formatMoney(evalRes.winAmount)} • ЗАПУСК RESPIN!`
                    : `КЛЕВЕР WILD РАСКРЫЛСЯ • ЗАПУСК RESPIN!`
                );

                if (soundEnabled) {
                  playCloverTone(523.25, 0.14, "triangle", 0.075);
                  setTimeout(() => playCloverTone(783.99, 0.22, "triangle", 0.08), 120);
                }

                const tRespin = setTimeout(() => {
                  setRespinBanner(null);
                  runReelCycle(nextLocked, nextDirs, nextChainTotal, nextStep);
                }, turboMode ? 750 : 1250);
                timersRef.current.push(tRespin);
              } else {
                // Respin chain completed (or normal spin without Clover)
                setRespinBanner(null);
                setIsBusy(false);
                if (nextChainTotal > 0) {
                  setStatusBanner(
                    currentRespinStep > 0
                      ? `RESPIN ЗАВЕРШЁН • ИТОГО: +${formatMoney(nextChainTotal)}`
                      : `ВЫИГРЫШ (${evalRes.winLinesCount} лин.) • +${formatMoney(nextChainTotal)}`
                  );
                }
              }
            };

            if (newColIndices.length > 0) {
              // Show directional Clover WILD expansion animation before calculating line wins
              const nextDirs = { ...activeDirs };
              for (const c of newColIndices) {
                nextDirs[c] = newExpansions[c].dir;
              }
              setColExpandDirs(nextDirs);
              setExpandingCols(new Set(newColIndices));
              setGrid(expandedBoard);

              const dirLabels = newColIndices.map((c) =>
                newExpansions[c].dir === "down"
                  ? "↓ вниз"
                  : newExpansions[c].dir === "up"
                  ? "↑ вверх"
                  : "↕ вверх и вниз"
              );
              setStatusBanner(`КЛЕВЕР WILD РАСКРЫВАЕТСЯ (${dirLabels.join(", ")})!`);
              if (soundEnabled) playCloverTone(820, 0.18, "sine", 0.075);

              const tEval = setTimeout(
                finalizeEvaluation,
                turboMode ? 320 : 560
              );
              timersRef.current.push(tEval);
            } else {
              finalizeEvaluation();
            }
          }
        }, baseDelay + orderIdx * stagger);

        timersRef.current.push(tStop);
      });
    },
    [
      bet,
      turboMode,
      soundEnabled,
      addBalance,
      recordSpinStats,
      game.title,
      game.slug,
      formatMoney,
    ]
  );

  const handleSpin = useCallback(() => {
    if (isBusy) return;

    if (balance < bet) {
      setStatusBanner("Недостаточно средств на балансе");
      setDepositModalOpen(true);
      return;
    }

    if (!deductBalance(bet, "bet")) return;

    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    setIsBusy(true);
    setLockedWildCols(new Set());
    setColExpandDirs({});
    setExpandingCols(new Set());
    setWinningCells(new Set());
    setRespinBanner(null);
    setRespinCount(0);
    setLastWin(0);
    setStatusBanner("");

    runReelCycle(new Set(), {}, 0, 0);
  }, [isBusy, balance, bet, deductBalance, setDepositModalOpen, runReelCycle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && !showRules && !isBusy && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSpin, showRules, isBusy]);

  return (
    <div className="relative flex h-dvh max-h-dvh w-full flex-col justify-between overflow-hidden bg-[#03140b] text-slate-100 select-none">
      {/* Emerald & Gold Lucky Clover Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            respinCount > 0
              ? "radial-gradient(circle at 50% 25%, rgba(16,185,129,0.45) 0%, rgba(251,191,36,0.25) 42%, #03150c 82%)"
              : "radial-gradient(circle at 50% 18%, rgba(16,185,129,0.34) 0%, rgba(6,78,59,0.32) 45%, #03120a 84%)",
        }}
      />

      {/* Top Bar */}
      <header className="relative z-20 shrink-0 flex items-center justify-between gap-2 border-b border-emerald-400/25 bg-[#03160d]/90 px-2.5 py-2 sm:px-5 backdrop-blur-md">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-[#062818] px-2.5 sm:px-3 text-xs font-black text-emerald-200 transition hover:border-amber-300 hover:text-amber-300"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Каталог</span>
          </Link>
          <h1 className="truncate text-sm sm:text-lg font-black uppercase tracking-[0.12em] bg-gradient-to-r from-emerald-300 via-amber-300 to-lime-300 bg-clip-text text-transparent">
            LUCKY CLOVER 777
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label="Звук"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/40 bg-[#062818] text-emerald-200 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/55 bg-amber-500/15 px-2.5 sm:px-3 text-[11px] sm:text-xs font-black uppercase tracking-wider text-amber-200 transition hover:bg-amber-500/25 cursor-pointer"
          >
            <Info className="h-4 w-4 shrink-0" />
            <span>Правила</span>
          </button>
        </div>
      </header>

      {/* Center Stage: 5x3 Reel Cabinet + Dramatic RESPIN Overlay */}
      <main className="relative z-10 flex flex-1 min-h-0 w-full flex-col items-center justify-center gap-1.5 px-2.5 py-1.5 overflow-hidden">
        {/* Status Pill */}
        <div className="flex h-7 shrink-0 items-center justify-center">
          {statusBanner && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-[#062617]/95 px-3.5 py-1 text-xs font-black text-amber-300 shadow-[0_0_20px_rgba(16,185,129,0.45)]">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              <span>{statusBanner}</span>
            </div>
          )}
        </div>

        {/* Responsive 5x3 Cabinet */}
        <div
          className="relative flex flex-1 min-h-0 w-full max-w-[760px] items-center justify-center"
          style={{ containerType: "size" }}
        >
          <div
            className="relative overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-amber-400/80 bg-gradient-to-b from-[#062919]/95 via-[#041b11]/95 to-[#02100a]/95 p-1.5 sm:p-2.5 shadow-[0_24px_70px_rgba(0,0,0,0.85),inset_0_0_36px_rgba(16,185,129,0.22)]"
            style={{
              width: "min(100cqw, calc(100cqh * 5 / 3.2))",
              height: "min(100cqh, calc(100cqw * 3.2 / 5))",
            }}
          >
            {/* Prominent Glowing RESPIN Banner Overlay */}
            {respinBanner && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-emerald-950/35">
                <div className="animate-bonus-pop rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-emerald-500 via-green-500 to-amber-400 px-6 py-2.5 shadow-[0_0_50px_rgba(16,185,129,0.95),0_0_25px_rgba(251,191,36,0.9)]">
                  <span className="text-2xl sm:text-4xl font-black uppercase tracking-[0.18em] text-slate-950 drop-shadow">
                    {respinBanner}
                  </span>
                </div>
              </div>
            )}

            <div className="grid h-full w-full grid-cols-5 gap-1 sm:gap-2 overflow-hidden">
              {grid.map((column, colIdx) => {
                const isColSpinning = spinningCols[colIdx];
                const isColBouncing = bouncingCols[colIdx];
                const isLockedWild = lockedWildCols.has(colIdx);
                const isExpanding = expandingCols.has(colIdx);
                const expandDir = colExpandDirs[colIdx];
                const bufferSyms = spinBuffer[colIdx] ?? REGULAR_IDS.slice(0, ROWS);
                const stripSyms = [...bufferSyms, ...bufferSyms];

                return (
                  <div
                    key={`lc-col-${colIdx}`}
                    className={`relative h-full w-full overflow-hidden rounded-xl border transition-all duration-300 ${
                      isLockedWild || isExpanding
                        ? "border-emerald-300 bg-gradient-to-b from-emerald-500/30 via-green-600/25 to-amber-500/25 shadow-[inset_0_0_24px_rgba(16,185,129,0.55)]"
                        : "border-emerald-400/20 bg-black/35"
                    }`}
                  >
                    {isColSpinning ? (
                      <div
                        className={`grid h-[200%] w-full grid-rows-6 will-change-transform ${
                          turboMode
                            ? "animate-olympus-strip-turbo"
                            : "animate-olympus-strip"
                        }`}
                      >
                        {stripSyms.map((symId, sIdx) => (
                          <div
                            key={`lc-strip-${colIdx}-${sIdx}`}
                            className="flex h-full w-full items-center justify-center"
                          >
                            <CloverSymbolArt id={symId} />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        className={`grid h-full w-full grid-rows-3 ${
                          isColBouncing ? "animate-reel-stop-bounce" : ""
                        } ${isExpanding ? "animate-expand-cell" : ""}`}
                      >
                        {column.slice(0, ROWS).map((symId, rowIdx) => {
                          const isWin = winningCells.has(`${colIdx}-${rowIdx}`);
                          return (
                            <div
                              key={`${colIdx}-${rowIdx}-${symId}`}
                              className={`flex h-full w-full items-center justify-center ${
                                isWin ? "animate-win-cell z-10" : ""
                              }`}
                            >
                              <CloverSymbolArt
                                id={symId}
                                isWin={isWin}
                                expandDir={symId === "CLOVER_WILD" ? expandDir : undefined}
                              />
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
      </main>

      {/* Bottom Control Panel (Russian labels, strictly disabled during spin/respin) */}
      <footer className="relative z-20 shrink-0 border-t border-emerald-400/25 bg-[#03140b]/95 px-2.5 py-2 sm:px-5 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[820px] space-y-2">
          {/* Action Row: TURBO | Вращать (SPIN) */}
          <div className="flex items-center justify-center gap-4 sm:gap-7">
            <button
              type="button"
              onClick={() => setTurboMode((v) => !v)}
              aria-label="Турбо-режим"
              className={`relative flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer ${
                turboMode
                  ? "scale-105 drop-shadow-[0_0_20px_rgba(16,185,129,0.9)]"
                  : "opacity-90 hover:scale-105"
              }`}
            >
              <img
                src="/buttons/btn_turbo.png"
                alt="TURBO"
                className="h-full w-full object-contain pointer-events-none select-none"
              />
              {turboMode && (
                <span className="absolute -bottom-1.5 rounded-full border border-emerald-200 bg-emerald-400 px-1.5 py-0.5 text-[8px] font-black uppercase text-slate-950 shadow">
                  ON
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleSpin}
              aria-label="Вращать"
              className="flex h-14 sm:h-16 flex-1 max-w-[260px] items-center justify-center gap-2 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-emerald-500 via-green-500 to-amber-400 px-6 text-sm sm:text-base font-black uppercase tracking-[0.14em] text-slate-950 shadow-[0_0_28px_rgba(16,185,129,0.55)] transition hover:brightness-110 active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>
                {respinBanner
                  ? "RESPIN..."
                  : isBusy
                  ? "ВРАЩЕНИЕ..."
                  : "Вращать"}
              </span>
            </button>
          </div>

          {/* Info Row: Баланс | Сделать ставку (-/+) | Выигрыш */}
          <div className="grid grid-cols-3 items-end gap-2 px-1">
            <div ref={currencyRef} className="relative flex flex-col items-start">
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-200/70">
                Баланс
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setDepositModalOpen(true)}
                  className="text-left text-sm sm:text-base font-black tabular-nums text-amber-300 cursor-pointer"
                >
                  {formatMoney(balance)}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setCurrencyMenuOpen((v) => !v)}
                  className="flex items-center rounded px-1 py-0.5 text-[10px] font-black text-emerald-300 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <span>{currency}</span>
                  <ChevronDown className="h-3 w-3" />
                </button>
              </div>
              {currencyMenuOpen && (
                <div className="absolute bottom-[calc(100%+8px)] left-0 z-50 w-40 overflow-hidden rounded-xl border border-emerald-400/40 bg-[#051a10]/98 p-1 shadow-2xl">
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
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "text-slate-200 hover:bg-white/5"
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

            <div className="flex flex-col items-center">
              <span className="mb-0.5 text-[10px] font-bold uppercase tracking-widest text-emerald-200/70">
                Сделать ставку
              </span>
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  disabled={isBusy || safeBetIndex <= 0}
                  onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                  aria-label="Уменьшить ставку"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-emerald-400/45 bg-[#062818] text-emerald-200 disabled:opacity-35 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[68px] text-center text-sm sm:text-base font-black tabular-nums text-white">
                  {bet.toLocaleString("ru-RU", {
                    minimumFractionDigits: bet < 10 ? 2 : 0,
                    maximumFractionDigits: 2,
                  })}{" "}
                  {currencyInfo.symbol}
                </span>
                <button
                  type="button"
                  disabled={isBusy || safeBetIndex >= betSteps.length - 1}
                  onClick={() => setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))}
                  aria-label="Увеличить ставку"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-emerald-400/45 bg-[#062818] text-emerald-200 disabled:opacity-35 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-200/70">
                Выигрыш
              </span>
              <p
                className={`text-sm sm:text-base font-black tabular-nums ${
                  lastWin > 0 ? "text-emerald-400" : "text-slate-200"
                }`}
              >
                {formatMoney(lastWin)}
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Rules & Paytable Modal («Правила») */}
      {showRules && (
        <div
          onClick={() => setShowRules(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[86dvh] overflow-y-auto rounded-2xl border border-emerald-400/45 bg-[#041a10] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-emerald-400/20 pb-3">
              <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-amber-300">
                ПРАВИЛА ИГРЫ — LUCKY CLOVER 777 (10 ЛИНИЙ • RESPIN)
              </h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="rounded-lg p-1 text-emerald-200/70 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-50 space-y-1.5">
              <p className="font-black text-amber-300">
                4-листый Клевер (WILD) + Расширение и цепочка RESPIN
              </p>
              <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-200">
                <li>
                  <strong>Клевер WILD</strong> выпадает только на <strong>2-м, 3-м и 4-м барабанах</strong> и заменяет любые символы на 10 линиях выплат.
                </li>
                <li>
                  Верхний ряд → раскрывается <strong>вниз</strong>; средний ряд → раскрывается <strong>вверх и вниз</strong>; нижний ряд → раскрывается <strong>вверх</strong>, превращая весь столбец в WILD.
                </li>
                <li>
                  После раскрытия Клевера начисляются выигрыши и автоматически запускается бесплатный <strong>RESPIN</strong> с фиксацией всех WILD-столбцов.
                </li>
                <li>
                  Выпадение 2-го и 3-го Клевера во время респина снова раскрывает столбец, выплачивает выигрыши и запускает следующий <strong>RESPIN</strong>. Отдельного раунда Free Spins в игре нет.
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {CLOVER_SYMBOLS.filter((s) => !s.isWild).map((sym) => (
                <div
                  key={sym.id}
                  className="flex flex-col items-center rounded-xl border border-emerald-400/20 bg-black/35 p-2 text-center"
                >
                  <div className="h-14 w-14 flex items-center justify-center mb-1">
                    <CloverSymbolArt id={sym.id} />
                  </div>
                  <span className="text-[10px] font-black text-white leading-tight">
                    {sym.label}
                  </span>
                  <div className="mt-1.5 w-full space-y-0.5 text-[10px] text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">5×</span>
                      <span className="font-bold text-amber-300">{sym.pay5}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">4×</span>
                      <span className="font-bold text-amber-300">{sym.pay4}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">3×</span>
                      <span className="font-bold text-emerald-300">{sym.pay3}x</span>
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
