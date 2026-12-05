"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Flame,
  Info,
  Lock,
  Minus,
  Plus,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

const COLS = 5;
const ROWS = 3;

type InfernoSymId =
  | "INFERNO_JOKER"
  | "JOKER_WILD"
  | "SEVEN"
  | "BELL"
  | "BAR"
  | "CHERRY"
  | "PLUM"
  | "LEMON"
  | "SPADE";

interface InfernoSymbolDef {
  id: InfernoSymId;
  label: string;
  isWild?: boolean;
  isRespinJoker?: boolean;
  pay3: number;
  pay4: number;
  pay5: number;
  weight: number;
  cardBg: string;
  border: string;
  glow: string;
}

const SYMBOLS: InfernoSymbolDef[] = [
  {
    id: "INFERNO_JOKER",
    label: "Инферно Джокер (RESPIN WILD)",
    isWild: true,
    isRespinJoker: true,
    pay3: 6,
    pay4: 22,
    pay5: 75,
    weight: 4.2, // Appears on reels 2, 3, 4 (colIdx 1, 2, 3)
    cardBg: "from-[#FF3B1F]/45 via-[#FF9900]/35 to-stone-950/95",
    border: "border-yellow-300",
    glow: "shadow-[0_0_26px_rgba(255,59,31,0.85)]",
  },
  {
    id: "JOKER_WILD",
    label: "Огненный Джокер (WILD ×2/×3/×5)",
    isWild: true,
    pay3: 5,
    pay4: 18,
    pay5: 60,
    weight: 5.5,
    cardBg: "from-orange-500/40 via-red-700/35 to-stone-950/90",
    border: "border-amber-300",
    glow: "shadow-[0_0_22px_rgba(255,153,0,0.75)]",
  },
  {
    id: "SEVEN",
    label: "Золотые 777",
    pay3: 4,
    pay4: 14,
    pay5: 48,
    weight: 7,
    cardBg: "from-red-600/35 via-amber-700/30 to-stone-950/90",
    border: "border-amber-400/80",
    glow: "shadow-[0_0_18px_rgba(250,204,21,0.65)]",
  },
  {
    id: "BELL",
    label: "Огненный колокольчик",
    pay3: 2.8,
    pay4: 9,
    pay5: 28,
    weight: 9,
    cardBg: "from-amber-500/30 via-orange-900/40 to-stone-950/90",
    border: "border-yellow-400/70",
    glow: "shadow-[0_0_16px_rgba(250,204,21,0.55)]",
  },
  {
    id: "BAR",
    label: "Золотой BAR",
    pay3: 2.2,
    pay4: 6.5,
    pay5: 20,
    weight: 10.5,
    cardBg: "from-yellow-600/28 via-stone-900/60 to-stone-950/90",
    border: "border-amber-500/60",
    glow: "shadow-[0_0_15px_rgba(245,158,11,0.5)]",
  },
  {
    id: "CHERRY",
    label: "Огненная вишня",
    pay3: 1.5,
    pay4: 4.5,
    pay5: 14,
    weight: 13,
    cardBg: "from-rose-600/30 via-stone-900/60 to-stone-950/90",
    border: "border-rose-400/55",
    glow: "shadow-[0_0_14px_rgba(244,63,94,0.5)]",
  },
  {
    id: "PLUM",
    label: "Слива",
    pay3: 1.2,
    pay4: 3.5,
    pay5: 10,
    weight: 14.5,
    cardBg: "from-purple-700/30 via-stone-900/60 to-stone-950/90",
    border: "border-fuchsia-400/50",
    glow: "shadow-[0_0_14px_rgba(192,38,211,0.45)]",
  },
  {
    id: "LEMON",
    label: "Лимон",
    pay3: 0.9,
    pay4: 2.5,
    pay5: 8,
    weight: 15.5,
    cardBg: "from-yellow-500/25 via-stone-900/60 to-stone-950/90",
    border: "border-yellow-400/45",
    glow: "shadow-[0_0_12px_rgba(250,204,21,0.45)]",
  },
  {
    id: "SPADE",
    label: "Огненные пики",
    pay3: 0.7,
    pay4: 2,
    pay5: 6,
    weight: 16.5,
    cardBg: "from-red-900/30 via-stone-900/70 to-stone-950/95",
    border: "border-orange-500/45",
    glow: "shadow-[0_0_12px_rgba(255,59,31,0.45)]",
  },
];

const SYMBOL_MAP: Record<InfernoSymId, InfernoSymbolDef> = Object.fromEntries(
  SYMBOLS.map((s) => [s.id, s])
) as Record<InfernoSymId, InfernoSymbolDef>;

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
  [0, 1, 1, 1, 0],
  [2, 1, 1, 1, 2],
  [1, 0, 1, 2, 1],
  [1, 2, 1, 0, 1],
  [0, 1, 0, 1, 0],
  [2, 1, 2, 1, 2],
];

