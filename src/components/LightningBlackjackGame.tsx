"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Home,
  Volume2,
  VolumeX,
  ChevronDown,
  Check,
  Sparkles,
  Play,
  Hand,
  PlusCircle,
  ChevronsUp,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

type Suit = "spades" | "hearts" | "diamonds" | "clubs";
type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";

interface PlayingCard {
  id: string;
  rank: Rank;
  suit: Suit;
}

const SUITS: Suit[] = ["spades", "hearts", "diamonds", "clubs"];
const RANKS: Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const WIN_MULTIPLIER = 2;

function SuitSvg({ suit, className }: { suit: Suit; className?: string }) {
  const isRed = suit === "hearts" || suit === "diamonds";
  const fill = isRed ? "#dc2626" : "#0f172a";
  if (suit === "hearts") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
    );
  }
  if (suit === "diamonds") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
        <path d="M12 2L4.5 12 12 22l7.5-10L12 2z" />
      </svg>
    );
  }
  if (suit === "spades") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
        <path d="M12 2C9 6.5 4 10 4 14a4.5 4.5 0 007.5 3.35V19H9v2h6v-2h-2.5v-1.65A4.5 4.5 0 0020 14c0-4-5-7.5-8-12z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill={fill} aria-hidden="true">
      <circle cx="12" cy="7.5" r="4" />
      <circle cx="7.5" cy="13" r="4" />
      <circle cx="16.5" cy="13" r="4" />
      <path d="M10.5 15h3l1.2 6h-5.4l1.2-6z" />
    </svg>
  );
}

/** Custom Graphic Playing Card (Royal Sapphire Patterned Back + Crisp Vector Face — Zero Emojis) */
function GraphicPlayingCard({ card, hidden = false }: { card: PlayingCard; hidden?: boolean }) {
  if (hidden) {
    return (
      <div className="relative h-[68px] w-[48px] sm:h-[94px] sm:w-[66px] md:h-[108px] md:w-[76px] overflow-hidden rounded-lg sm:rounded-xl border-2 border-[#f8fafc] bg-[#0b2566] p-1 shadow-[0_8px_22px_rgba(0,0,0,0.75)] select-none">
        <svg viewBox="0 0 60 88" className="h-full w-full" aria-label="Рубашка карты">
          <defs>
            <pattern id="royalBackPattern" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M5 0L10 5L5 10L0 5Z" fill="none" stroke="#60a5fa" strokeWidth="0.8" opacity="0.55" />
              <circle cx="5" cy="5" r="1.1" fill="#bfdbfe" opacity="0.65" />
            </pattern>
            <linearGradient id="royalBackGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="50%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect x="1.5" y="1.5" width="57" height="85" rx="4" fill="url(#royalBackGrad)" stroke="#93c5fd" strokeWidth="1.5" />
          <rect x="4.5" y="4.5" width="51" height="79" rx="2.5" fill="url(#royalBackPattern)" stroke="#dbeafe" strokeWidth="0.9" />
          <polygon points="30,24 42,44 30,64 18,44" fill="#0f2b75" stroke="#fde047" strokeWidth="1.4" />
          <polygon points="30,31 37,44 30,57 23,44" fill="#1d4ed8" stroke="#bfdbfe" strokeWidth="1" />
          <circle cx="30" cy="44" r="4" fill="#fde047" />
        </svg>
      </div>
    );
  }

  const isRed = card.suit === "hearts" || card.suit === "diamonds";
  const isCourt = card.rank === "J" || card.rank === "Q" || card.rank === "K";

  return (
    <div className="relative flex h-[68px] w-[48px] sm:h-[94px] sm:w-[66px] md:h-[108px] md:w-[76px] flex-col justify-between overflow-hidden rounded-lg sm:rounded-xl border border-amber-300/80 bg-gradient-to-b from-[#ffffff] to-[#f4f1ea] p-1 sm:p-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.75)] select-none">
      {/* Subtle Inner Frame */}
      <div className="pointer-events-none absolute inset-[3px] rounded-[6px] border border-amber-500/20" />

      {/* Top-Left Index */}
      <div
        className={`relative z-10 flex flex-col items-center self-start leading-none ${
          isRed ? "text-red-600" : "text-slate-900"
        }`}
      >
        <span className="text-[11px] sm:text-sm font-black tracking-tighter">{card.rank}</span>
        <SuitSvg suit={card.suit} className="mt-0.5 h-2.5 w-2.5 sm:h-3 sm:w-3" />
      </div>

      {/* Center Graphic Emblem */}
      <div className="relative z-10 flex items-center justify-center">
        {isCourt ? (
          <div className="flex flex-col items-center">
            <svg viewBox="0 0 28 18" className="h-3 w-4 sm:h-4 sm:w-6" aria-hidden="true">
              <path
                d="M2 15L5 5l6 5 3-7 3 7 6-5 3 10H2z"
                fill="#f59e0b"
                stroke="#92400e"
                strokeWidth="1.2"
              />
            </svg>
            <SuitSvg suit={card.suit} className="h-5 w-5 sm:h-7 sm:w-7" />
          </div>
        ) : (
          <SuitSvg
            suit={card.suit}
            className={card.rank === "A" ? "h-7 w-7 sm:h-10 sm:w-10" : "h-5 w-5 sm:h-8 sm:w-8"}
          />
        )}
      </div>

      {/* Bottom-Right Mirrored Index */}
      <div
        className={`relative z-10 flex rotate-180 flex-col items-center self-end leading-none ${
          isRed ? "text-red-600" : "text-slate-900"
        }`}
      >
        <span className="text-[11px] sm:text-sm font-black tracking-tighter">{card.rank}</span>
        <SuitSvg suit={card.suit} className="mt-0.5 h-2.5 w-2.5 sm:h-3 sm:w-3" />
      </div>
    </div>
  );
}

