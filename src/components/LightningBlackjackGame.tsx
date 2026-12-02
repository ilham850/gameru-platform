"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Home,
  Volume2,
  VolumeX,
  ChevronDown,
  Check,
  Zap,
  Sparkles,
  Play,
  Hand,
  PlusCircle,
  ChevronsUp,
} from "lucide-react";
import type { GameItem } from "@/data/games";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

type Suit = "♠" | "♥" | "♦" | "♣";
type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";

interface PlayingCard {
  id: string;
  rank: Rank;
  suit: Suit;
}

const SUITS: Suit[] = ["♠", "♥", "♦", "♣"];
const RANKS: Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const LIGHTNING_POOL = [2, 5, 8, 15, 25];

interface LightningBoard {
  "4-17": number;
  "18": number;
  "19": number;
  "20": number;
  "21": number;
  BJ: number;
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

function generateLightningBoard(): LightningBoard {
  const pick = (maxIdx: number) =>
    LIGHTNING_POOL[Math.floor(Math.random() * (maxIdx + 1))];
  return {
    "4-17": pick(1), // 2x or 5x
    "18": pick(2), // 2x, 5x, 8x
    "19": pick(2),
    "20": pick(3), // up to 15x
    "21": pick(4), // up to 25x
    BJ: LIGHTNING_POOL[Math.floor(Math.random() * 3) + 2], // 8x, 15x, 25x
  };
}

function getLightningMultiplierForHand(
  score: number,
  isNaturalBJ: boolean,
  board: LightningBoard
): number {
  if (isNaturalBJ) return board.BJ;
  if (score === 21) return board["21"];
  if (score === 20) return board["20"];
  if (score === 19) return board["19"];
  if (score === 18) return board["18"];
  return board["4-17"];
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
  const [lightningBoard, setLightningBoard] = useState<LightningBoard>(() =>
    generateLightningBoard()
  );
  const [activeLightningKey, setActiveLightningKey] = useState<keyof LightningBoard | null>(
    null
  );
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
    betAmount: number,
    board: LightningBoard
  ) => {
    setDealerRevealed(true);
    const pScore = handValue(finalPlayerCards);
    const dScore = handValue(finalDealerCards);
    const isPlayerBJ = finalPlayerCards.length === 2 && pScore === 21;
    const isDealerBJ = finalDealerCards.length === 2 && dScore === 21;

    let win = 0;
    let msg = "";
    let litKey: keyof LightningBoard | null = null;

    if (pScore > 21) {
      msg = `Перебор (${pScore}). Дилер выиграл.`;
    } else if (isPlayerBJ && !isDealerBJ) {
      const mult = getLightningMultiplierForHand(pScore, true, board);
      litKey = "BJ";
      win = round2(betAmount * (1 + mult));
      msg = `⚡ LIGHTNING BLACKJACK! Множитель ${mult}x • +${win.toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} ${currencyInfo.symbol}`;
    } else if (dScore > 21 || pScore > dScore) {
      const mult = getLightningMultiplierForHand(pScore, false, board);
      litKey =
        pScore === 21
          ? "21"
          : pScore === 20
          ? "20"
          : pScore === 19
          ? "19"
          : pScore === 18
          ? "18"
          : "4-17";
      win = round2(betAmount * (1 + mult));
      msg = `⚡ ПОБЕДА (${pScore} против ${dScore}) • Lightning ${mult}x • +${win.toLocaleString(
        "ru-RU",
        { minimumFractionDigits: 2, maximumFractionDigits: 2 }
      )} ${currencyInfo.symbol}`;
    } else if (pScore === dScore) {
      win = round2(betAmount);
      msg = `Ничья (${pScore} : ${dScore}) • Возврат ставки`;
    } else {
      msg = `Дилер выиграл (${dScore} против ${pScore})`;
    }

    setActiveLightningKey(litKey);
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
    betAmount: number,
    board: LightningBoard
  ) => {
    setPhase("dealer_turn");
    setDealerRevealed(true);
    const workingDealer = [...dCards];
    while (handValue(workingDealer) < 17) {
      workingDealer.push(drawRandomCard());
    }
    setTimeout(() => {
      setDealerCards(workingDealer);
      finishHand(pCards, workingDealer, betAmount, board);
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

    const newBoard = generateLightningBoard();
    setLightningBoard(newBoard);
    setActiveLightningKey(null);
    setLastWin(0);
    setCurrentBet(betToPlace);

    const pCards = [drawRandomCard(), drawRandomCard()];
    const dCards = [drawRandomCard(), drawRandomCard()];
    setPlayerCards(pCards);
    setDealerCards(dCards);
    setDealerRevealed(false);

    if (soundEnabled) playTone(520, 0.09, "triangle", 0.06);

    if (handValue(pCards) === 21) {
      setTimeout(() => finishHand(pCards, dCards, betToPlace, newBoard), 550);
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
        setTimeout(() => finishHand(nextCards, dealerCards, currentBet, lightningBoard), 400);
      } else {
        runDealerTurn(nextCards, dealerCards, currentBet, lightningBoard);
      }
    } else {
      actionLockRef.current = false;
    }
  };

  const handleStand = () => {
    if (phase !== "player_turn" || actionLockRef.current) return;
    actionLockRef.current = true;
    runDealerTurn(playerCards, dealerCards, currentBet, lightningBoard);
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
      setTimeout(() => finishHand(nextCards, dealerCards, doubledBet, lightningBoard), 450);
    } else {
      runDealerTurn(nextCards, dealerCards, doubledBet, lightningBoard);
    }
  };

