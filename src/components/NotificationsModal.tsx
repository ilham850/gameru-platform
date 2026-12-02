"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  Gift,
  Megaphone,
  Wallet,
  X,
  ArrowUpRight,
  Check,
} from "lucide-react";
import {
  useCasino,
  type NotificationCategory,
  type NotificationItem,
} from "@/context/CasinoContext";

export default function NotificationsModal() {
  const {
    notifications,
    unreadNotificationsCount,
    notificationsOpen,
    setNotificationsOpen,
    markNotificationRead,
    markAllNotificationsRead,
    setDepositModalOpen,
    setActiveNav,
    setSidebarOpen,
  } = useCasino();

  const router = useRouter();
  const [filterMode, setFilterMode] = useState<"all" | "unread">("all");
  const [mobileTab, setMobileTab] = useState<NotificationCategory>("personal");

  useEffect(() => {
    if (!notificationsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotificationsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [notificationsOpen, setNotificationsOpen]);

  const filtered = useMemo(() => {
    if (filterMode === "unread") {
      return notifications.filter((n) => !n.read);
    }
    return notifications;
  }, [notifications, filterMode]);

  const personalItems = useMemo(
    () => filtered.filter((n) => n.category === "personal"),
    [filtered]
  );
  const generalItems = useMemo(
    () => filtered.filter((n) => n.category === "general"),
    [filtered]
  );
  const financeItems = useMemo(
    () => filtered.filter((n) => n.category === "finance"),
    [filtered]
  );

  const personalUnread = useMemo(
    () => notifications.filter((n) => n.category === "personal" && !n.read).length,
    [notifications]
  );
  const generalUnread = useMemo(
    () => notifications.filter((n) => n.category === "general" && !n.read).length,
    [notifications]
  );
  const financeUnread = useMemo(
    () => notifications.filter((n) => n.category === "finance" && !n.read).length,
    [notifications]
  );

  if (!notificationsOpen) return null;

  const handleCardAction = (
    e: React.MouseEvent,
    item: NotificationItem
  ) => {
    e.stopPropagation();
    markNotificationRead(item.id);
    setNotificationsOpen(false);

    if (item.actionType === "deposit") {
      setDepositModalOpen(true);
    } else if (item.actionType === "promotions") {
      setSidebarOpen(false);
      setActiveNav("PROMOTIONS");
      router.push("/bonuses");
    } else if (item.actionType === "game" && item.actionHref) {
      router.push(item.actionHref);
    }
  };

  const renderStatusDot = (item: NotificationItem) => {
    if (item.category === "finance") {
      if (item.status === "success") {
        return (
          <span
            title="Успешно"
            className="inline-flex h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"
          />
        );
      }
      if (item.status === "processing") {
        return (
          <span
            title="В обработке"
            className="inline-flex h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]"
          />
        );
      }
    }

    if (!item.read) {
      return (
        <span
          title="Непрочитано"
          className="inline-flex h-2.5 w-2.5 shrink-0 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]"
        />
      );
    }
    return (
      <span
        title="Прочитано"
        className="inline-flex h-2 w-2 shrink-0 rounded-full bg-slate-600"
      />
    );
  };

  const renderCard = (item: NotificationItem) => {
    const isUnread = !item.read;
    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        onClick={() => markNotificationRead(item.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            markNotificationRead(item.id);
          }
        }}
        className={`group relative rounded-2xl border p-3.5 text-left transition-all duration-200 cursor-pointer ${
          isUnread
            ? "border-amber-400/35 bg-gradient-to-br from-[#131f3d] via-[#101a34] to-[#0b1328] shadow-[0_8px_24px_rgba(0,0,0,0.35)] hover:border-amber-400/60"
            : "border-white/8 bg-[#0b1224]/75 opacity-80 hover:opacity-100 hover:border-white/15"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {renderStatusDot(item)}
            {item.badgeText && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                  item.status === "success"
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/25"
                    : item.status === "processing"
                    ? "bg-amber-500/15 text-amber-300 border border-amber-400/25"
                    : item.category === "personal"
                    ? "bg-amber-400/15 text-amber-300 border border-amber-400/30"
                    : "bg-sky-500/15 text-sky-300 border border-sky-400/25"
                }`}
              >
                {item.badgeText}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isUnread && (
              <span
                title="Непрочитанное уведомление"
                className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]"
              />
            )}
            <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap">
              {item.createdAt}
            </span>
          </div>
        </div>

        <h4
          className={`mt-2 text-xs sm:text-[13px] font-extrabold leading-snug ${
            isUnread ? "text-white" : "text-slate-300"
          }`}
        >
          {item.title}
        </h4>

        <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
          {item.message}
        </p>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          {item.actionLabel ? (
            <button
              type="button"
              onClick={(e) => handleCardAction(e, item)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[10px] font-extrabold text-amber-300 transition hover:bg-amber-400/20 hover:text-amber-200 cursor-pointer"
            >
              <span>{item.actionLabel}</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          ) : (
            <span />
          )}

          {isUnread ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                markNotificationRead(item.id);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-sky-300 transition hover:bg-white/5 hover:text-sky-200 cursor-pointer"
            >
              <Check className="h-3 w-3" />
              <span>Прочитано</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
              <CheckCheck className="h-3 w-3 text-emerald-500/70" />
              <span>Прочитано</span>
            </span>
          )}
        </div>
      </div>
    );
  };

  const renderEmpty = (text: string) => (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center">
      <CheckCheck className="h-7 w-7 text-emerald-400/70 mb-2" />
      <p className="text-xs font-bold text-slate-300">{text}</p>
    </div>
  );

  return (
    <div
      onClick={() => setNotificationsOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 sm:p-5 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[90dvh] max-h-[780px] w-full max-w-[1140px] flex-col overflow-hidden rounded-3xl border border-amber-400/30 bg-[#080f22] shadow-[0_28px_90px_rgba(0,0,0,0.85)]"
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0b142c] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/15 text-amber-300">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-white">
                  Уведомления
                </h2>
                {unreadNotificationsCount > 0 ? (
                  <span className="rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2 py-0.5 text-[10px] font-black text-slate-950">
                    {unreadNotificationsCount} новых
                  </span>
                ) : (
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    Все прочитаны
                  </span>
                )}
              </div>
              <p className="hidden sm:block text-[11px] text-slate-400">
                Акции, системные новости и статусы платежей в реальном времени
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Toggle */}
            <div className="flex rounded-xl border border-white/10 bg-[#070d1c] p-0.5">
              <button
                type="button"
                onClick={() => setFilterMode("all")}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  filterMode === "all"
                    ? "bg-white/12 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Все
              </button>
              <button
                type="button"
                onClick={() => setFilterMode("unread")}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  filterMode === "unread"
                    ? "bg-sky-500/20 text-sky-300"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Непрочитанные
              </button>
            </div>

            {/* Working "Прочитать все / Hamısını oxu" Button */}
            <button
              type="button"
              onClick={markAllNotificationsRead}
              disabled={unreadNotificationsCount === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-gradient-to-r from-amber-400/20 via-yellow-400/15 to-sky-400/15 px-3 py-2 text-xs font-extrabold text-amber-200 transition hover:border-amber-300 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <CheckCheck className="h-4 w-4 text-amber-300 shrink-0" />
              <span>Прочитать все</span>
              <span className="hidden sm:inline text-[10px] font-bold text-slate-300/80">
                / Hamısını oxu
              </span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={() => setNotificationsOpen(false)}
              aria-label="Закрыть панель уведомлений"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-white/25 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Column Switcher (< lg) */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-white/10 bg-[#0a1226] p-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab("personal")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-extrabold transition cursor-pointer ${
              mobileTab === "personal"
                ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                : "text-slate-400 bg-white/[0.03]"
            }`}
          >
            <span className="truncate">Персональные</span>
            {personalUnread > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 text-[9px] font-black text-slate-950">
                {personalUnread}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("general")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-extrabold transition cursor-pointer ${
              mobileTab === "general"
                ? "bg-sky-500/20 text-sky-300 border border-sky-400/40"
                : "text-slate-400 bg-white/[0.03]"
            }`}
          >
            <span>Общие</span>
            {generalUnread > 0 && (
              <span className="rounded-full bg-sky-400 px-1.5 text-[9px] font-black text-slate-950">
                {generalUnread}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("finance")}
            className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-extrabold transition cursor-pointer ${
              mobileTab === "finance"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                : "text-slate-400 bg-white/[0.03]"
            }`}
          >
            <span className="truncate">Депозиты</span>
            {financeUnread > 0 && (
              <span className="rounded-full bg-emerald-400 px-1.5 text-[9px] font-black text-slate-950">
                {financeUnread}
              </span>
            )}
          </button>
        </div>

        {/* 3 Columns Body */}
        <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-3 lg:divide-x lg:divide-white/10 overflow-hidden">
          {/* LEFT COLUMN: Персональные акции / Sənə özəl aksiyalar */}
          <section
            className={`flex min-h-0 flex-col overflow-hidden ${
              mobileTab === "personal" ? "flex" : "hidden lg:flex"
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/8 bg-[#0b1329]/70 px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300">
                  <Gift className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-xs font-black uppercase tracking-wider text-amber-300">
                    Персональные акции
                  </h3>
                  <p className="text-[10px] font-semibold text-slate-400">
                    Sənə özəl aksiyalar
                  </p>
                </div>
              </div>
              {personalUnread > 0 && (
                <span className="rounded-full bg-amber-400/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-black text-amber-300">
                  {personalUnread}
                </span>
              )}
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
              {personalItems.length > 0
                ? personalItems.map(renderCard)
                : renderEmpty("Нет непрочитанных персональных акций")}
            </div>
          </section>

          {/* MIDDLE COLUMN: Strictly ONE WORD header "Общие" */}
          <section
            className={`flex min-h-0 flex-col overflow-hidden ${
              mobileTab === "general" ? "flex" : "hidden lg:flex"
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/8 bg-[#0b1329]/70 px-4 py-3.5">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-400/15 text-sky-300">
                  <Megaphone className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-black uppercase tracking-wider text-sky-300">
                  Общие
                </h3>
              </div>
              {generalUnread > 0 && (
                <span className="rounded-full bg-sky-400/20 border border-sky-400/40 px-2 py-0.5 text-[10px] font-black text-sky-300">
                  {generalUnread}
                </span>
              )}
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
              {generalItems.length > 0
                ? generalItems.map(renderCard)
                : renderEmpty("Нет непрочитанных уведомлений")}
            </div>
          </section>

          {/* RIGHT COLUMN: Депозиты и выводы */}
          <section
            className={`flex min-h-0 flex-col overflow-hidden ${
              mobileTab === "finance" ? "flex" : "hidden lg:flex"
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/8 bg-[#0b1329]/70 px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300">
                  <Wallet className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-xs font-black uppercase tracking-wider text-emerald-300">
                    Депозиты и выводы
                  </h3>
                  <div className="mt-0.5 flex items-center gap-2.5 text-[9px] font-semibold text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Успешно
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                      В обработке
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                      Новое
                    </span>
                  </div>
                </div>
              </div>
              {financeUnread > 0 && (
                <span className="rounded-full bg-emerald-400/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                  {financeUnread}
                </span>
              )}
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
              {financeItems.length > 0
                ? financeItems.map(renderCard)
                : renderEmpty("Нет непрочитанных операций")}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
