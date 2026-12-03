"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Info,
  X,
  Minus,
  Plus,
  Zap,
  Sparkles,
  Wallet,
  ChevronDown,
  Check,
  ShoppingBag,
} from "lucide-react";
import { type GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

type NTSymbolId =
  | "WILD"
  | "SCATTER"
  | "DIAMOND"
  | "HORSESHOE"
  | "BELL"
  | "CLOVER"
  | "SKYLINE"
  | "A"
  | "K"
  | "Q"
  | "J"
  | "10";

interface NTCell {
  id: NTSymbolId;
  /** Random bet multiplier carried by SKYLINE symbols during Free Spins */
  skylineMult?: number;
  /** Highlight flag when transformed by High Voltage */
  highVoltage?: boolean;
}

interface PaytableEntry {
  id: NTSymbolId;
  name: string;
  pay2?: number;
  pay3: number;
  pay4: number;
  pay5: number;
  tier: "special" | "high" | "low";
}

const PAYTABLE: Record<NTSymbolId, PaytableEntry> = {
  WILD: { id: "WILD", name: "WILD (только во Free Spins)", pay3: 5, pay4: 20, pay5: 200, tier: "special" },
  SCATTER: { id: "SCATTER", name: "SCATTER (только в основной игре)", pay3: 0, pay4: 0, pay5: 0, tier: "special" },
  DIAMOND: { id: "DIAMOND", name: "Алмаз", pay2: 0.5, pay3: 5, pay4: 20, pay5: 200, tier: "high" },
  HORSESHOE: { id: "HORSESHOE", name: "Подкова", pay3: 3, pay4: 15, pay5: 100, tier: "high" },
  BELL: { id: "BELL", name: "Колокольчик", pay3: 2, pay4: 10, pay5: 50, tier: "high" },
  CLOVER: { id: "CLOVER", name: "Клевер", pay3: 2, pay4: 10, pay5: 50, tier: "high" },
  SKYLINE: { id: "SKYLINE", name: "Skyline (Ночной город)", pay3: 1, pay4: 5, pay5: 20, tier: "high" },
  A: { id: "A", name: "Туз (A)", pay3: 0.5, pay4: 2.5, pay5: 10, tier: "low" },
  K: { id: "K", name: "Король (K)", pay3: 0.5, pay4: 2.5, pay5: 10, tier: "low" },
  Q: { id: "Q", name: "Дама (Q)", pay3: 0.5, pay4: 2.5, pay5: 10, tier: "low" },
  J: { id: "J", name: "Валет (J)", pay3: 0.5, pay4: 2.5, pay5: 10, tier: "low" },
  "10": { id: "10", name: "Десятка (10)", pay3: 0.5, pay4: 2.5, pay5: 10, tier: "low" },
};

// 10 Fixed Paylines (5 reels x 3 rows, row indices 0=top, 1=middle, 2=bottom)
const PAYLINES_10: number[][] = [
  [1, 1, 1, 1, 1], // Line 1
  [0, 0, 0, 0, 0], // Line 2
  [2, 2, 2, 2, 2], // Line 3
  [0, 1, 2, 1, 0], // Line 4
  [2, 1, 0, 1, 2], // Line 5
  [1, 0, 0, 0, 1], // Line 6
  [1, 2, 2, 2, 1], // Line 7
  [0, 0, 1, 2, 2], // Line 8
  [2, 2, 1, 0, 0], // Line 9
  [1, 2, 1, 0, 1], // Line 10
];

const SKYLINE_VALUES = [2, 5, 10, 15, 20, 25, 50, 2000] as const;

const BONUS_BUY_TIERS = [
  { fs: 10, scatterCount: 3, costMult: 50, rtp: "95.68%", label: "10 Free Spins" },
  { fs: 15, scatterCount: 4, costMult: 92, rtp: "95.89%", label: "15 Free Spins" },
  { fs: 20, scatterCount: 5, costMult: 140, rtp: "95.73%", label: "20 Free Spins" },
] as const;

const BET_STEPS_BY_CURRENCY: Record<string, number[]> = {
  USD: [0.2, 0.4, 0.6, 1, 2, 4, 8, 12, 20, 40, 80, 120, 200],
  AZN: [0.35, 0.7, 1, 1.7, 3.4, 6.8, 13.6, 20, 34, 68, 136, 204, 340],
  RUB: [20, 40, 60, 100, 200, 400, 800, 1200, 2000, 4000, 8000, 12000, 20000],
};

const MAX_WIN_MULT = 10000;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function rollSkylineValue(): number {
  const r = Math.random();
  if (r < 0.34) return 2;
  if (r < 0.62) return 5;
  if (r < 0.80) return 10;
  if (r < 0.90) return 15;
  if (r < 0.955) return 20;
  if (r < 0.985) return 25;
  if (r < 0.999) return 50;
  return 2000;
}

// Balanced symbol weights (WILD only in FS; SCATTER only in Base Game)
function rollSymbol(isFreeSpins: boolean, colIdx: number, existingScattersOnCol: boolean): NTSymbolId {
  const r = Math.random();
  if (isFreeSpins) {
    // WILD appears on any reel in FS (~5.8% per cell)
    if (r < 0.058) return "WILD";
    if (r < 0.145) return "SKYLINE";
    if (r < 0.185) return "DIAMOND";
    if (r < 0.245) return "HORSESHOE";
    if (r < 0.325) return "BELL";
    if (r < 0.405) return "CLOVER";
    if (r < 0.525) return "A";
    if (r < 0.645) return "K";
    if (r < 0.765) return "Q";
    if (r < 0.885) return "J";
    return "10";
  }

  // Base Game: SCATTER only (max 1 per reel, tuned low for natural rarity)
  if (!existingScattersOnCol && r < (colIdx === 0 || colIdx === 2 || colIdx === 4 ? 0.022 : 0.015)) {
    return "SCATTER";
  }
  if (r < 0.065) return "DIAMOND";
  if (r < 0.125) return "HORSESHOE";
  if (r < 0.205) return "BELL";
  if (r < 0.285) return "CLOVER";
  if (r < 0.375) return "SKYLINE";
  if (r < 0.500) return "A";
  if (r < 0.625) return "K";
  if (r < 0.750) return "Q";
  if (r < 0.875) return "J";
  return "10";
}

function generateNTGrid(isFreeSpins: boolean, forcedScatters = 0): NTCell[][] {
  const grid: NTCell[][] = [];
  for (let c = 0; c < 5; c++) {
    const col: NTCell[] = [];
    let hasScatter = false;
    for (let row = 0; row < 3; row++) {
      const id = rollSymbol(isFreeSpins, c, hasScatter);
      if (id === "SCATTER") hasScatter = true;
      col.push({
        id,
        skylineMult: isFreeSpins && id === "SKYLINE" ? rollSkylineValue() : undefined,
      });
    }
    grid.push(col);
  }

  // If Bonus Buy requested exact 3, 4, or 5 SCATTERs in base game
  if (!isFreeSpins && forcedScatters >= 3) {
    // Clear any accidental scatters first
    for (let c = 0; c < 5; c++) {
      for (let r = 0; r < 3; r++) {
        if (grid[c][r].id === "SCATTER") grid[c][r] = { id: "A" };
      }
    }
    const cols = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, forcedScatters);
    for (const c of cols) {
      const row = Math.floor(Math.random() * 3);
      grid[c][row] = { id: "SCATTER" };
    }
  }

  return grid;
}

