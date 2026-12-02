"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Home,
  Volume2,
  VolumeX,
  RotateCcw,
  Trash2,
  Play,
  ChevronDown,
  Check,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

// Authentic European Roulette 37-pocket wheel order
const WHEEL_NUMBERS = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

const POCKET_ANGLE = 360 / 37;

type BetKey =
  | `num_${number}`
  | "red"
  | "black"
  | "even"
  | "odd"
  | "low"
  | "high"
  | "dozen_1"
  | "dozen_2"
  | "dozen_3"
  | "col_1"
  | "col_2"
  | "col_3";

function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function getNumberColor(n: number): "green" | "red" | "black" {
  if (n === 0) return "green";
  return RED_NUMBERS.has(n) ? "red" : "black";
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function pocketPath(cx: number, cy: number, r: number, a1: number, a2: number) {
  const s = polarToCartesian(cx, cy, r, a2);
  const e = polarToCartesian(cx, cy, r, a1);
  return `M ${cx} ${cy} L ${s.x} ${s.y} A ${r} ${r} 0 0 0 ${e.x} ${e.y} Z`;
}

function evaluateBetReturn(key: BetKey, amount: number, result: number): number {
  if (amount <= 0) return 0;
  if (key.startsWith("num_")) {
    const n = Number(key.slice(4));
    return n === result ? round2(amount * 36) : 0; // 35:1 + stake
  }
  if (result === 0) return 0;
  if (key === "red") return RED_NUMBERS.has(result) ? round2(amount * 2) : 0;
  if (key === "black") return !RED_NUMBERS.has(result) ? round2(amount * 2) : 0;
  if (key === "even") return result % 2 === 0 ? round2(amount * 2) : 0;
  if (key === "odd") return result % 2 === 1 ? round2(amount * 2) : 0;
  if (key === "low") return result >= 1 && result <= 18 ? round2(amount * 2) : 0;
  if (key === "high") return result >= 19 && result <= 36 ? round2(amount * 2) : 0;
  if (key === "dozen_1") return result >= 1 && result <= 12 ? round2(amount * 3) : 0;
  if (key === "dozen_2") return result >= 13 && result <= 24 ? round2(amount * 3) : 0;
  if (key === "dozen_3") return result >= 25 && result <= 36 ? round2(amount * 3) : 0;
  if (key === "col_1") return result % 3 === 1 ? round2(amount * 3) : 0;
  if (key === "col_2") return result % 3 === 2 ? round2(amount * 3) : 0;
  if (key === "col_3") return result % 3 === 0 ? round2(amount * 3) : 0;
  return 0;
}

function playTone(freq: number, dur = 0.08, type: OscillatorType = "triangle", vol = 0.06) {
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

export default function RoyalRouletteGame({ game }: { game: GameItem }) {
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

  const [phase, setPhase] = useState<"betting" | "spinning" | "result">("betting");
  const [countdown, setCountdown] = useState<number>(15);
  const [selectedChipIdx, setSelectedChipIdx] = useState<number>(1);
  const [bets, setBets] = useState<Partial<Record<BetKey, number>>>({});
  const [lastBets, setLastBets] = useState<Partial<Record<BetKey, number>>>({});
  const [wheelRot, setWheelRot] = useState<number>(0);
  const [ballRot, setBallRot] = useState<number>(0);
  const [winningNum, setWinningNum] = useState<number | null>(null);
  const [lastWin, setLastWin] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState<string>("Сделайте ставки на столе рулетки");
  const [history, setHistory] = useState<number[]>([17, 0, 32, 8, 23, 14, 36, 5, 19, 11]);
  const [onlinePlayers, setOnlinePlayers] = useState<number>(68);
  const [tableWinners, setTableWinners] = useState<{ name: string; amount: string }[]>([
    { name: "Alex_777", amount: "+18 500 ₽" },
    { name: "Elena_VIP", amount: "+9 200 ₽" },
    { name: "Dmitry_RU", amount: "+4 800 ₽" },
  ]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState<boolean>(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const currencyRef = useRef<HTMLDivElement | null>(null);
  const spinLockRef = useRef<boolean>(false);

  const chipSteps = currencyInfo.betSteps.slice(0, 6);
  const safeChipIdx = Math.min(selectedChipIdx, chipSteps.length - 1);
  const activeChip = chipSteps[safeChipIdx];

  const totalBet = useMemo(
    () =>
      round2(
        Object.values(bets).reduce<number>((s, v) => s + (v ?? 0), 0)
      ),
    [bets]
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
    if (phase === "betting") {
      setBets({});
      setLastBets({});
    }
  }, [currency, phase]);

  useEffect(() => {
    const iv = setInterval(() => {
      setOnlinePlayers((p) => Math.max(42, Math.min(94, p + (Math.random() < 0.5 ? -2 : 2))));
    }, 18000);
    return () => {
      clearInterval(iv);
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const placeBet = (key: BetKey) => {
    if (phase !== "betting") return;
    if (round2(totalBet + activeChip) > balance) {
      setStatusMsg("Недостаточно средств на балансе!");
      setDepositModalOpen(true);
      return;
    }
    setBets((prev) => ({
      ...prev,
      [key]: round2((prev[key] ?? 0) + activeChip),
    }));
    if (soundEnabled) playTone(560, 0.05, "sine", 0.05);
  };

  const spinWheel = useCallback(() => {
    if (phase !== "betting" || spinLockRef.current) return;
    const roundBets = { ...bets };
    const roundTotal = round2(
      Object.values(roundBets).reduce<number>((s, v) => s + (v ?? 0), 0)
    );
    if (roundTotal <= 0) {
      setStatusMsg("Выберите фишку и поставьте на поле рулетки");
      return;
    }

    spinLockRef.current = true;
    const ok = deductBalance(roundTotal, "bet");
    if (!ok) {
      spinLockRef.current = false;
      setStatusMsg("Недостаточно средств для выбранных ставок!");
      setDepositModalOpen(true);
      return;
    }

    setLastBets(roundBets);
    setPhase("spinning");
    setLastWin(0);
    setWinningNum(null);
    setStatusMsg("Ставки приняты! Шарик запущен...");

    const pocketIdx = Math.floor(Math.random() * WHEEL_NUMBERS.length);
    const resultNum = WHEEL_NUMBERS[pocketIdx];
    const pocketCenter = pocketIdx * POCKET_ANGLE + POCKET_ANGLE / 2;

    setWheelRot((prev) => {
      const mod = ((prev % 360) + 360) % 360;
      const desired = (360 - pocketCenter + 360) % 360;
      const delta = (desired - mod + 360) % 360;
      return prev + 360 * 4 + delta;
    });
    setBallRot((prev) => prev - 360 * 6);

    const tStop = setTimeout(() => {
      setWinningNum(resultNum);
      setHistory((prev) => [resultNum, ...prev.slice(0, 14)]);

      let totalReturn = 0;
      for (const [k, amt] of Object.entries(roundBets)) {
        if (amt) {
          totalReturn = round2(
            totalReturn + evaluateBetReturn(k as BetKey, amt, resultNum)
          );
        }
      }

      setPhase("result");
      setLastWin(totalReturn);
      const colLabel =
        resultNum === 0
          ? "ЗЕЛЁНОЕ"
          : RED_NUMBERS.has(resultNum)
          ? "КРАСНОЕ"
          : "ЧЁРНОЕ";

      if (totalReturn > 0) {
        addBalance(totalReturn);
        setStatusMsg(
          `ВЫПАЛО ${resultNum} (${colLabel}) • ВЫИГРЫШ +${totalReturn.toLocaleString("ru-RU", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} ${currencyInfo.symbol}`
        );
        setTableWinners((prev) => [
          {
            name: "Вы",
            amount: `+${totalReturn.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ${currencyInfo.symbol}`,
          },
          ...prev.slice(0, 3),
        ]);
        if (soundEnabled) {
          playTone(680, 0.12, "triangle", 0.08);
          setTimeout(() => playTone(920, 0.18, "triangle", 0.08), 110);
        }
      } else {
        setStatusMsg(`Выпало ${resultNum} (${colLabel}) • Попробуйте ещё раз`);
      }

      recordSpinStats(totalReturn, game.title, game.slug);

      const tReset = setTimeout(() => {
        spinLockRef.current = false;
        setPhase("betting");
        setCountdown(15);
        setBets({});
        setStatusMsg("Сделайте ставки на следующий раунд");
      }, 3200);
      timersRef.current.push(tReset);
    }, 4500);
    timersRef.current.push(tStop);
  }, [
    phase,
    bets,
    deductBalance,
    setDepositModalOpen,
    addBalance,
    currencyInfo.symbol,
    soundEnabled,
    recordSpinStats,
    game.title,
    game.slug,
  ]);

  // Countdown timer during betting
  useEffect(() => {
    if (phase !== "betting") return;
    if (countdown <= 0) {
      if (totalBet > 0) spinWheel();
      else setCountdown(15);
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, countdown, totalBet, spinWheel]);

  // 3 rows of numbers for European Roulette layout: top row 3,6..36; mid 2,5..35; bot 1,4..34
  const tableRows = [
    Array.from({ length: 12 }, (_, i) => (i + 1) * 3),
    Array.from({ length: 12 }, (_, i) => i * 3 + 2),
    Array.from({ length: 12 }, (_, i) => i * 3 + 1),
  ];

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-hidden px-2.5 py-2.5 sm:px-5 sm:py-3"
      style={{
        background:
          "radial-gradient(circle at 50% 10%, rgba(16,185,129,0.22) 0%, rgba(15,23,42,0.85) 50%, #050814 92%)",
      }}
    >
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-[1220px] items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-black/45 px-3 text-xs font-extrabold text-slate-200 hover:border-amber-400/50 hover:text-amber-300"
        >
          <Home className="h-4 w-4" />
          <span className="hidden sm:inline">На главную</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-black uppercase text-white">
            LIVE
          </span>
          <h1 className="text-xs sm:text-lg font-black uppercase tracking-wider text-amber-300">
            ROYAL ROULETTE LIVE
          </h1>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {onlinePlayers}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          aria-label="Звук"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-black/45 text-slate-200 hover:border-amber-400/45 hover:text-amber-300 cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      {/* Center: Wheel + History & Live Winners */}
      <div className="mx-auto my-2 grid w-full max-w-[1220px] grid-cols-1 gap-3 lg:grid-cols-[260px_1fr_240px] items-center">
        {/* Recent Numbers History */}
        <div className="order-2 lg:order-1 rounded-2xl border border-white/10 bg-[#0a1226]/85 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              Последние номера
            </span>
            <span className="text-[10px] text-slate-400">0–36</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {history.map((n, idx) => {
              const c = getNumberColor(n);
              return (
                <span
                  key={`${n}-${idx}`}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-black text-white ${
                    c === "green"
                      ? "bg-emerald-600"
                      : c === "red"
                      ? "bg-rose-600"
                      : "bg-slate-800 border border-white/15"
                  } ${idx === 0 ? "ring-2 ring-amber-300" : "opacity-85"}`}
                >
                  {n}
                </span>
              );
            })}
          </div>
        </div>

        {/* European Roulette Wheel */}
        <div className="order-1 lg:order-2 flex flex-col items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-black/55 px-3.5 py-1 text-[11px] sm:text-xs font-extrabold text-amber-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span>{statusMsg}</span>
          </div>

          <div className="relative h-[225px] w-[225px] sm:h-[265px] sm:w-[265px] rounded-full border-[5px] border-amber-400/80 bg-[#070b18] p-1 shadow-[0_0_50px_rgba(251,191,36,0.25)]">
            {/* Pointer */}
            <div className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 h-0 w-0 border-l-[9px] border-r-[9px] border-t-[16px] border-l-transparent border-r-transparent border-t-amber-300" />

            {/* Orbiting Pearl Ball */}
            <div
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                transform: `rotate(${ballRot}deg)`,
                transition:
                  phase === "spinning"
                    ? "transform 4.4s cubic-bezier(0.15, 0.85, 0.2, 1)"
                    : "none",
              }}
            >
              <div className="mx-auto mt-3 h-3 w-3 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.95)]" />
            </div>

            <svg
              viewBox="0 0 400 400"
              className="h-full w-full will-change-transform"
              style={{
                transform: `rotate(${wheelRot}deg)`,
                transition:
                  phase === "spinning"
                    ? "transform 4.4s cubic-bezier(0.12, 0.85, 0.18, 1)"
                    : "none",
              }}
            >
              {WHEEL_NUMBERS.map((num, idx) => {
                const start = idx * POCKET_ANGLE;
                const end = start + POCKET_ANGLE;
                const mid = start + POCKET_ANGLE / 2;
                const pos = polarToCartesian(200, 200, 168, mid);
                const c = getNumberColor(num);
                const fill =
                  c === "green" ? "#16a34a" : c === "red" ? "#dc2626" : "#0f172a";
                return (
                  <g key={num}>
                    <path
                      d={pocketPath(200, 200, 194, start, end)}
                      fill={fill}
                      stroke="#fbbf24"
                      strokeWidth="0.7"
                    />
                    <text
                      x={pos.x}
                      y={pos.y}
                      fill="#ffffff"
                      fontSize="9"
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={`rotate(${mid}, ${pos.x}, ${pos.y})`}
                    >
                      {num}
                    </text>
                  </g>
                );
              })}
              <circle cx="200" cy="200" r="56" fill="#0b132b" stroke="#fbbf24" strokeWidth="4" />
            </svg>

            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-amber-300 bg-[#080f22]/95">
                {winningNum !== null && phase === "result" ? (
                  <>
                    <span className="text-[8px] font-bold uppercase text-amber-300">НОМЕР</span>
                    <span className="text-lg font-black text-white">{winningNum}</span>
                  </>
                ) : (
                  <>
                    <span className="text-[8px] font-bold uppercase text-slate-400">СТАВКИ</span>
                    <span className="text-base font-black tabular-nums text-amber-300">
                      {phase === "spinning" ? "•••" : `${countdown}с`}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Live Table Winners */}
        <div className="order-3 rounded-2xl border border-white/10 bg-[#0a1226]/85 p-3 space-y-2">
          <div className="flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5 text-amber-300" />
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              Выигрыши стола
            </span>
          </div>
          <div className="space-y-1.5">
            {tableWinners.map((w, i) => (
              <div
                key={`${w.name}-${i}`}
                className="flex items-center justify-between rounded-lg bg-white/[0.04] px-2.5 py-1.5 text-[11px]"
              >
                <span className="font-bold text-slate-200">{w.name}</span>
                <span className="font-black text-emerald-400 tabular-nums">{w.amount}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* European Roulette Betting Felt + Chips + Balance */}
      <div className="mx-auto w-full max-w-[1100px] space-y-2.5 rounded-3xl border border-amber-400/25 bg-[#091522]/95 p-3 sm:p-4">
        {/* Numbers Felt (0 + 3x12 + Columns) */}
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[540px] space-y-1.5">
            <div className="grid grid-cols-[42px_repeat(12,1fr)_52px] gap-1">
              {/* Zero */}
              <button
                type="button"
                disabled={phase !== "betting"}
                onClick={() => placeBet("num_0")}
                className={`row-span-3 relative flex items-center justify-center rounded-lg border text-xs font-black text-white transition cursor-pointer ${
                  winningNum === 0
                    ? "border-amber-300 bg-emerald-500 shadow-[0_0_16px_rgba(251,191,36,0.8)]"
                    : "border-emerald-400/50 bg-emerald-700/80 hover:bg-emerald-600"
                }`}
              >
                0
                {bets["num_0"] && (
                  <span className="absolute -top-1.5 -right-1 rounded-full bg-amber-400 px-1 text-[8px] font-black text-slate-950">
                    {bets["num_0"]}
                  </span>
                )}
              </button>

              {tableRows.map((row, rIdx) => (
                <React.Fragment key={rIdx}>
                  {row.map((num) => {
                    const key: BetKey = `num_${num}`;
                    const isRed = RED_NUMBERS.has(num);
                    const isWin = winningNum === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        disabled={phase !== "betting"}
                        onClick={() => placeBet(key)}
                        className={`relative h-9 rounded-md border text-xs font-black text-white transition cursor-pointer ${
                          isWin
                            ? "border-amber-300 ring-2 ring-amber-300 scale-105 z-10"
                            : "border-white/15"
                        } ${
                          isRed
                            ? "bg-rose-700/90 hover:bg-rose-600"
                            : "bg-slate-900/95 hover:bg-slate-800"
                        }`}
                      >
                        {num}
                        {bets[key] && (
                          <span className="absolute -top-1.5 -right-1 rounded-full bg-amber-400 px-1 text-[8px] font-black text-slate-950">
                            {bets[key]}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {/* 2:1 Column Bet */}
                  <button
                    type="button"
                    disabled={phase !== "betting"}
                    onClick={() =>
                      placeBet((rIdx === 0 ? "col_3" : rIdx === 1 ? "col_2" : "col_1") as BetKey)
                    }
                    className="relative h-9 rounded-md border border-amber-400/30 bg-[#0d1c36] text-[10px] font-black text-amber-300 hover:bg-amber-400/20 cursor-pointer"
                  >
                    2:1
                    {bets[(rIdx === 0 ? "col_3" : rIdx === 1 ? "col_2" : "col_1") as BetKey] && (
                      <span className="absolute -top-1.5 -right-1 rounded-full bg-amber-400 px-1 text-[8px] font-black text-slate-950">
                        {bets[(rIdx === 0 ? "col_3" : rIdx === 1 ? "col_2" : "col_1") as BetKey]}
                      </span>
                    )}
                  </button>
                </React.Fragment>
              ))}
            </div>

            {/* Dozens */}
            <div className="grid grid-cols-3 gap-1 pl-[46px] pr-[56px]">
              {(
                [
                  { key: "dozen_1", label: "1-я дюжина (1–12)" },
                  { key: "dozen_2", label: "2-я дюжина (13–24)" },
                  { key: "dozen_3", label: "3-я дюжина (25–36)" },
                ] as { key: BetKey; label: string }[]
              ).map((d) => (
                <button
                  key={d.key}
                  type="button"
                  disabled={phase !== "betting"}
                  onClick={() => placeBet(d.key)}
                  className={`relative rounded-lg border py-1.5 text-[10px] font-extrabold transition cursor-pointer ${
                    bets[d.key]
                      ? "border-amber-400 bg-amber-400/20 text-amber-200"
                      : "border-white/15 bg-[#0e1b34] text-slate-200 hover:border-amber-400/45"
                  }`}
                >
                  {d.label}
                  {bets[d.key] && (
                    <span className="ml-1.5 rounded bg-amber-400 px-1 text-[9px] font-black text-slate-950">
                      {bets[d.key]}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Outside Bets (1-18, ЧЁТ, КРАСНОЕ, ЧЁРНОЕ, НЕЧЁТ, 19-36) */}
            <div className="grid grid-cols-6 gap-1 pl-[46px] pr-[56px]">
              {(
                [
                  { key: "low", label: "1–18", cls: "bg-[#0e1b34]" },
                  { key: "even", label: "ЧЁТ", cls: "bg-[#0e1b34]" },
                  { key: "red", label: "КРАСНОЕ", cls: "bg-rose-700/85" },
                  { key: "black", label: "ЧЁРНОЕ", cls: "bg-slate-900" },
                  { key: "odd", label: "НЕЧЁТ", cls: "bg-[#0e1b34]" },
                  { key: "high", label: "19–36", cls: "bg-[#0e1b34]" },
                ] as { key: BetKey; label: string; cls: string }[]
              ).map((o) => (
                <button
                  key={o.key}
                  type="button"
                  disabled={phase !== "betting"}
                  onClick={() => placeBet(o.key)}
                  className={`relative rounded-lg border py-2 text-[10px] font-black text-white transition cursor-pointer ${
                    bets[o.key] ? "border-amber-300 ring-1 ring-amber-300" : "border-white/15"
                  } ${o.cls}`}
                >
                  {o.label}
                  {bets[o.key] && (
                    <span className="ml-1 rounded bg-amber-400 px-1 text-[8px] font-black text-slate-950">
                      {bets[o.key]}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chips & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {chipSteps.map((val, idx) => (
              <button
                key={val}
                type="button"
                disabled={phase !== "betting"}
                onClick={() => setSelectedChipIdx(idx)}
                className={`flex h-9 min-w-[44px] items-center justify-center rounded-full border px-2 text-[10px] font-black tabular-nums transition cursor-pointer ${
                  safeChipIdx === idx
                    ? "scale-105 border-amber-300 bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950"
                    : "border-white/15 bg-[#121e3c] text-slate-200 hover:border-amber-400/45"
                }`}
              >
                {val}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={phase !== "betting" || totalBet === 0}
              onClick={() => setBets({})}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 text-[11px] font-bold text-slate-300 disabled:opacity-35 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Очистить</span>
            </button>
            <button
              type="button"
              disabled={phase !== "betting" || Object.keys(lastBets).length === 0}
              onClick={() => {
                const rep = round2(
                  Object.values(lastBets).reduce<number>((s, v) => s + (v ?? 0), 0)
                );
                if (rep <= balance) setBets({ ...lastBets });
              }}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 text-[11px] font-bold text-slate-300 disabled:opacity-35 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Повтор</span>
            </button>
            <button
              type="button"
              disabled={phase !== "betting" || totalBet === 0}
              onClick={spinWheel}
              className="glow-gold inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-sky-400 px-4 text-xs font-black uppercase tracking-wider text-slate-950 disabled:opacity-45 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-slate-950" />
              <span>Крутить</span>
            </button>
          </div>
        </div>

        {/* Bottom Balance / Bet / Win */}
        <div className="grid grid-cols-3 items-center gap-2 border-t border-white/10 pt-2">
          <div ref={currencyRef} className="relative">
            <p className="text-[9px] font-bold uppercase text-slate-400">БАЛАНС</p>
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
            <p className="text-[9px] font-bold uppercase text-slate-400">СТАВКА</p>
            <p className="text-xs sm:text-base font-black tabular-nums text-white">
              {totalBet.toLocaleString("ru-RU", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              {currencyInfo.symbol}
            </p>
          </div>

          <div className="text-right">
            <p className="text-[9px] font-bold uppercase text-slate-400">ВЫИГРЫШ</p>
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
    </div>
  );
}
