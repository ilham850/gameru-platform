"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Wallet,
  CreditCard,
  Bitcoin,
  CheckCircle2,
  User,
  LogOut,
  Trophy,
  Sparkles,
  LogIn,
  UserPlus,
  AlertCircle,
} from "lucide-react";
import { CURRENCY_LIST, useCasino } from "@/context/CasinoContext";

export default function CasinoModals() {
  const {
    balance,
    currency,
    setCurrency,
    currencyInfo,
    convertFromRub,
    addBalance,
    user,
    login,
    register,
    logout,
    depositModalOpen,
    setDepositModalOpen,
    authModalOpen,
    setAuthModalOpen,
  } = useCasino();

  const [depositAmount, setDepositAmount] = useState<string>(
    String(currencyInfo.depositPresets[1])
  );
  const [paymentMethod, setPaymentMethod] = useState<"visa" | "mastercard" | "crypto">("visa");
  const [depositSuccess, setDepositSuccess] = useState<string | null>(null);

  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  // Sync default deposit preset when currency changes
  useEffect(() => {
    setDepositAmount(String(currencyInfo.depositPresets[1]));
  }, [currencyInfo.depositPresets]);

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(depositAmount);
    if (Number.isNaN(numeric) || numeric <= 0) return;
    addBalance(numeric);
    setDepositSuccess(
      `${numeric.toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} ${currencyInfo.symbol} зачислено на ваш баланс!`
    );
    setTimeout(() => {
      setDepositSuccess(null);
      setDepositModalOpen(false);
    }, 1100);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = login(loginIdentifier, loginPassword);
    if (!res.ok) {
      setAuthError(res.error ?? "Ошибка при входе в аккаунт.");
      return;
    }
    setLoginPassword("");
    setAuthModalOpen(false);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (regPassword !== regConfirm) {
      setAuthError("Пароли не совпадают.");
      return;
    }
    const res = register(regUsername, regEmail, regPassword);
    if (!res.ok) {
      setAuthError(res.error ?? "Ошибка при регистрации.");
      return;
    }
    setRegPassword("");
    setRegConfirm("");
    setAuthModalOpen(false);
  };

  const totalWonInCurrency = convertFromRub(user.totalWonRub);

  return (
    <>
      {/* Deposit Modal */}
      {depositModalOpen && (
        <div
          onClick={() => setDepositModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-amber-400/25 bg-[#0c1428] p-6 shadow-[0_0_50px_rgba(251,191,36,0.15)]"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Пополнение баланса</h3>
                  <p className="text-[11px] text-slate-400">
                    Текущий баланс:{" "}
                    <span className="font-bold text-amber-300">
                      {balance.toLocaleString("ru-RU", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      {currencyInfo.symbol} ({currency})
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDepositModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {depositSuccess ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <CheckCircle2 className="h-14 w-14 text-emerald-400 mb-3" />
                <p className="text-base font-extrabold text-white">{depositSuccess}</p>
              </div>
            ) : (
              <form onSubmit={handleDeposit} className="mt-4 space-y-4">
                {/* Currency Switcher inside Deposit Modal */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Валюта счёта
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {CURRENCY_LIST.map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => setCurrency(item.code)}
                        className={`rounded-xl border py-2 text-xs font-black transition cursor-pointer ${
                          currency === item.code
                            ? "border-amber-400 bg-amber-400/15 text-amber-300"
                            : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25"
                        }`}
                      >
                        {item.code} ({item.symbol})
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Способ оплаты
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {[
                      { id: "visa", label: "VISA / МИР", icon: <CreditCard className="h-4 w-4 text-sky-400" /> },
                      { id: "mastercard", label: "Mastercard", icon: <CreditCard className="h-4 w-4 text-orange-400" /> },
                      { id: "crypto", label: "Крипто", icon: <Bitcoin className="h-4 w-4 text-amber-400" /> },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id as "visa" | "mastercard" | "crypto")}
                        className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition cursor-pointer ${
                          paymentMethod === m.id
                            ? "border-amber-400 bg-amber-400/15 text-white"
                            : "border-white/10 bg-white/5 text-slate-400 hover:border-white/25"
                        }`}
                      >
                        {m.icon}
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Выберите сумму ({currency})
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {currencyInfo.depositPresets.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setDepositAmount(String(amt))}
                        className={`rounded-xl border py-2 text-xs font-extrabold transition cursor-pointer ${
                          Number(depositAmount) === amt
                            ? "border-sky-400 bg-sky-500/20 text-sky-200"
                            : "border-white/10 bg-[#121d38] text-slate-300 hover:border-white/25"
                        }`}
                      >
                        +{amt.toLocaleString("ru-RU")} {currencyInfo.symbol}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Своя сумма ({currency})
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10000000"
                    step="1"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#090f20] px-3.5 text-sm font-bold text-white outline-none focus:border-amber-400"
                  />
                </div>

                <button
                  type="submit"
                  className="glow-gold h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 cursor-pointer"
                >
                  Пополнить ({depositAmount || 0} {currencyInfo.symbol})
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Auth (Login / Register) & Profile Modal */}
      {authModalOpen && (
        <div
          onClick={() => {
            setAuthError(null);
            setAuthModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-amber-400/30 bg-[#0c1428] p-6 shadow-[0_0_50px_rgba(251,191,36,0.16)]"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
                  <User className="h-5 w-5" />
                </div>
                <h3 className="text-base font-black text-white">
                  {user.isLoggedIn ? "Профиль игрока" : "Вход / Регистрация"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setAuthModalOpen(false);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {user.isLoggedIn ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-[#111c36] p-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-sky-500 text-lg font-black text-slate-950">
                    {user.username.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-black text-white">
                        {user.username}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-300">
                        <Sparkles className="h-3 w-3" />
                        {user.vipLevel}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-400">{user.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
                    <p className="text-[10px] uppercase text-slate-400">Баланс</p>
                    <p className="mt-1 text-xs font-black text-amber-300">
                      {balance.toLocaleString("ru-RU", { maximumFractionDigits: 2 })}{" "}
                      {currencyInfo.symbol}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
                    <p className="text-[10px] uppercase text-slate-400">Спины</p>
                    <p className="mt-1 text-xs font-black text-sky-300">{user.totalSpins}</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
                    <p className="text-[10px] uppercase text-slate-400">Выигрыш</p>
                    <p className="mt-1 text-xs font-black text-emerald-400 flex items-center justify-center gap-1">
                      <Trophy className="h-3 w-3" />
                      {totalWonInCurrency.toLocaleString("ru-RU", {
                        maximumFractionDigits: 0,
                      })}{" "}
                      {currencyInfo.symbol}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalOpen(false);
                      setDepositModalOpen(true);
                    }}
                    className="flex-1 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950 hover:brightness-110 cursor-pointer"
                  >
                    Пополнить
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setAuthTab("login");
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Выйти
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#080d1c] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab("login");
                      setAuthError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                      authTab === "login"
                        ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Вход
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab("register");
                      setAuthError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                      authTab === "register"
                        ? "bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Регистрация
                  </button>
                </div>

                {authError && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    <span>{authError}</span>
                  </div>
                )}

                {authTab === "login" ? (
                  <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                    <div>
                      <label className="text-xs font-bold text-slate-300">
                        Имя пользователя или Email
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="напр.: Alex_777 или player@gameru.ru"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-xl border border-white/15 bg-[#090f20] px-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-300">Пароль</label>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-xl border border-white/15 bg-[#090f20] px-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                    <button
                      type="submit"
                      className="glow-gold h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 cursor-pointer"
                    >
                      Войти в аккаунт
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegisterSubmit} className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-slate-300">
                        Имя пользователя (Ник)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="напр.: GameruVIP"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#090f20] px-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-300">Email</label>
                      <input
                        type="email"
                        required
                        placeholder="player@gameru.ru"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#090f20] px-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-xs font-bold text-slate-300">Пароль</label>
                        <input
                          type="password"
                          required
                          placeholder="••••••"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#090f20] px-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-300">
                          Повторите пароль
                        </label>
                        <input
                          type="password"
                          required
                          placeholder="••••••"
                          value={regConfirm}
                          onChange={(e) => setRegConfirm(e.target.value)}
                          className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#090f20] px-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="glow-gold mt-1 h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 cursor-pointer"
                    >
                      Зарегистрироваться
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
