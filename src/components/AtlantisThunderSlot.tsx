"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Info, Minus, Plus, Volume2, VolumeX, X, Zap, Sparkles } from "lucide-react";
import { type GameItem } from "@/data/games";
import { useCasino } from "@/context/CasinoContext";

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
  OCTOPUS: { id: "OCTOPUS", name: "Воин Атлантиды", pay3: 8, pay4: 18, pay5: 36, pay6: 80 },
  SHARK: { id: "SHARK", name: "Трезубец", pay3: 6, pay4: 14, pay5: 28, pay6: 60 },
  RAY: { id: "RAY", name: "Морской дракон", pay3: 5, pay4: 12, pay5: 24, pay6: 50 },
  AMPHORA: { id: "AMPHORA", name: "Корона Атлантиды", pay3: 4, pay4: 10, pay5: 20, pay6: 40 },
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

const ATLANTIS_SYMBOL_IMAGES: Record<ATSymbolId, string> = {
  WILD: "/symbols/atlantis-thunder/wild.png",
  WILD2X: "/symbols/atlantis-thunder/wild_2x.png",
  WILD3X: "/symbols/atlantis-thunder/wild_3x.png",
  BONUS: "/symbols/atlantis-thunder/bonus.png",
  POSEIDON: "/symbols/atlantis-thunder/poseidon.png",
  OCTOPUS: "/symbols/atlantis-thunder/archer.png",
  SHARK: "/symbols/atlantis-thunder/trident.png",
  RAY: "/symbols/atlantis-thunder/seadragon.png",
  AMPHORA: "/symbols/atlantis-thunder/crown.png",
  A: "/symbols/atlantis-thunder/a.png",
  K: "/symbols/atlantis-thunder/k.png",
  Q: "/symbols/atlantis-thunder/q.png",
  J: "/symbols/atlantis-thunder/j.png",
  "10": "/symbols/atlantis-thunder/10.png",
  "9": "/symbols/atlantis-thunder/9.png",
};

/** Custom Atlantis Thunder Royal Gold PNG Symbol Graphic (Zero Emojis) */
const AtlantisSymbolGraphic = React.memo(function AtlantisSymbolGraphic({
  id,
  isWin,
}: {
  id: ATSymbolId;
  isWin: boolean;
}) {
  const glow = isWin
    ? "scale-105 drop-shadow-[0_0_18px_rgba(251,191,36,0.95)] ring-2 ring-amber-300/80"
    : "drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]";

  return (
    <img
      src={ATLANTIS_SYMBOL_IMAGES[id]}
      alt={AT_PAYTABLE[id].name}
      decoding="async"
      draggable={false}
      className={`h-full w-full rounded-lg object-contain pointer-events-none select-none transition-transform duration-200 ${glow}`}
    />
  );
});

