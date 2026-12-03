"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Home,
  Info,
  Minus,
  Plus,
  Sparkles,
  Trophy,
  X,
  ChevronDown,
  Check,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, type CurrencyCode, useCasino } from "@/context/CasinoContext";
import BonusBuyConfirmModal from "@/components/BonusBuyConfirmModal";

const COLS = 6;
const ROWS = 5;

const OLYMPUS_FS_CONFIG = {
  triggerScatters: 4,
  awardedSpins: 15,
  retriggerScatters: 3,
  retriggerSpins: 5,
  autoStartDelaySec: 4,
};

interface OlympusSymbol {
  id: string;
  icon: string;
  imageSrc?: string;
  label: string;
  kind: "regular" | "scatter" | "multiplier";
  pay8?: number; // 8-9 symbols
  pay10?: number; // 10-11 symbols
  pay12?: number; // 12+ symbols
  multiplierValue?: number;
  gradient: string;
}

interface OlympusCell {
  uid: string;
  symbol: OlympusSymbol;
  isNew?: boolean;
  fallRows?: number;
  fallKey?: number;
}

interface PersistedOlympusFS {
  remainingSpins: number;
  totalSpins: number;
  freeSpinsWin: number;
  totalMultiplier: number;
  betIndex: number;
  currency: CurrencyCode;
}

const REGULAR_SYMBOLS: OlympusSymbol[] = [
  { id: "crown", icon: "👑", imageSrc: "/symbols/golden-olympus/zeus_crown.png", label: "Корона Зевса", kind: "regular", pay8: 10, pay10: 25, pay12: 50, gradient: "from-amber-400/25 to-yellow-600/20" },
  { id: "hourglass", icon: "⏳", imageSrc: "/symbols/golden-olympus/hourglass.png", label: "Песочные часы", kind: "regular", pay8: 2.5, pay10: 10, pay12: 25, gradient: "from-sky-400/25 to-indigo-600/20" },
  { id: "ring", icon: "💍", imageSrc: "/symbols/golden-olympus/olympus_ring.png", label: "Кольцо Олимпа", kind: "regular", pay8: 2, pay10: 5, pay12: 15, gradient: "from-amber-300/25 to-rose-600/20" },
  { id: "chalice", icon: "🏆", imageSrc: "/symbols/golden-olympus/gold_chalice.png", label: "Золотой кубок", kind: "regular", pay8: 1.5, pay10: 2, pay12: 12, gradient: "from-yellow-400/25 to-orange-600/20" },
  { id: "ruby", icon: "♦️", imageSrc: "/symbols/golden-olympus/ruby.png", label: "Рубин", kind: "regular", pay8: 1, pay10: 1.5, pay12: 10, gradient: "from-rose-500/25 to-red-700/20" },
  { id: "amethyst", icon: "🟣", imageSrc: "/symbols/golden-olympus/amethyst.png", label: "Аметист", kind: "regular", pay8: 0.8, pay10: 1.2, pay12: 8, gradient: "from-purple-500/25 to-fuchsia-700/20" },
  { id: "topaz", icon: "🟡", imageSrc: "/symbols/golden-olympus/topaz.png", label: "Топаз", kind: "regular", pay8: 0.5, pay10: 1, pay12: 5, gradient: "from-yellow-300/25 to-amber-500/20" },
  { id: "emerald", icon: "🟢", imageSrc: "/symbols/golden-olympus/emerald.png", label: "Изумруд", kind: "regular", pay8: 0.4, pay10: 0.9, pay12: 4, gradient: "from-emerald-400/25 to-green-700/20" },
  { id: "sapphire", icon: "🔵", imageSrc: "/symbols/golden-olympus/sapphire.png", label: "Сапфир", kind: "regular", pay8: 0.25, pay10: 0.75, pay12: 2, gradient: "from-sky-400/25 to-blue-700/20" },
];

const OLYMPUS_SCATTER: OlympusSymbol = {
  id: "olympus_scatter",
  icon: "🏛️",
  imageSrc: "/symbols/golden-olympus/olympus_scatter.png",
  label: "Храм Олимпа (SCATTER)",
  kind: "scatter",
  pay8: 15,
  pay10: 40,
  pay12: 100,
  gradient: "from-amber-400/35 via-sky-500/25 to-yellow-500/35",
};

const CLUSTER_PAY_SYMBOLS: OlympusSymbol[] = [OLYMPUS_SCATTER, ...REGULAR_SYMBOLS];

function getSymbolImgClass(sym: OlympusSymbol): string {
  if (sym.id === "hourglass") {
    return "max-w-[74%] max-h-[76%] h-[76%] w-[74%] object-contain pointer-events-none select-none";
  }
  if (sym.kind === "scatter") {
    return "h-[88%] w-[88%] object-contain pointer-events-none select-none";
  }
  return "h-[82%] w-[82%] object-contain pointer-events-none select-none";
}

const MULTIPLIER_ORBS: { value: number; weight: number; gradient: string }[] = [
  { value: 2, weight: 32, gradient: "from-emerald-400 to-teal-600" },
  { value: 3, weight: 24, gradient: "from-sky-400 to-blue-600" },
  { value: 5, weight: 18, gradient: "from-indigo-400 to-violet-600" },
  { value: 10, weight: 12, gradient: "from-fuchsia-400 to-purple-600" },
  { value: 25, weight: 7, gradient: "from-amber-400 to-orange-600" },
  { value: 50, weight: 4.5, gradient: "from-rose-400 to-red-600" },
  { value: 100, weight: 2.5, gradient: "from-yellow-300 via-amber-400 to-sky-400" },
];

let uidCounter = 1;
function nextUid() {
  uidCounter += 1;
  return `oc-${uidCounter}`;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function playTone(
  freq: number,
  duration = 0.16,
  type: OscillatorType = "triangle",
  gainPeak = 0.08
) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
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

function playThunderStrike() {
  playTone(130, 0.45, "sawtooth", 0.08);
  setTimeout(() => playTone(880, 0.25, "sine", 0.09), 60);
  setTimeout(() => playTone(1174.66, 0.3, "triangle", 0.08), 140);
}

function playTumbleChime(step: number) {
  const base = 440 * Math.pow(1.12, Math.min(step, 8));
  playTone(base, 0.18, "sine", 0.08);
}

function pickMultiplierOrb(): OlympusSymbol {
  const total = MULTIPLIER_ORBS.reduce((acc, m) => acc + m.weight, 0);
  let r = Math.random() * total;
  let chosen = MULTIPLIER_ORBS[0];
  for (const orb of MULTIPLIER_ORBS) {
    r -= orb.weight;
    if (r <= 0) {
      chosen = orb;
      break;
    }
  }
  return {
    id: `mult_${chosen.value}`,
    icon: `${chosen.value}x`,
    label: `Множитель ${chosen.value}x`,
    kind: "multiplier",
    multiplierValue: chosen.value,
    gradient: chosen.gradient,
  };
}

function pickOlympusSymbol(
  allowScatter: boolean,
  inFreeSpins: boolean
): OlympusSymbol {
  const r = Math.random();
  // Multiplier orbs appear more frequently during Free Spins, rarer in base game
  const multChance = inFreeSpins ? 0.048 : 0.018;
  if (r < multChance) {
    return pickMultiplierOrb();
  }
  // Scatter chance balanced for 4+ Free Spins triggers and rare 8+ Cluster Pays
  const scatterChance = inFreeSpins ? 0.012 : 0.016;
  if (allowScatter && r < multChance + scatterChance) {
    return OLYMPUS_SCATTER;
  }

  // Flatter regular symbol weights for balanced 8+ Cluster Pays frequency on 6x5
  const weights = [10, 11, 11, 11, 12, 12, 12, 12, 12];
  const total = weights.reduce((a, b) => a + b, 0);
  let pick = Math.random() * total;
  for (let i = 0; i < REGULAR_SYMBOLS.length; i++) {
    pick -= weights[i];
    if (pick <= 0) return REGULAR_SYMBOLS[i];
  }
  return REGULAR_SYMBOLS[REGULAR_SYMBOLS.length - 1];
}

function generateOlympusGrid(inFreeSpins: boolean): OlympusCell[][] {
  return Array.from({ length: COLS }, () =>
    Array.from({ length: ROWS }, () => {
      const sym = pickOlympusSymbol(true, inFreeSpins);
      return { uid: nextUid(), symbol: sym, isNew: true };
    })
  );
}

function evaluateClusterPays(grid: OlympusCell[][], bet: number) {
  const counts = new Map<string, { sym: OlympusSymbol; cells: string[] }>();

  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const sym = grid[c][r].symbol;
      // Cluster Pays (8+ anywhere) applies to all regular symbols AND the 3D Olympus Scatter
      if (sym.kind !== "regular" && sym.kind !== "scatter") continue;
      const entry = counts.get(sym.id) ?? { sym, cells: [] };
      entry.cells.push(`${c}-${r}`);
      counts.set(sym.id, entry);
    }
  }

  const winningCells = new Set<string>();
  let tumbleWin = 0;
  let scatterClusterPaid = false;

  for (const { sym, cells } of counts.values()) {
    if (cells.length >= 8) {
      const mult =
        cells.length >= 12
          ? sym.pay12 ?? 2
          : cells.length >= 10
          ? sym.pay10 ?? 1
          : sym.pay8 ?? 0.5;
      tumbleWin = round2(tumbleWin + bet * mult);
      cells.forEach((k) => winningCells.add(k));
      if (sym.kind === "scatter") {
        scatterClusterPaid = true;
      }
    }
  }

  return { winningCells, tumbleWin: round2(tumbleWin), scatterClusterPaid };
}

