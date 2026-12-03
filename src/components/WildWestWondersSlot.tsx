"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Home,
  Info,
  Volume2,
  VolumeX,
  Settings,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Minus,
  Plus,
  Sparkles,
  Coins,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";
import BonusBuyConfirmModal from "@/components/BonusBuyConfirmModal";

type WWSymbolId =
  | "cowboy_gold"
  | "cowboy_black"
  | "cowgirl_white"
  | "lady_purple"
  | "gold_bags"
  | "revolvers"
  | "card_a"
  | "card_k"
  | "card_q"
  | "card_j"
  | "card_10"
  | "wild"
  | "scatter";

interface WWSymbolDef {
  id: WWSymbolId;
  label: string;
  shortLabel: string;
  glyph: string;
  imageSrc: string;
  subGlyph?: string;
  /** Multipliers relative to total bet (at $2.00 bet: 20x = $40.00, 0.1x = $0.20) */
  pay3: number;
  pay4: number;
  pay5: number;
  gradient: string;
  border: string;
  textColor: string;
  isWild?: boolean;
  isScatter?: boolean;
}

const OVERLAY_STAR_SRC = "/symbols/wild-west-wonders/overlay_star.png";

const WW_SYMBOLS: Record<WWSymbolId, WWSymbolDef> = {
  cowboy_gold: {
    id: "cowboy_gold",
    label: "Ковбой в шляпе и бандане",
    shortLabel: "ШЕРИФ",
    glyph: "🤠",
    imageSrc: "/symbols/wild-west-wonders/cowboy_gold.png",
    subGlyph: "⭐",
    pay5: 20.0, // $40.00 @ $2
    pay4: 5.0, // $10.00 @ $2
    pay3: 1.5, // $3.00 @ $2
    gradient: "from-[#1a2a1e] via-[#131d17] to-[#0a0f12]",
    border: "border-amber-400/55",
    textColor: "text-amber-200",
  },
  cowboy_black: {
    id: "cowboy_black",
    label: "Ковбой в чёрной шляпе",
    shortLabel: "СТРЕЛОК",
    glyph: "🎩",
    imageSrc: "/symbols/wild-west-wonders/cowboy_black.png",
    subGlyph: "🔫",
    pay5: 12.5, // $25.00 @ $2
    pay4: 3.75, // $7.50 @ $2
    pay3: 1.25, // $2.50 @ $2
    gradient: "from-[#221a14] via-[#161210] to-[#0b0a0e]",
    border: "border-amber-400/50",
    textColor: "text-slate-100",
  },
  cowgirl_white: {
    id: "cowgirl_white",
    label: "Ковбойка в белой шляпе",
    shortLabel: "КОВБОЙКА",
    glyph: "👩🏼‍🌾",
    imageSrc: "/symbols/wild-west-wonders/cowgirl_white.png",
    subGlyph: "✨",
    pay5: 7.5, // $15.00 @ $2
    pay4: 2.0, // $4.00 @ $2
    pay3: 0.75, // $1.50 @ $2
    gradient: "from-[#112035] via-[#0d1626] to-[#080d18]",
    border: "border-sky-300/45",
    textColor: "text-rose-100",
  },
  lady_purple: {
    id: "lady_purple",
    label: "Девушка в фиолетовой рамке",
    shortLabel: "ЛЕДИ",
    glyph: "💃",
    imageSrc: "/symbols/wild-west-wonders/lady_purple.png",
    subGlyph: "💎",
    pay5: 5.0, // $10.00 @ $2
    pay4: 1.25, // $2.50 @ $2
    pay3: 0.5, // $1.00 @ $2
    gradient: "from-[#271236] via-[#190c26] to-[#0d0816]",
    border: "border-fuchsia-400/45",
    textColor: "text-fuchsia-100",
  },
  gold_bags: {
    id: "gold_bags",
    label: "Мешки с золотыми монетами",
    shortLabel: "ЗОЛОТО",
    glyph: "💰",
    imageSrc: "/symbols/wild-west-wonders/gold_bags.png",
    pay5: 3.75, // $7.50 @ $2
    pay4: 0.75, // $1.50 @ $2
    pay3: 0.35, // $0.70 @ $2
    gradient: "from-[#261a0c] via-[#181109] to-[#0d0a0c]",
    border: "border-yellow-400/45",
    textColor: "text-yellow-200",
  },
  revolvers: {
    id: "revolvers",
    label: "Скрещённые револьверы и патронташ",
    shortLabel: "КОЛЬТ",
    glyph: "🔫",
    imageSrc: "/symbols/wild-west-wonders/revolvers.png",
    pay5: 2.5, // $5.00 @ $2
    pay4: 0.5, // $1.00 @ $2
    pay3: 0.25, // $0.50 @ $2
    gradient: "from-[#24160f] via-[#160f0b] to-[#0b090d]",
    border: "border-orange-400/40",
    textColor: "text-orange-200",
  },
  card_a: {
    id: "card_a",
    label: "Туз (A)",
    shortLabel: "A",
    glyph: "A",
    imageSrc: "/symbols/wild-west-wonders/card_a.png",
    pay5: 1.5, // $3.00 @ $2
    pay4: 0.3, // $0.60 @ $2
    pay3: 0.15, // $0.30 @ $2
    gradient: "from-[#0e1a36] via-[#0c1326] to-[#080c17]",
    border: "border-sky-400/35",
    textColor: "text-sky-200",
  },
  card_k: {
    id: "card_k",
    label: "Король (K)",
    shortLabel: "K",
    glyph: "K",
    imageSrc: "/symbols/wild-west-wonders/card_k.png",
    pay5: 1.5, // $3.00 @ $2
    pay4: 0.3, // $0.60 @ $2
    pay3: 0.15, // $0.30 @ $2
    gradient: "from-[#261b0b] via-[#18120a] to-[#0b0a0e]",
    border: "border-amber-400/35",
    textColor: "text-amber-200",
  },
  card_q: {
    id: "card_q",
    label: "Дама (Q)",
    shortLabel: "Q",
    glyph: "Q",
    imageSrc: "/symbols/wild-west-wonders/card_q.png",
    pay5: 1.0, // $2.00 @ $2
    pay4: 0.25, // $0.50 @ $2
    pay3: 0.1, // $0.20 @ $2
    gradient: "from-[#2b0f22] via-[#1a0b18] to-[#0c0812]",
    border: "border-pink-400/35",
    textColor: "text-pink-200",
  },
  card_j: {
    id: "card_j",
    label: "Валет (J)",
    shortLabel: "J",
    glyph: "J",
    imageSrc: "/symbols/wild-west-wonders/card_j.png",
    pay5: 1.0, // $2.00 @ $2
    pay4: 0.25, // $0.50 @ $2
    pay3: 0.1, // $0.20 @ $2
    gradient: "from-[#0c2419] via-[#091812] to-[#070e12]",
    border: "border-emerald-400/35",
    textColor: "text-emerald-200",
  },
  card_10: {
    id: "card_10",
    label: "Десятка (10)",
    shortLabel: "10",
    glyph: "10",
    imageSrc: "/symbols/wild-west-wonders/card_10.png",
    pay5: 1.0, // $2.00 @ $2
    pay4: 0.25, // $0.50 @ $2
    pay3: 0.1, // $0.20 @ $2
    gradient: "from-[#26130e] via-[#170e0c] to-[#0c090e]",
    border: "border-orange-400/35",
    textColor: "text-orange-200",
  },
  wild: {
    id: "wild",
    label: "WILD (Значок шерифа)",
    shortLabel: "WILD",
    glyph: "⭐",
    imageSrc: "/symbols/wild-west-wonders/wild.png",
    pay5: 0,
    pay4: 0,
    pay3: 0,
    gradient: "from-[#3b2608] via-[#241606] to-[#120b05]",
    border: "border-amber-300",
    textColor: "text-amber-200",
    isWild: true,
  },
  scatter: {
    id: "scatter",
    label: "SCATTER (Каньон Запада)",
    shortLabel: "SCATTER",
    glyph: "🏜️",
    imageSrc: "/symbols/wild-west-wonders/scatter.png",
    pay5: 0,
    pay4: 0,
    pay3: 0,
    gradient: "from-[#331a0c] via-[#1f1009] to-[#0f080d]",
    border: "border-amber-300",
    textColor: "text-amber-100",
    isScatter: true,
  },
};

const REGULAR_SYMBOL_ORDER: WWSymbolId[] = [
  "cowboy_gold",
  "cowboy_black",
  "cowgirl_white",
  "lady_purple",
  "gold_bags",
  "revolvers",
  "card_a",
  "card_k",
  "card_q",
  "card_j",
  "card_10",
];

/** 40 fixed paylines on a 5x3 grid (row indices 0..2 for reels 0..4) */
const PAYLINES_40: number[][] = [
  [1, 1, 1, 1, 1], // 1
  [0, 0, 0, 0, 0], // 2
  [2, 2, 2, 2, 2], // 3
  [0, 1, 2, 1, 0], // 4
  [2, 1, 0, 1, 2], // 5
  [0, 0, 1, 0, 0], // 6
  [2, 2, 1, 2, 2], // 7
  [1, 0, 0, 0, 1], // 8
  [1, 2, 2, 2, 1], // 9
  [0, 1, 1, 1, 0], // 10
  [2, 1, 1, 1, 2], // 11
  [1, 0, 1, 0, 1], // 12
  [1, 2, 1, 2, 1], // 13
  [0, 1, 0, 1, 0], // 14
  [2, 1, 2, 1, 2], // 15
  [1, 1, 0, 1, 1], // 16
  [1, 1, 2, 1, 1], // 17
  [0, 0, 2, 0, 0], // 18
  [2, 2, 0, 2, 2], // 19
  [0, 2, 2, 2, 0], // 20
  [2, 0, 0, 0, 2], // 21
  [0, 2, 0, 2, 0], // 22
  [2, 0, 2, 0, 2], // 23
  [1, 0, 2, 0, 1], // 24
  [1, 2, 0, 2, 1], // 25
  [0, 0, 1, 2, 2], // 26
  [2, 2, 1, 0, 0], // 27
  [0, 1, 2, 2, 2], // 28
  [2, 1, 0, 0, 0], // 29
  [0, 0, 0, 1, 2], // 30
  [2, 2, 2, 1, 0], // 31
  [1, 0, 0, 1, 2], // 32
  [1, 2, 2, 1, 0], // 33
  [0, 1, 1, 2, 2], // 34
  [2, 1, 1, 0, 0], // 35
  [0, 2, 1, 2, 0], // 36
  [2, 0, 1, 0, 2], // 37
  [1, 1, 0, 0, 1], // 38
  [1, 1, 2, 2, 1], // 39
  [0, 1, 2, 0, 1], // 40
];

