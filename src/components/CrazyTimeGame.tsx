"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Home,
  ChevronDown,
  Check,
  Volume2,
  VolumeX,
  RotateCcw,
  Trash2,
  Sparkles,
  Trophy,
  Play,
  Zap,
  Target,
  Coins,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

type SectorId =
  | "1"
  | "2"
  | "5"
  | "10"
  | "coin_flip"
  | "cash_hunt"
  | "pachinko"
  | "crazy_time";

interface SectorMeta {
  id: SectorId;
  label: string;
  shortLabel: string;
  kind: "number" | "bonus";
  basePayout?: number; // multiplier profit (e.g., 1 => 1:1 => returns 2x bet)
  fill: string;
  textColor: string;
  pillBg: string;
}

const SECTORS: Record<SectorId, SectorMeta> = {
  "1": {
    id: "1",
    label: "1",
    shortLabel: "1",
    kind: "number",
    basePayout: 1,
    fill: "#38bdf8",
    textColor: "#041124",
    pillBg: "bg-sky-400 text-slate-950",
  },
  "2": {
    id: "2",
    label: "2",
    shortLabel: "2",
    kind: "number",
    basePayout: 2,
    fill: "#facc15",
    textColor: "#1a1103",
    pillBg: "bg-yellow-400 text-slate-950",
  },
  "5": {
    id: "5",
    label: "5",
    shortLabel: "5",
    kind: "number",
    basePayout: 5,
    fill: "#f472b6",
    textColor: "#1f0514",
    pillBg: "bg-pink-400 text-slate-950",
  },
  "10": {
    id: "10",
    label: "10",
    shortLabel: "10",
    kind: "number",
    basePayout: 10,
    fill: "#a855f7",
    textColor: "#ffffff",
    pillBg: "bg-purple-500 text-white",
  },
  coin_flip: {
    id: "coin_flip",
    label: "Coin Flip",
    shortLabel: "CF",
    kind: "bonus",
    fill: "#2563eb",
    textColor: "#ffffff",
    pillBg: "bg-blue-600 text-white",
  },
  cash_hunt: {
    id: "cash_hunt",
    label: "Cash Hunt",
    shortLabel: "CH",
    kind: "bonus",
    fill: "#16a34a",
    textColor: "#ffffff",
    pillBg: "bg-emerald-600 text-white",
  },
  pachinko: {
    id: "pachinko",
    label: "Pachinko",
    shortLabel: "PA",
    kind: "bonus",
    fill: "#db2777",
    textColor: "#ffffff",
    pillBg: "bg-rose-600 text-white",
  },
  crazy_time: {
    id: "crazy_time",
    label: "Crazy Time",
    shortLabel: "CT",
    kind: "bonus",
    fill: "#dc2626",
    textColor: "#fef08a",
    pillBg: "bg-gradient-to-r from-red-600 via-amber-500 to-red-600 text-white",
  },
};

// Authentic 54-sector Crazy Time wheel sequence:
// 1 (21), 2 (13), 5 (7), 10 (4), Coin Flip (4), Pachinko (2), Cash Hunt (2), Crazy Time (1) = 54
const WHEEL_54: SectorId[] = [
  "crazy_time", "1", "2", "5", "1", "2", "pachinko", "1", "5",
  "1", "2", "1", "coin_flip", "1", "2", "1", "10", "2",
  "cash_hunt", "1", "2", "1", "5", "1", "coin_flip", "1", "5",
  "2", "10", "1", "pachinko", "1", "2", "5", "1", "2",
  "coin_flip", "1", "10", "1", "2", "1", "cash_hunt", "1", "2",
  "5", "1", "2", "coin_flip", "1", "10", "2", "5", "1",
];

const SECTOR_ANGLE = 360 / WHEEL_54.length; // 6.6667 deg
const TOP_SLOT_MULTS = [2, 3, 5, 7, 10, 15, 20, 25, 50];
const BET_ORDER: SectorId[] = [
  "1",
  "2",
  "5",
  "10",
  "coin_flip",
  "cash_hunt",
  "pachinko",
  "crazy_time",
];

const NUMBER_SECTORS: SectorId[] = ["1", "2", "5", "10"];
const BONUS_SECTORS: SectorId[] = ["coin_flip", "cash_hunt", "pachinko", "crazy_time"];

const CRAZY_TIME_CHIPS: Record<"USD" | "AZN" | "RUB", number[]> = {
  USD: [0.2, 1, 5, 10, 25, 50, 100],
  AZN: [0.35, 2, 10, 20, 50, 100, 170],
  RUB: [20, 100, 500, 1000, 2500, 5000, 9000],
};

const CHIP_COLORS = [
  "from-sky-400 to-blue-600 border-sky-200 text-white",
  "from-emerald-400 to-teal-600 border-emerald-200 text-slate-950",
  "from-rose-400 to-red-600 border-rose-200 text-white",
  "from-indigo-400 to-violet-600 border-indigo-200 text-white",
  "from-amber-300 to-orange-500 border-amber-100 text-slate-950",
  "from-fuchsia-400 to-purple-700 border-fuchsia-200 text-white",
  "from-yellow-300 via-amber-400 to-yellow-600 border-yellow-100 text-slate-950",
];

function formatChipValue(val: number): string {
  return val < 1 ? val.toFixed(2) : String(val);
}

// Repeated vertical strips for smooth Top Slot reel scrolling
const LEFT_REEL_STRIP: SectorId[] = [
  ...BET_ORDER,
  ...BET_ORDER,
  ...BET_ORDER,
  ...BET_ORDER,
];
const RIGHT_REEL_STRIP: number[] = [
  ...TOP_SLOT_MULTS,
  ...TOP_SLOT_MULTS,
  ...TOP_SLOT_MULTS,
  ...TOP_SLOT_MULTS,
];
const REEL_ITEM_HEIGHT = 36; // px

type RoundPhase = "betting" | "spinning" | "bonus" | "result";

interface TopSlotState {
  target: SectorId;
  multiplier: number;
  aligned: boolean;
  locked: boolean;
}

interface ResultOverlayState {
  sectorLabel: string;
  pillBg: string;
  winAmount: number;
  subtitle: string;
  fading: boolean;
}

interface BonusState {
  type: "coin_flip" | "cash_hunt" | "pachinko" | "crazy_time";
  topMult: number;
  betAmount: number;
}