interface LineWin {
  lineIndex: number;
  symbol: NTSymbolId;
  count: number;
  payout: number;
  cells: [number, number][];
}

function evaluate10Lines(grid: NTCell[][], bet: number): {
  wins: LineWin[];
  totalLineWin: number;
  winningCells: Set<string>;
} {
  const wins: LineWin[] = [];
  const winningCells = new Set<string>();
  let totalLineWin = 0;

  PAYLINES_10.forEach((line, lineIdx) => {
    const lineSyms = line.map((row, col) => grid[col][row].id);

    // 1. Evaluate pure WILD run from reel 0
    let wildCount = 0;
    for (let c = 0; c < 5; c++) {
      if (lineSyms[c] === "WILD") wildCount++;
      else break;
    }
    let bestMult = 0;
    let bestSym: NTSymbolId = "WILD";
    let bestCount = 0;

    if (wildCount >= 3) {
      const wMult = wildCount === 5 ? 200 : wildCount === 4 ? 20 : 5;
      bestMult = wMult;
      bestSym = "WILD";
      bestCount = wildCount;
    }

    // 2. Evaluate first non-WILD paying symbol from reel 0
    const firstNonWild = lineSyms.find((s) => s !== "WILD" && s !== "SCATTER");
    if (firstNonWild) {
      let matchCount = 0;
      for (let c = 0; c < 5; c++) {
        if (lineSyms[c] === firstNonWild || lineSyms[c] === "WILD") {
          matchCount++;
        } else {
          break;
        }
      }
      const entry = PAYTABLE[firstNonWild];
      let symMult = 0;
      if (matchCount === 5) symMult = entry.pay5;
      else if (matchCount === 4) symMult = entry.pay4;
      else if (matchCount === 3) symMult = entry.pay3;
      else if (matchCount === 2 && entry.pay2) symMult = entry.pay2;

      if (symMult > bestMult) {
        bestMult = symMult;
        bestSym = firstNonWild;
        bestCount = matchCount;
      }
    }

    if (bestMult > 0 && bestCount >= 2) {
      const payout = round2(bet * bestMult);
      const cells: [number, number][] = [];
      for (let c = 0; c < bestCount; c++) {
        cells.push([c, line[c]]);
        winningCells.add(`${c}-${line[c]}`);
      }
      wins.push({ lineIndex: lineIdx, symbol: bestSym, count: bestCount, payout, cells });
      totalLineWin = round2(totalLineWin + payout);
    }
  });

  return { wins, totalLineWin, winningCells };
}

function getStageMultiplier(stage: number): number {
  if (stage <= 0) return 1;
  if (stage === 1) return 2;
  if (stage === 2) return 3;
  return 10;
}