function generateSpinBuffer(): OlympusSymbol[][] {
  return Array.from({ length: COLS }, (_, colIdx) =>
    Array.from({ length: ROWS }, (_, rowIdx) => {
      const idx = (colIdx * 3 + rowIdx * 2 + Math.floor(Math.random() * REGULAR_SYMBOLS.length)) % REGULAR_SYMBOLS.length;
      return REGULAR_SYMBOLS[idx];
    })
  );
}

function applyTumble(
  grid: OlympusCell[][],
  winningCells: Set<string>,
  inFreeSpins: boolean,
  tumbleNonce: number
): OlympusCell[][] {
  return grid.map((colCells, c) => {
    const survivingWithOldRow: { cell: OlympusCell; oldRow: number }[] = [];
    const safeCol = colCells.slice(0, ROWS);
    for (let r = 0; r < safeCol.length; r++) {
      if (!winningCells.has(`${c}-${r}`)) {
        survivingWithOldRow.push({ cell: safeCol[r], oldRow: r });
      }
    }

    const missing = Math.max(0, ROWS - survivingWithOldRow.length);

    const fresh: OlympusCell[] = Array.from({ length: missing }, () => {
      const sym = pickOlympusSymbol(true, inFreeSpins);
      return {
        uid: nextUid(),
        symbol: sym,
        isNew: true,
        fallRows: Math.max(1, missing),
        fallKey: tumbleNonce,
      };
    });

    const settledSurviving: OlympusCell[] = survivingWithOldRow.map(
      ({ cell, oldRow }, idx) => {
        const newRow = missing + idx;
        const dropDist = Math.max(0, newRow - oldRow);
        return {
          ...cell,
          isNew: false,
          fallRows: dropDist,
          fallKey: dropDist > 0 ? tumbleNonce : cell.fallKey,
        };
      }
    );

    return [...fresh, ...settledSurviving].slice(0, ROWS);
  });
}

