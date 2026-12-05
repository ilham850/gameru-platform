"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Gem,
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
const BASE_RUSH_TARGET = 20;
const BONUS_FREE_SPINS = 10;

type DiamondSymId =
  | "WILD"
  | "BONUS"
  | "DIAMOND_PRO"
  | "DIAMOND_PINK"
  | "DIAMOND_GREEN"
  | "DIAMOND_CYAN"
  | "DIAMOND_BLUE"
  | "CHEST"
  | "LANTERN"
  | "INGOT";

interface DiamondSymbolDef {
  id: DiamondSymId;
  label: string;
  isWild?: boolean;
  isBonus?: boolean;
  isDiamond?: boolean;
  pay3: number;
  pay4: number;
  pay5: number;
  diamondBonusValue: number; // Multiplier of bet awarded per diamond in bonus
  weight: number;
  bonusWeight: number;
  cardBg: string;
  border: string;
  glow: string;
}

const SYMBOLS: DiamondSymbolDef[] = [
  {
    id: "WILD",
    label: "Кристалл WILD",
    isWild: true,
    pay3: 5,
    pay4: 18,
    pay5: 60,
    diamondBonusValue: 0,
    weight: 4.5,
    bonusWeight: 5.5,
    cardBg: "from-amber-400/35 via-cyan-500/30 to-indigo-950/85",
    border: "border-amber-300",
    glow: "shadow-[0_0_20px_rgba(250,204,21,0.55)]",
  },
  {
    id: "BONUS",
    label: "Вагонетка BONUS",
    isBonus: true,
    pay3: 2,
    pay4: 8,
    pay5: 25,
    diamondBonusValue: 0,
    weight: 4.6,
    bonusWeight: 2.2,
    cardBg: "from-yellow-400/35 via-amber-600/30 to-slate-950/90",
    border: "border-yellow-300",
    glow: "shadow-[0_0_22px_rgba(253,224,71,0.65)]",
  },
  {
    id: "DIAMOND_PRO",
    label: "Золотой PRO Алмаз",
    isDiamond: true,
    pay3: 4,
    pay4: 14,
    pay5: 45,
    diamondBonusValue: 0.6,
    weight: 5.5,
    bonusWeight: 7.5,
    cardBg: "from-amber-400/35 via-yellow-600/25 to-slate-950/85",
    border: "border-amber-400/85",
    glow: "shadow-[0_0_18px_rgba(245,158,11,0.55)]",
  },
  {
    id: "DIAMOND_PINK",
    label: "Розовый Алмаз",
    isDiamond: true,
    pay3: 3,
    pay4: 10,
    pay5: 32,
    diamondBonusValue: 0.4,
    weight: 7.5,
    bonusWeight: 9,
    cardBg: "from-fuchsia-500/30 via-pink-700/25 to-slate-950/85",
    border: "border-fuchsia-400/75",
    glow: "shadow-[0_0_16px_rgba(232,121,249,0.5)]",
  },
  {
    id: "DIAMOND_GREEN",
    label: "Изумрудный Алмаз",
    isDiamond: true,
    pay3: 2.5,
    pay4: 8,
    pay5: 24,
    diamondBonusValue: 0.3,
    weight: 8.5,
    bonusWeight: 9.5,
    cardBg: "from-emerald-400/30 via-teal-700/25 to-slate-950/85",
    border: "border-emerald-400/70",
    glow: "shadow-[0_0_16px_rgba(52,211,153,0.45)]",
  },
  {
    id: "DIAMOND_CYAN",
    label: "Бирюзовый Алмаз",
    isDiamond: true,
    pay3: 2,
    pay4: 6,
    pay5: 18,
    diamondBonusValue: 0.25,
    weight: 10,
    bonusWeight: 10.5,
    cardBg: "from-cyan-400/30 via-sky-700/25 to-slate-950/85",
    border: "border-cyan-300/70",
    glow: "shadow-[0_0_16px_rgba(34,211,238,0.45)]",
  },
  {
    id: "DIAMOND_BLUE",
    label: "Синий Алмаз",
    isDiamond: true,
    pay3: 1.5,
    pay4: 4.5,
    pay5: 14,
    diamondBonusValue: 0.2,
    weight: 11.5,
    bonusWeight: 11.5,
    cardBg: "from-blue-500/30 via-indigo-800/30 to-slate-950/85",
    border: "border-blue-400/65",
    glow: "shadow-[0_0_14px_rgba(96,165,250,0.45)]",
  },
  {
    id: "CHEST",
    label: "Сундук сокровищ",
    pay3: 1.2,
    pay4: 3.5,
    pay5: 11,
    diamondBonusValue: 0,
    weight: 13,
    bonusWeight: 11,
    cardBg: "from-amber-700/30 via-stone-900/50 to-slate-950/85",
    border: "border-amber-500/50",
    glow: "shadow-[0_0_12px_rgba(217,119,6,0.35)]",
  },
  {
    id: "LANTERN",
    label: "Шахтёрский фонарь",
    pay3: 0.9,
    pay4: 2.5,
    pay5: 8,
    diamondBonusValue: 0,
    weight: 15,
    bonusWeight: 12,
    cardBg: "from-orange-500/25 via-slate-900/55 to-slate-950/85",
    border: "border-orange-400/45",
    glow: "shadow-[0_0_12px_rgba(251,146,60,0.35)]",
  },
  {
    id: "INGOT",
    label: "Золотой слиток",
    pay3: 0.7,
    pay4: 2,
    pay5: 6,
    diamondBonusValue: 0,
    weight: 16,
    bonusWeight: 12,
    cardBg: "from-yellow-600/25 via-slate-900/55 to-slate-950/85",
    border: "border-yellow-500/40",
    glow: "shadow-[0_0_12px_rgba(234,179,8,0.3)]",
  },
];