export default function AtlantisThunderSlot({ game }: { game: GameItem }) {
  const {
    balance,
    currency,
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

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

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
    <div className="relative flex h-dvh max-h-dvh w-full flex-col items-center justify-between md:justify-center overflow-hidden text-slate-100 select-none">
      {/* Crisp Full-Viewport Underwater Atlantis Background (zero blurred/empty bands) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-dvh w-full bg-cover bg-center bg-no-repeat brightness-90 md:brightness-75"
        style={{ backgroundImage: "url('/backgrounds/atlantis-thunder-scene.webp')" }}
      />
      <div className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#03132b]/65 via-transparent to-[#020c1f]/85 md:hidden" />

      {/* ================= MOBILE FULL-SCREEN PORTRAIT LAYOUT (< 768px) ================= */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between gap-2 px-2.5 pt-2.5 pb-3 md:hidden">
        {/* Clean Single Top Bar (no duplicate headers) */}
        <div className="shrink-0 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/50 bg-[#041833]/85 px-3 py-1.5 text-xs font-black text-amber-200 shadow-lg"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Каталог</span>
          </Link>

          <span className="truncate text-sm font-black uppercase tracking-wider text-amber-300 drop-shadow">
            ATLANTIS THUNDER
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              aria-label="Звук"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-cyan-300/45 bg-[#041833]/85 text-amber-200 cursor-pointer"
            >
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-rose-400" />}
            </button>
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              aria-label="Правила игры"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-cyan-300/45 bg-[#041833]/85 text-amber-200 cursor-pointer"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Status / Free Spins Pill */}
        {(fsActive || bannerMsg) && (
          <div className="shrink-0 flex flex-col items-center gap-1">
            {fsActive && (
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/75 bg-[#041a38]/95 px-3 py-1 text-[11px] font-black text-cyan-200 shadow-lg">
                <span className="text-amber-300">FS: {fsRemaining}</span>
                <span>•</span>
                <span className="text-emerald-300">{formatMoney(fsTotalWin)}</span>
              </div>
            )}
            {bannerMsg && (
              <div className="max-w-full truncate rounded-full border border-amber-400/70 bg-[#051833]/95 px-3 py-1 text-[11px] font-black text-amber-200 shadow-lg">
                {bannerMsg}
              </div>
            )}
          </div>
        )}

        {/* Full-Width 6-Reel 3x4x5x5x4x3 Grid */}
        <div className="flex flex-1 min-h-0 w-full items-center justify-center">
          <div className="relative aspect-[6/4.85] max-h-full w-full overflow-hidden rounded-2xl border-2 border-amber-400/75 bg-gradient-to-b from-[#06224a]/92 via-[#041736]/92 to-[#030f24]/95 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.85),inset_0_0_28px_rgba(6,182,212,0.22)]">
            <div className="grid h-full w-full grid-cols-6 items-center gap-1">
              {COL_HEIGHTS.map((heightCount, colIdx) => {
                const isColSpinning = spinningCols[colIdx];
                const isColBouncing = bouncingCols[colIdx];
                return (
                  <div
                    key={`mob-at-${colIdx}`}
                    className={`flex h-full flex-col justify-center gap-0.5 overflow-hidden rounded-lg bg-black/25 px-0.5 ${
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
                          style={{ height: `${100 / 5}%` }}
                          className="flex w-full items-center justify-center p-0.5"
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
        </div>

        {/* Unified Wild West Wonders Style Mobile Bottom Control Deck */}
        <div className="shrink-0 space-y-2 pb-0.5 pt-1">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {/* КУПИТЬ БОНУС (HYPER BONUS) with Atlantis BONUS/SCATTER PNG */}
            <button
              type="button"
              disabled={!canOpenHyper}
              onClick={() => setHyperBonusOpen(true)}
              className="group flex items-center gap-2 rounded-2xl border border-amber-400/55 bg-gradient-to-r from-[#071f42]/95 via-[#091836]/95 to-[#261808]/95 px-2.5 py-1.5 text-left shadow-[0_0_20px_rgba(251,191,36,0.22)] transition hover:border-amber-300 active:scale-[0.97] disabled:opacity-45 cursor-pointer"
            >
              <img
                src="/symbols/atlantis-thunder/bonus.png"
                alt="SCATTER"
                className="h-9 w-9 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(251,191,36,0.65)]"
              />
              <div className="leading-tight">
                <p className="text-[9px] font-black uppercase tracking-wider text-amber-300">
                  КУПИТЬ БОНУС
                </p>
                <p className="text-xs font-black tabular-nums text-white">
                  от {formatMoney(minHyperCost)}
                </p>
                <p className="text-[8px] font-bold uppercase text-amber-200/75">
                  HYPER BONUS
                </p>
              </div>
            </button>

            <div className="flex items-center justify-center gap-5">
              <button
                type="button"
                disabled={fsActive}
                onClick={() => setAutoSpin((v) => !v)}
                aria-label="Автоигра"
                className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer disabled:opacity-40 ${
                  autoSpin
                    ? "scale-105 drop-shadow-[0_0_20px_rgba(244,63,94,0.85)]"
                    : "opacity-90"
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
                disabled={isSpinning}
                onClick={() => runSpin()}
                aria-label="SPIN"
                className={`relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-[0.95] disabled:opacity-65 cursor-pointer ${
                  fsActive
                    ? "drop-shadow-[0_0_26px_rgba(56,189,248,0.8)]"
                    : "drop-shadow-[0_0_24px_rgba(251,191,36,0.55)]"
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
                  <span className="absolute -bottom-1.5 rounded-full border border-sky-200/80 bg-gradient-to-r from-sky-500 to-amber-500 px-2 py-0.5 text-[9px] font-black uppercase text-slate-950 shadow-lg">
                    FS {fsRemaining}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setTurbo((v) => !v)}
                aria-label="Турбо-режим"
                className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-all duration-200 cursor-pointer ${
                  turbo
                    ? "scale-105 drop-shadow-[0_0_20px_rgba(56,189,248,0.85)]"
                    : "opacity-90"
                }`}
              >
                <img
                  src="/buttons/btn_turbo.png"
                  alt="TURBO"
                  className="h-full w-full object-contain pointer-events-none select-none"
                />
                {turbo && (
                  <span className="absolute -bottom-1.5 rounded-full border border-sky-200/70 bg-sky-500 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-slate-950 shadow">
                    ON
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 items-end gap-2 px-1">
            <div className="flex flex-col items-start">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
                БАЛАНС
              </p>
              <button
                type="button"
                onClick={() => setDepositModalOpen(true)}
                className="text-left text-sm font-black tabular-nums text-amber-300 cursor-pointer"
              >
                {formatMoney(balance)}
              </button>
            </div>

            <div className="flex flex-col items-center">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-300">
                {fsActive ? "FREE SPIN" : "СТАВКА"}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isSpinning || fsActive || betIndex <= 0}
                  onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                  aria-label="Уменьшить ставку"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white disabled:opacity-30 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[68px] text-center text-sm font-black tabular-nums text-white">
                  {formatMoney(currentBet)}
                </span>
                <button
                  type="button"
                  disabled={isSpinning || fsActive || betIndex >= betSteps.length - 1}
                  onClick={() => setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))}
                  aria-label="Увеличить ставку"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
                ВЫИГРЫШ
              </p>
              <p
                className={`text-sm font-black tabular-nums ${
                  lastWin > 0 ? "text-emerald-400" : "text-slate-200"
                }`}
              >
                {formatMoney(lastWin)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP UNIFIED CABINET (>= 768px) ================= */}
      <div className="relative z-10 hidden md:block aspect-[1024/1012] w-full max-w-[min(100vw,calc(100dvh*1024/1012))] overflow-hidden">
        {/* Clean Atlantis Underwater Frame & Integrated Bottom Panel */}
        <img
          src="/backgrounds/atlantis-thunder-scene.webp"
          alt="ATLANTIS THUNDER"
          decoding="async"
          draggable={false}
          className="h-full w-full object-contain pointer-events-none select-none"
        />

        {/* Top-Left Working Navigation Hotspot: "← Каталог" */}
        <Link
          href="/"
          aria-label="Вернуться в каталог"
          title="Каталог"
          style={{ left: "1.4%", top: "1.0%", width: "12.5%", height: "4.8%" }}
          className="absolute z-30 rounded-xl transition hover:bg-amber-300/15 active:scale-95"
        />

        {/* 6-Reel 3×4×5×5×4×3 Grid aligned strictly inside the 6 golden columns */}
        <div
          className="absolute z-10 overflow-hidden"
          style={{
            left: "7.3%",
            top: "24.8%",
            width: "85.4%",
            height: "46.4%",
          }}
        >
          <div className="grid h-full w-full grid-cols-6 items-center gap-[1.8%]">
            {COL_HEIGHTS.map((heightCount, colIdx) => {
              const isColSpinning = spinningCols[colIdx];
              const isColBouncing = bouncingCols[colIdx];
              return (
                <div
                  key={colIdx}
                  className={`flex h-full flex-col justify-center gap-[2%] overflow-hidden px-[4%] py-[2%] ${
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
                        style={{ height: `${100 / 5}%` }}
                        className="flex w-full items-center justify-center p-[2%]"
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

        {/* Underwater Status / Free Spins HUD cleanly positioned below the 6-reel frame */}
        {(fsActive || bannerMsg) && (
          <div
            style={{ left: "8%", top: "75.5%", width: "84%" }}
            className="pointer-events-none absolute z-20 flex flex-col items-center gap-1"
          >
            {fsActive && (
              <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-cyan-300/75 bg-[#041a38]/90 px-3 py-1 text-[10px] sm:text-xs font-black text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.35)]">
                <span className="text-amber-300">FREE SPINS: {fsRemaining}</span>
                <span>•</span>
                <span>WILD 2X / 3X</span>
                <span>•</span>
                <span className="text-emerald-300">Выигрыш: {formatMoney(fsTotalWin)}</span>
              </div>
            )}
            {bannerMsg && (
              <div className="max-w-full truncate rounded-full border border-amber-400/70 bg-[#051833]/92 px-3.5 py-1 text-[10px] sm:text-xs font-black text-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.35)]">
                {bannerMsg}
              </div>
            )}
          </div>
        )}

        {/* === INTEGRATED BOTTOM CONTROL PANEL HOTSPOTS & LIVE VALUES === */}

        {/* 1. Rules / Info (i) */}
        <button
          type="button"
          onClick={() => setRulesOpen(true)}
          aria-label="Правила игры"
          title="Правила игры и таблица выплат"
          style={{ left: "1.8%", top: "92.8%", width: "5.2%", height: "5.6%" }}
          className="absolute z-20 rounded-full transition hover:bg-amber-300/20 active:scale-95 cursor-pointer"
        />

        {/* 2. Sound Toggle */}
        <button
          type="button"
          onClick={() => setSoundOn((v) => !v)}
          aria-label={soundOn ? "Выключить звук" : "Включить звук"}
          title={soundOn ? "Выключить звук" : "Включить звук"}
          style={{ left: "7.0%", top: "92.8%", width: "5.2%", height: "5.6%" }}
          className="absolute z-20 flex items-center justify-center rounded-full transition hover:bg-amber-300/20 active:scale-95 cursor-pointer"
        >
          {!soundOn && (
            <span className="flex h-full w-full items-center justify-center rounded-full bg-black/65 text-rose-400">
              <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          )}
        </button>

        {/* 3. HYPER BONUS Button */}
        <button
          type="button"
          disabled={!canOpenHyper}
          onClick={() => setHyperBonusOpen(true)}
          aria-label="HYPER BONUS"
          title="HYPER BONUS"
          style={{ left: "12.4%", top: "92.8%", width: "14.6%", height: "5.6%" }}
          className="absolute z-20 rounded-xl transition hover:bg-amber-300/15 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        />

        {/* Center Cleaned Golden Plaque: Live BALANCE, BET & WIN */}
        <div
          style={{ left: "37.6%", top: "91.8%", width: "24.8%", height: "7.4%" }}
          className="pointer-events-none absolute z-20 flex flex-col items-center justify-center px-1.5 text-center leading-tight"
        >
          <div className="flex w-full items-center justify-between gap-1 text-[clamp(7px,1.05vw,11px)] font-black text-[#1c1205]">
            <span className="truncate">Бал: {formatMoney(balance)}</span>
            <span className="truncate">Ст: {formatMoney(currentBet)}</span>
          </div>
          {lastWin > 0 && (
            <span className="truncate text-[clamp(7px,1vw,11px)] font-black text-emerald-950">
              +{formatMoney(lastWin)}
            </span>
          )}
        </div>

        {/* 4. Decrease Bet (-) */}
        <button
          type="button"
          disabled={isSpinning || fsActive || betIndex <= 0}
          onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
          aria-label="Уменьшить ставку"
          title="Уменьшить ставку"
          style={{ left: "70.6%", top: "93.0%", width: "4.6%", height: "5.0%" }}
          className="absolute z-20 rounded-full transition hover:bg-amber-300/20 active:scale-95 disabled:opacity-35 cursor-pointer"
        />

        {/* 5. AUTO Button */}
        <button
          type="button"
          onClick={() => setAutoSpin((v) => !v)}
          aria-label="Автоспин"
          title={autoSpin ? "Остановить автоигру" : "Автоигра"}
          style={{ left: "75.4%", top: "92.6%", width: "5.2%", height: "5.6%" }}
          className={`absolute z-20 rounded-full transition active:scale-95 cursor-pointer ${
            autoSpin
              ? "ring-2 ring-rose-400 bg-rose-500/30 shadow-[0_0_16px_rgba(244,63,94,0.9)]"
              : "hover:bg-amber-300/15"
          }`}
        />

        {/* 6. SPIN Golden Medallion */}
        <button
          type="button"
          disabled={isSpinning}
          onClick={() => runSpin()}
          aria-label="Крутить"
          title="SPIN (Пробел / Enter)"
          style={{ left: "81.0%", top: "91.8%", width: "7.4%", height: "7.4%" }}
          className={`absolute z-20 rounded-full transition-transform duration-150 ${
            isSpinning
              ? "scale-95 opacity-80 cursor-wait"
              : "hover:scale-105 hover:bg-amber-200/15 active:scale-95 cursor-pointer"
          }`}
        />

        {/* 7. TURBO Button */}
        <button
          type="button"
          onClick={() => setTurbo((v) => !v)}
          aria-label="Турбо"
          title="Турбо режим"
          style={{ left: "88.6%", top: "92.8%", width: "5.0%", height: "5.4%" }}
          className={`absolute z-20 rounded-full transition active:scale-95 cursor-pointer ${
            turbo
              ? "ring-2 ring-amber-300 bg-amber-400/25 shadow-[0_0_16px_rgba(251,191,36,0.9)]"
              : "hover:bg-amber-300/15"
          }`}
        />

        {/* 8. Increase Bet (+) */}
        <button
          type="button"
          disabled={isSpinning || fsActive || betIndex >= betSteps.length - 1}
          onClick={() => setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))}
          aria-label="Увеличить ставку"
          title="Увеличить ставку"
          style={{ left: "93.8%", top: "93.0%", width: "4.6%", height: "5.0%" }}
          className="absolute z-20 rounded-full transition hover:bg-amber-300/20 active:scale-95 disabled:opacity-35 cursor-pointer"
        />
      </div>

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