const BET_PRESETS: Record<string, number[]> = {
  RUB: [10, 20, 50, 100, 200, 500, 1000, 2500, 5000],
  USD: [0.2, 0.5, 1, 2, 5, 10, 25, 50, 100],
  AZN: [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
};

function pickJokerMultiplier(): 2 | 3 | 5 {
  const r = Math.random();
  if (r < 0.58) return 2;
  if (r < 0.86) return 3;
  return 5;
}

function pickWeightedSymbol(allowRespinJoker: boolean): InfernoSymId {
  const pool = SYMBOLS.filter((s) =>
    allowRespinJoker ? true : !s.isRespinJoker
  );
  const total = pool.reduce((sum, s) => sum + s.weight, 0);
  let r = Math.random() * total;
  for (const s of pool) {
    r -= s.weight;
    if (r <= 0) return s.id;
  }
  return "SPADE";
}

function generateBoard(
  lockedCells: Record<string, { id: InfernoSymId; mult: 2 | 3 | 5 }>
): {
  board: InfernoSymId[][];
  cellMults: Record<string, 2 | 3 | 5>;
} {
  const board: InfernoSymId[][] = [];
  const cellMults: Record<string, 2 | 3 | 5> = {};

  for (let c = 0; c < COLS; c++) {
    const col: InfernoSymId[] = [];
    const allowRespinOnCol = c >= 1 && c <= 3;
    let colHasRespin = false;
    for (let r = 0; r < ROWS; r++) {
      const key = `${c}-${r}`;
      if (lockedCells[key]) {
        col.push(lockedCells[key].id);
        cellMults[key] = lockedCells[key].mult;
        if (lockedCells[key].id === "INFERNO_JOKER") colHasRespin = true;
      } else {
        const picked = pickWeightedSymbol(allowRespinOnCol && !colHasRespin);
        if (picked === "INFERNO_JOKER") colHasRespin = true;
        col.push(picked);
        if (picked === "JOKER_WILD" || picked === "INFERNO_JOKER") {
          cellMults[key] = pickJokerMultiplier();
        }
      }
    }
    board.push(col);
  }
  return { board, cellMults };
}

function generateSpinBuffer(): InfernoSymId[][] {
  return Array.from({ length: COLS }, () =>
    Array.from({ length: 12 }, () => pickWeightedSymbol(false))
  );
}

function evaluateBoard(
  board: InfernoSymId[][],
  cellMults: Record<string, 2 | 3 | 5>,
  bet: number,
  respinBoostMult: number
) {
  const winningCells = new Set<string>();
  let totalWin = 0;
  let maxAppliedMult = respinBoostMult;

  PAYLINES.forEach((line) => {
    const syms = line.map((row, col) => board[col][row]);

    let target: InfernoSymId | null = null;
    for (const s of syms) {
      if (!SYMBOL_MAP[s].isWild) {
        target = s;
        break;
      }
    }

    let matchCount = 0;
    if (target === null) {
      for (const s of syms) {
        if (SYMBOL_MAP[s].isWild) matchCount++;
        else break;
      }
      target = "INFERNO_JOKER";
    } else {
      for (const s of syms) {
        if (s === target || SYMBOL_MAP[s].isWild) matchCount++;
        else break;
      }
    }

    if (matchCount >= 3 && target) {
      const def = SYMBOL_MAP[target];
      const baseMult =
        matchCount === 3
          ? def.pay3
          : matchCount === 4
          ? def.pay4
          : def.pay5;

      if (baseMult > 0) {
        // Compute highest Joker multiplier along this winning line
        let lineJokerMult = 1;
        for (let c = 0; c < matchCount; c++) {
          const key = `${c}-${line[c]}`;
          const m = cellMults[key];
          if (m && m > lineJokerMult) {
            lineJokerMult = m;
          }
          winningCells.add(key);
        }

        const effectiveMult = Math.max(lineJokerMult, respinBoostMult);
        if (effectiveMult > maxAppliedMult) {
          maxAppliedMult = effectiveMult;
        }
        totalWin += (bet / 10) * baseMult * effectiveMult;
      }
    }
  });

  return {
    totalWin: Number(totalWin.toFixed(2)),
    winningCells,
    maxAppliedMult,
  };
}

let sharedAudioCtx: AudioContext | null = null;
function playFlameTone(
  freq: number,
  duration = 0.09,
  type: OscillatorType = "sawtooth",
  gainValue = 0.04
) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, sharedAudioCtx.currentTime);
    gain.gain.setValueAtTime(gainValue, sharedAudioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      sharedAudioCtx.currentTime + duration
    );
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start();
    osc.stop(sharedAudioCtx.currentTime + duration);
  } catch {
    // ignore audio autoplay restriction
  }
}