  const renderCard = (card: PlayingCard, hidden = false) => {
    const isRed = card.suit === "♥" || card.suit === "♦";
    if (hidden) {
      return (
        <div className="flex h-24 w-16 sm:h-28 sm:w-20 items-center justify-center rounded-xl border-2 border-amber-400/60 bg-gradient-to-br from-[#172554] via-[#1e1b4b] to-[#0a1024] shadow-xl">
          <span className="text-xl font-black text-amber-300">G</span>
        </div>
      );
    }
    return (
      <div className="flex h-24 w-16 sm:h-28 sm:w-20 flex-col justify-between rounded-xl border-2 border-amber-300/70 bg-white p-2 text-left shadow-xl">
        <div className={`text-sm sm:text-base font-black leading-none ${isRed ? "text-rose-600" : "text-slate-900"}`}>
          {card.rank}
          <span className="block text-xs">{card.suit}</span>
        </div>
        <div className={`self-center text-2xl sm:text-3xl ${isRed ? "text-rose-600" : "text-slate-900"}`}>
          {card.suit}
        </div>
      </div>
    );
  };

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-hidden px-2.5 py-2.5 sm:px-5 sm:py-3"
      style={{
        background:
          "radial-gradient(circle at 50% 10%, rgba(251,191,36,0.22) 0%, rgba(15,40,56,0.85) 48%, #050814 92%)",
      }}
    >
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between gap-2">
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
            LIGHTNING BLACKJACK
          </h1>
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

      {/* Lightning Multipliers Strip */}
      <div className="mx-auto mt-2 w-full max-w-[820px] rounded-2xl border border-amber-400/35 bg-[#0a1228]/90 p-2.5 shadow-[0_0_25px_rgba(251,191,36,0.18)]">
        <div className="mb-1.5 flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-300">
          <Zap className="h-3.5 w-3.5 text-sky-300" />
          <span>LIGHTNING МНОЖИТЕЛИ РАУНДА</span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {(["4-17", "18", "19", "20", "21", "BJ"] as (keyof LightningBoard)[]).map(
            (key) => {
              const isLit = activeLightningKey === key;
              return (
                <div
                  key={key}
                  className={`flex flex-col items-center rounded-xl border py-1.5 transition ${
                    isLit
                      ? "border-amber-300 bg-gradient-to-b from-amber-400/40 to-sky-500/30 scale-105 shadow-[0_0_18px_rgba(251,191,36,0.7)]"
                      : "border-white/10 bg-[#060b18]"
                  }`}
                >
                  <span className="text-[9px] font-bold text-slate-400">{key}</span>
                  <span className="text-xs sm:text-sm font-black text-amber-300">
                    {lightningBoard[key]}x
                  </span>
                </div>
              );
            }
          )}
        </div>
      </div>

      {/* Main Felt Table: Dealer Hand + Status + Player Hand */}
      <div className="mx-auto my-2 flex w-full max-w-[820px] flex-1 flex-col items-center justify-center gap-4 rounded-3xl border-2 border-amber-400/35 bg-gradient-to-b from-[#0b2538]/90 via-[#081a2b]/95 to-[#06101e]/95 p-4 sm:p-6 shadow-[0_24px_65px_rgba(0,0,0,0.75)]">
        {/* Dealer Area */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-slate-300">
              ДИЛЕР
            </span>
            {dealerCards.length > 0 && (
              <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5 text-xs font-black tabular-nums text-white">
                {dealerScore}
              </span>
            )}
          </div>
          <div className="flex min-h-[104px] items-center justify-center gap-2">
            {dealerCards.length === 0 ? (
              <div className="flex h-24 w-16 items-center justify-center rounded-xl border border-dashed border-white/15 text-xs text-slate-500">
                —
              </div>
            ) : (
              dealerCards.map((c, idx) => (
                <div key={c.id}>{renderCard(c, idx === 1 && !dealerRevealed)}</div>
              ))
            )}
          </div>
        </div>

        {/* Status Pill */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-black/60 px-4 py-1.5 text-center text-[11px] sm:text-xs font-extrabold text-amber-200">
          <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          <span>{statusMsg}</span>
        </div>

        {/* Player Area */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex min-h-[104px] items-center justify-center gap-2">
            {playerCards.length === 0 ? (
              <div className="flex h-24 w-16 items-center justify-center rounded-xl border border-dashed border-amber-400/30 text-xs text-slate-500">
                —
              </div>
            ) : (
              playerCards.map((c) => <div key={c.id}>{renderCard(c)}</div>)
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-amber-300">
              ВАША РУКА
            </span>
            {playerCards.length > 0 && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-black tabular-nums ${
                  playerScore > 21
                    ? "bg-rose-600 text-white"
                    : playerScore === 21
                    ? "bg-amber-400 text-slate-950"
                    : "bg-sky-500/25 text-sky-200 border border-sky-400/40"
                }`}
              >
                {playerScore}
              </span>
            )}
          </div>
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
