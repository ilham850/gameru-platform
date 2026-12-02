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
} from "lucide-react";
import type { GameItem, SlotSymbol } from "@/data/games";
import { CURRENCY_LIST, type CurrencyCode, useCasino } from "@/context/CasinoContext";
import BonusBuyConfirmModal from "@/components/BonusBuyConfirmModal";

interface PersistedFreeSpins {
  remainingSpins: number;
  totalSpins: number;
  expandingSymbolId: string;
  freeSpinsWin: number;
  betIndex: number;
  betAmount: number;
  currency: CurrencyCode;
  stickyCells?: string[];
}

// Configurable Free Spins rules
const FREE_SPINS_CONFIG = {
  minScatters: 3,
  maxScattersPerReel: 1,
  maxScattersPerSpin: 3,
  awardedSpins: 10,
  cosmicAwardedSpins: 7,
  retriggerSpins: 10,
  cosmicRetriggerSpins: 3,
  autoStartDelaySec: 4,
};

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
  [1, 0, 1, 2, 1],
];

interface SpinResult {
  grid: SlotSymbol[][];
  totalWin: number;
  winningCells: Set<string>;
  scatterCells: Set<string>;
  winningLinesCount: number;
  scatterCount: number;
  summary: string;
}

// Lightweight Web Audio API sound effects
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
    // ignore audio restrictions
  }
}

function playScatterChime(scatterIndex: number) {
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  const freq = notes[Math.min(scatterIndex, notes.length - 1)];
  playTone(freq, 0.24, "sine", 0.1);
}

function playFreeSpinsFanfare() {
  const chord = [523.25, 659.25, 783.99, 1046.5];
  chord.forEach((f, idx) => {
    setTimeout(() => playTone(f, 0.35, "triangle", 0.09), idx * 90);
  });
}

function playExpandChime() {
  const notes = [440, 554.37, 659.25, 880];
  notes.forEach((f, idx) => {
    setTimeout(() => playTone(f, 0.28, "sine", 0.085), idx * 75);
  });
}

