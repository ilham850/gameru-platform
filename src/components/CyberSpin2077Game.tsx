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
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

interface CyberSlice {
  id: string;
  label: string;
  subLabel?: string;
  multiplier: number;
  weight: number;
  kind: "zero" | "low" | "mid" | "overclock" | "high" | "jackpot";
  fillStart: string;
  fillEnd: string;
  accent: string;
  textColor: string;
}

// 12 balanced Cyberpunk 2077 Neon Wheel slices (30° per slice)
// Ordered clockwise starting from 12 o'clock (0°) to match /images/cyber-wheel.png 1:1
const CYBER_SLICES: CyberSlice[] = [
  {
    id: "m15a",
    label: "1.5x",
    multiplier: 1.5,
    weight: 12,
    kind: "mid",
    fillStart: "#262205",
    fillEnd: "#423a06",
    accent: "#FCEE09",
    textColor: "#FCEE09",
  },
  {
    id: "m10",
    label: "10x",
    multiplier: 10,
    weight: 2.5,
    kind: "high",
    fillStart: "#3b2c04",
    fillEnd: "#785a08",
    accent: "#FCEE09",
    textColor: "#FCEE09",
  },
  {
    id: "jp25",
    label: "25x",
    subLabel: "JACKPOT",
    multiplier: 25,
    weight: 1.5,
    kind: "jackpot",
    fillStart: "#3b0724",
    fillEnd: "#ff0055",
    accent: "#FCEE09",
    textColor: "#FCEE09",
  },
  {
    id: "z1",
    label: "0x",
    multiplier: 0,
    weight: 14,
    kind: "zero",
    fillStart: "#080d1a",
    fillEnd: "#111827",
    accent: "#334155",
    textColor: "#94a3b8",
  },
  {
    id: "m12a",
    label: "1.2x",
    multiplier: 1.2,
    weight: 15,
    kind: "low",
    fillStart: "#052230",
    fillEnd: "#083344",
    accent: "#00F0FF",
    textColor: "#00F0FF",
  },
  {
    id: "m15b",
    label: "1.5x",
    multiplier: 1.5,
    weight: 12,
    kind: "mid",
    fillStart: "#262205",
    fillEnd: "#423a06",
    accent: "#FCEE09",
    textColor: "#FCEE09",
  },
  {
    id: "ov2",
    label: "2x",
    subLabel: "OVERCLOCK",
    multiplier: 2,
    weight: 7,
    kind: "overclock",
    fillStart: "#2e0830",
    fillEnd: "#6b0f54",
    accent: "#FF0055",
    textColor: "#ff7ab6",
  },
  {
    id: "z2",
    label: "0x",
    multiplier: 0,
    weight: 14,
    kind: "zero",
    fillStart: "#080d1a",
    fillEnd: "#111827",
    accent: "#334155",
    textColor: "#94a3b8",
  },
  {
    id: "m5",
    label: "5x",
    multiplier: 5,
    weight: 5,
    kind: "high",
    fillStart: "#052b3b",
    fillEnd: "#0e5a78",
    accent: "#00F0FF",
    textColor: "#ffffff",
  },
  {
    id: "m12b",
    label: "1.2x",
    multiplier: 1.2,
    weight: 16,
    kind: "low",
    fillStart: "#052230",
    fillEnd: "#083344",
    accent: "#00F0FF",
    textColor: "#00F0FF",
  },
  {
    id: "m2",
    label: "2x",
    multiplier: 2,
    weight: 8,
    kind: "mid",
    fillStart: "#240a36",
    fillEnd: "#4a1269",
    accent: "#FF0055",
    textColor: "#ffd1e6",
  },
  {
    id: "z3",
    label: "0x",
    multiplier: 0,
    weight: 14,
    kind: "zero",
    fillStart: "#080d1a",
    fillEnd: "#111827",
    accent: "#334155",
    textColor: "#94a3b8",
  },
];

const SLICE_COUNT = CYBER_SLICES.length; // 12
const SLICE_ANGLE = 360 / SLICE_COUNT; // 30°
// Slight visual calibration so 12 o'clock pointer hits the exact center of each slice in cyber-wheel.png
const WHEEL_ART_OFFSET_DEG = 3;
const RIM_LED_COUNT = 24;

interface HistoryEntry {
  id: string;
  label: string;
  multiplier: number;
  overclocked: boolean;
  kind: CyberSlice["kind"];
}

