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
  RotateCcw,
} from "lucide-react";
import { type GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

type DragonStop = "RED" | "GREEN" | "BLUE" | "BLANK";
type SpinSpeed = "normal" | "fast" | "turbo";

interface DragonTier {
  id: "RED" | "GREEN" | "BLUE" | "ANY";
  name: string;
  shortName: string;
  multiplier: number;
  image: string;
  accentText: string;
  accentGlow: string;
  borderGlow: string;
}

const DRAGON_TIERS: DragonTier[] = [
  {
    id: "RED",
    name: "Красный дракон",
    shortName: "3× Красный",
    multiplier: 100,
    image: "/symbols/dragons-fortune/dragon_red.png",
    accentText: "text-rose-300",
    accentGlow: "drop-shadow-[0_0_14px_rgba(244,63,94,0.65)]",
    borderGlow: "border-rose-400/75 bg-rose-500/20 shadow-[0_0_20px_rgba(244,63,94,0.35)]",
  },
  {
    id: "GREEN",
    name: "Зелёный дракон",
    shortName: "3× Зелёный",
    multiplier: 50,
    image: "/symbols/dragons-fortune/dragon_green.png",
    accentText: "text-emerald-300",
    accentGlow: "drop-shadow-[0_0_14px_rgba(16,185,129,0.65)]",
    borderGlow: "border-emerald-400/75 bg-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.35)]",
  },
  {
    id: "BLUE",
    name: "Синий дракон",
    shortName: "3× Синий",
    multiplier: 25,
    image: "/symbols/dragons-fortune/dragon_blue.png",
    accentText: "text-sky-300",
    accentGlow: "drop-shadow-[0_0_14px_rgba(56,189,248,0.65)]",
    borderGlow: "border-sky-400/75 bg-sky-500/20 shadow-[0_0_20px_rgba(56,189,248,0.35)]",
  },
  {
    id: "ANY",
    name: "Любой дракон",
    shortName: "3× Любой",
    multiplier: 5,
    image: "/symbols/dragons-fortune/dragon_silver.png",
    accentText: "text-amber-200",
    accentGlow: "drop-shadow-[0_0_14px_rgba(251,191,36,0.55)]",
    borderGlow: "border-amber-400/75 bg-amber-500/20 shadow-[0_0_20px_rgba(251,191,36,0.35)]",
  },
];

const DRAGON_IMG: Record<Exclude<DragonStop, "BLANK">, string> = {
  RED: "/symbols/dragons-fortune/dragon_red.png",
  GREEN: "/symbols/dragons-fortune/dragon_green.png",
  BLUE: "/symbols/dragons-fortune/dragon_blue.png",
};

const DRAGON_LABEL: Record<Exclude<DragonStop, "BLANK">, string> = {
  RED: "Красный дракон",
  GREEN: "Зелёный дракон",
  BLUE: "Синий дракон",
};

const BET_STEPS_BY_CURRENCY: Record<string, number[]> = {
  USD: [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100],
  AZN: [0.35, 0.85, 1.7, 3.4, 8.5, 17, 34, 85, 170],
  RUB: [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000],
};

// Balanced center-line stop generator (classic 3-reel 1-line volatility: ~7.95% hit rate)
function rollCenterStop(): DragonStop {
  const r = Math.random();
  if (r < 0.07) return "RED";
  if (r < 0.20) return "GREEN";
  if (r < 0.43) return "BLUE";
  return "BLANK";
}

// Neighboring visual stop (top/bottom rows for authentic 3x3 reel strip appearance)
function rollNeighborStop(center: DragonStop): DragonStop {
  // Classic mechanical slot feel: if center is BLANK, neighbor is frequently a dragon; if center is a dragon, neighbor is frequently BLANK
  if (center === "BLANK") {
    const r = Math.random();
    if (r < 0.24) return "RED";
    if (r < 0.52) return "GREEN";
    if (r < 0.84) return "BLUE";
    return "BLANK";
  }
  const r = Math.random();
  if (r < 0.72) return "BLANK";
  if (r < 0.82) return "RED";
  if (r < 0.91) return "GREEN";
  return "BLUE";
}

function generateGrid(): [DragonStop, DragonStop, DragonStop][] {
  // Returns 3 columns (reels), each with [top, center, bottom]
  return [0, 1, 2].map(() => {
    const center = rollCenterStop();
    const top = rollNeighborStop(center);
    const bottom = rollNeighborStop(center);
    return [top, center, bottom] as [DragonStop, DragonStop, DragonStop];
  });
}

function evaluateCenterLine(
  reels: [DragonStop, DragonStop, DragonStop][]
): {
  tier: "RED" | "GREEN" | "BLUE" | "ANY" | null;
  multiplier: number;
  label: string;
} {
  const c0 = reels[0][1];
  const c1 = reels[1][1];
  const c2 = reels[2][1];

  if (c0 === "BLANK" || c1 === "BLANK" || c2 === "BLANK") {
    return { tier: null, multiplier: 0, label: "" };
  }
  if (c0 === "RED" && c1 === "RED" && c2 === "RED") {
    return { tier: "RED", multiplier: 100, label: "3× КРАСНЫЙ ДРАКОН" };
  }
  if (c0 === "GREEN" && c1 === "GREEN" && c2 === "GREEN") {
    return { tier: "GREEN", multiplier: 50, label: "3× ЗЕЛЁНЫЙ ДРАКОН" };
  }
  if (c0 === "BLUE" && c1 === "BLUE" && c2 === "BLUE") {
    return { tier: "BLUE", multiplier: 25, label: "3× СИНИЙ ДРАКОН" };
  }
  return { tier: "ANY", multiplier: 5, label: "3× ЛЮБОЙ ДРАКОН" };
}

function playDragonTone(
  freq: number,
  duration = 0.08,
  volume = 0.04,
  type: OscillatorType = "triangle"
) {
  if (typeof window === "undefined") return;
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
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
    setTimeout(() => ctx.close().catch(() => {}), duration * 1000 + 80);
  } catch {
    // ignore audio block
  }
}