function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function playBeep(freq: number, dur = 0.08, type: OscillatorType = "triangle", vol = 0.06) {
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

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function sectorPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export default function CrazyTimeGame({ game }: { game: GameItem }) {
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

  const [phase, setPhase] = useState<RoundPhase>("betting");
  const [countdown, setCountdown] = useState<number>(12);
  const [selectedChipIdx, setSelectedChipIdx] = useState<number>(0);
  const [chipMenuOpen, setChipMenuOpen] = useState<boolean>(false);
  const [bets, setBets] = useState<Partial<Record<SectorId, number>>>({});
  const [lastBets, setLastBets] = useState<Partial<Record<SectorId, number>>>({});
  const [wheelRotation, setWheelRotation] = useState<number>(0);
  const [topSlot, setTopSlot] = useState<TopSlotState | null>(null);
  const [leftReelOffset, setLeftReelOffset] = useState<number>(0);
  const [rightReelOffset, setRightReelOffset] = useState<number>(0);
  const [topSlotSpinning, setTopSlotSpinning] = useState<boolean>(false);
  const [winningSector, setWinningSector] = useState<SectorId | null>(null);
  const [lastWin, setLastWin] = useState<number>(0);
  const [resultOverlay, setResultOverlay] = useState<ResultOverlayState | null>(null);
  const [statusBanner, setStatusBanner] = useState<string>("Приём ставок открыт — выберите сектор");
  const [history, setHistory] = useState<SectorId[]>([
    "1",
    "2",
    "coin_flip",
    "5",
    "1",
    "10",
    "cash_hunt",
    "2",
    "1",
    "pachinko",
  ]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState<boolean>(false);

  // Active interactive bonus state
  const [activeBonus, setActiveBonus] = useState<BonusState | null>(null);

  // Coin Flip sub-state
  const [coinRedMult, setCoinRedMult] = useState(5);
  const [coinBlueMult, setCoinBlueMult] = useState(15);
  const [coinFlipping, setCoinFlipping] = useState(false);
  const [coinResult, setCoinResult] = useState<"red" | "blue" | null>(null);

  // Cash Hunt sub-state
  const [cashTargets, setCashTargets] = useState<{ mult: number; icon: string }[]>([]);
  const [cashPickedIdx, setCashPickedIdx] = useState<number | null>(null);

  // Pachinko sub-state
  const [pachinkoSlots, setPachinkoSlots] = useState<number[]>([]);
  const [pachinkoCol, setPachinkoCol] = useState<number>(3);
  const [pachinkoRow, setPachinkoRow] = useState<number>(0);
  const [pachinkoLanded, setPachinkoLanded] = useState<number | null>(null);

  // Crazy Time mega wheel sub-state
  const [ctFlapper, setCtFlapper] = useState<"green" | "blue" | "yellow" | null>(null);
  const [ctWheelRot, setCtWheelRot] = useState<number>(0);
  const [ctResultMult, setCtResultMult] = useState<number | null>(null);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const currencyRef = useRef<HTMLDivElement | null>(null);
  const chipMenuRef = useRef<HTMLDivElement | null>(null);
  const roundLockRef = useRef<boolean>(false);

  const chipSteps = CRAZY_TIME_CHIPS[currency];
  const safeChipIdx = Math.min(selectedChipIdx, chipSteps.length - 1);
  const activeChip = chipSteps[safeChipIdx];

  const totalBet = useMemo(
    () =>
      round2(
        Object.values(bets).reduce((sum, val) => sum + (val ?? 0), 0)
      ),
    [bets]
  );

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyMenuOpen(false);
      }
      if (chipMenuRef.current && !chipMenuRef.current.contains(e.target as Node)) {
        setChipMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  useEffect(() => {
    // Reset current unplaced bets when currency changes during betting
    if (phase === "betting") {
      setBets({});
      setLastBets({});
    }
  }, [currency, phase]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const addBetOnSector = (sector: SectorId) => {
    if (phase !== "betting") return;
    setChipMenuOpen(false);
    const nextTotal = round2(totalBet + activeChip);
    if (nextTotal > balance) {
      setStatusBanner("Недостаточно средств на балансе!");
      setDepositModalOpen(true);
      return;
    }
    setBets((prev) => ({
      ...prev,
      [sector]: round2((prev[sector] ?? 0) + activeChip),
    }));
    if (soundEnabled) playBeep(540, 0.05, "sine", 0.05);
  };

  const addBetOnGroup = (group: SectorId[]) => {
    if (phase !== "betting") return;
    setChipMenuOpen(false);
    const groupCost = round2(activeChip * group.length);
    if (round2(totalBet + groupCost) > balance) {
      setStatusBanner("Недостаточно средств для ставки на все 4 сектора!");
      setDepositModalOpen(true);
      return;
    }
    setBets((prev) => {
      const next = { ...prev };
      for (const sec of group) {
        next[sec] = round2((next[sec] ?? 0) + activeChip);
      }
      return next;
    });
    if (soundEnabled) playBeep(640, 0.08, "triangle", 0.06);
  };

  const handleRepeatLastBets = () => {
    if (phase !== "betting" || Object.keys(lastBets).length === 0) return;
    setChipMenuOpen(false);
    const repeatTotal = round2(
      Object.values(lastBets).reduce<number>((s, v) => s + (v ?? 0), 0)
    );
    if (repeatTotal > balance) {
      setStatusBanner("Недостаточно средств для повтора прошлой ставки!");
      setDepositModalOpen(true);
      return;
    }
    setBets({ ...lastBets });
    if (soundEnabled) playBeep(580, 0.07, "sine", 0.05);
  };

  const finalizeRound = useCallback(
    (winAmount: number, summaryText: string, landed: SectorId) => {
      setActiveBonus(null);
      setPhase("result");
      setLastWin(winAmount);
      setStatusBanner(summaryText);

      const meta = SECTORS[landed];
      setResultOverlay({
        sectorLabel: meta.label,
        pillBg: meta.pillBg,
        winAmount,
        subtitle: summaryText,
        fading: false,
      });

      if (winAmount > 0) {
        addBalance(winAmount);
        if (soundEnabled) {
          playBeep(660, 0.12, "triangle", 0.09);
          setTimeout(() => playBeep(880, 0.18, "triangle", 0.09), 110);
        }
      }
      // Record stats & award +1 point on winning round
      recordSpinStats(winAmount, game.title, game.slug);

      // Show result overlay for ~2.3s, then smooth 500ms fade-out, then auto-start next round
      const fadeTimer = setTimeout(() => {
        setResultOverlay((prev) => (prev ? { ...prev, fading: true } : null));
      }, 2300);

      const resetTimer = setTimeout(() => {
        roundLockRef.current = false;
        setResultOverlay(null);
        setPhase("betting");
        setCountdown(11);
        setBets({});
        setTopSlot(null);
        setTopSlotSpinning(false);
        setWinningSector(null);
        setStatusBanner("Приём ставок открыт — сделайте ставку на новый раунд");
      }, 2850);

      timersRef.current.push(fadeTimer, resetTimer);
    },
    [addBalance, recordSpinStats, game.title, game.slug, soundEnabled]
  );

  // Launch interactive bonus round
  const launchBonusRound = useCallback(
    (type: BonusState["type"], topMult: number, betAmount: number) => {
      setPhase("bonus");
      setActiveBonus({ type, topMult, betAmount });

      if (type === "coin_flip") {
        const red = [2, 3, 4, 5, 7, 10, 15][Math.floor(Math.random() * 7)] * topMult;
        const blue = [5, 8, 10, 15, 20, 25, 50][Math.floor(Math.random() * 7)] * topMult;
        setCoinRedMult(red);
        setCoinBlueMult(blue);
        setCoinResult(null);
        setCoinFlipping(true);
        setStatusBanner("БОНУС COIN FLIP! Монета подброшена...");
        const t = setTimeout(() => {
          const side: "red" | "blue" = Math.random() < 0.5 ? "red" : "blue";
          setCoinFlipping(false);
          setCoinResult(side);
          const mult = side === "red" ? red : blue;
          const win = round2(betAmount * mult);
          const t2 = setTimeout(() => {
            finalizeRound(
              win,
              `COIN FLIP (${side === "red" ? "КРАСНЫЙ" : "СИНИЙ"}) • ${mult}x • +${win.toLocaleString(
                "ru-RU",
                { minimumFractionDigits: 2, maximumFractionDigits: 2 }
              )} ${currencyInfo.symbol}`,
              "coin_flip"
            );
          }, 1500);
          timersRef.current.push(t2);
        }, 1600);
        timersRef.current.push(t);
      } else if (type === "cash_hunt") {
        const icons = ["🎁", "⭐", "🎯", "💎", "👑"];
        const pool = [5, 7, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100];
        const generated = Array.from({ length: 20 }, (_, idx) => ({
          mult: pool[Math.floor(Math.random() * pool.length)] * topMult,
          icon: icons[idx % icons.length],
        }));
        setCashTargets(generated);
        setCashPickedIdx(null);
        setStatusBanner("БОНУС CASH HUNT! Выберите цель на поле!");
      } else if (type === "pachinko") {
        const baseSlots = [5, 10, 15, 25, 50, 20, 10, 15].map((m) => m * topMult);
        setPachinkoSlots(baseSlots);
        setPachinkoLanded(null);
        let col = Math.floor(Math.random() * 6) + 1;
        setPachinkoCol(col);
        setPachinkoRow(0);
        setStatusBanner("БОНУС PACHINKO! Шайба падает по колышкам...");

        for (let r = 1; r <= 6; r++) {
          const stepT = setTimeout(() => {
            col = Math.max(0, Math.min(7, col + (Math.random() < 0.5 ? -1 : 1)));
            setPachinkoCol(col);
            setPachinkoRow(r);
            if (soundEnabled) playBeep(320 + r * 55, 0.05, "sine", 0.05);
            if (r === 6) {
              setPachinkoLanded(col);
              const mult = baseSlots[col];
              const win = round2(betAmount * mult);
              const endT = setTimeout(() => {
                finalizeRound(
                  win,
                  `PACHINKO • ${mult}x • +${win.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })} ${currencyInfo.symbol}`,
                  "pachinko"
                );
              }, 1500);
              timersRef.current.push(endT);
            }
          }, r * 360);
          timersRef.current.push(stepT);
        }
      } else if (type === "crazy_time") {
        setCtFlapper(null);
        setCtResultMult(null);
        setStatusBanner("МЕГА-БОНУС CRAZY TIME! Выберите цвет стрелки!");
      }
    },
    [currencyInfo.symbol, finalizeRound, soundEnabled]
  );

  const handleCashHuntPick = (idx: number) => {
    if (!activeBonus || activeBonus.type !== "cash_hunt" || cashPickedIdx !== null) return;
    setCashPickedIdx(idx);
    const mult = cashTargets[idx]?.mult ?? 10;
    const win = round2(activeBonus.betAmount * mult);
    if (soundEnabled) playBeep(720, 0.14, "triangle", 0.08);
    const t = setTimeout(() => {
      finalizeRound(
        win,
        `CASH HUNT • ${mult}x • +${win.toLocaleString("ru-RU", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} ${currencyInfo.symbol}`,
        "cash_hunt"
      );
    }, 1600);
    timersRef.current.push(t);
  };

  const handleCrazyTimeFlapper = (color: "green" | "blue" | "yellow") => {
    if (!activeBonus || activeBonus.type !== "crazy_time" || ctFlapper !== null) return;
    setCtFlapper(color);
    const megaPool = [15, 25, 35, 50, 75, 100, 150, 200, 250];
    const picked = megaPool[Math.floor(Math.random() * megaPool.length)] * activeBonus.topMult;
    setCtWheelRot((prev) => prev + 1080 + Math.floor(Math.random() * 360));
    setStatusBanner("Вращается Мега-колесо CRAZY TIME!");

    const t = setTimeout(() => {
      setCtResultMult(picked);
      const win = round2(activeBonus.betAmount * picked);
      const t2 = setTimeout(() => {
        finalizeRound(
          win,
          `CRAZY TIME МЕГА-БОНУС • ${picked}x • +${win.toLocaleString("ru-RU", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} ${currencyInfo.symbol}`,
          "crazy_time"
        );
      }, 1700);
      timersRef.current.push(t2);
    }, 2600);
    timersRef.current.push(t);
  };

  const startRound = useCallback(() => {
    if (phase !== "betting" || roundLockRef.current) return;
    roundLockRef.current = true;
    clearTimers();

    const currentBets = { ...bets };
    const totalRoundBet = round2(
      Object.values(currentBets).reduce((s, v) => s + (v ?? 0), 0)
    );

    if (totalRoundBet > 0) {
      // Atomic single deduction per round -> counts toward 100% wagering turnover
      const ok = deductBalance(totalRoundBet, "bet");
      if (!ok) {
        roundLockRef.current = false;
        setStatusBanner("Недостаточно средств для выбранных ставок!");
        setDepositModalOpen(true);
        return;
      }
      setLastBets(currentBets);
    }

    // Start main 54-sector wheel AND Top Slot dual reels simultaneously!
    setPhase("spinning");
    setLastWin(0);
    setWinningSector(null);
    setResultOverlay(null);
    setStatusBanner("Ставки закрыты! Колесо и Top Slot запущены...");

    const topTargetIdx = Math.floor(Math.random() * BET_ORDER.length);
    const topMultIdx = Math.floor(Math.random() * TOP_SLOT_MULTS.length);
    const topTarget = BET_ORDER[topTargetIdx];
    const topMult = TOP_SLOT_MULTS[topMultIdx];
    const topAligned = Math.random() < 0.65;

    // Reset Top Slot reels to 0, then trigger smooth vertical slot scroll
    setTopSlotSpinning(false);
    setLeftReelOffset(0);
    setRightReelOffset(0);
    setTopSlot({ target: topTarget, multiplier: topMult, aligned: topAligned, locked: false });

    const tReelKick = setTimeout(() => {
      setTopSlotSpinning(true);
      // Scroll through 2 full cycles + target index
      const leftStopIdx = BET_ORDER.length * 2 + topTargetIdx;
      const rightStopIdx = TOP_SLOT_MULTS.length * 2 + topMultIdx;
      setLeftReelOffset(leftStopIdx * REEL_ITEM_HEIGHT);
      setRightReelOffset(rightStopIdx * REEL_ITEM_HEIGHT);
    }, 35);
    timersRef.current.push(tReelKick);

    // Main 54-sector wheel starts spinning immediately in parallel
    const targetIndex = Math.floor(Math.random() * WHEEL_54.length);
    const landedSector = WHEEL_54[targetIndex];
    const sectorCenterAngle = targetIndex * SECTOR_ANGLE + SECTOR_ANGLE / 2;
    setWheelRotation((prev) => {
      const currentMod = ((prev % 360) + 360) % 360;
      const desiredMod = (360 - sectorCenterAngle + 360) % 360;
      const delta = (desiredMod - currentMod + 360) % 360;
      return prev + 360 * 5 + delta;
    });

    // Top Slot locks in its selected sector + multiplier while main wheel is still spinning!
    const tTopLock = setTimeout(() => {
      setTopSlot({
        target: topTarget,
        multiplier: topMult,
        aligned: topAligned,
        locked: true,
      });
      if (soundEnabled) playBeep(topAligned ? 780 : 420, 0.12, "triangle", 0.07);
      setStatusBanner(
        topAligned
          ? `TOP SLOT: ${SECTORS[topTarget].label} × ${topMult}x! Колесо замедляется...`
          : "Колесо Crazy Time замедляется..."
      );
    }, 2050);
    timersRef.current.push(tTopLock);

    // Main wheel stops smoothly after 5.1s
    const tStop = setTimeout(() => {
      setWinningSector(landedSector);
      setHistory((prev) => [landedSector, ...prev.slice(0, 15)]);

      const betOnLanded = currentBets[landedSector] ?? 0;
      const appliedTopMult =
        topAligned && topTarget === landedSector ? topMult : 1;
      const meta = SECTORS[landedSector];

      if (meta.kind === "bonus") {
        if (betOnLanded > 0) {
          launchBonusRound(
            landedSector as BonusState["type"],
            appliedTopMult,
            betOnLanded
          );
        } else {
          finalizeRound(
            0,
            `Выпал бонус ${meta.label}! Сделайте ставку на бонус в следующем раунде.`,
            landedSector
          );
        }
      } else {
        const payoutMult = (meta.basePayout ?? 1) * appliedTopMult;
        const win =
          betOnLanded > 0 ? round2(betOnLanded * (payoutMult + 1)) : 0;
        finalizeRound(
          win,
          win > 0
            ? `ВЫПАЛО ${meta.label}${
                appliedTopMult > 1 ? ` (×${appliedTopMult}x)` : ""
              } • +${win.toLocaleString("ru-RU", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })} ${currencyInfo.symbol}`
            : `Выпал сектор ${meta.label}${
                appliedTopMult > 1 ? ` (×${appliedTopMult}x)` : ""
              }`,
          landedSector
        );
      }
    }, 5100);
    timersRef.current.push(tStop);
  }, [
    phase,
    bets,
    deductBalance,
    setDepositModalOpen,
    soundEnabled,
    launchBonusRound,
    finalizeRound,
    currencyInfo.symbol,
  ]);

  // Continuous live countdown timer — ALWAYS launches the round automatically even with 0 bet!
  useEffect(() => {
    if (phase !== "betting") return;
    if (countdown <= 0) {
      startRound();
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, countdown, startRound]);

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-hidden px-2.5 py-2.5 sm:px-5 sm:py-3"
      style={{
        background:
          "radial-gradient(circle at 50% 12%, rgba(251,191,36,0.22) 0%, rgba(30,27,75,0.65) 45%, #060916 88%)",
      }}
    >
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-[1220px] items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-black/45 px-3 text-xs font-extrabold text-slate-200 backdrop-blur-md transition hover:border-amber-400/50 hover:text-amber-300"
        >
          <Home className="h-4 w-4" />
          <span className="hidden sm:inline">На главную</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow">
            LIVE
          </span>
          <h1 className="text-sm sm:text-lg font-black uppercase tracking-wider text-amber-300">
            CRAZY TIME
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label="Звук"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-black/45 text-slate-200 hover:border-amber-400/45 hover:text-amber-300 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Stage: Top Slot + 54-Sector Wheel + History Corner */}
      <div className="mx-auto my-2 grid w-full max-w-[1220px] grid-cols-1 gap-3 lg:grid-cols-[1fr_240px] items-center">
        <div className="flex flex-col items-center justify-center gap-2.5">
          {/* Animated Dual-Reel Top Slot Display */}
          <div
            className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 transition-all duration-300 ${
              topSlot?.locked && topSlot.aligned
                ? "border-amber-300 bg-[#131d3d] shadow-[0_0_28px_rgba(251,191,36,0.45)]"
                : "border-amber-400/35 bg-[#0b132b]/90 shadow-[0_0_20px_rgba(0,0,0,0.45)]"
            }`}
          >
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              TOP SLOT
            </span>

            {/* Left Reel: Sector / Bonus */}
            <div className="relative h-[36px] w-[108px] sm:w-[122px] overflow-hidden rounded-xl border border-white/15 bg-[#060b19]">
              <div
                className="flex flex-col will-change-transform"
                style={{
                  transform: `translateY(-${leftReelOffset}px)`,
                  transition: topSlotSpinning
                    ? "transform 1.55s cubic-bezier(0.15, 0.88, 0.22, 1)"
                    : "none",
                }}
              >
                {LEFT_REEL_STRIP.map((secId, i) => (
                  <div
                    key={`${secId}-${i}`}
                    className="flex h-[36px] shrink-0 items-center justify-center px-1.5"
                  >
                    <span
                      className={`truncate rounded-md px-2 py-0.5 text-[10px] font-black ${SECTORS[secId].pillBg}`}
                    >
                      {SECTORS[secId].label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <span className="text-xs font-black text-amber-300">×</span>

            {/* Right Reel: Multiplier */}
            <div className="relative h-[36px] w-[62px] sm:w-[70px] overflow-hidden rounded-xl border border-white/15 bg-[#060b19]">
              <div
                className="flex flex-col will-change-transform"
                style={{
                  transform: `translateY(-${rightReelOffset}px)`,
                  transition: topSlotSpinning
                    ? "transform 1.95s cubic-bezier(0.14, 0.88, 0.2, 1)"
                    : "none",
                }}
              >
                {RIGHT_REEL_STRIP.map((mult, i) => (
                  <div
                    key={`${mult}-${i}`}
                    className="flex h-[36px] shrink-0 items-center justify-center"
                  >
                    <span className="text-sm font-black tabular-nums text-amber-300">
                      {mult}x
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {topSlot?.locked && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase ${
                  topSlot.aligned
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/35"
                    : "bg-white/5 text-slate-400"
                }`}
              >
                {topSlot.aligned ? "АКТИВЕН" : "МИМО"}
              </span>
            )}
          </div>

          {/* Status Banner */}
          <div className="flex h-7 items-center justify-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-black/55 px-3.5 py-1 text-[11px] sm:text-xs font-extrabold text-amber-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
              <span>{statusBanner}</span>
            </div>
          </div>

          {/* 54-Sector Ornate Wheel */}
          <div className="relative flex items-center justify-center">
            {/* Golden Top Flapper Pointer */}
            <div className="pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2">
              <div className="h-0 w-0 border-l-[11px] border-r-[11px] border-t-[20px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.95)]" />
            </div>

            <div className="relative h-[265px] w-[265px] sm:h-[330px] sm:w-[330px] rounded-full border-[5px] border-amber-400/80 bg-[#070b18] p-1 shadow-[0_0_55px_rgba(251,191,36,0.28),inset_0_0_24px_rgba(0,0,0,0.85)]">
              <svg
                viewBox="0 0 400 400"
                className="h-full w-full will-change-transform"
                style={{
                  transform: `rotate(${wheelRotation}deg)`,
                  transition:
                    phase === "spinning"
                      ? "transform 5.0s cubic-bezier(0.12, 0.85, 0.18, 1)"
                      : "none",
                }}
              >
                {WHEEL_54.map((secId, idx) => {
                  const meta = SECTORS[secId];
                  const start = idx * SECTOR_ANGLE;
                  const end = start + SECTOR_ANGLE;
                  const mid = start + SECTOR_ANGLE / 2;
                  const labelPos = polarToCartesian(200, 200, 166, mid);
                  return (
                    <g key={idx}>
                      <path
                        d={sectorPath(200, 200, 194, start, end)}
                        fill={meta.fill}
                        stroke="#090d1c"
                        strokeWidth="1"
                      />
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        fill={meta.textColor}
                        fontSize={meta.kind === "bonus" ? "7.5" : "9"}
                        fontWeight="900"
                        textAnchor="middle"
                        dominantBaseline="central"
                        transform={`rotate(${mid}, ${labelPos.x}, ${labelPos.y})`}
                      >
                        {meta.shortLabel}
                      </text>
                    </g>
                  );
                })}
                {/* Inner Golden Hub */}
                <circle
                  cx="200"
                  cy="200"
                  r="46"
                  fill="#0b132b"
                  stroke="#fbbf24"
                  strokeWidth="4"
                />
                <text
                  x="200"
                  y="196"
                  fill="#fde047"
                  fontSize="11"
                  fontWeight="900"
                  textAnchor="middle"
                >
                  CRAZY
                </text>
                <text
                  x="200"
                  y="211"
                  fill="#38bdf8"
                  fontSize="11"
                  fontWeight="900"
                  textAnchor="middle"
                >
                  TIME
                </text>
              </svg>

              {/* Center Timer / Result Pill */}
              {phase === "betting" && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-amber-300 bg-[#080f22]/95 shadow-xl">
                    <span className="text-[8px] font-bold uppercase text-slate-400">
                      СТАВКИ
                    </span>
                    <span className="text-lg font-black tabular-nums text-amber-300">
                      {countdown}с
                    </span>
                  </div>
                </div>
              )}

              {winningSector && phase === "result" && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-amber-300 bg-[#080f22]/95 px-2 text-center shadow-2xl">
                    <span className="text-[9px] font-bold uppercase text-amber-300">
                      ИТОГ
                    </span>
                    <span className="text-xs font-black text-white leading-tight">
                      {SECTORS[winningSector].label}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* History Corner Panel */}
        <div className="rounded-2xl border border-white/10 bg-[#0a1226]/85 p-3 space-y-2 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              История раундов
            </span>
            <span className="text-[10px] text-slate-400">54 сектора</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {history.map((sec, idx) => (
              <span
                key={`${sec}-${idx}`}
                className={`rounded-lg px-2 py-1 text-[10px] font-black ${SECTORS[sec].pillBg} ${
                  idx === 0 ? "ring-2 ring-amber-300" : "opacity-85"
                }`}
              >
                {SECTORS[sec].shortLabel}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Betting Board: Left 2x2 Numbers + Center Round Button | Right 2x2 Bonuses + Center Round Button */}
      <div className="mx-auto w-full max-w-[1040px] space-y-3 rounded-3xl border border-amber-400/25 bg-[#091124]/92 p-3 sm:p-4 backdrop-blur-md">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {/* LEFT BLOCK: Numbers (1, 2 top; 5, 10 bottom) + Center Round Distribute Button */}
          <div className="relative rounded-2xl border border-sky-400/20 bg-[#070d1c]/75 p-2">
            <div className="grid grid-cols-2 gap-2">
              {NUMBER_SECTORS.map((secId) => {
                const meta = SECTORS[secId];
                const betOnThis = bets[secId] ?? 0;
                const isTopBoosted =
                  topSlot?.locked && topSlot.aligned && topSlot.target === secId;
                const isWinner = winningSector === secId;
                return (
                  <button
                    key={secId}
                    type="button"
                    disabled={phase !== "betting"}
                    onClick={() => addBetOnSector(secId)}
                    className={`relative flex min-h-[70px] sm:min-h-[78px] flex-col items-center justify-center rounded-xl border px-2 py-2 transition cursor-pointer disabled:cursor-not-allowed ${
                      isWinner
                        ? "border-amber-300 bg-amber-400/25 shadow-[0_0_20px_rgba(251,191,36,0.55)]"
                        : betOnThis > 0
                        ? "border-amber-400/75 bg-amber-400/12"
                        : "border-white/10 bg-[#0f1934] hover:border-amber-400/45"
                    }`}
                  >
                    {isTopBoosted && (
                      <span className="absolute top-1 right-1 rounded-full bg-amber-400 px-1.5 py-0.5 text-[8px] font-black text-slate-950 shadow">
                        ×{topSlot.multiplier}x
                      </span>
                    )}
                    <span
                      className={`rounded-lg px-3 py-0.5 text-sm sm:text-base font-black ${meta.pillBg}`}
                    >
                      {meta.label}
                    </span>
                    <span className="mt-0.5 text-[9px] font-bold text-slate-400">
                      {meta.basePayout}:1
                    </span>

                    {/* Casino Chip Overlay Directly on the Selected Number */}
                    {betOnThis > 0 && (
                      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                        <div className="flex h-11 w-11 sm:h-12 sm:w-12 flex-col items-center justify-center rounded-full border-2 border-dashed border-amber-100 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-slate-950 shadow-[0_4px_16px_rgba(0,0,0,0.75),0_0_14px_rgba(251,191,36,0.65)]">
                          <span className="text-[10px] sm:text-[11px] font-black leading-none tabular-nums">
                            {betOnThis < 1 ? betOnThis.toFixed(2) : betOnThis}
                          </span>
                          <span className="text-[8px] font-black leading-none">
                            {currencyInfo.symbol}
                          </span>
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Center Round Button: Bet on ALL 4 Numbers */}
            <button
              type="button"
              disabled={phase !== "betting"}
              onClick={() => addBetOnGroup(NUMBER_SECTORS)}
              title="Поставить на все 4 числа"
              aria-label="Поставить на все 4 числа"
              className="absolute left-1/2 top-1/2 z-20 flex h-11 w-11 sm:h-12 sm:w-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 border-amber-300 bg-gradient-to-b from-[#172554] via-[#0f172a] to-[#070b18] text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.5)] transition hover:scale-110 hover:brightness-115 active:scale-95 disabled:opacity-45 cursor-pointer"
            >
              <span className="text-[8px] font-black uppercase leading-none">ВСЕ</span>
              <span className="text-[10px] font-black leading-tight text-white">4</span>
            </button>
          </div>

          {/* RIGHT BLOCK: Bonuses (Coin Flip, Cash Hunt top; Pachinko, Crazy Time bottom) + Center Round Distribute Button */}
          <div className="relative rounded-2xl border border-amber-400/20 bg-[#070d1c]/75 p-2">
            <div className="grid grid-cols-2 gap-2">
              {BONUS_SECTORS.map((secId) => {
                const meta = SECTORS[secId];
                const betOnThis = bets[secId] ?? 0;
                const isTopBoosted =
                  topSlot?.locked && topSlot.aligned && topSlot.target === secId;
                const isWinner = winningSector === secId;
                return (
                  <button
                    key={secId}
                    type="button"
                    disabled={phase !== "betting"}
                    onClick={() => addBetOnSector(secId)}
                    className={`relative flex min-h-[70px] sm:min-h-[78px] flex-col items-center justify-center rounded-xl border px-2 py-2 transition cursor-pointer disabled:cursor-not-allowed ${
                      isWinner
                        ? "border-amber-300 bg-amber-400/25 shadow-[0_0_20px_rgba(251,191,36,0.55)]"
                        : betOnThis > 0
                        ? "border-amber-400/75 bg-amber-400/12"
                        : "border-white/10 bg-[#0f1934] hover:border-amber-400/45"
                    }`}
                  >
                    {isTopBoosted && (
                      <span className="absolute top-1 right-1 rounded-full bg-amber-400 px-1.5 py-0.5 text-[8px] font-black text-slate-950 shadow">
                        ×{topSlot.multiplier}x
                      </span>
                    )}
                    <span
                      className={`rounded-lg px-2.5 py-0.5 text-[11px] sm:text-xs font-black ${meta.pillBg}`}
                    >
                      {meta.label}
                    </span>
                    <span className="mt-0.5 text-[9px] font-bold text-slate-400">
                      БОНУС
                    </span>

                    {/* Casino Chip Overlay Directly on the Selected Bonus */}
                    {betOnThis > 0 && (
                      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                        <div className="flex h-11 w-11 sm:h-12 sm:w-12 flex-col items-center justify-center rounded-full border-2 border-dashed border-amber-100 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-slate-950 shadow-[0_4px_16px_rgba(0,0,0,0.75),0_0_14px_rgba(251,191,36,0.65)]">
                          <span className="text-[10px] sm:text-[11px] font-black leading-none tabular-nums">
                            {betOnThis < 1 ? betOnThis.toFixed(2) : betOnThis}
                          </span>
                          <span className="text-[8px] font-black leading-none">
                            {currencyInfo.symbol}
                          </span>
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Center Round Button: Bet on ALL 4 Bonuses */}
            <button
              type="button"
              disabled={phase !== "betting"}
              onClick={() => addBetOnGroup(BONUS_SECTORS)}
              title="Поставить на все 4 бонуса"
              aria-label="Поставить на все 4 бонуса"
              className="absolute left-1/2 top-1/2 z-20 flex h-11 w-11 sm:h-12 sm:w-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 border-amber-300 bg-gradient-to-b from-rose-700 via-amber-700 to-[#1a0a14] text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.5)] transition hover:scale-110 hover:brightness-115 active:scale-95 disabled:opacity-45 cursor-pointer"
            >
              <span className="text-[8px] font-black uppercase leading-none">БОНУС</span>
              <span className="text-[10px] font-black leading-tight text-white">×4</span>
            </button>
          </div>
        </div>

        {/* Radial Chip Selector (1 active chip shown; expands radially on click) + Repeat / Clear / x2 / Spin */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
          {/* Left: Clear & Repeat */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={phase !== "betting" || totalBet === 0}
              onClick={() => setBets({})}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 text-[11px] font-bold text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Очистить</span>
            </button>
            <button
              type="button"
              disabled={phase !== "betting" || Object.keys(lastBets).length === 0}
              onClick={handleRepeatLastBets}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 text-[11px] font-extrabold text-amber-200 hover:bg-amber-400/20 disabled:opacity-35 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Повтор</span>
            </button>
          </div>

          {/* Center: Single Active Chip with Radial/Circular Fan Expansion */}
          <div ref={chipMenuRef} className="relative flex items-center justify-center">
            {chipMenuOpen && (
              <div className="pointer-events-none absolute left-1/2 top-1/2 z-30">
                {chipSteps.map((val, idx) => {
                  const total = chipSteps.length;
                  // Semicircular radial arc above the active chip (-168 deg to -12 deg)
                  const angleDeg = -168 + (idx * 156) / Math.max(1, total - 1);
                  const rad = (angleDeg * Math.PI) / 180;
                  const radius = 84;
                  const x = Math.cos(rad) * radius;
                  const y = Math.sin(rad) * radius;
                  const chipStyle = CHIP_COLORS[idx % CHIP_COLORS.length];
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setSelectedChipIdx(idx);
                        setChipMenuOpen(false);
                        if (soundEnabled) playBeep(600, 0.05, "sine", 0.05);
                      }}
                      style={{
                        transform: `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px))`,
                      }}
                      className={`pointer-events-auto absolute left-0 top-0 flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 border-dashed bg-gradient-to-b shadow-[0_6px_18px_rgba(0,0,0,0.75)] transition-transform hover:scale-110 cursor-pointer ${chipStyle} ${
                        safeChipIdx === idx ? "ring-2 ring-white scale-110" : ""
                      }`}
                    >
                      <span className="text-[10px] font-black leading-none tabular-nums">
                        {formatChipValue(val)}
                      </span>
                      <span className="text-[7px] font-black leading-none">
                        {currencyInfo.symbol}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              disabled={phase !== "betting"}
              onClick={() => setChipMenuOpen((v) => !v)}
              title="Нажмите, чтобы выбрать номинал фишки"
              aria-expanded={chipMenuOpen}
              className={`relative z-20 flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 border-dashed bg-gradient-to-b shadow-[0_0_20px_rgba(251,191,36,0.5)] transition hover:scale-105 active:scale-95 disabled:opacity-45 cursor-pointer ${
                CHIP_COLORS[safeChipIdx % CHIP_COLORS.length]
              }`}
            >
              <span className="text-[11px] font-black leading-none tabular-nums">
                {formatChipValue(activeChip)}
              </span>
              <span className="text-[8px] font-black leading-none">
                {currencyInfo.symbol}
              </span>
            </button>
          </div>

          {/* Right: x2 & Spin Now */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={phase !== "betting" || totalBet === 0}
              onClick={() => {
                if (round2(totalBet * 2) <= balance) {
                  setBets((prev) => {
                    const doubled: Partial<Record<SectorId, number>> = {};
                    for (const [k, v] of Object.entries(prev)) {
                      if (v) doubled[k as SectorId] = round2(v * 2);
                    }
                    return doubled;
                  });
                } else {
                  setStatusBanner("Недостаточно средств для удвоения ставки!");
                }
              }}
              className="inline-flex h-9 items-center rounded-xl border border-white/15 bg-white/5 px-2.5 text-[11px] font-black text-amber-300 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              x2
            </button>
            <button
              type="button"
              disabled={phase !== "betting"}
              onClick={startRound}
              className="glow-gold inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-sky-400 px-3.5 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 disabled:opacity-45 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-slate-950" />
              <span>Крутить</span>
            </button>
          </div>
        </div>

        {/* Bottom Balance / Total Bet / Win Strip */}
        <div className="grid grid-cols-3 items-center gap-2 border-t border-white/10 pt-2">
          <div ref={currencyRef} className="relative">
            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
              БАЛАНС
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDepositModalOpen(true)}
                className="text-xs sm:text-base font-black tabular-nums text-amber-300 cursor-pointer"
              >
                {balance.toLocaleString("ru-RU", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                {currencyInfo.symbol}
              </button>
              <button
                type="button"
                disabled={phase !== "betting"}
                onClick={() => setCurrencyMenuOpen((v) => !v)}
                className="flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-black text-amber-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
              >
                <span>{currency}</span>
                <ChevronDown className="h-3 w-3" />
              </button>
            </div>
            {currencyMenuOpen && (
              <div className="absolute bottom-[calc(100%+8px)] left-0 z-40 w-40 rounded-xl border border-amber-400/30 bg-[#0b1326]/95 p-1 shadow-2xl">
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

          <div className="text-center">
            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
              ОБЩАЯ СТАВКА
            </p>
            <p className="text-xs sm:text-base font-black tabular-nums text-white">
              {totalBet.toLocaleString("ru-RU", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              {currencyInfo.symbol}
            </p>
          </div>

          <div className="text-right">
            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
              ВЫИГРЫШ
            </p>
            <p
              className={`text-xs sm:text-base font-black tabular-nums ${
                lastWin > 0 ? "text-emerald-400" : "text-slate-200"
              }`}
            >
              {lastWin.toLocaleString("ru-RU", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              {currencyInfo.symbol}
            </p>
          </div>
        </div>
      </div>

      {/* Centered Auto-Fading Result / Win Overlay (2.3s visible + 500ms smooth fade-out) */}
      {resultOverlay && (
        <div
          className={`pointer-events-none fixed inset-0 z-40 flex items-center justify-center px-4 transition-all duration-500 ${
            resultOverlay.fading ? "opacity-0 scale-95" : "opacity-100 scale-100"
          }`}
        >
          <div className="flex max-w-sm flex-col items-center rounded-3xl border-2 border-amber-300/75 bg-[#091124]/95 px-7 py-5 text-center shadow-[0_0_65px_rgba(251,191,36,0.45)] backdrop-blur-md">
            <span
              className={`rounded-xl px-4 py-1 text-sm font-black uppercase tracking-wider shadow ${resultOverlay.pillBg}`}
            >
              {resultOverlay.sectorLabel}
            </span>

            {resultOverlay.winAmount > 0 ? (
              <>
                <p className="mt-2.5 text-[11px] font-black uppercase tracking-widest text-amber-300">
                  ВАШ ВЫИГРЫШ
                </p>
                <p className="mt-0.5 text-3xl font-black tabular-nums text-emerald-400">
                  +
                  {resultOverlay.winAmount.toLocaleString("ru-RU", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  {currencyInfo.symbol}
                </p>
              </>
            ) : (
              <p className="mt-2.5 text-xs font-bold text-slate-200">
                {resultOverlay.subtitle}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Interactive Bonus Round Overlays (Coin Flip, Cash Hunt, Pachinko, Crazy Time) */}
      {activeBonus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-3xl border-2 border-amber-400/60 bg-gradient-to-b from-[#131d40] via-[#0c132b] to-[#070b18] p-5 sm:p-6 text-center shadow-[0_0_70px_rgba(251,191,36,0.3)] space-y-4">
            {/* 1. COIN FLIP */}
            {activeBonus.type === "coin_flip" && (
              <>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-3 py-1 text-xs font-black uppercase text-blue-300">
                  <Coins className="h-4 w-4" />
                  <span>БОНУС COIN FLIP</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div
                    className={`rounded-2xl border p-4 ${
                      coinResult === "red"
                        ? "border-amber-300 bg-rose-600/40 scale-105"
                        : "border-rose-500/40 bg-rose-600/20"
                    } transition`}
                  >
                    <p className="text-xs font-bold uppercase text-rose-200">КРАСНЫЙ</p>
                    <p className="mt-1 text-2xl font-black text-white">{coinRedMult}x</p>
                  </div>
                  <div
                    className={`rounded-2xl border p-4 ${
                      coinResult === "blue"
                        ? "border-amber-300 bg-blue-600/40 scale-105"
                        : "border-blue-500/40 bg-blue-600/20"
                    } transition`}
                  >
                    <p className="text-xs font-bold uppercase text-blue-200">СИНИЙ</p>
                    <p className="mt-1 text-2xl font-black text-white">{coinBlueMult}x</p>
                  </div>
                </div>
                <div className="flex justify-center py-3">
                  <div
                    className={`flex h-24 w-24 items-center justify-center rounded-full border-4 border-amber-300 text-2xl font-black text-white shadow-2xl ${
                      coinFlipping
                        ? "animate-spin bg-gradient-to-r from-rose-500 to-blue-500"
                        : coinResult === "red"
                        ? "bg-rose-600"
                        : "bg-blue-600"
                    }`}
                  >
                    {coinFlipping ? "🪙" : coinResult === "red" ? `${coinRedMult}x` : `${coinBlueMult}x`}
                  </div>
                </div>
              </>
            )}

            {/* 2. CASH HUNT */}
            {activeBonus.type === "cash_hunt" && (
              <>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-black uppercase text-emerald-300">
                  <Target className="h-4 w-4" />
                  <span>БОНУС CASH HUNT • ВЫБЕРИТЕ ЦЕЛЬ</span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {cashTargets.map((item, idx) => {
                    const revealed = cashPickedIdx !== null;
                    const isPicked = cashPickedIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={revealed}
                        onClick={() => handleCashHuntPick(idx)}
                        className={`flex aspect-square items-center justify-center rounded-xl border text-base sm:text-lg font-black transition cursor-pointer ${
                          isPicked
                            ? "border-amber-300 bg-amber-400/35 text-amber-200 scale-105"
                            : revealed
                            ? "border-white/10 bg-white/5 text-slate-400 text-xs"
                            : "border-emerald-400/35 bg-emerald-500/15 hover:scale-105 hover:border-amber-300"
                        }`}
                      >
                        {revealed ? `${item.mult}x` : item.icon}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* 3. PACHINKO */}
            {activeBonus.type === "pachinko" && (
              <>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-pink-500/20 px-3 py-1 text-xs font-black uppercase text-pink-300">
                  <Zap className="h-4 w-4" />
                  <span>БОНУС PACHINKO</span>
                </div>
                <div className="rounded-2xl border border-pink-400/30 bg-[#080d1e] p-3 space-y-2">
                  {[0, 1, 2, 3, 4, 5].map((r) => (
                    <div key={r} className="grid grid-cols-8 gap-1 items-center h-6">
                      {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => (
                        <div key={c} className="flex items-center justify-center">
                          {pachinkoRow === r && pachinkoCol === c ? (
                            <span className="h-4 w-4 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(253,224,71,0.95)]" />
                          ) : (
                            <span className="h-1.5 w-1.5 rounded-full bg-pink-400/50" />
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                  <div className="grid grid-cols-8 gap-1 pt-2 border-t border-white/10">
                    {pachinkoSlots.map((mult, idx) => (
                      <div
                        key={idx}
                        className={`rounded-lg py-1.5 text-[10px] font-black ${
                          pachinkoLanded === idx
                            ? "bg-amber-400 text-slate-950 scale-105"
                            : "bg-pink-500/20 text-pink-200"
                        }`}
                      >
                        {mult}x
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* 4. CRAZY TIME MEGA WHEEL */}
            {activeBonus.type === "crazy_time" && (
              <>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-red-500/25 px-3 py-1 text-xs font-black uppercase text-amber-300">
                  <Trophy className="h-4 w-4" />
                  <span>МЕГА-БОНУС CRAZY TIME</span>
                </div>

                {!ctFlapper ? (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-300">
                      Выберите цвет вашей стрелки на Мега-колесе:
                    </p>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          { id: "green", label: "Зелёная", cls: "bg-emerald-500 hover:bg-emerald-400" },
                          { id: "blue", label: "Синяя", cls: "bg-sky-500 hover:bg-sky-400" },
                          { id: "yellow", label: "Жёлтая", cls: "bg-amber-400 hover:bg-amber-300" },
                        ] as const
                      ).map((fl) => (
                        <button
                          key={fl.id}
                          type="button"
                          onClick={() => handleCrazyTimeFlapper(fl.id)}
                          className={`rounded-xl py-3 text-xs font-black uppercase text-slate-950 transition cursor-pointer ${fl.cls}`}
                        >
                          {fl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3 py-2">
                    <div
                      className="flex h-36 w-36 items-center justify-center rounded-full border-4 border-amber-300 bg-gradient-to-tr from-red-600 via-amber-500 to-purple-600 text-2xl font-black text-white shadow-[0_0_40px_rgba(251,191,36,0.55)]"
                      style={{
                        transform: `rotate(${ctWheelRot}deg)`,
                        transition: "transform 2.5s cubic-bezier(0.15, 0.85, 0.2, 1)",
                      }}
                    >
                      {ctResultMult ? `${ctResultMult}x` : "🎡"}
                    </div>
                    {ctResultMult && (
                      <p className="text-xl font-black text-emerald-400">
                        ВЫИГРЫШ {ctResultMult}x!
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
