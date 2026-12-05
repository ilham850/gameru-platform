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
  Shield,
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
const FREE_SPINS_AWARD = 10;

type VikingSymId =
  | "WILD"
  | "SCATTER"
  | "WARRIOR"
  | "HELMET"
  | "HAMMER"
  | "AXE"
  | "SHIELD"
  | "RUNE_GOLD"
  | "RUNE_ICE"
  | "RUNE_AURORA";

interface VikingSymbolDef {
  id: VikingSymId;
  label: string;
  isWild?: boolean;
  isScatter?: boolean;
  pay3: number;
  pay4: number;
  pay5: number;
  weight: number;
  bonusWeight: number;
  cardBg: string;
  border: string;
  glow: string;
}

const SYMBOLS: VikingSymbolDef[] = [
  {
    id: "WILD",
    label: "Щит Одина (WILD)",
    isWild: true,
    pay3: 6,
    pay4: 20,
    pay5: 70,
    weight: 4.5,
    bonusWeight: 6.5,
    cardBg: "from-amber-400/35 via-yellow-600/30 to-stone-950/90",
    border: "border-amber-300",
    glow: "shadow-[0_0_22px_rgba(251,191,36,0.65)]",
  },
  {
    id: "SCATTER",
    label: "Врата Вальхаллы (SCATTER)",
    isScatter: true,
    pay3: 2,
    pay4: 10,
    pay5: 30,
    weight: 4.6,
    bonusWeight: 2.2,
    cardBg: "from-emerald-400/35 via-teal-600/30 to-indigo-950/90",
    border: "border-emerald-300",
    glow: "shadow-[0_0_22px_rgba(52,211,153,0.65)]",
  },
  {
    id: "WARRIOR",
    label: "Воин Викинг",
    pay3: 4,
    pay4: 15,
    pay5: 50,
    weight: 6.5,
    bonusWeight: 7.5,
    cardBg: "from-red-600/35 via-amber-800/30 to-slate-950/90",
    border: "border-amber-400/80",
    glow: "shadow-[0_0_18px_rgba(245,158,11,0.55)]",
  },
  {
    id: "HELMET",
    label: "Золотой шлем",
    pay3: 3,
    pay4: 10,
    pay5: 32,
    weight: 8,
    bonusWeight: 8.5,
    cardBg: "from-amber-500/30 via-stone-800/45 to-slate-950/90",
    border: "border-amber-400/70",
    glow: "shadow-[0_0_16px_rgba(251,191,36,0.5)]",
  },
  {
    id: "HAMMER",
    label: "Молот Тора",
    pay3: 2.5,
    pay4: 8,
    pay5: 25,
    weight: 9,
    bonusWeight: 9.5,
    cardBg: "from-sky-500/30 via-slate-800/50 to-slate-950/90",
    border: "border-sky-300/70",
    glow: "shadow-[0_0_16px_rgba(56,189,248,0.5)]",
  },
  {
    id: "AXE",
    label: "Боевой топор",
    pay3: 2,
    pay4: 6,
    pay5: 18,
    weight: 10.5,
    bonusWeight: 10.5,
    cardBg: "from-orange-600/28 via-stone-900/55 to-slate-950/90",
    border: "border-orange-400/60",
    glow: "shadow-[0_0_14px_rgba(251,146,60,0.45)]",
  },
  {
    id: "SHIELD",
    label: "Нордический щит",
    pay3: 1.5,
    pay4: 4.5,
    pay5: 14,
    weight: 12,
    bonusWeight: 11.5,
    cardBg: "from-amber-700/30 via-slate-900/60 to-slate-950/90",
    border: "border-amber-500/55",
    glow: "shadow-[0_0_14px_rgba(217,119,6,0.4)]",
  },
  {
    id: "RUNE_GOLD",
    label: "Руна Феху (ᚠ)",
    pay3: 1.2,
    pay4: 3.5,
    pay5: 10,
    weight: 14,
    bonusWeight: 13,
    cardBg: "from-yellow-600/25 via-stone-900/60 to-slate-950/90",
    border: "border-amber-400/45",
    glow: "shadow-[0_0_12px_rgba(250,204,21,0.4)]",
  },
  {
    id: "RUNE_ICE",
    label: "Руна Ансуз (ᚨ)",
    pay3: 0.9,
    pay4: 2.5,
    pay5: 8,
    weight: 15,
    bonusWeight: 14,
    cardBg: "from-cyan-600/25 via-slate-900/60 to-slate-950/90",
    border: "border-cyan-400/45",
    glow: "shadow-[0_0_12px_rgba(34,211,238,0.4)]",
  },
  {
    id: "RUNE_AURORA",
    label: "Руна Альгиз (ᛉ)",
    pay3: 0.7,
    pay4: 2,
    pay5: 6,
    weight: 16,
    bonusWeight: 14.5,
    cardBg: "from-emerald-600/25 via-slate-900/60 to-slate-950/90",
    border: "border-emerald-400/45",
    glow: "shadow-[0_0_12px_rgba(52,211,153,0.4)]",
  },
];