function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function drawRandomCard(): PlayingCard {
  const rank = RANKS[Math.floor(Math.random() * RANKS.length)];
  const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
  return { id: `c-${Date.now()}-${Math.random()}`, rank, suit };
}

function handValue(cards: PlayingCard[]): number {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === "A") {
      total += 11;
      aces += 1;
    } else if (c.rank === "K" || c.rank === "Q" || c.rank === "J") {
      total += 10;
    } else {
      total += Number(c.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

function playTone(freq: number, dur = 0.1, type: OscillatorType = "triangle", vol = 0.06) {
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

export default function LightningBlackjackGame({ game }: { game: GameItem }) {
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

  const [phase, setPhase] = useState<"betting" | "player_turn" | "dealer_turn" | "result">(
    "betting"
  );
  const [selectedChipIdx, setSelectedChipIdx] = useState<number>(1);
  const [currentBet, setCurrentBet] = useState<number>(0);
  const [playerCards, setPlayerCards] = useState<PlayingCard[]>([]);
  const [dealerCards, setDealerCards] = useState<PlayingCard[]>([]);
  const [dealerRevealed, setDealerRevealed] = useState<boolean>(false);
  const [lastWin, setLastWin] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState<string>(
    "Выберите ставку и нажмите «Раздать»"
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState<boolean>(false);

  const currencyRef = useRef<HTMLDivElement | null>(null);
  const actionLockRef = useRef<boolean>(false);

  const chipSteps = currencyInfo.betSteps.slice(0, 6);
  const safeChipIdx = Math.min(selectedChipIdx, chipSteps.length - 1);
  const activeChip = chipSteps[safeChipIdx];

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
      setCurrentBet(chipSteps[Math.min(1, chipSteps.length - 1)] ?? 10);
    }
  }, [currency, phase, chipSteps]);

  const playerScore = handValue(playerCards);
  const dealerScore = dealerRevealed
    ? handValue(dealerCards)
    : dealerCards[0]
    ? handValue([dealerCards[0]])
    : 0;

  const finishHand = (
    finalPlayerCards: PlayingCard[],
    finalDealerCards: PlayingCard[],
    betAmount: number
  ) => {
    setDealerRevealed(true);
    const pScore = handValue(finalPlayerCards);
    const dScore = handValue(finalDealerCards);
    const isPlayerBJ = finalPlayerCards.length === 2 && pScore === 21;
    const isDealerBJ = finalDealerCards.length === 2 && dScore === 21;

    let win = 0;
    let msg = "";

    if (pScore > 21) {
      msg = `Перебор (${pScore}). Дилер выиграл.`;
    } else if (isPlayerBJ && !isDealerBJ) {
      win = round2(betAmount * WIN_MULTIPLIER);
      msg = `BLACKJACK! Выплата 2x • +${win.toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} ${currencyInfo.symbol}`;
    } else if (isDealerBJ && !isPlayerBJ) {
      msg = `У дилера Blackjack (${dScore}). Дилер выиграл.`;
    } else if (dScore > 21 || pScore > dScore) {
      win = round2(betAmount * WIN_MULTIPLIER);
      msg =
        dScore > 21
          ? `ПОБЕДА (перебор дилера ${dScore}) • Выплата 2x • +${win.toLocaleString(
              "ru-RU",
              { minimumFractionDigits: 2, maximumFractionDigits: 2 }
            )} ${currencyInfo.symbol}`
          : `ПОБЕДА (${pScore} против ${dScore}) • Выплата 2x • +${win.toLocaleString(
              "ru-RU",
              { minimumFractionDigits: 2, maximumFractionDigits: 2 }
            )} ${currencyInfo.symbol}`;
    } else if (pScore === dScore) {
      win = round2(betAmount);
      msg = `Ничья (${pScore} : ${dScore}) • Возврат ставки`;
    } else {
      msg = `Дилер выиграл (${dScore} против ${pScore})`;
    }

    setPhase("result");
    setLastWin(win);
    setStatusMsg(msg);
    actionLockRef.current = false;

    if (win > 0) {
      addBalance(win);
      if (soundEnabled) playTone(760, 0.18, "triangle", 0.08);
    }
    // Award +1 point on winning hands (win > betAmount)
    recordSpinStats(win > betAmount ? win : 0, game.title, game.slug);
  };

  const runDealerTurn = (
    pCards: PlayingCard[],
    dCards: PlayingCard[],
    betAmount: number
  ) => {
    setPhase("dealer_turn");
    setDealerRevealed(true);
    const workingDealer = [...dCards];
    while (handValue(workingDealer) < 17) {
      workingDealer.push(drawRandomCard());
    }
    setTimeout(() => {
      setDealerCards(workingDealer);
      finishHand(pCards, workingDealer, betAmount);
    }, 650);
  };

  const handleDeal = () => {
    if (actionLockRef.current || (phase !== "betting" && phase !== "result")) return;
    const betToPlace = currentBet > 0 ? currentBet : activeChip;
    if (betToPlace <= 0 || betToPlace > balance) {
      setStatusMsg("Недостаточно средств на балансе!");
      setDepositModalOpen(true);
      return;
    }

    actionLockRef.current = true;
    const ok = deductBalance(betToPlace, "bet");
    if (!ok) {
      actionLockRef.current = false;
      setStatusMsg("Недостаточно средств на балансе!");
      setDepositModalOpen(true);
      return;
    }

    setLastWin(0);
    setCurrentBet(betToPlace);

    const pCards = [drawRandomCard(), drawRandomCard()];
    const dCards = [drawRandomCard(), drawRandomCard()];
    setPlayerCards(pCards);
    setDealerCards(dCards);
    setDealerRevealed(false);

    if (soundEnabled) playTone(520, 0.09, "triangle", 0.06);

    if (handValue(pCards) === 21) {
      setTimeout(() => finishHand(pCards, dCards, betToPlace), 550);
    } else {
      setPhase("player_turn");
      setStatusMsg("Ваш ход: Взять карту, Хватит или Удвоить");
      actionLockRef.current = false;
    }
  };

  const handleHit = () => {
    if (phase !== "player_turn" || actionLockRef.current) return;
    actionLockRef.current = true;
    const nextCards = [...playerCards, drawRandomCard()];
    setPlayerCards(nextCards);
    if (soundEnabled) playTone(600, 0.07, "sine", 0.05);

    const score = handValue(nextCards);
    if (score >= 21) {
      if (score > 21) {
        setTimeout(() => finishHand(nextCards, dealerCards, currentBet), 400);
      } else {
        runDealerTurn(nextCards, dealerCards, currentBet);
      }
    } else {
      actionLockRef.current = false;
    }
  };

  const handleStand = () => {
    if (phase !== "player_turn" || actionLockRef.current) return;
    actionLockRef.current = true;
    runDealerTurn(playerCards, dealerCards, currentBet);
  };

  const handleDouble = () => {
    if (phase !== "player_turn" || actionLockRef.current || playerCards.length !== 2) return;
    if (balance < currentBet) {
      setStatusMsg("Недостаточно средств для удвоения!");
      setDepositModalOpen(true);
      return;
    }
    actionLockRef.current = true;
    const ok = deductBalance(currentBet, "bet");
    if (!ok) {
      actionLockRef.current = false;
      return;
    }
    const doubledBet = round2(currentBet * 2);
    setCurrentBet(doubledBet);
    const nextCards = [...playerCards, drawRandomCard()];
    setPlayerCards(nextCards);
    if (soundEnabled) playTone(660, 0.1, "triangle", 0.07);

    if (handValue(nextCards) > 21) {
      setTimeout(() => finishHand(nextCards, dealerCards, doubledBet), 450);
    } else {
      runDealerTurn(nextCards, dealerCards, doubledBet);
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-clip bg-[#060b1a] px-2 py-2 sm:px-5 sm:py-3">
      {/* Top Bar (NO fake LIVE badge — Classic Table Blackjack) */}
      <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/35 bg-[#0c1633]/90 px-3 text-xs font-extrabold text-amber-200 transition hover:border-amber-300"
        >
          <Home className="h-4 w-4" />
          <span className="hidden sm:inline">На главную</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="rounded-md border border-amber-400/50 bg-amber-400/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
            CLASSIC
          </span>
          <h1 className="text-xs sm:text-base font-black uppercase tracking-wider text-amber-200">
            TABLE BLACKJACK
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          aria-label="Звук"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/30 bg-[#0c1633]/90 text-amber-200 hover:border-amber-300 cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      {/* Main Clean Emerald Felt Table (lightning-blackjack-table.webp + Dynamic Graphic Cards) */}
      <div className="mx-auto my-2 flex w-full max-w-[980px] flex-1 flex-col items-center justify-center">
        <div className="relative aspect-[1024/571] w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-amber-400/35 shadow-[0_24px_75px_rgba(0,0,0,0.88)]">
          <img
            src="/backgrounds/lightning-blackjack-table.webp"
            alt="LIGHTNING BLACKJACK — TABLE BLACKJACK"
            decoding="async"
            draggable={false}
            className="h-full w-full object-contain pointer-events-none select-none"
          />

          {/* Dealer Hand positioned cleanly on upper felt above TABLE BLACKJACK crest */}
          <div
            style={{ top: "29%" }}
            className="absolute inset-x-0 z-10 flex flex-col items-center gap-1"
          >
            <div className="flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-black/65 px-2.5 py-0.5">
              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-amber-200">
                ДИЛЕР
              </span>
              {dealerCards.length > 0 && (
                <span className="text-[10px] sm:text-xs font-black tabular-nums text-white">
                  {dealerScore}
                </span>
              )}
            </div>
            <div className="flex items-center justify-center -space-x-2 sm:-space-x-1.5">
              {dealerCards.map((c, idx) => (
                <GraphicPlayingCard
                  key={c.id}
                  card={c}
                  hidden={idx === 1 && !dealerRevealed}
                />
              ))}
            </div>
          </div>

          {/* Player Hand positioned cleanly on lower center felt box */}
          <div
            style={{ bottom: "11%" }}
            className="absolute inset-x-0 z-10 flex flex-col items-center gap-1"
          >
            <div className="flex items-center justify-center -space-x-2 sm:-space-x-1.5">
              {playerCards.map((c) => (
                <GraphicPlayingCard key={c.id} card={c} />
              ))}
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-black/70 px-2.5 py-0.5">
              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-amber-300">
                ВАША РУКА
              </span>
              {playerCards.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] sm:text-xs font-black tabular-nums ${
                    playerScore > 21
                      ? "bg-rose-600 text-white"
                      : playerScore === 21
                      ? "bg-amber-400 text-slate-950"
                      : "text-sky-200"
                  }`}
                >
                  {playerScore}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Clean Compact Status Pill below Table */}
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-[#0c1633]/90 px-4 py-1 text-center text-[11px] sm:text-xs font-extrabold text-amber-200">
          <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      </div>

      {/* Action Buttons & Chips Deck */}
      <div className="mx-auto w-full max-w-[820px] space-y-2.5 rounded-3xl border border-amber-400/25 bg-[#091124]/95 p-3 sm:p-4">
        {phase === "player_turn" ? (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleHit}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Взять (Hit)</span>
            </button>
            <button
              type="button"
              onClick={handleStand}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:brightness-110 cursor-pointer"
            >
              <Hand className="h-4 w-4" />
              <span>Хватит (Stand)</span>
            </button>
            <button
              type="button"
              disabled={playerCards.length !== 2 || balance < currentBet}
              onClick={handleDouble}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/20 text-xs font-black uppercase tracking-wider text-sky-200 transition hover:bg-sky-500/30 disabled:opacity-35 cursor-pointer"
            >
              <ChevronsUp className="h-4 w-4" />
              <span>Удвоить (x2)</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {chipSteps.map((val, idx) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setSelectedChipIdx(idx);
                    setCurrentBet(val);
                  }}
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

            <button
              type="button"
              disabled={phase === "dealer_turn"}
              onClick={handleDeal}
              className="glow-gold inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-sky-400 px-6 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 disabled:opacity-45 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-slate-950" />
              <span>Раздать</span>
            </button>
          </div>
        )}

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
                disabled={phase === "player_turn" || phase === "dealer_turn"}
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
              {currentBet.toLocaleString("ru-RU", {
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
