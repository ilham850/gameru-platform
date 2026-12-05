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
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

const COLS = 5;
const ROWS = 3;

type AztecSymId =
  | "WILD"
  | "SCATTER"
  | "EMERALD"
  | "SUN"
  | "TOTEM"
  | "RELIC"
  | "A"
  | "K"
  | "Q"
  | "J";

interface AztecSymbolDef {
  id: AztecSymId;
  label: string;
  kind: "wild" | "scatter" | "regular";
  pay3: number;
  pay4: number;
  pay5: number;
  weight: number;
  cardBg: string;
  border: string;
}

const AZTEC_SYMBOLS: AztecSymbolDef[] = [
  {
    id: "WILD",
    label: "Золотая маска (WILD)",
    kind: "wild",
    pay3: 5,
    pay4: 15,
    pay5: 50,
    weight: 5,
    cardBg: "from-amber-500/35 via-yellow-600/25 to-emerald-900/60",
    border: "border-amber-300/80",
  },
  {
    id: "SCATTER",
    label: "Храм Солнца (SCATTER)",
    kind: "scatter",
    pay3: 3,
    pay4: 15,
    pay5: 60,
    weight: 4,
    cardBg: "from-emerald-400/35 via-teal-600/30 to-amber-500/30",
    border: "border-emerald-300/85",
  },
  {
    id: "EMERALD",
    label: "Изумруд Ацтеков",
    kind: "regular",
    pay3: 3,
    pay4: 10,
    pay5: 30,
    weight: 8,
    cardBg: "from-emerald-500/30 via-emerald-800/40 to-slate-950/75",
    border: "border-emerald-400/65",
  },
  {
    id: "SUN",
    label: "Солнце Инков",
    kind: "regular",
    pay3: 2.5,
    pay4: 7.5,
    pay5: 20,
    weight: 9,
    cardBg: "from-amber-500/30 via-orange-800/35 to-slate-950/75",
    border: "border-amber-400/65",
  },
  {
    id: "TOTEM",
    label: "Изумрудный Тотем",
    kind: "regular",
    pay3: 2,
    pay4: 5,
    pay5: 15,
    weight: 10,
    cardBg: "from-teal-500/30 via-emerald-900/45 to-slate-950/75",
    border: "border-teal-400/60",
  },
  {
    id: "RELIC",
    label: "Золотая Реликвия",
    kind: "regular",
    pay3: 1.5,
    pay4: 4,
    pay5: 10,
    weight: 11,
    cardBg: "from-yellow-500/25 via-amber-900/40 to-slate-950/75",
    border: "border-yellow-400/55",
  },
  {
    id: "A",
    label: "Руна A",
    kind: "regular",
    pay3: 0.8,
    pay4: 2,
    pay5: 6,
    weight: 14,
    cardBg: "from-emerald-900/50 to-slate-950/85",
    border: "border-emerald-500/35",
  },
  {
    id: "K",
    label: "Руна K",
    kind: "regular",
    pay3: 0.6,
    pay4: 1.6,
    pay5: 5,
    weight: 14,
    cardBg: "from-amber-950/50 to-slate-950/85",
    border: "border-amber-500/35",
  },
  {
    id: "Q",
    label: "Руна Q",
    kind: "regular",
    pay3: 0.5,
    pay4: 1.4,
    pay5: 4,
    weight: 15,
    cardBg: "from-teal-950/50 to-slate-950/85",
    border: "border-teal-500/35",
  },
  {
    id: "J",
    label: "Руна J",
    kind: "regular",
    pay3: 0.4,
    pay4: 1.2,
    pay5: 3,
    weight: 15,
    cardBg: "from-emerald-950/55 to-slate-950/85",
    border: "border-emerald-600/35",
  },
];

const SYM_BY_ID = new Map<AztecSymId, AztecSymbolDef>(
  AZTEC_SYMBOLS.map((s) => [s.id, s])
);
const REGULAR_IDS: AztecSymId[] = AZTEC_SYMBOLS.filter(
  (s) => s.kind === "regular"
).map((s) => s.id);

