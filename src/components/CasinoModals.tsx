"use client";

import React, { useState } from "react";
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
import { useCasino } from "@/context/CasinoContext";

const PRESET_AMOUNTS = [20, 50, 100, 250, 500, 1000];

export default function CasinoModals() {
  const {
    balance,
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

  const [depositAmount, setDepositAmount] = useState<string>("100");
  const [paymentMethod, setPaymentMethod] = useState<"visa" | "mastercard" | "crypto">("visa");
  const [depositSuccess, setDepositSuccess] = useState<string | null>(null);

  // Auth tab state
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(depositAmount);
    if (Number.isNaN(numeric) || numeric <= 0) return;
    addBalance(numeric);
    setDepositSuccess(`${numeric.toFixed(2)} AZN balansınıza əlavə edildi!`);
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
      setAuthError(res.error ?? "Giriş zamanı xəta baş verdi.");
      return;
    }
    setLoginPassword("");
    setAuthModalOpen(false);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (regPassword !== regConfirm) {
      setAuthError("Şifrələr uyğun gəlmir.");
      return;
    }
    const res = register(regUsername, regEmail, regPassword);
    if (!res.ok) {
      setAuthError(res.error ?? "Qeydiyyat zamanı xəta baş verdi.");
      return;
    }
    setRegPassword("");
    setRegConfirm("");
    setAuthModalOpen(false);
  };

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
                  <h3 className="text-base font-black text-white">Balansı Artır (Depozit)</h3>
                  <p className="text-[11px] text-slate-400">
                    Cari balans:{" "}
                    <span className="font-bold text-amber-300">
                      {balance.toFixed(2)} AZN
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
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Ödəniş Üsulu
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {[
                      { id: "visa", label: "VISA", icon: <CreditCard className="h-4 w-4 text-sky-400" /> },
                      { id: "mastercard", label: "Mastercard", icon: <CreditCard className="h-4 w-4 text-orange-400" /> },
                      { id: "crypto", label: "Crypto", icon: <Bitcoin className="h-4 w-4 text-amber-400" /> },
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
                    Məbləğ seç (AZN)
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {PRESET_AMOUNTS.map((amt) => (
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
                        +{amt} AZN
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Fərdi Məbləğ (AZN)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="50000"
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
                  Dərhal Depozit Et ({depositAmount || 0} AZN)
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
                  {user.isLoggedIn ? "Oyunçu Profili" : "Daxil ol / Qeydiyyat"}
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
                    <p className="text-[10px] uppercase text-slate-400">Balans</p>
                    <p className="mt-1 text-xs font-black text-amber-300">
                      {balance.toFixed(2)} AZN
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
                    <p className="text-[10px] uppercase text-slate-400">Spin sayı</p>
                    <p className="mt-1 text-xs font-black text-sky-300">{user.totalSpins}</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
                    <p className="text-[10px] uppercase text-slate-400">Ümumi Uduş</p>
                    <p className="mt-1 text-xs font-black text-emerald-400 flex items-center justify-center gap-1">
                      <Trophy className="h-3 w-3" />
                      {user.totalWon.toFixed(0)} AZN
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
                    Depozit Et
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
                    Çıxış
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {/* Switcher Tabs: Giriş / Qeydiyyat */}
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
                    Daxil ol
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
                    Qeydiyyat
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
                        İstifadəçi adı və ya E-poçt
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="məs: Elvin_777 və ya player@gameru.az"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-xl border border-white/15 bg-[#090f20] px-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-300">Şifrə</label>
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
                      Hesaba Daxil Ol
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegisterSubmit} className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-slate-300">
                        İstifadəçi adı (Nik)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="məs: GameruVIP"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#090f20] px-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-300">E-poçt</label>
                      <input
                        type="email"
                        required
                        placeholder="player@gameru.az"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#090f20] px-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-xs font-bold text-slate-300">Şifrə</label>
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
                          Şifrə (təkrar)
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
                      Qeydiyyatı Tamamla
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
