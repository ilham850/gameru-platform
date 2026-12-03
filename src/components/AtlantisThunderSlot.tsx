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

type ATSymbolId =
  | "WILD"
  | "WILD2X"
  | "WILD3X"
  | "BONUS"
  | "POSEIDON"
  | "OCTOPUS"
  | "SHARK"
  | "RAY"
  | "AMPHORA"
  | "A"
  | "K"
  | "Q"
  | "J"
  | "10"
  | "9";

const COL_HEIGHTS = [3, 4, 5, 5, 4, 3] as const;

interface ATPayEntry {
  id: ATSymbolId;
  name: string;
  pay2?: number;
  pay3: number;
  pay4: number;
  pay5: number;
  pay6: number;
}

// Payout multipliers per way (divided by 10 in evaluation so total bet scales authentically for 3,600 ways)
const AT_PAYTABLE: Record<ATSymbolId, ATPayEntry> = {
  WILD: { id: "WILD", name: "WILD (заменяет символы)", pay3: 0, pay4: 0, pay5: 0, pay6: 0 },
  WILD2X: { id: "WILD2X", name: "WILD 2X (2 символа в столбце)", pay3: 0, pay4: 0, pay5: 0, pay6: 0 },
  WILD3X: { id: "WILD3X", name: "WILD 3X (3 символа в столбце)", pay3: 0, pay4: 0, pay5: 0, pay6: 0 },
  BONUS: { id: "BONUS", name: "BONUS (Бесплатные вращения)", pay3: 0, pay4: 0, pay5: 0, pay6: 0 },
  POSEIDON: { id: "POSEIDON", name: "Посейдон", pay2: 2, pay3: 10, pay4: 25, pay5: 50, pay6: 120 },
  OCTOPUS: { id: "OCTOPUS", name: "Кракен", pay3: 8, pay4: 18, pay5: 36, pay6: 80 },
  SHARK: { id: "SHARK", name: "Акула", pay3: 6, pay4: 14, pay5: 28, pay6: 60 },
  RAY: { id: "RAY", name: "Скат", pay3: 5, pay4: 12, pay5: 24, pay6: 50 },
  AMPHORA: { id: "AMPHORA", name: "Амфора", pay3: 4, pay4: 10, pay5: 20, pay6: 40 },
  A: { id: "A", name: "Туз (A)", pay3: 2.5, pay4: 6, pay5: 12, pay6: 25 },
  K: { id: "K", name: "Король (K)", pay3: 2.5, pay4: 6, pay5: 12, pay6: 25 },
  Q: { id: "Q", name: "Дама (Q)", pay3: 2, pay4: 5, pay5: 10, pay6: 20 },
  J: { id: "J", name: "Валет (J)", pay3: 2, pay4: 5, pay5: 10, pay6: 20 },
  "10": { id: "10", name: "Десятка (10)", pay3: 1.5, pay4: 4, pay5: 8, pay6: 15 },
  "9": { id: "9", name: "Девятка (9)", pay3: 1.5, pay4: 4, pay5: 8, pay6: 15 },
};

const PAYING_SYMBOLS: ATSymbolId[] = [
  "POSEIDON",
  "OCTOPUS",
  "SHARK",
  "RAY",
  "AMPHORA",
  "A",
  "K",
  "Q",
  "J",
  "10",
  "9",
];

const HYPER_BONUS_OPTIONS = [
  { id: "hb1", fs: 8, wildMode: "2X" as const, costMult: 42, label: "8 FS • WILD 2X" },
  { id: "hb2", fs: 12, wildMode: "2X" as const, costMult: 68, label: "12 FS • WILD 2X" },
  { id: "hb3", fs: 15, wildMode: "3X" as const, costMult: 115, label: "15 FS • WILD 3X" },
  { id: "hb4", fs: 20, wildMode: "3X" as const, costMult: 175, label: "20 FS • WILD 3X" },
];