// 20 Classic 5x3 Paylines
const PAYLINES_20: [number, number, number, number, number][] = [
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
  [2, 1, 1, 1, 2],
  [1, 0, 1, 0, 1],
  [1, 2, 1, 2, 1],
  [0, 1, 0, 1, 0],
  [2, 1, 2, 1, 2],
  [1, 1, 0, 1, 1],
  [1, 1, 2, 1, 1],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 2, 0, 1],
];

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function playAztecTone(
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

function pickAztecSymbol(colHasScatter: boolean, inFreeSpins: boolean): AztecSymId {
  const pool = AZTEC_SYMBOLS.filter((s) => !(s.kind === "scatter" && colHasScatter));
  const total = pool.reduce(
    (acc, s) => acc + (inFreeSpins && s.kind === "wild" ? s.weight * 1.6 : s.weight),
    0
  );
  let r = Math.random() * total;
  for (const sym of pool) {
    const w = inFreeSpins && sym.kind === "wild" ? sym.weight * 1.6 : sym.weight;
    r -= w;
    if (r <= 0) return sym.id;
  }
  return "J";
}

function generateBoard(inFreeSpins: boolean): AztecSymId[][] {
  return Array.from({ length: COLS }, () => {
    let hasScatter = false;
    return Array.from({ length: ROWS }, () => {
      const id = pickAztecSymbol(hasScatter, inFreeSpins);
      if (id === "SCATTER") hasScatter = true;
      return id;
    });
  });
}

function generateSpinBuffer(): AztecSymId[][] {
  return Array.from({ length: COLS }, (_, c) =>
    Array.from({ length: ROWS }, (_, r) => {
      const idx = (c * 2 + r * 3 + Math.floor(Math.random() * REGULAR_IDS.length)) % REGULAR_IDS.length;
      return REGULAR_IDS[idx];
    })
  );
}

function evaluateAztecBoard(
  board: AztecSymId[][],
  bet: number,
  inFreeSpins: boolean
) {
  const winningCells = new Set<string>();
  let totalMult = 0;
  let winLinesCount = 0;

  for (const line of PAYLINES_20) {
    const syms = line.map((r, c) => board[c][r]);
    if (syms[0] === "SCATTER") continue;

    // Determine target non-wild symbol
    let target: AztecSymId = syms[0];
    if (target === "WILD") {
      const firstNonWild = syms.find((id) => id !== "WILD" && id !== "SCATTER");
      target = firstNonWild ?? "WILD";
    }

    let count = 0;
    for (let c = 0; c < COLS; c++) {
      if (syms[c] === target || syms[c] === "WILD") {
        count += 1;
      } else {
        break;
      }
    }

    if (count >= 3) {
      const def = SYM_BY_ID.get(target)!;
      const mult = count === 5 ? def.pay5 : count === 4 ? def.pay4 : def.pay3;
      totalMult += mult / 4; // Balanced 20-line scaling
      winLinesCount += 1;
      for (let c = 0; c < count; c++) {
        winningCells.add(`${c}-${line[c]}`);
      }
    }
  }

  // Count Scatters anywhere
  const scatterCells: string[] = [];
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      if (board[c][r] === "SCATTER") scatterCells.push(`${c}-${r}`);
    }
  }

  const scatterCount = scatterCells.length;
  const scatterDef = SYM_BY_ID.get("SCATTER")!;
  if (scatterCount >= 3) {
    const sMult =
      scatterCount >= 5
        ? scatterDef.pay5
        : scatterCount === 4
        ? scatterDef.pay4
        : scatterDef.pay3;
    totalMult += sMult;
    scatterCells.forEach((k) => winningCells.add(k));
  }

  const fsMultiplier = inFreeSpins ? 2 : 1;
  const totalWin = round2(bet * totalMult * fsMultiplier);

  return {
    totalWin,
    winLinesCount,
    scatterCount,
    winningCells,
  };
}