interface SparkParticle {
  id: number;
  x: number;
  y: number;
  angle: number;
  dist: number;
  color: string;
  size: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function pickWeightedSliceIndex(): number {
  const total = CYBER_SLICES.reduce((acc, s) => acc + s.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < CYBER_SLICES.length; i++) {
    r -= CYBER_SLICES[i].weight;
    if (r <= 0) return i;
  }
  return 2;
}

function playCyberTone(
  freq: number,
  duration = 0.09,
  type: OscillatorType = "sawtooth",
  gainPeak = 0.05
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
    gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + 0.01);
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

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlicePath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
) {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export default function CyberSpin2077Game({ game }: { game: GameItem }) {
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

  const [betIndex, setBetIndex] = useState(2);
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [turboMode, setTurboMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [winningIdx, setWinningIdx] = useState<number | null>(null);
  const [lastWin, setLastWin] = useState(0);
  const [overclockArmed, setOverclockArmed] = useState(false);
  const [statusBanner, setStatusBanner] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [sparks, setSparks] = useState<SparkParticle[]>([]);
  const [showRules, setShowRules] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);
  const [pointerTick, setPointerTick] = useState(false);
  const [wheelImgReady, setWheelImgReady] = useState(false);
  const [wheelImgError, setWheelImgError] = useState(false);

  const spinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tickTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const currencyRef = useRef<HTMLDivElement | null>(null);

  const betSteps = currencyInfo.betSteps;
  const safeBetIndex = Math.min(betIndex, betSteps.length - 1);
  const bet = betSteps[safeBetIndex];

  const formatMoney = useCallback(
    (amount: number) =>
      `${amount.toLocaleString("ru-RU", {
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
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
      tickTimersRef.current.forEach(clearTimeout);
    };
  }, []);

  const triggerSparks = useCallback((isJackpot: boolean) => {
    const colors = ["#FCEE09", "#00F0FF", "#FF0055", "#ffffff"];
    const count = isJackpot ? 36 : 20;
    const batch: SparkParticle[] = Array.from({ length: count }, (_, i) => ({
      id: Date.now() + i,
      x: 50,
      y: 45,
      angle: (360 / count) * i + (Math.random() - 0.5) * 18,
      dist: 90 + Math.random() * (isJackpot ? 130 : 85),
      color: colors[i % colors.length],
      size: isJackpot ? 7 + Math.random() * 5 : 5 + Math.random() * 4,
    }));
    setSparks(batch);
    setTimeout(() => setSparks([]), 1200);
  }, []);

  const handleSpin = useCallback(() => {
    if (isSpinning) return;

    if (balance < bet) {
      setStatusBanner("Недостаточно средств на балансе");
      setDepositModalOpen(true);
      return;
    }

    if (!deductBalance(bet, "bet")) return;

    const activeOverclock = overclockArmed;
    const targetIdx = pickWeightedSliceIndex();
    const targetSlice = CYBER_SLICES[targetIdx];

    // Slice i spans [i*30 - 15, i*30 + 15], center at (i*30 + WHEEL_ART_OFFSET_DEG)° clockwise from 12 o'clock.
    // To land slice center under top 12 o'clock pointer (0°), wheel rotation mod 360 must equal (360 - sliceCenterDeg).
    const jitter = (Math.random() - 0.5) * 12;
    const sliceCenterDeg = targetIdx * SLICE_ANGLE + WHEEL_ART_OFFSET_DEG;
    const desiredMod = (360 - sliceCenterDeg + jitter + 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (desiredMod - currentMod + 360) % 360;
    const fullSpins = (turboMode ? 5 : 8) * 360;
    const nextRotation = rotation + fullSpins + delta;
    const durationMs = turboMode ? 2100 : 4500;

    setIsSpinning(true);
    setWinningIdx(null);
    setLastWin(0);
    setStatusBanner(activeOverclock ? "⚡ OVERCLOCK x2 АКТИВЕН!" : "");
    setRotation(nextRotation);

    // Schedule realistic decelerating cyber ticks
    tickTimersRef.current.forEach(clearTimeout);
    tickTimersRef.current = [];
    const tickCount = turboMode ? 16 : 30;
    for (let i = 0; i < tickCount; i++) {
      const progress = i / tickCount;
      // Ease-out spacing matches cubic-bezier wheel deceleration
      const tMs = Math.round(Math.pow(progress, 1.85) * (durationMs - 140));
      const tid = setTimeout(() => {
        setPointerTick(true);
        setTimeout(() => setPointerTick(false), 60);
        if (soundEnabled) {
          playCyberTone(280 + (1 - progress) * 440, 0.045, "triangle", 0.035);
        }
      }, tMs);
      tickTimersRef.current.push(tid);
    }

    spinTimerRef.current = setTimeout(() => {
      setIsSpinning(false);
      setWinningIdx(targetIdx);

      const effectiveMult =
        targetSlice.multiplier > 0 && activeOverclock
          ? round2(targetSlice.multiplier * 2)
          : targetSlice.multiplier;
      const winAmount = round2(bet * effectiveMult);

      // Consume previous overclock; arm new overclock if landed on OVERCLOCK slice
      setOverclockArmed(targetSlice.kind === "overclock");

      setLastWin(winAmount);
      if (winAmount > 0) {
        addBalance(winAmount);
        triggerSparks(targetSlice.kind === "jackpot" || effectiveMult >= 10);
        if (soundEnabled) {
          playCyberTone(587.33, 0.16, "triangle", 0.075);
          setTimeout(() => playCyberTone(880, 0.2, "sine", 0.08), 110);
          if (targetSlice.kind === "jackpot" || effectiveMult >= 10) {
            setTimeout(() => playCyberTone(1174.66, 0.32, "sawtooth", 0.075), 220);
          }
        }
        setStatusBanner(
          targetSlice.kind === "jackpot"
            ? `JACKPOT ${effectiveMult}x • +${formatMoney(winAmount)}`
            : targetSlice.kind === "overclock"
            ? `OVERCLOCK ${effectiveMult}x • +${formatMoney(winAmount)} (след. спин ×2!)`
            : `ВЫИГРЫШ ${effectiveMult}x • +${formatMoney(winAmount)}`
        );
      } else {
        if (soundEnabled) playCyberTone(150, 0.18, "sawtooth", 0.04);
        setStatusBanner("0x — Попробуйте ещё раз!");
      }

      recordSpinStats(winAmount, game.title, game.slug);

      setHistory((prev) => [
        {
          id: `${Date.now()}-${Math.random()}`,
          label: `${effectiveMult}x`,
          multiplier: effectiveMult,
          overclocked: activeOverclock && targetSlice.multiplier > 0,
          kind: targetSlice.kind,
        },
        ...prev.slice(0, 9),
      ]);
    }, durationMs);
  }, [
    isSpinning,
    balance,
    bet,
    deductBalance,
    setDepositModalOpen,
    overclockArmed,
    rotation,
    turboMode,
    soundEnabled,
    addBalance,
    triggerSparks,
    formatMoney,
    recordSpinStats,
    game.title,
    game.slug,
  ]);

  // Spacebar spin shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && !showRules && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSpin, showRules]);

  const wheelTransition = useMemo(
    () =>
      isSpinning
        ? `transform ${turboMode ? "2.1s" : "4.5s"} cubic-bezier(0.12, 0.85, 0.18, 1)`
        : "none",
    [isSpinning, turboMode]
  );

  return (
    <div className="relative flex h-dvh max-h-dvh w-full flex-col justify-between overflow-hidden bg-[#040610] text-slate-100 select-none">
      {/* Futuristic Night City Cyber Neon Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 18%, rgba(0,240,255,0.20) 0%, transparent 45%), radial-gradient(circle at 18% 82%, rgba(255,0,85,0.22) 0%, transparent 45%), radial-gradient(circle at 85% 78%, rgba(252,238,9,0.16) 0%, transparent 45%), linear-gradient(180deg, #050816 0%, #09061a 52%, #04050e 100%)",
        }}
      />
      {/* Subtle Cyber Perspective Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(0,240,255,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,0,85,0.14) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />

      {/* Top Navigation & Rules Bar */}
      <header className="relative z-20 shrink-0 flex items-center justify-between gap-2 border-b border-[#00F0FF]/25 bg-[#050817]/85 px-2.5 py-2 sm:px-5 backdrop-blur-md">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#00F0FF]/45 bg-[#0a132b] px-2.5 sm:px-3 text-xs font-black text-[#00F0FF] transition hover:border-[#FCEE09] hover:text-[#FCEE09]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Каталог</span>
          </Link>
          <h1 className="truncate text-sm sm:text-lg font-black uppercase tracking-[0.14em] text-[#FCEE09] drop-shadow-[0_0_12px_rgba(252,238,9,0.55)]">
            CYBER SPIN 2077
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label="Звук"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#00F0FF]/40 bg-[#0a132b] text-[#00F0FF] transition hover:border-[#FCEE09] cursor-pointer"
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
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#FF0055]/60 bg-[#FF0055]/15 px-2.5 sm:px-3 text-[11px] sm:text-xs font-black uppercase tracking-wider text-[#ff7ab6] transition hover:bg-[#FF0055]/25 hover:text-white cursor-pointer"
          >
            <Info className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Правила игры</span>
          </button>
        </div>
      </header>

      {/* Last 10 Results History Strip */}
      <div className="relative z-20 shrink-0 mx-auto flex w-full max-w-2xl items-center justify-center gap-1.5 px-3 pt-1.5 overflow-x-auto">
        <span className="shrink-0 text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
          История:
        </span>
        {history.length === 0 ? (
          <span className="text-[11px] font-semibold text-slate-500">
            Сделайте первый спин
          </span>
        ) : (
          history.map((item) => (
            <span
              key={item.id}
              className={`shrink-0 rounded-lg border px-2 py-0.5 text-[11px] font-black tabular-nums ${
                item.kind === "jackpot"
                  ? "border-[#FCEE09] bg-[#FF0055]/35 text-[#FCEE09] shadow-[0_0_12px_rgba(255,0,85,0.65)]"
                  : item.kind === "overclock"
                  ? "border-[#FF0055] bg-[#FF0055]/20 text-[#ff8ac0]"
                  : item.kind === "high"
                  ? "border-[#00F0FF] bg-[#00F0FF]/20 text-[#00F0FF]"
                  : item.multiplier > 0
                  ? "border-[#FCEE09]/55 bg-[#FCEE09]/15 text-[#FCEE09]"
                  : "border-slate-700 bg-slate-900/80 text-slate-400"
              }`}
            >
              {item.label}
              {item.overclocked ? "⚡" : ""}
            </span>
          ))
        )}
      </div>

      {/* Center Stage: 12-Slice Cyberpunk Neon Wheel */}
      <main className="relative z-10 flex flex-1 min-h-0 w-full flex-col items-center justify-center px-3 py-1 overflow-hidden">
        {/* Active Overclock / Win Status Pill */}
        <div className="mb-1.5 flex h-7 shrink-0 items-center justify-center">
          {statusBanner ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FCEE09]/80 bg-[#080d22]/95 px-3.5 py-1 text-xs font-black text-[#FCEE09] shadow-[0_0_22px_rgba(252,238,9,0.4)]">
              <Sparkles className="h-3.5 w-3.5 text-[#00F0FF]" />
              <span>{statusBanner}</span>
            </div>
          ) : overclockArmed ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FF0055] bg-[#FF0055]/25 px-3.5 py-1 text-xs font-black text-[#ff99c8] animate-pulse">
              <Zap className="h-3.5 w-3.5 text-[#FCEE09]" />
              <span>OVERCLOCK ×2 ЗАРЯЖЕН НА СЛЕДУЮЩИЙ СПИН!</span>
            </div>
          ) : null}
        </div>

        {/* Responsive Square Container for Cyber Wheel */}
        <div
          className="relative flex flex-1 min-h-0 w-full max-w-[460px] items-center justify-center"
          style={{ containerType: "size" }}
        >
          <div
            className="relative flex items-center justify-center"
            style={{
              width: "min(96cqw, 96cqh)",
              height: "min(96cqw, 96cqh)",
            }}
          >
            {/* Stationary Pulsing Outer Neon Halo Behind Wheel */}
            <div
              className={`pointer-events-none absolute -inset-3 rounded-full blur-2xl transition-opacity duration-500 ${
                isSpinning
                  ? "cyber-halo-spin bg-gradient-to-tr from-[#00F0FF]/55 via-[#FF0055]/45 to-[#FCEE09]/55"
                  : winningIdx !== null && CYBER_SLICES[winningIdx].multiplier > 0
                  ? "opacity-95 bg-gradient-to-tr from-[#FF0055]/55 via-[#00F0FF]/45 to-[#FCEE09]/60"
                  : "cyber-halo-idle bg-gradient-to-tr from-[#00F0FF]/35 via-[#FF0055]/25 to-[#FCEE09]/30"
              }`}
            />

            {/* Stationary Outer Neon Rim Ring + 24 Blinking/Pulsing Cyber LEDs (independent of wheel spin) */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-2 z-20 rounded-full border-2 transition-colors duration-300 ${
                isSpinning
                  ? "cyber-ring-spin border-[#00F0FF]/90"
                  : winningIdx !== null && CYBER_SLICES[winningIdx].multiplier > 0
                  ? "border-[#FCEE09]/95 shadow-[0_0_28px_rgba(252,238,9,0.75),inset_0_0_18px_rgba(0,240,255,0.45)]"
                  : "cyber-ring-idle border-[#00F0FF]/55"
              }`}
            >
              {Array.from({ length: RIM_LED_COUNT }).map((_, i) => {
                const angleDeg = (360 / RIM_LED_COUNT) * i;
                const rad = ((angleDeg - 90) * Math.PI) / 180;
                const leftPct = 50 + 49.4 * Math.cos(rad);
                const topPct = 50 + 49.4 * Math.sin(rad);
                const ledColor =
                  i % 3 === 0 ? "#FCEE09" : i % 3 === 1 ? "#00F0FF" : "#FF0055";
                const delaySec = isSpinning
                  ? `${(i % 4) * 0.095}s`
                  : `${(i % 2) * 0.8}s`;

                return (
                  <span
                    key={i}
                    className={
                      isSpinning
                        ? "cyber-led-spin absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-2.5 sm:w-2.5"
                        : "cyber-led-idle absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-2.5 sm:w-2.5"
                    }
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      backgroundColor: ledColor,
                      boxShadow: `0 0 8px ${ledColor}, 0 0 14px ${ledColor}`,
                      animationDelay: delaySec,
                    }}
                  />
                );
              })}
            </div>

            {/* Stationary Winning Wedge Glow Highlight directly under 12 o'clock pointer */}
            {winningIdx !== null &&
              !isSpinning &&
              CYBER_SLICES[winningIdx].multiplier > 0 && (
                <svg
                  viewBox="0 0 400 400"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                >
                  <path
                    d={describeSlicePath(200, 200, 178, -15, 15)}
                    fill="rgba(252,238,9,0.18)"
                    stroke="#FCEE09"
                    strokeWidth="2.5"
                    className="animate-pulse"
                  />
                </svg>
              )}

            {/* Top Mechanical Neon Pointer Arrow (Fixed Stationary) */}
            <div
              className={`pointer-events-none absolute -top-3 left-1/2 z-30 -translate-x-1/2 transition-transform duration-75 ${
                pointerTick ? "scale-110 -rotate-6" : "scale-100 rotate-0"
              }`}
            >
              <svg width="40" height="44" viewBox="0 0 38 42" fill="none">
                <path
                  d="M19 40L3 8L19 2L35 8L19 40Z"
                  fill="#FCEE09"
                  stroke="#050816"
                  strokeWidth="2.5"
                />
                <path d="M19 32L10 11L19 7L28 11L19 32Z" fill="#FF0055" />
                <circle cx="19" cy="11" r="3" fill="#00F0FF" />
              </svg>
            </div>

            {/* Cyber Spark / Confetti Burst on Win */}
            {sparks.length > 0 && (
              <div className="pointer-events-none absolute inset-0 z-40 overflow-visible">
                {sparks.map((sp) => {
                  const rad = (sp.angle * Math.PI) / 180;
                  const dx = Math.cos(rad) * sp.dist;
                  const dy = Math.sin(rad) * sp.dist;
                  return (
                    <span
                      key={sp.id}
                      className="absolute rounded-full animate-ping"
                      style={{
                        left: `calc(50% + ${dx}px)`,
                        top: `calc(50% + ${dy}px)`,
                        width: `${sp.size}px`,
                        height: `${sp.size}px`,
                        backgroundColor: sp.color,
                        boxShadow: `0 0 12px ${sp.color}`,
                      }}
                    />
                  );
                })}
              </div>
            )}

            {/* Rotating 12-Slice Cyber Wheel (3D PNG primary + SVG fallback) */}
            <div
              className="relative h-full w-full will-change-transform"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: wheelTransition,
              }}
            >
              {!wheelImgError && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src="/images/cyber-wheel.png"
                  alt="Cyber Spin 2077 Wheel"
                  draggable={false}
                  onLoad={() => setWheelImgReady(true)}
                  onError={() => setWheelImgError(true)}
                  className={`h-full w-full rounded-full object-contain drop-shadow-[0_0_26px_rgba(0,240,255,0.42)] transition-opacity duration-300 ${
                    wheelImgReady ? "opacity-100" : "opacity-0"
                  }`}
                />
              )}

              {/* Fallback SVG Wheel (shown while PNG loads or if PNG fails) */}
              {(!wheelImgReady || wheelImgError) && (
                <svg
                  viewBox="0 0 400 400"
                  className="absolute inset-0 h-full w-full drop-shadow-[0_0_28px_rgba(0,240,255,0.35)]"
                >
                <defs>
                  {CYBER_SLICES.map((s, i) => (
                    <radialGradient
                      key={`grad-${s.id}`}
                      id={`cyber-grad-${i}`}
                      cx="50%"
                      cy="50%"
                      r="65%"
                    >
                      <stop offset="0%" stopColor={s.fillStart} />
                      <stop offset="100%" stopColor={s.fillEnd} />
                    </radialGradient>
                  ))}
                  <radialGradient id="cyber-hub" cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="#1e293b" />
                    <stop offset="65%" stopColor="#090d1f" />
                    <stop offset="100%" stopColor="#02040a" />
                  </radialGradient>
                </defs>

                {/* Metallic Outer Cyber Rim */}
                <circle
                  cx="200"
                  cy="200"
                  r="196"
                  fill="#070c1c"
                  stroke="#00F0FF"
                  strokeWidth="4"
                />
                <circle
                  cx="200"
                  cy="200"
                  r="186"
                  fill="none"
                  stroke="#FCEE09"
                  strokeWidth="1.5"
                  strokeDasharray="8 6"
                  opacity="0.7"
                />

                {/* 12 Slices */}
                {CYBER_SLICES.map((slice, idx) => {
                  const startDeg = idx * SLICE_ANGLE - SLICE_ANGLE / 2;
                  const endDeg = startDeg + SLICE_ANGLE;
                  const midDeg = idx * SLICE_ANGLE;
                  const isWinner = winningIdx === idx && !isSpinning;
                  const textPos = polarToCartesian(200, 200, 128, midDeg);

                  return (
                    <g key={slice.id}>
                      <path
                        d={describeSlicePath(200, 200, 180, startDeg, endDeg)}
                        fill={`url(#cyber-grad-${idx})`}
                        stroke={isWinner ? "#FCEE09" : "#00F0FF"}
                        strokeWidth={isWinner ? "4" : "1.4"}
                        opacity={isWinner ? "1" : "0.95"}
                      />
                      {isWinner && (
                        <path
                          d={describeSlicePath(200, 200, 180, startDeg, endDeg)}
                          fill="rgba(252,238,9,0.22)"
                        />
                      )}
                      <g
                        transform={`translate(${textPos.x}, ${textPos.y}) rotate(${midDeg})`}
                      >
                        <text
                          x="0"
                          y={slice.subLabel ? "-3" : "5"}
                          textAnchor="middle"
                          fill={slice.textColor}
                          fontSize={slice.subLabel ? "17" : "19"}
                          fontWeight="900"
                          style={{
                            filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.95))",
                          }}
                        >
                          {slice.label}
                        </text>
                        {slice.subLabel && (
                          <text
                            x="0"
                            y="12"
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="7.5"
                            fontWeight="900"
                            letterSpacing="0.8"
                          >
                            {slice.subLabel}
                          </text>
                        )}
                      </g>
                    </g>
                  );
                })}

                {/* 12 Rim Neon LEDs */}
                {CYBER_SLICES.map((s, idx) => {
                  const led = polarToCartesian(200, 200, 189, idx * SLICE_ANGLE);
                  const ledColor =
                    idx % 3 === 0 ? "#FCEE09" : idx % 3 === 1 ? "#00F0FF" : "#FF0055";
                  return (
                    <circle
                      key={`led-${s.id}`}
                      cx={led.x}
                      cy={led.y}
                      r="3.6"
                      fill={ledColor}
                    />
                  );
                })}

                {/* Center Cyber Hub */}
                <circle
                  cx="200"
                  cy="200"
                  r="42"
                  fill="url(#cyber-hub)"
                  stroke="#FCEE09"
                  strokeWidth="3"
                />
                <circle
                  cx="200"
                  cy="200"
                  r="33"
                  fill="none"
                  stroke="#00F0FF"
                  strokeWidth="1.5"
                  opacity="0.8"
                />
                <text
                  x="200"
                  y="197"
                  textAnchor="middle"
                  fill="#FCEE09"
                  fontSize="11"
                  fontWeight="900"
                  letterSpacing="1.5"
                >
                  CYBER
                </text>
                <text
                  x="200"
                  y="211"
                  textAnchor="middle"
                  fill="#00F0FF"
                  fontSize="11"
                  fontWeight="900"
                  letterSpacing="1.5"
                >
                  2077
                </text>
              </svg>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Control Panel (Russian UI: Bet selector, START/SPIN, Balance, Win, Turbo) */}
      <footer className="relative z-20 shrink-0 border-t border-[#00F0FF]/25 bg-[#050817]/92 px-3 py-2.5 sm:px-6 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
          {/* Action Row: TURBO | СТАРТ / КРУТИТЬ | Quick Bet */}
          <div className="flex items-center justify-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={() => setTurboMode((v) => !v)}
              className={`flex h-11 min-w-[76px] items-center justify-center gap-1 rounded-xl border px-3 text-xs font-black uppercase tracking-wider transition active:scale-95 cursor-pointer ${
                turboMode
                  ? "border-[#00F0FF] bg-[#00F0FF] text-slate-950 shadow-[0_0_18px_rgba(0,240,255,0.65)]"
                  : "border-[#00F0FF]/40 bg-[#0b132b] text-[#00F0FF] hover:border-[#00F0FF]"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>TURBO</span>
            </button>

            <button
              type="button"
              disabled={isSpinning}
              onClick={handleSpin}
              className="relative flex h-12 sm:h-14 flex-1 max-w-[260px] items-center justify-center gap-2 rounded-2xl border-2 border-[#FCEE09] bg-gradient-to-r from-[#FCEE09] via-[#facc15] to-[#00F0FF] px-6 text-sm sm:text-base font-black uppercase tracking-[0.14em] text-slate-950 shadow-[0_0_28px_rgba(252,238,9,0.5)] transition hover:brightness-110 active:scale-[0.97] disabled:opacity-55 cursor-pointer"
            >
              <span>{isSpinning ? "ВРАЩЕНИЕ..." : "СТАРТ / КРУТИТЬ"}</span>
            </button>
          </div>

          {/* Info Row: БАЛАНС (left) | СТАВКА -/+ (center) | ВЫИГРЫШ (right) */}
          <div className="grid grid-cols-3 items-end gap-2">
            {/* Balance + Currency Selector */}
            <div ref={currencyRef} className="relative flex flex-col items-start">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                БАЛАНС
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setDepositModalOpen(true)}
                  className="text-left text-sm sm:text-base font-black tabular-nums text-[#FCEE09] cursor-pointer"
                >
                  {formatMoney(balance)}
                </button>
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={() => setCurrencyMenuOpen((v) => !v)}
                  className="flex items-center rounded px-1 py-0.5 text-[10px] font-black text-[#00F0FF] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                >
                  <span>{currency}</span>
                  <ChevronDown className="h-3 w-3" />
                </button>
              </div>
              {currencyMenuOpen && (
                <div className="absolute bottom-[calc(100%+8px)] left-0 z-50 w-40 overflow-hidden rounded-xl border border-[#00F0FF]/40 bg-[#080e24]/98 p-1 shadow-2xl">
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
                          ? "bg-[#00F0FF]/20 text-[#00F0FF]"
                          : "text-slate-200 hover:bg-white/5"
                      }`}
                    >
                      <span>
                        {item.code} ({item.symbol})
                      </span>
                      {item.code === currency && (
                        <Check className="h-3.5 w-3.5 text-[#FCEE09]" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bet Selector */}
            <div className="flex flex-col items-center">
              <span className="mb-0.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                СТАВКА
              </span>
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  disabled={isSpinning || safeBetIndex <= 0}
                  onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                  aria-label="Уменьшить ставку"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#00F0FF]/45 bg-[#0a132b] text-[#00F0FF] disabled:opacity-35 cursor-pointer"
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
                  disabled={isSpinning || safeBetIndex >= betSteps.length - 1}
                  onClick={() => setBetIndex((i) => Math.min(betSteps.length - 1, i + 1))}
                  aria-label="Увеличить ставку"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#00F0FF]/45 bg-[#0a132b] text-[#00F0FF] disabled:opacity-35 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Win Readout */}
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                ВЫИГРЫШ
              </span>
              <p
                className={`text-sm sm:text-base font-black tabular-nums ${
                  lastWin > 0 ? "text-[#00F0FF]" : "text-slate-200"
                }`}
              >
                {formatMoney(lastWin)}
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Rules Modal («Правила игры») */}
      {showRules && (
        <div
          onClick={() => setShowRules(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[86dvh] overflow-y-auto rounded-2xl border border-[#00F0FF]/50 bg-[#080d22] p-5 space-y-4 shadow-[0_0_50px_rgba(0,240,255,0.25)]"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-[#FCEE09]">
                ПРАВИЛА ИГРЫ — CYBER SPIN 2077
              </h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-slate-300">
              Выберите размер ставки и нажмите <strong className="text-[#FCEE09]">«СТАРТ / КРУТИТЬ»</strong>.
              12-секторный неоновый кибер-чарх раскручивается и останавливается под верхним указателем.
              Выигрыш мгновенно зачисляется на ваш баланс в выбранной валюте ({currency}).
            </p>

            <div className="space-y-2">
              <p className="text-xs font-black uppercase tracking-wider text-[#00F0FF]">
                Секторы и множители (12 делений):
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center justify-between rounded-xl border border-[#FF0055]/60 bg-[#FF0055]/15 px-3 py-2">
                  <span className="font-black text-[#FCEE09]">25x JACKPOT</span>
                  <span className="text-[11px] font-bold text-white">1 сектор</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#FF0055]/50 bg-[#FF0055]/10 px-3 py-2">
                  <span className="font-black text-[#ff8ac0]">2x OVERCLOCK</span>
                  <span className="text-[11px] font-bold text-white">1 сектор</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#FCEE09]/50 bg-[#FCEE09]/10 px-3 py-2">
                  <span className="font-black text-[#FCEE09]">10x</span>
                  <span className="text-[11px] font-bold text-slate-200">1 сектор</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#00F0FF]/50 bg-[#00F0FF]/10 px-3 py-2">
                  <span className="font-black text-[#00F0FF]">5x</span>
                  <span className="text-[11px] font-bold text-slate-200">1 сектор</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-purple-400/40 bg-purple-500/10 px-3 py-2">
                  <span className="font-black text-pink-200">2x</span>
                  <span className="text-[11px] font-bold text-slate-200">1 сектор</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#FCEE09]/35 bg-[#FCEE09]/10 px-3 py-2">
                  <span className="font-black text-[#FCEE09]">1.5x</span>
                  <span className="text-[11px] font-bold text-slate-200">2 сектора</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#00F0FF]/35 bg-[#00F0FF]/10 px-3 py-2">
                  <span className="font-black text-[#00F0FF]">1.2x</span>
                  <span className="text-[11px] font-bold text-slate-200">2 сектора</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2">
                  <span className="font-black text-slate-400">0x</span>
                  <span className="text-[11px] font-bold text-slate-400">3 сектора</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#FF0055]/45 bg-[#FF0055]/10 p-3 text-xs text-slate-200 space-y-1">
              <p className="font-black text-[#ff8ac0]">⚡ Спецсектор 2x OVERCLOCK</p>
              <p className="text-[11px] text-slate-300">
                Моментально выплачивает <strong>2x</strong> от ставки и заряжает режим{" "}
                <strong className="text-[#FCEE09]">OVERCLOCK</strong> на следующий спин:
                любой выигрышный множитель на следующем вращении удваивается (вплоть до{" "}
                <strong className="text-[#FCEE09]">50x</strong> при попадании на 25x JACKPOT)!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Lightweight GPU-composited neon pulse/blink keyframes (opacity & box-shadow/filter only) */}
      <style jsx>{`
        @keyframes cyberLedBlinkIdle {
          0%, 100% {
            opacity: 0.32;
            filter: brightness(0.85);
          }
          50% {
            opacity: 1;
            filter: brightness(1.35);
          }
        }
        @keyframes cyberLedBlinkSpin {
          0%, 100% {
            opacity: 0.22;
            filter: brightness(0.8);
          }
          50% {
            opacity: 1;
            filter: brightness(1.6);
          }
        }
        @keyframes cyberRingPulseIdle {
          0%, 100% {
            opacity: 0.72;
            box-shadow: 0 0 14px rgba(0, 240, 255, 0.35), inset 0 0 10px rgba(255, 0, 85, 0.2);
          }
          50% {
            opacity: 1;
            box-shadow: 0 0 24px rgba(0, 240, 255, 0.65), inset 0 0 16px rgba(252, 238, 9, 0.3);
          }
        }
        @keyframes cyberRingPulseSpin {
          0%, 100% {
            opacity: 0.85;
            box-shadow: 0 0 22px rgba(0, 240, 255, 0.75), 0 0 38px rgba(255, 0, 85, 0.45);
          }
          50% {
            opacity: 1;
            box-shadow: 0 0 34px rgba(252, 238, 9, 0.85), 0 0 54px rgba(0, 240, 255, 0.65);
          }
        }
        @keyframes cyberHaloPulseIdle {
          0%, 100% {
            opacity: 0.45;
          }
          50% {
            opacity: 0.72;
          }
        }
        @keyframes cyberHaloPulseSpin {
          0%, 100% {
            opacity: 0.65;
          }
          50% {
            opacity: 0.98;
          }
        }
        .cyber-led-idle {
          animation: cyberLedBlinkIdle 1.6s ease-in-out infinite;
        }
        .cyber-led-spin {
          animation: cyberLedBlinkSpin 0.38s ease-in-out infinite;
        }
        .cyber-ring-idle {
          animation: cyberRingPulseIdle 2.2s ease-in-out infinite;
        }
        .cyber-ring-spin {
          animation: cyberRingPulseSpin 0.55s ease-in-out infinite;
        }
        .cyber-halo-idle {
          animation: cyberHaloPulseIdle 2.6s ease-in-out infinite;
        }
        .cyber-halo-spin {
          animation: cyberHaloPulseSpin 0.65s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