const USD_BET_STEPS = [0.2, 0.4, 0.6, 1, 2, 4, 8, 12, 20, 40, 80, 120, 240];

const BET_STEPS_BY_CURRENCY: Record<string, number[]> = {
  USD: USD_BET_STEPS,
  AZN: [0.35, 0.7, 1, 1.7, 3.4, 6.8, 13.6, 20, 34, 68, 136, 204, 408],
  RUB: [20, 40, 60, 100, 200, 400, 800, 1200, 2000, 4000, 8000, 12000, 24000],
};

const MAX_WIN_MULTIPLIER = 10000;
const FS_GUARANTEE_MULTIPLIER = 10;
const INITIAL_FREE_SPINS = 8;
const WILD_MULTIPLIERS = [2, 3, 5] as const;

interface CellData {
  id: WWSymbolId;
  wildMult?: number;
  overlayScatter?: boolean;
  sticky?: boolean;
}

interface WinningLineResult {
  lineIndex: number; // 0..39
  symbol: WWSymbolId;
  count: number; // 3..5
  wildMultSum: number; // 1 if no wilds, otherwise sum of wild multipliers on line
  payout: number;
  cells: string[]; // "r-c"
}

function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function pickWildMultiplier(): number {
  const r = Math.random();
  if (r < 0.52) return 2;
  if (r < 0.84) return 3;
  return 5;
}

function pickWeightedRegularSymbol(isFreeSpin: boolean): WWSymbolId {
  // Realistic casino weights (lower base hit frequency, rarer top character hits)
  const weights: [WWSymbolId, number][] = isFreeSpin
    ? [
        ["cowboy_gold", 5],
        ["cowboy_black", 6],
        ["cowgirl_white", 7],
        ["lady_purple", 9],
        ["gold_bags", 11],
        ["revolvers", 12],
        ["card_a", 15],
        ["card_k", 15],
        ["card_q", 17],
        ["card_j", 17],
        ["card_10", 17],
      ]
    : [
        ["cowboy_gold", 4],
        ["cowboy_black", 5],
        ["cowgirl_white", 6],
        ["lady_purple", 7],
        ["gold_bags", 10],
        ["revolvers", 11],
        ["card_a", 16],
        ["card_k", 16],
        ["card_q", 18],
        ["card_j", 18],
        ["card_10", 18],
      ];
  const total = weights.reduce((s, [, w]) => s + w, 0);
  let roll = Math.random() * total;
  for (const [id, w] of weights) {
    roll -= w;
    if (roll <= 0) return id;
  }
  return "card_10";
}

function generateGrid(
  isFreeSpin: boolean,
  stickyWilds: Record<string, number>
): CellData[][] {
  // 3 rows x 5 cols (5x3 grid)
  const grid: CellData[][] = Array.from({ length: 3 }, () =>
    Array.from({ length: 5 }, () => ({ id: "card_10" as WWSymbolId }))
  );

  // Determine scatter reels (only reels 0, 2, 4 in base game; realistic rare natural 3-scatter trigger)
  const scatterReels = new Set<number>();
  if (!isFreeSpin) {
    for (const col of [0, 2, 4]) {
      if (Math.random() < 0.075) {
        scatterReels.add(col);
      }
    }
  }

  for (let c = 0; c < 5; c++) {
    const scatterRow = scatterReels.has(c) ? Math.floor(Math.random() * 3) : -1;
    const reelFavSymbol = pickWeightedRegularSymbol(isFreeSpin);

    for (let r = 0; r < 3; r++) {
      const key = `${r}-${c}`;
      if (isFreeSpin && stickyWilds[key]) {
        grid[r][c] = {
          id: "wild",
          wildMult: stickyWilds[key],
          sticky: true,
        };
        continue;
      }

      if (!isFreeSpin && r === scatterRow) {
        grid[r][c] = { id: "scatter" };
        continue;
      }

      // WILD only on reels 2, 3, 4 (indices 1, 2, 3)
      const canBeWild = c === 1 || c === 2 || c === 3;
      const wildChance = isFreeSpin ? 0.062 : 0.042;
      if (canBeWild && Math.random() < wildChance) {
        grid[r][c] = {
          id: "wild",
          wildMult: pickWildMultiplier(),
          sticky: isFreeSpin,
        };
        continue;
      }

      const chosen =
        Math.random() < 0.12 ? reelFavSymbol : pickWeightedRegularSymbol(isFreeSpin);
      grid[r][c] = { id: chosen };
    }
  }

  // During Free Spins, randomly place Overlay Star Scatters on ANY cell (including sticky wilds)
  if (isFreeSpin) {
    const overlayRoll = Math.random();
    let overlayCount = 0;
    if (overlayRoll < 0.004) overlayCount = 5;
    else if (overlayRoll < 0.012) overlayCount = 4;
    else if (overlayRoll < 0.035) overlayCount = 3;
    else if (overlayRoll < 0.095) overlayCount = 2;
    else if (overlayRoll < 0.22) overlayCount = 1;

    if (overlayCount > 0) {
      const positions: [number, number][] = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 5; c++) {
          positions.push([r, c]);
        }
      }
      for (let i = positions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [positions[i], positions[j]] = [positions[j], positions[i]];
      }
      for (let k = 0; k < overlayCount; k++) {
        const [rr, cc] = positions[k];
        grid[rr][cc] = { ...grid[rr][cc], overlayScatter: true };
      }
    }
  }

  return grid;
}

function evaluate40Lines(grid: CellData[][], bet: number): {
  wins: WinningLineResult[];
  totalWin: number;
  winningCells: Set<string>;
} {
  const wins: WinningLineResult[] = [];
  const winningCells = new Set<string>();
  let totalWin = 0;

  for (let lineIdx = 0; lineIdx < PAYLINES_40.length; lineIdx++) {
    const line = PAYLINES_40[lineIdx];
    const firstCell = grid[line[0]][0];
    if (firstCell.id === "scatter" || firstCell.id === "wild") {
      // Wilds never appear on reel 1; scatter doesn't form paylines
      continue;
    }

    const baseSymbol = firstCell.id;
    let count = 1;
    let wildSum = 0;
    const cells: string[] = [`${line[0]}-0`];

    for (let col = 1; col < 5; col++) {
      const row = line[col];
      const cell = grid[row][col];
      if (cell.id === baseSymbol) {
        count += 1;
        cells.push(`${row}-${col}`);
      } else if (cell.id === "wild") {
        count += 1;
        wildSum += cell.wildMult ?? 2;
        cells.push(`${row}-${col}`);
      } else {
        break;
      }
    }

    if (count >= 3) {
      const def = WW_SYMBOLS[baseSymbol];
      const baseMult = count === 5 ? def.pay5 : count === 4 ? def.pay4 : def.pay3;
      const effectiveWildMult = wildSum > 0 ? wildSum : 1;
      const payout = round2(bet * baseMult * effectiveWildMult);
      if (payout > 0) {
        wins.push({
          lineIndex: lineIdx,
          symbol: baseSymbol,
          count,
          wildMultSum: effectiveWildMult,
          payout,
          cells,
        });
        totalWin = round2(totalWin + payout);
        cells.forEach((ck) => winningCells.add(ck));
      }
    }
  }

  return { wins, totalWin, winningCells };
}

function playTone(
  freq: number,
  dur = 0.09,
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
    gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
    setTimeout(() => ctx.close().catch(() => {}), (dur + 0.08) * 1000);
  } catch {
    // ignore
  }
}