const SYMBOL_MAP: Record<DiamondSymId, DiamondSymbolDef> = Object.fromEntries(
  SYMBOLS.map((s) => [s.id, s])
) as Record<DiamondSymId, DiamondSymbolDef>;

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

// Progressive multiplier steps for Diamond Rush Bonus
const MULTIPLIER_LADDER = [
  { diamonds: 0, mult: 1 },
  { diamonds: 3, mult: 2 },
  { diamonds: 6, mult: 3 },
  { diamonds: 10, mult: 5 },
  { diamonds: 14, mult: 8 },
  { diamonds: 19, mult: 10 },
  { diamonds: 25, mult: 15 },
  { diamonds: 32, mult: 25 },
];

function getBonusMultiplier(collectedDiamonds: number): number {
  let mult = 1;
  for (const step of MULTIPLIER_LADDER) {
    if (collectedDiamonds >= step.diamonds) {
      mult = step.mult;
    }
  }
  return mult;
}

function getNextMultiplierStep(collectedDiamonds: number) {
  return MULTIPLIER_LADDER.find((s) => s.diamonds > collectedDiamonds) ?? null;
}

function pickWeightedSymbol(inBonus: boolean, allowBonus: boolean): DiamondSymId {
  const pool = SYMBOLS.filter((s) => (allowBonus ? true : !s.isBonus));
  const total = pool.reduce(
    (sum, s) => sum + (inBonus ? s.bonusWeight : s.weight),
    0
  );
  let r = Math.random() * total;
  for (const s of pool) {
    r -= inBonus ? s.bonusWeight : s.weight;
    if (r <= 0) return s.id;
  }
  return "DIAMOND_BLUE";
}

function generateBoard(
  inBonus: boolean,
  lockedProCells: Record<string, number>
): DiamondSymId[][] {
  const board: DiamondSymId[][] = [];
  for (let c = 0; c < COLS; c++) {
    const col: DiamondSymId[] = [];
    let colHasBonus = false;
    for (let r = 0; r < ROWS; r++) {
      const key = `${c}-${r}`;
      if (inBonus && lockedProCells[key]) {
        col.push("DIAMOND_PRO");
      } else {
        const picked = pickWeightedSymbol(inBonus, !colHasBonus);
        if (picked === "BONUS") colHasBonus = true;
        col.push(picked);
      }
    }
    board.push(col);
  }
  return board;
}

function generateSpinBuffer(): DiamondSymId[][] {
  return Array.from({ length: COLS }, () =>
    Array.from({ length: 12 }, () => pickWeightedSymbol(false, true))
  );
}

function evaluateBoard(
  board: DiamondSymId[][],
  bet: number,
  activeMultiplier: number,
  inBonus: boolean
) {
  const winningCells = new Set<string>();
  const winningLines: number[] = [];
  let lineWinTotal = 0;

  // Evaluate 20 paylines left-to-right
  PAYLINES.forEach((line, lineIdx) => {
    const syms = line.map((row, col) => board[col][row]);

    // Determine target regular symbol (first non-WILD, non-BONUS)
    let target: DiamondSymId | null = null;
    for (const s of syms) {
      if (s === "BONUS") break;
      if (s !== "WILD") {
        target = s;
        break;
      }
    }

    let matchCount = 0;
    if (target === null) {
      // Leading WILD chain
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
        winningLines.push(lineIdx);
        for (let c = 0; c < matchCount; c++) {
          winningCells.add(`${c}-${line[c]}`);
        }
      }
    }
  });

  // Count BONUS scatters & Diamonds
  let bonusCount = 0;
  const bonusCells: string[] = [];
  let diamondsLanded = 0;
  let diamondCrystalBonusWin = 0;
  const newProCells: string[] = [];

  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const id = board[c][r];
      const def = SYMBOL_MAP[id];
      const key = `${c}-${r}`;
      if (id === "BONUS") {
        bonusCount++;
        bonusCells.push(key);
      }
      if (def.isDiamond) {
        diamondsLanded++;
        if (inBonus) {
          diamondCrystalBonusWin += bet * def.diamondBonusValue * activeMultiplier;
          winningCells.add(key);
          if (id === "DIAMOND_PRO") {
            newProCells.push(key);
          }
        }
      }
    }
  }

  let scatterWin = 0;
  if (bonusCount >= 3) {
    const def = SYMBOL_MAP.BONUS;
    const scMult =
      bonusCount === 3 ? def.pay3 : bonusCount === 4 ? def.pay4 : def.pay5;
    scatterWin = bet * scMult;
    bonusCells.forEach((k) => winningCells.add(k));
  }

  const totalWin = Number(
    (lineWinTotal + scatterWin + diamondCrystalBonusWin).toFixed(2)
  );

  return {
    totalWin,
    lineWinTotal: Number(lineWinTotal.toFixed(2)),
    scatterWin: Number(scatterWin.toFixed(2)),
    diamondCrystalBonusWin: Number(diamondCrystalBonusWin.toFixed(2)),
    winningCells,
    winningLines,
    bonusCount,
    diamondsLanded,
    newProCells,
  };
}

