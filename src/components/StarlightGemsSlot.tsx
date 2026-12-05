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
  Star,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

const COLS = 5;
const ROWS = 3;
const FREE_SPINS_COUNT = 10;

type StarSymId =
  | "STARLIGHT_MULT"
  | "BONUS_SCATTER"
  | "GOLD_STAR"
  | "RUBY"
  | "SAPPHIRE"
  | "EMERALD"
  | "AMETHYST"
  | "AQUAMARINE"
  | "MOONSTONE";

interface StarSymbolDef {
  id: StarSymId;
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

const SYMBOLS: StarSymbolDef[] = [
  {
    id: "STARLIGHT_MULT",
    label: "Звёздный множитель (STARLIGHT WILD)",
    isWild: true,
    pay3: 6,
    pay4: 20,
    pay5: 65,
    weight: 4.5,
    bonusWeight: 7.2,
    cardBg: "from-[#FBBF24]/40 via-[#8B5CF6]/35 to-slate-950/90",
    border: "border-amber-300",
    glow: "shadow-[0_0_24px_rgba(251,191,36,0.75)]",
  },
  {
    id: "BONUS_SCATTER",
    label: "Портал Звёзд (BONUS)",
    isScatter: true,
    pay3: 2,
    pay4: 10,
    pay5: 30,
    weight: 4.6,
    bonusWeight: 2.2,
    cardBg: "from-[#06B6D4]/40 via-[#8B5CF6]/35 to-slate-950/90",
    border: "border-cyan-300",
    glow: "shadow-[0_0_24px_rgba(6,182,212,0.75)]",
  },
  {
    id: "GOLD_STAR",
    label: "Золотой звёздный камень",
    pay3: 4,
    pay4: 14,
    pay5: 48,
    weight: 6.5,
    bonusWeight: 7.5,
    cardBg: "from-amber-400/35 via-yellow-600/25 to-slate-950/90",
    border: "border-amber-400/80",
    glow: "shadow-[0_0_18px_rgba(251,191,36,0.65)]",
  },
  {
    id: "RUBY",
    label: "Рубин",
    pay3: 3,
    pay4: 10,
    pay5: 32,
    weight: 8.5,
    bonusWeight: 9,
    cardBg: "from-rose-500/35 via-red-800/30 to-slate-950/90",
    border: "border-rose-400/75",
    glow: "shadow-[0_0_16px_rgba(244,63,94,0.6)]",
  },
  {
    id: "SAPPHIRE",
    label: "Сапфир",
    pay3: 2.5,
    pay4: 8,
    pay5: 24,
    weight: 9.5,
    bonusWeight: 10,
    cardBg: "from-blue-500/35 via-indigo-800/30 to-slate-950/90",
    border: "border-blue-400/70",
    glow: "shadow-[0_0_16px_rgba(59,130,246,0.6)]",
  },
  {
    id: "EMERALD",
    label: "Изумруд",
    pay3: 2,
    pay4: 6,
    pay5: 18,
    weight: 11,
    bonusWeight: 11,
    cardBg: "from-emerald-500/30 via-teal-800/30 to-slate-950/90",
    border: "border-emerald-400/65",
    glow: "shadow-[0_0_15px_rgba(16,185,129,0.55)]",
  },
  {
    id: "AMETHYST",
    label: "Аметист",
    pay3: 1.5,
    pay4: 4.5,
    pay5: 14,
    weight: 12.5,
    bonusWeight: 12,
    cardBg: "from-violet-500/35 via-purple-900/35 to-slate-950/90",
    border: "border-violet-400/65",
    glow: "shadow-[0_0_15px_rgba(139,92,246,0.6)]",
  },
  {
    id: "AQUAMARINE",
    label: "Аквамарин",
    pay3: 1.1,
    pay4: 3,
    pay5: 9,
    weight: 14.5,
    bonusWeight: 13.5,
    cardBg: "from-cyan-500/30 via-sky-900/35 to-slate-950/90",
    border: "border-cyan-400/55",
    glow: "shadow-[0_0_14px_rgba(6,182,212,0.55)]",
  },
  {
    id: "MOONSTONE",
    label: "Лунный камень",
    pay3: 0.8,
    pay4: 2.2,
    pay5: 6.5,
    weight: 16,
    bonusWeight: 14.5,
    cardBg: "from-indigo-400/25 via-slate-800/45 to-slate-950/90",
    border: "border-indigo-300/45",
    glow: "shadow-[0_0_12px_rgba(165,180,252,0.5)]",
  },
];

const SYMBOL_MAP: Record<StarSymId, StarSymbolDef> = Object.fromEntries(
  SYMBOLS.map((s) => [s.id, s])
) as Record<StarSymId, StarSymbolDef>;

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

function pickStarMultiplier(inBonus: boolean): number {
  const r = Math.random();
  if (inBonus) {
    if (r < 0.42) return 2;
    if (r < 0.7) return 3;
    if (r < 0.88) return 5;
    if (r < 0.96) return 10;
    return 15;
  }
  if (r < 0.55) return 2;
  if (r < 0.82) return 3;
  if (r < 0.95) return 5;
  return 10;
}

function pickWeightedSymbol(
  inBonus: boolean,
  allowScatter: boolean
): StarSymId {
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
  return "MOONSTONE";
}

function generateBoard(inBonus: boolean): {
  board: StarSymId[][];
  cellMults: Record<string, number>;
} {
  const board: StarSymId[][] = [];
  const cellMults: Record<string, number> = {};

  for (let c = 0; c < COLS; c++) {
    const col: StarSymId[] = [];
    let colHasScatter = false;
    for (let r = 0; r < ROWS; r++) {
      const picked = pickWeightedSymbol(inBonus, !colHasScatter);
      if (picked === "BONUS_SCATTER") colHasScatter = true;
      col.push(picked);
      if (picked === "STARLIGHT_MULT") {
        cellMults[`${c}-${r}`] = pickStarMultiplier(inBonus);
      }
    }
    board.push(col);
  }
  return { board, cellMults };
}

function generateSpinBuffer(): StarSymId[][] {
  return Array.from({ length: COLS }, () =>
    Array.from({ length: 12 }, () => pickWeightedSymbol(false, true))
  );
}

function evaluateBoard(
  board: StarSymId[][],
  cellMults: Record<string, number>,
  bet: number,
  inBonus: boolean,
  accumulatedBonusMult: number
) {
  const winningCells = new Set<string>();
  let rawLineWin = 0;

  PAYLINES.forEach((line) => {
    const syms = line.map((row, col) => board[col][row]);

    let target: Exclude<StarSymId, "BONUS_SCATTER"> | null = null;
    for (const s of syms) {
      if (s === "BONUS_SCATTER") break;
      if (s !== "STARLIGHT_MULT") {
        target = s;
        break;
      }
    }

    let matchCount = 0;
    if (target === null) {
      for (const s of syms) {
        if (s === "STARLIGHT_MULT") matchCount++;
        else break;
      }
      target = "STARLIGHT_MULT";
    } else {
      for (const s of syms) {
        if (s === target || s === "STARLIGHT_MULT") matchCount++;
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
        rawLineWin += (bet / 10) * mult;
        for (let c = 0; c < matchCount; c++) {
          winningCells.add(`${c}-${line[c]}`);
        }
      }
    }
  });

  // Collect all landed STARLIGHT_MULT orbs and BONUS_SCATTER symbols
  let scatterCount = 0;
  const scatterCells: string[] = [];
  let landedMultSum = 0;
  const multCells: string[] = [];

  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const id = board[c][r];
      const key = `${c}-${r}`;
      if (id === "BONUS_SCATTER") {
        scatterCount++;
        scatterCells.push(key);
      } else if (id === "STARLIGHT_MULT") {
        landedMultSum += cellMults[key] ?? 2;
        multCells.push(key);
      }
    }
  }

  let scatterWin = 0;
  if (scatterCount >= 3) {
    const def = SYMBOL_MAP.BONUS_SCATTER;
    const scMult =
      scatterCount === 3 ? def.pay3 : scatterCount === 4 ? def.pay4 : def.pay5;
    scatterWin = bet * scMult;
    scatterCells.forEach((k) => winningCells.add(k));
  }

  const nextTotalBonusMult = inBonus
    ? accumulatedBonusMult + landedMultSum
    : 0;

  let appliedMult = 1;
  if (rawLineWin > 0) {
    if (inBonus) {
      appliedMult = Math.max(1, nextTotalBonusMult);
    } else if (landedMultSum > 0) {
      appliedMult = landedMultSum;
    }
    if (appliedMult > 1) {
      multCells.forEach((k) => winningCells.add(k));
    }
  }

  const totalWin = Number((rawLineWin * appliedMult + scatterWin).toFixed(2));

  return {
    totalWin,
    rawLineWin: Number(rawLineWin.toFixed(2)),
    scatterWin: Number(scatterWin.toFixed(2)),
    winningCells,
    scatterCount,
    landedMultSum,
    appliedMult,
    nextTotalBonusMult,
  };
}