/** High-contrast custom SVG Aztec / Emerald symbol artwork (zero system emojis) */
const AztecSymbolArt = React.memo(function AztecSymbolArt({
  id,
  isWin,
}: {
  id: AztecSymId;
  isWin?: boolean;
}) {
  const def = SYM_BY_ID.get(id)!;

  return (
    <div
      className={`relative flex h-[90%] w-[90%] flex-col items-center justify-center rounded-xl border bg-gradient-to-b p-1 transition-all duration-200 select-none ${
        def.cardBg
      } ${def.border} ${
        isWin
          ? "scale-[1.07] ring-2 ring-amber-300 shadow-[0_0_24px_rgba(16,185,129,0.9),0_0_16px_rgba(245,158,11,0.9)]"
          : "shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_4px_10px_rgba(0,0,0,0.6)]"
      }`}
    >
      {id === "WILD" && (
        <>
          <svg viewBox="0 0 64 64" className="h-[72%] w-[72%] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
            <polygon points="32,4 54,18 50,50 32,60 14,50 10,18" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.5" />
            <polygon points="32,10 47,21 44,46 32,54 20,46 17,21" fill="#92400E" />
            <polygon points="22,26 29,28 24,33" fill="#10B981" />
            <polygon points="42,26 35,28 40,33" fill="#10B981" />
            <polygon points="32,29 36,40 28,40" fill="#FDE047" />
            <rect x="23" y="44" width="18" height="4" rx="1.5" fill="#10B981" />
            <circle cx="32" cy="17" r="4" fill="#34D399" stroke="#FEF08A" strokeWidth="1.5" />
          </svg>
          <span className="mt-0.5 rounded bg-gradient-to-r from-amber-300 to-yellow-500 px-1.5 py-[1px] text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-slate-950 leading-none">
            WILD
          </span>
        </>
      )}

      {id === "SCATTER" && (
        <>
          <svg viewBox="0 0 64 64" className="h-[72%] w-[72%] drop-shadow-[0_2px_8px_rgba(16,185,129,0.85)]">
            <polygon points="32,6 58,54 6,54" fill="#059669" stroke="#6EE7B7" strokeWidth="2.2" />
            <polygon points="32,16 49,50 15,50" fill="#065F46" />
            <rect x="26" y="38" width="12" height="16" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.5" />
            <polygon points="32,18 39,28 32,36 25,28" fill="#34D399" stroke="#FEF08A" strokeWidth="1.5" />
          </svg>
          <span className="mt-0.5 rounded bg-gradient-to-r from-emerald-400 to-amber-300 px-1.5 py-[1px] text-[7px] sm:text-[8px] font-black uppercase tracking-wider text-slate-950 leading-none">
            SCATTER
          </span>
        </>
      )}

      {id === "EMERALD" && (
        <svg viewBox="0 0 64 64" className="h-[78%] w-[78%] drop-shadow-[0_0_12px_rgba(16,185,129,0.9)]">
          <polygon points="20,8 44,8 56,22 56,42 44,56 20,56 8,42 8,22" fill="#10B981" stroke="#A7F3D0" strokeWidth="2.5" />
          <polygon points="23,15 41,15 49,25 49,39 41,49 23,49 15,39 15,25" fill="#059669" stroke="#6EE7B7" strokeWidth="1.5" />
          <polygon points="26,20 38,20 42,27 32,44 22,27" fill="#34D399" opacity="0.85" />
          <polygon points="22,12 30,12 24,22" fill="#FFFFFF" opacity="0.55" />
        </svg>
      )}

      {id === "SUN" && (
        <svg viewBox="0 0 64 64" className="h-[78%] w-[78%] drop-shadow-[0_0_10px_rgba(245,158,11,0.85)]">
          <circle cx="32" cy="32" r="18" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <polygon
              key={deg}
              points="32,4 36,13 28,13"
              fill="#FBBF24"
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
          <circle cx="32" cy="32" r="10" fill="#059669" stroke="#FEF08A" strokeWidth="2" />
          <circle cx="32" cy="32" r="4" fill="#FDE047" />
        </svg>
      )}

      {id === "TOTEM" && (
        <svg viewBox="0 0 64 64" className="h-[78%] w-[78%] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
          <rect x="16" y="8" width="32" height="48" rx="6" fill="#047857" stroke="#6EE7B7" strokeWidth="2.2" />
          <rect x="21" y="14" width="22" height="10" rx="2" fill="#F59E0B" />
          <circle cx="26" cy="19" r="2.5" fill="#064E3B" />
          <circle cx="38" cy="19" r="2.5" fill="#064E3B" />
          <polygon points="32,27 40,36 24,36" fill="#34D399" />
          <rect x="22" y="41" width="20" height="7" rx="2" fill="#FBBF24" />
        </svg>
      )}

      {id === "RELIC" && (
        <svg viewBox="0 0 64 64" className="h-[78%] w-[78%] drop-shadow-[0_2px_8px_rgba(245,158,11,0.7)]">
          <path d="M16 12 H48 L43 34 C41 42 36 45 32 45 C28 45 23 42 21 34 Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.2" />
          <rect x="28" y="45" width="8" height="8" fill="#D97706" />
          <rect x="20" y="52" width="24" height="5" rx="2" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1.5" />
          <polygon points="32,19 37,27 32,35 27,27" fill="#10B981" stroke="#A7F3D0" strokeWidth="1.5" />
        </svg>
      )}

      {(id === "A" || id === "K" || id === "Q" || id === "J") && (
        <span
          className={`font-black tracking-tight drop-shadow-[0_3px_6px_rgba(0,0,0,0.95)] ${
            id === "A"
              ? "text-emerald-300"
              : id === "K"
              ? "text-amber-300"
              : id === "Q"
              ? "text-teal-300"
              : "text-yellow-200"
          } text-2xl sm:text-4xl leading-none`}
        >
          {id}
        </span>
      )}
    </div>
  );
});