const InfernoSymbolCard = React.memo(function InfernoSymbolCard({
  id,
  mult,
  isWinning,
  isLocked,
}: {
  id: InfernoSymId;
  mult?: 2 | 3 | 5;
  isWinning: boolean;
  isLocked: boolean;
}) {
  const def = SYMBOL_MAP[id];

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center rounded-xl border bg-gradient-to-b p-1 transition-all duration-300 ${
        def.cardBg
      } ${def.border} ${
        isWinning
          ? `z-10 scale-[1.06] ring-2 ring-yellow-300 ${def.glow} brightness-125`
          : isLocked
          ? "ring-2 ring-[#FF9900] shadow-[0_0_22px_rgba(255,59,31,0.85)]"
          : "opacity-95"
      }`}
    >
      {/* Multiplier Badge for Jokers */}
      {mult && (id === "JOKER_WILD" || id === "INFERNO_JOKER") && (
        <div className="absolute right-1 top-1 z-20 flex items-center gap-0.5 rounded-full border border-yellow-200 bg-gradient-to-r from-[#FF3B1F] to-[#FF9900] px-1.5 py-0.5 text-[9px] font-black text-white shadow">
          {isLocked && <Lock className="h-2.5 w-2.5" />}
          <span>×{mult}</span>
        </div>
      )}

      {id === "INFERNO_JOKER" && (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="h-[74%] w-[74%] drop-shadow-[0_0_14px_rgba(255,59,31,0.95)]"
          >
            {/* Blazing Crowned Inferno Joker */}
            <path
              d="M12 28 C8 14, 18 8, 26 18 L32 6 L38 18 C46 8, 56 14, 52 28 Z"
              fill="#FF3B1F"
              stroke="#FACC15"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <circle cx="13" cy="14" r="3.5" fill="#FACC15" />
            <circle cx="32" cy="7" r="4" fill="#FEF08A" />
            <circle cx="51" cy="14" r="3.5" fill="#FACC15" />
            {/* Face */}
            <ellipse cx="32" cy="39" rx="16" ry="15" fill="#FEF3C7" stroke="#FF9900" strokeWidth="2.4" />
            <polygon points="24,35 28,38 24,41" fill="#DC2626" />
            <polygon points="40,35 36,38 40,41" fill="#DC2626" />
            <path d="M23 45 Q32 52 41 45" fill="none" stroke="#DC2626" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <span className="-mt-1 rounded bg-gradient-to-r from-[#FF3B1F] via-[#FF9900] to-[#FACC15] px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-slate-950 shadow">
            RESPIN WILD
          </span>
        </div>
      )}

      {id === "JOKER_WILD" && (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="h-[72%] w-[72%] drop-shadow-[0_0_12px_rgba(255,153,0,0.85)]"
          >
            <path
              d="M14 30 C10 18, 20 12, 27 21 L32 10 L37 21 C44 12, 54 18, 50 30 Z"
              fill="#FF9900"
              stroke="#FEF08A"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="15" cy="17" r="3" fill="#FACC15" />
            <circle cx="32" cy="10" r="3.2" fill="#FEF08A" />
            <circle cx="49" cy="17" r="3" fill="#FACC15" />
            <circle cx="32" cy="40" r="14" fill="#FFFBEB" stroke="#DC2626" strokeWidth="2.2" />
            <circle cx="26" cy="37" r="2.2" fill="#991B1B" />
            <circle cx="38" cy="37" r="2.2" fill="#991B1B" />
            <path d="M25 44 Q32 50 39 44" fill="none" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <span className="-mt-1 rounded bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400 px-1.5 py-0.5 text-[9px] font-black tracking-widest text-slate-950 shadow">
            JOKER
          </span>
        </div>
      )}

      {id === "SEVEN" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[84%] w-[84%] drop-shadow-[0_0_12px_rgba(255,59,31,0.85)]"
        >
          <text
            x="32"
            y="47"
            textAnchor="middle"
            fontFamily="Impact, Arial Black, sans-serif"
            fontSize="36"
            fontWeight="900"
            fill="#FACC15"
            stroke="#FF3B1F"
            strokeWidth="3.5"
            paintOrder="stroke"
          >
            777
          </text>
        </svg>
      )}

      {id === "BELL" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[80%] w-[80%] drop-shadow-[0_0_12px_rgba(250,204,21,0.75)]"
        >
          <path
            d="M32 10 C20 10, 16 22, 16 34 L10 46 L54 46 L48 34 C48 22, 44 10, 32 10 Z"
            fill="#FACC15"
            stroke="#FF3B1F"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="51" r="5" fill="#FF9900" stroke="#FEF08A" strokeWidth="1.6" />
          <path d="M26 22 C24 28, 24 34, 22 39" stroke="#FEF9C3" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
        </svg>
      )}

      {id === "BAR" && (
        <div className="flex h-[68%] w-[88%] items-center justify-center rounded-lg border-2 border-yellow-300 bg-gradient-to-b from-amber-500 via-orange-600 to-red-800 shadow-[0_0_12px_rgba(255,153,0,0.65)]">
          <span className="font-black tracking-widest text-yellow-100 drop-shadow sm:text-lg">
            BAR
          </span>
        </div>
      )}

      {id === "CHERRY" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[78%] w-[78%] drop-shadow-[0_2px_10px_rgba(244,63,94,0.75)]"
        >
          <path d="M22 36 C25 22 33 14 42 12 M42 38 C40 24 39 18 42 12" stroke="#FACC15" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="21" cy="43" r="11" fill="#E11D48" stroke="#FDA4AF" strokeWidth="2" />
          <circle cx="42" cy="45" r="11" fill="#BE123C" stroke="#FDA4AF" strokeWidth="2" />
          <circle cx="17" cy="39" r="3" fill="#FFFFFF" opacity="0.6" />
          <circle cx="38" cy="41" r="3" fill="#FFFFFF" opacity="0.6" />
        </svg>
      )}

      {id === "PLUM" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[78%] w-[78%] drop-shadow-[0_2px_8px_rgba(192,38,211,0.65)]"
        >
          <path d="M32 14 C35 8, 42 8, 44 12" stroke="#84CC16" strokeWidth="3" fill="none" strokeLinecap="round" />
          <ellipse cx="32" cy="36" rx="18" ry="20" fill="#9333EA" stroke="#E879F9" strokeWidth="2.4" />
          <path d="M32 18 C28 30, 28 42, 32 54" stroke="#581C87" strokeWidth="2" fill="none" opacity="0.7" />
          <ellipse cx="24" cy="29" rx="4" ry="7" fill="#FFFFFF" opacity="0.32" transform="rotate(-18 24 29)" />
        </svg>
      )}

      {id === "LEMON" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[76%] w-[76%] drop-shadow-[0_2px_8px_rgba(250,204,21,0.65)]"
        >
          <ellipse cx="32" cy="34" rx="22" ry="15" fill="#FACC15" stroke="#FEF08A" strokeWidth="2.5" transform="rotate(-18 32 34)" />
          <ellipse cx="26" cy="28" rx="8" ry="4" fill="#FFFFFF" opacity="0.45" transform="rotate(-18 26 28)" />
        </svg>
      )}

      {id === "SPADE" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[78%] w-[78%] drop-shadow-[0_0_10px_rgba(255,59,31,0.7)]"
        >
          <path
            d="M32 10 C18 24, 10 32, 14 42 C17 48, 25 48, 29 43 L26 54 L38 54 L35 43 C39 48, 47 48, 50 42 C54 32, 46 24, 32 10 Z"
            fill="#1C1917"
            stroke="#FF9900"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
});

export default function InfernoJokerSlot({ game }: { game: GameItem }) {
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

  const initialGen = useMemo(() => generateBoard({}), []);
  const [grid, setGrid] = useState<InfernoSymId[][]>(initialGen.board);
  const [cellMults, setCellMults] = useState<Record<string, 2 | 3 | 5>>(
    initialGen.cellMults
  );
  const [spinBuffer, setSpinBuffer] = useState<InfernoSymId[][]>(() =>
    generateSpinBuffer()
  );
  const [betIndex, setBetIndex] = useState(2);
  const [isBusy, setIsBusy] = useState(false);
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
  const [lockedJokers, setLockedJokers] = useState<
    Record<string, { id: InfernoSymId; mult: 2 | 3 | 5 }>
  >({});
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [respinBanner, setRespinBanner] = useState<string | null>(null);
  const [activeRespinMult, setActiveRespinMult] = useState<number>(1);
  const [lastWin, setLastWin] = useState(0);
  const [statusBanner, setStatusBanner] = useState("");
  const [turboMode, setTurboMode] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showRules, setShowRules] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const bets = useMemo(
    () => BET_PRESETS[currency] ?? BET_PRESETS.RUB,
    [currency]
  );
  const bet = bets[Math.min(betIndex, bets.length - 1)] ?? bets[0];

  const formatMoney = useCallback(
    (amount: number) => {
      const decimals = currency === "RUB" ? 0 : 2;
      return `${amount.toLocaleString("ru-RU", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })} ${currencyInfo.symbol}`;
    },
    [currency, currencyInfo.symbol]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach(clearTimeout);
    };
  }, []);

  const runReelCycle = useCallback(
    (
      currentLocked: Record<string, { id: InfernoSymId; mult: 2 | 3 | 5 }>,
      respinStep: number,
      chainWin: number
    ) => {
      const { board: finalBoard, cellMults: finalMults } =
        generateBoard(currentLocked);
      setSpinBuffer(generateSpinBuffer());
      setWinningCells(new Set());
      setSpinningCols([true, true, true, true, true]);
      setBouncingCols([false, false, false, false, false]);

      if (soundEnabled) {
        playFlameTone(respinStep > 0 ? 360 : 210, 0.08, "triangle", 0.045);
      }

      const baseDelay = turboMode ? 120 : 240;
      const stagger = turboMode ? 55 : 130;

      for (let colIdx = 0; colIdx < COLS; colIdx++) {
        const tStop = setTimeout(() => {
          setGrid((prev) => {
            const copy = [...prev];
            copy[colIdx] = finalBoard[colIdx];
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
            const hasInferno = finalBoard[colIdx].includes("INFERNO_JOKER");
            const hasWild = finalBoard[colIdx].includes("JOKER_WILD");
            playFlameTone(
              hasInferno ? 720 : hasWild ? 520 : 200 + colIdx * 22,
              hasInferno || hasWild ? 0.14 : 0.05,
              "triangle",
              hasInferno ? 0.075 : 0.045
            );
          }

          if (colIdx === COLS - 1) {
            setCellMults(finalMults);

            const respinBoost =
              respinStep === 0 ? 1 : respinStep === 1 ? 2 : respinStep === 2 ? 3 : 5;
            const evalResult = evaluateBoard(
              finalBoard,
              finalMults,
              bet,
              respinBoost
            );

            setWinningCells(evalResult.winningCells);

            const newChainWin = Number(
              (chainWin + evalResult.totalWin).toFixed(2)
            );
            if (evalResult.totalWin > 0) {
              addBalance(evalResult.totalWin);
              setLastWin(newChainWin);
              if (soundEnabled) {
                playFlameTone(620, 0.14, "sine", 0.065);
                timersRef.current.push(
                  setTimeout(() => playFlameTone(880, 0.2, "sine", 0.07), 110)
                );
              }
            }

            recordSpinStats(evalResult.totalWin, game.title, game.slug);

            // Detect newly landed INFERNO_JOKER symbols
            const nextLocked = { ...currentLocked };
            let newlyLockedCount = 0;
            for (let c = 0; c < COLS; c++) {
              for (let r = 0; r < ROWS; r++) {
                const key = `${c}-${r}`;
                const sym = finalBoard[c][r];
                if (sym === "INFERNO_JOKER" && !nextLocked[key]) {
                  nextLocked[key] = {
                    id: "INFERNO_JOKER",
                    mult: finalMults[key] ?? 2,
                  };
                  newlyLockedCount++;
                }
              }
            }

            if (newlyLockedCount > 0 && respinStep < 3) {
              const nextStep = respinStep + 1;
              const nextMult = nextStep === 1 ? 2 : nextStep === 2 ? 3 : 5;
              setLockedJokers(nextLocked);
              setActiveRespinMult(nextMult);
              setRespinBanner(`INFERNO RESPIN ×${nextMult}`);
              setStatusBanner(
                `ОГНЕННЫЙ RESPIN! МНОЖИТЕЛЬ ×${nextMult} • ДЖОКЕРЫ ЗАФИКСИРОВАНЫ`
              );
              if (soundEnabled) {
                playFlameTone(480, 0.15, "triangle", 0.075);
                timersRef.current.push(
                  setTimeout(() => playFlameTone(760, 0.22, "sine", 0.08), 130)
                );
              }

              const tRespin = setTimeout(() => {
                setRespinBanner(null);
                runReelCycle(nextLocked, nextStep, newChainWin);
              }, turboMode ? 750 : 1250);
              timersRef.current.push(tRespin);
            } else {
              if (newChainWin > 0) {
                setStatusBanner(
                  evalResult.maxAppliedMult > 1
                    ? `ВЫИГРЫШ ×${evalResult.maxAppliedMult}: ${formatMoney(newChainWin)}`
                    : `ВЫИГРЫШ: ${formatMoney(newChainWin)}`
                );
              } else {
                setStatusBanner("");
              }
              setActiveRespinMult(1);
              setIsBusy(false);
            }
          }
        }, baseDelay + colIdx * stagger);
        timersRef.current.push(tStop);
      }
    },
    [
      bet,
      turboMode,
      soundEnabled,
      addBalance,
      recordSpinStats,
      formatMoney,
      game.title,
      game.slug,
    ]
  );

  const handleSpin = useCallback(() => {
    if (isBusy) return;

    if (balance < bet) {
      setAutoPlay(false);
      setStatusBanner("Недостаточно средств на балансе");
      setDepositModalOpen(true);
      return;
    }

    if (!deductBalance(bet, "bet")) {
      setAutoPlay(false);
      return;
    }

    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    setIsBusy(true);
    setLockedJokers({});
    setWinningCells(new Set());
    setRespinBanner(null);
    setActiveRespinMult(1);
    setLastWin(0);
    setStatusBanner("");

    runReelCycle({}, 0, 0);
  }, [isBusy, balance, bet, deductBalance, setDepositModalOpen, runReelCycle]);

  // AutoPlay loop
  useEffect(() => {
    if (!autoPlay || isBusy) return;
    if (balance < bet) {
      setAutoPlay(false);
      return;
    }
    const t = setTimeout(() => {
      handleSpin();
    }, turboMode ? 420 : 800);
    return () => clearTimeout(t);
  }, [autoPlay, isBusy, balance, bet, turboMode, handleSpin]);

  const lockedCount = Object.keys(lockedJokers).length;

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#120403] text-white select-none">
      {/* Fiery Charcoal-Red-Gold Background */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(circle at 50% 85%, rgba(255,59,31,0.34) 0%, rgba(124,25,12,0.55) 36%, #120403 78%, #070202 100%)",
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-45"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 25%, rgba(255,153,0,0.24) 0%, transparent 38%), radial-gradient(circle at 82% 25%, rgba(250,204,21,0.2) 0%, transparent 38%)",
        }}
      />

      {/* Top Header */}
      <header className="relative z-30 flex shrink-0 items-center justify-between border-b border-orange-500/30 bg-stone-950/85 px-3 py-2 backdrop-blur-md sm:px-5">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-orange-500/35 bg-stone-900/90 text-amber-200 transition hover:border-amber-300 hover:bg-stone-800"
            title="Назад в лобби"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="bg-gradient-to-r from-[#FF3B1F] via-[#FF9900] to-[#FACC15] bg-clip-text text-sm font-black uppercase tracking-wider text-transparent sm:text-base">
              Inferno Joker
            </h1>
            <p className="hidden text-[10px] font-semibold uppercase tracking-widest text-orange-300/75 sm:block">
              15 линий • Огненный Respin ×2 / ×3 / ×5
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Currency & Balance */}
          <div className="relative">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setCurrencyMenuOpen((o) => !o)}
              className="flex items-center gap-1.5 rounded-xl border border-orange-500/35 bg-stone-900/90 px-2.5 py-1.5 text-left transition hover:border-amber-300 disabled:opacity-60 sm:px-3"
            >
              <div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-orange-300/85">
                  Баланс
                </div>
                <div className="text-xs font-black text-white sm:text-sm">
                  {formatMoney(balance)}
                </div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-amber-300" />
            </button>

            {currencyMenuOpen && (
              <div className="absolute right-0 top-full z-50 mt-1.5 w-36 overflow-hidden rounded-xl border border-orange-500/35 bg-stone-950/95 p-1 shadow-2xl backdrop-blur-xl">
                {CURRENCY_LIST.map((cur) => (
                  <button
                    key={cur.code}
                    type="button"
                    onClick={() => {
                      setCurrency(cur.code);
                      setCurrencyMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                      currency === cur.code
                        ? "bg-orange-500/25 text-amber-200"
                        : "text-slate-300 hover:bg-stone-800"
                    }`}
                  >
                    <span>
                      {cur.code} ({cur.symbol})
                    </span>
                    {currency === cur.code && <Check className="h-3.5 w-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-orange-500/30 bg-stone-900/90 text-amber-200 transition hover:bg-stone-800"
            title="Звук"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="flex h-9 items-center gap-1 rounded-xl border border-orange-500/30 bg-stone-900/90 px-2.5 text-xs font-bold text-amber-100 transition hover:bg-stone-800"
          >
            <Info className="h-4 w-4 text-orange-400" />
            <span className="hidden sm:inline">Правила</span>
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-2 py-2 sm:px-6 sm:py-3">
        <div className="flex h-full w-full max-w-4xl flex-col items-center justify-center gap-2 sm:gap-3">
          {/* Top Fire Multiplier Strip */}
          <div className="flex w-full items-center justify-between gap-2 rounded-2xl border border-orange-500/35 bg-stone-950/80 px-3 py-1.5 backdrop-blur-md">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#FF3B1F]" />
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-200 sm:text-xs">
                INFERNO RESPIN
              </span>
              {lockedCount > 0 && (
                <span className="rounded-full bg-[#FF3B1F]/25 px-2 py-0.5 text-[10px] font-black text-yellow-300 ring-1 ring-orange-400/50">
                  Липких: {lockedCount}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {[2, 3, 5].map((m) => {
                const isActive = activeRespinMult === m;
                return (
                  <span
                    key={m}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-black transition ${
                      isActive
                        ? "bg-gradient-to-r from-[#FF3B1F] to-[#FACC15] text-slate-950 shadow-[0_0_16px_rgba(255,153,0,0.85)] scale-110"
                        : "bg-stone-900 text-orange-300/75 ring-1 ring-orange-500/30"
                    }`}
                  >
                    ×{m}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Fiery Reel Frame (5x3) */}
          <div
            className={`relative flex w-full flex-1 flex-col justify-center overflow-hidden rounded-3xl border-2 p-2 shadow-[0_22px_65px_rgba(0,0,0,0.88)] backdrop-blur-md sm:p-3.5 ${
              lockedCount > 0
                ? "border-[#FF9900] bg-gradient-to-b from-[#2b0b07]/95 via-[#180705]/95 to-[#0b0302]/95 shadow-[0_0_50px_rgba(255,59,31,0.45)]"
                : "border-orange-500/60 bg-gradient-to-b from-[#1f0a06]/92 via-[#130604]/95 to-[#090202]/95"
            }`}
          >
            {/* Status Notification */}
            <div className="mb-1.5 flex h-6 items-center justify-center sm:mb-2">
              {statusBanner ? (
                <div className="rounded-full border border-yellow-300/55 bg-[#FF3B1F]/20 px-3 py-0.5 text-center text-[11px] font-black uppercase tracking-wider text-yellow-200 shadow sm:text-xs">
                  {statusBanner}
                </div>
              ) : (
                <div className="text-[11px] font-semibold tracking-wide text-orange-200/70">
                  Джокеры умножают выигрыш ×2 / ×3 / ×5 • Инферно Джокер запускает RESPIN
                </div>
              )}
            </div>

            {/* 5x3 Grid */}
            <div className="grid min-h-0 flex-1 grid-cols-5 gap-1.5 sm:gap-2.5">
              {Array.from({ length: COLS }).map((_, colIdx) => {
                const isColSpinning = spinningCols[colIdx];
                const isColBouncing = bouncingCols[colIdx];

                return (
                  <div
                    key={colIdx}
                    className="relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-orange-500/25 bg-stone-950/85 p-1 sm:p-1.5"
                  >
                    {isColSpinning ? (
                      <div className="flex h-full flex-col gap-1.5 overflow-hidden animate-pulse">
                        {[0, 1, 2].map((rowIdx) => {
                          const key = `${colIdx}-${rowIdx}`;
                          const locked = lockedJokers[key];
                          const symId = locked
                            ? locked.id
                            : spinBuffer[colIdx][(rowIdx + colIdx) % 12];
                          return (
                            <div
                              key={rowIdx}
                              className={`min-h-0 flex-1 ${
                                locked ? "" : "blur-[1.5px] opacity-80"
                              }`}
                            >
                              <InfernoSymbolCard
                                id={symId}
                                mult={locked?.mult}
                                isWinning={false}
                                isLocked={Boolean(locked)}
                              />
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div
                        className={`flex h-full flex-col gap-1.5 transition-transform duration-200 ${
                          isColBouncing ? "translate-y-1.5" : "translate-y-0"
                        }`}
                      >
                        {[0, 1, 2].map((rowIdx) => {
                          const key = `${colIdx}-${rowIdx}`;
                          const symId = grid[colIdx][rowIdx];
                          const isWinCell = winningCells.has(key);
                          const locked = lockedJokers[key];

                          return (
                            <div key={rowIdx} className="min-h-0 flex-1">
                              <InfernoSymbolCard
                                id={symId}
                                mult={locked?.mult ?? cellMults[key]}
                                isWinning={isWinCell}
                                isLocked={Boolean(locked)}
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

            {/* Prominent INFERNO RESPIN Overlay */}
            {respinBanner && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/50 backdrop-blur-[2px]">
                <div className="flex flex-col items-center rounded-3xl border-2 border-yellow-300 bg-gradient-to-r from-[#FF3B1F] via-[#FF9900] to-[#FACC15] px-8 py-4 text-center shadow-[0_0_55px_rgba(255,59,31,0.9)]">
                  <div className="flex items-center gap-2 text-2xl font-black uppercase tracking-widest text-slate-950 sm:text-3xl">
                    <Sparkles className="h-6 w-6" />
                    <span>{respinBanner}</span>
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div className="mt-1 text-xs font-black uppercase tracking-wider text-stone-950/90">
                    Огненные Джокеры зафиксированы — бесплатное вращение!
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Control Dock */}
      <footer className="relative z-30 shrink-0 border-t border-orange-500/25 bg-stone-950/95 px-3 py-2.5 backdrop-blur-xl sm:px-6 sm:py-3">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-4">
          {/* Bet Selector ("Сделать ставку") */}
          <div className="flex items-center gap-1.5 rounded-2xl border border-orange-500/35 bg-stone-900/90 px-2 py-1.5">
            <button
              type="button"
              disabled={isBusy || betIndex <= 0}
              onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-800 text-amber-200 transition hover:bg-stone-700 disabled:opacity-40"
              aria-label="Уменьшить ставку"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="min-w-[82px] text-center sm:min-w-[96px]">
              <div className="text-[9px] font-bold uppercase tracking-wider text-orange-300/85">
                Сделать ставку
              </div>
              <div className="text-xs font-black text-white sm:text-sm">
                {formatMoney(bet)}
              </div>
            </div>
            <button
              type="button"
              disabled={isBusy || betIndex >= bets.length - 1}
              onClick={() => setBetIndex((i) => Math.min(bets.length - 1, i + 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-800 text-amber-200 transition hover:bg-stone-700 disabled:opacity-40"
              aria-label="Увеличить ставку"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Win Display ("Выигрыш") */}
          <div className="hidden flex-1 flex-col items-center justify-center rounded-2xl border border-orange-500/25 bg-stone-900/75 px-3 py-1.5 sm:flex">
            <span className="text-[9px] font-bold uppercase tracking-widest text-orange-300/80">
              Выигрыш
            </span>
            <span className="text-base font-black text-yellow-300">
              {formatMoney(lastWin)}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
            <button
              type="button"
              onClick={() => setAutoPlay((a) => !a)}
              className={`flex h-12 items-center justify-center rounded-2xl border px-3 text-[11px] font-black uppercase tracking-wider transition ${
                autoPlay
                  ? "border-yellow-300 bg-orange-500/25 text-yellow-200 shadow-[0_0_16px_rgba(255,153,0,0.45)]"
                  : "border-orange-500/30 bg-stone-900 text-amber-100 hover:bg-stone-800"
              }`}
            >
              {autoPlay ? "Стоп" : "Авто"}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleSpin}
              className="flex h-12 min-w-[132px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF3B1F] via-[#FF9900] to-[#FACC15] px-5 text-sm font-black uppercase tracking-widest text-slate-950 shadow-[0_0_26px_rgba(255,59,31,0.55)] transition hover:brightness-110 active:scale-95 disabled:opacity-55 sm:min-w-[168px]"
            >
              <Flame className={`h-4 w-4 ${isBusy ? "animate-bounce" : ""}`} />
              <span>{lockedCount > 0 ? "RESPIN..." : "Вращать"}</span>
            </button>

            <button
              type="button"
              onClick={() => setTurboMode((t) => !t)}
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition ${
                turboMode
                  ? "border-yellow-300 bg-orange-500/25 text-yellow-200 shadow-[0_0_16px_rgba(250,204,21,0.4)]"
                  : "border-orange-500/30 bg-stone-900 text-slate-300 hover:bg-stone-800"
              }`}
              title="Турбо режим"
            >
              <Zap className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Win Bar */}
        <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold text-orange-200/85 sm:hidden">
          <span>Выигрыш:</span>
          <span className="text-yellow-300">{formatMoney(lastWin)}</span>
        </div>
      </footer>

      {/* Rules Modal ("Правила") */}
      {showRules && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-orange-500/45 bg-gradient-to-b from-[#240a06] to-[#0a0302] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-orange-500/25 pb-3">
              <h2 className="text-base font-black uppercase tracking-wider text-amber-200">
                Правила — Inferno Joker
              </h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-stone-800 text-slate-300 hover:bg-stone-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-200">
              <div className="rounded-2xl border border-orange-500/30 bg-stone-900/75 p-3">
                <div className="font-black uppercase text-amber-300">
                  1. Игровое поле и символы
                </div>
                <p className="mt-1 text-slate-300">
                  Классический огненный слот 5×3 с 15 линиями выплат. Комбинации
                  из 3, 4 или 5 одинаковых символов оплачиваются слева направо.
                </p>
              </div>

              <div className="rounded-2xl border border-[#FF3B1F]/45 bg-[#FF3B1F]/10 p-3">
                <div className="font-black uppercase text-yellow-300">
                  2. Огненный Джокер и множители ×2 / ×3 / ×5
                </div>
                <p className="mt-1 text-slate-200">
                  Символ <strong className="text-amber-300">JOKER WILD</strong>{" "}
                  заменяет любые символы и несёт случайный множитель{" "}
                  <strong>×2, ×3 или ×5</strong>, который умножает выигрыш по
                  линии.
                </p>
              </div>

              <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3">
                <div className="font-black uppercase text-orange-300">
                  3. Inferno Respin
                </div>
                <p className="mt-1 text-slate-200">
                  При выпадении специального{" "}
                  <strong className="text-yellow-300">Инферно Джокера</strong>{" "}
                  (на 2, 3 или 4 барабане) активируется{" "}
                  <strong>INFERNO RESPIN</strong>: Джокер фиксируется в огне, а
                  остальные барабаны бесплатно перекручиваются с растущим
                  множителем (<strong>×2 → ×3 → ×5</strong>). Новые Инферно
                  Джокеры продлевают серию респинов!
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
