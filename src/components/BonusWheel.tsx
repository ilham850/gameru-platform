"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Clock, Gift, Sparkles, CheckCircle2, Lock } from "lucide-react";
import { useCasino } from "@/context/CasinoContext";

interface WheelSector {
  id: string;
  label: string;
  subLabel: string;
  type: "points" | "fs" | "usd" | "btc";
  amount: number;
  weight: number; // 0 for 100 $ and 1 BTC (visually present, never lands)
  fillA: string;
  fillB: string;
  textColor: string;
}

const WHEEL_SECTORS: WheelSector[] = [
  {
    id: "p25",
    label: "25 Point",
    subLabel: "ОЧКИ",
    type: "points",
    amount: 25,
    weight: 40,
    fillA: "#162447",
    fillB: "#0c1428",
    textColor: "#fde68a",
  },
  {
    id: "fs20",
    label: "20 FS",
    subLabel: "ФРИСПИНЫ",
    type: "fs",
    amount: 20,
    weight: 16,
    fillA: "#1e3a8a",
    fillB: "#111f4d",
    textColor: "#bae6fd",
  },
  {
    id: "usd2",
    label: "2 $",
    subLabel: "БАЛАНС",
    type: "usd",
    amount: 2,
    weight: 7,
    fillA: "#064e3b",
    fillB: "#042f24",
    textColor: "#6ee7b7",
  },
  {
    id: "usd100",
    label: "100 $",
    subLabel: "СУПЕРПРИЗ",
    type: "usd",
    amount: 100,
    weight: 0, // Never lands (0%)
    fillA: "#7c2d12",
    fillB: "#431407",
    textColor: "#fed7aa",
  },
  {
    id: "p50",
    label: "50 Point",
    subLabel: "ОЧКИ",
    type: "points",
    amount: 50,
    weight: 25,
    fillA: "#1a2950",
    fillB: "#0e1730",
    textColor: "#fde047",
  },
  {
    id: "fs50",
    label: "50 FS",
    subLabel: "ФРИСПИНЫ",
    type: "fs",
    amount: 50,
    weight: 9,
    fillA: "#3b0764",
    fillB: "#1e0536",
    textColor: "#f0abfc",
  },
  {
    id: "usd5",
    label: "5 $",
    subLabel: "БАЛАНС",
    type: "usd",
    amount: 5,
    weight: 3,
    fillA: "#0f766e",
    fillB: "#083e3b",
    textColor: "#99f6e4",
  },
  {
    id: "btc1",
    label: "1 BTC",
    subLabel: "ДЖЕКПОТ",
    type: "btc",
    amount: 1,
    weight: 0, // Never lands (0%)
    fillA: "#b45309",
    fillB: "#78350f",
    textColor: "#fef08a",
  },
];

const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours
const SECTOR_ANGLE = 360 / WHEEL_SECTORS.length; // 45 deg

