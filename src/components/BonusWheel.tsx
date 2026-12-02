"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Clock, CheckCircle2 } from "lucide-react";
import { useCasino } from "@/context/CasinoContext";

interface WheelSector {
  id: string;
  label: string;
  subLabel: string;
  type: "points" | "fs" | "usd" | "btc";
  amount: number;
  /** Exact clockwise angle (degrees from 12 o'clock) on wheel-disc.png */
  angleDeg: number;
  /** Probability weight: 0 for 100 $ and 1 BTC (visually present, never lands) */
  weight: number;
  textColor: string;
}

const WHEEL_SECTORS: WheelSector[] = [
  {
    id: "fs20",
    label: "20 FS",
    subLabel: "ФРИСПИНЫ",
    type: "fs",
    amount: 20,
    angleDeg: 0,
    weight: 16,
    textColor: "#bae6fd",
  },
  {
    id: "btc1",
    label: "1 BTC",
    subLabel: "ДЖЕКПОТ",
    type: "btc",
    amount: 1,
    angleDeg: 45,
    weight: 0, // Never lands (0%)
    textColor: "#fef08a",
  },
  {
    id: "p50",
    label: "50 Point",
    subLabel: "ОЧКИ",
    type: "points",
    amount: 50,
    angleDeg: 90,
    weight: 25,
    textColor: "#fde047",
  },
  {
    id: "usd100",
    label: "100 $",
    subLabel: "СУПЕРПРИЗ",
    type: "usd",
    amount: 100,
    angleDeg: 135,
    weight: 0, // Never lands (0%)
    textColor: "#fed7aa",
  },
  {
    id: "fs50",
    label: "50 FS",
    subLabel: "ФРИСПИНЫ",
    type: "fs",
    amount: 50,
    angleDeg: 180,
    weight: 9,
    textColor: "#f0abfc",
  },
  {
    id: "usd5",
    label: "5 $",
    subLabel: "БАЛАНС",
    type: "usd",
    amount: 5,
    angleDeg: 225,
    weight: 3,
    textColor: "#99f6e4",
  },
  {
    id: "p25",
    label: "25 Point",
    subLabel: "ОЧКИ",
    type: "points",
    amount: 25,
    angleDeg: 270,
    weight: 40,
    textColor: "#fde68a",
  },
  {
    id: "usd2",
    label: "2 $",
    subLabel: "БАЛАНС",
    type: "usd",
    amount: 2,
    angleDeg: 315,
    weight: 7,
    textColor: "#6ee7b7",
  },
];

const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