export default function AztecEmeraldSlot({ game }: { game: GameItem }) {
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

  const [grid, setGrid] = useState<AztecSymId[][]>(() => generateBoard(false));
  const [spinBuffer, setSpinBuffer] = useState<AztecSymId[][]>(() =>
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
  const [autoSpin, setAutoSpin] = useState(false);
  const [turboMode, setTurboMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [statusBanner, setStatusBanner] = useState("");
  const [showRules, setShowRules] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);

  // Free Spins state (10 FS with ×2 multiplier)
  const [fsActive, setFsActive] = useState(false);
  const [fsRemaining, setFsRemaining] = useState(0);
  const [fsTotalWin, setFsTotalWin] = useState(0);
  const [fsSummaryWin, setFsSummaryWin] = useState<number | null>(null);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currencyRef = useRef<HTMLDivElement | null>(null);

  const betSteps = currencyInfo.betSteps;
  const safeBetIndex = Math.min(betIndex, betSteps.length - 1);
  const bet = betSteps[safeBetIndex];

  const quickPresets = useMemo(
    () => [0, 2, 4, betSteps.length - 1].filter((idx, pos, arr) => idx < betSteps.length && arr.indexOf(idx) === pos),
    [betSteps.length]
  );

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
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, []);

  const handleSpin = useCallback(() => {
    if (isSpinning || fsSummaryWin !== null) return;

    const inFs = fsActive && fsRemaining > 0;
    let nextFsLeft = fsRemaining;

    if (!inFs) {
      if (balance < bet) {
        setAutoSpin(false);
        setStatusBanner("Недостаточно средств на балансе");
        setDepositModalOpen(true);
        return;
      }
      if (!deductBalance(bet, "bet")) return;
    } else {
      nextFsLeft = Math.max(0, fsRemaining - 1);
      setFsRemaining(nextFsLeft);
    }

    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    setIsSpinning(true);
    setWinningCells(new Set());
    setLastWin(0);
    setStatusBanner("");
    setSpinBuffer(generateSpinBuffer());
    setSpinningCols([true, true, true, true, true]);
    setBouncingCols([false, false, false, false, false]);

    if (soundEnabled) playAztecTone(240, 0.08, "triangle", 0.045);

    const nextBoard = generateBoard(inFs);
    const baseDelay = turboMode ? 120 : 250;
    const stagger = turboMode ? 55 : 135;

    for (let c = 0; c < COLS; c++) {
      const tCol = setTimeout(() => {
        setGrid((prev) => {
          const copy = [...prev];
          copy[c] = nextBoard[c];
          return copy;
        });
        setSpinningCols((prev) => {
          const copy = [...prev];
          copy[c] = false;
          return copy;
        });
        setBouncingCols((prev) => {
          const copy = [...prev];
          copy[c] = true;
          return copy;
        });

        const tClr = setTimeout(() => {
          setBouncingCols((prev) => {
            const copy = [...prev];
            copy[c] = false;
            return copy;
          });
        }, 220);
        timersRef.current.push(tClr);

        if (soundEnabled) {
          const hasScat = nextBoard[c].includes("SCATTER");
          playAztecTone(hasScat ? 620 + c * 40 : 210 + c * 22, hasScat ? 0.12 : 0.05, "triangle", 0.045);
        }

        if (c === COLS - 1) {
          const evalRes = evaluateAztecBoard(nextBoard, bet, inFs);
          setWinningCells(evalRes.winningCells);
          setLastWin(evalRes.totalWin);
          setIsSpinning(false);

          if (evalRes.totalWin > 0) {
            addBalance(evalRes.totalWin);
            if (soundEnabled) {
              playAztecTone(660, 0.14, "triangle", 0.07);
              setTimeout(() => playAztecTone(880, 0.2, "sine", 0.075), 110);
            }
            setStatusBanner(
              inFs
                ? `FREE SPINS ×2 • +${formatMoney(evalRes.totalWin)}`
                : `ВЫИГРЫШ (${evalRes.winLinesCount} лин.) • +${formatMoney(evalRes.totalWin)}`
            );
          }

          recordSpinStats(evalRes.totalWin, game.title, game.slug);

          if (inFs) {
            const updatedFsTotal = round2(fsTotalWin + evalRes.totalWin);
            setFsTotalWin(updatedFsTotal);

            if (evalRes.scatterCount >= 3) {
              nextFsLeft += 5;
              setFsRemaining(nextFsLeft);
              setStatusBanner("+5 БЕСПЛАТНЫХ ВРАЩЕНИЙ!");
            }

            if (nextFsLeft <= 0) {
              setFsActive(false);
              setFsSummaryWin(updatedFsTotal);
            }
          } else if (evalRes.scatterCount >= 3) {
            setAutoSpin(false);
            setFsActive(true);
            setFsRemaining(10);
            setFsTotalWin(0);
            setStatusBanner("3+ SCATTER • 10 БЕСПЛАТНЫХ ВРАЩЕНИЙ (×2)!");
            if (soundEnabled) playAztecTone(987.77, 0.28, "triangle", 0.08);
          }
        }
      }, baseDelay + c * stagger);
      timersRef.current.push(tCol);
    }
  }, [
    isSpinning,
    fsSummaryWin,
    fsActive,
    fsRemaining,
    fsTotalWin,
    balance,
    bet,
    deductBalance,
    setDepositModalOpen,
    soundEnabled,
    turboMode,
    addBalance,
    formatMoney,
    recordSpinStats,
    game.title,
    game.slug,
  ]);

  // Auto-spin & Free Spins progression
  useEffect(() => {
    const shouldRun =
      (autoSpin || (fsActive && fsRemaining > 0)) &&
      !isSpinning &&
      fsSummaryWin === null;
    if (!shouldRun) return;

    autoTimerRef.current = setTimeout(
      () => handleSpin(),
      turboMode ? 480 : 950
    );
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, [autoSpin, fsActive, fsRemaining, isSpinning, fsSummaryWin, turboMode, handleSpin]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && !showRules && fsSummaryWin === null && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSpin, showRules, fsSummaryWin]);

  return (
    <div className="relative flex h-dvh max-h-dvh w-full flex-col justify-between overflow-hidden bg-[#04140e] text-slate-100 select-none">
      {/* Ancient Aztec Emerald & Gold Atmospheric Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background: fsActive
            ? "radial-gradient(circle at 50% 18%, rgba(16,185,129,0.42) 0%, rgba(245,158,11,0.22) 42%, #03120c 82%)"
            : "radial-gradient(circle at 50% 15%, rgba(16,185,129,0.32) 0%, rgba(5,150,105,0.22) 38%, #04130d 78%, #020a07 100%)",
        }}
      />

      {/* Top Bar */}
      <header className="relative z-20 shrink-0 flex items-center justify-between gap-2 border-b border-emerald-400/25 bg-[#04160f]/85 px-2.5 py-2 sm:px-5 backdrop-blur-md">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-[#07261a] px-2.5 sm:px-3 text-xs font-black text-emerald-200 transition hover:border-amber-300 hover:text-amber-300"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Каталог</span>
          </Link>
          <h1 className="truncate text-sm sm:text-lg font-black uppercase tracking-[0.12em] bg-gradient-to-r from-emerald-300 via-amber-300 to-emerald-200 bg-clip-text text-transparent">
            AZTEC EMERALD
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label="Звук"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/40 bg-[#07261a] text-emerald-200 cursor-pointer"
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
            <span className="hidden sm:inline">Выплаты и правила</span>
          </button>
        </div>
      </header>

      {/* Center Stage: Free Spins HUD + 5x3 Aztec Emerald Reel Cabinet */}
      <main className="relative z-10 flex flex-1 min-h-0 w-full flex-col items-center justify-center gap-1.5 px-2.5 py-1.5 overflow-hidden">
        {/* Free Spins / Win Status Banner */}
        <div className="flex h-7 shrink-0 items-center justify-center">
          {fsActive ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/80 bg-[#042417]/95 px-3.5 py-1 text-xs font-black text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.45)]">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>
                FREE SPINS (×2): {fsRemaining} • БАНК: {formatMoney(fsTotalWin)}
              </span>
            </div>
          ) : statusBanner ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-[#072419]/95 px-3.5 py-1 text-xs font-black text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.4)]">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              <span>{statusBanner}</span>
            </div>
          ) : null}
        </div>

        {/* Responsive 5x3 Emerald-Gold Frame */}
        <div
          className="relative flex flex-1 min-h-0 w-full max-w-[760px] items-center justify-center"
          style={{ containerType: "size" }}
        >
          <div
            className="relative overflow-hidden rounded-2xl sm:rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#062418]/95 via-[#041810]/95 to-[#03100b]/95 p-1.5 sm:p-2.5 shadow-[0_24px_70px_rgba(0,0,0,0.85),inset_0_0_36px_rgba(16,185,129,0.2)]"
            style={{
              width: "min(100cqw, calc(100cqh * 5 / 3.2))",
              height: "min(100cqh, calc(100cqw * 3.2 / 5))",
            }}
          >
            <div className="grid h-full w-full grid-cols-5 gap-1 sm:gap-2 overflow-hidden">
              {grid.map((column, colIdx) => {
                const isColSpinning = spinningCols[colIdx];
                const isColBouncing = bouncingCols[colIdx];
                const bufferSyms = spinBuffer[colIdx] ?? REGULAR_IDS.slice(0, ROWS);
                const stripSyms = [...bufferSyms, ...bufferSyms];

                return (
                  <div
                    key={`az-col-${colIdx}`}
                    className="relative h-full w-full overflow-hidden rounded-xl border border-emerald-400/20 bg-black/35"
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
                            key={`az-strip-${colIdx}-${sIdx}`}
                            className="flex h-full w-full items-center justify-center"
                          >
                            <AztecSymbolArt id={symId} />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        className={`grid h-full w-full grid-rows-3 ${
                          isColBouncing ? "animate-reel-stop-bounce" : ""
                        }`}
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
                              <AztecSymbolArt id={symId} isWin={isWin} />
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

      {/* Bottom Control Panel (Unified Wild West Wonders Style + Quick Bet Presets) */}
      <footer className="relative z-20 shrink-0 border-t border-emerald-400/25 bg-[#04140e]/95 px-2.5 py-2 sm:px-5 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[820px] space-y-1.5">
          {/* Quick Bet Preset Pills */}
          <div className="flex items-center justify-center gap-1.5">
            {quickPresets.map((idx) => (
              <button
                key={`qbet-${idx}`}
                type="button"
                disabled={isSpinning || fsActive}
                onClick={() => setBetIndex(idx)}
                className={`rounded-lg border px-2.5 py-0.5 text-[10px] sm:text-xs font-black tabular-nums transition cursor-pointer disabled:opacity-40 ${
                  safeBetIndex === idx
                    ? "border-amber-300 bg-amber-400 text-slate-950"
                    : "border-emerald-400/35 bg-[#07261a] text-emerald-200 hover:border-amber-300"
                }`}
              >
                {betSteps[idx].toLocaleString("ru-RU", {
                  minimumFractionDigits: betSteps[idx] < 1 ? 2 : 0,
                  maximumFractionDigits: 2,
                })}{" "}
                {currencyInfo.symbol}
              </button>
            ))}
          </div>

          {/* AUTO | Large SPIN | TURBO */}
          <div className="flex items-center justify-center gap-5 sm:gap-8">
            <button
              type="button"
              disabled={fsActive}
              onClick={() => setAutoSpin((v) => !v)}
              aria-label="Автоигра"
              className={`relative flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer disabled:opacity-40 ${
                autoSpin
                  ? "scale-105 drop-shadow-[0_0_20px_rgba(244,63,94,0.85)]"
                  : "opacity-90 hover:scale-105"
              }`}
            >
              <img
                src="/buttons/btn_auto.png"
                alt="AUTO"
                className="h-full w-full object-contain pointer-events-none select-none"
              />
              {autoSpin && (
                <span className="absolute -bottom-1.5 rounded-full border border-rose-300/70 bg-rose-600 px-1.5 py-0.5 text-[8px] font-black uppercase text-white shadow">
                  STOP
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={isSpinning || fsSummaryWin !== null}
              onClick={handleSpin}
              aria-label="SPIN"
              className={`relative flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-[0.95] disabled:opacity-65 cursor-pointer ${
                fsActive
                  ? "drop-shadow-[0_0_28px_rgba(16,185,129,0.85)]"
                  : "drop-shadow-[0_0_24px_rgba(245,158,11,0.6)] hover:scale-[1.04]"
              }`}
            >
              <img
                src="/buttons/btn_spin.png"
                alt="SPIN"
                className={`h-full w-full object-contain pointer-events-none select-none ${
                  isSpinning ? "scale-95 brightness-110" : ""
                }`}
              />
              {fsActive && fsRemaining > 0 && (
                <span className="absolute -bottom-1.5 rounded-full border border-emerald-200 bg-gradient-to-r from-emerald-400 to-amber-400 px-2 py-0.5 text-[9px] font-black uppercase text-slate-950 shadow-lg">
                  FS {fsRemaining}
                </span>
              )}
            </button>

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
          </div>

          {/* Info Row: БАЛАНС | СТАВКА (-/+) | ВЫИГРЫШ */}
          <div className="grid grid-cols-3 items-end gap-2 px-1">
            <div ref={currencyRef} className="relative flex flex-col items-start">
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-200/70">
                БАЛАНС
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
                  disabled={isSpinning || fsActive}
                  onClick={() => setCurrencyMenuOpen((v) => !v)}
                  className="flex items-center rounded px-1 py-0.5 text-[10px] font-black text-emerald-300 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <span>{currency}</span>
                  <ChevronDown className="h-3 w-3" />
                </button>
              </div>
              {currencyMenuOpen && (
                <div className="absolute bottom-[calc(100%+8px)] left-0 z-50 w-40 overflow-hidden rounded-xl border border-emerald-400/40 bg-[#051a12]/98 p-1 shadow-2xl">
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
                {fsActive ? "FREE SPIN" : "СТАВКА"}
              </span>
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  disabled={isSpinning || fsActive || safeBetIndex <= 0}
                  onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                  aria-label="Уменьшить ставку"
                  className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-emerald-400/45 bg-[#07261a] text-emerald-200 disabled:opacity-35 cursor-pointer"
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
                  disabled={isSpinning || fsActive || safeBetIndex >= betSteps.length - 1}
                  onClick={() => setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))}
                  aria-label="Увеличить ставку"
                  className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-emerald-400/45 bg-[#07261a] text-emerald-200 disabled:opacity-35 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-200/70">
                ВЫИГРЫШ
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

      {/* Free Spins Summary Modal */}
      {fsSummaryWin !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
          <div className="animate-bonus-pop flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-emerald-400/75 bg-gradient-to-b from-[#063322] to-[#03120c] p-6 text-center shadow-[0_0_70px_rgba(16,185,129,0.45)]">
            <Trophy className="h-14 w-14 text-amber-300 mb-2" />
            <h2 className="text-xl sm:text-2xl font-black uppercase text-emerald-200">
              БЕСПЛАТНЫЕ ВРАЩЕНИЯ ЗАВЕРШЕНЫ
            </h2>
            <p className="mt-3 text-3xl font-black tabular-nums text-amber-300">
              +{formatMoney(fsSummaryWin)}
            </p>
            <button
              type="button"
              onClick={() => setFsSummaryWin(null)}
              className="mt-5 h-11 w-full rounded-2xl bg-gradient-to-r from-emerald-400 to-amber-400 text-xs font-black uppercase tracking-widest text-slate-950 cursor-pointer hover:brightness-110"
            >
              ЗАБРАТЬ ВЫИГРЫШ
            </button>
          </div>
        </div>
      )}

      {/* Paytable & Rules Modal («Выплаты и правила») */}
      {showRules && (
        <div
          onClick={() => setShowRules(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[86dvh] overflow-y-auto rounded-2xl border border-emerald-400/45 bg-[#051a12] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-emerald-400/20 pb-3">
              <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-amber-300">
                ВЫПЛАТЫ И ПРАВИЛА — AZTEC EMERALD (5×3 • 20 ЛИНИЙ)
              </h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="rounded-lg p-1 text-emerald-200/70 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs text-emerald-100/90">
              <div className="rounded-xl border border-amber-400/35 bg-white/5 p-3 space-y-1">
                <p className="font-black text-amber-300">Золотая маска (WILD)</p>
                <p className="text-[11px] text-slate-300">
                  Заменяет любые базовые символы на 20 линиях выплат и приносит до <strong>50x</strong> за 5 символов.
                </p>
              </div>
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3 space-y-1">
                <p className="font-black text-emerald-300">Храм Солнца (SCATTER) — Free Spins ×2</p>
                <p className="text-[11px] text-slate-300">
                  3 и более SCATTER в любом месте запускают <strong>10 бесплатных вращений</strong> с множителем <strong>×2</strong> на все выигрыши (повторные 3+ SCATTER дают +5 FS).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {AZTEC_SYMBOLS.map((sym) => (
                <div
                  key={sym.id}
                  className="flex flex-col items-center rounded-xl border border-emerald-400/20 bg-black/35 p-2 text-center"
                >
                  <div className="h-14 w-14 flex items-center justify-center mb-1">
                    <AztecSymbolArt id={sym.id} />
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