function getAwardedFreeSpins(scatterCount: number): number {
  return scatterCount === FREE_SPINS_CONFIG.minScatters
    ? FREE_SPINS_CONFIG.awardedSpins
    : 0;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// Premium symbols expand on 2+ reels; low symbols expand on 3+ reels
function getExpandingMinReels(sym: SlotSymbol): number {
  return sym.multiplier3 >= 2 ? 2 : 3;
}

function calculateExpandingPayout(sym: SlotSymbol, reelCount: number, bet: number): number {
  const minReels = getExpandingMinReels(sym);
  if (reelCount < minReels) return 0;
  let mult = 0;
  if (reelCount >= 5) mult = sym.multiplier5;
  else if (reelCount === 4) mult = sym.multiplier4;
  else if (reelCount === 3) mult = sym.multiplier3;
  else if (reelCount === 2) mult = round2(sym.multiplier3 * 0.5);
  // Classic Book-slot rule: pays across all 10 active lines (bet/5 per line * 10 lines)
  return round2((bet / 5) * 10 * mult);
}

interface ExpansionEvaluation {
  matchingCols: number[];
  expansionWin: number;
  minReels: number;
}

function evaluateExpansionWin(
  grid: SlotSymbol[][],
  specialSym: SlotSymbol | null,
  bet: number
): ExpansionEvaluation {
  if (!specialSym) {
    return { matchingCols: [], expansionWin: 0, minReels: 3 };
  }
  const matchingCols: number[] = [];
  for (let c = 0; c < 5; c++) {
    if (grid[c].some((cell) => cell.id === specialSym.id)) {
      matchingCols.push(c);
    }
  }
  const minReels = getExpandingMinReels(specialSym);
  const expansionWin =
    matchingCols.length >= minReels
      ? calculateExpandingPayout(specialSym, matchingCols.length, bet)
      : 0;
  return { matchingCols, expansionWin, minReels };
}

function pickWeightedSymbol(
  symbols: SlotSymbol[],
  allowScatter: boolean,
  inFreeSpins: boolean
): SlotSymbol {
  const pool = allowScatter ? symbols : symbols.filter((s) => !s.isScatter);
  const candidates = pool.length > 0 ? pool : symbols;

  const weights = candidates.map((sym, idx) => {
    if (sym.isScatter) {
      // Realistic casino rarity: 3+ Scatters occur rarely in base spins (~1 in 140-180 spins)
      return inFreeSpins ? 0.85 : 1.4;
    }
    if (sym.isWild) return 3.2;
    return 18 + idx * 2;
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

function generateGrid(symbols: SlotSymbol[], inFreeSpins: boolean): SlotSymbol[][] {
  let totalScatters = 0;

  const grid = Array.from({ length: 5 }, () => {
    let reelScatters = 0;
    return Array.from({ length: 3 }, () => {
      const canSpawnScatter =
        reelScatters < FREE_SPINS_CONFIG.maxScattersPerReel &&
        totalScatters < FREE_SPINS_CONFIG.maxScattersPerSpin;

      const sym = pickWeightedSymbol(symbols, canSpawnScatter, inFreeSpins);
      if (sym.isScatter) {
        reelScatters++;
        totalScatters++;
      }
      return sym;
    });
  });

  // Realistic base-game hit frequency damping (~22-26% hit rate instead of ~50%):
  // Break excess coincidental 3-of-a-kind matches on reel 3 (index 2) on a portion of base spins
  if (!inFreeSpins && Math.random() < 0.42) {
    const nonSpecials = symbols.filter((s) => !s.isScatter && !s.isWild);
    if (nonSpecials.length >= 3) {
      const reel0Ids = new Set(grid[0].map((s) => s.id));
      const reel1Ids = new Set(grid[1].map((s) => s.id));
      for (let r = 0; r < 3; r++) {
        const cur = grid[2][r];
        if (!cur.isScatter && (cur.isWild || (reel0Ids.has(cur.id) && reel1Ids.has(cur.id)))) {
          const alt = nonSpecials.filter(
            (s) => !reel0Ids.has(s.id) || !reel1Ids.has(s.id)
          );
          if (alt.length > 0) {
            grid[2][r] = alt[Math.floor(Math.random() * alt.length)];
          }
        }
      }
    }
  }

  return grid;
}

function evaluateGrid(
  grid: SlotSymbol[][],
  bet: number,
  currencySymbol: string
): SpinResult {
  const winningCells = new Set<string>();
  const scatterCells = new Set<string>();
  let totalWin = 0;
  let winningLinesCount = 0;

  for (const line of PAYLINES) {
    const lineSymbols = line.map((row, col) => grid[col][row]);
    const baseSym = lineSymbols.find((s) => !s.isWild && !s.isScatter);
    const targetSym = baseSym ?? lineSymbols[0];
    if (targetSym.isScatter && !targetSym.isWild) continue;

    let matchCount = 0;
    for (let col = 0; col < 5; col++) {
      const cell = lineSymbols[col];
      if (cell.id === targetSym.id || cell.isWild) {
        matchCount++;
      } else {
        break;
      }
    }

    if (matchCount >= 3) {
      const mult =
        matchCount === 5
          ? targetSym.multiplier5
          : matchCount === 4
          ? targetSym.multiplier4
          : targetSym.multiplier3;
      const lineWin = Number(((bet / 5) * mult).toFixed(2));
      totalWin += lineWin;
      winningLinesCount++;
      for (let col = 0; col < matchCount; col++) {
        winningCells.add(`${col}-${line[col]}`);
      }
    }
  }

  let scatterSym: SlotSymbol | null = null;
  for (let col = 0; col < 5; col++) {
    for (let row = 0; row < 3; row++) {
      if (grid[col][row].isScatter) {
        scatterCells.add(`${col}-${row}`);
        scatterSym = grid[col][row];
      }
    }
  }

  const scatterCount = scatterCells.size;

  if (scatterCount >= FREE_SPINS_CONFIG.minScatters && scatterSym) {
    const mult =
      scatterCount >= 5
        ? scatterSym.multiplier5
        : scatterCount === 4
        ? scatterSym.multiplier4
        : scatterSym.multiplier3;
    totalWin += Number((bet * mult).toFixed(2));
    scatterCells.forEach((pos) => winningCells.add(pos));
  }

  totalWin = Number(totalWin.toFixed(2));
  const formattedWin = `${totalWin.toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currencySymbol}`;

  let summary = "";
  if (totalWin > 0) {
    if (scatterCount >= FREE_SPINS_CONFIG.minScatters) {
      summary = `SCATTER ×${scatterCount}! +${formattedWin}`;
    } else if (totalWin >= bet * 15) {
      summary = `МЕГА ВЫИГРЫШ! +${formattedWin}`;
    } else if (totalWin >= bet * 6) {
      summary = `КРУПНЫЙ ВЫИГРЫШ! +${formattedWin}`;
    } else {
      summary = `Выигрыш (${winningLinesCount} лин.) • +${formattedWin}`;
    }
  }

  return {
    grid,
    totalWin,
    winningCells,
    scatterCells,
    winningLinesCount,
    scatterCount,
    summary,
  };
}

export default function SlotMachine({ game }: { game: GameItem }) {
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
    recordPromoFsSpin,
    canUseBonusBuy,
  } = useCasino();

  const isBookGame = game.slug === "book-of-gameru";
  const isCosmicGame = game.slug === "cosmic-cubes";
  const isFruitBlaze = game.slug === "fruit-blaze-deluxe";
  const hasBonusFreeSpins = isBookGame || isCosmicGame;
  const isPromoFsSpinning =
    isFruitBlaze && !!promoFs && promoFs.status === "spinning" && promoFs.remainingSpins > 0;

  const fsStorageKey = useMemo(() => {
    const slugKey = game.slug.replace(/-/g, "_");
    const userKey = user.isLoggedIn
      ? user.username.toLowerCase().replace(/[^a-z0-9_]/g, "_")
      : "guest";
    return `gameru_fs_state_${slugKey}_${userKey}`;
  }, [game.slug, user.isLoggedIn, user.username]);

  const saveFreeSpinsState = useCallback(
    (payload: PersistedFreeSpins) => {
      try {
        localStorage.setItem(fsStorageKey, JSON.stringify(payload));
      } catch {
        // ignore storage errors
      }
    },
    [fsStorageKey]
  );

  const clearFreeSpinsState = useCallback(() => {
    try {
      localStorage.removeItem(fsStorageKey);
    } catch {
      // ignore storage errors
    }
  }, [fsStorageKey]);

  const initialGrid = useMemo(
    () =>
      Array.from({ length: 5 }, (_, c) =>
        Array.from({ length: 3 }, (_, r) => game.symbols[(c + r) % game.symbols.length])
      ),
    [game.symbols]
  );

  const scatterSymbol = useMemo(
    () => game.symbols.find((s) => s.isScatter) ?? game.symbols[0],
    [game.symbols]
  );

  const expandablePool = useMemo(
    () => game.symbols.filter((s) => !s.isWild && !s.isScatter),
    [game.symbols]
  );

  // Loading splash screen state (0% -> 100% -> reveal)
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [splashFading, setSplashFading] = useState<boolean>(false);
  const [splashDone, setSplashDone] = useState<boolean>(false);

  const [grid, setGrid] = useState<SlotSymbol[][]>(initialGrid);
  const [betIndex, setBetIndex] = useState<number>(2);
  // Single source of truth for current spin win (exact in active currency)
  const [lastWin, setLastWin] = useState<number>(0);
  const [winningCells, setWinningCells] = useState<Set<string>>(new Set());
  const [scatterCells, setScatterCells] = useState<Set<string>>(new Set());
  const [bookOpeningCells, setBookOpeningCells] = useState<Set<string>>(new Set());
  const [specialHitCells, setSpecialHitCells] = useState<Set<string>>(new Set());
  const [specialCharged, setSpecialCharged] = useState<boolean>(false);
  const [expandedCols, setExpandedCols] = useState<Set<number>>(new Set());
  const [isExpanding, setIsExpanding] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [spinningReels, setSpinningReels] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [bouncingReels, setBouncingReels] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [anticipationReel, setAnticipationReel] = useState<number | null>(null);
  const [turboMode, setTurboMode] = useState<boolean>(false);
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showPaytable, setShowPaytable] = useState<boolean>(false);
  const [buyConfirmOpen, setBuyConfirmOpen] = useState<boolean>(false);
  const [promoFsWelcomeDismissed, setPromoFsWelcomeDismissed] = useState<boolean>(false);
  const [promoFsAutoRunning, setPromoFsAutoRunning] = useState<boolean>(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState<boolean>(false);

  // Free Spins + Expanding Symbol + Sticky Cubes (Cosmic Cubes) state
  const [freeSpinsActive, setFreeSpinsActive] = useState<boolean>(false);
  const [freeSpinsRemaining, setFreeSpinsRemaining] = useState<number>(0);
  const [freeSpinsTotal, setFreeSpinsTotal] = useState<number>(0);
  const [freeSpinsWin, setFreeSpinsWin] = useState<number>(0);
  const [expandingSymbol, setExpandingSymbol] = useState<SlotSymbol | null>(null);
  const [stickyCubeCells, setStickyCubeCells] = useState<Set<string>>(new Set());

  // Open Book symbol-picker overlay state
  const [bookPicker, setBookPicker] = useState<{
    scatters: number;
    spins: number;
    displaySymbol: SlotSymbol;
    chosenSymbol: SlotSymbol;
    isSelecting: boolean;
    flipKey: number;
    countdown: number;
  } | null>(null);

  const [fsSummaryWin, setFsSummaryWin] = useState<number | null>(null);
  const [retriggerBanner, setRetriggerBanner] = useState<string | null>(null);

  const betSteps = currencyInfo.betSteps;
  const safeBetIndex = Math.min(betIndex, betSteps.length - 1);
  const bet = betSteps[safeBetIndex];

  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spinIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const currencyRef = useRef<HTMLDivElement | null>(null);

  const freeSpinsStateRef = useRef({
    active: false,
    remaining: 0,
    totalWin: 0,
    expandingSymbol: null as SlotSymbol | null,
    stickyCells: new Set<string>(),
  });
  useEffect(() => {
    freeSpinsStateRef.current.active = freeSpinsActive;
    freeSpinsStateRef.current.remaining = freeSpinsRemaining;
    freeSpinsStateRef.current.expandingSymbol = expandingSymbol;
    freeSpinsStateRef.current.stickyCells = stickyCubeCells;
  }, [freeSpinsActive, freeSpinsRemaining, expandingSymbol, stickyCubeCells]);

  // Reset lastWin display cleanly when currency changes outside Free Spins
  useEffect(() => {
    if (!freeSpinsActive) {
      setLastWin(0);
    }
  }, [currency, freeSpinsActive]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Smooth 0% -> 100% loading screen animation
  useEffect(() => {
    setLoadProgress(0);
    setSplashFading(false);
    setSplashDone(false);

    let current = 0;
    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    let doneTimer: ReturnType<typeof setTimeout> | null = null;

    const progressTimer = setInterval(() => {
      const step = Math.floor(Math.random() * 11) + 7;
      current = Math.min(100, current + step);
      setLoadProgress(current);

      if (current >= 100) {
        clearInterval(progressTimer);
        fadeTimer = setTimeout(() => {
          setSplashFading(true);
          doneTimer = setTimeout(() => {
            setSplashDone(true);
          }, 520);
        }, 220);
      }
    }, 85);

    return () => {
      clearInterval(progressTimer);
      if (fadeTimer) clearTimeout(fadeTimer);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, [game.slug]);

  useEffect(() => {
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
      if (spinIntervalRef.current) clearInterval(spinIntervalRef.current);
      timeoutsRef.current.forEach(clearTimeout);
    };
  }, []);

  // Reset state on game change & restore active Free Spins session from localStorage if present
  useEffect(() => {
    setGrid(initialGrid);
    setWinningCells(new Set());
    setScatterCells(new Set());
    setBookOpeningCells(new Set());
    setSpecialHitCells(new Set());
    setSpecialCharged(false);
    setExpandedCols(new Set());
    setIsExpanding(false);
    setLastWin(0);
    setAutoSpin(false);
    setBookPicker(null);
    setFsSummaryWin(null);
    setRetriggerBanner(null);

    if (hasBonusFreeSpins) {
      try {
        const raw = localStorage.getItem(fsStorageKey);
        if (raw) {
          const saved = JSON.parse(raw) as PersistedFreeSpins;
          const matchedSym = game.symbols.find((s) => s.id === saved.expandingSymbolId);
          if (
            saved &&
            typeof saved.remainingSpins === "number" &&
            saved.remainingSpins > 0 &&
            typeof saved.totalSpins === "number" &&
            saved.totalSpins > 0 &&
            matchedSym
          ) {
            if (saved.currency === "RUB" || saved.currency === "USD" || saved.currency === "AZN") {
              setCurrency(saved.currency);
            }
            if (typeof saved.betIndex === "number" && saved.betIndex >= 0) {
              setBetIndex(saved.betIndex);
            }
            const restoredWin = round2(Number(saved.freeSpinsWin) || 0);
            const restoredSticky = new Set<string>(
              Array.isArray(saved.stickyCells) ? saved.stickyCells : []
            );
            setExpandingSymbol(matchedSym);
            setFreeSpinsActive(true);
            setFreeSpinsRemaining(saved.remainingSpins);
            setFreeSpinsTotal(saved.totalSpins);
            setFreeSpinsWin(restoredWin);
            setStickyCubeCells(restoredSticky);
            freeSpinsStateRef.current = {
              active: true,
              remaining: saved.remainingSpins,
              totalWin: restoredWin,
              expandingSymbol: matchedSym,
              stickyCells: restoredSticky,
            };
            setStatusMessage(
              `Бонусный раунд Free Spins продолжен (${saved.remainingSpins} / ${saved.totalSpins})`
            );
            return;
          }
          localStorage.removeItem(fsStorageKey);
        }
      } catch {
        // ignore malformed storage
      }
    }

    setStatusMessage("");
    setFreeSpinsActive(false);
    setFreeSpinsRemaining(0);
    setFreeSpinsTotal(0);
    setFreeSpinsWin(0);
    setStickyCubeCells(new Set());
    freeSpinsStateRef.current = {
      active: false,
      remaining: 0,
      totalWin: 0,
      expandingSymbol: null,
      stickyCells: new Set<string>(),
    };
    setExpandingSymbol(null);
  }, [game.slug, game.symbols, initialGrid, fsStorageKey, setCurrency, hasBonusFreeSpins]);

  const startFreeSpinsMode = useCallback(
    (spinsCount: number, specialSym: SlotSymbol) => {
      setBookPicker(null);
      setBookOpeningCells(new Set());
      setExpandingSymbol(specialSym);
      setFreeSpinsActive(true);
      setFreeSpinsTotal(spinsCount);
      setFreeSpinsRemaining(spinsCount);
      setFreeSpinsWin(0);
      setStickyCubeCells(new Set());
      freeSpinsStateRef.current = {
        active: true,
        remaining: spinsCount,
        totalWin: 0,
        expandingSymbol: specialSym,
        stickyCells: new Set<string>(),
      };
      saveFreeSpinsState({
        remainingSpins: spinsCount,
        totalSpins: spinsCount,
        expandingSymbolId: specialSym.id,
        freeSpinsWin: 0,
        betIndex: safeBetIndex,
        betAmount: bet,
        currency,
        stickyCells: [],
      });
      setStatusMessage(`${spinsCount} БЕСПЛАТНЫХ ВРАЩЕНИЙ • ${specialSym.label}`);
    },
    [saveFreeSpinsState, safeBetIndex, bet, currency]
  );

  // Open Book symbol cycling animation -> decelerate -> lock -> countdown
  const triggerBookPicker = useCallback(
    (scattersCount: number, spinsAwarded: number) => {
      const pool = expandablePool.length > 0 ? expandablePool : game.symbols;
      const chosen = pool[Math.floor(Math.random() * pool.length)];

      setBookPicker({
        scatters: scattersCount,
        spins: spinsAwarded,
        displaySymbol: pool[0],
        chosenSymbol: chosen,
        isSelecting: true,
        flipKey: 0,
        countdown: FREE_SPINS_CONFIG.autoStartDelaySec,
      });

      // Gradually slowing page-flip schedule
      const delays = [70, 75, 85, 95, 110, 130, 155, 185, 225, 275, 340, 420];
      let elapsed = 0;

      delays.forEach((delay, idx) => {
        elapsed += delay;
        const isLast = idx === delays.length - 1;
        const t = setTimeout(() => {
          if (soundEnabled) {
            if (isLast) playFreeSpinsFanfare();
            else playTone(380 + idx * 35, 0.08, "triangle", 0.05);
          }
          setBookPicker((prev) => {
            if (!prev) return null;
            return {
              ...prev,
              displaySymbol: isLast ? chosen : pool[idx % pool.length],
              isSelecting: !isLast,
              flipKey: idx + 1,
            };
          });
        }, elapsed);
        timeoutsRef.current.push(t);
      });
    },
    [expandablePool, game.symbols, soundEnabled]
  );

  // Auto-start countdown once Special Symbol is locked
  useEffect(() => {
    if (!bookPicker || bookPicker.isSelecting) return;
    if (bookPicker.countdown <= 0) {
      startFreeSpinsMode(bookPicker.spins, bookPicker.chosenSymbol);
      return;
    }
    const timer = setTimeout(() => {
      setBookPicker((prev) =>
        prev ? { ...prev, countdown: prev.countdown - 1 } : null
      );
    }, 1000);
    return () => clearTimeout(timer);
  }, [bookPicker, startFreeSpinsMode]);

  const handleSpin = useCallback(() => {
    if (isSpinning || isExpanding || !splashDone || bookPicker || fsSummaryWin !== null) {
      return;
    }

    // Hard guard: if Free Spins has 0 remaining, force-exit Free Spins before proceeding
    if (freeSpinsStateRef.current.active && freeSpinsStateRef.current.remaining <= 0) {
      freeSpinsStateRef.current = {
        active: false,
        remaining: 0,
        totalWin: 0,
        expandingSymbol: null,
        stickyCells: new Set<string>(),
      };
      setFreeSpinsActive(false);
      setFreeSpinsRemaining(0);
      setFreeSpinsTotal(0);
      setFreeSpinsWin(0);
      setExpandingSymbol(null);
      setStickyCubeCells(new Set());
      clearFreeSpinsState();
    }

    const inFreeSpins =
      freeSpinsStateRef.current.active && freeSpinsStateRef.current.remaining > 0;
    const usingPromoFs = !inFreeSpins && isPromoFsSpinning;

    let remainingForThisSpin = 0;
    if (!inFreeSpins && !usingPromoFs) {
      if (balance < bet) {
        setAutoSpin(false);
        setStatusMessage("Недостаточно средств на балансе!");
        setDepositModalOpen(true);
        return;
      }
      const ok = deductBalance(bet);
      if (!ok) return;
    } else if (inFreeSpins) {
      remainingForThisSpin = Math.max(0, freeSpinsStateRef.current.remaining - 1);
      freeSpinsStateRef.current.remaining = remainingForThisSpin;
      setFreeSpinsRemaining(remainingForThisSpin);
    }

    setIsSpinning(true);
    setWinningCells(new Set());
    setScatterCells(new Set());
    setBookOpeningCells(new Set());
    setSpecialHitCells(new Set());
    setSpecialCharged(false);
    setExpandedCols(new Set());
    setLastWin(0);
    setStatusMessage("");
    setRetriggerBanner(null);
    setSpinningReels([true, true, true, true, true]);

    const rawGrid = generateGrid(game.symbols, inFreeSpins);
    const stickyWildCube: SlotSymbol = {
      ...scatterSymbol,
      isWild: true,
      isScatter: false,
    };

    // In Cosmic Cubes Free Spins, previously locked Sticky Cubes remain pinned & act as Wild,
    // and any newly landed Cosmic Cube also locks as a Sticky Wild until the bonus ends.
    let updatedStickyCells = new Set<string>(freeSpinsStateRef.current.stickyCells);
    let newlyLandedCubes = 0;
    const finalGrid =
      isCosmicGame && inFreeSpins
        ? rawGrid.map((colCells, colIdx) =>
            colCells.map((cell, rowIdx) => {
              const key = `${colIdx}-${rowIdx}`;
              if (updatedStickyCells.has(key)) {
                return stickyWildCube;
              }
              if (cell.id === "cube") {
                updatedStickyCells.add(key);
                newlyLandedCubes++;
                return stickyWildCube;
              }
              return cell;
            })
          )
        : rawGrid;

    const result = evaluateGrid(finalGrid, bet, currencyInfo.symbol);
    const lineWin = round2(result.totalWin);

    const stoppedReels = [false, false, false, false, false];
    let revealedScattersCount = 0;

    if (spinIntervalRef.current) clearInterval(spinIntervalRef.current);

    spinIntervalRef.current = setInterval(() => {
      setGrid((prev) =>
        prev.map((col, colIdx) =>
          stoppedReels[colIdx]
            ? finalGrid[colIdx]
            : Array.from({ length: 3 }, (_, rowIdx) => {
                if (
                  isCosmicGame &&
                  inFreeSpins &&
                  freeSpinsStateRef.current.stickyCells.has(`${colIdx}-${rowIdx}`)
                ) {
                  return stickyWildCube;
                }
                return game.symbols[Math.floor(Math.random() * game.symbols.length)];
              })
        )
      );
    }, 65);

    const baseDelay = turboMode ? 170 : 420;
    const stagger = turboMode ? 75 : 190;
    const anticipationExtra = turboMode ? 360 : 920;

    setAnticipationReel(null);
    setBouncingReels([false, false, false, false, false]);

    // Pre-calculate per-column stop times with 2-SCATTER anticipation slowdown
    const colStopTimes: number[] = [];
    const colStartsAnticipation: boolean[] = [false, false, false, false, false];
    let runningDelay = baseDelay;
    let preScatterCount = 0;
    let anticipating = false;

    for (let c = 0; c < 5; c++) {
      if (c > 0) {
        runningDelay += anticipating ? stagger + anticipationExtra : stagger;
      }
      colStopTimes.push(runningDelay);
      const colHasScatter = finalGrid[c].some((s) => s.isScatter);
      if (colHasScatter) preScatterCount += 1;
      if (preScatterCount === 2 && c < 4) {
        anticipating = true;
        colStartsAnticipation[c] = true;
      } else if (preScatterCount >= 3) {
        anticipating = false;
      }
    }

    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];

    const finalizeFreeSpinRound = (
      finalAccumulatedWin: number,
      retriggered: boolean,
      remainingAfterSpin: number,
      totalSpinsSnapshot: number
    ) => {
      const exactTotal = round2(finalAccumulatedWin);
      if (!retriggered && remainingAfterSpin <= 0) {
        // Hard-close Free Spins synchronously so no race or extra click can ever leave FS 0 active
        freeSpinsStateRef.current = {
          active: false,
          remaining: 0,
          totalWin: 0,
          expandingSymbol: null,
          stickyCells: new Set<string>(),
        };
        setFreeSpinsActive(false);
        setFreeSpinsRemaining(0);
        setFreeSpinsTotal(0);
        setFreeSpinsWin(0);
        setExpandingSymbol(null);
        setStickyCubeCells(new Set());
        setSpecialHitCells(new Set());
        setSpecialCharged(false);
        clearFreeSpinsState();

        if (exactTotal > 0) {
          addBalance(exactTotal);
          recordSpinStats(exactTotal, game.title, game.slug);
        }

        setFsSummaryWin(exactTotal);
        if (soundEnabled) playFreeSpinsFanfare();
      } else {
        const specialSym = freeSpinsStateRef.current.expandingSymbol;
        if (specialSym && remainingAfterSpin > 0) {
          saveFreeSpinsState({
            remainingSpins: remainingAfterSpin,
            totalSpins: totalSpinsSnapshot,
            expandingSymbolId: specialSym.id,
            freeSpinsWin: exactTotal,
            betIndex: safeBetIndex,
            betAmount: bet,
            currency,
            stickyCells: Array.from(freeSpinsStateRef.current.stickyCells),
          });
        } else {
          clearFreeSpinsState();
        }
      }
    };

    for (let col = 0; col < 5; col++) {
      const t = setTimeout(() => {
        stoppedReels[col] = true;
        setGrid((prev) => {
          const next = [...prev];
          next[col] = finalGrid[col];
          return next;
        });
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
        timeoutsRef.current.push(clearBounce);

        const colScatters: string[] = [];
        const colSpecials: string[] = [];
        const activeSpecial = inFreeSpins ? freeSpinsStateRef.current.expandingSymbol : null;
        for (let row = 0; row < 3; row++) {
          if (finalGrid[col][row].isScatter) {
            colScatters.push(`${col}-${row}`);
          }
          if (activeSpecial && finalGrid[col][row].id === activeSpecial.id) {
            colSpecials.push(`${col}-${row}`);
          }
        }
        if (colScatters.length > 0) {
          setScatterCells((prev) => {
            const next = new Set(prev);
            colScatters.forEach((k) => next.add(k));
            return next;
          });
          if (soundEnabled) {
            playScatterChime(revealedScattersCount);
          }
          revealedScattersCount += colScatters.length;
        } else if (soundEnabled) {
          playTone(230 + col * 24, 0.05, "sine", 0.035);
        }

        // Trigger or advance 3rd-SCATTER Anticipation (slow spin + golden ZOOM on next reel)
        if (col < 4 && colStartsAnticipation[col]) {
          setAnticipationReel(col + 1);
          if (soundEnabled) {
            playTone(460, 0.2, "sawtooth", 0.03);
            const tRise = setTimeout(() => playTone(620, 0.24, "triangle", 0.04), 280);
            timeoutsRef.current.push(tRise);
          }
        } else if (col < 4 && revealedScattersCount === 2) {
          setAnticipationReel(col + 1);
        } else {
          setAnticipationReel(null);
        }

        if (colSpecials.length > 0) {
          setSpecialHitCells((prev) => {
            const next = new Set(prev);
            colSpecials.forEach((k) => next.add(k));
            return next;
          });
          if (soundEnabled) {
            playTone(620 + col * 55, 0.14, "sine", 0.06);
          }
        }

        if (col === 4) {
          setAnticipationReel(null);
          if (spinIntervalRef.current) {
            clearInterval(spinIntervalRef.current);
            spinIntervalRef.current = null;
          }
          setIsSpinning(false);

          setLastWin(lineWin);
          setWinningCells(result.winningCells);
          setScatterCells(result.scatterCells);
          setStatusMessage(lineWin > 0 ? result.summary : "");

          if (inFreeSpins) {
            // Step A: add regular lineWin synchronously to single-source-of-truth Free Spins total
            const totalAfterLineWin = round2(freeSpinsStateRef.current.totalWin + lineWin);
            freeSpinsStateRef.current.totalWin = totalAfterLineWin;
            setFreeSpinsWin(totalAfterLineWin);

            let remainingAfterThisSpin = remainingForThisSpin;
            let totalSpinsAfterThisSpin = freeSpinsTotal;

            // Update Sticky Cubes state for Cosmic Cubes Free Spins
            if (isCosmicGame && newlyLandedCubes > 0) {
              freeSpinsStateRef.current.stickyCells = updatedStickyCells;
              setStickyCubeCells(new Set(updatedStickyCells));
              if (soundEnabled) playScatterChime(updatedStickyCells.size);
            }

            let retriggered = false;
            if (isBookGame && result.scatterCount === FREE_SPINS_CONFIG.minScatters) {
              retriggered = true;
              const extra = FREE_SPINS_CONFIG.retriggerSpins;
              remainingAfterThisSpin += extra;
              totalSpinsAfterThisSpin += extra;
              freeSpinsStateRef.current.remaining = remainingAfterThisSpin;
              setFreeSpinsRemaining(remainingAfterThisSpin);
              setFreeSpinsTotal(totalSpinsAfterThisSpin);
              setBookOpeningCells(result.scatterCells);
              setRetriggerBanner(`+${extra} БЕСПЛАТНЫХ ВРАЩЕНИЙ!`);
              if (soundEnabled) playFreeSpinsFanfare();
            } else if (isCosmicGame && newlyLandedCubes >= 3) {
              retriggered = true;
              const extra = FREE_SPINS_CONFIG.cosmicRetriggerSpins;
              remainingAfterThisSpin += extra;
              totalSpinsAfterThisSpin += extra;
              freeSpinsStateRef.current.remaining = remainingAfterThisSpin;
              setFreeSpinsRemaining(remainingAfterThisSpin);
              setFreeSpinsTotal(totalSpinsAfterThisSpin);
              setRetriggerBanner(`+${extra} COSMIC FREE SPINS!`);
              if (soundEnabled) playFreeSpinsFanfare();
            }

            // Step B: evaluate Expanding Symbol win via single source of truth
            const specialSym = freeSpinsStateRef.current.expandingSymbol;
            const { matchingCols, expansionWin } = evaluateExpansionWin(
              finalGrid,
              specialSym,
              bet
            );

            if (specialSym && expansionWin > 0) {
              const spinTotalWin = round2(lineWin + expansionWin);

              // Intensify golden glow on landed special cells before expanding columns
              setSpecialCharged(true);
              setIsExpanding(true);
              const expandDelay = setTimeout(() => {
                const expandedGrid = finalGrid.map((colCells, cIdx) =>
                  matchingCols.includes(cIdx)
                    ? [specialSym, specialSym, specialSym]
                    : colCells
                );
                const expandWinCells = new Set<string>();
                matchingCols.forEach((cIdx) => {
                  expandWinCells.add(`${cIdx}-0`);
                  expandWinCells.add(`${cIdx}-1`);
                  expandWinCells.add(`${cIdx}-2`);
                });

                // Add ONLY expansionWin now (lineWin was already added in Step A) -> total += spinTotalWin exactly once
                const totalAfterExpansion = round2(
                  freeSpinsStateRef.current.totalWin + expansionWin
                );
                freeSpinsStateRef.current.totalWin = totalAfterExpansion;

                setSpecialCharged(false);
                setGrid(expandedGrid);
                setExpandedCols(new Set(matchingCols));
                setWinningCells(expandWinCells);
                setLastWin(spinTotalWin);
                setFreeSpinsWin(totalAfterExpansion);
                setStatusMessage(
                  `РАСШИРЕНИЕ (${matchingCols.length} бар.) · +${expansionWin.toLocaleString(
                    "ru-RU",
                    { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                  )} ${currencyInfo.symbol}`
                );
                if (soundEnabled) playExpandChime();

                const doneExpandTimer = setTimeout(() => {
                  setIsExpanding(false);
                  finalizeFreeSpinRound(
                    totalAfterExpansion,
                    retriggered,
                    remainingAfterThisSpin,
                    totalSpinsAfterThisSpin
                  );
                }, turboMode ? 750 : 1200);
                timeoutsRef.current.push(doneExpandTimer);
              }, turboMode ? 320 : 620);

              timeoutsRef.current.push(expandDelay);
              return;
            }

            finalizeFreeSpinRound(
              totalAfterLineWin,
              retriggered,
              remainingAfterThisSpin,
              totalSpinsAfterThisSpin
            );
          } else {
            // Normal spin mode
            if (usingPromoFs) {
              const fsRes = recordPromoFsSpin(lineWin);
              recordSpinStats(lineWin, game.title, game.slug);
              if (fsRes.finished) {
                setAutoSpin(false);
                setPromoFsAutoRunning(false);
                setPromoFsWelcomeDismissed(false);
                setStatusMessage(
                  fsRes.creditedUsd > 0
                    ? `FS завершены! Выигрыш $${fsRes.creditedUsd.toFixed(2)} • Вейджер ${fsRes.wagerMultiplier}x ($${fsRes.wagerRequiredUsd.toFixed(2)})`
                    : "Пакет фриспинов завершён."
                );
              }
            } else {
              if (lineWin > 0) {
                addBalance(lineWin);
              }
              recordSpinStats(lineWin, game.title, game.slug);
            }

            const awarded = isBookGame
              ? getAwardedFreeSpins(result.scatterCount)
              : isCosmicGame && result.scatterCount >= FREE_SPINS_CONFIG.minScatters
              ? FREE_SPINS_CONFIG.cosmicAwardedSpins
              : 0;
            if (hasBonusFreeSpins && awarded > 0) {
              setAutoSpin(false);
              setBookOpeningCells(result.scatterCells);
              setStatusMessage(
                isCosmicGame
                  ? `КОСМИЧЕСКИЙ БОНУС • ${awarded} БЕСПЛАТНЫХ ВРАЩЕНИЙ!`
                  : `ОТКРЫТИЕ КНИГ • ${awarded} БЕСПЛАТНЫХ ВРАЩЕНИЙ!`
              );
              if (soundEnabled) playFreeSpinsFanfare();

              const pickerTimer = setTimeout(() => {
                triggerBookPicker(result.scatterCount, awarded);
              }, 950);
              timeoutsRef.current.push(pickerTimer);
            }
          }
        }
      }, colStopTimes[col]);

      timeoutsRef.current.push(t);
    }
  }, [
    isSpinning,
    isExpanding,
    splashDone,
    bookPicker,
    fsSummaryWin,
    balance,
    bet,
    deductBalance,
    setDepositModalOpen,
    game.symbols,
    game.title,
    game.slug,
    currencyInfo.symbol,
    currency,
    safeBetIndex,
    freeSpinsTotal,
    saveFreeSpinsState,
    clearFreeSpinsState,
    turboMode,
    soundEnabled,
    addBalance,
    recordSpinStats,
    triggerBookPicker,
    isBookGame,
    isCosmicGame,
    hasBonusFreeSpins,
    scatterSymbol,
  ]);

  const buyBonusCost = round2(bet * 100);

  const handleBuyBonus = useCallback(() => {
    if (
      !scatterSymbol ||
      isSpinning ||
      isExpanding ||
      freeSpinsActive ||
      !!bookPicker ||
      fsSummaryWin !== null
    ) {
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

    setAutoSpin(false);
    setIsSpinning(true);
    setWinningCells(new Set());
    setScatterCells(new Set());
    setExpandedCols(new Set());
    setAnticipationReel(null);
    setBouncingReels([false, false, false, false, false]);
    setSpinningReels([true, true, true, true, true]);
    setStatusMessage("ПОКУПКА БОНУСА • Выпадение 3 SCATTER...");

    if (soundEnabled) {
      playTone(110, 0.16, "sawtooth", 0.055);
      playTone(420, 0.09, "triangle", 0.045);
    }

    // Build 5x3 trigger grid with 3 guaranteed SCATTERs on reels 1, 3, and 5 (cols 0, 2, 4)
    const nonScatters = game.symbols.filter((s) => !s.isScatter);
    const fillPool = nonScatters.length > 0 ? nonScatters : game.symbols;
    const triggerGrid: SlotSymbol[][] = Array.from({ length: 5 }, () =>
      Array.from({ length: 3 }, () => fillPool[Math.floor(Math.random() * fillPool.length)])
    );
    const scatterRowByCol: Record<number, number> = {};
    for (const sc of [0, 2, 4]) {
      const rr = Math.floor(Math.random() * 3);
      scatterRowByCol[sc] = rr;
      triggerGrid[sc][rr] = scatterSymbol;
    }

    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];
    if (spinIntervalRef.current) {
      clearInterval(spinIntervalRef.current);
      spinIntervalRef.current = null;
    }

    const stopped = [false, false, false, false, false];
    spinIntervalRef.current = setInterval(() => {
      setGrid((prev) =>
        prev.map((colArr, colIdx) =>
          stopped[colIdx]
            ? colArr
            : Array.from(
                { length: 3 },
                () => fillPool[Math.floor(Math.random() * fillPool.length)]
              )
        )
      );
    }, 60);

    const stopTimes = [280, 440, 620, 780, 1260];
    let hitCount = 0;

    for (let col = 0; col < 5; col++) {
      const t = setTimeout(() => {
        stopped[col] = true;
        setGrid((prev) => {
          const next = [...prev];
          next[col] = triggerGrid[col];
          return next;
        });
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
        timeoutsRef.current.push(tClr);

        if (col in scatterRowByCol) {
          const rHit = scatterRowByCol[col];
          setScatterCells((prev) => {
            const next = new Set(prev);
            next.add(`${col}-${rHit}`);
            return next;
          });
          if (soundEnabled) {
            playTone(100, 0.15, "sawtooth", 0.065);
            playScatterChime(hitCount);
          }
          hitCount += 1;
        } else if (soundEnabled) {
          playTone(230 + col * 24, 0.05, "sine", 0.035);
        }

        if (col === 3) {
          setAnticipationReel(4);
          if (soundEnabled) playTone(480, 0.2, "sawtooth", 0.035);
        }

        if (col === 4) {
          if (spinIntervalRef.current) {
            clearInterval(spinIntervalRef.current);
            spinIntervalRef.current = null;
          }
          setAnticipationReel(null);
          setStatusMessage("3 SCATTER! Запуск раунда фриспинов...");
          if (soundEnabled) playFreeSpinsFanfare();

          const awarded = isCosmicGame
            ? FREE_SPINS_CONFIG.cosmicAwardedSpins
            : FREE_SPINS_CONFIG.awardedSpins;

          const tLaunch = setTimeout(() => {
            setIsSpinning(false);
            if (isBookGame || isCosmicGame) {
              triggerBookPicker(FREE_SPINS_CONFIG.minScatters, awarded);
            } else {
              const pool = expandablePool.length > 0 ? expandablePool : game.symbols;
              startFreeSpinsMode(awarded, pool[0]);
            }
          }, 680);
          timeoutsRef.current.push(tLaunch);
        }
      }, stopTimes[col]);

      timeoutsRef.current.push(t);
    }
  }, [
    scatterSymbol,
    isSpinning,
    isExpanding,
    freeSpinsActive,
    bookPicker,
    fsSummaryWin,
    balance,
    buyBonusCost,
    currencyInfo.symbol,
    setDepositModalOpen,
    deductBalance,
    recordSpinStats,
    canUseBonusBuy,
    isCosmicGame,
    isBookGame,
    triggerBookPicker,
    expandablePool,
    game.symbols,
    soundEnabled,
    startFreeSpinsMode,
  ]);

  // Auto-spin (runs in regular AUTO mode, during in-game Free Spins, and during granted FRUIT BLAZE DELUXE FS)
  useEffect(() => {
    const shouldAutoRun =
      (autoSpin ||
        (freeSpinsActive && freeSpinsRemaining > 0) ||
        (promoFsAutoRunning && isPromoFsSpinning)) &&
      !isSpinning &&
      !isExpanding &&
      splashDone &&
      !bookPicker &&
      fsSummaryWin === null;

    if (!shouldAutoRun) return;

    autoTimerRef.current = setTimeout(() => {
      handleSpin();
    }, turboMode ? 550 : 950);

    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [
    autoSpin,
    freeSpinsActive,
    freeSpinsRemaining,
    promoFsAutoRunning,
    isPromoFsSpinning,
    isSpinning,
    isExpanding,
    splashDone,
    bookPicker,
    fsSummaryWin,
    handleSpin,
    turboMode,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        splashDone &&
        !bookPicker &&
        fsSummaryWin === null &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSpin, splashDone, bookPicker, fsSummaryWin]);

  const isBigWin = lastWin >= bet * 6;

  return (
    <div
      className={`relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden px-3 py-3 sm:px-6 sm:py-4 transition-all duration-700 ${
        isBookGame ? "bg-cover bg-center bg-no-repeat" : ""
      }`}
      style={
        isBookGame
          ? {
              backgroundImage: "url('/backgrounds/book-of-gameru-bg.webp')",
            }
          : {
              background: freeSpinsActive
                ? "radial-gradient(circle at 50% 15%, rgba(168,85,247,0.45) 0%, rgba(180,83,9,0.22) 38%, #070a18 72%, #04050c 100%)"
                : `radial-gradient(circle at 50% 18%, ${game.accentVia}60 0%, #070c1a 58%, #04060d 100%)`,
            }
      }
    >
      {/* Atmospheric Royal Library Vignette for Book of Gameru */}
      {isBookGame && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: freeSpinsActive
              ? "radial-gradient(circle at 50% 42%, rgba(126,34,206,0.28) 0%, rgba(9,10,26,0.62) 72%, rgba(4,6,14,0.88) 100%)"
              : "radial-gradient(circle at 50% 42%, rgba(12,16,32,0.18) 0%, rgba(7,10,22,0.56) 72%, rgba(4,6,14,0.84) 100%)",
          }}
        />
      )}
      {/* Loading Splash Overlay (0% -> 100% -> Reveal) */}
      {!splashDone && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#03050a] px-6 transition-opacity duration-500 ${
            splashFading ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          <div className="flex w-full max-w-xs flex-col items-center space-y-6">
            <div className="relative h-[280px] w-[210px] sm:h-[320px] sm:w-[240px] overflow-hidden rounded-3xl border-2 border-amber-400/50 bg-[#070b14] shadow-[0_0_60px_rgba(251,191,36,0.28)]">
              <img
                src={`/games/${game.slug}.png`}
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
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-sky-400 transition-all duration-100 ease-out shadow-[0_0_16px_rgba(251,191,36,0.6)]"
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

      {/* Main Game Screen */}
      <div
        className={`mx-auto flex w-full max-w-[1100px] flex-1 flex-col justify-between transition-all duration-700 ease-out ${
          splashFading || splashDone
            ? "opacity-100 scale-100"
            : "opacity-0 scale-[0.97]"
        }`}
      >
        {/* Top Bar: Home Icon + Title + Sound + Paytable */}
        <div className="flex items-center justify-between gap-3 py-1">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="На главную"
              title="На главную"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/40 text-slate-200 backdrop-blur-md transition hover:border-amber-400/60 hover:bg-amber-400/15 hover:text-amber-300"
            >
              <Home className="h-5 w-5" />
            </Link>

            <h1 className="text-base font-black tracking-wide text-white sm:text-xl">
              {game.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {game.jackpotPool && !freeSpinsActive && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-[11px] font-black text-amber-300">
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                {game.jackpotPool}
              </div>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label={soundEnabled ? "Выключить звук" : "Включить звук"}
              title={soundEnabled ? "Звук включён" : "Звук выключен"}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/40 text-slate-200 backdrop-blur-md transition hover:border-amber-400/60 hover:text-amber-300 cursor-pointer"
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
              title="Таблица выплат"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/40 text-slate-200 backdrop-blur-md transition hover:border-amber-400/60 hover:bg-amber-400/15 hover:text-amber-300 cursor-pointer"
            >
              <Info className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Free Spins Active HUD Bar with Special Expanding Symbol Mini-Icon */}
        {freeSpinsActive && freeSpinsRemaining > 0 && (
          <div className="mx-auto mt-1 flex w-full max-w-[820px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/50 bg-gradient-to-r from-fuchsia-700/30 via-[#1a1036]/85 to-amber-500/25 px-3 py-2 shadow-[0_0_28px_rgba(217,70,239,0.28)] backdrop-blur-md">
            {/* Counter */}
            <div className="flex items-center gap-2">
              {scatterSymbol.imageSrc ? (
                <img
                  src={scatterSymbol.imageSrc}
                  alt="Книга"
                  className="h-7 w-7 object-contain"
                />
              ) : (
                <Sparkles className="h-5 w-5 text-amber-300" />
              )}
              <div className="leading-tight">
                <p className="text-[9px] font-bold uppercase tracking-wider text-fuchsia-200/80">
                  БЕСПЛАТНЫЕ ВРАЩЕНИЯ
                </p>
                <p className="text-xs sm:text-sm font-black tabular-nums text-amber-300">
                  {freeSpinsRemaining} / {freeSpinsTotal}
                </p>
              </div>
            </div>

            {/* Special Expanding Symbol Reminder Mini-Badge */}
            {expandingSymbol && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-400/45 bg-black/45 px-2.5 py-1 shadow-inner">
                {expandingSymbol.imageSrc ? (
                  <img
                    src={expandingSymbol.imageSrc}
                    alt={expandingSymbol.label}
                    className="h-8 w-8 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.65)]"
                  />
                ) : (
                  <span className="text-xl">{expandingSymbol.icon}</span>
                )}
                <div className="leading-tight">
                  <p className="text-[8px] font-extrabold uppercase tracking-wider text-amber-300/90">
                    СПЕЦИАЛЬНЫЙ СИМВОЛ
                  </p>
                  <p className="text-[11px] font-black text-white">
                    {expandingSymbol.label}
                  </p>
                </div>
              </div>
            )}

            {/* Total Free Spins Win */}
            <div className="text-right leading-tight">
              <p className="text-[9px] font-bold uppercase tracking-wider text-fuchsia-200/80">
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

        {/* Promo FS HUD Banner: active FS in FRUIT BLAZE DELUXE / restriction notice in other slots / active FS wager */}
        {promoFs && promoFs.status !== "completed" && (
          <div className="relative z-10 mx-auto mt-1 flex w-full max-w-[820px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/45 bg-gradient-to-r from-[#192344]/92 via-[#101830]/92 to-[#241608]/92 px-3.5 py-2 text-[11px] sm:text-xs shadow-lg backdrop-blur-md">
            {isPromoFsSpinning ? (
              <>
                <span className="font-black text-amber-300">
                  Пакет FS: осталось {promoFs.remainingSpins} / {promoFs.packageSpins} FS • Выигрыш: ${promoFs.fsRawWinUsd.toFixed(2)}
                </span>
                <span className="font-bold text-slate-200">
                  Вейджер {promoFs.wagerMultiplier}x • Макс. после вейджера ${promoFs.maxPostWagerUsd} (лимит ${promoFs.maxTotalWinUsd})
                </span>
              </>
            ) : promoFs.status === "spinning" && promoFs.remainingSpins > 0 ? (
              <>
                <span className="font-bold text-amber-200">
                  Пакет {promoFs.remainingSpins} FS доступен только в слоте <b>FRUIT BLAZE DELUXE</b>
                </span>
                <Link
                  href="/game/fruit-blaze-deluxe"
                  className="rounded-lg bg-amber-400 px-2.5 py-1 text-[10px] font-black uppercase text-slate-950 hover:brightness-110"
                >
                  Перейти в FRUIT BLAZE DELUXE
                </Link>
              </>
            ) : (
              <>
                <span className="font-black text-amber-300">
                  Отыгрыш FS ({promoFs.wagerMultiplier}x): ${promoFs.wagerCompletedUsd.toFixed(2)} / ${promoFs.wagerRequiredUsd.toFixed(2)}
                </span>
                <span className="font-bold text-slate-300">
                  Макс. после вейджера ${promoFs.maxPostWagerUsd} • Bonus Buy отключён
                </span>
              </>
            )}
          </div>
        )}

        {/* Center 5x3 Reel Matrix */}
        <div className="relative z-10 my-auto py-2 sm:py-3">
          <div
            className={`relative mx-auto w-full max-w-[820px] rounded-[26px] p-2.5 sm:p-4 transition-all duration-500 ${
              isBookGame
                ? freeSpinsActive
                  ? "border-[3px] border-[#f5c869] bg-[#070b1a]/84 backdrop-blur-[2px] shadow-[0_0_55px_rgba(217,70,239,0.4),0_0_30px_rgba(245,200,105,0.4),inset_0_0_34px_rgba(0,0,0,0.8)]"
                  : "border-[3px] border-[#d4a24c] bg-[#070b1a]/82 backdrop-blur-[2px] shadow-[0_24px_75px_rgba(0,0,0,0.85),inset_0_0_30px_rgba(212,162,76,0.2)]"
                : freeSpinsActive
                ? "border-2 border-fuchsia-400/75 bg-[#050812]/90 shadow-[0_0_55px_rgba(217,70,239,0.35),0_0_28px_rgba(251,191,36,0.3),inset_0_0_40px_rgba(0,0,0,0.85)]"
                : "border-2 border-amber-400/40 bg-[#050812]/90 shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_0_40px_rgba(0,0,0,0.85)]"
            }`}
          >
            {/* Ornate Book of Gameru Gold Frame Trim & Sapphire Gems */}
            {isBookGame && (
              <>
                <div className="pointer-events-none absolute inset-[6px] rounded-[20px] border border-[#f5c869]/45" />
                {/* Top Center Sapphire Gem */}
                <div className="pointer-events-none absolute -top-2.5 left-1/2 z-20 flex h-6 w-6 -translate-x-1/2 rotate-45 items-center justify-center rounded-sm border-2 border-[#f5c869] bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-900 shadow-[0_0_14px_rgba(56,189,248,0.85)]" />
                {/* Bottom Center Sapphire Gem */}
                <div className="pointer-events-none absolute -bottom-2.5 left-1/2 z-20 flex h-6 w-6 -translate-x-1/2 rotate-45 items-center justify-center rounded-sm border-2 border-[#f5c869] bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-900 shadow-[0_0_14px_rgba(56,189,248,0.85)]" />
                {/* Corner Gold Ornaments */}
                <div className="pointer-events-none absolute -top-1.5 -left-1.5 z-20 h-4 w-4 rounded-full border-2 border-[#f5c869] bg-[#162246] shadow" />
                <div className="pointer-events-none absolute -top-1.5 -right-1.5 z-20 h-4 w-4 rounded-full border-2 border-[#f5c869] bg-[#162246] shadow" />
                <div className="pointer-events-none absolute -bottom-1.5 -left-1.5 z-20 h-4 w-4 rounded-full border-2 border-[#f5c869] bg-[#162246] shadow" />
                <div className="pointer-events-none absolute -bottom-1.5 -right-1.5 z-20 h-4 w-4 rounded-full border-2 border-[#f5c869] bg-[#162246] shadow" />
              </>
            )}
            {/* Fixed-height Status / Retrigger / Win Slot (prevents any vertical layout shift during spin) */}
            <div className="pointer-events-none mb-2 flex h-8 sm:h-9 items-center justify-center gap-2 overflow-hidden">
              {retriggerBanner && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-300 bg-gradient-to-r from-fuchsia-500 to-amber-400 px-3.5 py-1 text-[11px] sm:text-xs font-black tracking-wide text-slate-950 shadow-lg whitespace-nowrap">
                  <Sparkles className="h-3.5 w-3.5" />
                  {retriggerBanner}
                </div>
              )}
              {statusMessage && !isSpinning && (
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] sm:text-xs font-black tracking-wide shadow-lg whitespace-nowrap truncate max-w-full ${
                    expandedCols.size > 0 || isBigWin
                      ? "border-amber-300 bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-slate-950"
                      : "border-emerald-400/50 bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{statusMessage}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
              {grid.map((column, colIdx) => {
                const isExpandedColumn = expandedCols.has(colIdx);
                const isAnticipatingCol =
                  anticipationReel === colIdx && spinningReels[colIdx];
                const isBouncingCol = bouncingReels[colIdx];
                return (
                  <div
                    key={`reel-${colIdx}`}
                    className={`flex flex-col gap-1.5 sm:gap-2.5 rounded-xl border p-1 sm:p-2 overflow-hidden transition-all duration-300 ${
                      isAnticipatingCol
                        ? "animate-anticipation-col z-20 scale-[1.07] border-amber-300 bg-gradient-to-b from-amber-500/25 via-yellow-400/15 to-amber-600/25"
                        : isExpandedColumn
                        ? "border-amber-300 bg-gradient-to-b from-amber-500/35 via-yellow-500/20 to-amber-600/35 shadow-[inset_0_0_24px_rgba(251,191,36,0.45)]"
                        : isBookGame
                        ? "border-[#d4a24c]/30 bg-gradient-to-b from-[#0b132b]/70 via-[#0e1733]/65 to-[#080e20]/75"
                        : freeSpinsActive
                        ? "border-fuchsia-400/25 bg-gradient-to-b from-[#170e2e] via-[#131736] to-[#0b0d20]"
                        : "border-white/10 bg-gradient-to-b from-[#0d152a] via-[#111c36] to-[#0a1021]"
                    } ${
                      anticipationReel !== null && anticipationReel !== colIdx
                        ? "opacity-85"
                        : ""
                    } ${isBouncingCol ? "animate-reel-stop-bounce" : ""}`}
                  >
                    {column.map((sym, rowIdx) => {
                      const cellKey = `${colIdx}-${rowIdx}`;
                      const reelSpinning = spinningReels[colIdx];
                      const isStickyCube =
                        isCosmicGame &&
                        freeSpinsActive &&
                        stickyCubeCells.has(cellKey);
                      const isBookOpening = !reelSpinning && bookOpeningCells.has(cellKey);
                      const isScatterHit = !reelSpinning && scatterCells.has(cellKey);
                      const isSpecialHit = !reelSpinning && specialHitCells.has(cellKey);
                      const isWinning = !isSpinning && winningCells.has(cellKey);

                      return (
                        <div
                          key={cellKey}
                          className={`relative flex aspect-square w-full flex-col items-center justify-center overflow-hidden p-0.5 sm:p-1 transition-all duration-200 select-none ${
                            isExpandedColumn
                              ? "scale-[1.04] drop-shadow-[0_0_20px_rgba(251,191,36,0.9)]"
                              : isStickyCube
                              ? "drop-shadow-[0_0_18px_rgba(34,211,238,0.85)]"
                              : isSpecialHit && specialCharged
                              ? "animate-special-charged drop-shadow-[0_0_22px_rgba(253,224,71,0.95)]"
                              : isSpecialHit
                              ? "animate-special-land drop-shadow-[0_0_16px_rgba(251,191,36,0.85)]"
                              : isBookOpening
                              ? "drop-shadow-[0_0_22px_rgba(253,224,71,0.95)]"
                              : isScatterHit
                              ? "animate-scatter-cell drop-shadow-[0_0_18px_rgba(217,70,239,0.85)]"
                              : isWinning
                              ? "animate-win-cell scale-[1.05] drop-shadow-[0_0_18px_rgba(251,191,36,0.95)]"
                              : "bg-transparent"
                          }`}
                        >
                          {/* Inner Symbol Container: spin/book/expand animations stay strictly INSIDE the fixed cell */}
                          <div
                            className={`flex h-full w-full items-center justify-center ${
                              reelSpinning && !isStickyCube
                                ? isAnticipatingCol
                                  ? "animate-reel-spin-slow"
                                  : "animate-reel-spin"
                                : isExpandedColumn
                                ? "animate-expand-cell"
                                : isBookOpening
                                ? "animate-book-open"
                                : ""
                            }`}
                          >
                            {sym.imageSrc ? (
                              <img
                                src={sym.imageSrc}
                                alt={sym.label}
                                className="h-[92%] w-[92%] object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.7)] pointer-events-none select-none"
                              />
                            ) : (
                              <span className="text-3xl sm:text-5xl drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]">
                                {sym.icon}
                              </span>
                            )}
                          </div>

                          {isStickyCube && !isExpandedColumn ? (
                            <span className="absolute bottom-0.5 sm:bottom-1 rounded bg-gradient-to-r from-cyan-400 to-sky-400 px-1 sm:px-1.5 py-0.5 text-[6px] sm:text-[8px] font-black uppercase tracking-wider text-slate-950 shadow whitespace-nowrap">
                              STICKY WILD
                            </span>
                          ) : sym.isWild && sym.isScatter ? (
                            <span className="absolute bottom-0.5 sm:bottom-1 rounded bg-gradient-to-r from-amber-400 via-yellow-400 to-fuchsia-400 px-1 sm:px-1.5 py-0.5 text-[6px] sm:text-[8px] font-black uppercase tracking-wider text-slate-950 shadow whitespace-nowrap">
                              WILD • SCATTER
                            </span>
                          ) : sym.isWild ? (
                            <span className="absolute bottom-0.5 sm:bottom-1 rounded bg-gradient-to-r from-amber-400 to-yellow-500 px-1 sm:px-1.5 py-0.5 text-[7px] sm:text-[9px] font-black uppercase tracking-wider text-slate-950 shadow">
                              WILD
                            </span>
                          ) : sym.isScatter ? (
                            <span className="absolute bottom-0.5 sm:bottom-1 rounded bg-gradient-to-r from-fuchsia-500 to-amber-400 px-1 sm:px-1.5 py-0.5 text-[7px] sm:text-[9px] font-black uppercase tracking-wider text-slate-950 shadow">
                              SCATTER
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Clean Bottom Control Deck */}
        <div className="mx-auto w-full max-w-[820px] space-y-2.5 pb-1 pt-1.5">
          {/* BUY BONUS 100x (if game has SCATTER) + AUTO (left) | ROUND SPIN (center) | TURBO (right) */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-7">
            {scatterSymbol && (
              <button
                type="button"
                disabled={
                  isSpinning ||
                  isExpanding ||
                  freeSpinsActive ||
                  !!bookPicker ||
                  fsSummaryWin !== null
                }
                onClick={() => setBuyConfirmOpen(true)}
                title={`Купить бонус фриспинов за 100x (${buyBonusCost.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })} ${currencyInfo.symbol})`}
                className="group flex items-center gap-2 rounded-2xl border border-amber-400/55 bg-gradient-to-r from-[#1a1335]/95 via-[#101830]/95 to-[#261709]/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-left shadow-[0_0_20px_rgba(251,191,36,0.22)] transition hover:border-amber-300 hover:brightness-110 active:scale-[0.97] disabled:opacity-45 cursor-pointer"
              >
                {scatterSymbol.imageSrc ? (
                  <img
                    src={scatterSymbol.imageSrc}
                    alt={scatterSymbol.label}
                    className="h-9 w-9 sm:h-11 sm:w-11 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.65)] transition-transform group-hover:scale-105"
                  />
                ) : (
                  <span className="text-2xl sm:text-3xl leading-none drop-shadow">
                    {scatterSymbol.icon}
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
                    100x • FS
                  </p>
                </div>
              </button>
            )}

            <div className="flex items-center justify-center gap-5 sm:gap-8">
              {/* AUTO PNG Button */}
            <button
              type="button"
              disabled={freeSpinsActive}
              onClick={() => setAutoSpin((v) => !v)}
              aria-label="Автоигра"
              title={autoSpin ? "Остановить автоигру" : "Автоигра"}
              className={`relative flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer disabled:opacity-40 ${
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

            {/* MAIN SPIN PNG Button */}
            <button
              type="button"
              disabled={isSpinning || isExpanding || !!bookPicker || fsSummaryWin !== null}
              onClick={handleSpin}
              aria-label={freeSpinsActive ? "FREE SPIN" : "SPIN"}
              title={freeSpinsActive ? `Бесплатных вращений: ${freeSpinsRemaining}` : "SPIN"}
              className={`relative flex h-24 w-24 sm:h-28 sm:w-28 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-[0.95] disabled:opacity-65 cursor-pointer ${
                freeSpinsActive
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
              {freeSpinsActive && freeSpinsRemaining > 0 && (
                <span className="absolute -bottom-1.5 rounded-full border border-amber-200/80 bg-gradient-to-r from-fuchsia-600 to-amber-500 px-2.5 py-0.5 text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-white shadow-lg">
                  FS {freeSpinsRemaining}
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
            {/* БАЛАНС + inline currency dropdown */}
            <div ref={currencyRef} className="relative flex flex-col items-start">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                БАЛАНС
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDepositModalOpen(true)}
                  className="text-left text-sm sm:text-lg font-black tabular-nums text-amber-300 transition hover:opacity-85 cursor-pointer"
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
                  aria-label="Сменить валюту"
                  className="flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-black text-amber-200/90 transition hover:bg-white/10 hover:text-amber-300 disabled:opacity-40 cursor-pointer"
                >
                  <span>{currency}</span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform ${
                      currencyMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>

              {currencyMenuOpen && (
                <div className="absolute bottom-[calc(100%+8px)] left-0 z-40 w-44 overflow-hidden rounded-xl border border-amber-400/30 bg-[#0b1326]/95 p-1 shadow-2xl backdrop-blur-xl">
                  {CURRENCY_LIST.map((item) => {
                    const selected = item.code === currency;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => {
                          setCurrency(item.code);
                          setCurrencyMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                          selected
                            ? "bg-amber-400/15 text-amber-300"
                            : "text-slate-200 hover:bg-white/5"
                        }`}
                      >
                        <span>
                          {item.code} ({item.symbol})
                        </span>
                        {selected && <Check className="h-3.5 w-3.5 text-amber-400" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* СТАВКА (BET) */}
            <div className="flex flex-col items-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">
                {freeSpinsActive && freeSpinsRemaining > 0 ? "FREE SPIN" : "СТАВКА"}
              </p>
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={isSpinning || freeSpinsActive || safeBetIndex === 0}
                  onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                  aria-label="Уменьшить ставку"
                  className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-amber-400/60 disabled:opacity-30 cursor-pointer"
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
                  aria-label="Увеличить ставку"
                  className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-amber-400/60 disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* ВЫИГРЫШ (WIN) */}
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

      {/* Big Open Book — Special Expanding Symbol Picker Overlay */}
      {bookPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 backdrop-blur-md overflow-y-auto">
          <div className="animate-bonus-pop flex w-full max-w-[640px] max-h-[96dvh] flex-col items-center text-center">
            <span className="rounded-full border border-amber-400/50 bg-amber-400/15 px-4 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-amber-300 shadow-lg">
              {bookPicker.spins} БЕСПЛАТНЫХ ВРАЩЕНИЙ
            </span>

            <h2 className="mt-2 bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-xl sm:text-3xl font-black uppercase tracking-[0.14em] text-transparent drop-shadow">
              СПЕЦИАЛЬНЫЙ СИМВОЛ
            </h2>

            {/* Bonus Picker Body: Open Book for Book of Gameru, Cosmic Panel for Cosmic Cubes */}
            {isCosmicGame ? (
              <div className="mt-4 flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-cyan-400/55 bg-gradient-to-b from-[#0b1b3a] via-[#131238] to-[#080d1e] p-6 shadow-[0_0_65px_rgba(34,211,238,0.3)]">
                <div
                  key={bookPicker.flipKey}
                  className={`flex flex-col items-center ${
                    bookPicker.isSelecting
                      ? "animate-page-flip"
                      : "scale-105 transition-transform duration-300"
                  }`}
                >
                  <div
                    className={`flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-2xl border-2 transition-all ${
                      bookPicker.isSelecting
                        ? "border-cyan-400/40 bg-black/35"
                        : "border-amber-300 bg-gradient-to-br from-cyan-400/30 via-sky-500/20 to-amber-400/30 shadow-[0_0_32px_rgba(34,211,238,0.7)]"
                    }`}
                  >
                    {bookPicker.displaySymbol.imageSrc ? (
                      <img
                        src={bookPicker.displaySymbol.imageSrc}
                        alt={bookPicker.displaySymbol.label}
                        className="h-20 w-20 sm:h-24 sm:w-24 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
                      />
                    ) : (
                      <span className="text-5xl sm:text-6xl">
                        {bookPicker.displaySymbol.icon}
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm font-black uppercase tracking-wider text-cyan-200">
                    {bookPicker.displaySymbol.label}
                  </p>
                </div>

                <div className="mt-4 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-2 text-[11px] text-cyan-100">
                  <strong>Липкие кубы (Sticky Wild):</strong> каждый выпавший во время
                  бонуса Космический куб фиксируется на своей ячейке до конца Free Spins и
                  работает как Wild!
                </div>
              </div>
            ) : (
              <div className="relative mt-3 w-full aspect-[16/9] overflow-hidden rounded-2xl border border-amber-400/35 bg-[#090714] shadow-[0_0_70px_rgba(251,191,36,0.3)]">
                <img
                  src="/images/open_book_bonus.png"
                  alt="Раскрытая книга бонуса"
                  className="h-full w-full object-contain"
                />

                {/* Content aligned over the two parchment pages */}
                <div className="absolute inset-0 grid grid-cols-2 items-center px-[13%] sm:px-[14%] py-[11%]">
                  {/* Left Page: Free Spins Count & Expanding Rule */}
                  <div className="flex flex-col items-center justify-center pr-[7%] sm:pr-[8%] text-center">
                    {scatterSymbol.imageSrc ? (
                      <img
                        src={scatterSymbol.imageSrc}
                        alt="Книга"
                        className="h-10 w-10 sm:h-16 sm:w-16 object-contain drop-shadow-[0_4px_10px_rgba(69,26,3,0.45)]"
                      />
                    ) : (
                      <span className="text-3xl sm:text-5xl">{scatterSymbol.icon}</span>
                    )}
                    <p className="mt-1 sm:mt-2 text-[10px] sm:text-sm font-black uppercase tracking-wider text-[#451a03]">
                      {bookPicker.spins} FREE SPINS
                    </p>
                    <p className="mt-0.5 sm:mt-1 text-[8px] sm:text-[11px] font-bold leading-snug text-[#5c2d0c]">
                      Расширяется на весь барабан и платит по 10 линиям
                    </p>
                  </div>

                  {/* Right Page: Rapidly Flipping / Locked Special Symbol */}
                  <div className="flex flex-col items-center justify-center pl-[7%] sm:pl-[8%] text-center">
                    <div
                      key={bookPicker.flipKey}
                      className={`flex flex-col items-center ${
                        bookPicker.isSelecting
                          ? "animate-page-flip"
                          : "scale-105 transition-transform duration-300"
                      }`}
                    >
                      <div
                        className={`flex h-16 w-16 sm:h-28 sm:w-28 items-center justify-center rounded-2xl transition-all ${
                          bookPicker.isSelecting
                            ? "bg-[#451a03]/10"
                            : "bg-amber-400/25 ring-2 ring-amber-500/80 shadow-[0_0_28px_rgba(245,158,11,0.75)]"
                        }`}
                      >
                        {bookPicker.displaySymbol.imageSrc ? (
                          <img
                            src={bookPicker.displaySymbol.imageSrc}
                            alt={bookPicker.displaySymbol.label}
                            className="h-14 w-14 sm:h-24 sm:w-24 object-contain drop-shadow-[0_6px_12px_rgba(69,26,3,0.55)]"
                          />
                        ) : (
                          <span className="text-4xl sm:text-6xl">
                            {bookPicker.displaySymbol.icon}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 sm:mt-2 text-[9px] sm:text-xs font-black uppercase tracking-wide text-[#451a03]">
                        {bookPicker.displaySymbol.label}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {bookPicker.isSelecting ? (
              <p className="mt-4 text-xs sm:text-sm font-extrabold uppercase tracking-[0.2em] text-amber-300 animate-pulse">
                Выбор специального символа...
              </p>
            ) : (
              <div className="mt-4 w-full max-w-md space-y-2.5">
                <p className="text-xs text-slate-200">
                  Выпадает на{" "}
                  <strong className="text-amber-300">
                    {getExpandingMinReels(bookPicker.chosenSymbol)}+ барабанах
                  </strong>{" "}
                  и расширяется на всю высоту столбца!
                </p>
                <button
                  type="button"
                  onClick={() =>
                    startFreeSpinsMode(bookPicker.spins, bookPicker.chosenSymbol)
                  }
                  className="glow-gold h-12 w-full rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-fuchsia-400 text-sm font-black uppercase tracking-[0.18em] text-slate-950 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
                >
                  НАЧАТЬ ({bookPicker.countdown})
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Granted FS Welcome Overlay in FRUIT BLAZE DELUXE ("50 FS qazandınız" + "КРУТИТЬ") */}
      {splashDone && isPromoFsSpinning && promoFs && !promoFsWelcomeDismissed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="animate-bonus-pop flex w-full max-w-sm max-h-[90dvh] overflow-y-auto flex-col items-center rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#1a1333] via-[#0e152c] to-[#080c1a] p-5 sm:p-7 text-center shadow-[0_0_70px_rgba(251,191,36,0.38)]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-400/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>FRUIT BLAZE DELUXE</span>
            </span>

            <h2 className="mt-4 text-2xl sm:text-3xl font-black tracking-tight text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.45)]">
              {promoFs.remainingSpins} FS qazandınız
            </h2>

            <p className="mt-2 text-xs sm:text-sm font-semibold text-slate-300">
              Нажмите «КРУТИТЬ», чтобы запустить{" "}
              <strong className="text-white">{promoFs.remainingSpins} бесплатных вращений</strong>.{" "}
              Средства с баланса не списываются.
            </p>

            <p className="mt-2 text-[11px] font-bold text-slate-400">
              Вейджер выигрыша: {promoFs.wagerMultiplier}x • Макс. после вейджера: ${promoFs.maxPostWagerUsd} (лимит ${promoFs.maxTotalWinUsd})
            </p>

            <button
              type="button"
              onClick={() => {
                setPromoFsWelcomeDismissed(true);
                setPromoFsAutoRunning(true);
                handleSpin();
              }}
              className="glow-gold mt-5 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 px-6 text-sm font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
            >
              КРУТИТЬ
            </button>
          </div>
        </div>
      )}

      {/* Bonus Buy Confirmation Modal (ДА / НЕТ) */}
      <BonusBuyConfirmModal
        open={buyConfirmOpen}
        gameTitle={game.title}
        scatterImageSrc={scatterSymbol?.imageSrc}
        scatterGlyph={scatterSymbol?.icon}
        betFormatted={`${bet.toLocaleString("ru-RU", {
          minimumFractionDigits: bet < 10 ? 2 : 0,
          maximumFractionDigits: 2,
        })} ${currencyInfo.symbol}`}
        costFormatted={`${buyBonusCost.toLocaleString("ru-RU", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} ${currencyInfo.symbol}`}
        fsLabel={`${
          isCosmicGame
            ? FREE_SPINS_CONFIG.cosmicAwardedSpins
            : FREE_SPINS_CONFIG.awardedSpins
        } бесплатных вращений (FS)`}
        onConfirm={() => {
          setBuyConfirmOpen(false);
          handleBuyBonus();
        }}
        onCancel={() => setBuyConfirmOpen(false)}
      />

      {/* Free Spins Final Win Summary Overlay */}
      {fsSummaryWin !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="animate-bonus-pop flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-amber-400/70 bg-gradient-to-b from-[#231442] via-[#13112b] to-[#080d1e] p-6 sm:p-8 text-center shadow-[0_0_75px_rgba(251,191,36,0.4)]">
            <Trophy className="h-14 w-14 text-amber-300 drop-shadow-[0_0_18px_rgba(251,191,36,0.7)] mb-2" />
            <span className="text-xs font-black uppercase tracking-[0.22em] text-fuchsia-300">
              БЕСПЛАТНЫЕ ВРАЩЕНИЯ ЗАВЕРШЕНЫ
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black uppercase tracking-wide text-white">
              ПОЗДРАВЛЯЕМ!
            </h2>
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-300">
              ИТОГОВЫЙ ВЫИГРЫШ
            </p>

            <div className="mt-4 rounded-2xl border border-amber-400/40 bg-black/40 px-6 py-4 w-full">
              <p className="text-3xl sm:text-4xl font-black tabular-nums text-emerald-400">
                +{fsSummaryWin.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                <span className="text-xl text-amber-300">{currencyInfo.symbol}</span>
              </p>
            </div>

            <p className="mt-3 text-xs text-slate-300">
              Выигрыш зачислен на ваш основной баланс.
            </p>

            <button
              type="button"
              onClick={() => {
                setFsSummaryWin(null);
                setFreeSpinsWin(0);
                freeSpinsStateRef.current.totalWin = 0;
                setFreeSpinsTotal(0);
                setFreeSpinsRemaining(0);
                setExpandingSymbol(null);
                setExpandedCols(new Set());
                setSpecialHitCells(new Set());
                setSpecialCharged(false);
                clearFreeSpinsState();
              }}
              className="glow-gold mt-5 h-12 w-full rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-sm font-black uppercase tracking-[0.16em] text-slate-950 transition hover:brightness-110 cursor-pointer"
            >
              ЗАБРАТЬ ВЫИГРЫШ
            </button>
          </div>
        </div>
      )}

      {/* Paytable Modal Overlay */}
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
                СИМВОЛЫ И ТАБЛИЦА ВЫПЛАТ ({game.title})
              </h2>
              <button
                type="button"
                onClick={() => setShowPaytable(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Cosmic Cubes 7 Free Spins Rule Banner */}
            {isCosmicGame && (
              <div className="rounded-xl border border-cyan-400/35 bg-gradient-to-r from-cyan-500/15 via-indigo-900/25 to-violet-500/15 p-3 text-xs text-slate-200 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-cyan-300">
                    Бонус Free Spins (3+ Космических куба):
                  </span>
                  <span>
                    <strong>{FREE_SPINS_CONFIG.cosmicAwardedSpins} бесплатных вращений</strong>
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">
                  Выбирается <strong>Специальный расширяющийся символ</strong>, а каждый
                  выпавший во время бонуса <strong>Космический куб</strong> становится{" "}
                  <strong>Sticky Wild</strong> и остаётся на своей позиции до конца раунда.
                </p>
              </div>
            )}

            {/* Free Spins & Expanding Symbol Rule Banner (Book of Gameru only) */}
            {isBookGame && (
              <div className="rounded-xl border border-fuchsia-400/30 bg-gradient-to-r from-fuchsia-500/15 via-purple-900/20 to-amber-500/15 p-3 text-xs text-slate-200 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-amber-300">
                    Бонус Free Spins (3 Книги):
                  </span>
                  <span>
                    3 Книги = <strong>{FREE_SPINS_CONFIG.awardedSpins} бесплатных вращений</strong>
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">
                  Перед началом Free Spins книга выбирает <strong>Специальный символ</strong>,
                  который расширяется на весь барабан (2+ барабана для старших, 3+ для
                  младших) и платит по всем 10 линиям.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {game.symbols.map((sym) => (
                <div
                  key={sym.id}
                  className="flex flex-col items-center p-2 text-center"
                >
                  {sym.imageSrc ? (
                    <img
                      src={sym.imageSrc}
                      alt={sym.label}
                      className="h-16 w-16 object-contain mb-2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)]"
                    />
                  ) : (
                    <span className="text-4xl mb-1.5">{sym.icon}</span>
                  )}
                  <span className="text-[11px] font-bold text-white line-clamp-1">
                    {sym.label}
                  </span>
                  <div className="mt-2 w-full space-y-0.5 text-[10px] text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-500">3x</span>
                      <span className="font-bold text-amber-300">{sym.multiplier3}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">4x</span>
                      <span className="font-bold text-amber-300">{sym.multiplier4}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">5x</span>
                      <span className="font-bold text-sky-300">{sym.multiplier5}x</span>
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