export default function OlympusSlotMachine({ game }: { game: GameItem }) {
  const {
    balance,
    currency,
    setCurrency,
    currencyInfo,
    user,
    deductBalance,
    addBalance,
    recordSpinStats,
    setDepositModalOpen,
    promoFs,
    canUseBonusBuy,
  } = useCasino();

  const fsStorageKey = useMemo(() => {
    const userKey = user.isLoggedIn
      ? user.username.toLowerCase().replace(/[^a-z0-9_]/g, "_")
      : "guest";
    return `gameru_fs_state_golden_olympus_${userKey}`;
  }, [user.isLoggedIn, user.username]);

  const saveFsState = useCallback(
    (payload: PersistedOlympusFS) => {
      try {
        localStorage.setItem(fsStorageKey, JSON.stringify(payload));
      } catch {
        // ignore
      }
    },
    [fsStorageKey]
  );

  const clearFsState = useCallback(() => {
    try {
      localStorage.removeItem(fsStorageKey);
    } catch {
      // ignore
    }
  }, [fsStorageKey]);

  // Splash screen
  const [loadProgress, setLoadProgress] = useState(0);
  const [splashFading, setSplashFading] = useState(false);
  const [splashDone, setSplashDone] = useState(false);

  const [grid, setGrid] = useState<OlympusCell[][]>(() =>
    generateOlympusGrid(false)
  );
  const [spinBuffer, setSpinBuffer] = useState<OlympusSymbol[][]>(() =>
    generateSpinBuffer()
  );
  const [betIndex, setBetIndex] = useState(2);
  const [lastWin, setLastWin] = useState(0);
  const [tumbleStepWin, setTumbleStepWin] = useState(0);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [explodingCells, setExplodingCells] = useState<Set<string>>(new Set());
  const [litOrbs, setLitOrbs] = useState<Set<string>>(new Set());
  const [lightningActive, setLightningActive] = useState(false);
  const [zeusChargePulse, setZeusChargePulse] = useState(false);
  const [activeStrikeMultiplier, setActiveStrikeMultiplier] = useState<number | null>(null);
  const [zeusAnimNonce, setZeusAnimNonce] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [isSpinning, setIsSpinning] = useState(false);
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
  const [anticipationCol, setAnticipationCol] = useState<number | null>(null);
  const [turboMode, setTurboMode] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showPaytable, setShowPaytable] = useState(false);
  const [buyConfirmOpen, setBuyConfirmOpen] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);

  // Free Spins state (15 FS + accumulating Total Multiplier)
  const [freeSpinsActive, setFreeSpinsActive] = useState(false);
  const [freeSpinsRemaining, setFreeSpinsRemaining] = useState(0);
  const [freeSpinsTotal, setFreeSpinsTotal] = useState(0);
  const [freeSpinsWin, setFreeSpinsWin] = useState(0);
  const [totalFsMultiplier, setTotalFsMultiplier] = useState(0);

  const [fsIntro, setFsIntro] = useState<{
    scatters: number;
    spins: number;
    countdown: number;
  } | null>(null);
  const [fsSummaryWin, setFsSummaryWin] = useState<number | null>(null);

  const betSteps = currencyInfo.betSteps;
  const safeBetIndex = Math.min(betIndex, betSteps.length - 1);
  const bet = betSteps[safeBetIndex];

  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currencyRef = useRef<HTMLDivElement | null>(null);

  const fsRef = useRef({
    active: false,
    remaining: 0,
    totalSpins: 0,
    totalWin: 0,
    totalMultiplier: 0,
  });

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // 0% -> 100% splash
  useEffect(() => {
    setLoadProgress(0);
    setSplashFading(false);
    setSplashDone(false);
    let current = 0;
    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    let doneTimer: ReturnType<typeof setTimeout> | null = null;

    const timer = setInterval(() => {
      current = Math.min(100, current + Math.floor(Math.random() * 12) + 8);
      setLoadProgress(current);
      if (current >= 100) {
        clearInterval(timer);
        fadeTimer = setTimeout(() => {
          setSplashFading(true);
          doneTimer = setTimeout(() => setSplashDone(true), 500);
        }, 200);
      }
    }, 80);

    return () => {
      clearInterval(timer);
      if (fadeTimer) clearTimeout(fadeTimer);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, []);

  // Restore saved Free Spins state from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(fsStorageKey);
      if (raw) {
        const saved = JSON.parse(raw) as PersistedOlympusFS;
        if (saved && saved.remainingSpins > 0 && saved.totalSpins > 0) {
          if (saved.currency === "RUB" || saved.currency === "USD" || saved.currency === "AZN") {
            setCurrency(saved.currency);
          }
          if (typeof saved.betIndex === "number" && saved.betIndex >= 0) {
            setBetIndex(saved.betIndex);
          }
          const restoredWin = round2(Number(saved.freeSpinsWin) || 0);
          const restoredMult = Number(saved.totalMultiplier) || 0;
          fsRef.current = {
            active: true,
            remaining: saved.remainingSpins,
            totalSpins: saved.totalSpins,
            totalWin: restoredWin,
            totalMultiplier: restoredMult,
          };
          setFreeSpinsActive(true);
          setFreeSpinsRemaining(saved.remainingSpins);
          setFreeSpinsTotal(saved.totalSpins);
          setFreeSpinsWin(restoredWin);
          setTotalFsMultiplier(restoredMult);
          setStatusMessage(
            `Бонус Олимпа продолжен (${saved.remainingSpins} / ${saved.totalSpins})`
          );
          return;
        }
        localStorage.removeItem(fsStorageKey);
      }
    } catch {
      // ignore
    }
  }, [fsStorageKey, setCurrency]);

  useEffect(() => {
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
      timeoutsRef.current.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    if (!freeSpinsActive) setLastWin(0);
  }, [currency, freeSpinsActive]);

  const startOlympusFreeSpins = useCallback(
    (spinsCount: number) => {
      setFsIntro(null);
      fsRef.current = {
        active: true,
        remaining: spinsCount,
        totalSpins: spinsCount,
        totalWin: 0,
        totalMultiplier: 0,
      };
      setFreeSpinsActive(true);
      setFreeSpinsTotal(spinsCount);
      setFreeSpinsRemaining(spinsCount);
      setFreeSpinsWin(0);
      setTotalFsMultiplier(0);
      saveFsState({
        remainingSpins: spinsCount,
        totalSpins: spinsCount,
        freeSpinsWin: 0,
        totalMultiplier: 0,
        betIndex: safeBetIndex,
        currency,
      });
      setStatusMessage(`${spinsCount} БЕСПЛАТНЫХ ВРАЩЕНИЙ ОЛИМПА!`);
    },
    [saveFsState, safeBetIndex, currency]
  );

  // Auto-start countdown on Free Spins intro
  useEffect(() => {
    if (!fsIntro) return;
    if (fsIntro.countdown <= 0) {
      startOlympusFreeSpins(fsIntro.spins);
      return;
    }
    const t = setTimeout(() => {
      setFsIntro((prev) => (prev ? { ...prev, countdown: prev.countdown - 1 } : null));
    }, 1000);
    return () => clearTimeout(t);
  }, [fsIntro, startOlympusFreeSpins]);

  const handleSpin = useCallback(() => {
    if (isSpinning || !splashDone || fsIntro || fsSummaryWin !== null) return;

    // Hard guard against 0 remaining
    if (fsRef.current.active && fsRef.current.remaining <= 0) {
      fsRef.current = {
        active: false,
        remaining: 0,
        totalSpins: 0,
        totalWin: 0,
        totalMultiplier: 0,
      };
      setFreeSpinsActive(false);
      setFreeSpinsRemaining(0);
      setFreeSpinsTotal(0);
      setFreeSpinsWin(0);
      setTotalFsMultiplier(0);
      clearFsState();
    }

    const inFreeSpins = fsRef.current.active && fsRef.current.remaining > 0;
    let remainingForSpin = 0;

    if (!inFreeSpins) {
      if (balance < bet) {
        setAutoSpin(false);
        setStatusMessage("Недостаточно средств на балансе!");
        setDepositModalOpen(true);
        return;
      }
      if (!deductBalance(bet)) return;
    } else {
      remainingForSpin = Math.max(0, fsRef.current.remaining - 1);
      fsRef.current.remaining = remainingForSpin;
      setFreeSpinsRemaining(remainingForSpin);
    }

    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];

    setIsSpinning(true);
    setWinningCells(new Set());
    setExplodingCells(new Set());
    setLitOrbs(new Set());
    setLightningActive(false);
    setZeusChargePulse(false);
    setActiveStrikeMultiplier(null);
    setLastWin(0);
    setTumbleStepWin(0);
    setStatusMessage("");

    const initialBoard = generateOlympusGrid(inFreeSpins);
    setSpinBuffer(generateSpinBuffer());
    setSpinningCols([true, true, true, true, true, true]);
    setBouncingCols([false, false, false, false, false, false]);
    setAnticipationCol(null);

    const triggerOrbLandPulse = (board: OlympusCell[][], onlyNew = false) => {
      const landedOrbKeys = new Set<string>();
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          const cell = board[c][r];
          if (cell.symbol.kind === "multiplier" && (!onlyNew || cell.isNew)) {
            landedOrbKeys.add(`${c}-${r}`);
          }
        }
      }
      if (landedOrbKeys.size > 0) {
        setZeusChargePulse(true);
        setZeusAnimNonce((n) => n + 1);
        setLitOrbs(landedOrbKeys);
        if (soundEnabled) playTone(520, 0.16, "sawtooth", 0.06);
        const pulseTimer = setTimeout(() => {
          setZeusChargePulse(false);
          setLitOrbs(new Set());
        }, 550);
        timeoutsRef.current.push(pulseTimer);
      }
    };

    const highlightDelay = turboMode ? 210 : 360;
    const shatterDelay = turboMode ? 240 : 340;
    const dropDelay = turboMode ? 260 : 410;

    let currentBoard = initialBoard;
    let accumulatedSpinBaseWin = 0;
    let tumbleIndex = 0;
    let maxScattersInSpin = 0;
    let scatterClusterPaidInSpin = false;

    const finishSpin = (settledBoard: OlympusCell[][], baseWin: number) => {
      // Gather all Multiplier Orbs and Scatters on the settled board
      const orbKeys = new Set<string>();
      let spinOrbsSum = 0;
      let boardScatterCount = 0;

      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          const sym = settledBoard[c][r].symbol;
          if (sym.kind === "multiplier" && sym.multiplierValue) {
            orbKeys.add(`${c}-${r}`);
            spinOrbsSum += sym.multiplierValue;
          } else if (sym.kind === "scatter") {
            boardScatterCount += 1;
          }
        }
      }

      const scatterCount = Math.max(boardScatterCount, maxScattersInSpin);

      // Direct Scatter payout for 4-7 anywhere (8+ Scatters already paid & tumbled via Cluster Pays)
      const scatterWin = scatterClusterPaidInSpin
        ? 0
        : scatterCount >= 6
        ? round2(bet * 100)
        : scatterCount === 5
        ? round2(bet * 5)
        : scatterCount === 4
        ? round2(bet * 3)
        : 0;

      const totalPreMultWin = round2(baseWin + scatterWin);

      const completeAccounting = (finalSpinWin: number) => {
        setLastWin(finalSpinWin);
        setIsSpinning(false);

        if (inFreeSpins) {
          const updatedTotalFsWin = round2(fsRef.current.totalWin + finalSpinWin);
          fsRef.current.totalWin = updatedTotalFsWin;
          setFreeSpinsWin(updatedTotalFsWin);

          let retriggered = false;
          if (scatterCount >= OLYMPUS_FS_CONFIG.retriggerScatters) {
            retriggered = true;
            remainingForSpin += OLYMPUS_FS_CONFIG.retriggerSpins;
            fsRef.current.remaining = remainingForSpin;
            fsRef.current.totalSpins += OLYMPUS_FS_CONFIG.retriggerSpins;
            setFreeSpinsRemaining(remainingForSpin);
            setFreeSpinsTotal(fsRef.current.totalSpins);
            setStatusMessage(`+${OLYMPUS_FS_CONFIG.retriggerSpins} БЕСПЛАТНЫХ ВРАЩЕНИЙ!`);
            if (soundEnabled) playThunderStrike();
          }

          if (!retriggered && remainingForSpin <= 0) {
            // Hard-close Free Spins synchronously
            const finalCredit = round2(updatedTotalFsWin);
            fsRef.current = {
              active: false,
              remaining: 0,
              totalSpins: 0,
              totalWin: 0,
              totalMultiplier: 0,
            };
            setFreeSpinsActive(false);
            setFreeSpinsRemaining(0);
            setFreeSpinsTotal(0);
            setFreeSpinsWin(0);
            setTotalFsMultiplier(0);
            clearFsState();

            if (finalCredit > 0) {
              addBalance(finalCredit);
              recordSpinStats(finalCredit, game.title, game.slug);
            }
            setFsSummaryWin(finalCredit);
            if (soundEnabled) playThunderStrike();
          } else {
            saveFsState({
              remainingSpins: remainingForSpin,
              totalSpins: fsRef.current.totalSpins,
              freeSpinsWin: updatedTotalFsWin,
              totalMultiplier: fsRef.current.totalMultiplier,
              betIndex: safeBetIndex,
              currency,
            });
          }
        } else {
          if (finalSpinWin > 0) {
            addBalance(finalSpinWin);
          }
          recordSpinStats(finalSpinWin, game.title, game.slug);

          if (scatterCount >= OLYMPUS_FS_CONFIG.triggerScatters) {
            setAutoSpin(false);
            if (soundEnabled) playThunderStrike();
            setFsIntro({
              scatters: scatterCount,
              spins: OLYMPUS_FS_CONFIG.awardedSpins,
              countdown: OLYMPUS_FS_CONFIG.autoStartDelaySec,
            });
          }
        }
      };

      // Zeus Lightning Strike when there is a win AND multiplier orbs on board!
      if (totalPreMultWin > 0 && spinOrbsSum > 0) {
        let appliedMultiplier = spinOrbsSum;
        if (inFreeSpins) {
          const newTotalMult = fsRef.current.totalMultiplier + spinOrbsSum;
          fsRef.current.totalMultiplier = newTotalMult;
          setTotalFsMultiplier(newTotalMult);
          appliedMultiplier = newTotalMult;
        }

        const multipliedWin = round2(totalPreMultWin * appliedMultiplier);

        setZeusChargePulse(false);
        setLitOrbs(orbKeys);
        setActiveStrikeMultiplier(appliedMultiplier);
        setLightningActive(true);
        setZeusAnimNonce((n) => n + 1);
        if (soundEnabled) playThunderStrike();

        setStatusMessage(
          `МОЛНИЯ ЗЕВСА! ${totalPreMultWin.toLocaleString("ru-RU", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} ${currencyInfo.symbol} × ${appliedMultiplier}x = ${multipliedWin.toLocaleString(
            "ru-RU",
            { minimumFractionDigits: 2, maximumFractionDigits: 2 }
          )} ${currencyInfo.symbol}`
        );

        const strikeDurationMs = turboMode ? 650 : 880;
        const strikeTimer = setTimeout(() => {
          setLightningActive(false);
          setActiveStrikeMultiplier(null);
          completeAccounting(multipliedWin);
        }, strikeDurationMs);
        timeoutsRef.current.push(strikeTimer);
      } else {
        if (totalPreMultWin > 0) {
          setStatusMessage(
            `ВЫИГРЫШ • +${totalPreMultWin.toLocaleString("ru-RU", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })} ${currencyInfo.symbol}`
          );
        }
        completeAccounting(totalPreMultWin);
      }
    };

    const runTumbleStep = () => {
      // Track max Scatters seen on board before any 8+ Scatter cluster shatters
      let stepScatters = 0;
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          if (currentBoard[c][r].symbol.kind === "scatter") stepScatters += 1;
        }
      }
      if (stepScatters > maxScattersInSpin) maxScattersInSpin = stepScatters;

      const {
        winningCells: winSet,
        tumbleWin,
        scatterClusterPaid,
      } = evaluateClusterPays(currentBoard, bet);

      if (winSet.size === 0 || tumbleWin <= 0) {
        finishSpin(currentBoard, accumulatedSpinBaseWin);
        return;
      }

      if (scatterClusterPaid) {
        scatterClusterPaidInSpin = true;
      }

      tumbleIndex += 1;
      accumulatedSpinBaseWin = round2(accumulatedSpinBaseWin + tumbleWin);
      // Phase 1: Highlight winning cluster
      setWinningCells(winSet);
      setExplodingCells(new Set());
      setTumbleStepWin(accumulatedSpinBaseWin);
      setLastWin(accumulatedSpinBaseWin);
      setStatusMessage(
        `КАСКАД #${tumbleIndex} • +${accumulatedSpinBaseWin.toLocaleString("ru-RU", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} ${currencyInfo.symbol}`
      );
      if (soundEnabled) playTumbleChime(tumbleIndex);

      // Phase 2: Shatter / burn burst of winning cells
      const tShatter = setTimeout(() => {
        setExplodingCells(winSet);
        if (soundEnabled) playTone(660 + tumbleIndex * 45, 0.14, "sawtooth", 0.05);

        // Phase 3: Remove destroyed cells, drop surviving cells down, fill top with new symbols
        const tDrop = setTimeout(() => {
          setWinningCells(new Set());
          setExplodingCells(new Set());
          currentBoard = applyTumble(currentBoard, winSet, inFreeSpins, tumbleIndex);
          setGrid(currentBoard);
          triggerOrbLandPulse(currentBoard, true);

          // Re-check for next cascade
          const tNext = setTimeout(() => {
            runTumbleStep();
          }, dropDelay);
          timeoutsRef.current.push(tNext);
        }, shatterDelay);

        timeoutsRef.current.push(tDrop);
      }, highlightDelay);

      timeoutsRef.current.push(tShatter);
    };

    // Sequential 1-by-1 column reveal (cols 0 -> 5) with 2+/3+ SCATTER anticipation zoom
    const colBaseDelay = turboMode ? 120 : 240;
    const colStagger = turboMode ? 55 : 135;
    const colAnticipationExtra = turboMode ? 280 : 720;

    const colStopTimes: number[] = [];
    let runningColDelay = colBaseDelay;
    let scattersSeen = 0;
    let isColAnticipating = false;

    for (let c = 0; c < COLS; c++) {
      if (c > 0) {
        runningColDelay += isColAnticipating
          ? colStagger + colAnticipationExtra
          : colStagger;
      }
      colStopTimes.push(runningColDelay);
      const colScat = initialBoard[c].filter((cell) => cell.symbol.kind === "scatter").length;
      scattersSeen += colScat;
      // Anticipate next column once 2+ scatters have landed (or 3 in base game)
      if (scattersSeen >= 2 && scattersSeen < 4 && c < COLS - 1) {
        isColAnticipating = true;
      } else if (scattersSeen >= 4) {
        isColAnticipating = false;
      }
    }

    let revealedScatters = 0;
    for (let c = 0; c < COLS; c++) {
      const tCol = setTimeout(() => {
        setGrid((prev) => {
          const next = [...prev];
          next[c] = initialBoard[c];
          return next;
        });
        setSpinningCols((prev) => {
          const next = [...prev];
          next[c] = false;
          return next;
        });
        setBouncingCols((prev) => {
          const next = [...prev];
          next[c] = true;
          return next;
        });
        const tClr = setTimeout(() => {
          setBouncingCols((prev) => {
            const next = [...prev];
            next[c] = false;
            return next;
          });
        }, 260);
        timeoutsRef.current.push(tClr);

        const colScat = initialBoard[c].filter((cell) => cell.symbol.kind === "scatter").length;
        revealedScatters += colScat;
        if (soundEnabled) {
          playTone(colScat > 0 ? 640 + c * 50 : 220 + c * 22, colScat > 0 ? 0.13 : 0.05, colScat > 0 ? "triangle" : "sine", colScat > 0 ? 0.065 : 0.035);
        }

        if (c < COLS - 1 && revealedScatters >= 2 && revealedScatters < 4) {
          setAnticipationCol(c + 1);
          if (soundEnabled) playTone(480, 0.2, "sawtooth", 0.03);
        } else {
          setAnticipationCol(null);
        }

        if (c === COLS - 1) {
          setAnticipationCol(null);
          triggerOrbLandPulse(initialBoard, false);
          const startEvalTimer = setTimeout(() => {
            runTumbleStep();
          }, dropDelay);
          timeoutsRef.current.push(startEvalTimer);
        }
      }, colStopTimes[c]);
      timeoutsRef.current.push(tCol);
    }
  }, [
    isSpinning,
    splashDone,
    fsIntro,
    fsSummaryWin,
    balance,
    bet,
    deductBalance,
    setDepositModalOpen,
    turboMode,
    soundEnabled,
    currencyInfo.symbol,
    currency,
    safeBetIndex,
    addBalance,
    recordSpinStats,
    game.title,
    game.slug,
    saveFsState,
    clearFsState,
  ]);

  const buyBonusCost = round2(bet * 100);

  const handleBuyBonus = useCallback(() => {
    if (isSpinning || !splashDone || freeSpinsActive || !!fsIntro || fsSummaryWin !== null) {
      return;
    }
    const buyCheck = canUseBonusBuy(buyBonusCost);
    if (!buyCheck.ok) {
      setStatusMessage(
        buyCheck.reason ||
          "Покупка бонуса за средства, выигранные с фриспинов (FS), недоступна."
      );
      return;
    }
    if (balance < buyBonusCost) {
      setStatusMessage(
        `Недостаточно средств для покупки бонуса (${buyBonusCost.toLocaleString("ru-RU", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} ${currencyInfo.symbol})`
      );
      setDepositModalOpen(true);
      return;
    }
    const ok = deductBalance(buyBonusCost, "bet");
    if (!ok) {
      setStatusMessage("Недостаточно средств на балансе!");
      setDepositModalOpen(true);
      return;
    }

    // Award +1 point on Bonus Buy activation
    recordSpinStats(0.0001);

    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];

    setAutoSpin(false);
    setIsSpinning(true);
    setWinningCells(new Set());
    setExplodingCells(new Set());
    setLitOrbs(new Set());
    setAnticipationCol(null);
    setSpinBuffer(generateSpinBuffer());
    setSpinningCols([true, true, true, true, true, true]);
    setBouncingCols([false, false, false, false, false, false]);
    setStatusMessage("ПОКУПКА БОНУСА • Выпадение SCATTER...");

    if (soundEnabled) playTone(110, 0.16, "sawtooth", 0.06);

    // Build cinematic 6x5 trigger board with 4 guaranteed SCATTERs on cols 0, 2, 4, 5
    const triggerBoard = generateOlympusGrid(false);
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        if (triggerBoard[c][r].symbol.kind === "scatter") {
          triggerBoard[c][r] = {
            ...triggerBoard[c][r],
            symbol: REGULAR_SYMBOLS[Math.floor(Math.random() * REGULAR_SYMBOLS.length)],
          };
        }
      }
    }
    const scatterCols = [0, 2, 4, 5];
    for (const sc of scatterCols) {
      const rr = Math.floor(Math.random() * ROWS);
      triggerBoard[sc][rr] = {
        uid: `buy-scat-${Date.now()}-${sc}-${rr}`,
        symbol: OLYMPUS_SCATTER,
        isNew: true,
      };
    }

    const stopTimes = [220, 360, 500, 640, 820, 1260];
    for (let c = 0; c < COLS; c++) {
      const tCol = setTimeout(() => {
        setGrid((prev) => {
          const next = [...prev];
          next[c] = triggerBoard[c];
          return next;
        });
        setSpinningCols((prev) => {
          const next = [...prev];
          next[c] = false;
          return next;
        });
        setBouncingCols((prev) => {
          const next = [...prev];
          next[c] = true;
          return next;
        });
        const tClr = setTimeout(() => {
          setBouncingCols((prev) => {
            const next = [...prev];
            next[c] = false;
            return next;
          });
        }, 260);
        timeoutsRef.current.push(tClr);

        const isScatCol = scatterCols.includes(c);
        if (soundEnabled) {
          if (isScatCol) {
            playTone(95, 0.15, "sawtooth", 0.07);
            playTone(620 + c * 45, 0.16, "triangle", 0.075);
          } else {
            playTone(220 + c * 22, 0.05, "sine", 0.035);
          }
        }

        if (c === 4) {
          setAnticipationCol(5);
          if (soundEnabled) playTone(480, 0.2, "sawtooth", 0.04);
        }

        if (c === COLS - 1) {
          setAnticipationCol(null);
          setStatusMessage("SCATTER ВЫПАЛИ! Запуск 15 Free Spins...");
          if (soundEnabled) playThunderStrike();
          const tLaunch = setTimeout(() => {
            setIsSpinning(false);
            setFsIntro({
              scatters: OLYMPUS_FS_CONFIG.triggerScatters,
              spins: OLYMPUS_FS_CONFIG.awardedSpins,
              countdown: OLYMPUS_FS_CONFIG.autoStartDelaySec,
            });
          }, 680);
          timeoutsRef.current.push(tLaunch);
        }
      }, stopTimes[c]);
      timeoutsRef.current.push(tCol);
    }
  }, [
    isSpinning,
    splashDone,
    freeSpinsActive,
    fsIntro,
    fsSummaryWin,
    balance,
    buyBonusCost,
    currencyInfo.symbol,
    setDepositModalOpen,
    deductBalance,
    recordSpinStats,
    canUseBonusBuy,
    soundEnabled,
  ]);

  // Auto-spin (normal AUTO + automatic Free Spins)
  useEffect(() => {
    const shouldAuto =
      (autoSpin || (freeSpinsActive && freeSpinsRemaining > 0)) &&
      !isSpinning &&
      splashDone &&
      !fsIntro &&
      fsSummaryWin === null;

    if (!shouldAuto) return;

    autoTimerRef.current = setTimeout(() => {
      handleSpin();
    }, turboMode ? 650 : 1200);

    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [
    autoSpin,
    freeSpinsActive,
    freeSpinsRemaining,
    isSpinning,
    splashDone,
    fsIntro,
    fsSummaryWin,
    handleSpin,
    turboMode,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        splashDone &&
        !fsIntro &&
        fsSummaryWin === null &&
        document.activeElement?.tagName !== "INPUT"
      ) {
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSpin, splashDone, fsIntro, fsSummaryWin]);

  return (
    <div
      className="relative flex h-dvh max-h-dvh w-full flex-col justify-between overflow-hidden px-2.5 py-2 sm:px-5 sm:py-2.5 transition-all duration-700"
      style={{
        background: freeSpinsActive
          ? "radial-gradient(circle at 50% 10%, rgba(56,189,248,0.35) 0%, rgba(168,85,247,0.32) 40%, #070b1a 78%, #03050c 100%)"
          : "radial-gradient(circle at 50% 12%, rgba(251,191,36,0.28) 0%, rgba(30,58,138,0.45) 45%, #060a18 85%)",
      }}
    >
      {/* Loading Splash */}
      {!splashDone && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#03050a] px-6 transition-opacity duration-500 ${
            splashFading ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          <div className="flex w-full max-w-xs flex-col items-center space-y-6">
            <div className="relative h-[280px] w-[210px] sm:h-[320px] sm:w-[240px] overflow-hidden rounded-3xl border-2 border-amber-400/50 bg-[#070b14] shadow-[0_0_60px_rgba(251,191,36,0.28)]">
              <img
                src="/games/golden-olympus.png"
                alt={game.title}
                className="h-full w-full object-cover object-center"
              />
            </div>
            <div className="w-full space-y-2.5 text-center">
              <p className="text-sm font-black uppercase tracking-[0.2em] text-amber-300">
                {game.title}
              </p>
              <div className="h-2.5 w-full overflow-hidden rounded-full border border-amber-400/30 bg-white/10 p-[1px]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-sky-400 transition-all duration-100"
                  style={{ width: `${loadProgress}%` }}
                />
              </div>
              <p className="text-xs font-extrabold tabular-nums tracking-widest text-slate-300">
                Загрузка... {loadProgress}%
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Cabinet */}
      <div
        className={`mx-auto flex h-full min-h-0 w-full max-w-[1180px] flex-1 flex-col justify-between gap-1.5 overflow-hidden transition-all duration-700 ${
          splashFading || splashDone ? "opacity-100 scale-100" : "opacity-0 scale-[0.97]"
        }`}
      >
        {/* Top Bar */}
        <div className="shrink-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              aria-label="На главную"
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 text-slate-200 transition hover:border-amber-400/60 hover:text-amber-300"
            >
              <Home className="h-4 w-4" />
            </Link>
            <h1 className="text-sm sm:text-lg font-black tracking-wide text-white">
              {game.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label="Звук"
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 text-slate-200 transition hover:border-amber-400/60 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-amber-300" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowPaytable(true)}
              aria-label="Таблица выплат"
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 text-slate-200 transition hover:border-amber-400/60 cursor-pointer"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Free Spins HUD Bar */}
        {freeSpinsActive && freeSpinsRemaining > 0 && (
          <div className="shrink-0 mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-400/50 bg-gradient-to-r from-sky-600/25 via-indigo-900/60 to-amber-500/25 px-3.5 py-1.5 shadow-[0_0_28px_rgba(56,189,248,0.28)] backdrop-blur-md">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-sky-200">
                БЕСПЛАТНЫЕ ВРАЩЕНИЯ
              </p>
              <p className="text-xs sm:text-sm font-black tabular-nums text-amber-300">
                {freeSpinsRemaining} / {freeSpinsTotal}
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-black/45 px-3 py-1">
              <Zap className="h-4 w-4 text-amber-300" />
              <div className="leading-tight">
                <p className="text-[8px] font-extrabold uppercase tracking-wider text-amber-300">
                  ОБЩИЙ МНОЖИТЕЛЬ
                </p>
                <p className="text-xs sm:text-sm font-black text-white">
                  {totalFsMultiplier > 0 ? `${totalFsMultiplier}x` : "1x"}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[9px] font-bold uppercase tracking-wider text-sky-200">
                ОБЩИЙ ВЫИГРЫШ
              </p>
              <p className="text-xs sm:text-base font-black tabular-nums text-emerald-300">
                +{freeSpinsWin.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                {currencyInfo.symbol}
              </p>
            </div>
          </div>
        )}

        {/* Promo FS Notice (FS are only playable in FRUIT BLAZE DELUXE) */}
        {promoFs && promoFs.status !== "completed" && (
          <div className="shrink-0 mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/45 bg-black/70 px-3.5 py-1 text-[11px] backdrop-blur-md">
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

        {/* Center Area: Zeus Top Banner + 6x5 Pay Anywhere Grid */}
        <div className="flex flex-1 min-h-0 w-full flex-col items-center justify-center gap-1.5 sm:gap-2 overflow-hidden">
          {/* Top Zeus Banner */}
          <div
            className={`shrink-0 relative w-full max-w-[760px] h-[64px] sm:h-[82px] lg:h-[94px] overflow-hidden rounded-2xl border bg-gradient-to-r from-[#060a17] via-[#10183a] to-[#1a103a] transition-all duration-300 ${
              lightningActive
                ? "border-sky-300 shadow-[0_0_50px_rgba(56,189,248,0.75),0_0_28px_rgba(253,224,71,0.65)]"
                : zeusChargePulse
                ? "border-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.55),0_0_20px_rgba(56,189,248,0.4)]"
                : "border-amber-400/35 shadow-[0_10px_35px_rgba(0,0,0,0.6)]"
            }`}
          >
            {/* Static Royal Storm Backdrop Layer */}
            <div
              className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                lightningActive
                  ? "opacity-100 bg-[radial-gradient(circle_at_74%_45%,rgba(56,189,248,0.45),rgba(250,204,21,0.2)_35%,transparent_70%)]"
                  : zeusChargePulse
                  ? "opacity-90 bg-[radial-gradient(circle_at_74%_45%,rgba(251,191,36,0.35),rgba(56,189,248,0.18)_40%,transparent_72%)]"
                  : "opacity-60 bg-[radial-gradient(circle_at_74%_45%,rgba(99,102,241,0.28),transparent_65%)]"
              }`}
            />

            {/* Independent Animated Zeus Character Layer */}
            <div
              key={`zeus-layer-${lightningActive ? "strike" : zeusChargePulse ? "charge" : "idle"}-${zeusAnimNonce}`}
              className={`pointer-events-none absolute inset-y-0 right-0 w-[64%] sm:w-[58%] origin-bottom-right will-change-transform ${
                lightningActive
                  ? "animate-zeus-strike"
                  : zeusChargePulse
                  ? "animate-zeus-charge"
                  : "animate-zeus-idle"
              }`}
              style={{
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.85) 20%, black 42%, black 100%)",
                maskImage:
                  "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.85) 20%, black 42%, black 100%)",
              }}
            >
              <img
                src="/images/zeus_lightning_banner.png"
                alt="Зевс Олимпа"
                className="h-full w-full object-cover object-[78%_20%] sm:object-[72%_20%] select-none pointer-events-none"
              />
            </div>

            {/* Smooth bottom blend into dark royal background */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#060a17] to-transparent" />

            {/* Active Multiplier Flash Badge next to Zeus on Strike */}
            {lightningActive && activeStrikeMultiplier && (
              <div className="animate-bonus-pop pointer-events-none absolute right-[36%] sm:right-[34%] top-1/2 z-20 -translate-y-1/2 rounded-xl border border-amber-200 bg-gradient-to-r from-sky-500 via-amber-400 to-yellow-300 px-2.5 py-1 shadow-[0_0_28px_rgba(56,189,248,0.95)]">
                <span className="text-sm sm:text-xl font-black text-slate-950 drop-shadow-sm">
                  ⚡ ×{activeStrikeMultiplier}x
                </span>
              </div>
            )}

            {/* Left atmospheric overlay info */}
            <div className="absolute inset-y-0 left-0 z-10 flex flex-col justify-center px-3.5 sm:px-5 max-w-[56%]">
              <div className="flex items-center gap-1.5">
                <Zap
                  className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                    lightningActive
                      ? "text-sky-300 animate-pulse"
                      : zeusChargePulse
                      ? "text-yellow-300 animate-pulse"
                      : "text-amber-300"
                  }`}
                />
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-amber-300">
                  ЗЕВС ОЛИМПА
                </span>
              </div>

              <p className="mt-0.5 text-[11px] sm:text-sm font-extrabold text-white drop-shadow">
                {lightningActive
                  ? "МОЛНИЯ АКТИВИРУЕТ МНОЖИТЕЛИ!"
                  : zeusChargePulse
                  ? "МНОЖИТЕЛЬ ЗАРЯЖЕН!"
                  : tumbleStepWin > 0
                  ? `Каскад: +${tumbleStepWin.toLocaleString("ru-RU", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })} ${currencyInfo.symbol}`
                  : "Множители молний до 100x"}
              </p>
            </div>

            {/* Electric flash + SVG arc on top Zeus layer when Zeus strikes */}
            {lightningActive && (
              <div className="animate-lightning-flash pointer-events-none absolute inset-0 z-20 bg-gradient-to-b from-sky-300/30 via-amber-300/20 to-sky-400/40">
                <svg
                  viewBox="0 0 600 140"
                  className="h-full w-full"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M395 10 L350 58 L382 68 L315 138"
                    stroke="#7dd3fc"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.85"
                  />
                  <path
                    d="M395 10 L350 58 L382 68 L315 138"
                    stroke="#fef08a"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            )}
          </div>

          {/* 6x5 Pay Anywhere Grid — responsive container-queried exact 6:5 box */}
          <div
            className="relative flex flex-1 min-h-0 w-full max-w-[760px] items-center justify-center overflow-hidden"
            style={{ containerType: "size" }}
          >
            <div
              className="relative overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-amber-400/45 bg-[#060a17]/90 p-1.5 sm:p-2.5 shadow-[0_20px_60px_rgba(0,0,0,0.75),inset_0_0_36px_rgba(0,0,0,0.85)]"
              style={{
                width: "min(100cqw, calc(100cqh * 6 / 5))",
                height: "min(100cqh, calc(100cqw * 5 / 6))",
              }}
            >
              {/* Lightning Bolt Electric Overlay shooting from top Zeus zone down onto multipliers */}
              {lightningActive && (
                <div className="animate-lightning-flash pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden rounded-2xl sm:rounded-3xl bg-sky-400/15">
                  <svg
                    viewBox="0 0 600 400"
                    className="h-full w-full"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M440 0 L385 110 L425 128 L295 255 L335 270 L185 395"
                      stroke="#7dd3fc"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.75"
                    />
                    <path
                      d="M440 0 L385 110 L425 128 L295 255 L335 270 L185 395"
                      stroke="#fef08a"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              )}

              {/* Floating Status / Tumble / Multiplier Pill (zero layout shift) */}
              {statusMessage && (
                <div className="pointer-events-none absolute inset-x-2 top-1.5 z-30 flex justify-center">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-400 via-yellow-300 to-sky-400 px-3 py-0.5 text-[10px] sm:text-xs font-black text-slate-950 shadow-[0_4px_18px_rgba(0,0,0,0.65)] whitespace-nowrap truncate max-w-full">
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span className="truncate">{statusMessage}</span>
                  </div>
                </div>
              )}

              {/* 6 Columns x 5 Rows — strictly clipped inside frame */}
              <div className="grid h-full w-full grid-cols-6 gap-1 sm:gap-1.5 overflow-hidden">
                {grid.map((column, colIdx) => {
                  const isColSpinning = spinningCols[colIdx];
                  const isColAnticipating = anticipationCol === colIdx && isColSpinning;
                  const isColBouncing = bouncingCols[colIdx];
                  const bufferSyms = spinBuffer[colIdx] ?? REGULAR_SYMBOLS.slice(0, ROWS);
                  const stripSyms = [...bufferSyms, ...bufferSyms];

                  return (
                    <div
                      key={`col-${colIdx}`}
                      className={`relative h-full w-full overflow-hidden rounded-xl border transition-colors duration-300 ${
                        isColAnticipating
                          ? "animate-anticipation-col z-20 border-amber-300 bg-gradient-to-b from-amber-500/25 via-yellow-400/15 to-amber-600/25"
                          : "border-white/10 bg-gradient-to-b from-[#0d1630] via-[#111e3d] to-[#0a1024]"
                      } ${
                        anticipationCol !== null && anticipationCol !== colIdx
                          ? "opacity-85"
                          : ""
                      }`}
                    >
                      {isColSpinning ? (
                        /* Continuous 10-row seamless buffer strip (5 visible + 5 buffer, zero empty gaps) */
                        <div
                          className={`grid h-[200%] w-full grid-rows-10 will-change-transform ${
                            isColAnticipating
                              ? "animate-olympus-strip-slow"
                              : turboMode
                              ? "animate-olympus-strip-turbo"
                              : "animate-olympus-strip"
                          }`}
                        >
                          {stripSyms.map((sym, stripIdx) => (
                            <div
                              key={`strip-${colIdx}-${stripIdx}`}
                              className="flex h-full w-full items-center justify-center overflow-hidden select-none"
                            >
                              {sym.imageSrc ? (
                                <img
                                  src={sym.imageSrc}
                                  alt={sym.label}
                                  className={`${getSymbolImgClass(sym)} drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)]`}
                                />
                              ) : (
                                <span className="text-xl sm:text-3xl leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]">
                                  {sym.icon}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        /* Settled 5-row grid (strictly equal row heights, all 30 cells filled) */
                        <div
                          className={`grid h-full w-full grid-rows-5 ${
                            isColBouncing ? "animate-reel-stop-bounce" : ""
                          }`}
                        >
                          {column.slice(0, ROWS).map((cell, rowIdx) => {
                            const key = `${colIdx}-${rowIdx}`;
                            const isWin = winningCells.has(key);
                            const isExploding = explodingCells.has(key);
                            const isOrbLit = litOrbs.has(key);
                            const sym = cell.symbol;
                            const fallRows = cell.fallRows ?? 0;

                            return (
                              <div
                                key={`${cell.uid}-${cell.fallKey ?? 0}`}
                                style={
                                  fallRows > 0
                                    ? ({
                                        "--fall-rows": fallRows,
                                      } as React.CSSProperties)
                                    : undefined
                                }
                                className={`relative flex h-full w-full items-center justify-center select-none ${
                                  isExploding
                                    ? "animate-olympus-shatter z-20"
                                    : fallRows > 0
                                    ? "animate-olympus-fall"
                                    : isWin
                                    ? "animate-win-cell z-10"
                                    : ""
                                }`}
                              >
                                {isExploding && (
                                  <span className="animate-olympus-burst-ring pointer-events-none absolute h-[86%] w-[86%] rounded-full border-2 border-amber-200 bg-radial from-yellow-200/75 via-sky-300/35 to-transparent shadow-[0_0_24px_rgba(253,224,71,0.95)]" />
                                )}

                                {sym.kind === "multiplier" ? (
                                  <div
                                    className={`flex h-[82%] w-[82%] flex-col items-center justify-center rounded-full bg-gradient-to-br ${sym.gradient} leading-none ${
                                      isOrbLit
                                        ? "animate-orb-strike z-20 drop-shadow-[0_0_20px_rgba(253,224,71,0.95)]"
                                        : "drop-shadow-[0_0_14px_rgba(251,191,36,0.65)]"
                                    }`}
                                  >
                                    <Zap className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-yellow-200 drop-shadow" />
                                    <span className="text-xs sm:text-base font-black text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                                      {sym.icon}
                                    </span>
                                  </div>
                                ) : sym.imageSrc ? (
                                  <img
                                    src={sym.imageSrc}
                                    alt={sym.label}
                                    className={`${getSymbolImgClass(sym)} ${
                                      sym.kind === "scatter"
                                        ? "animate-scatter-cell z-10 drop-shadow-[0_0_18px_rgba(56,189,248,0.85)]"
                                        : isWin
                                        ? "drop-shadow-[0_0_18px_rgba(251,191,36,0.95)]"
                                        : "drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)]"
                                    }`}
                                  />
                                ) : (
                                  <span className="text-2xl sm:text-3xl lg:text-4xl leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]">
                                    {sym.icon}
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
        </div>

        {/* Bottom Control Deck (shrink-0, always visible without clipping) */}
        <div className="shrink-0 mx-auto w-full max-w-[820px] space-y-1.5 pt-1 pb-0.5">
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-6">
            <button
              type="button"
              disabled={isSpinning || freeSpinsActive || !!fsIntro || fsSummaryWin !== null}
              onClick={() => setBuyConfirmOpen(true)}
              title={`Купить 15 Free Spins за 100x (${buyBonusCost.toLocaleString("ru-RU", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })} ${currencyInfo.symbol})`}
              className="group flex items-center gap-2 rounded-2xl border border-amber-400/55 bg-gradient-to-r from-[#131d42]/95 via-[#171235]/95 to-[#291a0a]/95 px-2.5 py-1.5 sm:px-3 sm:py-1.5 text-left shadow-[0_0_20px_rgba(251,191,36,0.22)] transition hover:border-amber-300 hover:brightness-110 active:scale-[0.97] disabled:opacity-45 cursor-pointer"
            >
              {OLYMPUS_SCATTER.imageSrc ? (
                <img
                  src={OLYMPUS_SCATTER.imageSrc}
                  alt={OLYMPUS_SCATTER.label}
                  className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.65)] transition-transform group-hover:scale-105"
                />
              ) : (
                <span className="text-xl sm:text-2xl leading-none drop-shadow">
                  {OLYMPUS_SCATTER.icon}
                </span>
              )}
              <div className="leading-tight">
                <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-amber-300">
                  КУПИТЬ БОНУС
                </p>
                <p className="text-xs sm:text-sm font-black tabular-nums text-white">
                  {buyBonusCost.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  {currencyInfo.symbol}
                </p>
                <p className="text-[8px] font-bold uppercase text-amber-200/75">
                  100x • 15 FS
                </p>
              </div>
            </button>

            <div className="flex items-center justify-center gap-4 sm:gap-7">
              <button
                type="button"
                disabled={freeSpinsActive}
                onClick={() => setAutoSpin((v) => !v)}
                aria-label="Автоигра"
                title={autoSpin ? "Остановить автоигру" : "Автоигра"}
                className={`relative flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer disabled:opacity-40 ${
                  autoSpin
                    ? "scale-105 drop-shadow-[0_0_20px_rgba(244,63,94,0.85)]"
                    : "opacity-90 hover:scale-105 hover:opacity-100 hover:drop-shadow-[0_0_14px_rgba(251,191,36,0.45)]"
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
                disabled={isSpinning || !!fsIntro || fsSummaryWin !== null}
                onClick={handleSpin}
                aria-label={freeSpinsActive ? "FREE SPIN" : "SPIN"}
                title={freeSpinsActive ? `Бесплатных вращений: ${freeSpinsRemaining}` : "SPIN"}
                className={`relative flex h-[74px] w-[74px] sm:h-[86px] sm:w-[86px] shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-[0.95] disabled:opacity-65 cursor-pointer ${
                  freeSpinsActive
                    ? "drop-shadow-[0_0_28px_rgba(56,189,248,0.8)] hover:scale-[1.04]"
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
                {freeSpinsActive && freeSpinsRemaining > 0 && (
                  <span className="absolute -bottom-1.5 rounded-full border border-sky-200/80 bg-gradient-to-r from-sky-500 to-amber-500 px-2.5 py-0.5 text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-950 shadow-lg">
                    FS {freeSpinsRemaining}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setTurboMode((v) => !v)}
                aria-label="Турбо-режим"
                title={turboMode ? "Турбо-режим включён" : "Турбо-режим"}
                className={`relative flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer ${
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

          <div className="grid grid-cols-3 items-end gap-2 px-1 sm:px-2">
            {/* БАЛАНС */}
            <div ref={currencyRef} className="relative flex flex-col items-start">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                БАЛАНС
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDepositModalOpen(true)}
                  className="text-left text-sm sm:text-lg font-black tabular-nums text-amber-300 cursor-pointer"
                >
                  {balance.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <span className="text-[11px] font-bold text-amber-400/90">
                    {currencyInfo.symbol}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={freeSpinsActive}
                  onClick={() => setCurrencyMenuOpen((v) => !v)}
                  className="flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-black text-amber-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <span>{currency}</span>
                  <ChevronDown className="h-3 w-3" />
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
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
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

            {/* СТАВКА */}
            <div className="flex flex-col items-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
                {freeSpinsActive && freeSpinsRemaining > 0 ? "FREE SPIN" : "СТАВКА"}
              </p>
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={isSpinning || freeSpinsActive || safeBetIndex === 0}
                  onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                  className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white disabled:opacity-30 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[74px] text-center text-sm sm:text-base font-black tabular-nums text-white">
                  {bet.toLocaleString("ru-RU", {
                    minimumFractionDigits: bet < 10 ? 2 : 0,
                    maximumFractionDigits: 2,
                  })}{" "}
                  <span className="text-[11px] font-bold text-sky-400">
                    {currencyInfo.symbol}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={
                    isSpinning || freeSpinsActive || safeBetIndex === betSteps.length - 1
                  }
                  onClick={() =>
                    setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))
                  }
                  className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* ВЫИГРЫШ */}
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                ВЫИГРЫШ
              </p>
              <p
                className={`text-sm sm:text-lg font-black tabular-nums ${
                  lastWin > 0 ? "text-emerald-400" : "text-slate-200"
                }`}
              >
                {lastWin.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                <span className="text-[11px] font-bold text-emerald-400/80">
                  {currencyInfo.symbol}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 15 Free Spins Intro Overlay */}
      {fsIntro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="animate-bonus-pop flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-amber-400/70 bg-gradient-to-b from-[#172554] via-[#1e1b4b] to-[#070b1a] p-6 sm:p-8 text-center shadow-[0_0_75px_rgba(56,189,248,0.45)]">
            {OLYMPUS_SCATTER.imageSrc ? (
              <img
                src={OLYMPUS_SCATTER.imageSrc}
                alt={OLYMPUS_SCATTER.label}
                className="h-24 w-24 object-contain mb-2 drop-shadow-[0_0_24px_rgba(56,189,248,0.85)]"
              />
            ) : (
              <span className="text-6xl mb-2">{OLYMPUS_SCATTER.icon}</span>
            )}
            <span className="rounded-full border border-sky-400/45 bg-sky-500/20 px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-sky-200">
              ПОЙМАНО {fsIntro.scatters} SCATTER ОЛИМПА
            </span>
            <h2 className="mt-3 bg-gradient-to-r from-amber-300 via-yellow-200 to-sky-300 bg-clip-text text-3xl font-black uppercase tracking-wider text-transparent">
              {fsIntro.spins} БЕСПЛАТНЫХ ВРАЩЕНИЙ
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-200">
              Все множители молний Зевса во время бонуса суммируются в{" "}
              <strong className="text-amber-300">Общий множитель</strong> и умножают
              каждый выигрышный спин!
            </p>
            <button
              type="button"
              onClick={() => startOlympusFreeSpins(fsIntro.spins)}
              className="glow-gold mt-6 h-12 w-full rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-sky-400 text-sm font-black uppercase tracking-[0.18em] text-slate-950 cursor-pointer"
            >
              НАЧАТЬ ({fsIntro.countdown})
            </button>
          </div>
        </div>
      )}

      {/* Final Summary Overlay */}
      {fsSummaryWin !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="animate-bonus-pop flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-amber-400/70 bg-gradient-to-b from-[#172554] via-[#13112b] to-[#080d1e] p-6 sm:p-8 text-center shadow-[0_0_75px_rgba(251,191,36,0.4)]">
            <Trophy className="h-14 w-14 text-amber-300 mb-2" />
            <span className="text-xs font-black uppercase tracking-[0.22em] text-sky-300">
              БОНУС ОЛИМПА ЗАВЕРШЁН
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black uppercase text-white">
              ПОЗДРАВЛЯЕМ!
            </h2>
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-300">
              ИТОГОВЫЙ ВЫИГРЫШ
            </p>
            <div className="mt-4 w-full rounded-2xl border border-amber-400/40 bg-black/40 px-6 py-4">
              <p className="text-3xl sm:text-4xl font-black tabular-nums text-emerald-400">
                +{fsSummaryWin.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                <span className="text-xl text-amber-300">{currencyInfo.symbol}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFsSummaryWin(null)}
              className="glow-gold mt-5 h-12 w-full rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-sm font-black uppercase tracking-[0.16em] text-slate-950 cursor-pointer"
            >
              ЗАБРАТЬ ВЫИГРЫШ
            </button>
          </div>
        </div>
      )}

      {/* Bonus Buy Confirmation Modal (ДА / НЕТ) */}
      <BonusBuyConfirmModal
        open={buyConfirmOpen}
        gameTitle={game.title}
        scatterImageSrc={OLYMPUS_SCATTER.imageSrc}
        scatterGlyph={OLYMPUS_SCATTER.icon}
        betFormatted={`${bet.toLocaleString("ru-RU", {
          minimumFractionDigits: bet < 10 ? 2 : 0,
          maximumFractionDigits: 2,
        })} ${currencyInfo.symbol}`}
        costFormatted={`${buyBonusCost.toLocaleString("ru-RU", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} ${currencyInfo.symbol}`}
        fsLabel={`${OLYMPUS_FS_CONFIG.awardedSpins} Free Spins • Накопительный множитель`}
        onConfirm={() => {
          setBuyConfirmOpen(false);
          handleBuyBonus();
        }}
        onCancel={() => setBuyConfirmOpen(false)}
      />

      {/* Paytable Modal */}
      {showPaytable && (
        <div
          onClick={() => setShowPaytable(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[85dvh] overflow-y-auto rounded-2xl border border-amber-400/30 bg-[#0b1326] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-sm font-black uppercase tracking-wider text-white">
                ТАБЛИЦА ВЫПЛАТ — {game.title} (6×5 CLUSTER PAYS)
              </h2>
              <button
                type="button"
                onClick={() => setShowPaytable(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl border border-sky-400/30 bg-gradient-to-r from-sky-500/15 via-indigo-900/25 to-amber-500/15 p-3 text-xs text-slate-200 space-y-1">
              <p className="font-extrabold text-amber-300">
                Cluster Pays (8+) + Tumble + Молнии Зевса (2x – 100x)
              </p>
              <p className="text-[11px] text-slate-300">
                Выигрыш начисляется при выпадении <strong>8 и более одинаковых символов</strong>{" "}
                в любом месте сетки 6×5 (все базовые символы, а также <strong>3D Scatter Олимпа</strong>)
                с каскадным разрушением и падением новых символов (Tumble).{" "}
                <strong>4+ Scatter</strong> запускают <strong>15 бесплатных вращений</strong>{" "}
                с накопительным множителем Зевса.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {CLUSTER_PAY_SYMBOLS.map((sym) => (
                <div
                  key={sym.id}
                  className="flex flex-col items-center p-2 text-center"
                >
                  {sym.imageSrc ? (
                    <img
                      src={sym.imageSrc}
                      alt={sym.label}
                      className="h-16 w-16 object-contain mb-1.5 drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)] pointer-events-none select-none"
                    />
                  ) : (
                    <span className="text-4xl mb-1">{sym.icon}</span>
                  )}
                  <span className="text-xs font-bold text-white">{sym.label}</span>
                  <div className="mt-2 w-full space-y-0.5 text-[10px] text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-500">8–9</span>
                      <span className="font-bold text-amber-300">{sym.pay8}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">10–11</span>
                      <span className="font-bold text-amber-300">{sym.pay10}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">12+</span>
                      <span className="font-bold text-sky-300">{sym.pay12}x</span>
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