export default function DragonsFortuneSlot({ game }: { game: GameItem }) {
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
    setAuthModalOpen,
  } = useCasino();

  const [reels, setReels] = useState<[DragonStop, DragonStop, DragonStop][]>([
    ["BLANK", "RED", "BLANK"],
    ["GREEN", "GREEN", "BLANK"],
    ["BLANK", "BLUE", "RED"],
  ]);
  const [spinningReels, setSpinningReels] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const [bouncingReels, setBouncingReels] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const [isSpinning, setIsSpinning] = useState(false);

  const [betIndex, setBetIndex] = useState(2); // default 1.00 USD equivalent
  const [lastWin, setLastWin] = useState(0);
  const [winningTier, setWinningTier] = useState<"RED" | "GREEN" | "BLUE" | "ANY" | null>(
    null
  );
  const [statusMessage, setStatusMessage] = useState(
    "Соберите 3 дракона на центральной линии выплат!"
  );

  const [soundOn, setSoundOn] = useState(true);
  const [speed, setSpeed] = useState<SpinSpeed>("normal");
  const [autoSpin, setAutoSpin] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);

  const spaceHeldRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const betOptions = useMemo(
    () => BET_STEPS_BY_CURRENCY[currency] ?? BET_STEPS_BY_CURRENCY.USD,
    [currency]
  );

  const currentBet = betOptions[betIndex] ?? betOptions[0];

  const formatMoney = useCallback(
    (amount: number) =>
      `${amount.toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} ${currencyInfo.symbol}`,
    [currencyInfo.symbol]
  );

  // Close currency dropdown on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCurrencyMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, []);

  const handleSpin = useCallback(() => {
    if (isSpinning) return;

    if (!user.isLoggedIn) {
      setAutoSpin(false);
      setStatusMessage("Войдите в аккаунт, чтобы начать игру.");
      setAuthModalOpen(true);
      return;
    }

    const ok = deductBalance(currentBet, "bet");
    if (!ok) {
      setAutoSpin(false);
      setStatusMessage("Недостаточно средств на балансе. Пополните счёт.");
      setDepositModalOpen(true);
      return;
    }

    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    setIsSpinning(true);
    setWinningTier(null);
    setLastWin(0);
    setStatusMessage("Барабаны вращаются...");
    setSpinningReels([true, true, true]);
    setBouncingReels([false, false, false]);

    if (soundOn) playDragonTone(280, 0.09, 0.045, "sine");

    const finalReels = generateGrid();
    const effectiveSpeed: SpinSpeed = spaceHeldRef.current ? "turbo" : speed;

    const stopDelays =
      effectiveSpeed === "turbo"
        ? [170, 290, 410]
        : effectiveSpeed === "fast"
        ? [300, 480, 660]
        : [520, 820, 1140];

    [0, 1, 2].forEach((colIdx) => {
      const t = setTimeout(() => {
        setReels((prev) => {
          const next = [...prev] as [DragonStop, DragonStop, DragonStop][];
          next[colIdx] = finalReels[colIdx];
          return next;
        });
        setSpinningReels((prev) => {
          const next = [...prev] as [boolean, boolean, boolean];
          next[colIdx] = false;
          return next;
        });
        setBouncingReels((prev) => {
          const next = [...prev] as [boolean, boolean, boolean];
          next[colIdx] = true;
          return next;
        });
        if (soundOn) playDragonTone(210 + colIdx * 65, 0.07, 0.05, "triangle");

        const clearBounce = setTimeout(() => {
          setBouncingReels((prev) => {
            const next = [...prev] as [boolean, boolean, boolean];
            next[colIdx] = false;
            return next;
          });
        }, 280);
        timersRef.current.push(clearBounce);

        // Final reel settled -> evaluate center payline
        if (colIdx === 2) {
          const evalRes = evaluateCenterLine(finalReels);
          if (evalRes.tier && evalRes.multiplier > 0) {
            const winAmount = Number((currentBet * evalRes.multiplier).toFixed(2));
            addBalance(winAmount);
            recordSpinStats(winAmount, game.title, game.slug);
            setLastWin(winAmount);
            setWinningTier(evalRes.tier);
            setStatusMessage(
              `ПОБЕДА! ${evalRes.label} (${evalRes.multiplier}×) • +${formatMoney(
                winAmount
              )}`
            );
            if (soundOn) {
              playDragonTone(523, 0.14, 0.06, "triangle");
              const t2 = setTimeout(() => playDragonTone(659, 0.14, 0.06, "triangle"), 100);
              const t3 = setTimeout(() => playDragonTone(784, 0.24, 0.07, "triangle"), 200);
              timersRef.current.push(t2, t3);
            }
          } else {
            recordSpinStats(0, game.title, game.slug);
            setStatusMessage("Попробуйте ещё раз — 3 дракона по центру приносят выигрыш!");
          }
          setIsSpinning(false);
        }
      }, stopDelays[colIdx]);
      timersRef.current.push(t);
    });
  }, [
    isSpinning,
    user.isLoggedIn,
    currentBet,
    deductBalance,
    addBalance,
    recordSpinStats,
    game.title,
    game.slug,
    soundOn,
    speed,
    formatMoney,
    setAuthModalOpen,
    setDepositModalOpen,
  ]);

  // Auto-spin loop
  useEffect(() => {
    if (!autoSpin || isSpinning) return;
    const delay = speed === "turbo" ? 320 : speed === "fast" ? 550 : 900;
    const t = setTimeout(() => {
      handleSpin();
    }, delay);
    return () => clearTimeout(t);
  }, [autoSpin, isSpinning, speed, handleSpin]);

  // Keyboard support: Space / Enter to spin, hold Space for Turbo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (rulesOpen) {
        if (e.key === "Escape") setRulesOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (e.code === "Space" && e.repeat) {
          spaceHeldRef.current = true;
        }
        if (!isSpinning) {
          handleSpin();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        spaceHeldRef.current = false;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [isSpinning, handleSpin, rulesOpen]);

  const cycleSpeed = () => {
    setSpeed((prev) =>
      prev === "normal" ? "fast" : prev === "fast" ? "turbo" : "normal"
    );
  };

  const speedLabel =
    speed === "turbo" ? "Турбо" : speed === "fast" ? "Быстрый" : "Обычный";

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#070b1a] text-slate-100 select-none">
      {/* Ambient Royal Navy & Antique Gold Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background:
            "radial-gradient(circle at 50% 25%, rgba(251,191,36,0.13) 0%, rgba(15,29,66,0.65) 40%, #070b1a 82%)",
        }}
      />

      {/* Top Slim Navigation & Balance Bar */}
      <header className="relative z-20 flex h-14 sm:h-16 w-full items-center justify-between gap-2 border-b border-amber-400/20 bg-[#080e22]/90 px-3 sm:px-5 backdrop-blur-xl">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/30 bg-[#0e1938] px-3 text-xs font-extrabold text-amber-200 transition hover:border-amber-300 hover:bg-amber-400/15"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Каталог</span>
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-xs sm:text-base font-black uppercase tracking-wider bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
              DRAGON&apos;S FORTUNE
            </h1>
            <p className="hidden sm:block text-[10px] font-semibold text-slate-400">
              Классический слот 3×3 • 1 линия выплат • RTP {game.rtp}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Currency Switcher */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setCurrencyMenuOpen((v) => !v)}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/30 bg-[#0e1938] px-2.5 text-xs font-black text-amber-300 transition hover:border-amber-300 cursor-pointer"
            >
              <Wallet className="h-3.5 w-3.5 text-amber-400" />
              <span className="tabular-nums">{formatMoney(balance)}</span>
              <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
            </button>
            {currencyMenuOpen && (
              <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-44 rounded-2xl border border-amber-400/35 bg-[#0b132a]/95 p-1.5 shadow-2xl backdrop-blur-xl">
                {CURRENCY_LIST.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setCurrency(item.code);
                      setCurrencyMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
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
            className="hidden sm:inline-flex h-9 items-center justify-center rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-3.5 text-[11px] font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 cursor-pointer"
          >
            Депозит
          </button>
        </div>
      </header>

      {/* Center Stage: Left Paytable + Center 3x3 Reels */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-3 sm:gap-5 px-3 py-3 sm:px-5 sm:py-5">
        <div className="grid w-full grid-cols-1 items-stretch gap-3 sm:gap-5 lg:grid-cols-[260px_1fr]">
          {/* LEFT: Compact Vertical Dragon Paytable (4 tiers dynamically scaled by bet) */}
          <aside className="order-2 lg:order-1 flex flex-col justify-between rounded-3xl border-2 border-amber-500/45 bg-gradient-to-b from-[#101c3d]/95 via-[#0b132b]/95 to-[#080d1f]/95 p-3 sm:p-4 shadow-[0_18px_50px_rgba(0,0,0,0.65),inset_0_0_24px_rgba(251,191,36,0.08)]">
            <div className="mb-2 flex items-center justify-between border-b border-amber-400/20 pb-2">
              <span className="text-[11px] font-black uppercase tracking-widest text-amber-300">
                Таблица выплат
              </span>
              <span className="rounded-md bg-amber-400/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-200">
                1 линия
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-2.5 flex-1">
              {DRAGON_TIERS.map((tier) => {
                const isWinner = winningTier === tier.id;
                const payout = currentBet * tier.multiplier;
                return (
                  <div
                    key={tier.id}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-2.5 py-2 transition-all duration-300 ${
                      isWinner
                        ? `${tier.borderGlow} scale-[1.03]`
                        : "border-amber-400/20 bg-[#070e22]/85"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <div className="flex items-center -space-x-2 shrink-0">
                        {[0, 1, 2].map((i) => (
                          <img
                            key={i}
                            src={tier.image}
                            alt={tier.name}
                            draggable={false}
                            className={`h-7 w-7 sm:h-8 sm:w-8 object-contain ${tier.accentGlow}`}
                          />
                        ))}
                      </div>
                      <div className="min-w-0 pl-1">
                        <p
                          className={`truncate text-[10px] sm:text-[11px] font-black uppercase leading-tight ${tier.accentText}`}
                        >
                          {tier.id === "ANY" ? "ЛЮБОЙ ДРАКОН" : tier.shortName}
                        </p>
                        <p className="text-[9px] font-bold text-slate-400">
                          {tier.multiplier}× от ставки
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 text-right text-xs sm:text-sm font-black tabular-nums text-amber-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                      {formatMoney(payout)}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="mt-2.5 hidden lg:block text-center text-[10px] font-semibold text-amber-200/65">
              Выплаты пересчитываются автоматически по текущей ставке
            </p>
          </aside>

          {/* CENTER: Ornate Royal Gold 3×3 Reel Cabinet with 1 Active Center Payline */}
          <section className="order-1 lg:order-2 flex flex-col items-center justify-center">
            <div className="relative w-full max-w-[540px] rounded-[28px] border-[3px] border-amber-400/75 bg-gradient-to-b from-[#14224a] via-[#0c1633] to-[#070d1f] p-3 sm:p-5 shadow-[0_24px_75px_rgba(0,0,0,0.8),0_0_45px_rgba(251,191,36,0.2)]">
              {/* Top Royal Ornament Header */}
              <div className="mb-2.5 flex items-center justify-center gap-2">
                <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-amber-400/60" />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-[#091128] px-3 py-0.5 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.18em] text-amber-300">
                  <Sparkles className="h-3 w-3 text-amber-400" />
                  <span>DRAGON&apos;S FORTUNE • 3×3</span>
                </span>
                <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-amber-400/60" />
              </div>

              {/* 3x3 Reel Window */}
              <div className="relative overflow-hidden rounded-2xl border-2 border-amber-500/60 bg-gradient-to-b from-[#040814] via-[#0a132c] to-[#040814] p-2 sm:p-3 shadow-[inset_0_0_32px_rgba(0,0,0,0.9)]">
                {/* Active Center Payline Badges (Left & Right) */}
                <div className="pointer-events-none absolute left-1 top-1/2 z-20 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full border border-amber-300 bg-gradient-to-b from-amber-300 to-amber-600 text-[10px] font-black text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.85)]">
                  1
                </div>
                <div className="pointer-events-none absolute right-1 top-1/2 z-20 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full border border-amber-300 bg-gradient-to-b from-amber-300 to-amber-600 text-[10px] font-black text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.85)]">
                  1
                </div>

                {/* Horizontal Active Center Payline Band */}
                <div
                  className={`pointer-events-none absolute inset-x-2 top-1/2 z-10 -translate-y-1/2 h-[33%] rounded-xl border transition-all duration-300 ${
                    winningTier
                      ? "border-amber-300 bg-amber-400/15 shadow-[0_0_30px_rgba(251,191,36,0.55),inset_0_0_20px_rgba(251,191,36,0.3)]"
                      : "border-amber-400/30 bg-amber-400/[0.04]"
                  }`}
                />

                {/* Winning Center Laser Line */}
                {winningTier && (
                  <div className="pointer-events-none absolute inset-x-4 top-1/2 z-20 h-[3px] -translate-y-1/2 rounded-full bg-gradient-to-r from-amber-300 via-yellow-100 to-amber-300 shadow-[0_0_18px_rgba(251,191,36,1)]" />
                )}

                {/* 3 Reels Grid */}
                <div className="relative z-10 grid grid-cols-3 gap-2 sm:gap-3 px-4 sm:px-5">
                  {[0, 1, 2].map((colIdx) => {
                    const isColSpinning = spinningReels[colIdx];
                    const isColBouncing = bouncingReels[colIdx];
                    return (
                      <div
                        key={colIdx}
                        className={`relative flex flex-col justify-between overflow-hidden rounded-xl border border-amber-400/20 bg-gradient-to-b from-[#050a18] via-[#0d1938] to-[#050a18] py-1.5 ${
                          isColSpinning
                            ? "animate-reel-spin"
                            : isColBouncing
                            ? "animate-reel-stop-bounce"
                            : ""
                        }`}
                      >
                        {[0, 1, 2].map((rowIdx) => {
                          const sym = reels[colIdx][rowIdx];
                          const isCenter = rowIdx === 1;
                          const isWinCell = isCenter && winningTier !== null && sym !== "BLANK";
                          return (
                            <div
                              key={rowIdx}
                              className={`flex h-20 sm:h-24 md:h-28 items-center justify-center p-1 transition-all duration-300 ${
                                isCenter ? "opacity-100" : "opacity-45 scale-90"
                              }`}
                            >
                              {sym !== "BLANK" ? (
                                <img
                                  src={DRAGON_IMG[sym]}
                                  alt={DRAGON_LABEL[sym]}
                                  draggable={false}
                                  className={`h-full w-full object-contain transition-transform duration-300 ${
                                    isWinCell
                                      ? "scale-110 drop-shadow-[0_0_24px_rgba(251,191,36,0.95)]"
                                      : "drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                                  }`}
                                />
                              ) : (
                                <div className="h-1.5 w-8 rounded-full bg-amber-400/15" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Live Status / Win Strip */}
              <div className="mt-3 flex min-h-[36px] items-center justify-center rounded-xl border border-amber-400/25 bg-[#070e21]/90 px-3 py-1.5 text-center">
                <p
                  className={`text-xs sm:text-sm font-extrabold ${
                    lastWin > 0 ? "text-amber-300 animate-pulse" : "text-slate-200"
                  }`}
                >
                  {statusMessage}
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Bottom Royal Control Bar */}
      <footer className="relative z-20 border-t border-amber-400/25 bg-[#080f24]/95 px-3 py-3 sm:px-6 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3">
          {/* Left: Info (i), Sound, Speed, Balance & Bet */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              aria-label="Правила игры"
              title="Как играть / Правила игры"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/35 bg-[#0f1b3c] text-amber-300 transition hover:border-amber-300 hover:bg-amber-400/15 cursor-pointer"
            >
              <Info className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              aria-label={soundOn ? "Выключить звук" : "Включить звук"}
              title={soundOn ? "Выключить звук" : "Включить звук"}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-[#0f1b3c] text-amber-200 transition hover:border-amber-300 cursor-pointer"
            >
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
            </button>

            <button
              type="button"
              onClick={cycleSpeed}
              title="Скорость вращения"
              className={`inline-flex h-10 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-black uppercase transition cursor-pointer ${
                speed === "turbo"
                  ? "border-amber-300 bg-amber-400/20 text-amber-300"
                  : speed === "fast"
                  ? "border-sky-400/50 bg-sky-500/15 text-sky-200"
                  : "border-white/15 bg-[#0f1b3c] text-slate-300 hover:border-amber-400/40"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{speedLabel}</span>
            </button>

            <div className="hidden md:flex items-center gap-4 pl-2">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  БАЛАНС
                </p>
                <p className="text-sm font-black tabular-nums text-amber-300">
                  {formatMoney(balance)}
                </p>
              </div>
              <div className="h-7 w-[1px] bg-white/10" />
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  СТАВКА
                </p>
                <p className="text-sm font-black tabular-nums text-white">
                  {formatMoney(currentBet)}
                </p>
              </div>
            </div>
          </div>

          {/* Center Hint (Desktop) */}
          <div className="hidden xl:flex flex-col items-center text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200/70">
              Удерживайте ПРОБЕЛ для турбо-спина
            </span>
            {lastWin > 0 && (
              <span className="text-xs font-black text-emerald-300">
                Выигрыш: {formatMoney(lastWin)}
              </span>
            )}
          </div>

          {/* Right: Bet - / Spin / Bet + / Autoplay */}
          <div className="flex items-center gap-2 sm:gap-2.5 ml-auto">
            <div className="flex flex-col items-end mr-1 md:hidden">
              <span className="text-[9px] font-bold uppercase text-slate-400">СТАВКА</span>
              <span className="text-xs font-black tabular-nums text-amber-300">
                {formatMoney(currentBet)}
              </span>
            </div>

            <button
              type="button"
              disabled={isSpinning || betIndex <= 0}
              onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
              aria-label="Уменьшить ставку"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-400/45 bg-[#0f1b3c] text-amber-300 transition hover:border-amber-300 hover:bg-amber-400/15 disabled:opacity-40 cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={isSpinning}
              onClick={handleSpin}
              aria-label="Крутить"
              title="КРУТИТЬ (Пробел / Enter)"
              className={`relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center bg-transparent border-0 transition-transform duration-200 ${
                isSpinning
                  ? "opacity-75 scale-95 cursor-wait"
                  : "hover:scale-105 active:scale-95 cursor-pointer"
              }`}
            >
              <img
                src="/buttons/btn_spin.png"
                alt="КРУТИТЬ"
                draggable={false}
                className={`h-full w-full object-contain drop-shadow-[0_0_18px_rgba(251,191,36,0.55)] pointer-events-none select-none ${
                  isSpinning ? "animate-spin" : ""
                }`}
              />
            </button>

            <button
              type="button"
              disabled={isSpinning || betIndex >= betOptions.length - 1}
              onClick={() => setBetIndex((i) => Math.min(betOptions.length - 1, i + 1))}
              aria-label="Увеличить ставку"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-400/45 bg-[#0f1b3c] text-amber-300 transition hover:border-amber-300 hover:bg-amber-400/15 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              aria-label="Автоигра"
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-[11px] font-black uppercase tracking-wider transition cursor-pointer ${
                autoSpin
                  ? "border-rose-400 bg-rose-500/20 text-rose-200 shadow-[0_0_14px_rgba(244,63,94,0.4)]"
                  : "border-amber-400/35 bg-[#0f1b3c] text-amber-200 hover:border-amber-300"
              }`}
            >
              <RotateCcw className={`h-3.5 w-3.5 ${autoSpin ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">{autoSpin ? "СТОП" : "АВТОИГРА"}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Rules / How to Play Modal (Strictly Russian) */}
      {rulesOpen && (
        <div
          onClick={() => setRulesOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-amber-400/55 bg-gradient-to-b from-[#111d40] via-[#0b132b] to-[#070b1a] shadow-[0_24px_80px_rgba(0,0,0,0.9)]"
          >
            <div className="flex items-center justify-between border-b border-amber-400/20 px-5 py-4">
              <div>
                <h2 className="text-base sm:text-lg font-black uppercase tracking-wider text-amber-300">
                  КАК ИГРАТЬ • ПРАВИЛА ИГРЫ
                </h2>
                <p className="text-[11px] font-semibold text-slate-400">
                  DRAGON&apos;S FORTUNE — Классический слот 3×3 (1 линия выплат)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                aria-label="Закрыть правила"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs sm:text-sm text-slate-200">
              <div className="rounded-2xl border border-amber-400/25 bg-[#070e22]/85 p-3.5 space-y-1.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                  1. Игровое поле и центральная линия выплат
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  Слот состоит из <strong>3 барабанов</strong> и <strong>3 рядов</strong> с{" "}
                  <strong>1 активной горизонтальной линией выплат по центру</strong>. Выигрыш
                  начисляется при выпадении <strong>3 символов дракона</strong> на центральной
                  линии слева направо.
                </p>
              </div>

              <div className="rounded-2xl border border-amber-400/25 bg-[#070e22]/85 p-3.5 space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                  2. Комбинации и выплаты (при текущей ставке {formatMoney(currentBet)})
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-200">
                  {DRAGON_TIERS.map((tier) => (
                    <li
                      key={tier.id}
                      className="flex items-center justify-between border-b border-white/5 pb-1 last:border-0 last:pb-0"
                    >
                      <span className="font-bold">
                        {tier.id === "ANY"
                          ? "3× ЛЮБОЙ ДРАКОН (любая комбинация из 3 драконов)"
                          : `3× ${tier.name}`}
                      </span>
                      <span className="font-black text-amber-300">
                        {tier.multiplier}× ({formatMoney(currentBet * tier.multiplier)})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-amber-400/25 bg-[#070e22]/85 p-3.5 space-y-1.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                  3. Управление и горячие клавиши
                </h3>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-300">
                  <li>
                    <strong>«+» / «−»</strong> — увеличение или уменьшение текущей ставки.
                  </li>
                  <li>
                    <strong>«КРУТИТЬ»</strong> (или клавиши <strong>Пробел / Enter</strong>) —
                    запуск одного вращения.
                  </li>
                  <li>
                    <strong>Удержание клавиши Пробел</strong> — мгновенный запуск в режиме{" "}
                    <strong>Турбо</strong>.
                  </li>
                  <li>
                    <strong>Скорость спина</strong> — переключение режимов{" "}
                    <em>Обычный / Быстрый / Турбо</em>.
                  </li>
                  <li>
                    <strong>«АВТОИГРА»</strong> — автоматическая серия вращений до нажатия «СТОП».
                  </li>
                </ul>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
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