export default function WildWestWondersSlot({ game }: { game: GameItem }) {
  const {
    balance,
    currency,
    setCurrency,
    currencyInfo,
    deductBalance,
    addBalance,
    recordSpinStats,
    setDepositModalOpen,
    user,
    promoFs,
    canUseBonusBuy,
  } = useCasino();

  const betSteps = useMemo(
    () => BET_STEPS_BY_CURRENCY[currency] ?? USD_BET_STEPS,
    [currency]
  );

  // Default to index 4 ($2.00 in USD so paytable matches the exact $40/$25/... reference)
  const [betIndex, setBetIndex] = useState<number>(4);
  const currentBet = betSteps[Math.min(betIndex, betSteps.length - 1)] ?? betSteps[0];

  const [grid, setGrid] = useState<CellData[][]>(() => generateGrid(false, {}));
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [winningLines, setWinningLines] = useState<WinningLineResult[]>([]);
  const [lastWin, setLastWin] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState<string>(
    "40 линий • Wild 2x/3x/5x • 3 Scatter = 8 Фриспинов"
  );

  // Free Spins state
  const [freeSpinsLeft, setFreeSpinsLeft] = useState<number>(0);
  const [isFreeSpinMode, setIsFreeSpinMode] = useState<boolean>(false);
  const [freeSpinTotalWin, setFreeSpinTotalWin] = useState<number>(0);
  const [stickyWilds, setStickyWilds] = useState<Record<string, number>>({});
  const [fsBanner, setFsBanner] = useState<{
    title: string;
    subtitle: string;
    highlight?: string;
  } | null>(null);

  // Controls & Modals
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [turboMode, setTurboMode] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);
  const [displayInCoins, setDisplayInCoins] = useState<boolean>(false);
  const [rulesOpen, setRulesOpen] = useState<boolean>(false);
  const [rulesPage, setRulesPage] = useState<number>(1);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [buyConfirmOpen, setBuyConfirmOpen] = useState<boolean>(false);
  const [betMenuOpen, setBetMenuOpen] = useState<boolean>(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState<boolean>(false);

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
  const [anticipationReel, setAnticipationReel] = useState<number | null>(null);
  const [landedScatterCells, setLandedScatterCells] = useState<Set<string>>(
    new Set()
  );

  const spinLockRef = useRef<boolean>(false);
  const currencyRef = useRef<HTMLDivElement | null>(null);
  const betMenuRef = useRef<HTMLDivElement | null>(null);
  const musicIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const spinTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const spinIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wwFsHydratedRef = useRef<boolean>(false);

  const wwFsStorageKey = useMemo(
    () => `gameru_ww_fs_${user.isLoggedIn ? user.id : "guest"}`,
    [user.isLoggedIn, user.id]
  );

  // Restore active in-game Wild West Wonders FREESPIN round on F5 reload
  useEffect(() => {
    try {
      const saved = localStorage.getItem(wwFsStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          isFreeSpinMode?: boolean;
          freeSpinsLeft?: number;
          freeSpinTotalWin?: number;
          stickyWilds?: Record<string, number>;
          betIndex?: number;
        };
        if (parsed.isFreeSpinMode && (parsed.freeSpinsLeft ?? 0) > 0) {
          setIsFreeSpinMode(true);
          setFreeSpinsLeft(parsed.freeSpinsLeft ?? 0);
          setFreeSpinTotalWin(parsed.freeSpinTotalWin ?? 0);
          setStickyWilds(parsed.stickyWilds ?? {});
          if (typeof parsed.betIndex === "number") {
            setBetIndex(parsed.betIndex);
          }
          setStatusMsg(
            `Восстановлен раунд FREESPIN • Осталось: ${parsed.freeSpinsLeft}`
          );
        }
      }
    } catch {
      // ignore
    }
    wwFsHydratedRef.current = true;
  }, [wwFsStorageKey]);

  // Persist active in-game FREESPIN round on every change
  useEffect(() => {
    if (!wwFsHydratedRef.current) return;
    try {
      if (isFreeSpinMode && freeSpinsLeft > 0) {
        localStorage.setItem(
          wwFsStorageKey,
          JSON.stringify({
            isFreeSpinMode,
            freeSpinsLeft,
            freeSpinTotalWin,
            stickyWilds,
            betIndex,
          })
        );
      } else {
        localStorage.removeItem(wwFsStorageKey);
      }
    } catch {
      // ignore
    }
  }, [wwFsStorageKey, isFreeSpinMode, freeSpinsLeft, freeSpinTotalWin, stickyWilds, betIndex]);

  useEffect(() => {
    return () => {
      spinTimeoutsRef.current.forEach(clearTimeout);
      if (spinIntervalRef.current) clearInterval(spinIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyMenuOpen(false);
      }
      if (betMenuRef.current && !betMenuRef.current.contains(e.target as Node)) {
        setBetMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // Subtle optional ambient western chord pulse when musicEnabled
  useEffect(() => {
    if (!musicEnabled || !soundEnabled) {
      if (musicIntervalRef.current) {
        clearInterval(musicIntervalRef.current);
        musicIntervalRef.current = null;
      }
      return;
    }
    const notes = [196, 246.94, 293.66, 220];
    let idx = 0;
    musicIntervalRef.current = setInterval(() => {
      playTone(notes[idx % notes.length], 0.35, "sine", 0.018);
      idx += 1;
    }, 1800);
    return () => {
      if (musicIntervalRef.current) {
        clearInterval(musicIntervalRef.current);
        musicIntervalRef.current = null;
      }
    };
  }, [musicEnabled, soundEnabled]);

  const formatAmount = useCallback(
    (amount: number) => {
      if (displayInCoins) {
        const coinValue = betSteps[0] || 0.2;
        const coins = Math.round(amount / coinValue);
        return `${coins.toLocaleString("ru-RU")} мон.`;
      }
      return `${amount.toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} ${currencyInfo.symbol}`;
    },
    [displayInCoins, betSteps, currencyInfo.symbol]
  );

  const handleSpin = useCallback(() => {
    if (spinLockRef.current || isSpinning) return;

    const activeFS = isFreeSpinMode && freeSpinsLeft > 0;

    if (!activeFS) {
      if (balance < currentBet) {
        setAutoPlay(false);
        setStatusMsg("Недостаточно средств на балансе!");
        setDepositModalOpen(true);
        return;
      }
      const ok = deductBalance(currentBet, "bet");
      if (!ok) {
        setAutoPlay(false);
        setStatusMsg("Недостаточно средств на балансе!");
        setDepositModalOpen(true);
        return;
      }
    }

    spinLockRef.current = true;
    setIsSpinning(true);
    setWinningCells(new Set());
    setWinningLines([]);
    setLandedScatterCells(new Set());
    setAnticipationReel(null);
    setBouncingReels([false, false, false, false, false]);
    setSpinningReels([true, true, true, true, true]);
    setFsBanner(null);

    if (soundEnabled) {
      playTone(activeFS ? 540 : 420, 0.08, "triangle", 0.05);
    }

    const activeSticky = activeFS ? { ...stickyWilds } : {};
    const nextGrid = generateGrid(activeFS, activeSticky);

    // Pre-compute sticky wilds for final grid in Free Spins
    const nextSticky = { ...activeSticky };
    if (activeFS) {
      for (let r = 0; r < 3; r++) {
        for (let c = 1; c <= 3; c++) {
          const cell = nextGrid[r][c];
          if (cell.id === "wild" && !nextSticky[`${r}-${c}`]) {
            nextSticky[`${r}-${c}`] = cell.wildMult ?? 2;
            nextGrid[r][c] = { ...cell, sticky: true };
          }
        }
      }
    }

    // Check if base game has 2 SCATTERs on reels 1 & 3 (cols 0 & 2) -> trigger anticipation on reel 5 (col 4)
    const hasScatterCol0 = !activeFS && [0, 1, 2].some((r) => nextGrid[r][0].id === "scatter");
    const hasScatterCol2 = !activeFS && [0, 1, 2].some((r) => nextGrid[r][2].id === "scatter");
    const triggerAnticipation = hasScatterCol0 && hasScatterCol2;

    // Clear any previous timers
    spinTimeoutsRef.current.forEach(clearTimeout);
    spinTimeoutsRef.current = [];
    if (spinIntervalRef.current) {
      clearInterval(spinIntervalRef.current);
      spinIntervalRef.current = null;
    }

    const stopped = [false, false, false, false, false];
    let tickCounter = 0;

    // Smooth visual symbol cycling for spinning reels (slows down on anticipation reel)
    spinIntervalRef.current = setInterval(() => {
      tickCounter += 1;
      setGrid((prev) =>
        prev.map((rowArr, r) =>
          rowArr.map((cell, c) => {
            if (stopped[c]) return cell;
            if (activeFS && activeSticky[`${r}-${c}`]) {
              return { id: "wild", wildMult: activeSticky[`${r}-${c}`], sticky: true };
            }
            // Slow down visual cycling on the anticipation column (every 2nd tick)
            if (triggerAnticipation && c === 4 && stopped[3] && tickCounter % 2 !== 0) {
              return cell;
            }
            const symId =
              REGULAR_SYMBOL_ORDER[Math.floor(Math.random() * REGULAR_SYMBOL_ORDER.length)];
            return { id: symId };
          })
        )
      );
    }, turboMode ? 55 : 70);

    const baseDelay = turboMode ? 160 : 340;
    const stagger = turboMode ? 80 : 190;
    const anticipationExtra = turboMode ? 560 : 1280;

    const colStopTimes = [0, 1, 2, 3, 4].map((col) => {
      const normal = baseDelay + col * stagger;
      if (triggerAnticipation && col === 4) {
        return normal + anticipationExtra;
      }
      return normal;
    });

    const finalizeSpin = () => {
      if (spinIntervalRef.current) {
        clearInterval(spinIntervalRef.current);
        spinIntervalRef.current = null;
      }
      setAnticipationReel(null);
      if (activeFS) {
        setStickyWilds(nextSticky);
      }

      const evalRes = evaluate40Lines(nextGrid, currentBet);
      const maxWinCap = round2(currentBet * MAX_WIN_MULTIPLIER);

      let spinPayout = evalRes.totalWin;
      let hitMaxCap = false;

      if (activeFS) {
        const projectedTotal = round2(freeSpinTotalWin + spinPayout);
        if (projectedTotal >= maxWinCap) {
          spinPayout = Math.max(0, round2(maxWinCap - freeSpinTotalWin));
          hitMaxCap = true;
        }
      } else if (spinPayout >= maxWinCap) {
        spinPayout = maxWinCap;
        hitMaxCap = true;
      }

      setGrid(nextGrid);
      setWinningCells(evalRes.winningCells);
      setWinningLines(evalRes.wins);
      setLastWin(spinPayout);

      if (spinPayout > 0) {
        addBalance(spinPayout);
        if (soundEnabled) {
          playTone(740, 0.14, "triangle", 0.075);
          setTimeout(() => playTone(980, 0.16, "sine", 0.065), 95);
        }
      }

      recordSpinStats(spinPayout, game.title, game.slug);

      if (!activeFS) {
        let scatterCount = 0;
        for (const col of [0, 2, 4]) {
          for (let r = 0; r < 3; r++) {
            if (nextGrid[r][col].id === "scatter") {
              scatterCount += 1;
              break;
            }
          }
        }

        if (hitMaxCap) {
          setStatusMsg(
            `МАКСИМАЛЬНЫЙ ВЫИГРЫШ 10 000x! +${formatAmount(spinPayout)}`
          );
          setFsBanner({
            title: "МАКСИМАЛЬНЫЙ ВЫИГРЫШ 10 000x!",
            subtitle: "Достигнут лимит выигрыша за раунд",
            highlight: `+${formatAmount(spinPayout)}`,
          });
          setAutoPlay(false);
        } else if (scatterCount >= 3) {
          setIsFreeSpinMode(true);
          setFreeSpinsLeft(INITIAL_FREE_SPINS);
          setFreeSpinTotalWin(0);
          setStickyWilds({});
          setStatusMsg(
            `3 SCATTER! Запущен раунд FREESPIN (${INITIAL_FREE_SPINS} вращений)`
          );
          setFsBanner({
            title: "РАУНД FREESPIN АКТИВИРОВАН!",
            subtitle: `${INITIAL_FREE_SPINS} фриспинов • Залипающие WILD 2x/3x/5x • Гарантия от 10x`,
          });
          if (soundEnabled) {
            playTone(660, 0.14, "triangle", 0.08);
            setTimeout(() => playTone(880, 0.2, "triangle", 0.08), 120);
          }
        } else if (spinPayout > 0) {
          setStatusMsg(
            `Выигрыш по ${evalRes.wins.length} ${
              evalRes.wins.length === 1 ? "линии" : "линиям"
            }: +${formatAmount(spinPayout)}`
          );
        } else {
          setStatusMsg("Крутите барабаны • 40 линий выплат");
        }
      } else {
        let overlayScatters = 0;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 5; c++) {
            if (nextGrid[r][c].overlayScatter) overlayScatters += 1;
          }
        }
        const extraSpins =
          overlayScatters >= 5
            ? 20
            : overlayScatters === 4
            ? 12
            : overlayScatters === 3
            ? 8
            : overlayScatters === 2
            ? 4
            : 0;

        const newTotalFsWin = round2(freeSpinTotalWin + spinPayout);
        const remaining = hitMaxCap ? 0 : freeSpinsLeft - 1 + extraSpins;

        if (hitMaxCap) {
          setFreeSpinTotalWin(maxWinCap);
          setFreeSpinsLeft(0);
          setIsFreeSpinMode(false);
          setStickyWilds({});
          setAutoPlay(false);
          setStatusMsg(
            `МАКС. ВЫИГРЫШ 10 000x! Оставшиеся фриспины завершены • +${formatAmount(
              maxWinCap
            )}`
          );
          setFsBanner({
            title: "МАКСИМАЛЬНЫЙ ВЫИГРЫШ 10 000x!",
            subtitle: "Раунд FREESPIN завершён по лимиту максимального выигрыша",
            highlight: `+${formatAmount(maxWinCap)}`,
          });
        } else if (remaining <= 0) {
          const guaranteeMin = round2(currentBet * FS_GUARANTEE_MULTIPLIER);
          let finalFsTotal = newTotalFsWin;
          let guaranteeTopUp = 0;
          if (newTotalFsWin < guaranteeMin) {
            guaranteeTopUp = round2(guaranteeMin - newTotalFsWin);
            addBalance(guaranteeTopUp);
            recordSpinStats(guaranteeTopUp, game.title, game.slug);
            finalFsTotal = guaranteeMin;
            setLastWin(round2(spinPayout + guaranteeTopUp));
          }
          setFreeSpinTotalWin(finalFsTotal);
          setFreeSpinsLeft(0);
          setIsFreeSpinMode(false);
          setStickyWilds({});
          setStatusMsg(
            guaranteeTopUp > 0
              ? `FREESPIN завершён • Сработала гарантия 10x! Итого: +${formatAmount(
                  finalFsTotal
                )}`
              : `FREESPIN завершён! Общий выигрыш: +${formatAmount(finalFsTotal)}`
          );
          setFsBanner({
            title:
              guaranteeTopUp > 0
                ? "ГАРАНТИЯ 10x В FREESPIN!"
                : "РАУНД FREESPIN ЗАВЕРШЁН!",
            subtitle:
              guaranteeTopUp > 0
                ? "Общий выигрыш был меньше 10x ставки — начислен гарантированный приз 10x"
                : "Поздравляем! Все выигрыши зачислены на ваш баланс",
            highlight: `+${formatAmount(finalFsTotal)}`,
          });
        } else {
          setFreeSpinTotalWin(newTotalFsWin);
          setFreeSpinsLeft(remaining);
          if (extraSpins > 0) {
            setStatusMsg(
              `+${extraSpins} ФРИСПИНОВ (${overlayScatters}★)! Осталось: ${remaining} • Банк FS: ${formatAmount(
                newTotalFsWin
              )}`
            );
            setFsBanner({
              title: `+${extraSpins} ДОПОЛНИТЕЛЬНЫХ ФРИСПИНОВ!`,
              subtitle: `Выпало ${overlayScatters} золотых звёзд SCATTER`,
            });
          } else if (spinPayout > 0) {
            setStatusMsg(
              `FREESPIN (${remaining} ост.) • Выигрыш: +${formatAmount(
                spinPayout
              )} • Всего: ${formatAmount(newTotalFsWin)}`
            );
          } else {
            setStatusMsg(
              `FREESPIN (${remaining} ост.) • Банк раунда: ${formatAmount(newTotalFsWin)}`
            );
          }
        }
      }

      setIsSpinning(false);
      spinLockRef.current = false;
    };

    // Sequential 1-by-1 reel stopping (cols 0 -> 1 -> 2 -> 3 -> 4)
    for (let col = 0; col < 5; col++) {
      const stopTimer = setTimeout(() => {
        stopped[col] = true;

        // Lock this column to its final symbols
        setGrid((prev) =>
          prev.map((rowArr, r) =>
            rowArr.map((cell, c) => (c === col ? nextGrid[r][col] : cell))
          )
        );
        setSpinningReels((prev) => {
          const next = [...prev];
          next[col] = false;
          return next;
        });
        setBouncingReels((prev) => {
          const next = [...prev];
          next[col] = true;
          return next;
        });

        const clearBounce = setTimeout(() => {
          setBouncingReels((prev) => {
            const next = [...prev];
            next[col] = false;
            return next;
          });
        }, 280);
        spinTimeoutsRef.current.push(clearBounce);

        // Highlight landed scatters as they land
        const colScatters: string[] = [];
        for (let r = 0; r < 3; r++) {
          if (nextGrid[r][col].id === "scatter") {
            colScatters.push(`${r}-${col}`);
          }
        }
        if (colScatters.length > 0) {
          setLandedScatterCells((prev) => {
            const next = new Set(prev);
            colScatters.forEach((k) => next.add(k));
            return next;
          });
          if (soundEnabled) playTone(640 + col * 65, 0.14, "triangle", 0.075);
        } else if (soundEnabled) {
          playTone(230 + col * 24, 0.055, "sine", 0.04);
        }

        // Trigger 3rd SCATTER Anticipation (slow spin + golden ZOOM on col 4) right after col 3 stops
        if (triggerAnticipation && col === 3) {
          setAnticipationReel(4);
          setStatusMsg("Ожидание 3-го SCATTER на 5-м барабане...");
          if (soundEnabled) {
            playTone(440, 0.22, "sawtooth", 0.035);
            const tRise = setTimeout(() => playTone(587, 0.26, "sawtooth", 0.04), 320);
            const tPeak = setTimeout(() => playTone(740, 0.3, "triangle", 0.05), 680);
            spinTimeoutsRef.current.push(tRise, tPeak);
          }
        }

        if (col === 4) {
          finalizeSpin();
        }
      }, colStopTimes[col]);

      spinTimeoutsRef.current.push(stopTimer);
    }
  }, [
    isSpinning,
    isFreeSpinMode,
    freeSpinsLeft,
    balance,
    currentBet,
    deductBalance,
    setDepositModalOpen,
    soundEnabled,
    turboMode,
    stickyWilds,
    freeSpinTotalWin,
    addBalance,
    recordSpinStats,
    game.title,
    game.slug,
    formatAmount,
  ]);

  const buyBonusCost = round2(currentBet * 100);

  const handleBuyBonus = useCallback(() => {
    if (spinLockRef.current || isSpinning || isFreeSpinMode) return;
    const buyCheck = canUseBonusBuy(buyBonusCost);
    if (!buyCheck.ok) {
      setStatusMsg(
        buyCheck.reason ||
          "Покупка бонуса за средства, выигранные с фриспинов (FS), недоступна."
      );
      return;
    }
    if (balance < buyBonusCost) {
      setStatusMsg(
        `Недостаточно средств для покупки бонуса (требуется ${formatAmount(buyBonusCost)})`
      );
      setDepositModalOpen(true);
      return;
    }
    const ok = deductBalance(buyBonusCost, "bet");
    if (!ok) {
      setStatusMsg(
        `Недостаточно средств для покупки бонуса (требуется ${formatAmount(buyBonusCost)})`
      );
      setDepositModalOpen(true);
      return;
    }

    // Award +1 point on Bonus Buy activation
    recordSpinStats(0.0001);

    spinLockRef.current = true;
    setAutoPlay(false);
    setIsSpinning(true);
    setWinningCells(new Set());
    setWinningLines([]);
    setLandedScatterCells(new Set());
    setAnticipationReel(null);
    setBouncingReels([false, false, false, false, false]);
    setSpinningReels([true, true, true, true, true]);
    setFsBanner(null);
    setStatusMsg(`ПОКУПКА БОНУСА (${formatAmount(buyBonusCost)}) • Выпадение 3 SCATTER...`);

    if (soundEnabled) {
      playTone(110, 0.18, "sawtooth", 0.06);
      playTone(440, 0.1, "triangle", 0.05);
    }

    // Build cinematic trigger grid with 3 guaranteed SCATTERs on reels 1, 3, and 5 (cols 0, 2, 4)
    const triggerGrid: CellData[][] = Array.from({ length: 3 }, () =>
      Array.from({ length: 5 }, () => ({
        id: REGULAR_SYMBOL_ORDER[Math.floor(Math.random() * REGULAR_SYMBOL_ORDER.length)],
      }))
    );
    const scatterCols = [0, 2, 4];
    const scatterRowByCol: Record<number, number> = {};
    for (const sc of scatterCols) {
      const rr = Math.floor(Math.random() * 3);
      scatterRowByCol[sc] = rr;
      triggerGrid[rr][sc] = { id: "scatter" };
    }

    spinTimeoutsRef.current.forEach(clearTimeout);
    spinTimeoutsRef.current = [];
    if (spinIntervalRef.current) {
      clearInterval(spinIntervalRef.current);
      spinIntervalRef.current = null;
    }

    const stopped = [false, false, false, false, false];
    let tickCounter = 0;

    spinIntervalRef.current = setInterval(() => {
      tickCounter += 1;
      setGrid((prev) =>
        prev.map((rowArr, r) =>
          rowArr.map((cell, c) => {
            if (stopped[c]) return cell;
            if (c === 4 && stopped[3] && tickCounter % 2 !== 0) return cell;
            return {
              id: REGULAR_SYMBOL_ORDER[Math.floor(Math.random() * REGULAR_SYMBOL_ORDER.length)],
            };
          })
        )
      );
    }, 60);

    // Sequential 1-1 stop times with brief dramatic buildup on reel 5 (3rd SCATTER)
    const stopTimes = [280, 440, 620, 780, 1280];

    for (let col = 0; col < 5; col++) {
      const t = setTimeout(() => {
        stopped[col] = true;
        setGrid((prev) =>
          prev.map((rowArr, r) =>
            rowArr.map((cell, c) => (c === col ? triggerGrid[r][col] : cell))
          )
        );
        setSpinningReels((prev) => {
          const next = [...prev];
          next[col] = false;
          return next;
        });
        setBouncingReels((prev) => {
          const next = [...prev];
          next[col] = true;
          return next;
        });
        const tClr = setTimeout(() => {
          setBouncingReels((prev) => {
            const next = [...prev];
            next[col] = false;
            return next;
          });
        }, 260);
        spinTimeoutsRef.current.push(tClr);

        if (col in scatterRowByCol) {
          const rHit = scatterRowByCol[col];
          setLandedScatterCells((prev) => {
            const next = new Set(prev);
            next.add(`${rHit}-${col}`);
            return next;
          });
          if (soundEnabled) {
            // Western low impact boom + rising golden chime
            playTone(95, 0.16, "sawtooth", 0.075);
            playTone(580 + col * 75, 0.18, "triangle", 0.08);
          }
        } else if (soundEnabled) {
          playTone(220 + col * 24, 0.05, "sine", 0.04);
        }

        if (col === 3) {
          setAnticipationReel(4);
          if (soundEnabled) {
            playTone(460, 0.18, "sawtooth", 0.035);
            const tRise = setTimeout(() => playTone(660, 0.22, "triangle", 0.05), 220);
            spinTimeoutsRef.current.push(tRise);
          }
        }

        if (col === 4) {
          if (spinIntervalRef.current) {
            clearInterval(spinIntervalRef.current);
            spinIntervalRef.current = null;
          }
          setAnticipationReel(null);
          setStatusMsg("3 SCATTER ВЫПАЛИ! Запуск раунда FREESPIN...");
          if (soundEnabled) {
            playTone(660, 0.15, "triangle", 0.085);
            const tChord = setTimeout(() => playTone(880, 0.24, "triangle", 0.085), 110);
            spinTimeoutsRef.current.push(tChord);
          }

          // Showcase all 3 glowing SCATTERs briefly, then enter FREESPIN seamlessly
          const tLaunch = setTimeout(() => {
            setIsFreeSpinMode(true);
            setFreeSpinsLeft(INITIAL_FREE_SPINS);
            setFreeSpinTotalWin(0);
            setStickyWilds({});
            setStatusMsg(
              `БОНУС КУПЛЕН (${formatAmount(buyBonusCost)}) • Раунд FREESPIN (${INITIAL_FREE_SPINS} вращений)`
            );
            setFsBanner({
              title: "3 SCATTER • РАУНД FREESPIN!",
              subtitle: `${INITIAL_FREE_SPINS} фриспинов • Залипающие WILD 2x/3x/5x • Гарантия от 10x`,
            });
            setIsSpinning(false);
            spinLockRef.current = false;
          }, 680);
          spinTimeoutsRef.current.push(tLaunch);
        }
      }, stopTimes[col]);

      spinTimeoutsRef.current.push(t);
    }
  }, [
    isSpinning,
    isFreeSpinMode,
    balance,
    buyBonusCost,
    formatAmount,
    setDepositModalOpen,
    deductBalance,
    recordSpinStats,
    canUseBonusBuy,
    soundEnabled,
  ]);

  // Auto-spin (either user autoplay or continuing Free Spins smoothly)
  useEffect(() => {
    if (isSpinning || rulesOpen || settingsOpen) return;
    if (autoPlay || (isFreeSpinMode && freeSpinsLeft > 0)) {
      const delay = turboMode ? 480 : 950;
      const timer = setTimeout(() => {
        handleSpin();
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [
    autoPlay,
    isFreeSpinMode,
    freeSpinsLeft,
    isSpinning,
    rulesOpen,
    settingsOpen,
    turboMode,
    handleSpin,
  ]);

  // Spacebar spin shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !rulesOpen && !settingsOpen) {
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSpin, rulesOpen, settingsOpen]);

  const renderCell = (cell: CellData, r: number, c: number) => {
    const key = `${r}-${c}`;
    const def = WW_SYMBOLS[cell.id];
    const isWin = !isSpinning && winningCells.has(key);
    const isReelSpinning = spinningReels[c];
    const isAnticipatingThisCol = anticipationReel === c && isReelSpinning;
    const isLandedScatter = !isReelSpinning && landedScatterCells.has(key);

    return (
      <div
        key={key}
        className={`relative flex aspect-[1.08/1] sm:aspect-[1.16/1] items-center justify-center transition-all duration-200 ${
          isWin ? "animate-win-cell z-10" : isLandedScatter ? "animate-scatter-cell z-10" : ""
        }`}
      >
        <div
          className={`flex h-full w-full items-center justify-center ${
            isReelSpinning && !cell.sticky
              ? isAnticipatingThisCol
                ? "animate-reel-spin-slow"
                : "animate-reel-spin"
              : ""
          }`}
        >
          <img
            src={def.imageSrc}
            alt={def.label}
            draggable={false}
            className={`relative z-10 h-[92%] w-[92%] select-none object-contain transition-all duration-200 ${
              isWin
                ? "drop-shadow-[0_0_18px_rgba(251,191,36,0.95)] brightness-110"
                : isLandedScatter
                ? "drop-shadow-[0_0_20px_rgba(253,224,71,0.95)] brightness-110"
                : cell.sticky
                ? "drop-shadow-[0_0_14px_rgba(250,204,21,0.85)]"
                : "drop-shadow-[0_5px_10px_rgba(0,0,0,0.75)]"
            }`}
          />
        </div>

        {/* WILD multiplier pill (2x / 3x / 5x) & sticky indicator */}
        {cell.id === "wild" && (!isReelSpinning || cell.sticky) && (
          <div className="absolute bottom-0.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full bg-slate-950/90 px-2 py-0.5 shadow-lg">
            <span className="text-[10px] sm:text-xs font-black tracking-wide text-amber-300 leading-none">
              {cell.wildMult ?? 2}x
            </span>
            {cell.sticky && (
              <span className="text-[8px] font-black uppercase text-yellow-200 leading-none">
                • LOCK
              </span>
            )}
          </div>
        )}

        {/* Overlay Golden Sheriff Star Scatter during Free Spins */}
        {cell.overlayScatter && !isReelSpinning && (
          <div
            title="Оверлейный SCATTER (доп. фриспины)"
            className="absolute top-0 right-0 z-20 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center animate-pulse"
          >
            <img
              src={OVERLAY_STAR_SRC}
              alt="Оверлейный SCATTER"
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_0_12px_rgba(251,191,36,0.95)]"
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="relative isolate flex min-h-[100dvh] w-full flex-col justify-between overflow-x-hidden px-2 py-2 sm:px-4 sm:py-3">
      {/* Full-Viewport Looping Animated Western Video Background */}
      <video
        autoPlay
        loop
        muted
        playsInline
        poster="/backgrounds/wild-west-wonders-bg.webp"
        aria-hidden="true"
        className="fixed inset-0 -z-10 h-dvh w-full object-cover scale-105 pointer-events-none select-none"
      >
        <source src="/videos/wild-west-wonders-bg.mp4" type="video/mp4" />
      </video>

      {/* Atmospheric Western Dark-Royal Vignette Overlay */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background: isFreeSpinMode
            ? "radial-gradient(circle at 50% 42%, rgba(88,28,135,0.28) 0%, rgba(12,7,24,0.68) 72%, rgba(5,6,14,0.88) 100%)"
            : "radial-gradient(circle at 50% 42%, rgba(15,10,8,0.18) 0%, rgba(8,10,20,0.58) 72%, rgba(5,7,14,0.84) 100%)",
        }}
      />

      {/* Clean Minimal Top Bar (No Title Banner Over Reels) */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1040px] items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/35 bg-black/60 px-3 text-xs font-extrabold text-amber-100 backdrop-blur-md transition hover:border-amber-300 hover:text-amber-300"
        >
          <Home className="h-4 w-4" />
          <span className="hidden sm:inline">На главную</span>
        </Link>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setRulesPage(1);
              setRulesOpen(true);
            }}
            aria-label="Правила и таблица выплат"
            title="Как играть / Правила и таблица выплат"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/40 bg-black/60 text-amber-200 backdrop-blur-md transition hover:border-amber-300 hover:text-amber-300 cursor-pointer"
          >
            <Info className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Настройки"
            title="Настройки игры"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-black/60 text-slate-200 backdrop-blur-md transition hover:border-amber-400/50 hover:text-amber-300 cursor-pointer"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label="Звук"
            title={soundEnabled ? "Выключить звук" : "Включить звук"}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-black/60 text-slate-200 backdrop-blur-md transition hover:border-amber-400/50 hover:text-amber-300 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Free Spins HUD Strip (only visible during Free Spins) */}
      {isFreeSpinMode && (
        <div className="relative z-10 mx-auto mt-1.5 flex w-full max-w-[880px] items-center justify-between gap-2 rounded-2xl border-2 border-amber-300/75 bg-gradient-to-r from-amber-500/25 via-[#180d30]/90 to-amber-500/25 px-3.5 py-1.5 shadow-[0_0_26px_rgba(251,191,36,0.35)] backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-amber-200">
              РАУНД FREESPIN • ОСТАЛОСЬ:{" "}
              <span className="text-amber-300 text-sm">{freeSpinsLeft}</span>
            </span>
          </div>
          <div className="text-right text-[11px] sm:text-xs font-black text-emerald-300">
            БАНК FS: {formatAmount(freeSpinTotalWin)}
          </div>
        </div>
      )}

      {/* Promo FS Notice (FS are only playable in FRUIT BLAZE DELUXE) */}
      {promoFs && promoFs.status !== "completed" && (
        <div className="relative z-10 mx-auto mt-1 flex w-full max-w-[880px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/45 bg-black/70 px-3.5 py-1.5 text-[11px] backdrop-blur-md">
          {promoFs.status === "spinning" && promoFs.remainingSpins > 0 ? (
            <>
              <span className="font-bold text-amber-200">
                Пакет {promoFs.remainingSpins} FS доступен только в слоте <b>FRUIT BLAZE DELUXE</b>
              </span>
              <Link
                href="/game/fruit-blaze-deluxe"
                className="rounded-lg bg-amber-400 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-950 hover:brightness-110"
              >
                Перейти в FRUIT BLAZE DELUXE
              </Link>
            </>
          ) : (
            <span className="font-bold text-amber-200">
              Отыгрыш FS ({promoFs.wagerMultiplier}x): ${promoFs.wagerCompletedUsd.toFixed(2)} / ${promoFs.wagerRequiredUsd.toFixed(2)} • Макс. ${promoFs.maxPostWagerUsd} • Bonus Buy отключён
            </span>
          )}
        </div>
      )}

      {/* Main 5x3 Carved Dark-Navy & Antique Gold Reels Frame */}
      <div className="relative z-10 mx-auto my-2 flex w-full max-w-[880px] flex-1 flex-col items-center justify-center">
        <div className="relative w-full rounded-[26px] border-[3px] border-[#d4a24c] bg-gradient-to-b from-[#13203d]/92 via-[#0b1326]/95 to-[#070c1a]/96 p-2.5 sm:p-4 shadow-[0_24px_70px_rgba(0,0,0,0.88),inset_0_0_24px_rgba(212,162,76,0.22)]">
          {/* Inner Antique-Gold Carved Trim */}
          <div className="pointer-events-none absolute inset-[6px] rounded-[20px] border border-[#f5c869]/45" />

          {/* Ornate Corner Brackets + Brass Sheriff Stars */}
          <div className="pointer-events-none absolute -top-2 -left-2 z-20 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#f5c869] bg-gradient-to-b from-[#1d2d52] to-[#0a1224] text-[11px] text-[#f5c869] shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            ★
          </div>
          <div className="pointer-events-none absolute -top-2 -right-2 z-20 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#f5c869] bg-gradient-to-b from-[#1d2d52] to-[#0a1224] text-[11px] text-[#f5c869] shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            ★
          </div>
          <div className="pointer-events-none absolute -bottom-2 -left-2 z-20 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#f5c869] bg-gradient-to-b from-[#1d2d52] to-[#0a1224] text-[11px] text-[#f5c869] shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            ★
          </div>
          <div className="pointer-events-none absolute -bottom-2 -right-2 z-20 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#f5c869] bg-gradient-to-b from-[#1d2d52] to-[#0a1224] text-[11px] text-[#f5c869] shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            ★
          </div>

          {/* Brass Rivets along Top & Bottom Edges */}
          <div className="pointer-events-none absolute top-1.5 left-1/4 h-1.5 w-1.5 rounded-full bg-[#f5c869] shadow" />
          <div className="pointer-events-none absolute top-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#f5c869] shadow" />
          <div className="pointer-events-none absolute top-1.5 right-1/4 h-1.5 w-1.5 rounded-full bg-[#f5c869] shadow" />
          <div className="pointer-events-none absolute bottom-1.5 left-1/4 h-1.5 w-1.5 rounded-full bg-[#f5c869] shadow" />
          <div className="pointer-events-none absolute bottom-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#f5c869] shadow" />
          <div className="pointer-events-none absolute bottom-1.5 right-1/4 h-1.5 w-1.5 rounded-full bg-[#f5c869] shadow" />

          {/* 5x3 Reels Grid (Column-by-Column 1-1 Stop + Anticipation Zoom) */}
          <div className="relative z-10 grid grid-cols-5 gap-1.5 sm:gap-2.5 p-0.5 sm:p-1">
            {[0, 1, 2, 3, 4].map((col) => {
              const isAnticipating = anticipationReel === col && spinningReels[col];
              const isBouncing = bouncingReels[col];
              return (
                <div
                  key={col}
                  className={`flex flex-col gap-1.5 sm:gap-2.5 rounded-2xl transition-all duration-300 ${
                    isAnticipating
                      ? "animate-anticipation-col z-20 scale-[1.07] bg-gradient-to-b from-amber-400/20 via-yellow-300/10 to-amber-500/20"
                      : anticipationReel !== null && anticipationReel !== col
                      ? "opacity-85"
                      : ""
                  } ${isBouncing ? "animate-reel-stop-bounce" : ""}`}
                >
                  {[0, 1, 2].map((r) => renderCell(grid[r][col], r, col))}
                </div>
              );
            })}
          </div>

          {/* Status & Winning Lines Summary Pill */}
          <div className="relative z-10 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d4a24c]/30 bg-black/55 px-3 py-1.5">
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-amber-200">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{statusMsg}</span>
            </div>
            {winningLines.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                {winningLines.slice(0, 4).map((wl) => (
                  <span
                    key={`${wl.lineIndex}-${wl.symbol}`}
                    className="rounded-md bg-amber-400/20 border border-amber-300/40 px-1.5 py-0.5 text-[10px] font-black text-amber-200"
                  >
                    Л{wl.lineIndex + 1}: {wl.count}×
                    {wl.wildMultSum > 1 ? ` (${wl.wildMultSum}xW)` : ""}
                  </span>
                ))}
                {winningLines.length > 4 && (
                  <span className="text-[10px] font-bold text-amber-300">
                    +{winningLines.length - 4} лин.
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Free Spin / Max Win Banner Overlay */}
          {fsBanner && (
            <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4">
              <div className="max-w-md rounded-3xl border-2 border-amber-300 bg-[#120b1e]/95 px-6 py-4 text-center shadow-[0_0_50px_rgba(251,191,36,0.6)]">
                <p className="text-sm sm:text-lg font-black uppercase tracking-wider text-amber-300">
                  {fsBanner.title}
                </p>
                <p className="mt-1 text-xs font-bold text-slate-200">
                  {fsBanner.subtitle}
                </p>
                {fsBanner.highlight && (
                  <p className="mt-2 text-xl sm:text-2xl font-black text-emerald-400">
                    {fsBanner.highlight}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Unified Bottom Control Deck: BUY BONUS + AUTO (left) | SPIN (center) | TURBO (right) + Balance / Bet / Win */}
      <div className="relative z-10 mx-auto w-full max-w-[820px] space-y-2 pb-1 pt-1">
        {/* BUY BONUS 100x with SCATTER Icon + AUTO / SPIN / TURBO */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-7">
          {/* BUY BONUS Button (100x) with SCATTER Icon */}
          <button
            type="button"
            disabled={isSpinning || isFreeSpinMode}
            onClick={() => setBuyConfirmOpen(true)}
            title={`Купить раунд FREESPIN за 100x (${formatAmount(buyBonusCost)})`}
            className="group flex items-center gap-2 rounded-2xl border border-amber-400/55 bg-gradient-to-r from-[#231409]/95 via-[#181024]/95 to-[#2b1708]/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-left shadow-[0_0_20px_rgba(251,191,36,0.22)] transition hover:border-amber-300 hover:brightness-110 active:scale-[0.97] disabled:opacity-45 cursor-pointer"
          >
            <img
              src={WW_SYMBOLS.scatter.imageSrc}
              alt="SCATTER"
              className="h-9 w-9 sm:h-11 sm:w-11 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.65)] transition-transform group-hover:scale-105"
            />
            <div className="leading-tight">
              <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-amber-300">
                КУПИТЬ БОНУС
              </p>
              <p className="text-xs sm:text-sm font-black tabular-nums text-white">
                {formatAmount(buyBonusCost)}
              </p>
              <p className="text-[8px] font-bold uppercase text-amber-200/75">
                100x • 8 FS
              </p>
            </div>
          </button>

          <div className="flex items-center justify-center gap-5 sm:gap-8">
            {/* AUTO PNG Button */}
          <button
            type="button"
            disabled={isFreeSpinMode}
            onClick={() => setAutoPlay((v) => !v)}
            aria-label="Автоигра"
            title={autoPlay ? "Остановить автоигру" : "Автоигра"}
            className={`relative flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer disabled:opacity-40 ${
              autoPlay
                ? "scale-105 drop-shadow-[0_0_20px_rgba(244,63,94,0.85)]"
                : "opacity-90 hover:scale-105 hover:opacity-100 hover:drop-shadow-[0_0_14px_rgba(251,191,36,0.45)]"
            }`}
          >
            <img
              src="/buttons/btn_auto.png"
              alt="AUTO"
              className="h-full w-full object-contain pointer-events-none select-none"
            />
            {autoPlay && (
              <span className="absolute -bottom-1.5 rounded-full border border-rose-300/70 bg-rose-600 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-white shadow">
                STOP
              </span>
            )}
          </button>

          {/* MAIN SPIN PNG Button */}
          <button
            type="button"
            disabled={isSpinning}
            onClick={handleSpin}
            aria-label={isFreeSpinMode ? "FREE SPIN" : "SPIN"}
            title={
              isFreeSpinMode
                ? `Бесплатных вращений: ${freeSpinsLeft}`
                : "SPIN"
            }
            className={`relative flex h-24 w-24 sm:h-28 sm:w-28 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-[0.95] disabled:opacity-65 cursor-pointer ${
              isFreeSpinMode
                ? "drop-shadow-[0_0_28px_rgba(217,70,239,0.75)] hover:scale-[1.04]"
                : "drop-shadow-[0_0_24px_rgba(251,191,36,0.55)] hover:scale-[1.04] hover:brightness-110"
            }`}
          >
            <img
              src="/buttons/btn_spin.png"
              alt="SPIN"
              className={`h-full w-full object-contain pointer-events-none select-none transition-transform duration-300 ${
                isSpinning ? "scale-95 brightness-110" : ""
              }`}
            />
            {isFreeSpinMode && freeSpinsLeft > 0 && (
              <span className="absolute -bottom-1.5 rounded-full border border-amber-200/80 bg-gradient-to-r from-fuchsia-600 to-amber-500 px-2.5 py-0.5 text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-white shadow-lg">
                FS {freeSpinsLeft}
              </span>
            )}
          </button>

          {/* TURBO PNG Button */}
          <button
            type="button"
            onClick={() => setTurboMode((v) => !v)}
            aria-label="Турбо-режим"
            title={turboMode ? "Турбо-режим включён" : "Турбо-режим"}
            className={`relative flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer ${
              turboMode
                ? "scale-105 drop-shadow-[0_0_20px_rgba(56,189,248,0.85)]"
                : "opacity-90 hover:scale-105 hover:opacity-100 hover:drop-shadow-[0_0_14px_rgba(251,191,36,0.45)]"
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
        </div>

        {/* Bottom Info Row: БАЛАНС (left) | СТАВКА (center) | ВЫИГРЫШ (right) */}
        <div className="grid grid-cols-3 items-end gap-2 px-1 sm:px-2">
          {/* Balance + Currency + Coin Toggle */}
          <div ref={currencyRef} className="relative flex flex-col items-start">
            <div className="flex items-center gap-1.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                БАЛАНС
              </p>
              <button
                type="button"
                onClick={() => setDisplayInCoins((v) => !v)}
                title="Переключить отображение в валюте / монетах"
                className="inline-flex items-center gap-0.5 rounded bg-white/10 px-1 py-0.5 text-[9px] font-bold text-amber-200 hover:bg-amber-400/20 cursor-pointer"
              >
                <Coins className="h-2.5 w-2.5" />
                <span>{displayInCoins ? "МОН." : currency}</span>
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDepositModalOpen(true)}
                className="text-left text-sm sm:text-lg font-black tabular-nums text-amber-300 transition hover:opacity-85 cursor-pointer"
              >
                {formatAmount(balance)}
              </button>
              <button
                type="button"
                disabled={isSpinning || isFreeSpinMode}
                onClick={() => setCurrencyMenuOpen((v) => !v)}
                aria-label="Сменить валюту"
                className="flex items-center rounded-md px-1 py-0.5 text-[10px] font-black text-amber-200/90 transition hover:bg-white/10 hover:text-amber-300 disabled:opacity-40 cursor-pointer"
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    currencyMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>
            {currencyMenuOpen && (
              <div className="absolute bottom-[calc(100%+8px)] left-0 z-40 w-44 overflow-hidden rounded-xl border border-amber-400/30 bg-[#0b1326]/95 p-1 shadow-2xl backdrop-blur-xl">
                {CURRENCY_LIST.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setCurrency(item.code);
                      setCurrencyMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                      item.code === currency
                        ? "bg-amber-400/15 text-amber-300"
                        : "text-slate-200 hover:bg-white/5"
                    }`}
                  >
                    <span>
                      {item.code} ({item.symbol})
                    </span>
                    {item.code === currency && (
                      <Check className="h-3.5 w-3.5 text-amber-400" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Bet Selector (- / Bet Menu / +) */}
          <div ref={betMenuRef} className="relative flex flex-col items-center">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {isFreeSpinMode && freeSpinsLeft > 0 ? "FREE SPIN" : "СТАВКА"}
            </p>
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                disabled={isSpinning || isFreeSpinMode || betIndex <= 0}
                onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                aria-label="Уменьшить ставку"
                className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-amber-400/60 disabled:opacity-30 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                disabled={isSpinning || isFreeSpinMode}
                onClick={() => setBetMenuOpen((v) => !v)}
                className="min-w-[74px] text-center text-sm sm:text-base font-black tabular-nums text-white transition hover:text-amber-300 disabled:opacity-50 cursor-pointer"
              >
                {formatAmount(currentBet)}
              </button>

              <button
                type="button"
                disabled={
                  isSpinning || isFreeSpinMode || betIndex >= betSteps.length - 1
                }
                onClick={() =>
                  setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))
                }
                aria-label="Увеличить ставку"
                className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-amber-400/60 disabled:opacity-30 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {betMenuOpen && (
              <div className="absolute bottom-[calc(100%+10px)] left-1/2 z-40 w-64 -translate-x-1/2 rounded-2xl border border-amber-400/40 bg-[#0b1326]/95 p-2.5 shadow-2xl backdrop-blur-xl">
                <p className="mb-2 text-center text-[10px] font-black uppercase tracking-wider text-amber-300">
                  Выбор ставки ({betSteps[0]} – {betSteps[betSteps.length - 1]}{" "}
                  {currencyInfo.symbol})
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {betSteps.map((step, idx) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => {
                        setBetIndex(idx);
                        setBetMenuOpen(false);
                      }}
                      className={`rounded-lg border py-1.5 text-xs font-black tabular-nums cursor-pointer ${
                        idx === betIndex
                          ? "border-amber-300 bg-amber-400 text-slate-950"
                          : "border-white/10 bg-[#131d38] text-slate-200 hover:border-amber-400/50"
                      }`}
                    >
                      {step.toLocaleString("ru-RU", {
                        minimumFractionDigits: step < 1 ? 2 : 0,
                        maximumFractionDigits: 2,
                      })}{" "}
                      {currencyInfo.symbol}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Win Readout */}
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              ВЫИГРЫШ
            </p>
            <p
              className={`text-sm sm:text-lg font-black tabular-nums ${
                lastWin > 0 ? "text-emerald-400" : "text-slate-200"
              }`}
            >
              {formatAmount(lastWin)}
            </p>
          </div>
        </div>
      </div>

      {/* Bonus Buy Confirmation Modal (ДА / НЕТ) */}
      <BonusBuyConfirmModal
        open={buyConfirmOpen}
        gameTitle={game.title}
        scatterImageSrc={WW_SYMBOLS.scatter.imageSrc}
        scatterGlyph={WW_SYMBOLS.scatter.glyph}
        betFormatted={formatAmount(currentBet)}
        costFormatted={formatAmount(buyBonusCost)}
        fsLabel={`${INITIAL_FREE_SPINS} фриспинов • Залипающие WILD 2x/3x/5x`}
        onConfirm={() => {
          setBuyConfirmOpen(false);
          handleBuyBonus();
        }}
        onCancel={() => setBuyConfirmOpen(false)}
      />

      {/* Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-amber-400/40 bg-[#0b1224] p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-black uppercase tracking-wider text-amber-300">
                Настройки игры
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 cursor-pointer">
                <span className="font-bold text-slate-200">Быстрый спин (Турбо)</span>
                <input
                  type="checkbox"
                  checked={turboMode}
                  onChange={(e) => setTurboMode(e.target.checked)}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 cursor-pointer">
                <span className="font-bold text-slate-200">Звуковые эффекты</span>
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 cursor-pointer">
                <span className="font-bold text-slate-200">Фоновая музыка</span>
                <input
                  type="checkbox"
                  checked={musicEnabled}
                  onChange={(e) => setMusicEnabled(e.target.checked)}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 cursor-pointer">
                <span className="font-bold text-slate-200">Показывать в монетах</span>
                <input
                  type="checkbox"
                  checked={displayInCoins}
                  onChange={(e) => setDisplayInCoins(e.target.checked)}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Page Rules / Paytable Modal ("КАК ИГРАТЬ / ПРАВИЛА") */}
      {rulesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm">
          <div className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-amber-400/50 bg-[#0b1122] shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-amber-400/20 px-4 py-3 sm:px-6">
              <div>
                <h2 className="text-sm sm:text-lg font-black uppercase tracking-wider text-amber-300">
                  WILD WEST WONDERS — ПРАВИЛА И ВЫПЛАТЫ
                </h2>
                <p className="text-[11px] font-bold text-slate-400">
                  Страница {rulesPage} из 5
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                className="rounded-xl border border-white/15 p-1.5 text-slate-300 hover:border-amber-300 hover:text-amber-300 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 text-xs sm:text-sm text-slate-200">
              {rulesPage === 1 && (
                <div className="space-y-4">
                  <p className="text-xs text-amber-200/90 font-semibold">
                    Все символы оплачиваются слева направо на смежных барабанах, начиная с крайнего левого. Выплаты показаны для текущей ставки ({formatAmount(currentBet)}):
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {REGULAR_SYMBOL_ORDER.map((id) => {
                      const sym = WW_SYMBOLS[id];
                      return (
                        <div
                          key={id}
                          className="flex items-center gap-2.5 p-1.5"
                        >
                          <img
                            src={sym.imageSrc}
                            alt={sym.label}
                            className="h-14 w-14 shrink-0 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)]"
                          />
                          <div className="min-w-0 flex-1 text-[11px] leading-tight">
                            <p className="truncate font-black text-amber-200 mb-1">
                              {sym.label}
                            </p>
                            <p className="tabular-nums text-slate-200">
                              <span className="text-amber-400 font-black">5</span> —{" "}
                              {formatAmount(round2(currentBet * sym.pay5))}
                            </p>
                            <p className="tabular-nums text-slate-300">
                              <span className="text-amber-400 font-black">4</span> —{" "}
                              {formatAmount(round2(currentBet * sym.pay4))}
                            </p>
                            <p className="tabular-nums text-slate-400">
                              <span className="text-amber-400 font-black">3</span> —{" "}
                              {formatAmount(round2(currentBet * sym.pay3))}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* WILD & SCATTER Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="flex items-start gap-3 rounded-2xl border border-amber-300/45 bg-amber-500/10 p-3">
                      <img
                        src={WW_SYMBOLS.wild.imageSrc}
                        alt="WILD"
                        className="h-14 w-14 shrink-0 object-contain drop-shadow"
                      />
                      <div>
                        <p className="font-black text-amber-300 uppercase mb-1">
                          WILD (Значок шерифа)
                        </p>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          Заменяет все символы, кроме SCATTER. Появляется только на{" "}
                          <b>2, 3 и 4 барабанах</b>. Каждый WILD получает случайный множитель{" "}
                          <b>2x, 3x или 5x</b>. Если на одной выигрышной линии несколько WILD, их множители{" "}
                          <b>складываются (+)</b>.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 rounded-2xl border border-rose-400/45 bg-rose-500/10 p-3">
                      <img
                        src={WW_SYMBOLS.scatter.imageSrc}
                        alt="SCATTER"
                        className="h-14 w-14 shrink-0 object-contain drop-shadow"
                      />
                      <div>
                        <p className="font-black text-rose-300 uppercase mb-1">
                          SCATTER (Каньон Запада)
                        </p>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          Появляется только на <b>1, 3 и 5 барабанах</b>. Выпадение{" "}
                          <b>3 SCATTER</b> запускает раунд <b>FREESPIN</b> с{" "}
                          <b>8 бесплатными вращениями</b>.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {rulesPage === 2 && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-3">
                    <img
                      src={OVERLAY_STAR_SRC}
                      alt="Оверлейная золотая звезда шерифа"
                      className="h-14 w-14 shrink-0 object-contain drop-shadow-[0_0_12px_rgba(251,191,36,0.7)]"
                    />
                    <div>
                      <h3 className="text-sm sm:text-base font-black uppercase text-amber-300">
                        ПРАВИЛА РАУНДА FREESPIN
                      </h3>
                      <p className="text-xs text-slate-300">
                        Залипающие WILD с множителями + оверлейная звезда шерифа для ретриггера
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-2 text-xs sm:text-sm leading-relaxed list-disc pl-5">
                    <li>
                      Раунд <b>FREESPIN</b> начинается с <b>8 бесплатных вращений</b> при выпадении 3 символов SCATTER на 1, 3 и 5 барабанах.
                    </li>
                    <li>
                      Во время раунда все символы <b>WILD</b>, выпавшие на <b>2, 3 и 4 барабанах</b>,{" "}
                      <b>залипают на экране</b> до окончания серии фриспинов со своим случайным множителем (<b>2x, 3x или 5x</b>).
                    </li>
                    <li>
                      Во время раунда действуют специальные барабаны фриспинов.
                    </li>
                    <li>
                      Поверх любого символа (включая залипшие WILD) может появиться оверлейный символ{" "}
                      <b>★ SCATTER</b>, дающий дополнительные фриспины:
                      <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                        <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-2 font-black">
                          5× ★ → <span className="text-amber-300">+20 FS</span>
                        </div>
                        <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-2 font-black">
                          4× ★ → <span className="text-amber-300">+12 FS</span>
                        </div>
                        <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-2 font-black">
                          3× ★ → <span className="text-amber-300">+8 FS</span>
                        </div>
                        <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-2 font-black">
                          2× ★ → <span className="text-amber-300">+4 FS</span>
                        </div>
                      </div>
                    </li>
                    <li>
                      <b>Гарантия минимума 10x:</b> если по итогам серии FREESPIN общий выигрыш составил меньше{" "}
                      <b>10x от ставки</b>, игроку начисляется гарантированный приз ровно <b>10x от ставки</b>.
                    </li>
                    <li>
                      <b>Лимит максимального выигрыша 10 000x:</b> максимальный выигрыш ограничен{" "}
                      <b>10 000x от ставки</b>. При достижении 10 000x раунд мгновенно завершается, выигрыш выплачивается, а оставшиеся фриспины аннулируются.
                    </li>
                  </ul>
                </div>
              )}

              {rulesPage === 3 && (
                <div className="space-y-3">
                  <h3 className="text-sm sm:text-base font-black uppercase text-amber-300">
                    40 ЛИНИЙ ВЫПЛАТ (СХЕМЫ 1–40)
                  </h3>
                  <p className="text-xs text-slate-300">
                    Выигрыши по нескольким линиям суммируются. На каждой отдельной линии оплачивается только самая высокая комбинация слева направо.
                  </p>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {PAYLINES_40.map((line, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-white/10 bg-[#121a30] p-1.5 text-center"
                      >
                        <p className="mb-1 text-[9px] font-black text-amber-300">
                          № {idx + 1}
                        </p>
                        <div className="grid grid-cols-5 gap-[2px]">
                          {Array.from({ length: 3 }).map((_, r) =>
                            Array.from({ length: 5 }).map((__, c) => {
                              const active = line[c] === r;
                              return (
                                <div
                                  key={`${r}-${c}`}
                                  className={`h-2 rounded-[2px] ${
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
                </div>
              )}

              {rulesPage === 4 && (
                <div className="space-y-3">
                  <h3 className="text-sm sm:text-base font-black uppercase text-amber-300">
                    ПАРАМЕТРЫ И ПРАВИЛА ИГРЫ
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-white/10 bg-[#121a30] p-3.5">
                      <p className="text-[11px] text-slate-400 font-bold uppercase">
                        Теоретический возврат (RTP)
                      </p>
                      <p className="text-xl font-black text-emerald-400">96.51%</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[#121a30] p-3.5">
                      <p className="text-[11px] text-slate-400 font-bold uppercase">
                        Волатильность
                      </p>
                      <p className="text-xl font-black text-amber-300">
                        Низкая (частые выплаты)
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[#121a30] p-3.5">
                      <p className="text-[11px] text-slate-400 font-bold uppercase">
                        Диапазон ставок (USD)
                      </p>
                      <p className="text-xl font-black text-white">
                        0.20 $ — 240.00 $
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[#121a30] p-3.5">
                      <p className="text-[11px] text-slate-400 font-bold uppercase">
                        Максимальный выигрыш
                      </p>
                      <p className="text-xl font-black text-amber-300">
                        10 000x от ставки
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Все ставки учитываются в 100% обороте (вейджер) в выбранной валюте аккаунта. За каждый выигрышный раунд начисляется <b>+1 point</b> в программе лояльности GAMERU.
                  </p>
                </div>
              )}

              {rulesPage === 5 && (
                <div className="space-y-3">
                  <h3 className="text-sm sm:text-base font-black uppercase text-amber-300">
                    КАК ИГРАТЬ И УПРАВЛЕНИЕ
                  </h3>
                  <div className="space-y-2 text-xs sm:text-sm">
                    <p>
                      • <b>Кнопки «+» и «−» / меню СТАВКА:</b> изменяют размер общей ставки от минимума (`0.20 $`) до максимума (`240.00 $`) в выбранной валюте.
                    </p>
                    <p>
                      • <b>Кнопка «СПИН» (или клавиша Пробел):</b> запускает вращение 5 барабанов.
                    </p>
                    <p>
                      • <b>Кнопка «Авто»:</b> включает/останавливает автоматическую серию вращений.
                    </p>
                    <p>
                      • <b>Кнопка ⚡ (Турбо):</b> ускоряет анимацию вращения барабанов.
                    </p>
                    <p>
                      • <b>Кнопка ⚙️ (Настройки):</b> управление быстрым спином, звуковыми эффектами, фоновой музыкой и режимом отображения в монетах.
                    </p>
                    <p>
                      • <b>Кнопка 🔊 (Звук) и переключатель «МОН. / валюта»:</b> мгновенное отключение звука и переключение отображения баланса/ставки между валютой и монетами.
                    </p>
                    <p>
                      • <b>Кнопка «i»:</b> открывает данное окно правил и таблицы выплат.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Pagination */}
            <div className="flex items-center justify-between border-t border-amber-400/20 px-4 py-3 sm:px-6">
              <button
                type="button"
                disabled={rulesPage <= 1}
                onClick={() => setRulesPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-1.5 text-xs font-black text-slate-200 hover:border-amber-300 disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Назад</span>
              </button>

              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setRulesPage(p)}
                    className={`h-2.5 w-2.5 rounded-full transition cursor-pointer ${
                      rulesPage === p ? "bg-amber-400 scale-110" : "bg-white/20"
                    }`}
                    aria-label={`Страница ${p}`}
                  />
                ))}
              </div>

              <button
                type="button"
                disabled={rulesPage >= 5}
                onClick={() => setRulesPage((p) => Math.min(5, p + 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-1.5 text-xs font-black text-slate-200 hover:border-amber-300 disabled:opacity-35 cursor-pointer"
              >
                <span>Далее</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