let sharedAudioCtx: AudioContext | null = null;
function playCrystalTone(
  freq: number,
  duration = 0.08,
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
    // ignore audio autoplay block
  }
}

function DiamondFacetSvg({
  topColor,
  midColor,
  deepColor,
  strokeColor,
  glowColor,
  badge,
}: {
  topColor: string;
  midColor: string;
  deepColor: string;
  strokeColor: string;
  glowColor: string;
  badge?: string;
}) {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <svg
        viewBox="0 0 64 64"
        className="h-[82%] w-[82%]"
        style={{ filter: `drop-shadow(0 0 10px ${glowColor})` }}
      >
        <polygon
          points="18,10 46,10 58,25 32,56 6,25"
          fill={midColor}
          stroke={strokeColor}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <polygon points="18,10 32,25 46,10" fill={topColor} opacity="0.9" />
        <polygon points="6,25 18,10 22,25" fill={topColor} opacity="0.65" />
        <polygon points="58,25 46,10 42,25" fill={deepColor} opacity="0.6" />
        <polygon points="22,25 42,25 32,56" fill={topColor} opacity="0.32" />
        <polygon points="42,25 58,25 32,56" fill={deepColor} opacity="0.72" />
        <polygon points="6,25 22,25 32,56" fill={deepColor} opacity="0.35" />
        <line
          x1="6"
          y1="25"
          x2="58"
          y2="25"
          stroke={strokeColor}
          strokeWidth="1.2"
          opacity="0.75"
        />
        <circle cx="24" cy="17" r="2.2" fill="#ffffff" opacity="0.9" />
      </svg>
      {badge && (
        <span className="absolute bottom-0.5 rounded bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-slate-950 shadow">
          {badge}
        </span>
      )}
    </div>
  );
}