const SYMBOL_MAP: Record<VikingSymId, VikingSymbolDef> = Object.fromEntries(
  SYMBOLS.map((s) => [s.id, s])
) as Record<VikingSymId, VikingSymbolDef>;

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
  [1, 1, 0, 1, 1],
  [1, 1, 2, 1, 1],
  [0, 2, 0, 2, 0],
  [2, 0, 2, 0, 2],
  [0, 2, 2, 2, 0],
];

const BET_PRESETS: Record<string, number[]> = {
  RUB: [10, 20, 50, 100, 200, 500, 1000, 2500, 5000],
  USD: [0.2, 0.5, 1, 2, 5, 10, 25, 50, 100],
  AZN: [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
};

const VALHALLA_MULTIPLIERS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15];

function pickWeightedSymbol(
  inBonus: boolean,
  allowScatter: boolean
): VikingSymId {
  const pool = SYMBOLS.filter((s) => (allowScatter ? true : !s.isScatter));
  const total = pool.reduce(
    (sum, s) => sum + (inBonus ? s.bonusWeight : s.weight),
    0
  );
  let r = Math.random() * total;
  for (const s of pool) {
    r -= inBonus ? s.bonusWeight : s.weight;
    if (r <= 0) return s.id;
  }
  return "RUNE_ICE";
}

function generateBoard(
  inBonus: boolean,
  stickyWilds: Set<string>
): VikingSymId[][] {
  const board: VikingSymId[][] = [];
  for (let c = 0; c < COLS; c++) {
    const col: VikingSymId[] = [];
    let colHasScatter = false;
    for (let r = 0; r < ROWS; r++) {
      const key = `${c}-${r}`;
      if (inBonus && stickyWilds.has(key)) {
        col.push("WILD");
      } else {
        const picked = pickWeightedSymbol(inBonus, !colHasScatter);
        if (picked === "SCATTER") colHasScatter = true;
        col.push(picked);
      }
    }
    board.push(col);
  }
  return board;
}

function generateSpinBuffer(): VikingSymId[][] {
  return Array.from({ length: COLS }, () =>
    Array.from({ length: 12 }, () => pickWeightedSymbol(false, true))
  );
}

function evaluateBoard(
  board: VikingSymId[][],
  bet: number,
  activeMultiplier: number
) {
  const winningCells = new Set<string>();
  let lineWinTotal = 0;

  PAYLINES.forEach((line) => {
    const syms = line.map((row, col) => board[col][row]);

    let target: Exclude<VikingSymId, "SCATTER"> | null = null;
    for (const s of syms) {
      if (s === "SCATTER") break;
      if (s !== "WILD") {
        target = s;
        break;
      }
    }

    let matchCount = 0;
    if (target === null) {
      for (const s of syms) {
        if (s === "WILD") matchCount++;
        else break;
      }
      target = "WILD";
    } else {
      for (const s of syms) {
        if (s === target || s === "WILD") matchCount++;
        else break;
      }
    }

    if (matchCount >= 3 && target) {
      const def = SYMBOL_MAP[target];
      const mult =
        matchCount === 3
          ? def.pay3
          : matchCount === 4
          ? def.pay4
          : def.pay5;
      if (mult > 0) {
        lineWinTotal += (bet / 10) * mult * activeMultiplier;
        for (let c = 0; c < matchCount; c++) {
          winningCells.add(`${c}-${line[c]}`);
        }
      }
    }
  });

  // Count SCATTER symbols & WILD positions
  let scatterCount = 0;
  const scatterCells: string[] = [];
  const wildCells: string[] = [];

  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const id = board[c][r];
      const key = `${c}-${r}`;
      if (id === "SCATTER") {
        scatterCount++;
        scatterCells.push(key);
      } else if (id === "WILD") {
        wildCells.push(key);
      }
    }
  }

  let scatterWin = 0;
  if (scatterCount >= 3) {
    const def = SYMBOL_MAP.SCATTER;
    const scMult =
      scatterCount === 3 ? def.pay3 : scatterCount === 4 ? def.pay4 : def.pay5;
    scatterWin = bet * scMult;
    scatterCells.forEach((k) => winningCells.add(k));
  }

  const totalWin = Number((lineWinTotal + scatterWin).toFixed(2));

  return {
    totalWin,
    lineWinTotal: Number(lineWinTotal.toFixed(2)),
    scatterWin: Number(scatterWin.toFixed(2)),
    winningCells,
    scatterCount,
    wildCells,
  };
}