function pickWeightedSectorIndex(): number {
  const totalWeight = WHEEL_SECTORS.reduce((s, item) => s + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (let i = 0; i < WHEEL_SECTORS.length; i++) {
    if (WHEEL_SECTORS[i].weight <= 0) continue;
    roll -= WHEEL_SECTORS[i].weight;
    if (roll <= 0) return i;
  }
  return 6; // Fallback: 25 Point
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

const WheelCountdown = React.memo(function WheelCountdown({
  targetTs,
  onComplete,
}: {
  targetTs: number;
  onComplete: () => void;
}) {
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    Math.max(0, targetTs - Date.now())
  );

  useEffect(() => {
    const update = () => {
      const left = Math.max(0, targetTs - Date.now());
      setRemainingMs(left);
      if (left <= 0) {
        onComplete();
      }
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [targetTs, onComplete]);

  return (
    <>
      <Clock className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 stroke-[2.6]" />
      <span className="text-base sm:text-lg font-black tabular-nums tracking-wider">
        {formatCountdown(remainingMs)}
      </span>
    </>
  );
});

export default function BonusWheel() {
  const { user, setAuthModalOpen, awardWheelPrize, currencyInfo } = useCasino();

  const storageKey = useMemo(
    () => `gameru_wheel_last_spin_${user.isLoggedIn ? user.id : "guest"}`,
    [user.isLoggedIn, user.id]
  );

  const [lastSpinTs, setLastSpinTs] = useState<number>(0);
  const [cooldownDoneTick, setCooldownDoneTick] = useState<number>(0);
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
    return () => {
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    };
  }, []);

  const targetCooldownTs = lastSpinTs + COOLDOWN_MS;
  const isCoolingDown =
    lastSpinTs > 0 && targetCooldownTs > Date.now() && cooldownDoneTick >= 0;
  const canSpin = !isSpinning && !isCoolingDown;

  const handleCooldownComplete = React.useCallback(() => {
    setCooldownDoneTick((v) => v + 1);
  }, []);

  const handleSpin = () => {
    if (!user.isLoggedIn) {
      setAuthModalOpen(true);
      return;
    }
    if (!canSpin) return;

    const targetIdx = pickWeightedSectorIndex();
    const sector = WHEEL_SECTORS[targetIdx];

    // Rotate clockwise so sector.angleDeg lands cleanly under the 12 o'clock pointer (0 deg)
    const jitter = (Math.random() - 0.5) * 14;
    const desiredMod = (360 - sector.angleDeg + jitter + 360) % 360;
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
      className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#121d3b] via-[#0c1428] to-[#080d1c] px-4 py-6 sm:px-6 sm:py-7 shadow-[0_24px_65px_rgba(0,0,0,0.65)]"
    >
      {/* Subtle Golden Ambient Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />

      <div className="relative z-10 flex flex-col items-center justify-center gap-5">
        {/* Centered Royal Wheel Scene + Rotating Inner Disc + Top Pointer */}
        <div className="relative mx-auto flex w-full items-center justify-center">
          <div className="relative aspect-square w-full max-w-[280px] sm:max-w-[340px] overflow-hidden rounded-3xl border-2 border-amber-400/45 shadow-[0_0_45px_rgba(251,191,36,0.28)]">
            {/* Stationary Royal Outer Rim, Pedestal & Luxury Casino Backdrop */}
            <img
              src="/bonuses/wheel-scene.webp"
              alt="Колесо фортуны GAMERU"
              decoding="async"
              draggable={false}
              className="h-full w-full object-cover select-none pointer-events-none"
            />

            {/* Exact Inner Spinning Wheel Disc (aligned to cx=50%, cy=48.3%, d=62.4%) */}
            <div
              className="absolute z-10 rounded-full overflow-hidden will-change-transform"
              style={{
                left: "50%",
                top: "48.3%",
                width: "62.4%",
                height: "62.4%",
                transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
                transition: isSpinning
                  ? "transform 5s cubic-bezier(0.14, 0.85, 0.18, 1)"
                  : "none",
              }}
            >
              <img
                src="/bonuses/wheel-disc.png"
                alt="Секторы колеса фортуны"
                decoding="async"
                draggable={false}
                className="h-full w-full object-contain select-none pointer-events-none"
              />
            </div>

            {/* Stationary Top Golden Pointer Arrow overlapping top of spinning disc */}
            <div
              className="pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)]"
              style={{ top: "7.5%" }}
            >
              <svg width="34" height="44" viewBox="0 0 34 44">
                <polygon
                  points="17,42 3,6 17,13 31,6"
                  fill="url(#royalPtrGrad)"
                  stroke="#fef08a"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <defs>
                  <linearGradient id="royalPtrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fde047" />
                    <stop offset="55%" stopColor="#d97706" />
                    <stop offset="100%" stopColor="#78350f" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* Invisible Clickable Hub Overlay in Center of Wheel */}
            <button
              type="button"
              disabled={isSpinning || (user.isLoggedIn && !canSpin)}
              onClick={handleSpin}
              aria-label="Крутить колесо фортуны"
              title="Нажмите, чтобы крутить колесо"
              style={{
                left: "50%",
                top: "48.3%",
                width: "20%",
                height: "20%",
                transform: "translate(-50%, -50%)",
              }}
              className="absolute z-30 rounded-full transition hover:bg-amber-300/15 active:scale-95 disabled:cursor-not-allowed cursor-pointer"
            />
          </div>
        </div>

        {/* Centered 3D Golden PNG Spin CTA / Timer Button directly below Wheel */}
        <div className="flex flex-col items-center gap-3 w-full max-w-sm">
          {!user.isLoggedIn ? (
            <button
              type="button"
              onClick={handleSpin}
              aria-label="Войти и крутить"
              className="group relative inline-flex w-full max-w-[230px] sm:max-w-[260px] aspect-[520/195] items-center justify-center bg-transparent border-0 transition-all duration-200 hover:scale-[1.03] hover:brightness-110 active:scale-[0.97] cursor-pointer"
            >
              <img
                src="/buttons/login_spin_btn.png"
                alt="ВОЙТИ И КРУТИТЬ"
                draggable={false}
                className="h-full w-full object-contain drop-shadow-[0_6px_18px_rgba(251,191,36,0.4)] pointer-events-none select-none"
              />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSpinning || !canSpin}
              onClick={handleSpin}
              aria-label={canSpin ? "Крутить колесо" : "Доступно через 24 часа"}
              className={`group relative inline-flex w-full max-w-[230px] sm:max-w-[260px] aspect-[520/195] items-center justify-center bg-transparent border-0 transition-all duration-200 ${
                canSpin && !isSpinning
                  ? "hover:scale-[1.03] hover:brightness-110 active:scale-[0.97] cursor-pointer"
                  : "opacity-92 cursor-not-allowed"
              }`}
            >
              <img
                src="/buttons/gold_blank_btn.png"
                alt=""
                draggable={false}
                className="h-full w-full object-contain drop-shadow-[0_6px_18px_rgba(251,191,36,0.38)] pointer-events-none select-none"
              />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 px-[13%] text-[#0c2364] drop-shadow-[0_1px_0_rgba(255,236,179,0.75)]">
                {isSpinning ? (
                  <span className="text-sm sm:text-base font-black uppercase tracking-widest">
                    КРУТИТСЯ...
                  </span>
                ) : canSpin ? (
                  <span className="text-base sm:text-lg font-black uppercase tracking-widest">
                    КРУТИТЬ
                  </span>
                ) : (
                  <WheelCountdown
                    targetTs={targetCooldownTs}
                    onComplete={handleCooldownComplete}
                  />
                )}
              </span>
            </button>
          )}

          {resultBanner && (
            <div className="flex w-full items-start gap-2.5 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-left text-xs sm:text-sm text-emerald-100">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
              <div>
                <p className="font-black text-emerald-300">{resultBanner.title}</p>
                <p className="text-xs text-slate-200 mt-0.5">{resultBanner.detail}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
