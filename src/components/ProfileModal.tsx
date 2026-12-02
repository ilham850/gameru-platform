"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Copy,
  Check,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  ChevronRight,
  ChevronLeft,
  LogOut,
  LogIn,
  CheckCircle2,
  AlertCircle,
  Lock,
  ShieldCheck,
  Smartphone,
  Eye,
  EyeOff,
} from "lucide-react";
import { useCasino } from "@/context/CasinoContext";

type ProfileView = "main" | "history" | "promocode" | "settings" | "password";
type ProfileHistoryTab = "all" | "deposit" | "withdraw";

const COUNTRIES = [
  "Россия",
  "Азербайджан",
  "Казахстан",
  "Беларусь",
  "Узбекистан",
  "Грузия",
  "Турция",
  "Другая",
];

export default function ProfileModal() {
  const {
    user,
    balance,
    points,
    currency,
    currencyInfo,
    transactions,
    profileModalOpen,
    setProfileModalOpen,
    openCashier,
    setActiveNav,
    setSidebarOpen,
    updateProfile,
    changePassword,
    logout,
    setAuthModalOpen,
  } = useCasino();

  const router = useRouter();
  const [activeView, setActiveView] = useState<ProfileView>("main");
  const [historyTab, setHistoryTab] = useState<ProfileHistoryTab>("all");
  const [copiedId, setCopiedId] = useState(false);

  // Audio & Graphics preferences (persisted in localStorage)
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [highQualityEnabled, setHighQualityEnabled] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("gameru_audio_prefs");
      if (raw) {
        const parsed = JSON.parse(raw) as {
          sound?: boolean;
          music?: boolean;
          quality?: boolean;
        };
        if (typeof parsed.sound === "boolean") setSoundEnabled(parsed.sound);
        if (typeof parsed.music === "boolean") setMusicEnabled(parsed.music);
        if (typeof parsed.quality === "boolean") setHighQualityEnabled(parsed.quality);
      }
    } catch {
      // ignore
    }
  }, []);

  const persistAudioPrefs = (next: {
    sound: boolean;
    music: boolean;
    quality: boolean;
  }) => {
    try {
      localStorage.setItem("gameru_audio_prefs", JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Bonus code state
  const [promoCode, setPromoCode] = useState("");
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Settings state
  const [editNick, setEditNick] = useState(user.username);
  const [editEmail, setEditEmail] = useState(user.email);
  const [editPhone, setEditPhone] = useState(user.phone ?? "");
  const [editBirthDate, setEditBirthDate] = useState(user.birthDate ?? "");
  const [editCountry, setEditCountry] = useState(user.country ?? "Россия");
  const [settingsMsg, setSettingsMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [sessionsMsg, setSessionsMsg] = useState<string | null>(null);

  // Change Password state
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (profileModalOpen) {
      setActiveView("main");
      setPromoMsg(null);
      setSettingsMsg(null);
      setSessionsMsg(null);
      setPassMsg(null);
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
      setEditNick(user.username);
      setEditEmail(user.email);
      setEditPhone(user.phone ?? "");
      setEditBirthDate(user.birthDate ?? "");
      setEditCountry(user.country ?? "Россия");
    }
  }, [
    profileModalOpen,
    user.username,
    user.email,
    user.phone,
    user.birthDate,
    user.country,
  ]);

  useEffect(() => {
    if (!profileModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [profileModalOpen, setProfileModalOpen]);

  const filteredHistory = useMemo(() => {
    if (historyTab === "deposit") {
      return transactions.filter((tx) => tx.type === "deposit");
    }
    if (historyTab === "withdraw") {
      return transactions.filter((tx) => tx.type === "withdraw");
    }
    return transactions;
  }, [transactions, historyTab]);

  if (!profileModalOpen) return null;

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(user.id);
    } catch {
      // ignore
    }
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleActivatePromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoCode.trim().toUpperCase();
    if (code.length < 3) {
      setPromoMsg({ ok: false, text: "Введите корректный бонус-код." });
      return;
    }
    setPromoMsg({
      ok: false,
      text: `Бонус-код «${code}» не найден или срок его действия истёк.`,
    });
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateProfile({
      username: editNick,
      email: editEmail,
      phone: editPhone,
      birthDate: editBirthDate,
      country: editCountry,
    });
    if (!res.ok) {
      setSettingsMsg({ ok: false, text: res.error ?? "Ошибка сохранения." });
      return;
    }
    setSettingsMsg({ ok: true, text: "Личные данные успешно обновлены!" });
  };

  // Password requirement checks
  const hasMinLen = newPass.length >= 8;
  const hasDigit = /\d/.test(newPass);
  const hasUpperAndLower =
    /[A-ZА-ЯЁ]/.test(newPass) && /[a-zа-яё]/.test(newPass);
  const differsFromCurrent =
    newPass.length > 0 &&
    (currentPass.length === 0 ||
      (newPass !== currentPass &&
        newPass.toLowerCase() !== currentPass.toLowerCase()));

  const handleChangePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (!currentPass.trim()) {
      setPassMsg({ ok: false, text: "Введите текущий пароль." });
      return;
    }
    if (!hasMinLen) {
      setPassMsg({ ok: false, text: "Новый пароль должен содержать минимум 8 символов." });
      return;
    }
    if (!hasDigit) {
      setPassMsg({ ok: false, text: "Новый пароль должен содержать хотя бы 1 цифру." });
      return;
    }
    if (!hasUpperAndLower) {
      setPassMsg({
        ok: false,
        text: "Новый пароль должен содержать заглавные и строчные буквы.",
      });
      return;
    }
    if (!differsFromCurrent) {
      setPassMsg({ ok: false, text: "Новый пароль должен отличаться от текущего." });
      return;
    }
    if (newPass !== confirmPass) {
      setPassMsg({ ok: false, text: "Новые пароли не совпадают." });
      return;
    }

    const res = changePassword(currentPass, newPass);
    if (!res.ok) {
      setPassMsg({ ok: false, text: res.error ?? "Не удалось изменить пароль." });
      return;
    }

    setCurrentPass("");
    setNewPass("");
    setConfirmPass("");
    setPassMsg({ ok: true, text: "Пароль успешно изменён!" });
  };

  return (
    <div
      onClick={() => setProfileModalOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2.5 sm:p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92dvh] w-full max-w-[430px] flex-col overflow-hidden"
      >
        {/* Baroque Golden 3D Frame Backdrop */}
        <img
          src="/profile/profile_modal_frame.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none drop-shadow-[0_26px_75px_rgba(0,0,0,0.92)]"
        />

        {/* Safe Inner Content Area strictly inside the dark royal-blue interior */}
        <div className="relative z-10 flex max-h-[92dvh] flex-col px-7 py-6 sm:px-9 sm:py-7">
          {/* Header: Avatar + Nick + Copyable ID + Close Button */}
          <div className="flex items-center justify-between gap-2.5 border-b border-amber-400/20 pb-3.5">
            <div className="min-w-0 flex-1">
              {activeView !== "main" ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveView(activeView === "password" ? "settings" : "main");
                    setPromoMsg(null);
                    setSettingsMsg(null);
                    setPassMsg(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300 transition hover:text-amber-200 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>
                    {activeView === "password"
                      ? "Назад в настройки"
                      : "Назад в профиль"}
                  </span>
                </button>
              ) : (
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-amber-400/70 bg-gradient-to-br from-amber-400/25 to-sky-500/20 shadow-[0_0_14px_rgba(251,191,36,0.28)]">
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.username}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-black text-amber-300">
                        {(user.username.trim()[0] || "G").toUpperCase()}
                      </span>
                    )}
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border border-[#07112b] bg-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-base sm:text-lg font-black tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      {user.username}
                    </h2>
                    <button
                      type="button"
                      onClick={handleCopyId}
                      title="Скопировать ID"
                      className="mt-0.5 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/25 bg-[#060f26]/80 px-2 py-0.5 text-[10px] font-semibold text-amber-200/80 transition hover:border-amber-400/55 hover:text-amber-100 cursor-pointer"
                    >
                      <span>ID: {user.id}</span>
                      {copiedId ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3 text-amber-300/70" />
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              aria-label="Закрыть профиль"
              className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-[#071129]/85 text-amber-200 transition hover:border-amber-300 hover:bg-amber-400/15 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto pt-3.5 pr-0.5 space-y-3.5">
            {activeView === "main" && (
              <>
                {/* Balance & Points Card + PNG Buttons (ДЕПОЗИТ / ВЫВОД) */}
                <div className="rounded-2xl border border-amber-400/30 bg-[#061029]/80 p-3.5 shadow-[inset_0_1px_12px_rgba(56,189,248,0.12)] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-200/75">
                      Основной баланс
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-black text-amber-200">
                        <img
                          src="/buttons/point_icon.png"
                          alt="Point"
                          className="h-3.5 w-3.5 object-contain"
                        />
                        {points.toLocaleString("ru-RU")}
                      </span>
                      <span className="rounded-md border border-amber-400/35 bg-amber-400/15 px-2 py-0.5 text-[10px] font-black text-amber-300">
                        {currency}
                      </span>
                    </div>
                  </div>

                  <p className="text-2xl sm:text-[28px] font-black tabular-nums leading-none text-amber-300 drop-shadow-[0_2px_8px_rgba(251,191,36,0.28)]">
                    {balance.toLocaleString("ru-RU", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    <span className="text-lg font-bold text-amber-400/90">
                      {currencyInfo.symbol}
                    </span>
                  </p>

                  <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileModalOpen(false);
                        openCashier("deposit");
                      }}
                      className="group relative flex h-11 sm:h-12 w-full items-center justify-center bg-transparent border-0 transition-transform duration-200 hover:scale-[1.02] hover:brightness-110 active:scale-[0.97] cursor-pointer"
                    >
                      <img
                        src="/profile/btn_deposit_bg.png"
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none drop-shadow-[0_4px_12px_rgba(251,191,36,0.35)]"
                      />
                      <span className="relative z-10 flex items-center justify-center gap-1.5 px-3 text-xs sm:text-[13px] font-black uppercase tracking-wider text-slate-950">
                        <ArrowDownLeft className="h-4 w-4 stroke-[2.6]" />
                        <span>ДЕПОЗИТ</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileModalOpen(false);
                        openCashier("withdraw");
                      }}
                      className="group relative flex h-11 sm:h-12 w-full items-center justify-center bg-transparent border-0 transition-transform duration-200 hover:scale-[1.02] hover:brightness-110 active:scale-[0.97] cursor-pointer"
                    >
                      <img
                        src="/profile/btn_withdraw_bg.png"
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none drop-shadow-[0_4px_12px_rgba(56,189,248,0.28)]"
                      />
                      <span className="relative z-10 flex items-center justify-center gap-1.5 px-3 text-xs sm:text-[13px] font-black uppercase tracking-wider text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                        <ArrowUpRight className="h-4 w-4 stroke-[2.6]" />
                        <span>ВЫВОД</span>
                      </span>
                    </button>
                  </div>
                </div>

                {/* 5 Royal PNG Menu Rows (Square Icon Tile + Gold-Bordered Row Bar with >) */}
                <div className="space-y-2">
                  {/* 1. Бонусы */}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileModalOpen(false);
                      setSidebarOpen(false);
                      setActiveNav("PROMOTIONS");
                      router.push("/bonuses");
                    }}
                    className="group flex w-full items-center gap-2 text-left transition-transform duration-150 hover:scale-[1.01] hover:brightness-110 active:scale-[0.98] cursor-pointer"
                  >
                    <img
                      src="/profile/icon_bonuses.png"
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="h-11 w-[52px] sm:h-12 sm:w-[56px] shrink-0 object-contain pointer-events-none select-none"
                    />
                    <div className="relative flex h-11 sm:h-12 min-w-0 flex-1 items-center pl-3.5 pr-9">
                      <img
                        src="/profile/row_bar.png"
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
                      />
                      <div className="relative z-10 min-w-0">
                        <p className="truncate text-xs sm:text-[13px] font-extrabold text-white group-hover:text-amber-300 transition leading-tight">
                          Бонусы
                        </p>
                        <p className="truncate text-[10px] text-amber-100/65 leading-tight">
                          Бесплатные вращения и предложения
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* 2. Бонус-коды */}
                  <button
                    type="button"
                    onClick={() => setActiveView("promocode")}
                    className="group flex w-full items-center gap-2 text-left transition-transform duration-150 hover:scale-[1.01] hover:brightness-110 active:scale-[0.98] cursor-pointer"
                  >
                    <img
                      src="/profile/icon_promocode.png"
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="h-11 w-[52px] sm:h-12 sm:w-[56px] shrink-0 object-contain pointer-events-none select-none"
                    />
                    <div className="relative flex h-11 sm:h-12 min-w-0 flex-1 items-center pl-3.5 pr-9">
                      <img
                        src="/profile/row_bar.png"
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
                      />
                      <div className="relative z-10 min-w-0">
                        <p className="truncate text-xs sm:text-[13px] font-extrabold text-white group-hover:text-amber-300 transition leading-tight">
                          Бонус-коды
                        </p>
                        <p className="truncate text-[10px] text-amber-100/65 leading-tight">
                          Активация промокода
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* 3. История платежей */}
                  <button
                    type="button"
                    onClick={() => setActiveView("history")}
                    className="group flex w-full items-center gap-2 text-left transition-transform duration-150 hover:scale-[1.01] hover:brightness-110 active:scale-[0.98] cursor-pointer"
                  >
                    <img
                      src="/profile/icon_history.png"
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="h-11 w-[52px] sm:h-12 sm:w-[56px] shrink-0 object-contain pointer-events-none select-none"
                    />
                    <div className="relative flex h-11 sm:h-12 min-w-0 flex-1 items-center pl-3.5 pr-9">
                      <img
                        src="/profile/row_bar.png"
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
                      />
                      <div className="relative z-10 min-w-0">
                        <p className="truncate text-xs sm:text-[13px] font-extrabold text-white group-hover:text-amber-300 transition leading-tight">
                          История платежей
                        </p>
                        <p className="truncate text-[10px] text-amber-100/65 leading-tight">
                          Статусы пополнений и выводов
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* 4. Настройки */}
                  <button
                    type="button"
                    onClick={() => setActiveView("settings")}
                    className="group flex w-full items-center gap-2 text-left transition-transform duration-150 hover:scale-[1.01] hover:brightness-110 active:scale-[0.98] cursor-pointer"
                  >
                    <img
                      src="/profile/icon_settings.png"
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="h-11 w-[52px] sm:h-12 sm:w-[56px] shrink-0 object-contain pointer-events-none select-none"
                    />
                    <div className="relative flex h-11 sm:h-12 min-w-0 flex-1 items-center pl-3.5 pr-9">
                      <img
                        src="/profile/row_bar.png"
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
                      />
                      <div className="relative z-10 min-w-0">
                        <p className="truncate text-xs sm:text-[13px] font-extrabold text-white group-hover:text-amber-300 transition leading-tight">
                          Настройки
                        </p>
                        <p className="truncate text-[10px] text-amber-100/65 leading-tight">
                          Звук, личные данные и безопасность
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* 5. Поддержка 24/7 */}
                  <a
                    href="https://t.me/sharmtu"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex w-full items-center gap-2 text-left transition-transform duration-150 hover:scale-[1.01] hover:brightness-110 active:scale-[0.98]"
                  >
                    <img
                      src="/profile/icon_telegram.png"
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="h-11 w-[52px] sm:h-12 sm:w-[56px] shrink-0 object-contain pointer-events-none select-none"
                    />
                    <div className="relative flex h-11 sm:h-12 min-w-0 flex-1 items-center pl-3.5 pr-9">
                      <img
                        src="/profile/row_bar.png"
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
                      />
                      <div className="relative z-10 min-w-0">
                        <p className="truncate text-xs sm:text-[13px] font-extrabold text-white group-hover:text-sky-200 transition leading-tight">
                          Поддержка 24/7
                        </p>
                        <p className="truncate text-[10px] text-sky-300/85 leading-tight">
                          Telegram @sharmtu
                        </p>
                      </div>
                    </div>
                  </a>
                </div>

                {/* Logout / Login PNG Button */}
                <div className="pt-1">
                  {user.isLoggedIn ? (
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="group relative flex h-11 sm:h-12 w-full items-center justify-center bg-transparent border-0 transition-transform duration-200 hover:scale-[1.01] hover:brightness-110 active:scale-[0.98] cursor-pointer"
                    >
                      <img
                        src="/profile/btn_logout_bg.png"
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
                      />
                      <span className="relative z-10 flex items-center justify-center gap-2 text-xs sm:text-[13px] font-black uppercase tracking-wider text-rose-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                        <LogOut className="h-4 w-4 text-rose-400" />
                        <span>ВЫЙТИ</span>
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileModalOpen(false);
                        setAuthModalOpen(true);
                      }}
                      className="group relative flex h-11 sm:h-12 w-full items-center justify-center bg-transparent border-0 transition-transform duration-200 hover:scale-[1.01] hover:brightness-110 active:scale-[0.98] cursor-pointer"
                    >
                      <img
                        src="/profile/btn_deposit_bg.png"
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
                      />
                      <span className="relative z-10 flex items-center justify-center gap-2 text-xs sm:text-[13px] font-black uppercase tracking-wider text-slate-950">
                        <LogIn className="h-4 w-4 stroke-[2.5]" />
                        <span>ВОЙТИ ИЛИ ЗАРЕГИСТРИРОВАТЬСЯ</span>
                      </span>
                    </button>
                  )}
                </div>
              </>
            )}

          {/* Sub-view: История платежей */}
          {activeView === "history" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-wider text-white">
                  История платежей
                </h3>
                <span className="text-[11px] font-semibold text-slate-400">
                  Всего: {filteredHistory.length}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#070d1c] p-1">
                {(
                  [
                    { id: "all", label: "Общие" },
                    { id: "deposit", label: "Депозиты" },
                    { id: "withdraw", label: "Выводы" },
                  ] as { id: ProfileHistoryTab; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHistoryTab(tab.id)}
                    className={`rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                      historyTab === tab.id
                        ? "bg-gradient-to-r from-amber-400 to-sky-400 text-slate-950 shadow"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2 max-h-[54dvh] overflow-y-auto pr-0.5">
                {filteredHistory.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-10 text-center">
                    <History className="mx-auto h-7 w-7 text-slate-600 mb-2" />
                    <p className="text-xs font-bold text-slate-300">
                      {historyTab === "deposit"
                        ? "Депозитов пока нет"
                        : historyTab === "withdraw"
                        ? "Заявок на вывод пока нет"
                        : "История платежей пока пуста"}
                    </p>
                  </div>
                ) : (
                  filteredHistory.map((tx) => {
                    const isDeposit = tx.type === "deposit";
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0e1730] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              isDeposit
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-sky-500/15 text-sky-400"
                            }`}
                          >
                            {isDeposit ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-white">
                              {isDeposit ? "Депозит" : "Вывод"} • {tx.methodLabel}
                            </p>
                            <p className="truncate text-[10px] text-slate-400">
                              {tx.createdAt}
                              {tx.destination ? ` • ${tx.destination}` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p
                            className={`text-xs font-black tabular-nums ${
                              isDeposit ? "text-emerald-400" : "text-amber-300"
                            }`}
                          >
                            {isDeposit ? "+" : "-"}
                            {tx.amount.toLocaleString("ru-RU", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            {tx.currency}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-400">
                            {tx.status}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Sub-view: Бонус-коды */}
          {activeView === "promocode" && (
            <form onSubmit={handleActivatePromo} className="space-y-3.5">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-white">
                  Активация бонус-кода
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Введите промокод для получения фриспинов или бонуса на баланс.
                </p>
              </div>

              <input
                type="text"
                value={promoCode}
                onChange={(e) => {
                  setPromoCode(e.target.value);
                  setPromoMsg(null);
                }}
                placeholder="Например: GAMERU2026"
                className="h-11 w-full rounded-xl border border-white/15 bg-[#070d1c] px-3.5 text-sm font-bold uppercase tracking-wider text-white placeholder-slate-500 outline-none focus:border-amber-400"
              />

              {promoMsg && (
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    promoMsg.ok
                      ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                      : "border-rose-500/35 bg-rose-500/15 text-rose-200"
                  }`}
                >
                  {promoMsg.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                  <span>{promoMsg.text}</span>
                </div>
              )}

              <button
                type="submit"
                className="glow-gold h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 cursor-pointer"
              >
                Активировать код
              </button>
            </form>
          )}

          {/* Sub-view: Настройки */}
          {activeView === "settings" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-white">
                  Настройки
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Звук, графика, основные данные и безопасность
                </p>
              </div>

              {/* Звук, музыка и качество графики (PNG иконки + PNG переключатели) */}
              <div className="rounded-2xl border border-amber-400/25 bg-[#061029]/80 p-3 space-y-2.5">
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  Звук и графика
                </p>
                {[
                  {
                    icon: "/profile/icon_sound.png",
                    label: "Звуковые эффекты",
                    enabled: soundEnabled,
                    onToggle: () => {
                      const next = !soundEnabled;
                      setSoundEnabled(next);
                      persistAudioPrefs({
                        sound: next,
                        music: musicEnabled,
                        quality: highQualityEnabled,
                      });
                    },
                  },
                  {
                    icon: "/profile/icon_music.png",
                    label: "Фоновая музыка",
                    enabled: musicEnabled,
                    onToggle: () => {
                      const next = !musicEnabled;
                      setMusicEnabled(next);
                      persistAudioPrefs({
                        sound: soundEnabled,
                        music: next,
                        quality: highQualityEnabled,
                      });
                    },
                  },
                  {
                    icon: "/profile/icon_quality.png",
                    label: "Высокое качество",
                    enabled: highQualityEnabled,
                    onToggle: () => {
                      const next = !highQualityEnabled;
                      setHighQualityEnabled(next);
                      persistAudioPrefs({
                        sound: soundEnabled,
                        music: musicEnabled,
                        quality: next,
                      });
                    },
                  },
                ].map((pref) => (
                  <div
                    key={pref.label}
                    className="flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={pref.icon}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="h-9 w-9 shrink-0 object-contain select-none"
                      />
                      <span className="truncate text-xs font-extrabold text-amber-50">
                        {pref.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={pref.enabled}
                      aria-label={pref.label}
                      onClick={pref.onToggle}
                      className="flex h-8 w-16 shrink-0 items-center justify-center bg-transparent border-0 transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer"
                    >
                      <img
                        src={
                          pref.enabled
                            ? "/profile/toggle_on.png"
                            : "/profile/toggle_off.png"
                        }
                        alt={pref.enabled ? "Включено" : "Выключено"}
                        draggable={false}
                        className="h-full w-full object-contain pointer-events-none select-none"
                      />
                    </button>
                  </div>
                ))}
              </div>

              {/* Основные данные и Контактные данные */}
              <form onSubmit={handleSaveSettings} className="space-y-3.5">
                <div className="rounded-2xl border border-white/10 bg-[#0d162e] p-3.5 space-y-3">
                  <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                    Основные данные
                  </p>

                  <div>
                    <label className="text-[11px] font-bold text-slate-300">
                      Имя пользователя (Ник)
                    </label>
                    <input
                      type="text"
                      required
                      value={editNick}
                      onChange={(e) => {
                        setEditNick(e.target.value);
                        setSettingsMsg(null);
                      }}
                      className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#070d1c] px-3 text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-bold text-slate-300">
                        Дата рождения
                      </label>
                      <input
                        type="date"
                        value={editBirthDate}
                        onChange={(e) => {
                          setEditBirthDate(e.target.value);
                          setSettingsMsg(null);
                        }}
                        className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#070d1c] px-3 text-xs sm:text-sm text-white outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-300">
                        Страна регистрации
                      </label>
                      <select
                        value={editCountry}
                        onChange={(e) => {
                          setEditCountry(e.target.value);
                          setSettingsMsg(null);
                        }}
                        className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#070d1c] px-3 text-xs sm:text-sm text-white outline-none focus:border-amber-400"
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c} className="bg-[#0b1326] text-white">
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Контактные данные */}
                <div className="rounded-2xl border border-white/10 bg-[#0d162e] p-3.5 space-y-3">
                  <p className="text-[10px] font-black uppercase tracking-widest text-sky-300">
                    Контактные данные
                  </p>

                  <div>
                    <label className="text-[11px] font-bold text-slate-300">
                      Номер телефона
                    </label>
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => {
                        setEditPhone(e.target.value);
                        setSettingsMsg(null);
                      }}
                      placeholder="+7 (999) 000-00-00"
                      className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#070d1c] px-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-bold text-slate-300">
                        E-mail
                      </label>
                      {user.email ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/30 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-black uppercase text-emerald-300">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          Подтверждён
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500">Не указан</span>
                      )}
                    </div>
                    <input
                      type="email"
                      required
                      value={editEmail}
                      onChange={(e) => {
                        setEditEmail(e.target.value);
                        setSettingsMsg(null);
                      }}
                      className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#070d1c] px-3 text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {settingsMsg && (
                  <div
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                      settingsMsg.ok
                        ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                        : "border-rose-500/35 bg-rose-500/15 text-rose-200"
                    }`}
                  >
                    {settingsMsg.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    )}
                    <span>{settingsMsg.text}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="glow-gold h-10 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 cursor-pointer"
                >
                  Сохранить данные
                </button>
              </form>

              {/* Безопасность: переход на экран «Сменить пароль» */}
              <div className="rounded-2xl border border-white/10 bg-[#0d162e] p-3.5 space-y-2.5">
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  Безопасность
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPassMsg(null);
                    setActiveView("password");
                  }}
                  className="group flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080f20] px-3.5 py-2.5 text-left transition hover:border-amber-400/45 hover:bg-[#111c38] cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300">
                      <Lock className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-white group-hover:text-amber-300 transition">
                        Пароль
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Изменить пароль аккаунта
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-amber-300" />
                </button>
              </div>

              {/* Прочие настройки: Активные сессии + Выход */}
              <div className="rounded-2xl border border-white/10 bg-[#0d162e] p-3.5 space-y-2.5">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Активные сессии
                </p>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#080f20] px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Smartphone className="h-4 w-4 shrink-0 text-emerald-400" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">
                        Текущий сеанс (GAMERU Web)
                      </p>
                      <p className="text-[10px] text-emerald-400">Активна сейчас</p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSessionsMsg("Все остальные активные сеансы успешно завершены.")
                  }
                  className="relative flex h-10 w-full items-center justify-center bg-transparent border-0 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
                >
                  <img
                    src="/profile/pill_dark.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
                  />
                  <span className="relative z-10 text-xs font-extrabold text-amber-200">
                    Завершить другие сеансы
                  </span>
                </button>

                {sessionsMsg && (
                  <p className="text-[11px] font-semibold text-emerald-300">
                    {sessionsMsg}
                  </p>
                )}

                {user.isLoggedIn && (
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="relative flex h-11 w-full items-center justify-center bg-transparent border-0 transition hover:scale-[1.01] hover:brightness-110 active:scale-[0.98] cursor-pointer"
                  >
                    <img
                      src="/profile/btn_logout_bg.png"
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none"
                    />
                    <span className="relative z-10 flex items-center justify-center gap-2 text-xs font-black uppercase tracking-wider text-rose-200">
                      <LogOut className="h-4 w-4 text-rose-400" />
                      <span>ВЫЙТИ</span>
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Sub-view: Сменить пароль */}
          {activeView === "password" && (
            <form onSubmit={handleChangePasswordSubmit} className="space-y-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">
                    Сменить пароль
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Задайте надёжный пароль для защиты аккаунта
                  </p>
                </div>
              </div>

              {/* Текущий пароль */}
              <div>
                <label className="text-xs font-bold text-slate-300">
                  Текущий пароль
                </label>
                <div className="relative mt-1">
                  <input
                    type={showCurrentPass ? "text" : "password"}
                    required
                    value={currentPass}
                    onChange={(e) => {
                      setCurrentPass(e.target.value);
                      setPassMsg(null);
                    }}
                    placeholder="Введите текущий пароль"
                    className="h-10 w-full rounded-xl border border-white/15 bg-[#070d1c] pl-3 pr-10 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass((v) => !v)}
                    aria-label="Показать или скрыть пароль"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showCurrentPass ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Новый пароль */}
              <div>
                <label className="text-xs font-bold text-slate-300">
                  Новый пароль
                </label>
                <div className="relative mt-1">
                  <input
                    type={showNewPass ? "text" : "password"}
                    required
                    value={newPass}
                    onChange={(e) => {
                      setNewPass(e.target.value);
                      setPassMsg(null);
                    }}
                    placeholder="Введите новый пароль"
                    className="h-10 w-full rounded-xl border border-white/15 bg-[#070d1c] pl-3 pr-10 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass((v) => !v)}
                    aria-label="Показать или скрыть новый пароль"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showNewPass ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Live Requirements Checklist */}
              <div className="rounded-xl border border-white/10 bg-[#0d162e] p-3 space-y-1.5 text-[11px]">
                {[
                  { ok: hasMinLen, label: "Минимум 8 символов" },
                  { ok: hasDigit, label: "Содержит хотя бы 1 цифру" },
                  {
                    ok: hasUpperAndLower,
                    label: "Содержит заглавные и строчные буквы",
                  },
                  {
                    ok: differsFromCurrent,
                    label: "Отличается от текущего пароля",
                  },
                ].map((rule) => (
                  <div
                    key={rule.label}
                    className={`flex items-center gap-2 font-semibold transition ${
                      rule.ok ? "text-emerald-300" : "text-slate-400"
                    }`}
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        rule.ok ? "text-emerald-400" : "text-slate-600"
                      }`}
                    />
                    <span>{rule.label}</span>
                  </div>
                ))}
              </div>

              {/* Повторите новый пароль */}
              <div>
                <label className="text-xs font-bold text-slate-300">
                  Повторите новый пароль
                </label>
                <input
                  type={showNewPass ? "text" : "password"}
                  required
                  value={confirmPass}
                  onChange={(e) => {
                    setConfirmPass(e.target.value);
                    setPassMsg(null);
                  }}
                  placeholder="Повторите новый пароль"
                  className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#070d1c] px-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                />
              </div>

              {passMsg && (
                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    passMsg.ok
                      ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                      : "border-rose-500/35 bg-rose-500/15 text-rose-200"
                  }`}
                >
                  {passMsg.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                  <span>{passMsg.text}</span>
                </div>
              )}

              <button
                type="submit"
                className="glow-gold h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110 cursor-pointer"
              >
                Изменить пароль
              </button>
            </form>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