const DiamondSymbolCard = React.memo(function DiamondSymbolCard({
  id,
  isWinning,
  lockedMult,
}: {
  id: DiamondSymId;
  isWinning: boolean;
  lockedMult?: number;
}) {
  const def = SYMBOL_MAP[id];

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center rounded-xl border bg-gradient-to-b p-1 transition-all duration-300 ${
        def.cardBg
      } ${def.border} ${
        isWinning
          ? `z-10 scale-[1.06] ring-2 ring-cyan-300 ${def.glow} brightness-125`
          : lockedMult
          ? "ring-2 ring-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.65)]"
          : "opacity-95"
      }`}
    >
      {lockedMult && (
        <div className="absolute right-1 top-1 z-20 flex items-center gap-0.5 rounded-full border border-amber-200/80 bg-amber-500/95 px-1.5 py-0.5 text-[8px] font-black text-slate-950 shadow">
          <Lock className="h-2.5 w-2.5" />
          <span>+{lockedMult}x</span>
        </div>
      )}

      {id === "WILD" && (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="h-[74%] w-[74%] drop-shadow-[0_0_12px_rgba(250,204,21,0.85)]"
          >
            <polygon
              points="32,4 42,22 60,26 46,39 50,58 32,48 14,58 18,39 4,26 22,22"
              fill="#FACC15"
              stroke="#FEF9C3"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <polygon
              points="32,14 38,26 50,28 41,37 43,49 32,43 21,49 23,37 14,28 26,26"
              fill="#06B6D4"
              stroke="#CFFAFE"
              strokeWidth="1.5"
            />
          </svg>
          <span className="-mt-1 rounded bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 px-1.5 py-0.5 text-[9px] font-black tracking-widest text-slate-950 shadow">
            WILD
          </span>
        </div>
      )}

      {id === "BONUS" && (
        <div className="relative flex h-full w-full flex-col items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            className="h-[72%] w-[72%] drop-shadow-[0_0_12px_rgba(253,224,71,0.8)]"
          >
            {/* Diamonds overflowing from mine cart */}
            <polygon points="18,24 26,12 34,24" fill="#22D3EE" stroke="#CFFAFE" strokeWidth="1.4" />
            <polygon points="28,24 36,9 45,24" fill="#F472B6" stroke="#FCE7F3" strokeWidth="1.4" />
            <polygon points="39,24 46,14 52,24" fill="#34D399" stroke="#D1FAE5" strokeWidth="1.4" />
            {/* Golden Mine Cart */}
            <polygon
              points="10,24 54,24 48,46 16,46"
              fill="#D97706"
              stroke="#FEF08A"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <line x1="14" y1="35" x2="50" y2="35" stroke="#FEF08A" strokeWidth="2" />
            <circle cx="22" cy="51" r="5" fill="#475569" stroke="#FDE047" strokeWidth="2" />
            <circle cx="42" cy="51" r="5" fill="#475569" stroke="#FDE047" strokeWidth="2" />
          </svg>
          <span className="-mt-1 rounded bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-1.5 py-0.5 text-[9px] font-black tracking-wider text-slate-950 shadow">
            BONUS
          </span>
        </div>
      )}

      {id === "DIAMOND_PRO" && (
        <DiamondFacetSvg
          topColor="#FEF9C3"
          midColor="#F59E0B"
          deepColor="#92400E"
          strokeColor="#FEF08A"
          glowColor="rgba(251,191,36,0.85)"
          badge="PRO"
        />
      )}

      {id === "DIAMOND_PINK" && (
        <DiamondFacetSvg
          topColor="#FBCFE8"
          midColor="#EC4899"
          deepColor="#831843"
          strokeColor="#F9A8D4"
          glowColor="rgba(236,72,153,0.75)"
        />
      )}

      {id === "DIAMOND_GREEN" && (
        <DiamondFacetSvg
          topColor="#A7F3D0"
          midColor="#10B981"
          deepColor="#064E3B"
          strokeColor="#6EE7B7"
          glowColor="rgba(16,185,129,0.75)"
        />
      )}

      {id === "DIAMOND_CYAN" && (
        <DiamondFacetSvg
          topColor="#CFFAFE"
          midColor="#06B6D4"
          deepColor="#164E63"
          strokeColor="#67E8F9"
          glowColor="rgba(34,211,238,0.8)"
        />
      )}

      {id === "DIAMOND_BLUE" && (
        <DiamondFacetSvg
          topColor="#BFDBFE"
          midColor="#3B82F6"
          deepColor="#1E3A8A"
          strokeColor="#93C5FD"
          glowColor="rgba(59,130,246,0.75)"
        />
      )}

      {id === "CHEST" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[78%] w-[78%] drop-shadow-[0_2px_8px_rgba(245,158,11,0.55)]"
        >
          <path
            d="M10 26 C10 14, 54 14, 54 26 Z"
            fill="#92400E"
            stroke="#FBBF24"
            strokeWidth="2.4"
          />
          <rect
            x="10"
            y="26"
            width="44"
            height="26"
            rx="4"
            fill="#78350F"
            stroke="#FBBF24"
            strokeWidth="2.4"
          />
          <rect x="27" y="24" width="10" height="12" rx="2" fill="#FDE047" stroke="#78350F" strokeWidth="1.5" />
          <circle cx="32" cy="30" r="2" fill="#451A03" />
        </svg>
      )}

      {id === "LANTERN" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[78%] w-[78%] drop-shadow-[0_0_10px_rgba(251,146,60,0.7)]"
        >
          <path d="M22 14 C22 7, 42 7, 42 14" fill="none" stroke="#CBD5E1" strokeWidth="2.6" />
          <rect x="20" y="14" width="24" height="6" rx="2" fill="#475569" stroke="#FBBF24" strokeWidth="1.6" />
          <polygon points="22,20 42,20 46,44 18,44" fill="#FEF08A" stroke="#F59E0B" strokeWidth="2.2" />
          <ellipse cx="32" cy="33" rx="6" ry="8" fill="#F97316" opacity="0.85" />
          <ellipse cx="32" cy="34" rx="3" ry="5" fill="#FFFFFF" opacity="0.9" />
          <rect x="16" y="44" width="32" height="8" rx="3" fill="#334155" stroke="#FBBF24" strokeWidth="1.8" />
        </svg>
      )}

      {id === "INGOT" && (
        <svg
          viewBox="0 0 64 64"
          className="h-[78%] w-[78%] drop-shadow-[0_2px_8px_rgba(234,179,8,0.65)]"
        >
          <polygon
            points="14,38 22,24 42,24 50,38"
            fill="#FACC15"
            stroke="#FEF9C3"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="8,48 16,34 48,34 56,48"
            fill="#D97706"
            stroke="#FEF08A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon points="16,34 22,24 42,24 48,34" fill="#FDE047" opacity="0.85" />
          <line x1="20" y1="41" x2="44" y2="41" stroke="#FEF9C3" strokeWidth="1.8" opacity="0.7" />
        </svg>
      )}
    </div>
  );
});

export default function DiamondRushProSlot({ game }: { game: GameItem }) {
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

  const [grid, setGrid] = useState<DiamondSymId[][]>(() =>
    generateBoard(false, {})
  );
  const [spinBuffer, setSpinBuffer] = useState<DiamondSymId[][]>(() =>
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

  // Base game Diamond Rush Collector counter
  const [baseDiamondsCollected, setBaseDiamondsCollected] = useState(0);
  const baseDiamondsRef = useRef(0);

  // Diamond Rush Bonus (10 Free Spins) state
  const [inBonus, setInBonus] = useState(false);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState(0);
  const [bonusDiamonds, setBonusDiamonds] = useState(0);
  const [bonusTotalWin, setBonusTotalWin] = useState(0);
  const [lockedProCells, setLockedProCells] = useState<Record<string, number>>({});
  const [bonusOverlay, setBonusOverlay] = useState<{
    type: "start" | "end";
    title: string;
    subtitle: string;
    winAmount?: number;
    diamonds?: number;
    maxMult?: number;
  } | null>(null);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const bonusStateRef = useRef({
    inBonus: false,
    freeSpinsLeft: 0,
    bonusDiamonds: 0,
    bonusTotalWin: 0,
    lockedProCells: {} as Record<string, number>,
  });

  useEffect(() => {
    bonusStateRef.current = {
      inBonus,
      freeSpinsLeft,
      bonusDiamonds,
      bonusTotalWin,
      lockedProCells,
    };
  }, [inBonus, freeSpinsLeft, bonusDiamonds, bonusTotalWin, lockedProCells]);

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

  const currentBonusMult = getBonusMultiplier(bonusDiamonds);
  const nextMultStep = getNextMultiplierStep(bonusDiamonds);

  const executeSpin = useCallback(
    (isFreeSpin: boolean) => {
      const bState = bonusStateRef.current;
      const activeLocked = isFreeSpin ? bState.lockedProCells : {};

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

      const finalBoard = generateBoard(isFreeSpin, activeLocked);
      setSpinBuffer(generateSpinBuffer());
      setSpinningCols([true, true, true, true, true]);
      setBouncingCols([false, false, false, false, false]);

      if (soundEnabled) {
        playCrystalTone(isFreeSpin ? 520 : 260, 0.08, "triangle", 0.05);
      }

      const baseDelay = turboMode ? 120 : 250;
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

          const tBounce = setTimeout(() => {
            setBouncingCols((prev) => {
              const copy = [...prev];
              copy[colIdx] = false;
              return copy;
            });
          }, 210);
          timersRef.current.push(tBounce);

          if (soundEnabled) {
            const hasBonus = finalBoard[colIdx].includes("BONUS");
            const hasPro = finalBoard[colIdx].includes("DIAMOND_PRO");
            playCrystalTone(
              hasBonus ? 780 : hasPro ? 640 : 240 + colIdx * 24,
              hasBonus || hasPro ? 0.13 : 0.05,
              "triangle",
              hasBonus ? 0.075 : 0.045
            );
          }

          if (colIdx === COLS - 1) {
            // Evaluate results
            let updatedBonusDiamonds = bState.bonusDiamonds;
            let updatedLockedPro = { ...activeLocked };

            if (isFreeSpin) {
              // Count diamonds first to step up progressive multiplier before payout!
              let landedDiamonds = 0;
              for (let c = 0; c < COLS; c++) {
                for (let r = 0; r < ROWS; r++) {
                  const symId = finalBoard[c][r];
                  if (SYMBOL_MAP[symId].isDiamond) {
                    landedDiamonds++;
                  }
                  const key = `${c}-${r}`;
                  if (symId === "DIAMOND_PRO" && !updatedLockedPro[key]) {
                    updatedLockedPro[key] = Math.random() < 0.35 ? 2 : 1;
                  }
                }
              }
              updatedBonusDiamonds = bState.bonusDiamonds + landedDiamonds;
              setBonusDiamonds(updatedBonusDiamonds);
              setLockedProCells(updatedLockedPro);
            }

            const lockedExtraMult = isFreeSpin
              ? Object.values(updatedLockedPro).reduce((a, b) => a + b, 0)
              : 0;
            const effectiveMult = isFreeSpin
              ? getBonusMultiplier(updatedBonusDiamonds) +
                Math.floor(lockedExtraMult / 2)
              : 1;

            const result = evaluateBoard(
              finalBoard,
              bet,
              effectiveMult,
              isFreeSpin
            );

            let totalWinToCredit = result.totalWin;
            let rushTriggeredMsg = "";

            // Base game Diamond Rush meter update (outside setState to avoid double credit)
            if (!isFreeSpin && result.diamondsLanded > 0) {
              const nextDiamonds =
                baseDiamondsRef.current + result.diamondsLanded;
              if (nextDiamonds >= BASE_RUSH_TARGET) {
                const rushBoost = Number((bet * 5).toFixed(2));
                totalWinToCredit = Number(
                  (totalWinToCredit + rushBoost).toFixed(2)
                );
                baseDiamondsRef.current = nextDiamonds - BASE_RUSH_TARGET;
                setBaseDiamondsCollected(baseDiamondsRef.current);
                rushTriggeredMsg = `DIAMOND RUSH! +${formatMoney(rushBoost)} за ${BASE_RUSH_TARGET} алмазов!`;
                if (soundEnabled) {
                  playCrystalTone(980, 0.25, "sine", 0.08);
                }
              } else {
                baseDiamondsRef.current = nextDiamonds;
                setBaseDiamondsCollected(nextDiamonds);
              }
            }

            setWinningCells(result.winningCells);

            if (totalWinToCredit > 0) {
              addBalance(totalWinToCredit);
              setLastWin(totalWinToCredit);
              if (soundEnabled) {
                playCrystalTone(660, 0.14, "sine", 0.07);
                const t2 = setTimeout(
                  () => playCrystalTone(880, 0.2, "sine", 0.075),
                  110
                );
                timersRef.current.push(t2);
              }
            } else if (!isFreeSpin) {
              setLastWin(0);
            }

            recordSpinStats(totalWinToCredit, game.title, game.slug);

            // Handle Bonus trigger or continuation
            if (!isFreeSpin && result.bonusCount >= 3) {
              setAutoPlay(false);
              setInBonus(true);
              setFreeSpinsLeft(BONUS_FREE_SPINS);
              setBonusDiamonds(result.diamondsLanded);
              setBonusTotalWin(result.totalWin);
              setLockedProCells({});
              setStatusBanner(
                `БОНУСНАЯ ИГРА! ${BONUS_FREE_SPINS} БЕСПЛАТНЫХ ВРАЩЕНИЙ!`
              );
              setBonusOverlay({
                type: "start",
                title: "БОНУСНАЯ ИГРА",
                subtitle: `${BONUS_FREE_SPINS} Free Spins • Растущий множитель и липкие PRO Алмазы`,
              });
              if (soundEnabled) {
                playCrystalTone(587, 0.14, "triangle", 0.08);
                timersRef.current.push(
                  setTimeout(() => playCrystalTone(880, 0.22, "triangle", 0.085), 140),
                  setTimeout(() => playCrystalTone(1174, 0.3, "sine", 0.09), 280)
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
              const nextBonusTotal = Number(
                (bState.bonusTotalWin + result.totalWin).toFixed(2)
              );
              setBonusTotalWin(nextBonusTotal);

              let extraSpins = 0;
              if (result.bonusCount >= 3) {
                extraSpins = 5;
                setFreeSpinsLeft(nextSpinsRemaining + extraSpins);
                setStatusBanner(`+5 БЕСПЛАТНЫХ ВРАЩЕНИЙ!`);
              } else if (result.totalWin > 0) {
                setStatusBanner(
                  `БОНУС ×${effectiveMult} • ВЫИГРЫШ ${formatMoney(result.totalWin)}`
                );
              } else {
                setStatusBanner(
                  `Алмазы: ${updatedBonusDiamonds} • Множитель ×${effectiveMult}`
                );
              }

              const finalSpinsLeft = nextSpinsRemaining + extraSpins;
              if (finalSpinsLeft <= 0) {
                const tEnd = setTimeout(() => {
                  setInBonus(false);
                  setLockedProCells({});
                  setBonusOverlay({
                    type: "end",
                    title: "БОНУСНАЯ ИГРА ЗАВЕРШЕНА",
                    subtitle: "Все выигрыши зачислены на ваш баланс",
                    winAmount: nextBonusTotal,
                    diamonds: updatedBonusDiamonds,
                    maxMult: effectiveMult,
                  });
                  setIsSpinning(false);
                }, 900);
                timersRef.current.push(tEnd);
                return;
              }
            } else if (rushTriggeredMsg) {
              setStatusBanner(rushTriggeredMsg);
            } else if (totalWinToCredit > 0) {
              setStatusBanner(`ВЫИГРЫШ: ${formatMoney(totalWinToCredit)}`);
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

  const lockedCount = Object.keys(lockedProCells).length;
  const lockedBonusExtra = Math.floor(
    Object.values(lockedProCells).reduce((a, b) => a + b, 0) / 2
  );
  const displayBonusMult = currentBonusMult + lockedBonusExtra;
  const rushPercent = Math.min(
    100,
    Math.round((baseDiamondsCollected / BASE_RUSH_TARGET) * 100)
  );

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#030916] text-white select-none">
      {/* Full-screen Crystal Mine Background */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(circle at 50% 20%, rgba(14,165,233,0.28) 0%, rgba(15,23,42,0.88) 45%, #020611 100%)",
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-45"
        style={{
          backgroundImage:
            "radial-gradient(circle at 14% 72%, rgba(236,72,153,0.22) 0%, transparent 32%), radial-gradient(circle at 86% 68%, rgba(250,204,21,0.18) 0%, transparent 34%), radial-gradient(circle at 50% 85%, rgba(6,182,212,0.22) 0%, transparent 45%)",
        }}
      />

      {/* Top Header Bar */}
      <header className="relative z-30 flex shrink-0 items-center justify-between border-b border-cyan-400/20 bg-slate-950/75 px-3 py-2 backdrop-blur-md sm:px-5">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-slate-900/90 text-cyan-200 transition hover:border-cyan-300 hover:bg-slate-800"
            title="Назад в лобби"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="bg-gradient-to-r from-cyan-200 via-white to-amber-300 bg-clip-text text-sm font-black uppercase tracking-wider text-transparent sm:text-base">
              Diamond Rush Pro
            </h1>
            <p className="hidden text-[10px] font-semibold uppercase tracking-widest text-cyan-300/75 sm:block">
              20 линий • Кристальная шахта
            </p>
          </div>
        </div>

        {/* Balance & Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Currency + Balance Pill */}
          <div className="relative">
            <button
              type="button"
              disabled={isSpinning || inBonus}
              onClick={() => setCurrencyMenuOpen((o) => !o)}
              className="flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-slate-900/90 px-2.5 py-1.5 text-left transition hover:border-cyan-300 disabled:opacity-60 sm:px-3"
            >
              <div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-cyan-300/80">
                  Баланс
                </div>
                <div className="text-xs font-black text-white sm:text-sm">
                  {formatMoney(balance)}
                </div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-cyan-300" />
            </button>

            {currencyMenuOpen && (
              <div className="absolute right-0 top-full z-50 mt-1.5 w-36 overflow-hidden rounded-xl border border-cyan-400/35 bg-slate-950/95 p-1 shadow-2xl backdrop-blur-xl">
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
                        ? "bg-cyan-500/20 text-cyan-200"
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
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-slate-900/90 text-cyan-200 transition hover:bg-slate-800"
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
            className="flex h-9 items-center gap-1 rounded-xl border border-cyan-400/30 bg-slate-900/90 px-2.5 text-xs font-bold text-cyan-100 transition hover:bg-slate-800"
          >
            <Info className="h-4 w-4 text-cyan-300" />
            <span className="hidden sm:inline">Правила</span>
          </button>
        </div>
      </header>

      {/* Main Game Stage */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-2 py-2 sm:px-6 sm:py-3">
        <div className="flex h-full w-full max-w-4xl flex-col items-center justify-center gap-2 sm:gap-3">
          {/* Diamond Rush Collector / Bonus Status Strip */}
          {inBonus ? (
            <div className="flex w-full items-center justify-between gap-2 rounded-2xl border border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-cyan-500/20 to-fuchsia-500/20 px-3 py-2 shadow-[0_0_25px_rgba(251,191,36,0.28)] backdrop-blur-md">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 animate-pulse text-amber-300" />
                <div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                    Бонусная игра
                  </div>
                  <div className="text-xs font-black text-white sm:text-sm">
                    Спины: <span className="text-amber-300">{freeSpinsLeft}</span>
                    {lockedCount > 0 && (
                      <span className="ml-2 text-cyan-200">
                        • Липких PRO: {lockedCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-right">
                <div>
                  <div className="text-[9px] font-bold uppercase tracking-wider text-cyan-200">
                    Множитель
                  </div>
                  <div className="text-base font-black text-amber-300 sm:text-lg">
                    ×{displayBonusMult}
                  </div>
                </div>
                <div className="border-l border-white/15 pl-3">
                  <div className="text-[9px] font-bold uppercase tracking-wider text-cyan-200">
                    Бонус выигрыш
                  </div>
                  <div className="text-xs font-black text-emerald-300 sm:text-sm">
                    {formatMoney(bonusTotalWin)}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-cyan-400/30 bg-slate-950/70 px-3 py-2 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40">
                  <Gem className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-cyan-200">
                    Diamond Rush
                  </div>
                  <div className="text-[11px] font-semibold text-slate-300">
                    Алмазы:{" "}
                    <span className="font-black text-amber-300">
                      {baseDiamondsCollected} / {BASE_RUSH_TARGET}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex max-w-[200px] flex-1 flex-col gap-1 sm:max-w-xs">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-cyan-400/30">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300 transition-all duration-500"
                    style={{ width: `${rushPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px] font-bold uppercase tracking-wider text-cyan-300/75">
                  <span>Собери {BASE_RUSH_TARGET} → ×5</span>
                  <span>3× BONUS → 10 FS</span>
                </div>
              </div>
            </div>
          )}

          {/* Reel Frame (5x3) */}
          <div
            className={`relative flex w-full flex-1 flex-col justify-center overflow-hidden rounded-3xl border-2 p-2 shadow-[0_20px_65px_rgba(0,0,0,0.85)] backdrop-blur-md sm:p-3.5 ${
              inBonus
                ? "border-amber-400/80 bg-gradient-to-b from-[#131d3a]/95 via-[#0b132b]/95 to-[#060a18]/95 shadow-[0_0_45px_rgba(251,191,36,0.28)]"
                : "border-cyan-400/45 bg-gradient-to-b from-[#0b1b36]/92 via-[#071124]/95 to-[#040916]/95"
            }`}
          >
            {/* Status Notification Ribbon */}
            <div className="mb-1.5 flex h-6 items-center justify-center sm:mb-2">
              {statusBanner ? (
                <div className="rounded-full border border-amber-300/45 bg-amber-400/15 px-3 py-0.5 text-center text-[11px] font-black uppercase tracking-wider text-amber-200 shadow sm:text-xs">
                  {statusBanner}
                </div>
              ) : inBonus && nextMultStep ? (
                <div className="text-[11px] font-bold text-cyan-200/85">
                  Алмазов в бонусе: {bonusDiamonds} • До ×{nextMultStep.mult}{" "}
                  осталось {nextMultStep.diamonds - bonusDiamonds}
                </div>
              ) : (
                <div className="text-[11px] font-semibold tracking-wide text-cyan-200/65">
                  Ловите 3+ BONUS для 10 бесплатных вращений с множителем до ×25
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
                    className="relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-cyan-500/20 bg-slate-950/75 p-1 sm:p-1.5"
                  >
                    {isColSpinning ? (
                      <div className="flex h-full flex-col gap-1.5 overflow-hidden animate-pulse">
                        {[0, 1, 2].map((rowIdx) => {
                          const key = `${colIdx}-${rowIdx}`;
                          const lockedVal = inBonus ? lockedProCells[key] : undefined;
                          const symId = lockedVal
                            ? "DIAMOND_PRO"
                            : spinBuffer[colIdx][(rowIdx + colIdx) % 12];
                          return (
                            <div
                              key={rowIdx}
                              className={`min-h-0 flex-1 ${
                                lockedVal ? "" : "blur-[1.5px] opacity-80"
                              }`}
                            >
                              <DiamondSymbolCard
                                id={symId}
                                isWinning={false}
                                lockedMult={lockedVal}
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
                          const lockedVal = inBonus ? lockedProCells[key] : undefined;

                          return (
                            <div key={rowIdx} className="min-h-0 flex-1">
                              <DiamondSymbolCard
                                id={symId}
                                isWinning={isWinCell}
                                lockedMult={lockedVal}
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
                <div className="w-full max-w-md rounded-3xl border-2 border-amber-300/80 bg-gradient-to-b from-[#132248] via-[#0a132c] to-[#050916] p-6 shadow-[0_0_60px_rgba(251,191,36,0.4)]">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-cyan-400 text-slate-950 shadow-lg">
                    <Gem className="h-8 w-8" />
                  </div>
                  <h2 className="bg-gradient-to-r from-amber-200 via-yellow-300 to-cyan-200 bg-clip-text text-2xl font-black uppercase tracking-wider text-transparent">
                    {bonusOverlay.title}
                  </h2>
                  <p className="mt-1.5 text-xs font-semibold text-cyan-100/85 sm:text-sm">
                    {bonusOverlay.subtitle}
                  </p>

                  {bonusOverlay.type === "end" && (
                    <div className="mt-4 space-y-2 rounded-2xl border border-cyan-400/30 bg-slate-950/70 p-3.5">
                      <div className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
                        Итоговый выигрыш
                      </div>
                      <div className="text-2xl font-black text-amber-300 sm:text-3xl">
                        {formatMoney(bonusOverlay.winAmount ?? 0)}
                      </div>
                      <div className="flex justify-center gap-4 text-xs font-bold text-slate-300">
                        <span>Алмазов: {bonusOverlay.diamonds ?? 0}</span>
                        <span>Множитель: ×{bonusOverlay.maxMult ?? 1}</span>
                      </div>
                    </div>
                  )}

                  {bonusOverlay.type === "end" && (
                    <button
                      type="button"
                      onClick={() => setBonusOverlay(null)}
                      className="mt-5 w-full rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 py-3 text-sm font-black uppercase tracking-widest text-slate-950 shadow-lg transition hover:brightness-110"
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
      <footer className="relative z-30 shrink-0 border-t border-cyan-400/20 bg-slate-950/90 px-3 py-2.5 backdrop-blur-xl sm:px-6 sm:py-3">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-4">
          {/* Bet Selector ("Сделать ставку") */}
          <div className="flex items-center gap-1.5 rounded-2xl border border-cyan-400/30 bg-slate-900/90 px-2 py-1.5">
            <button
              type="button"
              disabled={isSpinning || inBonus || betIndex <= 0}
              onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-cyan-200 transition hover:bg-slate-700 disabled:opacity-40"
              aria-label="Уменьшить ставку"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="min-w-[82px] text-center sm:min-w-[96px]">
              <div className="text-[9px] font-bold uppercase tracking-wider text-cyan-300/80">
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
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-cyan-200 transition hover:bg-slate-700 disabled:opacity-40"
              aria-label="Увеличить ставку"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Win Display ("Выигрыш") */}
          <div className="hidden flex-1 flex-col items-center justify-center rounded-2xl border border-cyan-400/20 bg-slate-900/70 px-3 py-1.5 sm:flex">
            <span className="text-[9px] font-bold uppercase tracking-widest text-cyan-300/75">
              Выигрыш
            </span>
            <span className="text-base font-black text-amber-300">
              {formatMoney(lastWin)}
            </span>
          </div>

          {/* Action Buttons: Auto, SPIN, Turbo */}
          <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
            <button
              type="button"
              disabled={inBonus}
              onClick={() => setAutoPlay((a) => !a)}
              className={`flex h-12 items-center justify-center rounded-2xl border px-3 text-[11px] font-black uppercase tracking-wider transition disabled:opacity-40 ${
                autoPlay
                  ? "border-amber-300 bg-amber-400/20 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.35)]"
                  : "border-cyan-400/30 bg-slate-900 text-cyan-100 hover:bg-slate-800"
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
                  ? "bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.5)]"
                  : "bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300 text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.45)] hover:brightness-110"
              }`}
            >
              <Gem className={`h-4 w-4 ${isSpinning ? "animate-spin" : ""}`} />
              <span>{inBonus ? `Бонус (${freeSpinsLeft})` : "Вращать"}</span>
            </button>

            <button
              type="button"
              onClick={() => setTurboMode((t) => !t)}
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition ${
                turboMode
                  ? "border-cyan-300 bg-cyan-400/20 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.35)]"
                  : "border-cyan-400/30 bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
              title="Турбо режим"
            >
              <Zap className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Win Bar */}
        <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold text-cyan-200/85 sm:hidden">
          <span>Выигрыш:</span>
          <span className="text-amber-300">{formatMoney(lastWin)}</span>
        </div>
      </footer>

      {/* Rules Modal ("Правила") */}
      {showRules && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
          <div className="relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-cyan-400/40 bg-gradient-to-b from-[#0d1b36] to-[#050a18] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-cyan-400/20 pb-3">
              <h2 className="text-base font-black uppercase tracking-wider text-cyan-200">
                Правила — Diamond Rush Pro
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
              <div className="rounded-2xl border border-cyan-400/25 bg-slate-900/75 p-3">
                <div className="font-black uppercase text-cyan-300">
                  1. Игровое поле и линии
                </div>
                <p className="mt-1 text-slate-300">
                  Слот 5×3 с 20 фиксированными линиями выплат. Комбинации из 3, 4
                  или 5 одинаковых символов оплачиваются слева направо. Символ{" "}
                  <strong className="text-amber-300">WILD</strong> заменяет любые
                  обычные символы.
                </p>
              </div>

              <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3">
                <div className="font-black uppercase text-amber-300">
                  2. Бонусная игра (10 Free Spins)
                </div>
                <p className="mt-1 text-slate-200">
                  3 и более символа <strong className="text-yellow-300">BONUS</strong>{" "}
                  в любом месте барабанов запускают{" "}
                  <strong>10 бесплатных вращений</strong>. Во время бонусной игры:
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-300">
                  <li>
                    Каждый выпавший алмаз приносит мгновенный бонус и повышает
                    общий множитель: <strong>×1 → ×2 → ×3 → ×5 → ×8 → ×10 → ×15 → ×25</strong>.
                  </li>
                  <li>
                    <strong>Золотые PRO Алмазы</strong> фиксируются на своих
                    позициях (липкие алмазы) до конца бонуса и усиливают
                    множитель.
                  </li>
                  <li>
                    Повторное выпадение 3+ <strong>BONUS</strong> добавляет ещё{" "}
                    <strong>+5 Free Spins</strong>.
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-cyan-400/25 bg-slate-900/75 p-3">
                <div className="font-black uppercase text-cyan-300">
                  3. Индикатор Diamond Rush
                </div>
                <p className="mt-1 text-slate-300">
                  В основной игре каждый выпавший алмаз заполняет шкалу{" "}
                  <strong>Diamond Rush</strong>. Собрав {BASE_RUSH_TARGET} алмазов,
                  вы получаете мгновенный приз <strong>×5 от текущей ставки</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