function playNeonTone(freq: number, dur = 0.08, vol = 0.04, type: OscillatorType = "triangle") {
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

/** Frameless Neon Symbol Renderer (custom PNGs + crisp custom vector SVGs — zero emojis) */
const NeonSymbolGraphic = React.memo(function NeonSymbolGraphic({
  cell,
  bet,
  symbolCurrency,
  isWin,
}: {
  cell: NTCell;
  bet: number;
  symbolCurrency: string;
  isWin: boolean;
}) {
  const glowCls = isWin
    ? "scale-110 drop-shadow-[0_0_20px_rgba(251,191,36,0.95)]"
    : "drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]";

  if (cell.id === "WILD") {
    return (
      <img
        src="/symbols/neon-treasures/neon_wild.png"
        alt="WILD"
        decoding="async"
        draggable={false}
        className={`h-full w-full object-contain transition-transform duration-200 ${glowCls}`}
      />
    );
  }
  if (cell.id === "SCATTER") {
    return (
      <img
        src="/symbols/neon-treasures/bonus_scatter.png"
        alt="SCATTER"
        decoding="async"
        draggable={false}
        className={`h-full w-full object-contain transition-transform duration-200 ${glowCls}`}
      />
    );
  }
  if (cell.id === "DIAMOND") {
    return (
      <img
        src="/symbols/neon-treasures/cyber_diamond.png"
        alt="Алмаз"
        decoding="async"
        draggable={false}
        className={`h-full w-full object-contain transition-transform duration-200 ${glowCls}`}
      />
    );
  }

  if (cell.id === "HORSESHOE") {
    return (
      <svg viewBox="0 0 100 100" className={`h-full w-full transition-transform duration-200 ${glowCls}`}>
        <defs>
          <linearGradient id="ntHorseGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <path
          d="M24 22 C16 42 18 72 34 84 C42 90 58 90 66 84 C82 72 84 42 76 22 L62 27 C67 42 66 64 56 72 C52 75 48 75 44 72 C34 64 33 42 38 27 Z"
          fill="url(#ntHorseGrad)"
          stroke="#fde047"
          strokeWidth="3"
        />
        <circle cx="28" cy="40" r="2.8" fill="#0f172a" />
        <circle cx="29" cy="56" r="2.8" fill="#0f172a" />
        <circle cx="38" cy="74" r="2.8" fill="#0f172a" />
        <circle cx="72" cy="40" r="2.8" fill="#0f172a" />
        <circle cx="71" cy="56" r="2.8" fill="#0f172a" />
        <circle cx="62" cy="74" r="2.8" fill="#0f172a" />
      </svg>
    );
  }

  if (cell.id === "BELL") {
    return (
      <svg viewBox="0 0 100 100" className={`h-full w-full transition-transform duration-200 ${glowCls}`}>
        <defs>
          <linearGradient id="ntBellGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff7cc" />
            <stop offset="55%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#c2410c" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="18" r="7" fill="#fde047" stroke="#92400e" strokeWidth="2.5" />
        <path
          d="M50 22 C32 22 24 38 22 58 L14 74 C13 77 15 80 19 80 L81 80 C85 80 87 77 86 74 L78 58 C76 38 68 22 50 22 Z"
          fill="url(#ntBellGrad)"
          stroke="#fef08a"
          strokeWidth="2.8"
        />
        <circle cx="50" cy="83" r="8" fill="#f59e0b" stroke="#fef08a" strokeWidth="2" />
      </svg>
    );
  }

  if (cell.id === "CLOVER") {
    return (
      <svg viewBox="0 0 100 100" className={`h-full w-full transition-transform duration-200 ${glowCls}`}>
        <defs>
          <radialGradient id="ntCloverGrad" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#86efac" />
            <stop offset="55%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#065f46" />
          </radialGradient>
        </defs>
        <g fill="url(#ntCloverGrad)" stroke="#6ee7b7" strokeWidth="2.5">
          <circle cx="37" cy="34" r="17" />
          <circle cx="63" cy="34" r="17" />
          <circle cx="37" cy="58" r="17" />
          <circle cx="63" cy="58" r="17" />
        </g>
        <path d="M50 56 Q52 76 62 88" fill="none" stroke="#34d399" strokeWidth="5.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (cell.id === "SKYLINE") {
    const moneyVal = cell.skylineMult ? round2(bet * cell.skylineMult) : null;
    return (
      <div className={`relative flex h-full w-full items-center justify-center transition-transform duration-200 ${glowCls}`}>
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <defs>
            <linearGradient id="ntSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#c026d3" />
            </linearGradient>
          </defs>
          <rect x="12" y="42" width="16" height="44" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
          <rect x="30" y="22" width="18" height="64" rx="2" fill="#0f172a" stroke="#c084fc" strokeWidth="2.5" />
          <rect x="51" y="14" width="19" height="72" rx="2" fill="#0f172a" stroke="#f472b6" strokeWidth="2.5" />
          <rect x="72" y="34" width="16" height="52" rx="2" fill="#0f172a" stroke="#22d3ee" strokeWidth="2.5" />
          <path d="M8 86 L92 86" stroke="url(#ntSkyGrad)" strokeWidth="4" strokeLinecap="round" />
          <g fill="#fde047">
            <rect x="17" y="49" width="6" height="4" />
            <rect x="17" y="59" width="6" height="4" />
            <rect x="36" y="30" width="6" height="4" />
            <rect x="36" y="42" width="6" height="4" />
            <rect x="36" y="54" width="6" height="4" />
            <rect x="57" y="24" width="7" height="4" />
            <rect x="57" y="36" width="7" height="4" />
            <rect x="57" y="48" width="7" height="4" />
            <rect x="77" y="44" width="6" height="4" />
            <rect x="77" y="56" width="6" height="4" />
          </g>
        </svg>
        {moneyVal !== null && (
          <span
            className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[9px] sm:text-[10px] font-black tabular-nums leading-none shadow-lg ${
              cell.highVoltage
                ? "border-cyan-200 bg-cyan-500 text-slate-950 animate-pulse"
                : "border-amber-200 bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950"
            }`}
          >
            {moneyVal >= 1000
              ? `${Math.round(moneyVal).toLocaleString("ru-RU")}${symbolCurrency}`
              : `${moneyVal.toLocaleString("ru-RU", { maximumFractionDigits: 2 })}${symbolCurrency}`}
          </span>
        )}
      </div>
    );
  }

  // Stylized Neon Royal Card Ranks (A, K, Q, J, 10)
  const rankColors: Record<string, string> = {
    A: "from-rose-300 via-fuchsia-400 to-pink-600",
    K: "from-amber-200 via-yellow-400 to-orange-500",
    Q: "from-purple-300 via-violet-400 to-indigo-600",
    J: "from-cyan-200 via-sky-400 to-blue-600",
    "10": "from-emerald-200 via-teal-400 to-cyan-600",
  };
  return (
    <span
      className={`select-none bg-gradient-to-b ${
        rankColors[cell.id] ?? "from-amber-200 to-amber-500"
      } bg-clip-text text-3xl sm:text-4xl md:text-5xl font-black tracking-tighter text-transparent transition-transform duration-200 ${glowCls}`}
      style={{ WebkitTextStroke: "1px rgba(255,255,255,0.28)" }}
    >
      {cell.id}
    </span>
  );
});

export default function NeonTreasuresSlot({ game }: { game: GameItem }) {
  const {
    balance,
    currency,
    setCurrency,
    currencyInfo,
    user,
    deductBalance,
    addBalance,
    recordSpinStats,
    canUseBonusBuy,
    setDepositModalOpen,
    setAuthModalOpen,
  } = useCasino();

  const betSteps = useMemo(
    () => BET_STEPS_BY_CURRENCY[currency] ?? BET_STEPS_BY_CURRENCY.USD,
    [currency]
  );
  const [betIndex, setBetIndex] = useState(3);
  const currentBet = betSteps[Math.min(betIndex, betSteps.length - 1)] ?? betSteps[0];

  const [grid, setGrid] = useState<NTCell[][]>(() => generateNTGrid(false));
  const [spinningReels, setSpinningReels] = useState<boolean[]>([false, false, false, false, false]);
  const [bouncingReels, setBouncingReels] = useState<boolean[]>([false, false, false, false, false]);
  const [isSpinning, setIsSpinning] = useState(false);

  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [lastWin, setLastWin] = useState(0);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Free Spins + Collector + WILD trail state
  const [fsActive, setFsActive] = useState(false);
  const [fsRemaining, setFsRemaining] = useState(0);
  const [fsTotalWin, setFsTotalWin] = useState(0);
  const [fsWildsCollected, setFsWildsCollected] = useState(0); // 0..12
  const [fsStage, setFsStage] = useState(0); // 0=1x, 1=2x, 2=3x, 3=10x
  const [fsQueuedRetriggers, setFsQueuedRetriggers] = useState(0); // count of pending +10 FS stages
  const [highVoltageFlash, setHighVoltageFlash] = useState(false);

  // Controls & Modals
  const [soundOn, setSoundOn] = useState(true);
  const [turbo, setTurbo] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [rulesTab, setRulesTab] = useState<"rules" | "paytable" | "lines" | "features">("rules");
  const [bonusBuyOpen, setBonusBuyOpen] = useState(false);
  const [selectedBuyTier, setSelectedBuyTier] = useState<(typeof BONUS_BUY_TIERS)[number] | null>(
    null
  );
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const fsStorageKey = useMemo(
    () => `gameru_nt_fs_${user.isLoggedIn ? user.id : "guest"}`,
    [user.isLoggedIn, user.id]
  );

  // Restore unfinished Free Spins after reload
  useEffect(() => {
    try {
      const raw = localStorage.getItem(fsStorageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        fsActive?: boolean;
        fsRemaining?: number;
        fsTotalWin?: number;
        fsWildsCollected?: number;
        fsStage?: number;
        fsQueuedRetriggers?: number;
        betIndex?: number;
      };
      if (saved.fsActive && (saved.fsRemaining ?? 0) > 0) {
        setFsActive(true);
        setFsRemaining(saved.fsRemaining ?? 0);
        setFsTotalWin(saved.fsTotalWin ?? 0);
        setFsWildsCollected(saved.fsWildsCollected ?? 0);
        setFsStage(saved.fsStage ?? 0);
        setFsQueuedRetriggers(saved.fsQueuedRetriggers ?? 0);
        if (typeof saved.betIndex === "number") setBetIndex(saved.betIndex);
      }
    } catch {
      // ignore
    }
  }, [fsStorageKey]);

  // Persist Free Spins state
  useEffect(() => {
    try {
      if (fsActive && fsRemaining > 0) {
        localStorage.setItem(
          fsStorageKey,
          JSON.stringify({
            fsActive,
            fsRemaining,
            fsTotalWin,
            fsWildsCollected,
            fsStage,
            fsQueuedRetriggers,
            betIndex,
          })
        );
      } else {
        localStorage.removeItem(fsStorageKey);
      }
    } catch {
      // ignore
    }
  }, [
    fsStorageKey,
    fsActive,
    fsRemaining,
    fsTotalWin,
    fsWildsCollected,
    fsStage,
    fsQueuedRetriggers,
    betIndex,
  ]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCurrencyMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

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

  const runSpin = useCallback(
    (forcedBonusScatters = 0, preDeducted = false) => {
      if (isSpinning) return;

      if (!user.isLoggedIn) {
        setAutoSpin(false);
        setAuthModalOpen(true);
        return;
      }

      const inFS = fsActive && fsRemaining > 0 && forcedBonusScatters === 0;

      if (!inFS && !preDeducted) {
        const ok = deductBalance(currentBet, "bet");
        if (!ok) {
          setAutoSpin(false);
          setDepositModalOpen(true);
          return;
        }
      }

      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];

      setIsSpinning(true);
      setWinningCells(new Set());
      setLastWin(0);
      setBannerMsg(null);
      setHighVoltageFlash(false);
      setSpinningReels([true, true, true, true, true]);
      setBouncingReels([false, false, false, false, false]);
      if (soundOn) playNeonTone(270, 0.08, 0.04, "sine");

      const rawGrid = generateNTGrid(inFS, forcedBonusScatters);

      // Determine sequential reel stop timings
      const baseStep = turbo ? 95 : 185;
      const firstStop = turbo ? 140 : 320;
      const delays = [0, 1, 2, 3, 4].map((i) => firstStop + i * baseStep);

      [0, 1, 2, 3, 4].forEach((colIdx) => {
        const t = setTimeout(() => {
          setGrid((prev) => {
            const next = [...prev];
            next[colIdx] = rawGrid[colIdx];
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
          if (soundOn) playNeonTone(190 + colIdx * 48, 0.06, 0.045, "triangle");

          const clr = setTimeout(() => {
            setBouncingReels((prev) => {
              const next = [...prev];
              next[colIdx] = false;
              return next;
            });
          }, 260);
          timersRef.current.push(clr);

          // Final reel landed -> evaluate outcome
          if (colIdx === 4) {
            let finalGrid = rawGrid.map((col) => col.map((c) => ({ ...c })));
            const lineEval = evaluate10Lines(finalGrid, currentBet);
            let spinWin = lineEval.totalLineWin;
            const winCells = new Set<string>(lineEval.winningCells);

            if (!inFS) {
              // Base Game: count SCATTERs
              let scatterCount = 0;
              const scatterCoords: string[] = [];
              for (let c = 0; c < 5; c++) {
                for (let r = 0; r < 3; r++) {
                  if (finalGrid[c][r].id === "SCATTER") {
                    scatterCount++;
                    scatterCoords.push(`${c}-${r}`);
                  }
                }
              }

              if (spinWin > 0) {
                addBalance(spinWin);
                recordSpinStats(spinWin, game.title, game.slug);
                setLastWin(spinWin);
                setWinningCells(winCells);
                if (soundOn) {
                  playNeonTone(523, 0.12, 0.055, "triangle");
                  const s2 = setTimeout(() => playNeonTone(659, 0.16, 0.06, "triangle"), 110);
                  timersRef.current.push(s2);
                }
              } else {
                recordSpinStats(0, game.title, game.slug);
              }

              if (scatterCount >= 3) {
                const awardedFs = scatterCount >= 5 ? 20 : scatterCount === 4 ? 15 : 10;
                scatterCoords.forEach((k) => winCells.add(k));
                setWinningCells(new Set(winCells));
                setFsActive(true);
                setFsRemaining(awardedFs);
                setFsTotalWin(0);
                setFsWildsCollected(0);
                setFsStage(0);
                setFsQueuedRetriggers(0);
                setAutoSpin(false);
                setBannerMsg(`FREE SPINS! Выпало ${scatterCount} SCATTER → ${awardedFs} FS`);
                if (soundOn) {
                  playNeonTone(587, 0.15, 0.07, "triangle");
                  const b2 = setTimeout(() => playNeonTone(880, 0.25, 0.07, "triangle"), 130);
                  timersRef.current.push(b2);
                }
              }

              setIsSpinning(false);
              return;
            }

            // FREE SPINS MODE: WILD Collector, High Voltage, Retriggers, 10,000x Max Win Cap
            const wildCoords: [number, number][] = [];
            let skylineCoords: [number, number][] = [];

            for (let c = 0; c < 5; c++) {
              for (let r = 0; r < 3; r++) {
                if (finalGrid[c][r].id === "WILD") wildCoords.push([c, r]);
                if (finalGrid[c][r].id === "SKYLINE") skylineCoords.push([c, r]);
              }
            }

            // HIGH VOLTAGE: losing FS spin with >=1 WILD and 0 SKYLINE -> transform 3..6 non-WILD symbols into SKYLINE
            let triggeredHV = false;
            if (spinWin === 0 && wildCoords.length > 0 && skylineCoords.length === 0) {
              const candidates: [number, number][] = [];
              for (let c = 0; c < 5; c++) {
                for (let r = 0; r < 3; r++) {
                  if (finalGrid[c][r].id !== "WILD") candidates.push([c, r]);
                }
              }
              const countToTransform = Math.min(
                candidates.length,
                3 + Math.floor(Math.random() * 4) // 3..6
              );
              const chosen = candidates
                .sort(() => Math.random() - 0.5)
                .slice(0, countToTransform);
              for (const [c, r] of chosen) {
                finalGrid[c][r] = {
                  id: "SKYLINE",
                  skylineMult: rollSkylineValue(),
                  highVoltage: true,
                };
              }
              skylineCoords = chosen;
              triggeredHV = true;
              setGrid(finalGrid);
              setHighVoltageFlash(true);
            }

            // COLLECTOR: each WILD collects ALL SKYLINE money values × active stage multiplier
            const collectorMult = getStageMultiplier(fsStage);
            let collectorWin = 0;
            if (wildCoords.length > 0 && skylineCoords.length > 0) {
              let skylineSumMult = 0;
              for (const [c, r] of skylineCoords) {
                skylineSumMult += finalGrid[c][r].skylineMult ?? 2;
                winCells.add(`${c}-${r}`);
              }
              for (const [c, r] of wildCoords) {
                winCells.add(`${c}-${r}`);
              }
              collectorWin = round2(
                currentBet * skylineSumMult * wildCoords.length * collectorMult
              );
              spinWin = round2(spinWin + collectorWin);
            }

            // Apply 10,000x max win cap across the entire Free Spins round
            const maxCap = round2(currentBet * MAX_WIN_MULT);
            let hitMaxCap = false;
            let effectiveCredit = spinWin;
            if (fsTotalWin + spinWin >= maxCap) {
              effectiveCredit = Math.max(0, round2(maxCap - fsTotalWin));
              hitMaxCap = true;
            }

            const newFsTotal = round2(fsTotalWin + effectiveCredit);
            if (effectiveCredit > 0) {
              addBalance(effectiveCredit);
              recordSpinStats(effectiveCredit, game.title, game.slug);
              setLastWin(effectiveCredit);
              setWinningCells(winCells);
              if (soundOn) {
                playNeonTone(620, 0.14, 0.06, "triangle");
                const f2 = setTimeout(() => playNeonTone(930, 0.2, 0.065, "triangle"), 110);
                timersRef.current.push(f2);
              }
            } else {
              recordSpinStats(0, game.title, game.slug);
            }

            // Track WILD progress (every 4th WILD up to 12 queues +10 FS at x2 -> x3 -> x10)
            const prevCompletedMilestones = Math.min(3, Math.floor(fsWildsCollected / 4));
            const nextWilds = Math.min(12, fsWildsCollected + wildCoords.length);
            const nextCompletedMilestones = Math.min(3, Math.floor(nextWilds / 4));
            const newlyUnlockedStages = Math.max(
              0,
              nextCompletedMilestones - prevCompletedMilestones
            );

            setFsWildsCollected(nextWilds);
            setFsTotalWin(newFsTotal);

            if (triggeredHV && collectorWin > 0) {
              setBannerMsg(
                `HIGH VOLTAGE! Превращено ${skylineCoords.length} Skyline • Collector +${formatMoney(
                  collectorWin
                )}`
              );
            } else if (collectorWin > 0) {
              setBannerMsg(
                `COLLECTOR ×${collectorMult}! ${wildCoords.length} WILD собрали +${formatMoney(
                  collectorWin
                )}`
              );
            }

            if (hitMaxCap) {
              setFsActive(false);
              setFsRemaining(0);
              setFsQueuedRetriggers(0);
              setAutoSpin(false);
              setBannerMsg(
                `МАКСИМАЛЬНЫЙ ВЫИГРЫШ 10 000x (${formatMoney(
                  maxCap
                )})! Раунд Free Spins завершён.`
              );
              setIsSpinning(false);
              return;
            }

            const nextRemaining = fsRemaining - 1;
            const totalQueued = fsQueuedRetriggers + newlyUnlockedStages;

            if (nextRemaining > 0) {
              setFsRemaining(nextRemaining);
              setFsQueuedRetriggers(totalQueued);
            } else if (totalQueued > 0) {
              // Advance to next retriggered +10 FS stage (x2 -> x3 -> x10)
              const nextStage = Math.min(3, fsStage + 1);
              setFsStage(nextStage);
              setFsRemaining(10);
              setFsQueuedRetriggers(totalQueued - 1);
              setBannerMsg(
                `РЕТРИГГЕР! +10 Free Spins • Множитель Collector x${getStageMultiplier(
                  nextStage
                )}!`
              );
            } else {
              // Free Spins round finished
              setFsActive(false);
              setFsRemaining(0);
              setFsQueuedRetriggers(0);
              setAutoSpin(false);
              setBannerMsg(
                `Free Spins завершены! Итоговый выигрыш: ${formatMoney(newFsTotal)}`
              );
            }

            setIsSpinning(false);
          }
        }, delays[colIdx]);
        timersRef.current.push(t);
      });
    },
    [
      isSpinning,
      user.isLoggedIn,
      fsActive,
      fsRemaining,
      fsTotalWin,
      fsWildsCollected,
      fsStage,
      fsQueuedRetriggers,
      currentBet,
      deductBalance,
      addBalance,
      recordSpinStats,
      game.title,
      game.slug,
      soundOn,
      turbo,
      formatMoney,
      setAuthModalOpen,
      setDepositModalOpen,
    ]
  );

  // Auto-spin (and automatic FS progression if autoSpin enabled)
  useEffect(() => {
    if (!autoSpin || isSpinning) return;
    const delay = turbo ? 360 : 760;
    const t = setTimeout(() => runSpin(0, false), delay);
    return () => clearTimeout(t);
  }, [autoSpin, isSpinning, turbo, runSpin]);

  // Space / Enter shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (rulesOpen || bonusBuyOpen) {
        if (e.key === "Escape") {
          setRulesOpen(false);
          setBonusBuyOpen(false);
          setSelectedBuyTier(null);
        }
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (!isSpinning) runSpin(0, false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSpinning, runSpin, rulesOpen, bonusBuyOpen]);

  const handleConfirmBonusBuy = () => {
    if (!selectedBuyTier || isSpinning || fsActive) return;
    if (!user.isLoggedIn) {
      setBonusBuyOpen(false);
      setSelectedBuyTier(null);
      setAuthModalOpen(true);
      return;
    }
    const cost = round2(currentBet * selectedBuyTier.costMult);
    const buyCheck = canUseBonusBuy(cost);
    if (!buyCheck.ok) {
      setBannerMsg(
        buyCheck.reason || "Покупка бонуса недоступна при активных бонусных средствах FS."
      );
      setBonusBuyOpen(false);
      setSelectedBuyTier(null);
      return;
    }
    const ok = deductBalance(cost, "bet");
    if (!ok) {
      setBonusBuyOpen(false);
      setSelectedBuyTier(null);
      setDepositModalOpen(true);
      return;
    }
    const scatters = selectedBuyTier.scatterCount;
    setBonusBuyOpen(false);
    setSelectedBuyTier(null);
    runSpin(scatters, true);
  };

  const minBuyCost = round2(currentBet * BONUS_BUY_TIERS[0].costMult);
  const canOpenBonusBuy =
    !fsActive &&
    !isSpinning &&
    (!user.isLoggedIn || (balance >= minBuyCost && canUseBonusBuy(minBuyCost).ok));

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#070b1a] text-slate-100 select-none">
      {/* Ambient Royal Navy + Neon Magenta/Gold Backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 20% 15%, rgba(192,38,211,0.16) 0%, transparent 45%), radial-gradient(circle at 80% 20%, rgba(56,189,248,0.16) 0%, transparent 45%), radial-gradient(circle at 50% 60%, rgba(251,191,36,0.10) 0%, #070b1a 75%)",
        }}
      />

      {/* Top Slim Bar */}
      <header className="relative z-20 flex h-14 sm:h-16 w-full items-center justify-between gap-2 border-b border-amber-400/20 bg-[#080e22]/95 px-3 sm:px-5">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/30 bg-[#0e1938] px-3 text-xs font-extrabold text-amber-200 transition hover:border-amber-300"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Каталог</span>
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-xs sm:text-base font-black uppercase tracking-wider bg-gradient-to-r from-amber-200 via-fuchsia-300 to-cyan-300 bg-clip-text text-transparent">
              NEON TREASURES
            </h1>
            <p className="hidden sm:block text-[10px] font-semibold text-slate-400">
              5×3 • 10 линий выплат • Collector &amp; High Voltage • RTP 95.98%
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setCurrencyMenuOpen((v) => !v)}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/30 bg-[#0e1938] px-2.5 text-xs font-black text-amber-300 cursor-pointer"
            >
              <Wallet className="h-3.5 w-3.5 text-amber-400" />
              <span className="tabular-nums">{formatMoney(balance)}</span>
              <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
            </button>
            {currencyMenuOpen && (
              <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-44 rounded-2xl border border-amber-400/35 bg-[#0b132a] p-1.5 shadow-2xl">
                {CURRENCY_LIST.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setCurrency(item.code);
                      setCurrencyMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold cursor-pointer ${
                      item.code === currency
                        ? "bg-amber-400/15 text-amber-300"
                        : "text-slate-200 hover:bg-white/5"
                    }`}
                  >
                    <span>
                      {item.code} ({item.symbol})
                    </span>
                    {item.code === currency && <Check className="h-3.5 w-3.5 text-amber-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDepositModalOpen(true)}
            className="hidden sm:inline-flex h-9 items-center justify-center rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-3.5 text-[11px] font-black uppercase tracking-wider text-slate-950 cursor-pointer"
          >
            Депозит
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-3 px-2.5 py-3 sm:px-5 sm:py-4">
        {/* Active Free Spins HUD: FS Counter + WILD Collector Progress Trail (x2 / x3 / x10) */}
        {fsActive && (
          <div className="w-full max-w-[780px] rounded-2xl border-2 border-fuchsia-400/60 bg-gradient-to-r from-[#1a1038]/95 via-[#0e1638]/95 to-[#102642]/95 px-3.5 py-2.5 shadow-[0_0_30px_rgba(192,38,211,0.3)]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-gradient-to-r from-amber-400 to-fuchsia-500 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-950">
                  FREE SPINS: {fsRemaining}
                </span>
                <span className="font-black text-cyan-300">
                  Collector: x{getStageMultiplier(fsStage)}
                </span>
                {fsQueuedRetriggers > 0 && (
                  <span className="rounded-md border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                    +{fsQueuedRetriggers * 10} FS в очереди
                  </span>
                )}
              </div>
              <span className="font-black tabular-nums text-amber-300">
                Выигрыш FS: {formatMoney(fsTotalWin)}
              </span>
            </div>

            {/* 12-step WILD progress trail: 4->x2, 8->x3, 12->x10 */}
            <div className="mt-2 flex items-center gap-2">
              <span className="text-[10px] font-black uppercase text-amber-200 shrink-0">
                WILD {fsWildsCollected}/12
              </span>
              <div className="grid flex-1 grid-cols-12 gap-1">
                {Array.from({ length: 12 }).map((_, idx) => {
                  const filled = idx < fsWildsCollected;
                  const milestone = idx === 3 ? "x2" : idx === 7 ? "x3" : idx === 11 ? "x10" : null;
                  return (
                    <div
                      key={idx}
                      className={`relative flex h-4 items-center justify-center rounded text-[8px] font-black ${
                        filled
                          ? "bg-gradient-to-r from-amber-400 to-fuchsia-400 text-slate-950 shadow-[0_0_8px_rgba(251,191,36,0.7)]"
                          : "border border-white/15 bg-[#070d1f] text-slate-400"
                      }`}
                    >
                      {milestone ?? ""}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Event Banner (Collector / High Voltage / Retrigger / Max Win) */}
        {bannerMsg && (
          <div className="w-full max-w-[780px] rounded-2xl border border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-fuchsia-500/20 to-cyan-500/20 px-4 py-2 text-center text-xs sm:text-sm font-black text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.28)]">
            {bannerMsg}
          </div>
        )}

        {/* Ornate Royal Gold 5×3 Reel Frame (NO bottom text strip inside the frame) */}
        <div
          className={`relative w-full max-w-[780px] rounded-[26px] border-[3px] p-2.5 sm:p-4 transition-shadow duration-300 ${
            highVoltageFlash
              ? "border-cyan-300 bg-[#0b1a3b] shadow-[0_0_55px_rgba(34,211,238,0.65)]"
              : fsActive
              ? "border-fuchsia-400/80 bg-gradient-to-b from-[#17123a] via-[#0d1433] to-[#080d21] shadow-[0_20px_70px_rgba(0,0,0,0.85),0_0_45px_rgba(192,38,211,0.3)]"
              : "border-amber-400/75 bg-gradient-to-b from-[#142047] via-[#0c1430] to-[#070b1a] shadow-[0_20px_70px_rgba(0,0,0,0.85),0_0_40px_rgba(251,191,36,0.22)]"
          }`}
        >
          <div className="relative overflow-hidden rounded-2xl border-2 border-amber-500/50 bg-[#050916]/95 p-1.5 sm:p-2.5 shadow-[inset_0_0_32px_rgba(0,0,0,0.92)]">
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
              {[0, 1, 2, 3, 4].map((colIdx) => {
                const isColSpinning = spinningReels[colIdx];
                const isColBouncing = bouncingReels[colIdx];
                return (
                  <div
                    key={colIdx}
                    className={`flex flex-col justify-between overflow-hidden rounded-xl border border-amber-400/15 bg-gradient-to-b from-[#060b1c] via-[#0c1636] to-[#060b1c] py-1 ${
                      isColSpinning
                        ? "animate-reel-spin"
                        : isColBouncing
                        ? "animate-reel-stop-bounce"
                        : ""
                    }`}
                  >
                    {[0, 1, 2].map((rowIdx) => {
                      const cell = grid[colIdx][rowIdx];
                      const isWin = winningCells.has(`${colIdx}-${rowIdx}`);
                      return (
                        <div
                          key={rowIdx}
                          className="flex h-[74px] sm:h-[96px] md:h-[112px] items-center justify-center p-1 sm:p-1.5"
                        >
                          <NeonSymbolGraphic
                            cell={cell}
                            bet={currentBet}
                            symbolCurrency={currencyInfo.symbol}
                            isWin={isWin}
                          />
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Unified Royal Control Bar */}
      <footer className="relative z-20 border-t border-amber-400/25 bg-[#080f24]/95 px-3 py-2.5 sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2.5">
          {/* Left: Info (i), Sound, Bonus Buy, Balance & Bet */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              aria-label="Правила игры"
              title="Правила игры и справка"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/35 bg-[#0f1b3c] text-amber-300 transition hover:border-amber-300 cursor-pointer"
            >
              <Info className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              aria-label={soundOn ? "Выключить звук" : "Включить звук"}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-[#0f1b3c] text-amber-200 cursor-pointer"
            >
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
            </button>

            {/* 3-Tier Bonus Buy Button (disabled in FS or insufficient funds) */}
            <button
              type="button"
              disabled={!canOpenBonusBuy}
              onClick={() => setBonusBuyOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300/60 bg-gradient-to-r from-amber-500/25 via-fuchsia-500/20 to-amber-500/25 px-3 text-[11px] font-black uppercase tracking-wider text-amber-200 transition hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-amber-300" />
              <span>КУПИТЬ БОНУС</span>
            </button>

            <div className="hidden lg:flex items-center gap-3 pl-2">
              <div>
                <p className="text-[9px] font-bold uppercase text-slate-400">СТАВКА</p>
                <p className="text-sm font-black tabular-nums text-white">
                  {formatMoney(currentBet)}
                </p>
              </div>
              {lastWin > 0 && (
                <>
                  <div className="h-7 w-px bg-white/10" />
                  <div>
                    <p className="text-[9px] font-bold uppercase text-emerald-400">ВЫИГРЫШ</p>
                    <p className="text-sm font-black tabular-nums text-emerald-300">
                      +{formatMoney(lastWin)}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right: Bet - / Auto / Spin / Turbo / Bet + */}
          <div className="flex items-center gap-2 ml-auto">
            <div className="flex flex-col items-end mr-1 lg:hidden">
              <span className="text-[9px] font-bold uppercase text-slate-400">СТАВКА</span>
              <span className="text-xs font-black tabular-nums text-amber-300">
                {formatMoney(currentBet)}
              </span>
            </div>

            <button
              type="button"
              disabled={isSpinning || fsActive || betIndex <= 0}
              onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
              aria-label="Уменьшить ставку"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-400/45 bg-[#0f1b3c] text-amber-300 disabled:opacity-35 cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              aria-label="Автоспин"
              title="Автоспин"
              className={`flex h-11 w-11 items-center justify-center bg-transparent border-0 transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer ${
                autoSpin ? "drop-shadow-[0_0_16px_rgba(244,63,94,0.9)]" : "opacity-90"
              }`}
            >
              <img
                src="/buttons/btn_auto.png"
                alt="Автоспин"
                draggable={false}
                className="h-full w-full object-contain pointer-events-none select-none"
              />
            </button>

            <button
              type="button"
              disabled={isSpinning}
              onClick={() => runSpin(0, false)}
              aria-label="Спин"
              title="Спин (Пробел)"
              className={`flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center bg-transparent border-0 transition-transform duration-150 ${
                isSpinning
                  ? "opacity-75 scale-95 cursor-wait"
                  : "hover:scale-105 active:scale-95 cursor-pointer"
              }`}
            >
              <img
                src="/buttons/btn_spin.png"
                alt="Спин"
                draggable={false}
                className={`h-full w-full object-contain drop-shadow-[0_0_18px_rgba(251,191,36,0.55)] pointer-events-none select-none ${
                  isSpinning ? "animate-spin" : ""
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setTurbo((v) => !v)}
              aria-label="Турбо"
              title="Турбо режим"
              className={`flex h-11 w-11 items-center justify-center bg-transparent border-0 transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer ${
                turbo ? "drop-shadow-[0_0_16px_rgba(251,191,36,0.95)] scale-105" : "opacity-80"
              }`}
            >
              <img
                src="/buttons/btn_turbo.png"
                alt="Турбо"
                draggable={false}
                className="h-full w-full object-contain pointer-events-none select-none"
              />
            </button>

            <button
              type="button"
              disabled={isSpinning || fsActive || betIndex >= betSteps.length - 1}
              onClick={() => setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))}
              aria-label="Увеличить ставку"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-400/45 bg-[#0f1b3c] text-amber-300 disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </footer>

      {/* 3-Tier Bonus Buy Modal (50x / 92x / 140x + ДА/НЕТ confirmation) */}
      {bonusBuyOpen && (
        <div
          onClick={() => {
            setBonusBuyOpen(false);
            setSelectedBuyTier(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl border-2 border-amber-400/60 bg-gradient-to-b from-[#131d3f] via-[#0c132b] to-[#070b1a] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
          >
            <div className="flex items-center justify-between border-b border-amber-400/20 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-300" />
                <h2 className="text-base font-black uppercase tracking-wider text-amber-300">
                  ПОКУПКА БОНУСА
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBonusBuyOpen(false);
                  setSelectedBuyTier(null);
                }}
                aria-label="Закрыть"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedBuyTier ? (
              <div className="mt-4 space-y-4 text-center">
                <img
                  src="/symbols/neon-treasures/bonus_scatter.png"
                  alt="SCATTER"
                  className="mx-auto h-20 w-20 object-contain drop-shadow-[0_0_20px_rgba(251,191,36,0.7)]"
                />
                <div>
                  <p className="text-base font-black text-white">{selectedBuyTier.label}</p>
                  <p className="mt-1 text-xs text-slate-300">
                    Гарантирован спин с{" "}
                    <strong className="text-amber-300">{selectedBuyTier.scatterCount} SCATTER</strong>{" "}
                    по ставке {formatMoney(currentBet)}
                  </p>
                  <p className="mt-2 text-lg font-black text-amber-300">
                    Стоимость ({selectedBuyTier.costMult}x):{" "}
                    {formatMoney(round2(currentBet * selectedBuyTier.costMult))}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedBuyTier(null)}
                    className="h-11 rounded-2xl border border-white/15 bg-white/5 text-xs font-black uppercase tracking-wider text-slate-200 cursor-pointer"
                  >
                    НЕТ
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmBonusBuy}
                    className="glow-gold h-11 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 text-xs font-black uppercase tracking-wider text-slate-950 cursor-pointer"
                  >
                    ДА
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                <p className="text-xs text-slate-300">
                  Выберите пакет Free Spins для текущей ставки{" "}
                  <strong className="text-amber-300">{formatMoney(currentBet)}</strong>:
                </p>
                {BONUS_BUY_TIERS.map((tier) => {
                  const cost = round2(currentBet * tier.costMult);
                  const affordable = !user.isLoggedIn || balance >= cost;
                  return (
                    <button
                      key={tier.fs}
                      type="button"
                      disabled={!affordable}
                      onClick={() => setSelectedBuyTier(tier)}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-[#0a132c] px-4 py-3 text-left transition hover:border-amber-300 hover:bg-[#111f45] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <div>
                        <p className="text-sm font-black text-white">{tier.label}</p>
                        <p className="text-[11px] text-slate-400">
                          {tier.scatterCount} SCATTER • {tier.costMult}x ставки • RTP {tier.rtp}
                        </p>
                      </div>
                      <span className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-3 py-1.5 text-xs font-black tabular-nums text-slate-950">
                        {formatMoney(cost)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Comprehensive Russian Rules & Help Modal */}
      {rulesOpen && (
        <div
          onClick={() => setRulesOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-2 border-amber-400/55 bg-gradient-to-b from-[#121e42] via-[#0b132b] to-[#070b1a] shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
          >
            <div className="flex items-center justify-between border-b border-amber-400/20 px-5 py-4">
              <div>
                <h2 className="text-base sm:text-lg font-black uppercase tracking-wider text-amber-300">
                  ПРАВИЛА ИГРЫ • СПРАВКА
                </h2>
                <p className="text-[11px] font-semibold text-slate-400">
                  NEON TREASURES • 5×3 • 10 фиксированных линий выплат
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                aria-label="Закрыть справку"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-4 gap-1.5 border-b border-white/10 bg-[#080f24] px-4 py-2.5 text-[11px] font-black">
              {(
                [
                  { id: "rules", label: "Правила" },
                  { id: "paytable", label: "Выплаты" },
                  { id: "lines", label: "10 линий" },
                  { id: "features", label: "Бонусы" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRulesTab(tab.id)}
                  className={`rounded-xl py-1.5 uppercase tracking-wider cursor-pointer ${
                    rulesTab === tab.id
                      ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950"
                      : "text-slate-300 hover:bg-white/5"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5 text-xs text-slate-200 leading-relaxed">
              {rulesTab === "rules" && (
                <>
                  <div className="rounded-2xl border border-amber-400/25 bg-[#070e22]/85 p-3.5 space-y-1.5">
                    <h3 className="font-black uppercase text-amber-300">Основные правила</h3>
                    <p>
                      Видеослот <strong>NEON TREASURES</strong> имеет 5 барабанов, 3 ряда и{" "}
                      <strong>10 фиксированных линий выплат</strong>. Выигрышные комбинации
                      формируются последовательно слева направо от крайнего левого барабана.
                    </p>
                    <p>
                      По каждой линии выплачивается только наибольший выигрыш. Одновременные
                      выигрыши на разных линиях суммируются. Выигрыш по линии равен коэффициенту
                      комбинации, умноженному на общую ставку.
                    </p>
                    <p>
                      <strong>Максимальный выигрыш во Free Spins ограничен 10 000x ставки</strong>:
                      при достижении лимита раунд немедленно завершается, выигрыш начисляется, а
                      оставшиеся вращения сгорают. При сбое все выплаты и раунды аннулируются.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-amber-400/25 bg-[#070e22]/85 p-3.5 space-y-1.5">
                    <h3 className="font-black uppercase text-amber-300">Управление и ГСЧ (RNG)</h3>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      <li>
                        <strong>Спин / Пробел / Enter</strong> — запуск вращения;{" "}
                        <strong>Ставка (− / +)</strong> — выбор ставки; <strong>Автоспин</strong> и{" "}
                        <strong>Турбо</strong> — автоматические и ускоренные спины.
                      </li>
                      <li>
                        Все исходы определяются сертифицированным генератором случайных чисел (RNG).
                      </li>
                      <li>
                        <strong>Теоретический RTP:</strong> <strong>95.98%</strong> (обычная игра);{" "}
                        <strong>95.68%</strong> (покупка 10 FS за 50x); <strong>95.89%</strong>{" "}
                        (покупка 15 FS за 92x); <strong>95.73%</strong> (покупка 20 FS за 140x).
                      </li>
                    </ul>
                  </div>
                </>
              )}

              {rulesTab === "paytable" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      "WILD",
                      "DIAMOND",
                      "HORSESHOE",
                      "BELL",
                      "CLOVER",
                      "SKYLINE",
                      "A",
                      "K",
                      "Q",
                      "J",
                      "10",
                    ] as NTSymbolId[]
                  ).map((id) => {
                    const entry = PAYTABLE[id];
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/20 bg-[#070e22]/90 px-3 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-10 w-10 shrink-0 flex items-center justify-center">
                            <NeonSymbolGraphic
                              cell={{ id }}
                              bet={currentBet}
                              symbolCurrency={currencyInfo.symbol}
                              isWin={false}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-black text-white">{entry.name}</p>
                            <p className="text-[10px] text-slate-400">
                              {entry.pay2 ? `2×: ${entry.pay2}x • ` : ""}
                              3×: {entry.pay3}x • 4×: {entry.pay4}x • 5×: {entry.pay5}x
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-black tabular-nums text-amber-300">
                          {formatMoney(round2(currentBet * entry.pay5))}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {rulesTab === "lines" && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {PAYLINES_10.map((line, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-amber-400/25 bg-[#070e22] p-2 text-center"
                    >
                      <p className="mb-1.5 text-[10px] font-black text-amber-300">
                        Линия {idx + 1}
                      </p>
                      <div className="grid grid-cols-5 gap-1">
                        {[0, 1, 2].map((r) =>
                          [0, 1, 2, 3, 4].map((c) => {
                            const active = line[c] === r;
                            return (
                              <span
                                key={`${r}-${c}`}
                                className={`h-2.5 rounded-sm ${
                                  active ? "bg-amber-400" : "bg-white/10"
                                }`}
                              />
                            );
                          })
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {rulesTab === "features" && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-amber-400/25 bg-[#070e22]/85 p-3.5 space-y-1.5">
                    <h3 className="font-black uppercase text-amber-300">
                      SCATTER и запуск Free Spins
                    </h3>
                    <p>
                      <strong>SCATTER</strong> появляется только в основной игре на любых барабанах:
                      3 Scatter = <strong>10 Free Spins</strong>, 4 Scatter ={" "}
                      <strong>15 Free Spins</strong>, 5 Scatter = <strong>20 Free Spins</strong>.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-fuchsia-400/30 bg-[#070e22]/85 p-3.5 space-y-1.5">
                    <h3 className="font-black uppercase text-fuchsia-300">
                      Механика Collector и прогресс WILD
                    </h3>
                    <p>
                      Во Free Spins символы <strong>Skyline</strong> получают случайные денежные
                      значения: <strong>{SKYLINE_VALUES.map((v) => `${v}x`).join(", ")}</strong>{" "}
                      ставки. При одновременном выпадении минимум 1 <strong>WILD</strong> и 1{" "}
                      <strong>Skyline</strong> каждый WILD собирает сумму всех Skyline на поле.
                    </p>
                    <p>
                      Каждый 4-й выпавший <strong>WILD</strong> начисляет{" "}
                      <strong>+10 Free Spins</strong> с повышенным множителем Collector: 4 WILD →{" "}
                      <strong>x2</strong>, 8 WILD → <strong>x3</strong>, 12 WILD →{" "}
                      <strong>x10</strong> (финальные доп. FS).
                    </p>
                  </div>

                  <div className="rounded-2xl border border-cyan-400/30 bg-[#070e22]/85 p-3.5 space-y-1.5">
                    <h3 className="font-black uppercase text-cyan-300 flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5" />
                      High Voltage и Покупка бонуса
                    </h3>
                    <p>
                      <strong>High Voltage:</strong> если после проигрышного спина во Free Spins на
                      поле есть хотя бы 1 WILD, но нет ни одного Skyline, от <strong>3 до 6</strong>{" "}
                      обычных символов превращаются в Skyline с мгновенным сбором Collector.
                    </p>
                    <p>
                      <strong>Покупка бонуса:</strong> 10 FS за <strong>50x</strong>, 15 FS за{" "}
                      <strong>92x</strong>, 20 FS за <strong>140x</strong> от общей ставки.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