let sharedAudioCtx: AudioContext | null = null;
function playStarTone(
  freq: number,
  duration = 0.1,
  type: OscillatorType = "sine",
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

function GemSvg({
  shape,
  light,
  mid,
  dark,
  stroke,
  glow,
}: {
  shape: "octagon" | "diamond" | "hex" | "teardrop" | "star";
  light: string;
  mid: string;
  dark: string;
  stroke: string;
  glow: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-[80%] w-[80%]"
      style={{ filter: `drop-shadow(0 0 10px ${glow})` }}
    >
      {shape === "star" && (
        <>
          <polygon
            points="32,6 39,23 58,25 43,37 48,56 32,46 16,56 21,37 6,25 25,23"
            fill={mid}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon
            points="32,14 36,26 48,27 39,35 42,46 32,40 22,46 25,35 16,27 28,26"
            fill={light}
            opacity="0.7"
          />
        </>
      )}

      {shape === "octagon" && (
        <>
          <polygon
            points="20,10 44,10 54,20 54,44 44,54 20,54 10,44 10,20"
            fill={mid}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon
            points="24,18 40,18 46,24 46,40 40,46 24,46 18,40 18,24"
            fill={light}
            opacity="0.65"
          />
          <polygon points="44,10 54,20 54,44 44,54 40,46 46,40 46,24 40,18" fill={dark} opacity="0.55" />
        </>
      )}

      {shape === "diamond" && (
        <>
          <polygon
            points="32,8 54,32 32,56 10,32"
            fill={mid}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon points="32,8 44,32 32,32 20,32" fill={light} opacity="0.75" />
          <polygon points="32,32 54,32 32,56" fill={dark} opacity="0.6" />
        </>
      )}

      {shape === "hex" && (
        <>
          <polygon
            points="32,8 52,20 52,44 32,56 12,44 12,20"
            fill={mid}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon points="32,16 44,24 44,40 32,48 20,40 20,24" fill={light} opacity="0.65" />
          <polygon points="32,32 52,20 52,44 32,56" fill={dark} opacity="0.45" />
        </>
      )}

      {shape === "teardrop" && (
        <>
          <path
            d="M32 8 C46 24, 52 34, 52 42 C52 52, 43 56, 32 56 C21 56, 12 52, 12 42 C12 34, 18 24, 32 8 Z"
            fill={mid}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <ellipse cx="26" cy="34" rx="5" ry="9" fill={light} opacity="0.7" transform="rotate(-14 26 34)" />
          <path d="M32 8 C46 24, 52 34, 52 42 C52 52, 43 56, 32 56 Z" fill={dark} opacity="0.35" />
        </>
      )}
    </svg>
  );
}

const StarSymbolCard = React.memo(function StarSymbolCard({
  id,
  mult,
  isWinning,
}: {
  id: StarSymId;
  mult?: number;
  isWinning: boolean;
}) {
  const def = SYMBOL_MAP[id];

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center rounded-xl border bg-gradient-to-b p-1 transition-all duration-300 ${
        def.cardBg
      } ${def.border} ${
        isWinning
          ? `z-10 scale-[1.06] ring-2 ring-amber-300 ${def.glow} brightness-125`
          : "opacity-95"
      }`}
    >
      {id === "STARLIGHT_MULT" && (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="h-[74%] w-[74%] drop-shadow-[0_0_14px_rgba(251,191,36,0.9)]"
          >
            <polygon
              points="32,4 39,22 58,24 44,37 48,56 32,46 16,56 20,37 6,24 25,22"
              fill="#FBBF24"
              stroke="#FEF9C3"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="33" r="12" fill="#8B5CF6" stroke="#FDE68A" strokeWidth="2" />
            <text
              x="32"
              y="38"
              textAnchor="middle"
              fill="#FEF9C3"
              fontSize="13"
              fontWeight="900"
            >
              ×{mult ?? 2}
            </text>
          </svg>
          <span className="-mt-1 rounded bg-gradient-to-r from-[#FBBF24] via-yellow-200 to-[#06B6D4] px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-slate-950 shadow">
            STARLIGHT
          </span>
        </div>
      )}

      {id === "BONUS_SCATTER" && (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="h-[72%] w-[72%] drop-shadow-[0_0_14px_rgba(6,182,212,0.9)]"
          >
            <circle cx="32" cy="32" r="22" fill="#4C1D95" stroke="#22D3EE" strokeWidth="3" />
            <circle cx="32" cy="32" r="15" fill="#06B6D4" opacity="0.45" stroke="#FBBF24" strokeWidth="2" strokeDasharray="5 3" />
            <path d="M32 14 L36 28 L50 32 L36 36 L32 50 L28 36 L14 32 L28 28 Z" fill="#FEF08A" />
          </svg>
          <span className="-mt-1 rounded bg-gradient-to-r from-[#06B6D4] via-violet-300 to-[#FBBF24] px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-slate-950 shadow">
            BONUS
          </span>
        </div>
      )}

      {id === "GOLD_STAR" && (
        <GemSvg
          shape="star"
          light="#FEF9C3"
          mid="#FBBF24"
          dark="#B45309"
          stroke="#FEF08A"
          glow="rgba(251,191,36,0.85)"
        />
      )}

      {id === "RUBY" && (
        <GemSvg
          shape="octagon"
          light="#FDA4AF"
          mid="#E11D48"
          dark="#881337"
          stroke="#FECDD3"
          glow="rgba(244,63,94,0.8)"
        />
      )}

      {id === "SAPPHIRE" && (
        <GemSvg
          shape="diamond"
          light="#93C5FD"
          mid="#2563EB"
          dark="#1E3A8A"
          stroke="#BFDBFE"
          glow="rgba(59,130,246,0.8)"
        />
      )}

      {id === "EMERALD" && (
        <GemSvg
          shape="hex"
          light="#6EE7B7"
          mid="#10B981"
          dark="#064E3B"
          stroke="#A7F3D0"
          glow="rgba(16,185,129,0.75)"
        />
      )}

      {id === "AMETHYST" && (
        <GemSvg
          shape="teardrop"
          light="#DDD6FE"
          mid="#8B5CF6"
          dark="#4C1D95"
          stroke="#EDE9FE"
          glow="rgba(139,92,246,0.85)"
        />
      )}

      {id === "AQUAMARINE" && (
        <GemSvg
          shape="diamond"
          light="#CFFAFE"
          mid="#06B6D4"
          dark="#164E63"
          stroke="#A5F3FC"
          glow="rgba(6,182,212,0.85)"
        />
      )}

      {id === "MOONSTONE" && (
        <GemSvg
          shape="hex"
          light="#F8FAFC"
          mid="#818CF8"
          dark="#312E81"
          stroke="#E0E7FF"
          glow="rgba(165,180,252,0.75)"
        />
      )}
    </div>
  );
});

export default function StarlightGemsSlot({ game }: { game: GameItem }) {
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

  const initialGen = useMemo(() => generateBoard(false), []);
  const [grid, setGrid] = useState<StarSymId[][]>(initialGen.board);
  const [cellMults, setCellMults] = useState<Record<string, number>>(
    initialGen.cellMults
  );
  const [spinBuffer, setSpinBuffer] = useState<StarSymId[][]>(() =>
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

  // Starlight Free Spins ("Бесплатные вращения") state
  const [inBonus, setInBonus] = useState(false);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState(0);
  const [totalBonusMult, setTotalBonusMult] = useState(0);
  const [bonusTotalWin, setBonusTotalWin] = useState(0);
  const [bonusOverlay, setBonusOverlay] = useState<{
    type: "start" | "end";
    title: string;
    subtitle: string;
    winAmount?: number;
    finalMult?: number;
  } | null>(null);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const bonusRef = useRef({
    inBonus: false,
    freeSpinsLeft: 0,
    totalBonusMult: 0,
    bonusTotalWin: 0,
  });

  useEffect(() => {
    bonusRef.current = {
      inBonus,
      freeSpinsLeft,
      totalBonusMult,
      bonusTotalWin,
    };
  }, [inBonus, freeSpinsLeft, totalBonusMult, bonusTotalWin]);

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

  const executeSpin = useCallback(
    (isFreeSpin: boolean) => {
      const bState = bonusRef.current;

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

      const { board: finalBoard, cellMults: finalMults } =
        generateBoard(isFreeSpin);
      setSpinBuffer(generateSpinBuffer());
      setSpinningCols([true, true, true, true, true]);
      setBouncingCols([false, false, false, false, false]);

      if (soundEnabled) {
        playStarTone(isFreeSpin ? 520 : 300, 0.09, "sine", 0.05);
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
            const hasScatter = finalBoard[colIdx].includes("BONUS_SCATTER");
            const hasMult = finalBoard[colIdx].includes("STARLIGHT_MULT");
            playStarTone(
              hasScatter ? 860 : hasMult ? 700 : 260 + colIdx * 30,
              hasScatter || hasMult ? 0.14 : 0.06,
              "sine",
              hasScatter ? 0.075 : 0.045
            );
          }

          if (colIdx === COLS - 1) {
            setCellMults(finalMults);

            const result = evaluateBoard(
              finalBoard,
              finalMults,
              bet,
              isFreeSpin,
              bState.totalBonusMult
            );
            setWinningCells(result.winningCells);

            if (result.totalWin > 0) {
              addBalance(result.totalWin);
              setLastWin(result.totalWin);
              if (soundEnabled) {
                playStarTone(660, 0.14, "sine", 0.07);
                timersRef.current.push(
                  setTimeout(() => playStarTone(990, 0.22, "sine", 0.075), 110)
                );
              }
            } else if (!isFreeSpin) {
              setLastWin(0);
            }

            recordSpinStats(result.totalWin, game.title, game.slug);

            // Base game -> trigger Starlight Free Spins
            if (!isFreeSpin && result.scatterCount >= 3) {
              setAutoPlay(false);
              setInBonus(true);
              setFreeSpinsLeft(FREE_SPINS_COUNT);
              setTotalBonusMult(result.landedMultSum);
              setBonusTotalWin(result.totalWin);
              setStatusBanner(
                `БЕСПЛАТНЫЕ ВРАЩЕНИЯ! ${FREE_SPINS_COUNT} STARLIGHT FREE SPINS!`
              );
              setBonusOverlay({
                type: "start",
                title: "БЕСПЛАТНЫЕ ВРАЩЕНИЯ",
                subtitle: `${FREE_SPINS_COUNT} Starlight Free Spins • Все звёздные множители суммируются!`,
              });
              if (soundEnabled) {
                playStarTone(587, 0.14, "sine", 0.08);
                timersRef.current.push(
                  setTimeout(() => playStarTone(880, 0.2, "sine", 0.085), 140),
                  setTimeout(() => playStarTone(1174, 0.3, "sine", 0.09), 280)
                );
              }
              const tReady = setTimeout(() => {
                setBonusOverlay(null);
                setIsSpinning(false);
              }, 1900);
              timersRef.current.push(tReady);
              return;
            }

            if (isFreeSpin) {
              setTotalBonusMult(result.nextTotalBonusMult);
              const nextBonusTotal = Number(
                (bState.bonusTotalWin + result.totalWin).toFixed(2)
              );
              setBonusTotalWin(nextBonusTotal);

              let extraSpins = 0;
              if (result.scatterCount >= 3) {
                extraSpins = 5;
                setFreeSpinsLeft(nextSpinsRemaining + extraSpins);
                setStatusBanner(`+5 БЕСПЛАТНЫХ ВРАЩЕНИЙ!`);
              } else if (result.totalWin > 0) {
                setStatusBanner(
                  result.appliedMult > 1
                    ? `ЗВЁЗДНЫЙ ВЫИГРЫШ ×${result.appliedMult}: ${formatMoney(result.totalWin)}`
                    : `ВЫИГРЫШ: ${formatMoney(result.totalWin)}`
                );
              } else if (result.landedMultSum > 0) {
                setStatusBanner(
                  `+×${result.landedMultSum} К ОБЩЕМУ МНОЖИТЕЛЮ (×${result.nextTotalBonusMult})`
                );
              } else {
                setStatusBanner(
                  `Общий множитель: ×${Math.max(1, result.nextTotalBonusMult)}`
                );
              }

              const finalSpinsLeft = nextSpinsRemaining + extraSpins;
              if (finalSpinsLeft <= 0) {
                const tEnd = setTimeout(() => {
                  setInBonus(false);
                  setTotalBonusMult(0);
                  setBonusOverlay({
                    type: "end",
                    title: "БЕСПЛАТНЫЕ ВРАЩЕНИЯ ЗАВЕРШЕНЫ",
                    subtitle: "Весь выигрыш зачислен на ваш баланс",
                    winAmount: nextBonusTotal,
                    finalMult: Math.max(1, result.nextTotalBonusMult),
                  });
                  setIsSpinning(false);
                }, 900);
                timersRef.current.push(tEnd);
                return;
              }
            } else if (result.totalWin > 0) {
              setStatusBanner(
                result.appliedMult > 1
                  ? `ВЫИГРЫШ ×${result.appliedMult}: ${formatMoney(result.totalWin)}`
                  : `ВЫИГРЫШ: ${formatMoney(result.totalWin)}`
              );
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
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#060414] text-white select-none">
      {/* Deep Cosmic Night + Purple-Cyan-Gold Starlight Background */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse at 50% 18%, rgba(139,92,246,0.34) 0%, rgba(15,12,41,0.92) 48%, #04030d 100%)",
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-55"
        style={{
          backgroundImage:
            "radial-gradient(circle at 16% 24%, rgba(6,182,212,0.26) 0%, transparent 38%), radial-gradient(circle at 84% 26%, rgba(251,191,36,0.2) 0%, transparent 36%), radial-gradient(circle at 50% 88%, rgba(139,92,246,0.24) 0%, transparent 45%)",
        }}
      />

      {/* Top Header Bar */}
      <header className="relative z-30 flex shrink-0 items-center justify-between border-b border-violet-400/25 bg-[#09061d]/85 px-3 py-2 backdrop-blur-md sm:px-5">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/35 bg-slate-900/90 text-violet-200 transition hover:border-cyan-300 hover:bg-slate-800"
            title="Назад в лобби"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="bg-gradient-to-r from-[#8B5CF6] via-[#06B6D4] to-[#FBBF24] bg-clip-text text-sm font-black uppercase tracking-wider text-transparent sm:text-base">
              Starlight Gems
            </h1>
            <p className="hidden text-[10px] font-semibold uppercase tracking-widest text-cyan-200/75 sm:block">
              20 линий • Звёздные множители ×2 – ×15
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
              className="flex items-center gap-1.5 rounded-xl border border-violet-400/35 bg-slate-900/90 px-2.5 py-1.5 text-left transition hover:border-cyan-300 disabled:opacity-60 sm:px-3"
            >
              <div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-cyan-300/85">
                  Баланс
                </div>
                <div className="text-xs font-black text-white sm:text-sm">
                  {formatMoney(balance)}
                </div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-violet-300" />
            </button>

            {currencyMenuOpen && (
              <div className="absolute right-0 top-full z-50 mt-1.5 w-36 overflow-hidden rounded-xl border border-violet-400/35 bg-[#0a0720]/95 p-1 shadow-2xl backdrop-blur-xl">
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
                        ? "bg-violet-500/25 text-cyan-200"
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
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/30 bg-slate-900/90 text-violet-200 transition hover:bg-slate-800"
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
            className="flex h-9 items-center gap-1 rounded-xl border border-violet-400/30 bg-slate-900/90 px-2.5 text-xs font-bold text-violet-100 transition hover:bg-slate-800"
          >
            <Info className="h-4 w-4 text-cyan-300" />
            <span className="hidden sm:inline">Правила</span>
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-2 py-2 sm:px-6 sm:py-3">
        <div className="flex h-full w-full max-w-4xl flex-col items-center justify-center gap-2 sm:gap-3">
          {/* Starlight Free Spins / Cosmic Multiplier Strip */}
          {inBonus ? (
            <div className="flex w-full items-center justify-between gap-2 rounded-2xl border border-amber-300/65 bg-gradient-to-r from-[#8B5CF6]/30 via-[#06B6D4]/25 to-[#FBBF24]/25 px-3 py-2 shadow-[0_0_28px_rgba(139,92,246,0.4)] backdrop-blur-md">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 animate-pulse text-amber-300" />
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                    Бесплатные вращения
                  </div>
                  <div className="text-xs font-black text-white sm:text-sm">
                    Осталось:{" "}
                    <span className="text-amber-300">{freeSpinsLeft}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-right">
                <div>
                  <div className="text-[9px] font-bold uppercase tracking-wider text-cyan-200">
                    Общий множитель
                  </div>
                  <div className="text-base font-black text-amber-300 sm:text-lg">
                    ×{Math.max(1, totalBonusMult)}
                  </div>
                </div>
                <div className="border-l border-white/15 pl-3">
                  <div className="text-[9px] font-bold uppercase tracking-wider text-cyan-200">
                    Бонус выигрыш
                  </div>
                  <div className="text-xs font-black text-cyan-200 sm:text-sm">
                    {formatMoney(bonusTotalWin)}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex w-full items-center justify-between gap-2 rounded-2xl border border-violet-400/30 bg-[#0b0724]/80 px-3 py-1.5 backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                <Star className="h-4 w-4 fill-amber-300 text-amber-300" />
                <span>STARLIGHT ×2 / ×3 / ×5 / ×10</span>
              </div>
              <div className="text-right text-[10px] font-bold uppercase tracking-wider text-cyan-200/90 sm:text-xs">
                3+ BONUS → 10 БЕСПЛАТНЫХ ВРАЩЕНИЙ
              </div>
            </div>
          )}

          {/* Cosmic Reel Frame (5x3) */}
          <div
            className={`relative flex w-full flex-1 flex-col justify-center overflow-hidden rounded-3xl border-2 p-2 shadow-[0_22px_65px_rgba(0,0,0,0.88)] backdrop-blur-md sm:p-3.5 ${
              inBonus
                ? "border-amber-300/80 bg-gradient-to-b from-[#1a1040]/95 via-[#0e0929]/95 to-[#060414]/95 shadow-[0_0_50px_rgba(139,92,246,0.45)]"
                : "border-violet-400/50 bg-gradient-to-b from-[#130c30]/92 via-[#0b0720]/95 to-[#050312]/95"
            }`}
          >
            {/* Status Notification */}
            <div className="mb-1.5 flex h-6 items-center justify-center sm:mb-2">
              {statusBanner ? (
                <div className="rounded-full border border-amber-300/50 bg-violet-500/25 px-3 py-0.5 text-center text-[11px] font-black uppercase tracking-wider text-amber-200 shadow sm:text-xs">
                  {statusBanner}
                </div>
              ) : (
                <div className="text-[11px] font-semibold tracking-wide text-violet-200/70">
                  Ловите звёздные множители STARLIGHT и 3+ BONUS для бесплатных вращений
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
                    className="relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-violet-400/25 bg-[#070418]/85 p-1 sm:p-1.5"
                  >
                    {isColSpinning ? (
                      <div className="flex h-full flex-col gap-1.5 overflow-hidden animate-pulse">
                        {[0, 1, 2].map((rowIdx) => (
                          <div
                            key={rowIdx}
                            className="min-h-0 flex-1 blur-[1.5px] opacity-80"
                          >
                            <StarSymbolCard
                              id={spinBuffer[colIdx][(rowIdx + colIdx) % 12]}
                              isWinning={false}
                            />
                          </div>
                        ))}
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

                          return (
                            <div key={rowIdx} className="min-h-0 flex-1">
                              <StarSymbolCard
                                id={symId}
                                mult={cellMults[key]}
                                isWinning={isWinCell}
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
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#050312]/88 p-5 text-center backdrop-blur-md">
                <div className="w-full max-w-md rounded-3xl border-2 border-amber-300/80 bg-gradient-to-b from-[#1e114a] via-[#10092d] to-[#060414] p-6 shadow-[0_0_60px_rgba(139,92,246,0.55)]">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FBBF24] via-[#06B6D4] to-[#8B5CF6] text-slate-950 shadow-lg">
                    <Star className="h-8 w-8 fill-slate-950" />
                  </div>
                  <h2 className="bg-gradient-to-r from-[#FBBF24] via-cyan-200 to-violet-300 bg-clip-text text-2xl font-black uppercase tracking-wider text-transparent">
                    {bonusOverlay.title}
                  </h2>
                  <p className="mt-1.5 text-xs font-semibold text-violet-100/85 sm:text-sm">
                    {bonusOverlay.subtitle}
                  </p>

                  {bonusOverlay.type === "end" && (
                    <div className="mt-4 space-y-2 rounded-2xl border border-violet-400/35 bg-slate-950/75 p-3.5">
                      <div className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
                        Итоговый выигрыш
                      </div>
                      <div className="text-2xl font-black text-amber-300 sm:text-3xl">
                        {formatMoney(bonusOverlay.winAmount ?? 0)}
                      </div>
                      <div className="text-xs font-bold text-violet-200">
                        Итоговый звёздный множитель: ×{bonusOverlay.finalMult ?? 1}
                      </div>
                    </div>
                  )}

                  {bonusOverlay.type === "end" && (
                    <button
                      type="button"
                      onClick={() => setBonusOverlay(null)}
                      className="mt-5 w-full rounded-2xl bg-gradient-to-r from-[#8B5CF6] via-[#06B6D4] to-[#FBBF24] py-3 text-sm font-black uppercase tracking-widest text-slate-950 shadow-lg transition hover:brightness-110"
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
      <footer className="relative z-30 shrink-0 border-t border-violet-400/25 bg-[#08051a]/95 px-3 py-2.5 backdrop-blur-xl sm:px-6 sm:py-3">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-4">
          {/* Bet Selector ("Сделать ставку") */}
          <div className="flex items-center gap-1.5 rounded-2xl border border-violet-400/35 bg-slate-900/90 px-2 py-1.5">
            <button
              type="button"
              disabled={isSpinning || inBonus || betIndex <= 0}
              onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-violet-200 transition hover:bg-slate-700 disabled:opacity-40"
              aria-label="Уменьшить ставку"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="min-w-[82px] text-center sm:min-w-[96px]">
              <div className="text-[9px] font-bold uppercase tracking-wider text-cyan-300/85">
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
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-violet-200 transition hover:bg-slate-700 disabled:opacity-40"
              aria-label="Увеличить ставку"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Win Display ("Выигрыш") */}
          <div className="hidden flex-1 flex-col items-center justify-center rounded-2xl border border-violet-400/25 bg-slate-900/75 px-3 py-1.5 sm:flex">
            <span className="text-[9px] font-bold uppercase tracking-widest text-cyan-300/80">
              Выигрыш
            </span>
            <span className="text-base font-black text-amber-300">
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
                  ? "border-amber-300 bg-violet-500/30 text-amber-200 shadow-[0_0_16px_rgba(139,92,246,0.45)]"
                  : "border-violet-400/30 bg-slate-900 text-violet-100 hover:bg-slate-800"
              }`}
            >
              {autoPlay ? "Стоп" : "Авто"}
            </button>

            <button
              type="button"
              disabled={isSpinning}
              onClick={handlePrimarySpin}
              className={`flex h-12 min-w-[132px] items-center justify-center gap-2 rounded-2xl px-5 text-sm font-black uppercase tracking-widest text-slate-950 shadow-xl transition active:scale-95 disabled:opacity-60 sm:min-w-[168px] ${
                inBonus
                  ? "bg-gradient-to-r from-[#FBBF24] via-yellow-300 to-[#06B6D4] shadow-[0_0_24px_rgba(251,191,36,0.55)]"
                  : "bg-gradient-to-r from-[#8B5CF6] via-[#06B6D4] to-[#FBBF24] shadow-[0_0_24px_rgba(139,92,246,0.5)] hover:brightness-110"
              }`}
            >
              <Star className={`h-4 w-4 fill-slate-950 ${isSpinning ? "animate-spin" : ""}`} />
              <span>{inBonus ? `Фриспин (${freeSpinsLeft})` : "Вращать"}</span>
            </button>

            <button
              type="button"
              onClick={() => setTurboMode((t) => !t)}
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition ${
                turboMode
                  ? "border-cyan-300 bg-cyan-400/20 text-cyan-200 shadow-[0_0_16px_rgba(6,182,212,0.4)]"
                  : "border-violet-400/30 bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
              title="Турбо режим"
            >
              <Zap className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Win Bar */}
        <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold text-violet-200/85 sm:hidden">
          <span>Выигрыш:</span>
          <span className="text-amber-300">{formatMoney(lastWin)}</span>
        </div>
      </footer>

      {/* Rules Modal ("Правила") */}
      {showRules && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-violet-400/45 bg-gradient-to-b from-[#170e3b] to-[#060414] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-violet-400/25 pb-3">
              <h2 className="text-base font-black uppercase tracking-wider text-cyan-200">
                Правила — Starlight Gems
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
              <div className="rounded-2xl border border-violet-400/30 bg-slate-900/75 p-3">
                <div className="font-black uppercase text-cyan-300">
                  1. Игровое поле и самоцветы
                </div>
                <p className="mt-1 text-slate-300">
                  Космический слот 5×3 с 20 линиями выплат. Совпадение 3, 4 или 5
                  драгоценных камней (рубин, сапфир, изумруд, аметист, аквамарин,
                  золотой звёздный камень) слева направо приносит выигрыш.
                </p>
              </div>

              <div className="rounded-2xl border border-amber-300/35 bg-amber-500/10 p-3">
                <div className="font-black uppercase text-amber-300">
                  2. Звёздные множители STARLIGHT (×2 – ×15)
                </div>
                <p className="mt-1 text-slate-200">
                  Символ <strong className="text-amber-300">STARLIGHT</strong>{" "}
                  работает как WILD и несёт множитель{" "}
                  <strong>×2, ×3, ×5, ×10 или ×15</strong>. При выигрышном спине
                  все звёздные множители на экране суммируются и умножают
                  выигрыш.
                </p>
              </div>

              <div className="rounded-2xl border border-cyan-400/35 bg-cyan-500/10 p-3">
                <div className="font-black uppercase text-cyan-300">
                  3. Бесплатные вращения (Starlight Free Spins)
                </div>
                <p className="mt-1 text-slate-200">
                  3 и более символа <strong className="text-cyan-300">BONUS</strong>{" "}
                  запускают <strong>10 бесплатных вращений</strong>. Во время
                  бонуса каждый выпавший звёздный множитель добавляется к{" "}
                  <strong>общему накопительному множителю</strong> раунда и
                  применяется к каждому последующему выигрышу. 3+ BONUS во время
                  фриспинов добавляют ещё <strong>+5 вращений</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