let sharedAudioCtx: AudioContext | null = null;
function playNordicTone(
  freq: number,
  duration = 0.09,
  type: OscillatorType = "triangle",
  gainValue = 0.05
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

const VikingSymbolCard = React.memo(function VikingSymbolCard({
  id,
  isWinning,
  isSticky,
}: {
  id: VikingSymId;
  isWinning: boolean;
  isSticky: boolean;
}) {
  const def = SYMBOL_MAP[id];

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center rounded-xl border bg-gradient-to-b p-1 transition-all duration-300 ${
        def.cardBg
      } ${def.border} ${
        isWinning
          ? `z-10 scale-[1.06] ring-2 ring-amber-300 ${def.glow} brightness-125`
          : isSticky
          ? "ring-2 ring-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.7)]"
          : "opacity-95"
      }`}
    >
      {isSticky && (
        <div className="absolute right-1 top-1 z-20 flex items-center gap-0.5 rounded-full border border-amber-200/80 bg-amber-400 px-1.5 py-0.5 text-[8px] font-black uppercase text-slate-950 shadow">
          <Lock className="h-2.5 w-2.5" />
          <span>STICKY</span>
        </div>
      )}

      {id === "WILD" && (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="h-[74%] w-[74%] drop-shadow-[0_0_12px_rgba(251,191,36,0.85)]"
          >
            <circle cx="32" cy="32" r="24" fill="#92400E" stroke="#FDE047" strokeWidth="3.2" />
            <circle cx="32" cy="32" r="17" fill="#1E293B" stroke="#F59E0B" strokeWidth="2" />
            <path d="M32 14 L38 32 L32 50 L26 32 Z" fill="#FACC15" />
            <path d="M14 32 L32 26 L50 32 L32 38 Z" fill="#FDE047" opacity="0.85" />
            <circle cx="32" cy="32" r="6" fill="#FEF9C3" stroke="#B45309" strokeWidth="2" />
          </svg>
          <span className="-mt-1 rounded bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 px-1.5 py-0.5 text-[9px] font-black tracking-widest text-slate-950 shadow">
            WILD
          </span>
        </div>
      )}

      {id === "SCATTER" && (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="h-[72%] w-[72%] drop-shadow-[0_0_14px_rgba(52,211,153,0.9)]"
          >
            {/* Valhalla Aurora Gate */}
            <path
              d="M14 54 L14 26 C14 14, 50 14, 50 26 L50 54"
              fill="#064E3B"
              stroke="#FDE047"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="M21 54 L21 28 C21 20, 43 20, 43 28 L43 54 Z"
              fill="#34D399"
              opacity="0.75"
            />
            <path d="M32 22 L32 54" stroke="#FEF9C3" strokeWidth="2" opacity="0.85" />
            <polygon points="32,8 37,16 27,16" fill="#FACC15" />
          </svg>
          <span className="-mt-1 rounded bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-300 px-1.5 py-0.5 text-[8px] font-black tracking-wider text-slate-950 shadow">
            VALHALLA
          </span>
        </div>
      )}

      {id === "WARRIOR" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[82%] w-[82%] drop-shadow-[0_2px_10px_rgba(245,158,11,0.65)]"
        >
          {/* Viking Warrior Portrait */}
          <path d="M12 24 C6 16, 8 9, 16 11 C15 16, 17 20, 20 22 Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
          <path d="M52 24 C58 16, 56 9, 48 11 C49 16, 47 20, 44 22 Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
          <path d="M18 28 C18 14, 46 14, 46 28 Z" fill="#475569" stroke="#FBBF24" strokeWidth="2.4" />
          <rect x="20" y="28" width="24" height="12" rx="4" fill="#FDBA74" />
          <circle cx="27" cy="33" r="2" fill="#0F172A" />
          <circle cx="37" cy="33" r="2" fill="#0F172A" />
          {/* Beard */}
          <path d="M18 37 L32 56 L46 37 L39 40 L32 38 L25 40 Z" fill="#B45309" stroke="#F59E0B" strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="32" y1="15" x2="32" y2="28" stroke="#FDE047" strokeWidth="2.5" />
        </svg>
      )}

      {id === "HELMET" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[80%] w-[80%] drop-shadow-[0_2px_10px_rgba(251,191,36,0.7)]"
        >
          <path d="M14 34 C4 26, 6 12, 18 14 C16 20, 18 25, 21 28 Z" fill="#FEF9C3" stroke="#D97706" strokeWidth="2" />
          <path d="M50 34 C60 26, 58 12, 46 14 C48 20, 46 25, 43 28 Z" fill="#FEF9C3" stroke="#D97706" strokeWidth="2" />
          <path d="M16 44 L16 32 C16 18, 48 18, 48 32 L48 44 Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.4" />
          <rect x="14" y="40" width="36" height="7" rx="3" fill="#B45309" stroke="#FDE047" strokeWidth="2" />
          <path d="M32 20 L32 50" stroke="#FEF9C3" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      )}

      {id === "HAMMER" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[80%] w-[80%] drop-shadow-[0_0_10px_rgba(56,189,248,0.8)]"
        >
          {/* Thor's Hammer Mjolnir */}
          <rect x="28" y="32" width="8" height="24" rx="3" fill="#92400E" stroke="#FBBF24" strokeWidth="2" />
          <polygon
            points="12,16 52,16 56,25 52,34 12,34 8,25"
            fill="#64748B"
            stroke="#7DD3FC"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M26 21 L34 21 L30 26 L36 26 L27 32 L30 27 L25 27 Z" fill="#38BDF8" />
        </svg>
      )}

      {id === "AXE" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[80%] w-[80%] drop-shadow-[0_2px_8px_rgba(251,146,60,0.65)]"
        >
          <line x1="16" y1="54" x2="48" y2="12" stroke="#92400E" strokeWidth="6" strokeLinecap="round" />
          <line x1="16" y1="54" x2="48" y2="12" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M36 16 C48 12, 56 22, 52 34 C44 30, 38 26, 34 22 Z"
            fill="#94A3B8"
            stroke="#E2E8F0"
            strokeWidth="2.2"
          />
          <path
            d="M32 24 C20 20, 14 30, 18 40 C26 36, 30 32, 34 28 Z"
            fill="#64748B"
            stroke="#CBD5E1"
            strokeWidth="2"
          />
        </svg>
      )}

      {id === "SHIELD" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[78%] w-[78%] drop-shadow-[0_2px_8px_rgba(217,119,6,0.6)]"
        >
          <circle cx="32" cy="32" r="22" fill="#7C2D12" stroke="#F59E0B" strokeWidth="3.5" />
          <path d="M32 10 L32 54 M10 32 L54 32" stroke="#FBBF24" strokeWidth="2.4" />
          <circle cx="32" cy="32" r="7" fill="#CBD5E1" stroke="#FEF08A" strokeWidth="2" />
        </svg>
      )}

      {id === "RUNE_GOLD" && (
        <div className="flex h-[82%] w-[76%] items-center justify-center rounded-xl border border-amber-400/60 bg-stone-900/90 shadow-inner">
          <span className="font-serif text-3xl font-black text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.85)] sm:text-4xl">
            ᚠ
          </span>
        </div>
      )}

      {id === "RUNE_ICE" && (
        <div className="flex h-[82%] w-[76%] items-center justify-center rounded-xl border border-cyan-400/60 bg-slate-900/90 shadow-inner">
          <span className="font-serif text-3xl font-black text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.85)] sm:text-4xl">
            ᚨ
          </span>
        </div>
      )}

      {id === "RUNE_AURORA" && (
        <div className="flex h-[82%] w-[76%] items-center justify-center rounded-xl border border-emerald-400/60 bg-slate-900/90 shadow-inner">
          <span className="font-serif text-3xl font-black text-emerald-300 drop-shadow-[0_0_8px_rgba(52,211,153,0.85)] sm:text-4xl">
            ᛉ
          </span>
        </div>
      )}
    </div>
  );
});

export default function VikingValhallaSlot({ game }: { game: GameItem }) {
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

  const [grid, setGrid] = useState<VikingSymId[][]>(() =>
    generateBoard(false, new Set())
  );
  const [spinBuffer, setSpinBuffer] = useState<VikingSymId[][]>(() =>
    generateSpinBuffer()
  );
  const [betIndex, setBetIndex] = useState(2);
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
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [lastWin, setLastWin] = useState(0);
  const [statusBanner, setStatusBanner] = useState("");
  const [turboMode, setTurboMode] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showRules, setShowRules] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);

  // Valhalla Free Spins Bonus State
  const [inBonus, setInBonus] = useState(false);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState(0);
  const [multStepIndex, setMultStepIndex] = useState(0);
  const [bonusTotalWin, setBonusTotalWin] = useState(0);
  const [stickyWilds, setStickyWilds] = useState<Set<string>>(new Set());
  const [bonusOverlay, setBonusOverlay] = useState<{
    type: "start" | "end";
    title: string;
    subtitle: string;
    winAmount?: number;
    stickyCount?: number;
    maxMult?: number;
  } | null>(null);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const bonusRef = useRef({
    inBonus: false,
    freeSpinsLeft: 0,
    multStepIndex: 0,
    bonusTotalWin: 0,
    stickyWilds: new Set<string>(),
  });

  useEffect(() => {
    bonusRef.current = {
      inBonus,
      freeSpinsLeft,
      multStepIndex,
      bonusTotalWin,
      stickyWilds,
    };
  }, [inBonus, freeSpinsLeft, multStepIndex, bonusTotalWin, stickyWilds]);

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

  const currentMultiplier =
    VALHALLA_MULTIPLIERS[
      Math.min(multStepIndex, VALHALLA_MULTIPLIERS.length - 1)
    ];

  const executeSpin = useCallback(
    (isFreeSpin: boolean) => {
      const bState = bonusRef.current;
      const activeSticky = isFreeSpin ? bState.stickyWilds : new Set<string>();

      if (!isFreeSpin) {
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
      }

      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];

      setIsSpinning(true);
      setWinningCells(new Set());
      setBonusOverlay(null);
      if (!isFreeSpin) {
        setLastWin(0);
        setStatusBanner("");
      }

      const nextSpinsRemaining = isFreeSpin
        ? Math.max(0, bState.freeSpinsLeft - 1)
        : 0;
      if (isFreeSpin) {
        setFreeSpinsLeft(nextSpinsRemaining);
      }

      const finalBoard = generateBoard(isFreeSpin, activeSticky);
      setSpinBuffer(generateSpinBuffer());
      setSpinningCols([true, true, true, true, true]);
      setBouncingCols([false, false, false, false, false]);

      if (soundEnabled) {
        playNordicTone(isFreeSpin ? 340 : 190, 0.09, "triangle", 0.05);
      }

      const baseDelay = turboMode ? 120 : 250;
      const stagger = turboMode ? 55 : 135;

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
          const tBounce = setTimeout(() => {
            setBouncingCols((prev) => {
              const copy = [...prev];
              copy[colIdx] = false;
              return copy;
            });
          }, 210);
          timersRef.current.push(tBounce);

          if (soundEnabled) {
            const hasScatter = finalBoard[colIdx].includes("SCATTER");
            const hasWild = finalBoard[colIdx].includes("WILD");
            playNordicTone(
              hasScatter ? 740 : hasWild ? 560 : 210 + colIdx * 22,
              hasScatter || hasWild ? 0.14 : 0.06,
              "triangle",
              hasScatter ? 0.08 : 0.045
            );
          }

          if (colIdx === COLS - 1) {
            const activeMult = isFreeSpin
              ? VALHALLA_MULTIPLIERS[
                  Math.min(bState.multStepIndex, VALHALLA_MULTIPLIERS.length - 1)
                ]
              : 1;

            const result = evaluateBoard(finalBoard, bet, activeMult);
            setWinningCells(result.winningCells);

            if (result.totalWin > 0) {
              addBalance(result.totalWin);
              setLastWin(result.totalWin);
              if (soundEnabled) {
                playNordicTone(520, 0.14, "sine", 0.07);
                timersRef.current.push(
                  setTimeout(() => playNordicTone(780, 0.22, "sine", 0.075), 115)
                );
              }
            } else if (!isFreeSpin) {
              setLastWin(0);
            }

            recordSpinStats(result.totalWin, game.title, game.slug);

            // Base game -> trigger Valhalla Free Spins on 3+ SCATTER
            if (!isFreeSpin && result.scatterCount >= 3) {
              setAutoPlay(false);
              const initialSticky = new Set<string>(result.wildCells);
              setInBonus(true);
              setFreeSpinsLeft(FREE_SPINS_AWARD);
              setMultStepIndex(0);
              setBonusTotalWin(result.totalWin);
              setStickyWilds(initialSticky);
              setStatusBanner(
                `VALHALLA FREE SPINS! ${FREE_SPINS_AWARD} БЕСПЛАТНЫХ ВРАЩЕНИЙ!`
              );
              setBonusOverlay({
                type: "start",
                title: "VALHALLA FREE SPINS",
                subtitle: `${FREE_SPINS_AWARD} Free Spins • Sticky Wild и растущий множитель за каждую победу`,
              });
              if (soundEnabled) {
                playNordicTone(440, 0.16, "triangle", 0.08);
                timersRef.current.push(
                  setTimeout(() => playNordicTone(659, 0.2, "triangle", 0.085), 140),
                  setTimeout(() => playNordicTone(880, 0.3, "sine", 0.09), 280)
                );
              }
              const tReady = setTimeout(() => {
                setBonusOverlay(null);
                setIsSpinning(false);
              }, 1900);
              timersRef.current.push(tReady);
              return;
            }

            // Inside Valhalla Free Spins
            if (isFreeSpin) {
              const nextSticky = new Set<string>(activeSticky);
              result.wildCells.forEach((k) => nextSticky.add(k));
              setStickyWilds(nextSticky);

              const nextBonusTotal = Number(
                (bState.bonusTotalWin + result.totalWin).toFixed(2)
              );
              setBonusTotalWin(nextBonusTotal);

              // Every winning spin advances the Valhalla Multiplier!
              let nextMultIdx = bState.multStepIndex;
              if (result.totalWin > 0) {
                nextMultIdx = Math.min(
                  VALHALLA_MULTIPLIERS.length - 1,
                  bState.multStepIndex + 1
                );
                setMultStepIndex(nextMultIdx);
              }
              const nextMultVal = VALHALLA_MULTIPLIERS[nextMultIdx];

              let extraSpins = 0;
              if (result.scatterCount >= 3) {
                extraSpins = 5;
                setFreeSpinsLeft(nextSpinsRemaining + extraSpins);
                setStatusBanner(`+5 VALHALLA FREE SPINS!`);
              } else if (result.totalWin > 0) {
                setStatusBanner(
                  `ПОБЕДА ×${activeMult}: ${formatMoney(result.totalWin)} • СЛЕДУЮЩИЙ ×${nextMultVal}`
                );
              } else {
                setStatusBanner(
                  `Sticky Wild: ${nextSticky.size} • Множитель ×${nextMultVal}`
                );
              }

              const finalSpinsLeft = nextSpinsRemaining + extraSpins;
              if (finalSpinsLeft <= 0) {
                const tEnd = setTimeout(() => {
                  setInBonus(false);
                  setStickyWilds(new Set());
                  setMultStepIndex(0);
                  setBonusOverlay({
                    type: "end",
                    title: "VALHALLA FREE SPINS ЗАВЕРШЕНЫ",
                    subtitle: "Весь выигрыш зачислен на ваш баланс",
                    winAmount: nextBonusTotal,
                    stickyCount: nextSticky.size,
                    maxMult: nextMultVal,
                  });
                  setIsSpinning(false);
                }, 900);
                timersRef.current.push(tEnd);
                return;
              }
            } else if (result.totalWin > 0) {
              setStatusBanner(`ВЫИГРЫШ: ${formatMoney(result.totalWin)}`);
            }

            setIsSpinning(false);
          }
        }, baseDelay + colIdx * stagger);
        timersRef.current.push(tStop);
      }
    },
    [
      balance,
      bet,
      deductBalance,
      addBalance,
      recordSpinStats,
      setDepositModalOpen,
      soundEnabled,
      turboMode,
      formatMoney,
      game.title,
      game.slug,
    ]
  );

  // Auto-advance during Free Spins or AutoPlay
  useEffect(() => {
    if (isSpinning || bonusOverlay) return;
    if (inBonus && freeSpinsLeft > 0) {
      const t = setTimeout(() => {
        executeSpin(true);
      }, turboMode ? 450 : 850);
      return () => clearTimeout(t);
    }
    if (!inBonus && autoPlay) {
      if (balance < bet) {
        setAutoPlay(false);
        return;
      }
      const t = setTimeout(() => {
        executeSpin(false);
      }, turboMode ? 400 : 750);
      return () => clearTimeout(t);
    }
  }, [
    isSpinning,
    bonusOverlay,
    inBonus,
    freeSpinsLeft,
    autoPlay,
    balance,
    bet,
    turboMode,
    executeSpin,
  ]);

  const handlePrimarySpin = () => {
    if (isSpinning) return;
    if (bonusOverlay?.type === "end") {
      setBonusOverlay(null);
      return;
    }
    executeSpin(inBonus && freeSpinsLeft > 0);
  };

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#040814] text-white select-none">
      {/* Dark Northern Night + Aurora Borealis Background */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse at 50% 12%, rgba(16,185,129,0.26) 0%, rgba(15,23,42,0.92) 48%, #030712 100%)",
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-50"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 18% 22%, rgba(45,212,191,0.22) 0%, transparent 42%), radial-gradient(ellipse at 82% 18%, rgba(139,92,246,0.22) 0%, transparent 40%), radial-gradient(circle at 50% 88%, rgba(217,119,6,0.16) 0%, transparent 46%)",
        }}
      />

      {/* Top Header Bar */}
      <header className="relative z-30 flex shrink-0 items-center justify-between border-b border-amber-500/25 bg-slate-950/80 px-3 py-2 backdrop-blur-md sm:px-5">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/35 bg-slate-900/90 text-amber-200 transition hover:border-amber-300 hover:bg-slate-800"
            title="Назад в лобби"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="bg-gradient-to-r from-amber-200 via-yellow-300 to-emerald-300 bg-clip-text text-sm font-black uppercase tracking-wider text-transparent sm:text-base">
              Viking Valhalla
            </h1>
            <p className="hidden text-[10px] font-semibold uppercase tracking-widest text-emerald-300/75 sm:block">
              20 линий • Северное сияние и руны
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Currency & Balance */}
          <div className="relative">
            <button
              type="button"
              disabled={isSpinning || inBonus}
              onClick={() => setCurrencyMenuOpen((o) => !o)}
              className="flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-slate-900/90 px-2.5 py-1.5 text-left transition hover:border-amber-300 disabled:opacity-60 sm:px-3"
            >
              <div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-amber-300/80">
                  Баланс
                </div>
                <div className="text-xs font-black text-white sm:text-sm">
                  {formatMoney(balance)}
                </div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-amber-300" />
            </button>

            {currencyMenuOpen && (
              <div className="absolute right-0 top-full z-50 mt-1.5 w-36 overflow-hidden rounded-xl border border-amber-500/35 bg-slate-950/95 p-1 shadow-2xl backdrop-blur-xl">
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
                        ? "bg-amber-500/20 text-amber-200"
                        : "text-slate-300 hover:bg-slate-800"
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
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/30 bg-slate-900/90 text-amber-200 transition hover:bg-slate-800"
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
            className="flex h-9 items-center gap-1 rounded-xl border border-amber-500/30 bg-slate-900/90 px-2.5 text-xs font-bold text-amber-100 transition hover:bg-slate-800"
          >
            <Info className="h-4 w-4 text-amber-300" />
            <span className="hidden sm:inline">Правила</span>
          </button>
        </div>
      </header>

      {/* Main Game Stage */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-2 py-2 sm:px-6 sm:py-3">
        <div className="flex h-full w-full max-w-4xl flex-col items-center justify-center gap-2 sm:gap-3">
          {/* Valhalla Bonus HUD / Runic Info Bar */}
          {inBonus ? (
            <div className="flex w-full items-center justify-between gap-2 rounded-2xl border border-emerald-400/60 bg-gradient-to-r from-emerald-500/20 via-amber-500/20 to-teal-500/20 px-3 py-2 shadow-[0_0_28px_rgba(52,211,153,0.28)] backdrop-blur-md">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 animate-pulse text-amber-300" />
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
                    Valhalla Free Spins
                  </div>
                  <div className="text-xs font-black text-white sm:text-sm">
                    Спины: <span className="text-amber-300">{freeSpinsLeft}</span>
                    <span className="ml-2 text-emerald-200">
                      • Sticky Wild: {stickyWilds.size}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-right">
                <div>
                  <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-200">
                    Множитель
                  </div>
                  <div className="text-base font-black text-amber-300 sm:text-lg">
                    ×{currentMultiplier}
                  </div>
                </div>
                <div className="border-l border-white/15 pl-3">
                  <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-200">
                    Бонус выигрыш
                  </div>
                  <div className="text-xs font-black text-emerald-300 sm:text-sm">
                    {formatMoney(bonusTotalWin)}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex w-full items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-slate-950/75 px-3 py-1.5 backdrop-blur-md">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                <Shield className="h-4 w-4 text-amber-400" />
                <span>ᚠ ᚢ ᚦ ᚨ ᚱ ᚲ</span>
              </div>
              <div className="text-right text-[10px] font-bold uppercase tracking-wider text-emerald-300/90 sm:text-xs">
                3+ VALHALLA SCATTER → 10 FREE SPINS + STICKY WILD
              </div>
            </div>
          )}

          {/* Bronze-Gold Runic Reel Frame (5x3) */}
          <div
            className={`relative flex w-full flex-1 flex-col justify-center overflow-hidden rounded-3xl border-2 p-2 shadow-[0_22px_65px_rgba(0,0,0,0.85)] backdrop-blur-md sm:p-3.5 ${
              inBonus
                ? "border-emerald-400/80 bg-gradient-to-b from-[#0a2328]/95 via-[#071522]/95 to-[#040914]/95 shadow-[0_0_45px_rgba(52,211,153,0.3)]"
                : "border-amber-500/60 bg-gradient-to-b from-[#171310]/92 via-[#0c1220]/95 to-[#040814]/95"
            }`}
          >
            {/* Status Banner */}
            <div className="mb-1.5 flex h-6 items-center justify-center sm:mb-2">
              {statusBanner ? (
                <div className="rounded-full border border-amber-300/45 bg-amber-400/15 px-3 py-0.5 text-center text-[11px] font-black uppercase tracking-wider text-amber-200 shadow sm:text-xs">
                  {statusBanner}
                </div>
              ) : (
                <div className="text-[11px] font-semibold tracking-wide text-amber-100/65">
                  Соберите 3+ Врат Вальхаллы для Free Spins со Sticky Wild и множителем до ×15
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
                    className="relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-amber-500/25 bg-slate-950/80 p-1 sm:p-1.5"
                  >
                    {isColSpinning ? (
                      <div className="flex h-full flex-col gap-1.5 overflow-hidden animate-pulse">
                        {[0, 1, 2].map((rowIdx) => {
                          const key = `${colIdx}-${rowIdx}`;
                          const isSticky = inBonus && stickyWilds.has(key);
                          const symId = isSticky
                            ? "WILD"
                            : spinBuffer[colIdx][(rowIdx + colIdx) % 12];
                          return (
                            <div
                              key={rowIdx}
                              className={`min-h-0 flex-1 ${
                                isSticky ? "" : "blur-[1.5px] opacity-80"
                              }`}
                            >
                              <VikingSymbolCard
                                id={symId}
                                isWinning={false}
                                isSticky={isSticky}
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
                          const isSticky = inBonus && stickyWilds.has(key);

                          return (
                            <div key={rowIdx} className="min-h-0 flex-1">
                              <VikingSymbolCard
                                id={symId}
                                isWinning={isWinCell}
                                isSticky={isSticky}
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

            {/* Bonus Start / End Overlay */}
            {bonusOverlay && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/85 p-5 text-center backdrop-blur-md">
                <div className="w-full max-w-md rounded-3xl border-2 border-amber-400/80 bg-gradient-to-b from-[#0b272c] via-[#0a1526] to-[#050914] p-6 shadow-[0_0_60px_rgba(52,211,153,0.35)]">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-300 to-amber-400 text-slate-950 shadow-lg">
                    <Sparkles className="h-8 w-8" />
                  </div>
                  <h2 className="bg-gradient-to-r from-amber-200 via-yellow-300 to-emerald-300 bg-clip-text text-2xl font-black uppercase tracking-wider text-transparent">
                    {bonusOverlay.title}
                  </h2>
                  <p className="mt-1.5 text-xs font-semibold text-emerald-100/85 sm:text-sm">
                    {bonusOverlay.subtitle}
                  </p>

                  {bonusOverlay.type === "end" && (
                    <div className="mt-4 space-y-2 rounded-2xl border border-amber-400/30 bg-slate-950/75 p-3.5">
                      <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                        Итоговый выигрыш
                      </div>
                      <div className="text-2xl font-black text-amber-300 sm:text-3xl">
                        {formatMoney(bonusOverlay.winAmount ?? 0)}
                      </div>
                      <div className="flex justify-center gap-4 text-xs font-bold text-slate-300">
                        <span>Sticky Wild: {bonusOverlay.stickyCount ?? 0}</span>
                        <span>Множитель: ×{bonusOverlay.maxMult ?? 1}</span>
                      </div>
                    </div>
                  )}

                  {bonusOverlay.type === "end" && (
                    <button
                      type="button"
                      onClick={() => setBonusOverlay(null)}
                      className="mt-5 w-full rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 py-3 text-sm font-black uppercase tracking-widest text-slate-950 shadow-lg transition hover:brightness-110"
                    >
                      Продолжить игру
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Control Dock */}
      <footer className="relative z-30 shrink-0 border-t border-amber-500/25 bg-slate-950/90 px-3 py-2.5 backdrop-blur-xl sm:px-6 sm:py-3">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-4">
          {/* Bet Selector ("Сделать ставку") */}
          <div className="flex items-center gap-1.5 rounded-2xl border border-amber-500/35 bg-slate-900/90 px-2 py-1.5">
            <button
              type="button"
              disabled={isSpinning || inBonus || betIndex <= 0}
              onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-amber-200 transition hover:bg-slate-700 disabled:opacity-40"
              aria-label="Уменьшить ставку"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="min-w-[82px] text-center sm:min-w-[96px]">
              <div className="text-[9px] font-bold uppercase tracking-wider text-amber-300/80">
                Сделать ставку
              </div>
              <div className="text-xs font-black text-white sm:text-sm">
                {formatMoney(bet)}
              </div>
            </div>
            <button
              type="button"
              disabled={isSpinning || inBonus || betIndex >= bets.length - 1}
              onClick={() => setBetIndex((i) => Math.min(bets.length - 1, i + 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-amber-200 transition hover:bg-slate-700 disabled:opacity-40"
              aria-label="Увеличить ставку"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Win Display ("Выигрыш") */}
          <div className="hidden flex-1 flex-col items-center justify-center rounded-2xl border border-amber-500/20 bg-slate-900/70 px-3 py-1.5 sm:flex">
            <span className="text-[9px] font-bold uppercase tracking-widest text-amber-300/75">
              Выигрыш
            </span>
            <span className="text-base font-black text-emerald-300">
              {formatMoney(lastWin)}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
            <button
              type="button"
              disabled={inBonus}
              onClick={() => setAutoPlay((a) => !a)}
              className={`flex h-12 items-center justify-center rounded-2xl border px-3 text-[11px] font-black uppercase tracking-wider transition disabled:opacity-40 ${
                autoPlay
                  ? "border-amber-300 bg-amber-400/20 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.35)]"
                  : "border-amber-500/30 bg-slate-900 text-amber-100 hover:bg-slate-800"
              }`}
            >
              {autoPlay ? "Стоп" : "Авто"}
            </button>

            <button
              type="button"
              disabled={isSpinning}
              onClick={handlePrimarySpin}
              className={`flex h-12 min-w-[132px] items-center justify-center gap-2 rounded-2xl px-5 text-sm font-black uppercase tracking-widest shadow-xl transition active:scale-95 disabled:opacity-60 sm:min-w-[168px] ${
                inBonus
                  ? "bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 text-slate-950 shadow-[0_0_24px_rgba(52,211,153,0.5)]"
                  : "bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.45)] hover:brightness-110"
              }`}
            >
              <Shield className={`h-4 w-4 ${isSpinning ? "animate-spin" : ""}`} />
              <span>{inBonus ? `Фриспин (${freeSpinsLeft})` : "Вращать"}</span>
            </button>

            <button
              type="button"
              onClick={() => setTurboMode((t) => !t)}
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition ${
                turboMode
                  ? "border-emerald-300 bg-emerald-400/20 text-emerald-200 shadow-[0_0_16px_rgba(52,211,153,0.35)]"
                  : "border-amber-500/30 bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
              title="Турбо режим"
            >
              <Zap className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Win Bar */}
        <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold text-amber-200/85 sm:hidden">
          <span>Выигрыш:</span>
          <span className="text-emerald-300">{formatMoney(lastWin)}</span>
        </div>
      </footer>

      {/* Rules Modal ("Правила") */}
      {showRules && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
          <div className="relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-amber-500/40 bg-gradient-to-b from-[#151822] to-[#050812] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-500/20 pb-3">
              <h2 className="text-base font-black uppercase tracking-wider text-amber-200">
                Правила — Viking Valhalla
              </h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-200">
              <div className="rounded-2xl border border-amber-500/25 bg-slate-900/75 p-3">
                <div className="font-black uppercase text-amber-300">
                  1. Игровое поле и символы
                </div>
                <p className="mt-1 text-slate-300">
                  Слот 5×3 с 20 фиксированными линиями выплат. Комбинации из 3, 4
                  или 5 символов оплачиваются слева направо.{" "}
                  <strong className="text-amber-300">Щит Одина (WILD)</strong>{" "}
                  заменяет любые обычные символы.
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3">
                <div className="font-black uppercase text-emerald-300">
                  2. Valhalla Free Spins (10 вращений)
                </div>
                <p className="mt-1 text-slate-200">
                  3 и более символа{" "}
                  <strong className="text-emerald-300">VALHALLA SCATTER</strong>{" "}
                  запускают <strong>10 бесплатных вращений</strong>:
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-300">
                  <li>
                    Все символы <strong className="text-amber-300">WILD</strong>{" "}
                    становятся <strong>Sticky Wild</strong> и остаются на барабанах
                    до конца бонусного раунда.
                  </li>
                  <li>
                    Каждая выигрышная комбинация увеличивает множитель Вальхаллы:{" "}
                    <strong>×1 → ×2 → ×3 → ×4 → ×5 → ×6 → ×8 → ×10 → ×12 → ×15</strong>.
                  </li>
                  <li>
                    3+ <strong>SCATTER</strong> во время бонуса добавляют{" "}
                    <strong>+5 Free Spins</strong>.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