function pickWeightedSectorIndex(): number {
  const totalWeight = WHEEL_SECTORS.reduce((s, item) => s + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (let i = 0; i < WHEEL_SECTORS.length; i++) {
    if (WHEEL_SECTORS[i].weight <= 0) continue;
    roll -= WHEEL_SECTORS[i].weight;
    if (roll <= 0) return i;
  }
  return 0; // Fallback: 25 Point
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function playWheelTone(freq: number, dur = 0.08, vol = 0.05) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.01);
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

export default function BonusWheel() {
  const { user, setAuthModalOpen, awardWheelPrize, currencyInfo } = useCasino();

  const storageKey = useMemo(
    () => `gameru_wheel_last_spin_${user.isLoggedIn ? user.id : "guest"}`,
    [user.isLoggedIn, user.id]
  );

  const [lastSpinTs, setLastSpinTs] = useState<number>(0);
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [rotation, setRotation] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [resultBanner, setResultBanner] = useState<{
    title: string;
    detail: string;
  } | null>(null);

  const spinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(storageKey) || "0");
      setLastSpinTs(Number.isFinite(saved) ? saved : 0);
    } catch {
      setLastSpinTs(0);
    }
  }, [storageKey]);

  useEffect(() => {
    const interval = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    };
  }, []);

  const remainingMs = Math.max(0, lastSpinTs + COOLDOWN_MS - nowTs);
  const canSpin = !isSpinning && remainingMs <= 0;

  const handleSpin = () => {
    if (!user.isLoggedIn) {
      setAuthModalOpen(true);
      return;
    }
    if (!canSpin) return;

    const targetIdx = pickWeightedSectorIndex();
    const sector = WHEEL_SECTORS[targetIdx];

    // Sector i spans [i * 45, (i + 1) * 45] clockwise from 12 o'clock (0 deg).
    // Center of sector i is (i * 45 + 22.5) deg.
    // To land center under top pointer (0 deg), final rotation mod 360 must equal (360 - center).
    const centerDeg = targetIdx * SECTOR_ANGLE + SECTOR_ANGLE / 2;
    const jitter = (Math.random() - 0.5) * 18; // keep cleanly inside the 45-deg wedge
    const desiredMod = (360 - centerDeg + jitter + 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (desiredMod - currentMod + 360) % 360;
    const extraSpins = 6 * 360;
    const nextRotation = rotation + extraSpins + delta;

    setIsSpinning(true);
    setResultBanner(null);
    setRotation(nextRotation);
    playWheelTone(440, 0.12, 0.055);

    const spinTs = Date.now();
    setLastSpinTs(spinTs);
    setNowTs(spinTs);
    try {
      localStorage.setItem(storageKey, String(spinTs));
    } catch {
      // ignore
    }

    spinTimerRef.current = setTimeout(() => {
      setIsSpinning(false);
      const res = awardWheelPrize({
        type: sector.type,
        amount: sector.amount,
        label: sector.label,
      });

      if (!res.ok) {
        setResultBanner({
          title: "Не удалось начислить награду",
          detail: res.error || "Попробуйте позже.",
        });
        return;
      }

      playWheelTone(780, 0.16, 0.075);
      setTimeout(() => playWheelTone(1040, 0.22, 0.07), 110);

      if (sector.type === "points") {
        setResultBanner({
          title: `Вы выиграли ${sector.label}!`,
          detail: `Начислено +${sector.amount} point (+1 point за спин).`,
        });
      } else if (sector.type === "fs") {
        setResultBanner({
          title: `Вы выиграли ${sector.label}!`,
          detail: `${sector.amount} фриспинов добавлены в «Ваши персональные бонусы» (+1 point).`,
        });
      } else {
        const creditedStr = (res.creditedAmount ?? 0).toLocaleString("ru-RU", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
        setResultBanner({
          title: `Вы выиграли ${sector.label}!`,
          detail: `На баланс зачислено +${creditedStr} ${res.symbol ?? currencyInfo.symbol} (вейджер 100% + 1 point).`,
        });
      }
    }, 5100);
  };

  return (
    <section
      id="wheel"
      className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#121d3b] via-[#0c1428] to-[#080d1c] p-5 sm:p-7 shadow-[0_24px_65px_rgba(0,0,0,0.65)]"
    >
      {/* Subtle Golden Ambient Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />

      <div className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_auto]">
        {/* Left: Wheel Info, Rules & Status */}
        <div className="space-y-4 order-2 lg:order-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>КОЛЕСО ФОРТУНЫ • 1 СПИН В 24 ЧАСА</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            WHEEL (ЧАРХ) — Ежедневный бонус
          </h2>

          <p className="text-xs sm:text-sm leading-relaxed text-slate-300 max-w-xl">
            Крутите королевское колесо GAMERU раз в 24 часа и выигрывайте очки{" "}
            <b className="text-amber-300">Point</b>, бесплатные вращения{" "}
            <b className="text-sky-300">FS</b> и денежные призы в валюте вашего
            баланса (с учётом в 100% обороте и начислением +1 point за спин).
          </p>

          {/* 8 Sectors Legend */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {WHEEL_SECTORS.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#080e1f]/85 px-2.5 py-2"
              >
                <span className="text-xs font-black" style={{ color: s.textColor }}>
                  {s.label}
                </span>
                <span className="text-[9px] font-bold uppercase text-slate-400">
                  {s.subLabel}
                </span>
              </div>
            ))}
          </div>

          {/* Action / Countdown Bar */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={isSpinning || (user.isLoggedIn && !canSpin)}
              onClick={handleSpin}
              className="glow-gold inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-6 text-xs sm:text-sm font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-45 cursor-pointer"
            >
              {isSpinning ? (
                <span>КОЛЕСО КРУТИТСЯ...</span>
              ) : !user.isLoggedIn ? (
                <>
                  <Lock className="h-4 w-4" />
                  <span>ВОЙТИ И КРУТИТЬ</span>
                </>
              ) : canSpin ? (
                <>
                  <Gift className="h-4 w-4" />
                  <span>КРУТИТЬ КОЛЕСО</span>
                </>
              ) : (
                <>
                  <Clock className="h-4 w-4" />
                  <span>ДОСТУПНО ЧЕРЕЗ {formatCountdown(remainingMs)}</span>
                </>
              )}
            </button>

            {user.isLoggedIn && !canSpin && !isSpinning && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2 text-xs font-bold text-amber-200 tabular-nums">
                <Clock className="h-4 w-4 text-amber-300" />
                <span>Следующий спин через: {formatCountdown(remainingMs)}</span>
              </div>
            )}
          </div>

          {resultBanner && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-xs sm:text-sm text-emerald-100">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
              <div>
                <p className="font-black text-emerald-300">{resultBanner.title}</p>
                <p className="text-xs text-slate-200 mt-0.5">{resultBanner.detail}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Interactive 8-Sector SVG Wheel */}
        <div className="relative mx-auto flex items-center justify-center order-1 lg:order-2">
          {/* Top Golden Pointer */}
          <div className="pointer-events-none absolute -top-2.5 left-1/2 z-30 -translate-x-1/2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]">
            <svg width="34" height="36" viewBox="0 0 34 36">
              <polygon
                points="17,34 3,4 31,4"
                fill="url(#ptrGrad)"
                stroke="#fef08a"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <defs>
                <linearGradient id="ptrGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          {/* Wheel Container */}
          <div className="relative h-[270px] w-[270px] sm:h-[320px] sm:w-[320px] rounded-full p-2 bg-gradient-to-b from-amber-300 via-yellow-600 to-amber-900 shadow-[0_0_45px_rgba(251,191,36,0.35),inset_0_0_12px_rgba(0,0,0,0.8)]">
            <div
              className="h-full w-full rounded-full overflow-hidden"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: isSpinning
                  ? "transform 5s cubic-bezier(0.14, 0.85, 0.18, 1)"
                  : "none",
              }}
            >
              <svg viewBox="0 0 300 300" className="h-full w-full">
                <defs>
                  {WHEEL_SECTORS.map((s) => (
                    <linearGradient
                      key={`grad-${s.id}`}
                      id={`grad-${s.id}`}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor={s.fillA} />
                      <stop offset="100%" stopColor={s.fillB} />
                    </linearGradient>
                  ))}
                </defs>

                {WHEEL_SECTORS.map((sector, idx) => {
                  const startAngle = (idx * SECTOR_ANGLE - 90) * (Math.PI / 180);
                  const endAngle = ((idx + 1) * SECTOR_ANGLE - 90) * (Math.PI / 180);
                  const r = 148;
                  const x1 = 150 + r * Math.cos(startAngle);
                  const y1 = 150 + r * Math.sin(startAngle);
                  const x2 = 150 + r * Math.cos(endAngle);
                  const y2 = 150 + r * Math.sin(endAngle);
                  const midDeg = idx * SECTOR_ANGLE + SECTOR_ANGLE / 2;

                  return (
                    <g key={sector.id}>
                      <path
                        d={`M 150 150 L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`}
                        fill={`url(#grad-${sector.id})`}
                        stroke="#f5c869"
                        strokeWidth="1.6"
                      />
                      <g transform={`rotate(${midDeg} 150 150)`}>
                        <text
                          x="150"
                          y="46"
                          textAnchor="middle"
                          fill={sector.textColor}
                          fontSize="14"
                          fontWeight="900"
                          style={{ letterSpacing: "0.02em" }}
                        >
                          {sector.label}
                        </text>
                        <text
                          x="150"
                          y="62"
                          textAnchor="middle"
                          fill="rgba(255,255,255,0.65)"
                          fontSize="7.5"
                          fontWeight="800"
                        >
                          {sector.subLabel}
                        </text>
                      </g>
                    </g>
                  );
                })}
                <circle
                  cx="150"
                  cy="150"
                  r="146"
                  fill="none"
                  stroke="#fde047"
                  strokeWidth="3"
                />
              </svg>
            </div>

            {/* Center Spin Hub */}
            <button
              type="button"
              disabled={isSpinning || (user.isLoggedIn && !canSpin)}
              onClick={handleSpin}
              aria-label="Крутить колесо фортуны"
              className="absolute top-1/2 left-1/2 z-20 flex h-16 w-16 sm:h-20 sm:w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-[3px] border-amber-200 bg-gradient-to-b from-amber-300 via-yellow-500 to-amber-700 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.75)] transition hover:scale-105 active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider leading-none">
                {isSpinning ? "..." : "WHEEL"}
              </span>
              <span className="mt-0.5 text-[8px] font-black uppercase opacity-80">
                ЧАРХ
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