const BET_STEPS_BY_CURRENCY: Record<string, number[]> = {
  USD: [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
  AZN: [0.35, 0.85, 1.7, 3.4, 8.5, 17, 34, 85, 170],
  RUB: [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000],
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function rollATSymbol(
  colIdx: number,
  inFS: boolean,
  fsWildMode: "2X" | "3X",
  hasBonusInCol: boolean
): ATSymbolId {
  const r = Math.random();
  // BONUS (max 1 per reel, tuned low for natural rarity)
  if (!hasBonusInCol && r < (inFS ? 0.022 : 0.014)) {
    return "BONUS";
  }
  // WILD appears on reels 2..5 (indices 1..4); upgraded to WILD2X/WILD3X in FS
  if (colIdx >= 1 && colIdx <= 4 && r < 0.065) {
    if (!inFS) return "WILD";
    if (fsWildMode === "3X") return Math.random() < 0.55 ? "WILD3X" : "WILD2X";
    return Math.random() < 0.25 ? "WILD3X" : "WILD2X";
  }
  if (r < 0.115) return "POSEIDON";
  if (r < 0.175) return "OCTOPUS";
  if (r < 0.245) return "SHARK";
  if (r < 0.320) return "RAY";
  if (r < 0.400) return "AMPHORA";
  if (r < 0.500) return "A";
  if (r < 0.600) return "K";
  if (r < 0.700) return "Q";
  if (r < 0.800) return "J";
  if (r < 0.900) return "10";
  return "9";
}

function generateATGrid(inFS: boolean, fsWildMode: "2X" | "3X", forcedBonuses = 0): ATSymbolId[][] {
  const grid: ATSymbolId[][] = COL_HEIGHTS.map((h, colIdx) => {
    const col: ATSymbolId[] = [];
    let hasBonus = false;
    for (let r = 0; r < h; r++) {
      const sym = rollATSymbol(colIdx, inFS, fsWildMode, hasBonus);
      if (sym === "BONUS") hasBonus = true;
      col.push(sym);
    }
    return col;
  });

  if (forcedBonuses >= 3) {
    for (let c = 0; c < 6; c++) {
      for (let r = 0; r < grid[c].length; r++) {
        if (grid[c][r] === "BONUS") grid[c][r] = "A";
      }
    }
    const cols = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, forcedBonuses);
    for (const c of cols) {
      const row = Math.floor(Math.random() * grid[c].length);
      grid[c][row] = "BONUS";
    }
  }
  return grid;
}

function evaluate3600Ways(
  grid: ATSymbolId[][],
  bet: number
): { totalWin: number; winningCells: Set<string>; topWinLabel: string | null } {
  let totalWin = 0;
  const winningCells = new Set<string>();
  let bestPayout = 0;
  let topWinLabel: string | null = null;

  for (const sym of PAYING_SYMBOLS) {
    const colCounts: number[] = [];
    const colPositions: [number, number][][] = [];

    for (let c = 0; c < 6; c++) {
      let count = 0;
      const pos: [number, number][] = [];
      for (let r = 0; r < grid[c].length; r++) {
        const cell = grid[c][r];
        if (cell === sym) {
          count += 1;
          pos.push([c, r]);
        } else if (cell === "WILD") {
          count += 1;
          pos.push([c, r]);
        } else if (cell === "WILD2X") {
          count += 2;
          pos.push([c, r]);
        } else if (cell === "WILD3X") {
          count += 3;
          pos.push([c, r]);
        }
      }
      if (count === 0) break;
      colCounts.push(count);
      colPositions.push(pos);
    }

    const len = colCounts.length;
    const entry = AT_PAYTABLE[sym];
    const baseMult =
      len === 6
        ? entry.pay6
        : len === 5
        ? entry.pay5
        : len === 4
        ? entry.pay4
        : len === 3
        ? entry.pay3
        : len === 2 && entry.pay2
        ? entry.pay2
        : 0;

    if (baseMult > 0) {
      const ways = colCounts.reduce((acc, v) => acc * v, 1);
      const payout = round2((bet * baseMult * ways) / 10);
      if (payout > 0) {
        totalWin = round2(totalWin + payout);
        for (const colPos of colPositions) {
          for (const [c, r] of colPos) winningCells.add(`${c}-${r}`);
        }
        if (payout > bestPayout) {
          bestPayout = payout;
          topWinLabel = `${len}× ${entry.name} (${ways} путей)`;
        }
      }
    }
  }

  return { totalWin, winningCells, topWinLabel };
}

function playAquaTone(freq: number, dur = 0.08, vol = 0.04, type: OscillatorType = "triangle") {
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

/** Custom Oceanic Vector Symbol Graphic (Zero Emojis) */
const AtlantisSymbolGraphic = React.memo(function AtlantisSymbolGraphic({
  id,
  isWin,
}: {
  id: ATSymbolId;
  isWin: boolean;
}) {
  const glow = isWin
    ? "scale-110 drop-shadow-[0_0_18px_rgba(251,191,36,0.95)]"
    : "drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]";

  if (id === "WILD" || id === "WILD2X" || id === "WILD3X") {
    const badge = id === "WILD3X" ? "3X" : id === "WILD2X" ? "2X" : null;
    const ringColor =
      id === "WILD3X" ? "#e879f9" : id === "WILD2X" ? "#22d3ee" : "#fbbf24";
    return (
      <div className={`relative flex h-full w-full items-center justify-center transition-transform duration-200 ${glow}`}>
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <defs>
            <linearGradient id={`atWild_${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="40" fill="#071936" stroke={ringColor} strokeWidth="4" />
          <path
            d="M50 14 L50 82 M30 28 L30 48 Q30 58 50 58 Q70 58 70 48 L70 28 M24 34 L30 22 L36 34 M44 22 L50 10 L56 22 M64 34 L70 22 L76 34"
            fill="none"
            stroke={`url(#atWild_${id})`}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          className="absolute bottom-0.5 rounded-full border border-amber-200 bg-[#07152e]/95 px-1.5 py-0.5 text-[8px] sm:text-[10px] font-black leading-none text-amber-300"
        >
          {badge ? `WILD ${badge}` : "WILD"}
        </span>
      </div>
    );
  }

  if (id === "BONUS") {
    return (
      <div className={`relative flex h-full w-full items-center justify-center transition-transform duration-200 ${glow}`}>
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <defs>
            <radialGradient id="atPearl" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#67e8f9" />
              <stop offset="100%" stopColor="#0284c7" />
            </radialGradient>
          </defs>
          <path
            d="M14 60 Q50 12 86 60 Q70 84 50 84 Q30 84 14 60 Z"
            fill="#1e3a8a"
            stroke="#fbbf24"
            strokeWidth="4"
          />
          <circle cx="50" cy="54" r="18" fill="url(#atPearl)" stroke="#fde047" strokeWidth="2.5" />
        </svg>
        <span className="absolute bottom-0.5 rounded-full border border-cyan-200 bg-gradient-to-r from-amber-400 to-yellow-400 px-1.5 py-0.5 text-[8px] sm:text-[9px] font-black leading-none text-slate-950">
          BONUS
        </span>
      </div>
    );
  }

  if (id === "POSEIDON") {
    return (
      <svg viewBox="0 0 100 100" className={`h-full w-full transition-transform duration-200 ${glow}`}>
        <circle cx="50" cy="50" r="40" fill="#0c2a4d" stroke="#fbbf24" strokeWidth="3.5" />
        <path d="M26 36 L34 20 L50 30 L66 20 L74 36 Z" fill="#facc15" stroke="#92400e" strokeWidth="2" />
        <circle cx="50" cy="52" r="15" fill="#fde68a" />
        <path d="M32 62 Q50 86 68 62 Q58 72 50 72 Q42 72 32 62 Z" fill="#e2e8f0" />
        <circle cx="44" cy="49" r="2.2" fill="#0f172a" />
        <circle cx="56" cy="49" r="2.2" fill="#0f172a" />
      </svg>
    );
  }

  if (id === "OCTOPUS") {
    return (
      <svg viewBox="0 0 100 100" className={`h-full w-full transition-transform duration-200 ${glow}`}>
        <ellipse cx="50" cy="42" rx="24" ry="26" fill="#c026d3" stroke="#f0abfc" strokeWidth="3" />
        <path
          d="M28 58 Q18 76 26 86 M40 64 Q36 80 42 88 M60 64 Q64 80 58 88 M72 58 Q82 76 74 86"
          fill="none"
          stroke="#e879f9"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="42" cy="44" r="3.5" fill="#fef08a" />
        <circle cx="58" cy="44" r="3.5" fill="#fef08a" />
      </svg>
    );
  }

  if (id === "SHARK") {
    return (
      <svg viewBox="0 0 100 100" className={`h-full w-full transition-transform duration-200 ${glow}`}>
        <path
          d="M14 56 Q44 26 84 48 Q66 68 42 68 L22 76 L28 60 Z"
          fill="#0284c7"
          stroke="#7dd3fc"
          strokeWidth="3"
        />
        <path d="M48 36 L58 16 L64 38 Z" fill="#0369a1" stroke="#7dd3fc" strokeWidth="2.5" />
        <circle cx="70" cy="48" r="2.8" fill="#fef08a" />
      </svg>
    );
  }

  if (id === "RAY") {
    return (
      <svg viewBox="0 0 100 100" className={`h-full w-full transition-transform duration-200 ${glow}`}>
        <path
          d="M50 18 L86 50 L54 70 L50 88 L46 70 L14 50 Z"
          fill="#0d9488"
          stroke="#5eead4"
          strokeWidth="3"
        />
        <circle cx="44" cy="42" r="2.6" fill="#fef08a" />
        <circle cx="56" cy="42" r="2.6" fill="#fef08a" />
      </svg>
    );
  }

  if (id === "AMPHORA") {
    return (
      <svg viewBox="0 0 100 100" className={`h-full w-full transition-transform duration-200 ${glow}`}>
        <path
          d="M38 18 H62 L58 30 C72 40 72 68 58 82 H42 C28 68 28 40 42 30 Z"
          fill="#d97706"
          stroke="#fde047"
          strokeWidth="3"
        />
        <path d="M38 30 C24 32 24 48 34 52 M62 30 C76 32 76 48 66 52" fill="none" stroke="#fde047" strokeWidth="3.5" />
        <line x1="34" y1="54" x2="66" y2="54" stroke="#fef08a" strokeWidth="3" />
      </svg>
    );
  }

  // Oceanic Royal Card Ranks (A, K, Q, J, 10, 9)
  const palette: Record<string, string> = {
    A: "from-amber-200 via-yellow-400 to-orange-500",
    K: "from-rose-300 via-pink-400 to-rose-600",
    Q: "from-fuchsia-300 via-purple-400 to-indigo-500",
    J: "from-cyan-200 via-sky-400 to-blue-600",
    "10": "from-emerald-200 via-teal-400 to-cyan-600",
    "9": "from-slate-200 via-sky-300 to-indigo-400",
  };

  return (
    <span
      className={`select-none bg-gradient-to-b ${
        palette[id] ?? "from-cyan-200 to-blue-500"
      } bg-clip-text text-xl sm:text-3xl md:text-4xl font-black tracking-tight text-transparent transition-transform duration-200 ${glow}`}
      style={{ WebkitTextStroke: "1px rgba(255,255,255,0.28)" }}
    >
      {id}
    </span>
  );
});

export default function AtlantisThunderSlot({ game }: { game: GameItem }) {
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
  const [betIndex, setBetIndex] = useState(2);
  const currentBet = betSteps[Math.min(betIndex, betSteps.length - 1)] ?? betSteps[0];

  const [grid, setGrid] = useState<ATSymbolId[][]>(() => generateATGrid(false, "2X"));
  const [spinningCols, setSpinningCols] = useState<boolean[]>([
    false,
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
    false,
  ]);
  const [isSpinning, setIsSpinning] = useState(false);

  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [lastWin, setLastWin] = useState(0);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Free Spins state
  const [fsActive, setFsActive] = useState(false);
  const [fsRemaining, setFsRemaining] = useState(0);
  const [fsTotalWin, setFsTotalWin] = useState(0);
  const [fsWildMode, setFsWildMode] = useState<"2X" | "3X">("2X");

  // Controls & Modals
  const [soundOn, setSoundOn] = useState(true);
  const [turbo, setTurbo] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [hyperBonusOpen, setHyperBonusOpen] = useState(false);
  const [selectedHyper, setSelectedHyper] = useState<(typeof HYPER_BONUS_OPTIONS)[number] | null>(
    null
  );
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const fsStorageKey = useMemo(
    () => `gameru_at_fs_${user.isLoggedIn ? user.id : "guest"}`,
    [user.isLoggedIn, user.id]
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(fsStorageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        fsActive?: boolean;
        fsRemaining?: number;
        fsTotalWin?: number;
        fsWildMode?: "2X" | "3X";
        betIndex?: number;
      };
      if (saved.fsActive && (saved.fsRemaining ?? 0) > 0) {
        setFsActive(true);
        setFsRemaining(saved.fsRemaining ?? 0);
        setFsTotalWin(saved.fsTotalWin ?? 0);
        setFsWildMode(saved.fsWildMode === "3X" ? "3X" : "2X");
        if (typeof saved.betIndex === "number") setBetIndex(saved.betIndex);
      }
    } catch {
      // ignore
    }
  }, [fsStorageKey]);

  useEffect(() => {
    try {
      if (fsActive && fsRemaining > 0) {
        localStorage.setItem(
          fsStorageKey,
          JSON.stringify({ fsActive, fsRemaining, fsTotalWin, fsWildMode, betIndex })
        );
      } else {
        localStorage.removeItem(fsStorageKey);
      }
    } catch {
      // ignore
    }
  }, [fsStorageKey, fsActive, fsRemaining, fsTotalWin, fsWildMode, betIndex]);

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
    (forcedHyper?: { fs: number; wildMode: "2X" | "3X" }) => {
      if (isSpinning) return;

      if (!user.isLoggedIn) {
        setAutoSpin(false);
        setAuthModalOpen(true);
        return;
      }

      const inFS = fsActive && fsRemaining > 0 && !forcedHyper;

      if (!inFS && !forcedHyper) {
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
      setSpinningCols([true, true, true, true, true, true]);
      setBouncingCols([false, false, false, false, false, false]);
      if (soundOn) playAquaTone(250, 0.08, 0.04, "sine");

      const finalGrid = generateATGrid(
        inFS,
        forcedHyper ? forcedHyper.wildMode : fsWildMode,
        forcedHyper ? 3 : 0
      );

      const stepMs = turbo ? 75 : 145;
      const firstMs = turbo ? 120 : 270;
      const delays = [0, 1, 2, 3, 4, 5].map((i) => firstMs + i * stepMs);

      [0, 1, 2, 3, 4, 5].forEach((colIdx) => {
        const t = setTimeout(() => {
          setGrid((prev) => {
            const next = [...prev];
            next[colIdx] = finalGrid[colIdx];
            return next;
          });
          setSpinningCols((prev) => {
            const next = [...prev];
            next[colIdx] = false;
            return next;
          });
          setBouncingCols((prev) => {
            const next = [...prev];
            next[colIdx] = true;
            return next;
          });
          if (soundOn) playAquaTone(190 + colIdx * 42, 0.055, 0.04, "triangle");

          const clr = setTimeout(() => {
            setBouncingCols((prev) => {
              const next = [...prev];
              next[colIdx] = false;
              return next;
            });
          }, 240);
          timersRef.current.push(clr);

          if (colIdx === 5) {
            const evalRes = evaluate3600Ways(finalGrid, currentBet);
            const winAmt = evalRes.totalWin;
            const winSet = new Set<string>(evalRes.winningCells);

            // Count BONUS symbols
            let bonusCount = 0;
            const bonusCoords: string[] = [];
            for (let c = 0; c < 6; c++) {
              for (let r = 0; r < finalGrid[c].length; r++) {
                if (finalGrid[c][r] === "BONUS") {
                  bonusCount++;
                  bonusCoords.push(`${c}-${r}`);
                }
              }
            }

            if (winAmt > 0) {
              addBalance(winAmt);
              recordSpinStats(winAmt, game.title, game.slug);
              setLastWin(winAmt);
              setWinningCells(winSet);
              if (soundOn) {
                playAquaTone(523, 0.13, 0.055, "triangle");
                const s2 = setTimeout(() => playAquaTone(784, 0.2, 0.06, "triangle"), 110);
                timersRef.current.push(s2);
              }
            } else {
              recordSpinStats(0, game.title, game.slug);
            }

            if (forcedHyper) {
              bonusCoords.forEach((k) => winSet.add(k));
              setWinningCells(new Set(winSet));
              setFsActive(true);
              setFsRemaining(forcedHyper.fs);
              setFsTotalWin(0);
              setFsWildMode(forcedHyper.wildMode);
              setAutoSpin(false);
              setBannerMsg(
                `HYPER BONUS! Активировано ${forcedHyper.fs} Free Spins (WILD ${forcedHyper.wildMode})`
              );
              setIsSpinning(false);
              return;
            }

            if (!inFS) {
              if (bonusCount >= 3) {
                const awarded =
                  bonusCount >= 6 ? 20 : bonusCount === 5 ? 15 : bonusCount === 4 ? 12 : 8;
                bonusCoords.forEach((k) => winSet.add(k));
                setWinningCells(new Set(winSet));
                setFsActive(true);
                setFsRemaining(awarded);
                setFsTotalWin(0);
                setFsWildMode(bonusCount >= 5 ? "3X" : "2X");
                setAutoSpin(false);
                setBannerMsg(
                  `БЕСПЛАТНЫЕ ВРАЩЕНИЯ! ${bonusCount} BONUS → ${awarded} FS (WILD 2X / 3X)`
                );
              } else if (winAmt > 0 && evalRes.topWinLabel) {
                setBannerMsg(`${evalRes.topWinLabel} • +${formatMoney(winAmt)}`);
              }
              setIsSpinning(false);
              return;
            }

            // During Free Spins: +3 FS for 2 BONUS (or +5/+8 for 3+/4+)
            const newTotal = round2(fsTotalWin + winAmt);
            setFsTotalWin(newTotal);

            let extraFs = 0;
            if (bonusCount === 2) extraFs = 3;
            else if (bonusCount === 3) extraFs = 5;
            else if (bonusCount >= 4) extraFs = 8;

            const nextRem = fsRemaining - 1 + extraFs;
            if (extraFs > 0) {
              bonusCoords.forEach((k) => winSet.add(k));
              setWinningCells(new Set(winSet));
              setBannerMsg(`РЕТРИГГЕР! ${bonusCount} BONUS → +${extraFs} Free Spins!`);
            } else if (winAmt > 0 && evalRes.topWinLabel) {
              setBannerMsg(`${evalRes.topWinLabel} • +${formatMoney(winAmt)}`);
            }

            if (nextRem > 0) {
              setFsRemaining(nextRem);
            } else {
              setFsActive(false);
              setFsRemaining(0);
              setAutoSpin(false);
              setBannerMsg(`Free Spins завершены! Итоговый выигрыш: ${formatMoney(newTotal)}`);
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
      fsWildMode,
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

  // Auto-spin loop
  useEffect(() => {
    if (!autoSpin || isSpinning) return;
    const t = setTimeout(() => runSpin(), turbo ? 340 : 750);
    return () => clearTimeout(t);
  }, [autoSpin, isSpinning, turbo, runSpin]);

  // Space / Enter shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (rulesOpen || hyperBonusOpen) {
        if (e.key === "Escape") {
          setRulesOpen(false);
          setHyperBonusOpen(false);
          setSelectedHyper(null);
        }
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (!isSpinning) runSpin();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSpinning, runSpin, rulesOpen, hyperBonusOpen]);

  const handleConfirmHyper = () => {
    if (!selectedHyper || isSpinning || fsActive) return;
    if (!user.isLoggedIn) {
      setHyperBonusOpen(false);
      setSelectedHyper(null);
      setAuthModalOpen(true);
      return;
    }
    const cost = round2(currentBet * selectedHyper.costMult);
    const check = canUseBonusBuy(cost);
    if (!check.ok) {
      setBannerMsg(check.reason || "HYPER BONUS недоступен при активных бонусных средствах FS.");
      setHyperBonusOpen(false);
      setSelectedHyper(null);
      return;
    }
    const ok = deductBalance(cost, "bet");
    if (!ok) {
      setHyperBonusOpen(false);
      setSelectedHyper(null);
      setDepositModalOpen(true);
      return;
    }
    const pick = { fs: selectedHyper.fs, wildMode: selectedHyper.wildMode };
    setHyperBonusOpen(false);
    setSelectedHyper(null);
    runSpin(pick);
  };

  const minHyperCost = round2(currentBet * HYPER_BONUS_OPTIONS[0].costMult);
  const canOpenHyper =
    !fsActive &&
    !isSpinning &&
    (!user.isLoggedIn || (balance >= minHyperCost && canUseBonusBuy(minHyperCost).ok));

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#031024] text-slate-100 select-none">
      {/* Lightweight Animated Underwater Atlantis Backdrop (GPU-friendly CSS + SVG fish silhouettes, zero MP4 lag) */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, rgba(56,189,248,0.28) 0%, rgba(7,37,74,0.88) 45%, #031024 90%)",
        }}
      >
        {/* Volumetric underwater light rays */}
        <div
          className="absolute -top-10 left-[12%] h-[70%] w-32 rotate-[14deg] opacity-15"
          style={{
            background: "linear-gradient(180deg, rgba(125,211,252,0.85), transparent)",
          }}
        />
        <div
          className="absolute -top-10 right-[18%] h-[65%] w-40 -rotate-[12deg] opacity-12"
          style={{
            background: "linear-gradient(180deg, rgba(56,189,248,0.75), transparent)",
          }}
        />

        {/* Subtle Underwater Fish Silhouettes */}
        <svg
          viewBox="0 0 120 40"
          className="hidden sm:block absolute top-[18%] left-[8%] w-24 opacity-20 text-cyan-300 animate-pulse"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M15 20 Q45 4 75 20 Q45 36 15 20 Z M72 20 L92 10 L88 20 L92 30 Z" />
        </svg>
        <svg
          viewBox="0 0 120 40"
          className="hidden sm:block absolute bottom-[22%] right-[6%] w-28 -scale-x-100 opacity-15 text-sky-300"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M15 20 Q45 4 75 20 Q45 36 15 20 Z M72 20 L92 10 L88 20 L92 30 Z" />
        </svg>
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-20 flex h-14 sm:h-16 w-full items-center justify-between gap-2 border-b border-cyan-400/20 bg-[#04142b]/95 px-3 sm:px-5">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-[#072042] px-3 text-xs font-extrabold text-cyan-200 transition hover:border-amber-300 hover:text-amber-200"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Каталог</span>
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-xs sm:text-base font-black uppercase tracking-wider bg-gradient-to-r from-cyan-200 via-amber-300 to-cyan-300 bg-clip-text text-transparent">
              ATLANTIS THUNDER
            </h1>
            <p className="hidden sm:block text-[10px] font-semibold text-cyan-200/70">
              3 600 путей (3×4×5×5×4×3) • WILD 2X / 3X • HYPER BONUS
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setCurrencyMenuOpen((v) => !v)}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/35 bg-[#072042] px-2.5 text-xs font-black text-amber-300 cursor-pointer"
            >
              <Wallet className="h-3.5 w-3.5 text-amber-400" />
              <span className="tabular-nums">{formatMoney(balance)}</span>
              <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
            </button>
            {currencyMenuOpen && (
              <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-44 rounded-2xl border border-cyan-400/35 bg-[#061833] p-1.5 shadow-2xl">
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

      {/* Center Stage: 3x4x5x5x4x3 Diamond-Shaped 3,600 Ways Grid */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-2.5 px-2 py-2.5 sm:px-5 sm:py-4">
        {fsActive && (
          <div className="flex w-full max-w-[820px] flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-cyan-300/70 bg-gradient-to-r from-[#07264d]/95 via-[#0b3363]/95 to-[#07264d]/95 px-4 py-2 text-xs shadow-[0_0_28px_rgba(34,211,238,0.3)]">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-gradient-to-r from-amber-400 to-cyan-300 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-950">
                FREE SPINS: {fsRemaining}
              </span>
              <span className="font-black text-cyan-200">
                Активны WILD 2X / WILD 3X
              </span>
            </div>
            <span className="font-black tabular-nums text-amber-300">
              Выигрыш FS: {formatMoney(fsTotalWin)}
            </span>
          </div>
        )}

        {bannerMsg && (
          <div className="w-full max-w-[820px] rounded-2xl border border-amber-400/60 bg-[#072044]/95 px-4 py-1.5 text-center text-xs sm:text-sm font-black text-amber-200 shadow-[0_0_22px_rgba(251,191,36,0.28)]">
            {bannerMsg}
          </div>
        )}

        {/* Ornate Atlantis Gold & Sea-Crystal 6-Reel Frame */}
        <div className="relative w-full max-w-[860px] rounded-[26px] border-[3px] border-amber-400/75 bg-gradient-to-b from-[#092952]/95 via-[#061c3a]/95 to-[#041126]/95 p-2 sm:p-4 shadow-[0_24px_75px_rgba(0,0,0,0.85),0_0_40px_rgba(56,189,248,0.2)]">
          <div className="grid grid-cols-6 items-center gap-1 sm:gap-2">
            {COL_HEIGHTS.map((heightCount, colIdx) => {
              const isColSpinning = spinningCols[colIdx];
              const isColBouncing = bouncingCols[colIdx];
              return (
                <div
                  key={colIdx}
                  className={`flex flex-col justify-center gap-1 sm:gap-1.5 overflow-hidden rounded-xl border border-cyan-300/25 bg-gradient-to-b from-[#041124]/90 via-[#082246]/90 to-[#041124]/90 p-1 sm:p-1.5 ${
                    isColSpinning
                      ? "animate-reel-spin"
                      : isColBouncing
                      ? "animate-reel-stop-bounce"
                      : ""
                  }`}
                >
                  {Array.from({ length: heightCount }).map((_, rowIdx) => {
                    const sym = grid[colIdx][rowIdx];
                    const isWin = winningCells.has(`${colIdx}-${rowIdx}`);
                    return (
                      <div
                        key={rowIdx}
                        className="flex h-[54px] sm:h-[68px] md:h-[78px] w-full items-center justify-center p-0.5"
                      >
                        <AtlantisSymbolGraphic id={sym} isWin={isWin} />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Bottom Control Bar */}
      <footer className="relative z-20 border-t border-cyan-400/25 bg-[#041329]/95 px-3 py-2.5 sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2.5">
          {/* Left: Info (i), Sound, HYPER BONUS, Bet & Win */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              aria-label="Правила игры"
              title="Правила игры и таблица выплат"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-[#082246] text-amber-300 cursor-pointer"
            >
              <Info className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              aria-label={soundOn ? "Выключить звук" : "Включить звук"}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-[#082246] text-cyan-200 cursor-pointer"
            >
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
            </button>

            <button
              type="button"
              disabled={!canOpenHyper}
              onClick={() => setHyperBonusOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300/65 bg-gradient-to-r from-amber-500/25 via-cyan-500/25 to-amber-500/25 px-3 text-[11px] font-black uppercase tracking-wider text-amber-200 transition hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-amber-300" />
              <span>HYPER BONUS</span>
            </button>

            <div className="hidden lg:flex items-center gap-3 pl-2">
              <div>
                <p className="text-[9px] font-bold uppercase text-cyan-200/70">СТАВКА</p>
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
              <span className="text-[9px] font-bold uppercase text-cyan-200/70">СТАВКА</span>
              <span className="text-xs font-black tabular-nums text-amber-300">
                {formatMoney(currentBet)}
              </span>
            </div>

            <button
              type="button"
              disabled={isSpinning || fsActive || betIndex <= 0}
              onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
              aria-label="Уменьшить ставку"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-400/45 bg-[#082246] text-amber-300 disabled:opacity-35 cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              aria-label="Автоспин"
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
              onClick={() => runSpin()}
              aria-label="Спин"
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
              className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-400/45 bg-[#082246] text-amber-300 disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </footer>

      {/* HYPER BONUS Modal (4 Tiers + ДА / НЕТ Confirmation) */}
      {hyperBonusOpen && (
        <div
          onClick={() => {
            setHyperBonusOpen(false);
            setSelectedHyper(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl border-2 border-cyan-300/60 bg-gradient-to-b from-[#0a274d] via-[#061936] to-[#031024] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
          >
            <div className="flex items-center justify-between border-b border-cyan-300/20 pb-3">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-amber-300" />
                <h2 className="text-base font-black uppercase tracking-wider text-amber-300">
                  HYPER BONUS
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setHyperBonusOpen(false);
                  setSelectedHyper(null);
                }}
                aria-label="Закрыть"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedHyper ? (
              <div className="mt-4 space-y-4 text-center">
                <div className="mx-auto h-20 w-20">
                  <AtlantisSymbolGraphic
                    id={selectedHyper.wildMode === "3X" ? "WILD3X" : "WILD2X"}
                    isWin={true}
                  />
                </div>
                <div>
                  <p className="text-base font-black text-white">{selectedHyper.label}</p>
                  <p className="mt-1 text-xs text-cyan-100/80">
                    Мгновенный запуск бесплатных вращений по ставке {formatMoney(currentBet)}
                  </p>
                  <p className="mt-2 text-lg font-black text-amber-300">
                    Стоимость ({selectedHyper.costMult}x):{" "}
                    {formatMoney(round2(currentBet * selectedHyper.costMult))}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedHyper(null)}
                    className="h-11 rounded-2xl border border-white/15 bg-white/5 text-xs font-black uppercase text-slate-200 cursor-pointer"
                  >
                    НЕТ
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmHyper}
                    className="glow-gold h-11 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 text-xs font-black uppercase text-slate-950 cursor-pointer"
                  >
                    ДА
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                <p className="text-xs text-cyan-100/80">
                  Выберите пакет HYPER BONUS для текущей ставки{" "}
                  <strong className="text-amber-300">{formatMoney(currentBet)}</strong>:
                </p>
                {HYPER_BONUS_OPTIONS.map((opt) => {
                  const cost = round2(currentBet * opt.costMult);
                  const affordable = !user.isLoggedIn || balance >= cost;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!affordable}
                      onClick={() => setSelectedHyper(opt)}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-cyan-300/35 bg-[#061e3d] px-4 py-3 text-left transition hover:border-amber-300 disabled:opacity-40 cursor-pointer"
                    >
                      <div>
                        <p className="text-sm font-black text-white">{opt.label}</p>
                        <p className="text-[11px] text-cyan-200/75">
                          {opt.costMult}x от ставки • 3 600 путей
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

      {/* Russian Rules & Paytable Modal */}
      {rulesOpen && (
        <div
          onClick={() => setRulesOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-2 border-amber-400/55 bg-gradient-to-b from-[#0b274d] via-[#061a36] to-[#031024] shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
          >
            <div className="flex items-center justify-between border-b border-cyan-300/20 px-5 py-4">
              <div>
                <h2 className="text-base sm:text-lg font-black uppercase tracking-wider text-amber-300">
                  ПРАВИЛА ИГРЫ • ATLANTIS THUNDER
                </h2>
                <p className="text-[11px] text-cyan-200/75">
                  3 600 путей выигрыша (3×4×5×5×4×3) • RTP {game.rtp}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                aria-label="Закрыть правила"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5 text-xs text-slate-200 leading-relaxed">
              <div className="rounded-2xl border border-cyan-300/25 bg-[#04142b]/90 p-3.5 space-y-1.5">
                <h3 className="font-black uppercase text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  3 600 путей и символы WILD / WILD 2X / WILD 3X
                </h3>
                <p>
                  Поле имеет схему <strong>3×4×5×5×4×3</strong> (<strong>3 600 путей</strong>).
                  Выигрыши засчитываются за совпадение одинаковых символов на соседних барабанах
                  слева направо начиная с 1-го барабана.
                </p>
                <p>
                  <strong>WILD</strong> заменяет все символы кроме BONUS.{" "}
                  <strong>WILD 2X</strong> считается за <strong>2 символа</strong> в столбце, а{" "}
                  <strong>WILD 3X</strong> — за <strong>3 символа</strong> в столбце, многократно
                  увеличивая число выигрышных путей.
                </p>
              </div>

              <div className="rounded-2xl border border-cyan-300/25 bg-[#04142b]/90 p-3.5 space-y-1.5">
                <h3 className="font-black uppercase text-cyan-300">
                  Бесплатные вращения и HYPER BONUS
                </h3>
                <p>
                  Выпадение <strong>3, 4, 5 или 6 символов BONUS</strong> запускает{" "}
                  <strong>8, 12, 15 или 20 Free Spins</strong>. Во время Free Spins все WILD
                  заменяются на <strong>WILD 2X / WILD 3X</strong>, а выпадение{" "}
                  <strong>2 BONUS</strong> добавляет <strong>+3 вращения</strong>.
                </p>
                <p>
                  Через кнопку <strong>HYPER BONUS</strong> можно сразу приобрести серию из 8, 12,
                  15 или 20 Free Spins с усиленными WILD 2X / 3X.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PAYING_SYMBOLS.map((id) => {
                  const e = AT_PAYTABLE[id];
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#04142b]/85 px-3 py-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-8 w-8 shrink-0">
                          <AtlantisSymbolGraphic id={id} isWin={false} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-black text-white">{e.name}</p>
                          <p className="text-[10px] text-cyan-200/70">
                            {e.pay2 ? `2×:${e.pay2} • ` : ""}
                            3×:{e.pay3} • 4×:{e.pay4} • 5×:{e.pay5} • 6×:{e.pay6}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-400">
                Все ставки засчитываются в 100% оборот платформы GAMERU, а каждый выигрышный спин
                дополнительно приносит <strong>+1 point</strong>.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
