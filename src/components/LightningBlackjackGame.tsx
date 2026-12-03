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

/** Custom PNG Playing Card loaded from /public/assets/cards/ (52 faces + royal blue back.png) */
function GraphicPlayingCard({ card, hidden = false }: { card: PlayingCard; hidden?: boolean }) {
  const src = hidden
    ? "/assets/cards/back.png"
    : `/assets/cards/${card.rank}_${card.suit}.png`;
  const alt = hidden ? "Закрытая карта" : `${card.rank} ${card.suit}`;

  return (
    <div className="relative h-[68px] w-[48px] sm:h-[94px] sm:w-[66px] md:h-[108px] md:w-[76px] shrink-0 select-none">
      <img
        src={src}
        alt={alt}
        decoding="async"
        draggable={false}
        className="h-full w-full object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.78)] pointer-events-none select-none"
      />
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
    <div className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-clip px-2 py-2 sm:px-5 sm:py-3">
      {/* Full-Viewport Seamless Table Blackjack Backdrop (zero black margins) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat scale-105 brightness-[0.42]"
        style={{ backgroundImage: "url('/backgrounds/lightning-blackjack-table.webp')" }}
      />

      {/* Top Bar (NO fake LIVE badge — Classic Table Blackjack) */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1040px] items-center justify-between gap-2">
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
      <div className="relative z-10 mx-auto my-2 flex w-full max-w-[980px] flex-1 flex-col items-center justify-center">
        <div className="relative aspect-[1024/571] w-full overflow-hidden">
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
      <div className="relative z-20 mx-auto w-full max-w-[820px] space-y-2.5 rounded-3xl border border-amber-400/25 bg-[#091124]/92 p-3 sm:p-4">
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
